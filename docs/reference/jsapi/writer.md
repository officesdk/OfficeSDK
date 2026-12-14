# Writer（文稿）JS API 参考

Writer 的页面接口是 Office.js 风格的 `Word` 命名空间：在 `Word.run` 的批处理里 `load` 需要的属性，`context.sync()` 之后读取或修改。入口是 `editor.api.writer.Word`，只读与编辑模式都可以读取；写入只在编辑模式下进行，并与界面输入一样受限制编辑约束。怎样把它用在 AI 修改里，见[用 JS API 修改文档](../../guide/ai-editing.md#writer)。

<!--@include: ./_version.md-->

状态的含义见[总览](./index.md#状态)。每个对象都有的通用成员（`load()`、`set()`、`toJSON()`、`track()`、`untrack()`、`context`、`isNullObject`）不在下面逐个列出。

## 概览

<!--@include: ./_writer-summary.md-->

## 入口与运行方式 {#entry}

| 成员 | 说明 |
| --- | --- |
| `Word.run(batch)` | 运行一个批处理；`batch` 收到 `Word.RequestContext`，经 `context.document` 访问文档 |
| `editor.api.writer.Office`、`OfficeExtension` | Office.js 的公共命名空间（错误类型 `OfficeExtension.Error` 等） |
| `editor.api.writer.getProfileIdentity()`、`isDisposed()` | 编辑器标识；页面销毁后为 `true` |

需要完整的 `Word` 类型时，从子入口 `@officesdk/officesdk-core-editor/writer-types` 导入 `WriterJsApi`（需要安装 `@types/react`），见 [Writer 编辑器配置](../../editors/writer.md#页面内接口-api-writer)。

```ts
if (editor.suite === "document") {
  const { Word } = editor.api.writer as { Word: any };
  const summary = await Word.run(async (context: any) => {
    const body = context.document.body;
    const paragraphs = body.paragraphs;
    body.load("text");
    paragraphs.load("items/text,items/style");
    await context.sync();
    return { length: body.text.length, paragraphs: paragraphs.items.length };
  });
  console.log(summary);
}
```

## 文档与运行时 {#document}

`Document` 是文档的根对象：正文、节、内容控件、样式、文档属性与修订模式都从这里取。`getSelection()` 返回用户当前的选区，`search()` 在全文查找。

```ts
if (editor.suite === "document") {
  const { Word } = editor.api.writer as { Word: any };
  await Word.run(async (context: any) => {
    // 打开修订，后续修改以修订形式出现，用户可以逐条接受或拒绝。
    context.document.changeTrackingMode = "TrackAll";
    const selection = context.document.getSelection();
    selection.load("text");
    await context.sync();
    console.log("选中的文字：", selection.text);
  });
}
```

<!--@include: ./_writer-document.md-->

## 文档属性与自定义数据 {#properties}

文档内置属性（标题、作者、关键词等）、自定义属性、设置项与自定义 XML 部件。自定义 XML 部件目前只能新增和读取，修改与删除暂不支持。

<!--@include: ./_writer-properties.md-->

## 正文、段落、区域与节 {#text}

正文（`Body`）、段落（`Paragraph`）、区域（`Range`）和节（`Section`）是读写文字的主要对象。插入用 `insertText`、`insertParagraph`、`insertTable`、`insertBreak` 等，位置参数与 Office.js 相同（`"Start"`、`"End"`、`"Before"`、`"After"`、`"Replace"`）。按 HTML、OOXML 或整份文件插入暂不支持。

```ts
if (editor.suite === "document") {
  const { Word } = editor.api.writer as { Word: any };
  await Word.run(async (context: any) => {
    const results = context.document.body.search("季度目标", { matchCase: true });
    results.load("items");
    await context.sync();
    for (const range of results.items) {
      range.font.highlightColor = "#FFF2CC";   // 把查到的文字高亮
    }
    context.document.body.insertParagraph("以上目标由 AI 标出。", "End");
    await context.sync();
  });
}
```

<!--@include: ./_writer-text.md-->

## 字符格式与样式 {#styles}

`Font` 设置加粗、颜色、字号等字符格式；`Style` 与 `StyleCollection` 管理文档样式，可以用 `addStyle()` 新增、用 `importStylesFromJson()` 导入。

<!--@include: ./_writer-styles.md-->

## 列表 {#lists}

把段落加入列表（`attachToList`）、开始新列表（`startNewList`），按级别设置项目符号、编号、缩进与起始编号。

<!--@include: ./_writer-lists.md-->

## 表格 {#tables}

插入表格（`insertTable`，传二维字符串数组）、增删行列、合并与拆分单元格、设置样式与边框。

```ts
if (editor.suite === "document") {
  const { Word } = editor.api.writer as { Word: any };
  await Word.run(async (context: any) => {
    const table = context.document.body.insertTable(3, 2, "End", [
      ["城市", "收入"],
      ["北京", "1280"],
      ["上海", "1460"],
    ]);
    table.headerRowCount = 1;
    table.styleFirstColumn = false;
    table.addRows("End", 1, [["合计", "2740"]]);
    await context.sync();
  });
}
```

<!--@include: ./_writer-tables.md-->

## 内容控件 {#content-controls}

富文本内容控件可以插入、按标记或标题查找、读写内容并设置是否可编辑、可删除。复选框、下拉列表与组合框内容控件的专有成员暂不支持。

<!--@include: ./_writer-content-controls.md-->

## 批注、修订与标注 {#review}

批注可以新增（`Range.insertComment`）、回复、标记解决与删除；修订可以读取，并在集合上整体接受或拒绝（`acceptAll`、`rejectAll`），单条修订的 `accept()`、`reject()` 暂不支持。

```ts
if (editor.suite === "document") {
  const { Word } = editor.api.writer as { Word: any };
  await Word.run(async (context: any) => {
    const first = context.document.body.paragraphs.getFirst();
    first.getRange("Whole").insertComment("建议把标题改得更具体一些。");
    const changes = context.document.body.getTrackedChanges();
    changes.load("items");
    await context.sync();
    console.log("修订条数：", changes.items.length);
  });
}
```

<!--@include: ./_writer-review.md-->

## 域、脚注尾注与图片 {#fields}

域（读取结果、更新、锁定）、脚注与尾注（插入、删除、读取正文）、嵌入式图片（按 Base64 插入、调整大小、设置替代文字）。

<!--@include: ./_writer-fields.md-->

## 与 Word（Office.js）的差异 {#differences}

写法与 Office.js 的 Word API 相同，下面是不同之处：

- **只列出经过确认的成员。** 上面成员表里没有的成员（包括 Office.js 有的成员）不在本参考的范围内，不保证可用。
- **暂不支持的成员**（表里标「暂不支持」）在类型上存在，调用会被拒绝：
  - 按 HTML、OOXML 或整份文件插入：`insertHtml`、`insertOoxml`、`insertFileFromBase64`（`Body`、`Paragraph`、`Range`、`ContentControl`、`InlinePicture`、`Document`）。
  - 复选框、下拉列表、组合框内容控件的专有成员，以及内容控件选项（`ContentControlListItem`）。
  - 单条修订的 `accept()`、`reject()`：请用修订集合的 `acceptAll()`、`rejectAll()`。
  - 自定义 XML 部件的修改与删除；`Document.save()`、`close()`；`Application.openDocument()`、`retrieveStylesFromBase64()`。保存由 Host 经 runtime 完成，见[打开、编辑、保存](../../guide/open-edit-save.md)。
- **只读成员**用于读取、定位或监听，本身不修改文档；需要修改时用表里标「已支持」的成员（例如 `range.font.bold = true` 修改的是 `Font` 的可写属性）。
- 修改经编辑器的 `change` 事件交给 runtime 合并保存，与界面编辑相同；只读页面上的写入不会被保存。

## 相关页面

- [JS API 参考总览](./index.md)、[错误码与宿主接入](./errors-host.md)
- [用 JS API 修改文档](../../guide/ai-editing.md)
- <a href="../../api/types#offlinewriterapi">OfflineWriterApi</a>（页面接口类型）
