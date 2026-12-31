# runtime 接口

本页列出 runtime 对宿主应用（Host）公开的全部接口：Host 可以依赖它们，它们按[版本规则](./versioning.md)与下文[兼容性](#兼容性)演进。适用于协议版本 `"5"`、工作根关联表版本 3。

runtime 包里的 `guide/` 是逐条说明，`guide/host-channel.json` 是每条命令字段的机器可读定义；两者与本页不一致时以包内文件为准。包内说明里的「Kit」指的就是 runtime。

## 接口一览

| 接口 | 用途 |
| --- | --- |
| [命令行](#命令行) | 启动服务、查询版本与构建类型 |
| [包内文件](#包内文件) | runtime 包的文件布局与启动检查 |
| [标准流](#标准流) | stdin、stdout、stderr 与字节侧流的布局 |
| [命令帧](#命令帧) | Host 与 runtime 交换的 JSON 帧格式与配对规则 |
| [ready 帧](#ready-帧) | 启动完成的握手 |
| [命令](#命令) | 26 条命令：文档会话、文件密码、媒体、字体、限制编辑、订阅证书 |
| [文件格式](#文件格式) | 能打开、保存、导出的文件 |
| [错误码](./errors.md) | 失败响应的 `code` 与下一步，以及「结果未知」 |
| [侧流帧](#侧流帧) | 媒体与字体字节的分块格式 |
| [嵌入模式](#嵌入模式-harmonyos) | HarmonyOS 的 N-API 接口 |
| [发行信息](#发行信息) | `release.json` 与 `kit-manifest.json` 的公开字段 |
| [兼容性](#兼容性) | 哪些变化会、哪些不会出现在同一协议版本里 |

runtime 不提供 HTTP 接口。页面加载资源、读取媒体用的地址由 Host 自己提供，见[不在承诺范围内](#不在承诺范围内)。

## 命令行

```sh
offline-kit-runtime serve --work <DIR>      # 启动服务
offline-kit-runtime --version               # 一行版本信息
offline-kit-runtime --version --json        # 完整发行信息（JSON）
offline-kit-runtime --edition               # 构建类型：community 或 full
```

| 参数 | 说明 |
| --- | --- |
| `serve --work <DIR>` | 启动服务。`<DIR>` 是应用交给 runtime 的可写工作根，runtime 在里面保存打开中的文档记录 |
| `--version` | 输出一行：`<产品名> <版本> (protocol <协议>, index <关联表版本>, <渠道>)`，例如社区版输出 `OfficeSDK (Community) <版本> (protocol 5, index 3, stable)`。产品名社区版为 `OfficeSDK (Community)`，商业版为 `OfficeSDK (Commercial)`；更早的版本为 `OfficeSDK Core (Community)`、`OfficeSDK Core (Commercial)`，分出两种构建之前的版本为 `offline-kit`。这一行用于展示与记录；程序取版本号请用 `--version --json`，判断构建类型请用 `--edition`。不需要工作根，不启动服务 |
| `--version --json` | 输出编进程序的发行信息，与包内 `release.json` 相同，字段见[发行信息](#发行信息) |
| `--edition` | 输出一行构建类型：`community`（OfficeSDK 社区版，公开发布的 runtime）或 `full`（OfficeSDK 商业版，另可打开 `.doc`、`.xls`、`.ppt`、模板 `.dot`、`.xlt`、`.pot` 与 WPS 格式；macOS、Windows、Linux 与 HarmonyOS 包还能把文稿、表格、幻灯片导出为 PDF，读写 OFD，并把 PDF 转为文稿、表格、幻灯片）。两者能打开、导出的文件见[文件格式](#文件格式)。不需要工作根，不启动服务 |

只接受这四种形式；其他参数（包括不带 `serve`）报告用法并以非零状态退出。安装目录、缓存目录不是启动参数，runtime 按自身可执行文件所在目录找到包内文件。

工作根下的 `production.json` 是转换配置：不存在时 runtime 写入默认内容，已存在时原样使用；runtime 在发出 ready 之前加载它，修改后需重启 runtime 才生效。文件不可读或不是 JSON 对象时启动失败，原文件不被覆盖。导出时的水印与来源（`export` 段）由 runtime 按版本决定，实际加载的是工作根下 `.kit/convert-community.json` 或 `.kit/convert-commercial.json`（由 `production.json` 合成，不要编辑）：社区版写出的 `.docx`、`.xlsx`、`.pptx` 固定带 `officesdk.com` 品牌水印，并在 `docProps/custom.xml` 写自定义属性 `Source` = `officesdk.com`，`production.json` 里的 `export.watermark`、`export.docProps` 不生效；商业版保留 `production.json` 的 `export` 段，不加品牌水印，没有配置 `Source` 时补上 `Source` = `officesdk.com`（`export.docProps.enable` 为 `false` 时不写）。写了来源的 `.docx` 原有的自定义属性不保留。

## 包内文件

runtime 包里的文件放在同一目录，runtime 按自身可执行文件所在目录找到它们：

| 文件 | 说明 |
| --- | --- |
| `offline-kit-runtime` | runtime 主程序（Windows 为 `.exe`） |
| `compose-worker` | 表格合并用的子进程（Windows 为 `.exe`） |
| `mow_wasm.js`、`mow_wasm.d.ts`、`mow_wasm_bg.wasm` | 文档模型的 WebAssembly 文件 |
| `guide/` | 随包的协议说明，`guide/host-channel.json` 是各命令字段的定义 |
| `release.json` | 发行信息，见[发行信息](#发行信息) |
| `LICENSE.md` | 许可声明 |
| `okfont/` | 只有商业版带：导出 PDF 用的保底字体与其许可证，见[导出 PDF](#导出-pdf) |

- 分发时保持这个布局，不要改名或拆开。`serve` 启动时检查 `compose-worker` 是否存在，缺少时启动失败。三个 WebAssembly 文件随包提供，`serve` 不读取它们。`okfont/` 不影响启动，但要原样保留、不要改动其中文件，缺失或不全时导出 PDF 返回 `pdf-font-missing`。
- HarmonyOS 包的文件不同，见[嵌入模式](#嵌入模式-harmonyos)。

## 标准流

拉起进程时准备四条管道：

| 流 | 方向 | 内容 |
| --- | --- | --- |
| stdin | Host → runtime | 命令帧 |
| stdout | runtime → Host | 响应帧（第一帧是 ready） |
| stderr | runtime → Host | 错误文本，只用于日志 |
| 第 3 号描述符 | 双向 | 媒体与字体字节（[侧流帧](#侧流帧)） |

- 第 3 号描述符必须是管道或 socket，否则 runtime 没有字节通道，媒体与字体命令不可用。Node.js 写成 `stdio: ["pipe", "pipe", "pipe", "pipe"]`。
- **Windows**：字节通道拆成两条单向管道。设置环境变量 `OFFLINE_KIT_STREAM_HANDLES=<runtime 读端>,<runtime 写端>`（两个可继承句柄的十进制值）；不设置时 runtime 使用继承的描述符 3（读）与 4（写），Node.js 写成五个 `"pipe"`，Host 向下标 3 写、从下标 4 读。

## 命令帧

每一帧是 **4 字节大端长度 + UTF-8 JSON 对象**，长度不含这 4 字节，上限默认 67108864 字节，可以协商（见下文「帧上限」）。

```text
00 00 00 29   {"id":"1","op":"open","path":"book.xlsx"}
```

- 命令对象带顶层 `op` 与 Host 生成的 `id`。`id` 是非负整数，或 1 到 128 字节的非空字符串；字符串 `"1"` 与数字 `1` 是不同的 id。响应原样回显 `id`，Host 按它配对。
- 成功响应带 `"ok": true`；明确失败带 `"ok": false`、稳定的 `code` 与英文 `error`。按 `code` 分支，`error` 的句子会改写，不能用来比较。
- runtime 最多接受 8 条未完成的命令，按接受顺序一次执行一条；第 9 条留在管道里。Host 可以连续写入，但必须同时读取 stdout。
- 同一 `id` 的上一条还没有响应时再次使用，返回 `duplicate-id`，先接受的那条照常完成。
- 缺少合法 `id`、不是 JSON、不是对象的帧分别返回 `id-required`、`request-not-json`、`request-not-object`，这三种响应不带 `id`。
- 不使用 jsonrpc 信封（没有 `jsonrpc`、`method`、`params`）。
- 字段除特别说明外都是字符串；`unsaved`、`hasPassword`、`pending`、`diskChanged`、`overwrite` 是布尔，`length`、`offset`、`totalLength` 是数字。空的必填字符串按缺少处理。
- 请求带未列出的字段返回 `unknown-field`；带工作目录类键（`workdir`、`cachedir`、`revision` 等）返回 `forbidden-field`。`overwrite` 只在值为 `true` 时发送。

### 帧上限

- Host 不声明时，两个方向的帧上限都是 67108864，旧 Host 不受影响。
- 要打开正文更大的文档，Host 启动 runtime 时声明自己能收的最大帧（十进制字节数）：进程模式设环境变量 `OFFLINE_KIT_MAX_FRAME_BYTES`（spawn 时显式设置，不要依赖继承的环境），HarmonyOS 嵌入模式传 `start` 的第 6 个参数 `maxFrameBytes`。
- 小于 67108864 或不是数字时按 67108864，大于 134217728 时按 134217728。正文要到 100MiB 时建议声明 105906176。
- 目前先不要声明超过 67108864：runtime 能放行的文档，页面编辑器不一定能打开，当前文稿页面解不了超过 64MiB 的正文（显示「文档快照无效」）。
- ready 帧的 `maxFrameBytes` 是生效值，之后收发都按它；响应会超过它时返回 `response-too-large`（`detail.resource` 为 `frame`）。没有 `maxFrameBytes` 的 ready（旧版本）按 67108864。
- 帧上限只放宽传输。文稿还要过解码限额（输入 100MiB、文字总量 64MiB 等），超过时同样返回 `response-too-large`，见[错误码](./errors.md#帧与字段)。

## ready 帧

runtime 完成启动检查后，向 stdout 写出第一帧，不带 `id`：

```json
{"ready":true,"protocolVersion":"5","kitVersion":"0.3.0"}
```

| 字段 | 说明 |
| --- | --- |
| `ready` | `true` |
| `protocolVersion` | 协议版本。Host 只与相同协议版本的 runtime 通信，不同时停止发送 |
| `kitVersion` | 可选，runtime 的发行版本号，只用于记录与诊断（字段名里的 Kit 即 runtime） |
| `maxFrameBytes` | 可选，两个方向生效的命令帧上限（见上文「帧上限」）；没有时按 67108864 |

Host 必须先读到 `ready` 为 `true` 再发送命令，并且不能因为 ready 帧缺少 `kitVersion` 或多出字段而拒绝它。

## 命令

下表的字段以 `guide/host-channel.json` 为准。所有成功响应都带 `ok`，失败响应带 `ok`、`code`、`error`，表中不再重复。

### 文档会话

| op | 必填 | 可选 | 成功响应 |
| --- | --- | --- | --- |
| `open` | `path` | `password` | `documentId`、`suite`、`content`、`unsaved`；可带 `diskChanged`、`nextChangeSetRevision`、`warnings` |
| `new` | `suite`（`document`、`sheet`、`presentation`、`pdf`） | — | `documentId`、`suite`、`content`、`unsaved`；可带 `nextChangeSetRevision` |
| `content` | `documentId` | — | 同 `open`（不读用户文件，不带 `diskChanged`、`warnings`） |
| `import` | `documentId` | `password`、`overwrite` | 同 `open`：用磁盘上的文件替换当前记录 |
| `change` | `documentId`、`body` | — | 无其他字段 |
| `save` | `documentId` | `target`、`overwrite` | 无其他字段；文稿、表格、幻灯片另存为 `.pdf`，任何文档另存为 `.ofd`，或 PDF 另存为 `.docx`、`.xlsx`、`.pptx` 时带 `rebound: false` |
| `export` | `documentId`、`target` | `overwrite`、`sheetId`（只对 `.csv` 生效，见 [CSV 与 ODS](#csv-ods)） | 无其他字段 |
| `discard` | `documentId` | — | 无其他字段 |

- `documentId` 由 runtime 给出，后续命令都用它；`suite` 决定页面创建哪种编辑器；`content` 原样交给页面。
- `unsaved` 为 `true` 表示工作根里有上次未保存的修改，`content` 已包含它们。`diskChanged` 表示用户文件在磁盘上被改过；用户确认后才发 `import`。
- `nextChangeSetRevision` 只在 `document` 与 `presentation` 出现，编辑模式下传给页面。
- `warnings` 是打开成功时要告诉用户的事（例如文件里的宏已被移除），没有时不出现，见[OOXML 模板与启用宏的格式](#ooxml-variants)。它不是错误；Host 不认识这个键或其中的 `code` 时忽略即可。
- `change.body` 是页面 `change` 事件里的 `body` 原文，不能带 `media`。Host 按产生顺序一次提交一条；保存、导出、导入、放弃之前，先等已提交的 `change` 都有响应。
- `save` 不带 `target` 时写回打开时的文件；带 `target` 时另存并改为绑定新路径。`export` 写到 `target`，不改变绑定。例外：文稿、表格、幻灯片另存为 `.pdf`（见[导出 PDF](#导出-pdf)；商业版的 Markdown 同样，见 [Markdown 导出 PDF](#markdown-pdf)），任何文档另存为 `.ofd`（见 [OFD](#ofd)），或 PDF 另存为 `.docx`、`.xlsx`、`.pptx`（见 [PDF 转文稿、表格、幻灯片](#pdf-to-office)），只写一份副本，不改变绑定和未保存状态，成功响应带 `rebound: false`。Host 每次 `save` 成功都要看 `rebound`：为 `false` 时视图仍绑定原文件，不要改路径、文件名和标题，也不要清未保存标记；其他 `save` 成功不带这个字段。
- `discard` 丢弃工作根里未保存的修改，只在用户明确放弃时发送；关闭窗口不发。

### 文件密码

| op | 必填 | 成功响应 |
| --- | --- | --- |
| `has-password` | `documentId` | `hasPassword` |
| `session-password` | `documentId` | `password`（本次进程里的会话密码明文，只留在 Host） |
| `set-password` | `documentId`、`password` | 无其他字段 |
| `clear-password` | `documentId` | 无其他字段 |

打开加密文件时，第一次不带 `password`；返回 `need-password` 或 `wrong-password` 后，由 Host 收集密码再带 `password` 重发同一 `open`（或 `import`）。页面不接触文件密码。

### 媒体

| op | 必填 | 可选 | 成功响应 |
| --- | --- | --- | --- |
| `begin-media-write` | `documentId`、`extension` | `kind` | `stream` |
| `finish-media-write` | `documentId`、`stream` | — | `reference` |
| `open-media-read` | `documentId`、`reference`、`purpose` | `range` | `stream`、`contentType`、`length`；带 `range` 时另有 `offset`、`totalLength` |

- 写入：`begin-media-write` 取得 `stream` → 在字节侧流上写入这一流编号的全部字节 → `finish-media-write` 取得 `reference`，原样交给页面。`extension` 是最多 8 位字母数字、不带点；`kind`：document 为 `image` 或 `embedding`，presentation 为 `media` 或 `embeddings`，pdf 为 `embedding`，sheet 不带；不符时返回 `media-kind-rejected`。
- 读取：`purpose` 为 `display` 或 `download`；按 `stream` 从侧流读满 `length` 字节。表格里的 EMF、WMF、TIFF 图片以 `display` 读取时返回 PNG 预览（Windows 包不含此预览）。
- 视频与音频按段读取：把 HTTP `Range` 的单段范围（`bytes=a-b`、`bytes=a-`、`bytes=-n`）放进 `range`，Host 按 `offset`、`totalLength` 回 206；范围不成立返回 `media-range-unsatisfiable`，Host 回 416。多段范围不要转给 runtime，按整份读取。
- 媒体命令不能带 `bytes` 或 `path`。

### 字体

在 ready 之后调用，不带 `documentId`。

| op | 必填 | 成功响应 |
| --- | --- | --- |
| `font-catalog` | — | `pending`、`schemaVersion`、`catalogVersion`、`fonts` |
| `font-read` | `resourceId` | `resourceId`、`stream`、`contentType`、`length`（字节在侧流） |
| `font-prioritize` | `family` | 无其他字段 |

字体索引还没准备好时，`font-catalog` 返回空的 `fonts` 与 `pending: true`。`resourceId` 取自目录条目，响应里不出现本机路径。

### 限制编辑（document）

| op | 必填 | 可选 | 成功响应 |
| --- | --- | --- | --- |
| `restriction-update-rules` | `documentId`、`body` | — | 无其他字段 |
| `restriction-set-password` | `documentId`、`newPassword` | — | 无其他字段 |
| `restriction-change-password` | `documentId`、`currentPassword`、`newPassword` | — | 无其他字段 |
| `restriction-remove-password` | `documentId` | `currentPassword` | 无其他字段 |
| `restriction-verify-password` | `documentId`、`currentPassword` | — | `status` |

对应 Writer 的限制编辑服务（页面整合包的 `createEditRestrictionServices`）。离线只支持「所有人」范围；口令为 6 到 15 个可见 ASCII 字符。写入后记录变为未保存，保存时随文档写回。

### 订阅证书

| op | 必填 | 可选 | 成功响应 |
| --- | --- | --- | --- |
| `set-license` | `license`（证书文本，每行一张） | `persist`、`append` | `license`（状态对象，不回显证书原文） |
| `clear-license` | — | `persist` | `license` |
| `license-status` | — | — | `license` |

`set-license` 默认整体替换当前证书；`persist: true` 时同时写入用户配置目录。导入续订证书请带 `append: true`：新证书接在当前证书后面（按原文去重，合并后不超过 16 张、1 MiB），原证书到期前续订证书还没生效时收费功能不中断；当前证书来自环境变量 `OFFICESDK_LICENSE` 或 `OFFICESDK_LICENSE_FILE` 时不能追加，回 `license-append-env-source`。状态的 `purchaseUrl`、`accountUrl` 与收费拒绝失败帧的 `purchaseUrl` 是完整的 `https://` 地址，直接展示即可。证书来源、收费规则与状态字段见随包的 `guide/07-license.md`。

OfficeSDK 商业版的证书卡点默认开启（任何版本），发行包不能用环境变量关闭；没有含 `commercial` 的证书时，下面列出的收费能力都返回 `license-required`。升级前先准备好证书，用 `set-license` 导入（HarmonyOS 嵌入模式每次启动都要导入），或设环境变量 `OFFICESDK_LICENSE`、`OFFICESDK_LICENSE_FILE`。卡点开启后还检查版本有效期：出包日期起 12 个月内收费能力可用，之后返回 `license-version-expired`。社区版 1.0.0 之前默认关闭，1.0.0 起默认启用（发行构建关不掉）；社区版唯一的收费能力是写出 `.pdf`。

证书只认一个收费键 `commercial`（商业版），含它时放行全部收费能力，不含时一律拒绝（`feature` 为 `commercial`）：打开 `.doc`、`.xls`、`.ppt`、模板 `.dot`、`.xlt`、`.pot` 与 WPS 的 `.wps`、`.wpt`、`.et`、`.ett`、`.dps`、`.dpt`；读写 UOF（`.uot`、`.uos`、`.uop`）、`.csv`、`.ods`、`.odt`、`.odp`；打开 `.txt`、`.rtf`；写出任何 `.pdf`（含 Markdown 导出 PDF）与 `.ofd`；PDF 转 `.docx`、`.xlsx`、`.pptx`。水印与证书无关：runtime 自己不加水印；社区版导出与保存的文件总带 officesdk.com 品牌水印和来源（由转换器写，证书去不掉），商业版默认不带水印、只写来源。`.docx`、`.xlsx`、`.pptx` 的打开编辑保存，商业版里它们的模板、启用宏与放映格式（`.dotx`、`.docm`、`.dotm`、`.xltx`、`.xlsm`、`.xltm`、`.potx`、`.potm`、`.pptm`、`.ppsx`、`.ppsm`，社区版打不开），以及打开 PDF、OFD 都免费，不读证书。

## 文件格式

| `suite` | 可打开 | 可导出（`save`、另存、`export` 的目标） |
| --- | --- | --- |
| `document` | `.docx`（包括设了打开密码的文件）；商业版另可打开 `.dotx`、`.docm`、`.dotm`（只能打开，见[OOXML 模板与启用宏的格式](#ooxml-variants)）、`.doc`、`.dot`、`.wps`、`.wpt`（只能打开，见 [WPS 格式](#wps)）、`.txt`、`.rtf`（只能打开，见 [TXT 与 RTF](#txt-rtf)）、`.uot`、`.odt` | `.docx`；商业版另可导出 `.pdf`、`.ofd`、`.uot`、`.odt` |
| `sheet` | `.xlsx`（包括设了打开密码的文件）；商业版另可打开 `.xltx`、`.xlsm`、`.xltm`（只能打开）、`.xls`、`.xlt`、`.et`、`.ett`（只能打开）、`.uos`、`.csv`、`.ods` | `.xlsx`；商业版另可导出 `.pdf`、`.ofd`（同上）、`.uos`、`.csv`、`.ods` |
| `presentation` | `.pptx`（包括设了打开密码的文件）；商业版另可打开 `.potx`、`.potm`、`.pptm`、`.ppsx`、`.ppsm`（只能打开）、`.ppt`、`.pot`、`.dps`、`.dpt`（只能打开）、`.uop`、`.odp` | `.pptx`；商业版另可导出 `.pdf`、`.ofd`（同上）、`.uop`、`.odp` |
| `pdf` | `.pdf`；商业版另可打开 `.ofd`（转成 PDF） | `.pdf`（写出任何 `.pdf` 要商业版证书；社区版 1.0.0 起无证书时返回 `license-required`，不写文件）；商业版另可导出 `.ofd`，以及 `.docx`、`.xlsx`、`.pptx`（转换，只写副本） |

公开发布的 runtime 是 OfficeSDK 社区版（`--edition` 输出 `community`），能打开上表的 `.docx`、`.xlsx`、`.pptx`、`.pdf`，设了打开密码的 `.docx`、`.xlsx`、`.pptx` 也可以打开（见[文件密码](#文件密码)）。它按文件名拒绝 `.doc`、`.xls`、`.ppt`、二进制模板 `.dot`、`.xlt`、`.pot`、WPS 格式（见 [WPS 格式](#wps)），以及（自本版本起）OOXML 模板、启用宏与放映的格式（见[OOXML 模板与启用宏的格式](#ooxml-variants)）：`open`、`import` 的源文件是这些扩展名时，返回 `legacy-format-unsupported`，不读这个文件（`open` 不建立记录，`import` 不改动已有记录）。内容实际是 `.doc`、`.xls`、`.ppt` 的其他扩展名文件（未加密的 OLE 复合文件，例如改名为 `.xlsx` 的 `.xls`），`open` 与 `import` 同样返回这个码。请用户先在 Office 等软件里把文件另存为 `.docx`、`.xlsx`、`.pptx` 再打开。OfficeSDK 商业版（`--edition` 输出 `full`）另可打开 `.doc`、`.xls`、`.ppt` 与 `.dot`、`.xlt`、`.pot`，分别得到 `document`、`sheet`、`presentation`；保存时同样只写上表「可导出」的格式，这些文件需另存为 `.docx`、`.xlsx`、`.pptx`。

保存与导出写与原文件同类的文件。写出 `.pdf`（含 PDF 套件保存或导出 `.pdf`）要商业版证书；社区版 1.0.0 起无证书时返回 `license-required`，不写文件。跨格式转换只有导出 PDF、读写 OFD、读写 UOF、表格读写 CSV 与 ODS、文稿与幻灯片读写 ODT 与 ODP 和 PDF 转文稿、表格、幻灯片，都只有 OfficeSDK 商业版提供（见下文[导出 PDF](#导出-pdf)、[OFD](#ofd)、[UOF](#uof)、[CSV 与 ODS](#csv-ods)、[ODT 与 ODP](#odt-odp)、[PDF 转文稿、表格、幻灯片](#pdf-to-office)）；`.docx`、`.xlsx`、`.pptx` 不能写成 `.doc`、`.xls`、`.ppt`，WPS 格式，模板、启用宏与放映的格式（`.dot`、`.dotx`、`.dotm`、`.docm`、`.xlt`、`.xltx`、`.xltm`、`.xlsm`、`.pot`、`.potx`、`.potm`、`.pptm`、`.ppsx`、`.ppsm`），`.rtf`、`.txt` 或图片，两种构建相同；`.csv`、`.ods` 只有商业版的表格能写，`.odt`、`.odp` 只有商业版的文稿、幻灯片能写。目标不在「可导出」列时返回 `unsupported-format`，响应带中文 `hint` 说明各类文档能写的格式；runtime 在提交合并与写盘之前返回，不写任何文件，编辑不会丢失，仍在记录里。0.3.0-rc.18 及以前 sheet 写成 `.xls` 时返回成功、内容却是 `.xlsx`，现在同样返回 `unsupported-format`。`new` 可以新建 `document`、`sheet`、`presentation` 与 `pdf`（PDF 为一页空白 A4）。

### OOXML 模板与启用宏的格式 {#ooxml-variants}

OfficeSDK 商业版能打开 Office 的模板、启用宏和放映的文件（社区版自本版本起不能，见本节末条）：`.dotx`、`.docm`、`.dotm` 按 `document` 打开，`.xltx`、`.xlsm`、`.xltm` 按 `sheet` 打开，`.potx`、`.potm`、`.pptm`、`.ppsx`、`.ppsm` 按 `presentation` 打开（扩展名不分大小写；其中 `.xltm`、`.potm`、`.pptm`、`.ppsx`、`.ppsm` 要 ready 的 `capabilities` 含 `"ooxmlVariants2"`）。OfficeSDK 商业版另可打开老的二进制模板 `.dot`、`.xlt`、`.pot`（分别按 `document`、`sheet`、`presentation`），规则与 `.doc`、`.xls`、`.ppt` 相同。ready 的 `capabilities` 含 `"ooxmlVariants"` 时，表示当前 runtime 能打开这些格式，并且会在 `open`、`import` 的成功响应里带 `warnings`（见下）；`.dot`、`.xlt`、`.pot` 能不能打开，与 `.doc`、`.xls`、`.ppt` 一样看 `license-status` 返回的 `formats.legacyOffice`。

- 打开：打开模板就是编辑这个模板文件本身。设了打开密码的 `.dotx`、`.docm` 等与 `.docx` 一样走[文件密码](#文件密码)流程。
- 不能写回：这九种格式 runtime 都不能写。绑定它们的文档有改动时，`save` 写回原文件返回 `unsupported-format`；另存、导出为这些扩展名也返回 `unsupported-format`，`hint` 里写明它们打开后要另存为 `.docx`、`.xlsx`、`.pptx`。runtime 在提交合并和写盘之前返回，编辑仍在记录里。没有改动的文档 `save` 不写文件，直接成功（与 `.doc` 相同）。
- 另存为标准格式：另存为 `.docx`、`.xlsx`、`.pptx` 成功并改绑到新文件，之后照常保存。其他导出（例如商业版导出 `.pdf`）与从 `.docx`、`.xlsx`、`.pptx` 打开的文档相同。
- 宏：`.docm`、`.dotm`、`.xlsm`、`.xltm`、`.pptm`、`.potm`、`.ppsm` 打开时会去掉其中的宏（VBA），编辑和保存后的文件都不再含宏。文件里有宏，或者文件设了打开密码、打开前看不到里面有没有宏时，`open`、`import` 的成功响应另带 `warnings`：

  ```json
  {"ok":true,"documentId":"…","suite":"document","content":"…","unsaved":false,
   "warnings":[{"code":"macros-removed","hint":"此文件包含宏（VBA），OfficeSDK 打开时已移除宏，编辑、保存后的文件都不再含宏；请另存为 .docx"}]}
  ```

  表格的 `hint` 末尾是 `.xlsx`，幻灯片的末尾是 `.pptx`。只要文档还绑定在这个带宏的文件上，每次打开都会带；另存为 `.docx`、`.xlsx`、`.pptx` 改绑后就不再带。没有宏的文件不带。
- `warnings` 的用法：可选键，没有要说明的事时不出现，不算在成功响应的必有字段里。每一项有 `code`（固定的英文短码，Host 按它判断）和 `hint`（可以直接展示的中文说明）。打开已经成功，它不是错误：Host 把 `hint` 告诉用户即可（例如提示条）；不认识的 `code`，或者不认识整个键，忽略就行。目前只有 `macros-removed`。
- 限制：`.dot`、`.xlt`（以及 `.doc`、`.xls`）里的宏同样不保留，但不带 `warnings`。设了打开密码的带宏文件打开前看不到内容，一律带 `macros-removed`，即使文件里其实没有宏。WPS 格式、`.odt`、`.odp` 与 `.txt`、`.rtf` 见 [WPS 格式](#wps)、[ODT 与 ODP](#odt-odp)、[TXT 与 RTF](#txt-rtf)。
- 版本与证书：`.dotx`、`.docm`、`.dotm`、`.xltx`、`.xlsm`、`.xltm`、`.potx`、`.potm`、`.pptm`、`.ppsx`、`.ppsm` 在商业版属于免费功能 `ooxml_edit`，不读证书。自本版本起社区版只打开 `.docx`、`.xlsx`、`.pptx`：按文件名拒绝这十一种，返回 `legacy-format-unsupported`（`reason: "edition"`，`hint` 为「当前版本只支持 .docx/.xlsx/.pptx，不支持 Office 模板、启用宏与放映格式（.dotx/.docm/.dotm/.xltx/.xlsm/.xltm/.potx/.potm/.pptm/.ppsx/.ppsm），请先另存为 .docx/.xlsx/.pptx；这些格式仅商业版提供」），不读文件、不读证书，ready 的 `capabilities` 不含 `"ooxmlVariants"`、`"ooxmlVariants2"`；扩展名是 `.docx`、`.xlsx`、`.pptx` 而内容是这些格式的文件交给转换器，返回 `convert-failed`。`.dot`、`.xlt`、`.pot` 只有商业版能打开，证书卡点开启时需要商业版证书 `commercial`（与 `.doc`、`.xls`、`.ppt` 相同）。社区版按文件名拒绝它们，返回 `legacy-format-unsupported`，`hint` 为「当前版本不支持 .doc/.xls/.ppt（含模板 .dot/.xlt/.pot）与 WPS（.wps/.wpt/.et/.ett/.dps/.dpt）格式，请改用 .docx/.xlsx/.pptx」；改名成 `.dotx`、`.docm` 等的 `.doc` 文件同样按内容拒绝。

### 导出 PDF

OfficeSDK 商业版的 macOS、Windows、Linux 与 HarmonyOS 包可以把文稿、表格、幻灯片导出为 PDF：`export` 的 `target` 扩展名为 `.pdf`（不分大小写），或 `save` 带扩展名为 `.pdf` 的 `target`。PDF 渲染只用 `<工作根>/user-fonts`（Host 在启动 runtime 之前放好）、runtime 包内的保底字体 `okfont/` 与系统字体目录里的字体，并按文档里写的字体名找（如等线、宋体、微软雅黑、Calibri）。Windows 系统自带这些字体；macOS、Linux 与 HarmonyOS 通常没有。文档要的字体本机没装时，由转换器在字体目录里回退，回退不到的文字改用 `okfont/` 的保底字体，导出照常成功，但字形与分页和原文档不同（见下面「字体回退」）。包内 `okfont/` 缺失或不全（被删掉或改动过）时返回 `pdf-font-missing`，`hint` 说明怎么处理，不写任何文件；字体目录里一个字体文件都没有时，文稿、表格、幻灯片也都返回 `pdf-font-missing`。要让版式与原文档一致，Host 仍需准备文档用到的字体；Host 准备的字体，授权由 Host 负责。公开发布的 OfficeSDK 社区版不支持（社区版的包也不带 `okfont/`）。不支持时返回 `unsupported-format`，`hint` 说明原因，不写任何文件。`license-status` 返回的 `formats.officeToPdf` 表示当前 runtime 能否导出 PDF，为 `false` 时不要提供这个入口。

- 另存为 `.pdf` 只写一份副本：记录仍绑定原文件，未保存状态不变，成功响应带 `rebound: false`（见[文档会话](#文档会话)）。`pdf` 套件另存为 `.pdf` 在证书放行时照常改绑；社区版 1.0.0 起无证书时保存或导出 `.pdf` 返回 `license-required`，不写文件、不改绑。
- 字体目录：依次为 `<工作根>/fonts-ttf`（CFF 字体的转换缓存，见下）、`<工作根>/user-fonts`、包内 `okfont/`、系统字体目录，同名字体先用排在前面的；runtime 启动后第一次用到时确定，之后新放的字体要重启 runtime 才用上。
- 保底字体 `okfont/`：商业版包内自带 okfont-basic，`required/` 为 Carlito、Noto Sans SC、Noto Sans Symbols 2，`serif/` 为 Caladea、Noto Serif SC，`LICENSES/` 为这些字体的许可证（SIL OFL 1.1；Caladea 为 Apache-2.0）。字体按族名识别：文档点名 Carlito、Caladea、Noto Sans SC 等族时直接用它们，其余字体按名字找不到时才落到这里；它们与 Office 字体不同名，不会遮住本机已装的 Office 字体。桌面 runtime 在可执行文件所在目录找它，HarmonyOS 在 `resourceDir` 下找（见[嵌入模式](#嵌入模式-harmonyos)）。Noto Sans SC 是可变字体，用它画的文字在 PDF 里可能写成 Type3 字形，这部分文字复制、搜索的效果可能不好。缺 `okfont/` 时 runtime 的 stderr 日志保留转换器原文 `fallback fonts missing, deploy okfont-basic into the font dirs`。
- 字体回退：文稿、表格、幻灯片缺字体时都由转换器在字体目录里回退，runtime 不改文档里的字体名，也不复制、不改任何字体文件。转换器不保证落到本机的同类字体，版式按实际用到的字体排，与 Windows 上 Word 的分页不保证一致。macOS 上只有系统字体与 `okfont/` 时的已知情况：中文落到 `okfont/` 的 Noto Sans SC（PDF 里为 Type3 字形），宋体、仿宋、楷体、华文中宋等衬线字体也画成无衬线；韩文可能画成方框；只有 Windows 符号字体才有的字（例如 U+1D11E 𝄞）没有字体能画时整份导出返回 `pdf-font-missing`。要让版式与原文档一致，请把文档用到的字体放进 `<工作根>/user-fonts`。
- CFF 字体：`<工作根>/user-fonts` 里只有 CFF 轮廓的字体（例如官方发布的 Noto Sans CJK、思源黑体 OTF/OTC）由 runtime 在本机转成 TrueType 后使用，缓存在 `<工作根>/fonts-ttf/`，按源文件只转一次（Noto Sans CJK SC Regular 首次约 0.85 秒、占 18.6 MB），之后启动直接用；转不了的字体按缺失处理。只转 `user-fonts`，不转系统字体，转换结果只在本机缓存；商业字体请先确认授权允许格式转换。表格导出 PDF 暂时不用 `user-fonts` 里的字体（上游限制，与是否 CFF 无关）。
- PDF 不加密：设了文件密码的文档导出的 PDF 没有密码，原文件和密码不变。
- 同一个 runtime 一次只做一个转换：导出大文档的 PDF 时，其他文档的打开、保存、导出要等它完成。
- 个别内容会让整份 PDF 渲染失败：文稿、表格里字体目录中没有字体能画的字（例如辅助平面字符 U+1D11E）返回 `pdf-font-missing`，其他渲染失败返回 `convert-failed`；都不写文件，编辑仍在记录里。转换器出错导致的 `convert-failed` 可能带 `detail`（转换器的错误链，给开发者排查，不要解析或展示给用户）。

### OFD

OfficeSDK 商业版在能导出 PDF 的平台上（macOS、Windows、Linux x64/arm64、HarmonyOS arm64）还能读写 OFD，社区版不支持。ready 的 `capabilities` 含 `"ofd"`、`license-status` 返回的 `formats.ofd` 为 `true` 时表示当前 runtime 支持，为 `false` 时不要提供 OFD 入口。

- 导出、另存为 `.ofd`（扩展名不分大小写）：文稿、表格、幻灯片先转成 PDF 再转 OFD，PDF 直接转 OFD。只写一份副本，成功响应带 `rebound: false`，`.ofd` 不会成为绑定文件。字体、水印与导出 PDF 相同：缺字体时由转换器在字体目录里回退，回退不到时用包内 `okfont/`；`okfont/` 缺失或不全、或字体目录里一个字体文件都没有时返回 `pdf-font-missing`；转换失败返回 `convert-failed`，可能带 `detail`。
- 打开 `.ofd`：runtime 把它转成 PDF，按 PDF 打开（`suite` 为 `pdf`），记录仍绑定这个 `.ofd`，磁盘变化按 OFD 文件判断。只转 OFD 里的第一个文档。OFD 没有嵌入的字体只在 PDF 的字体目录里找（`<工作根>/user-fonts`、包内 `okfont/`、系统字体目录），找不到时用替代字体；字体目录里一个字体文件都没有时返回 `pdf-font-missing`。不是合法 OFD 的文件与损坏的 PDF 一样打开失败（`convert-failed`）。
- 从 `.ofd` 打开的文档不能 `save` 写回这个 `.ofd`，也不能另存、导出到同一个 `.ofd`，返回 `unsupported-format`：OFD → PDF → OFD 会丢掉电子签章和部分版式。请另存为 `.pdf`（像其他 PDF 另存一样改绑到新文件），或导出、另存为新的 `.ofd`。
- 不支持 OFD 的 runtime 写 `.ofd` 返回 `unsupported-format`，打开 `.ofd` 返回 `suite-missing`。
- 证书卡点开启时，写 `.ofd` 需要商业版证书 `commercial`；打开 `.ofd` 免费。

### UOF {#uof}

OfficeSDK 商业版（所有平台）还能打开、保存和导出 UOF（国家标准 GB/T 20916 的中文办公文档格式），社区版不支持。ready 的 `capabilities` 含 `"uof"`、`license-status` 返回的 `formats.uof`（与 `formats.otherFormats` 相同）为 `true` 时表示当前 runtime 支持，为 `false` 时不要提供 UOF 入口。

- 打开：`.uot`（文字）按 `document` 打开，`.uos`（电子表格）按 `sheet` 打开，`.uop`（演示）按 `presentation` 打开（扩展名不分大小写）。runtime 先把它转成 `.docx`、`.xlsx`、`.pptx` 再导入。
- 保存：从 UOF 打开的文档 `save` 写回原来的 UOF 文件；也可以另存为 `.docx`、`.xlsx`、`.pptx`（改绑到新文件），或导出、另存为 `.pdf`、`.ofd`（只写副本，同[导出 PDF](#导出-pdf)、[OFD](#ofd)）。
- 写成 UOF：文稿、表格、幻灯片可以导出或另存为同族的 UOF（文稿 `.uot`、表格 `.uos`、幻灯片 `.uop`）；另存改绑到 UOF 文件。写成别族的 UOF（例如文稿写 `.uos`）返回 `unsupported-format`。
- 不支持密码：打开 UOF 时忽略 `password`；写出的 UOF 不加密，设了打开密码的文档另存为 UOF 后不再带密码；绑定 UOF 文件的文档 `set-password` 返回 `protection-unsupported`。
- 证书卡点开启时，打开、导入和写 UOF 都需要商业版证书 `commercial`。扩展名 `.uof` 仍不支持：打开返回 `suite-missing`，写入返回 `unsupported-format`（`.ods` 见下文 [CSV 与 ODS](#csv-ods)，`.odt`、`.odp` 见 [ODT 与 ODP](#odt-odp)，`.rtf` 见 [TXT 与 RTF](#txt-rtf)）。
- 社区版打开、导入 UOF 返回 `legacy-format-unsupported`（`reason: "edition"`，`hint` 说明 UOF 仅商业版提供），写 UOF 返回 `unsupported-format`。

### CSV 与 ODS {#csv-ods}

OfficeSDK 商业版（所有平台）的表格还能打开、保存和导出 `.csv` 与 ODF 电子表格 `.ods`，社区版不支持。ready 的 `capabilities` 含 `"csv"`、`"ods"`，`license-status` 返回的 `formats.csv`、`formats.ods` 为 `true` 时表示当前 runtime 支持；为 `false` 时不要提供这两种格式。

- 打开：`.csv`、`.ods` 按 `sheet` 打开（扩展名不分大小写）；`save` 写回原文件，也可以另存为 `.xlsx`、`.uos`（改绑），或导出、另存为 `.pdf`、`.ofd`（只写副本）。表格（包括从 `.xlsx` 打开的）可以导出或另存为 `.csv`、`.ods`（另存改绑）；文稿、幻灯片、PDF 写这两种格式返回 `unsupported-format`。
- CSV 的读取：编码自动识别（UTF-8 带或不带 BOM、GBK、BIG5、Shift_JIS，识别不了时按 UTF-8；不支持 UTF-16）；分隔符只认半角逗号（分号、制表符分隔的文件会整行进第一列），支持双引号包裹、`""` 转义和字段内换行。打开后是一个工作表，名字取文件名；单元格只有文本，没有公式和格式。
- CSV 的写出：UTF-8 带 BOM、逗号分隔，公式写计算结果；只写一个工作表（默认第一个可见工作表），其他工作表、格式和公式不写进文件。
- 指定写哪张工作表：ready 的 `capabilities` 含 `"csvSheet"` 时，`export` 可以带 `sheetId`（页面工作表的 `id`），只写这张表；按 id 精确匹配，不按表名，隐藏表也可以。找不到这张表或 `sheetId` 为空串时返回 `sheet-not-found`，不写文件、不改记录，也不会换成别的表；`null` 等于不传。目标是这份文档自己绑定的 `.csv`（等于保存）时带 `sheetId` 返回 `unsupported-format`。`sheetId` 只对 `.csv` 目标生效，其他目标忽略。没有 `csvSheet` 的 runtime 对 `sheetId` 返回 `unknown-field`，所以要先看能力再传。runtime 的记录里仍保留完整工作簿：同一个工作根再打开这个文件看到的是完整内容，换一个工作根或在其他软件里打开才是 CSV 本身。
- ODS：读取时先转成 `.xlsx` 再导入，写出时先写 `.xlsx` 再转成 ODS，保留所有工作表。包里需要有 `styles.xml`、`meta.xml`（常见软件写的 ODS 都有）；加密的 ODS 不支持，返回 `convert-failed`。`.odt`、`.odp` 见下文 [ODT 与 ODP](#odt-odp)。
- 不支持密码：打开时忽略 `password`；写出的 `.csv`、`.ods` 不加密，设了打开密码的表格另存为它们后不再带密码；绑定它们的文档 `set-password` 返回 `protection-unsupported`。
- 证书卡点开启时，打开、导入和写 `.csv`、`.ods` 需要商业版证书 `commercial`（与 UOF 相同）。
- 社区版打开、导入 `.csv`、`.ods` 返回 `legacy-format-unsupported`（`reason: "edition"`，`hint` 分别说明 CSV、ODS 仅商业版提供），写它们返回 `unsupported-format`。

### ODT 与 ODP {#odt-odp}

OfficeSDK 商业版（所有平台）还能打开、保存和导出 ODF 文本 `.odt` 与 ODF 演示 `.odp`（与 `.ods` 同一个开关），社区版不支持。ready 的 `capabilities` 含 `"odf"`，`license-status` 的 `formats.odf` 为 `true` 时可用。

- 打开：`.odt` 按 `document`、`.odp` 按 `presentation` 打开（经 `.docx`、`.pptx` 转换）；`save` 写回原文件，也可以另存为 `.docx`、`.pptx`（改绑）。从 `.docx`、`.pptx` 打开的文稿、幻灯片也可以导出或另存为 `.odt`、`.odp`；表格、PDF 写这两种格式返回 `unsupported-format`。
- 版式与母版的保真度不如 `.docx`、`.pptx`。不支持密码：打开时忽略 `password`，写出不加密。
- 证书卡点开启时需要商业版证书 `commercial`。社区版打开、导入返回 `legacy-format-unsupported`（`hint` 说明 ODF 仅商业版提供），写入返回 `unsupported-format`。

### TXT 与 RTF {#txt-rtf}

OfficeSDK 商业版（所有平台）可以只读打开纯文本 `.txt` 与 RTF `.rtf`，社区版不支持。ready 的 `capabilities` 含 `"txt"`、`"rtf"`，`license-status` 的 `formats.txt`、`formats.rtf` 为 `true` 时可用。

- 两种格式都按 `document` 打开，只能打开：有改动时 `save` 写回、另存或导出为 `.txt`、`.rtf` 都返回 `unsupported-format`，要保存修改请另存为 `.docx`（改绑）。
- 纯文本自动识别编码（UTF-8 有无 BOM、GBK、BIG5、Shift_JIS、UTF-16 LE/BE），排成 A4 文稿，每行一段。不支持密码。
- 内容与扩展名不符（例如二进制文件改名为 `.txt`）返回 `convert-failed`，不建记录。
- 证书卡点开启时需要商业版证书 `commercial`。社区版打开、导入返回 `legacy-format-unsupported`（`hint` 说明纯文本、RTF 仅商业版提供）。

### Markdown 导出 PDF {#markdown-pdf}

`markdown` 套件（`.md`、`.markdown`）的打开与保存两种构建都有。OfficeSDK 商业版另可把 Markdown 导出或另存为 `.pdf`（ready 的 `capabilities` 含 `"markdownPdf"`，`license-status` 的 `formats.markdownPdf` 为 `true` 时可用）：标题、列表、表格、代码块保留，本地图片嵌入，远程图片只保留替代文字。另存为 `.pdf` 只写副本、不改绑定（`rebound: false`）；证书卡点、字体与错误码与文稿导出 PDF 相同（见[导出 PDF](#导出-pdf)）。社区版写 `.pdf` 返回 `unsupported-format`。Markdown 导出 `.ofd` 或图片暂不支持。

### WPS 格式 {#wps}

OfficeSDK 商业版可以只读打开 WPS 格式：`.wps`、`.wpt` 按 `document`，`.et`、`.ett` 按 `sheet`，`.dps`、`.dpt` 按 `presentation` 打开。ready 的 `capabilities` 含 `"wps"` 时可用，规则与 `.doc`、`.xls`、`.ppt` 相同：

- 不能写回 WPS 格式，要保存修改请另存为 `.docx`、`.xlsx`、`.pptx`（`save` 写回、另存或导出为 WPS 扩展名返回 `unsupported-format`）。
- 用标准 Office 加密设了打开密码的文件照常走[文件密码](#文件密码)流程；WPS 私有加密不支持，打开返回 `convert-failed`。WPS 私有的扩展内容不保证保留。
- 证书卡点开启时需要商业版证书 `commercial`。社区版按文件名拒绝，返回 `legacy-format-unsupported`。

### PDF 转文稿、表格、幻灯片 {#pdf-to-office}

OfficeSDK 商业版在能导出 PDF 的平台上（macOS、Windows、Linux x64/arm64、HarmonyOS arm64）还能把 PDF 转为文稿、表格、幻灯片，社区版不支持。ready 的 `capabilities` 含 `"pdfToOffice"`、`license-status` 返回的 `formats.pdfToOffice` 为 `true` 时表示当前 runtime 支持，为 `false` 时不要提供这个入口。

- 用法：`pdf` 套件的 `export`，或带 `target` 的 `save`（另存），目标扩展名为 `.docx`、`.xlsx`、`.pptx`（不分大小写）。runtime 把当前 PDF 内容（含未保存的修改）转换后写到目标；从 `.ofd` 打开的文档同样可以。其他扩展名（例如 `.doc`、`.txt`）仍返回 `unsupported-format`。
- 只写副本：不改变绑定和未保存状态，另存的成功响应带 `rebound: false`（与文稿、表格、幻灯片另存为 `.pdf` 相同）。要编辑转出的文件，用 `open` 打开它，得到 `document`、`sheet` 或 `presentation`。目标已被另一份打开中的文档占用时与导出相同：不带 `overwrite: true` 返回 `target-in-use`。
- 证书卡点开启时，导出和另存都需要商业版证书 `commercial`；没有证书时返回 `license-required`，证书不含 `commercial` 时返回 `feature-not-licensed`，`feature` 为 `commercial`，目标不写。打开 PDF 仍免费；文稿、表格、幻灯片保存为自己的 `.docx`、`.xlsx`、`.pptx` 不受影响。
- 水印：runtime 不加水印；PDF 转出的文件不带品牌水印与来源。
- 字体：转 `.xlsx`、`.pptx` 时，没有文字层的 PDF 借 PDF 的字体目录（`<工作根>/user-fonts`、包内 `okfont/` 与系统字体目录）按字形识别文字；转 `.docx` 不使用 `user-fonts`，只拿系统字体作参考。没有字体时照常转换，不会因此返回 `pdf-font-missing`。
- 与导出 PDF 一样，同一个 runtime 一次只做一个转换，转换期间其他命令要等它完成。转 `.xlsx`、`.pptx` 时转换器每次都会读取字体目录来识别字形（即使 PDF 本身有文字层也一样），比转 `.docx` 慢、占内存多。在一台 Apple 芯片的 Mac 上（系统自带字体）实测：1 页的合同样例转 `.docx` 不到 0.5 秒，2 到 3 页的表格、幻灯片样例转 `.xlsx`、`.pptx` 约 3 到 6 秒，runtime 峰值内存比转 `.docx` 时多约 0.6 到 0.7 GB；实际耗时随机器、字体数量和 PDF 内容变化。Host 把它当作耗时操作，显示进度，不要指望同一个 runtime 的其他命令立即返回。
- 不支持时返回 `unsupported-format`，`hint` 说明原因：社区版为「社区版暂不支持把 PDF 转为文稿、表格、幻灯片，PDF 只能保存或导出为 .pdf」，其他构建为「本平台的 Kit 暂不支持把 PDF 转为文稿、表格、幻灯片，PDF 只能保存或导出为 .pdf」。不写任何文件，不要提示购买。这条是 PDF→Office 没有能力时的格式错误（产品现有文案）；社区版保存 PDF 本身走证书卡点，无证书时返回 `license-required`，不是这一条。
- 个别 PDF 的内容转不成幻灯片（目前只有 `.pptx` 目标会这样）时返回 `unsupported-format`，`hint` 为「这个 PDF 含有无法转成幻灯片（.pptx）的内容，可以改为转成 .docx 或 .xlsx，或保留 .pdf」，另带 `detail`（转换器的诊断文本，记进日志，不要解析或展示给用户）。这种情况取决于文件内容：换一种目标或换一个文件可能就成功，Host 不要按错误码记下「这种格式不支持」。字体类失败返回 `pdf-font-missing`；其他转换失败返回 `convert-failed`，可能带 `detail`。都不写目标，PDF 的编辑仍在记录里。

## 错误码

失败响应带 `code`，Host 按 `code` 分支。全部错误码按场景列在[错误码](./errors.md)：每个码何时出现、下一步，以及没有收到响应时的[结果未知](./errors.md#结果未知)。

## 侧流帧

媒体与字体字节不进命令 JSON，走第 3 号描述符（Windows 上为两条单向管道）。每一块是 16 字节头加正文：

| 偏移 | 长度 | 含义 |
| --- | --- | --- |
| 0 | 8 | 大端无符号 64 位流编号 |
| 8 | 8 | 大端无符号 64 位正文长度 |
| 16 | 正文长度 | 文件字节 |

- 正文上限 1073741824 字节（1 GiB），超过时这条侧流失败；大的视频、音频用 `range` 分段读取。
- 命令响应里的 `stream` 是流编号的十进制字符串。字节可能早于对应的 JSON 响应到达，Host 按流编号缓存，等响应给出 `stream` 与 `length` 后再交给页面。

## 嵌入模式（HarmonyOS）

HarmonyOS 应用不能执行可执行文件，runtime 以 N-API 模块 `liboffline_kit.so` 运行在应用进程里。命令帧、侧流帧、命令与错误码同上。包内文件：`liboffline_kit.so`（放进 HAP 模块的 `libs/arm64-v8a/`）、ArkTS 类型声明 `index.d.ts`、三个 WebAssembly 文件、`guide/`、`release.json`、`LICENSE.md`，商业版另有 `okfont/`；没有 `offline-kit-runtime` 与 `compose-worker`。

Host 在应用沙箱里准备一个目录，作为 `resourceDir` 传给 `start`；社区版没有要放进去的文件。商业版要把整个 `okfont/` 目录放进 rawfile，启动前原样复制到 `resourceDir/okfont/`：文件名含方括号（例如 `NotoSansSC[wght].ttf`），不要改名，也不要漏掉或改动文件，缺失或不全时导出 PDF 返回 `pdf-font-missing`。

```ts
import kit from 'liboffline_kit.so';

const handle = kit.start(resourceDir, workDir, onFrame, onSide, onExit);
handle.send(frameBytes);      // 一条命令帧的 JSON 字节，不带长度前缀
kit.version();                // 与 offline-kit-runtime --version 相同的一行
kit.edition();                // 与 offline-kit-runtime --edition 相同：community 或 full
```

| 成员 | 说明 |
| --- | --- |
| `start(resourceDir, workDir, onFrame, onSide, onExit, maxFrameBytes?)` | 启动并立即返回 runtime 句柄。`resourceDir` 是资源沙箱目录（商业版放 `okfont/`），`workDir` 对应 `serve --work`；`onFrame` 收到去掉长度前缀的响应帧（第一条是 ready），`onSide` 收到侧流原始字节，`onExit` 在停止时调用（正常关闭为 `null`，失败为错误文本）；可选的 `maxFrameBytes` 声明 Host 能收的最大帧，不传时 67108864（见「帧上限」） |
| `handle.send(frame)` | 写一条命令帧（不带长度前缀）；超过生效的帧上限（默认 67108864 字节）直接抛错，属于明确失败 |
| `handle.sideWrite(bytes)` | 写侧流字节（插入媒体） |
| `handle.close()` | 等同结束 stdin，处理完已接受的命令后停止 |
| `version()` | 一行版本信息，与 `--version` 相同 |
| `releaseInfo()` | 发行信息 JSON 文本，与 `--version --json` 相同 |
| `edition()` | 构建类型 `community` 或 `full`，与 `--edition` 相同 |

- 一个应用进程同时只能有一个 runtime；第二次 `start` 以 `onExit` 报错结束。`close()` 之后可以用同一个 `workDir` 再次 `start`；同一个进程里换另一个 `workDir` 再 `start` 会启动失败（转换配置一个进程只加载一次），要换工作根需重启应用。
- Host 要一直持有 `start` 返回的句柄，它被回收时等同 `close()`。
- `production.json` 一个进程只加载一次，修改后要重启应用。runtime 通过进程环境变量 `CONFIG_PATH` 向内部转换器传递配置路径，应用的其他代码不要读写这个变量。
- 每次格式转换期间，runtime 会临时改写进程环境变量 `TMPDIR`，转换结束后恢复。嵌入模式下这就是应用自己的进程：应用代码不要在 runtime 工作时依赖 `TMPDIR`。
- 目前没有 stderr，启动错误经 `onExit` 交回。

## 发行信息

### release.json

runtime 包与页面整合包都带同一份发行信息：runtime 包根目录的 `release.json`（也是 `--version --json` 的输出），页面整合包的 `dist/release.json`（页面里用 `getReleaseInfo()` 读取）。

| 字段 | 说明 |
| --- | --- |
| `format` | 文件格式版本，目前为 `1` |
| `version` | 发行版本号 `X.Y.Z` 或 `X.Y.Z-rc.N` |
| `channel` | `stable`、`rc` 或 `dev` |
| `compat.protocolVersion` | 命令帧协议版本，等于 ready 帧的 `protocolVersion` |
| `compat.indexVersion` | 工作根关联表版本 |
| `compat.readsIndexVersions` | 还能打开的旧关联表版本 |
| `compat.catalogFormat` | 编辑器资源目录 `catalog.json` 的格式版本 |
| `compat.downgradeFloor` | 用这个版本写过的工作根，最低还能交给哪个版本的 runtime 打开 |
| `editors.<名>.version` | 内置的 Writer、Slide、Sheet、PDF 编辑器版本（键为 `writer`、`presentation`、`sheet`、`pdf`） |
| `page.package`、`page.version` | 页面整合包的包名与版本 |

### kit-manifest.json

每个版本的 GitHub Release 附带 `kit-manifest.json`，供需要在运行时下载 runtime 与编辑器资源的 Host 使用（文件名与字段里的「kit」即 runtime 包）。

| 字段 | 说明 |
| --- | --- |
| `v` | 清单格式版本，目前为 `1` |
| `officeKit` | `version`、`protocol`、`indexVersion`、`readsIndexVersions`、`downgradeFloor` |
| `sources` | runtime 包的下载源列表（GitHub Release 的 `v<版本>/` 目录） |
| `kit.<平台键>` | 每个平台一项：`status`、`file`、`size`、`sha256`、`integrity`、入口 `binary`（可执行文件）或 `module`（HarmonyOS 的 `liboffline_kit.so`），以及包内每个文件的摘要 `files` |
| `editor` | 页面整合包：`file`、`size`、`sha256`、`integrity`、资源根 `root`、npm 来源 `npm` 与 `sources`、资源文件摘要 `files`；带单文件页面包时另有 `bundle` |

`sha256`、`integrity` 用 SRI 写法（`sha256-<base64>`、`sha512-<base64>`）。

| 平台键 | target | 入口 |
| --- | --- | --- |
| `darwin-arm64` | `aarch64-apple-darwin` | `binary`：`offline-kit-runtime` |
| `darwin-x64` | `x86_64-apple-darwin` | `binary`：`offline-kit-runtime` |
| `linux-arm64` | `aarch64-unknown-linux-gnu` | `binary`：`offline-kit-runtime` |
| `linux-x64` | `x86_64-unknown-linux-gnu` | `binary`：`offline-kit-runtime` |
| `win32-arm64` | `aarch64-pc-windows-msvc` | `binary`：`offline-kit-runtime.exe` |
| `win32-x64` | `x86_64-pc-windows-msvc` | `binary`：`offline-kit-runtime.exe` |
| `openharmony-arm64` | `aarch64-unknown-linux-ohos` | `module`：`liboffline_kit.so` |

`status` 为 `stable` 表示已在该平台完成运行验收，`test` 表示随版本发布、仍在验证中。每个版本实际提供的平台以该版本的 Release 为准。

## 兼容性

- **协议版本**（ready 帧的 `protocolVersion`）变化或工作根关联表版本升级时，发行版本升 MAJOR；协议版本不同的 Host 与 runtime 不能混用。
- 协议内追加可选字段或错误码时，发行版本升 MINOR。Host 应忽略不认识的响应字段，对不认识的 `code` 按一般失败处理。
- `0.x` 期间，不兼容的变化可能只升 MINOR（例如某个套件的内容格式或必带字段变化），这时 Release 说明会写明升级须知。升级前对照 Release 说明，并以新版本 runtime 包内的 `guide/` 与 `guide/host-channel.json` 为准。
- 新 runtime 能打开 `readsIndexVersions` 列出的旧版本工作根；回退到旧 runtime 时，目标版本不能低于 `downgradeFloor`。
- editor 与 runtime 始终使用同一版本，见[版本与兼容性](./versioning.md)。

## 不在承诺范围内

下面这些可能在任何版本改变，Host 不要依赖：

- 工作根里的文件与目录结构（打开中的记录、关联表、转换临时目录）。Host 只把工作根交给 runtime，不读写其中内容。
- `production.json` 的字段含义。它由随包的转换器解释，runtime 只检查它是 JSON 对象。
- runtime 包里辅助文件（`compose-worker`、`mow_wasm*`）的调用方式与它们之间的协议。按[包内文件](#包内文件)的布局随 runtime 分发即可（HarmonyOS 另按 `resourceDir` 的要求复制 `okfont/`）。
- runtime 对进程环境变量（`CONFIG_PATH`、`TMPDIR`）的具体用法。
- stderr 上的文本，以及失败响应里英文 `error` 的措辞。
- 参考集成里 Host 自己的方法名、页面桥接方式与资源地址。runtime 只认上面的命令帧，不提供 HTTP 服务；页面加载资源、读取媒体所用的地址（自定义协议或本地 HTTP）由 Host 实现。
