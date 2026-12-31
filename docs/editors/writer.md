# Writer（文稿）

`suite: "document"`，打开 Word 文档（`.docx`）。公共配置项见[公共配置项](./index.md)。

## 模式

| 模式 | 额外要求 |
| --- | --- |
| `readonly` | 不接受 `nextChangeSetRevision` 与 `attachment.store` |
| `edit` | 必须传 `nextChangeSetRevision`：取 runtime `open` / `content` 响应中的同名字段。页面的变化从这个编号接着编，runtime 才能把它们接在未保存的修改之后 |

## Writer 专有配置项

| 配置项 | 必填 | 说明 |
| --- | --- | --- |
| `nextChangeSetRevision` | 编辑模式必填 | 见上 |
| `productFontCatalog` | 否 | 应用自带的产品字体目录。提供时优先使用；省略时只使用系统字体，并选择实际存在的兜底字体。省略且系统字体不可用时创建失败 |
| `user` | 否 | `{ uid, name, anonymous? }`，评论等需要作者身份的功能使用；请传稳定的用户标识。用户未登录、由应用分配匿名身份时传 `anonymous: true`，编辑器不把该用户视为文件创建者，限制编辑入口提示先登录；省略或 `false` 表示已登录 |
| `editRestriction` | 否 | 限制编辑服务。用 `createEditRestrictionServices(host)` 基于 runtime 的限制编辑命令创建 |
| `fileCreator` | 否 | 文档记录的创建者 ID：runtime 在 Writer 文档的 `open`、`content` 响应里给出的 `creatorId`，没有时传 `null`。给出后只有 `user.uid` 与它相同的用户可以管理限制编辑，其他人入口禁用并提示「仅文件创建者可执行此操作」；省略时本地用户即创建者。只在同时传 `editRestriction` 与 `user` 时生效 |
| `memberDirectory` | 否 | 限制编辑「指定成员」的成员目录：`{ recentContacts(), search({ keyword, page }), department({ departmentId, page, pageSize }), userInfo(userId) }`，成员 `id` 为云端账号的数字 ID。只在已登录（`user` 非 `anonymous`）时生效；不提供时「指定成员」与成员搜索置灰。「指定成员」规则只在当前会话生效，文档中有这类规则时保存返回 `protection-unsupported` |
| `link` | 否 | `{ generate(params) }`，由 Host 生成文件链接 |
| `help` | 否 | `{ helpCenter?, helpConsult? }`，帮助入口的处理动作；不提供时入口隐藏 |
| `onSdkError` | 否 | `(error: OfflineWriterError) => void`，接收编辑器报告的错误，含 `code`、`severity`（`info`/`warning`/`error`/`fatal`）、`retriable`、`message` |

## 语言

当前发行收录 `zh-CN` 与 `en-US`，方向只支持 `ltr`。

## 页面内接口 `api.writer`

| 成员 | 说明 |
| --- | --- |
| `Word`、`Office`、`OfficeExtension` | 当前文档的脚本接口（只读与编辑模式都可用）。只读模式下只用于读取，写入不会交给 runtime；编辑模式的写入与界面输入一样受限制编辑约束。`Word.Public.print` 透出（与编辑器 Cmd/Ctrl+P 同一条浏览器打印）；`Word.Public.export` 与 `Word.History` 不透出 |
| `bookmarks.list({ limit })` | 列出书签的展示字段 |
| `exportSnapshot()` | 返回页面当前文档的 JSON 快照，可与 runtime 合并后的内容对照 |
| `getProfileIdentity()`、`isDisposed()` | 编辑器标识与编辑器句柄是否已失效（页面销毁后再访问接口对象会抛出 `disposed`） |

完整的 `Word` 接口类型从子入口导入（需要安装 `@types/react`）：

```ts
import type { WriterJsApi } from "@officesdk/officesdk-core-editor/writer-types";

if (editor.suite === "document") {
  const word = editor.api.writer.Word as Omit<WriterJsApi["Word"], "History">;
  const text = await word.run(async (context) => {
    const body = context.document.body;
    body.load("text");
    await context.sync();
    return body.text;
  });
}
```

页面销毁后，已取出的接口对象都会失效。让 AI 经 `Word.run` 修改文档的示例见[用 JS API 修改文档](../guide/ai-editing.md#writer)。

## 内容安全策略

Writer 通过 `data:` 地址加载内置模型，页面的 CSP 须允许 `connect-src 'self' data:`。其他资源来源仍应限制为 Host 的受控地址。

## 全屏

状态栏「全屏」让 Writer 编辑器容器进入浏览器全屏（`requestFullscreen()`），铺满屏幕；Esc 或「退出全屏」恢复。Writer 通过
页面的 `fullscreenchange` 同步按钮状态，不需要 Host 转发全屏事件。

Electron Host 若设置了 `session.setPermissionRequestHandler`，须对 `fullscreen` 回调 `true`：被拒时 Electron 中的
`requestFullscreen()` 既不完成也不报错，按钮会一直显示「正在处理」。

```ts
session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) => {
  callback(["fullscreen", "clipboard-read", "clipboard-sanitized-write"].includes(permission));
});
```

元素全屏只铺满承载页面的 `webContents`。Host 若把编辑器放在 `WebContentsView` 等子视图中、上方还有 Host 自己的界面，
需要监听该 `webContents` 的 `enter-html-full-screen` / `leave-html-full-screen`，进入时把视图铺满窗口并隐藏 Host 顶栏，
退出时恢复布局。

## 示例

```ts
const editor = await createOfflineEditor({
  container,
  suite: "document",
  mode: "edit",
  content: opened.content,
  nextChangeSetRevision: opened.nextChangeSetRevision,
  file: { name: "合同.docx" },
  language: "zh-CN",
  direction: "ltr",
  resources,
  fontProvider,
  productFontCatalog,
  user: { uid: "u-1", name: "Alice" },
  assets: { baseUrl: "app-assets://document/", resolveReadUrl },
  attachment: { store: mediaStore },
  onSdkError: (error) => console.warn(error.code, error.message),
});
```
