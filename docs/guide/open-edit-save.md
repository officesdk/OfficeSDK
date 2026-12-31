# 打开、编辑、保存

本页用一份表格走完打开、编辑、保存、导出的完整流程。页面、Host、runtime 三方的分工是：

- **runtime** 拥有文件：打开文件、接收变化、保存与导出。
- **页面** 只展示内容并产生变化，不读写文件，也不连接 runtime。
- **Host** 在两者之间转发：把 runtime 给的内容交给页面，把页面的变化按顺序交给 runtime。

## 命令帧格式

Host 与 runtime 之间每一帧是 **4 字节大端长度 + UTF-8 JSON**，长度不含这 4 字节，上限默认 67108864 字节；Host 启动时可以声明更大的帧上限（封顶 134217728），见 [runtime 帧上限](../reference/runtime.md#帧上限)。

```text
00 00 00 29   {"id":"1","op":"open","path":"book.xlsx"}
```

- 每条命令带 Host 生成的 `id`（非负整数，或 1 到 128 字节的字符串），runtime 在响应里原样回显，Host 按 `id` 配对。
- runtime 按接受顺序一次执行一条。Host 可以连续写入，但必须同时读取 stdout。
- 成功响应带 `"ok":true`；明确失败带 `"ok":false` 和 `code`，例如：

```json
{"id":"1","ok":false,"code":"path-required","error":"path required"}
```

- stdout 在响应到来前关闭，或收到的不是可用 JSON 时，这条命令的结果**未知**：不要假定成功或失败，停止再发命令，记录留在工作根里，不要用 `discard` 清理。

## 1. 打开

```json
{"id":"1","op":"open","path":"book.xlsx"}
```

```json
{"ok":true,"id":"1","documentId":"1","suite":"sheet","content":"{...}","unsaved":false}
```

响应里的 `documentId` 由 Host 保存，后续命令都用它；`suite` 决定页面创建哪种编辑器；`content` 原样交给页面。`unsaved` 为 `true` 表示工作根里有上次未保存的修改，内容已包含它们。文稿（`document`）与幻灯片（`presentation`）的响应还带 `nextChangeSetRevision`，编辑模式下要传给页面。

## 2. 在页面中编辑

Host 用 runtime 返回的内容创建编辑器，并在 `start()` 之前注册变化监听：

```ts
const editor = await createOfflineEditor({
  container,
  suite: opened.suite,          // "sheet"
  mode: "edit",
  content: opened.content,
  user: { uid: "u-1", name: "Alice" },   // 表格编辑模式必填
  language: "zh-CN",
  direction: "ltr",
  resources,
  fontProvider,
});

editor.on("change", (change) => {
  // 必须同步入队，不能返回 Promise
  hostQueue.push({ documentId: opened.documentId, body: change.body, format: change.format });
});
editor.on("saveIntent", () => host.save(opened.documentId));   // 用户在编辑器里按下保存

await editor.start();
```

变化按产生顺序交付。Host 把每个变化转成一条 `change` 命令发给 runtime：

```json
{"id":"2","op":"change","documentId":"1","body":"{...}"}
```

```json
{"ok":true,"id":"2"}
```

| 编辑器 | 变化格式 `format` |
| --- | --- |
| Writer（`document`） | `mow-v1` |
| Slide（`presentation`） | `mop-v1` |
| Sheet（`sheet`） | `modoc-v1` |
| PDF（`pdf`） | `pdf-snapshot-v1`（整份快照） |

## 3. 保存

保存前先让编辑器收尾正在输入的内容，再等所有变化都被 runtime 接受：

```ts
await editor.prepare();     // 收尾正在编辑的单元格、输入法组合等，产生的变化同样经 change 监听交付
await hostQueue.drain();    // Host 自己的队列：等已入队的 change 都收到 ok
```

Sheet 单元格里正在输入的公式没有通过校验时，`prepare()` 以 `code` 为 `edit-incomplete` 的错误拒绝。页面没有故障、仍可编辑：
中止这次保存，保留未保存状态，等用户改正后再保存。

然后发送保存：

```json
{"id":"3","op":"save","documentId":"1","target":"saved.xlsx"}
```

```json
{"ok":true,"id":"3"}
```

保存期间用户可以继续编辑，之后的变化留给下一次保存。

## 4. 导出与放弃

```json
{"id":"4","op":"export","documentId":"1","target":"exported.xlsx"}
```

```json
{"id":"5","op":"discard","documentId":"1"}
```

保存与导出写与原文件同类的文件（表格写 `.xlsx`，文稿写 `.docx`，幻灯片写 `.pptx`；PDF 写出 `.pdf` 要商业版证书，社区版 1.0.0 起无证书时返回 `license-required`，不写文件），各套件可写的格式见 [runtime 接口](../reference/runtime.md#文件格式)。OfficeSDK 商业版还可以把文稿、表格、幻灯片导出或另存为 `.pdf`（见[导出 PDF](../reference/runtime.md#导出-pdf)）；公开发布的社区版不支持，返回 `unsupported-format`。另存为 `.pdf` 只写一份副本，`save` 的成功响应带 `rebound: false`：视图仍绑定原文件，不要改文件名和标题，也不要清未保存标记。商业版还能导出或另存为 `.ofd`（同样只写副本、带 `rebound: false`），并能打开 `.ofd`（按 PDF 打开，不能直接保存回原 `.ofd`，见 [OFD](../reference/runtime.md#ofd)）。商业版还能把 PDF 导出或另存为 `.docx`、`.xlsx`、`.pptx`（转换，同样只写副本、带 `rebound: false`；要编辑转出的文件再用 `open` 打开它，见 [PDF 转文稿、表格、幻灯片](../reference/runtime.md#pdf-to-office)）。

`discard` 丢弃工作根中未保存的修改，只在用户明确选择「不保存」时发送；关闭窗口本身不发 `discard`。

## 5. 关闭页面

```ts
await editor.destroy();
```

销毁页面不会保存文件，也不通知 runtime。同一个页面不能切换编辑器、语言或资源版本，需要时由 Host 新建页面并重新提供内容。

## 插入图片与附件

编辑模式下，页面通过 `attachment.store` 把用户选择的文件交给 Host，Host 写入 runtime 后返回资源引用；页面通过 `assets.resolveReadUrl` 把文档中的资源引用换成 Host 提供的读取地址。详见[公共配置项](../editors/index.md#assets)。

## 资源回收

资源何时回收由 runtime 决定，Host 只需要：

- 页面发来的请求（变化、媒体写入，以及页面包发起的剪贴板暂存和解析）按收到顺序原样转给 runtime，不附加任何字段。
- runtime 在 ready 帧的 `capabilities` 里声明 `documentClose` 时，文档的最后一个编辑页关闭后发 `close {documentId}`，不需要先等待；同一文档还开着别的编辑页时不发。runtime 不拒绝 `close` 之后的请求，关闭后不要再转发这个文档的页面请求。不发也不影响功能，资源会留到 runtime 下次启动时回收。
- `begin-media-write` 之后必须发 `finish-media-write`（写失败也发）。没有 `finish` 的写入在 60 秒空闲后（环境变量 `OFFLINE_KIT_MEDIA_WRITE_IDLE_MS`）由 runtime 放弃，此前它会挡住这个文档的保存和关闭回收。

runtime 的行为：

- 文档打开到关闭（`close`）之间，runtime 不删除这个文档的任何资源，撤销、重做、复制粘贴都能找回图片。保存和 `discard` 从不删除资源。
- 关闭或 runtime 重启时，runtime 回收不再可达的资源：已保存内容、当前内容（含未保存修改）以及剪贴板最近一次复制引用的资源都算可达。关闭时若还有没写完的媒体写入，runtime 等它们写完再回收。关闭和 `discard` 之后，这个文档不再计入进程资源上限。
- 重新导入（用磁盘内容替换）时，导入的资源按新编号命名，不会与旧内容或剪贴板里的引用重名。
- 资源超出上限（单文档 1 GiB、进程内打开中的文档合计 4 GiB）时，这次写入返回 `media-budget-exceeded`，页面提示空间不足；已有资源不受影响。

Host 不需要媒体写入屏障：保存、导出、导入遇到该文档正在写入的资源时，runtime 先等它写完再执行，其他请求照常处理；等待超过 30 秒返回可重试的 `media-write-pending`。已写完而尚未被页面引用的资源不挡保存。

## 剪贴板暂存区

runtime 声明 `clipboardStaging` 时，ready 帧另带 `kitRootId`（这份 runtime 数据目录的稳定标识）。同一个 Host 里复制粘贴图片、附件时，资源经暂存区找回，剪贴板里不必携带资源字节：

- 页面复制后，页面包发起 `stage-clipboard {documentId, copyId, references}`，Host 原样转发。runtime 把这些资源硬链接（不支持时复制）进暂存区，只保留最近一次复制；来源文档之后被关闭、放弃或重新导入都不影响已复制的资源。
- 页面粘贴时，页面包发起 `resolve-clipboard-resources {documentId, copyId, sourceDocumentId, references}`，一次解析一批引用。每个引用依次取：目标文档已有的同一资源、暂存区副本、来源文档；都取不到时返回 `null`，页面改用剪贴板里的字节或显示“资源不可用”，不会报错。
- Host 把 ready 帧的 `kitRootId` 交给页面包（`clipboardStaging.kitRootId`），不需要为暂存做任何等待：同一页面的暂存一定先于它之后的请求到达 runtime。

runtime 没有声明 `clipboardStaging` 时，Host 不传 `clipboardStaging`，页面照旧在剪贴板里携带资源字节。

完整的命令列表、字段与错误码见 [runtime 接口](../reference/runtime.md)，逐条说明在 runtime 包内的 `guide/` 与 `guide/host-channel.json`（包内说明里的「Kit」即 runtime）。让 AI 修改文档见[用 JS API 修改文档](./ai-editing.md)。
