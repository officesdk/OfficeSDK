# Slide（幻灯片）JS API 参考

Slide 的页面接口是 Office.js 风格的 `PowerPoint` 命名空间：在 `PowerPoint.run` 的批处理里 `load` 需要的属性，`context.sync()` 之后读取或修改。入口是 `editor.api.presentation.getJsApi()`，返回绑定到当前编辑器的 `PowerPoint`、`Office`、`OfficeExtension`。回滚 AI 的修改用 `editorInternals()` 的编辑历史，见[用 JS API 修改文档](../../guide/ai-editing.md#presentation)。

<!--@include: ./_version.md-->

状态的含义见[总览](./index.md#状态)。每个对象都有的通用成员（`load()`、`set()`、`toJSON()`、`track()`、`untrack()`、`context`、`isNullObject`）不在下面逐个列出。

## 概览

<!--@include: ./_presentation-summary.md-->

## 入口与运行方式 {#entry}

| 成员 | 说明 |
| --- | --- |
| `getJsApi().PowerPoint.run(batch)` | 运行一个批处理；`batch` 收到 `PowerPoint.RequestContext`，经 `context.presentation` 访问幻灯片文件 |
| `getJsApi().Office`、`OfficeExtension` | Office.js 的公共命名空间（错误类型 `OfficeExtension.Error` 等） |
| `getJsApi().isDisposed()` | 编辑器卸载或销毁后为 `true`；返回的对象没有 `dispose()`，随编辑器一起失效 |
| `editorInternals()` | 编辑历史：`getDocument()`、`undo()`、`redo()`、`on("commit" \| "state-change")` |
| `exportSnapshot()` | 返回页面当前幻灯片文件的 JSON 快照（字符串） |

页面整合包把命名空间声明为 `object`，按 Office.js 的写法使用即可，示例里用 `as { PowerPoint: any }` 取出。

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  const outline = await PowerPoint.run(async (context: any) => {
    const slides = context.presentation.slides;
    slides.load("items/id,items/index");
    await context.sync();
    const result: { id: string; shapes: number }[] = [];
    for (const slide of slides.items) {
      const shapes = slide.shapes;
      shapes.load("items/name");
      await context.sync();
      result.push({ id: slide.id, shapes: shapes.items.length });
    }
    return result;
  });
  console.log(outline);
}
```

## 幻灯片文件与运行时 {#presentation}

`Presentation` 是根对象：幻灯片、母版、文档属性、标签、自定义 XML 与绑定都从这里取。`getSelectedSlides()`、`getSelectedShapes()`、`getSelectedTextRange()` 读取用户当前的选择；`setSelectedSlides()` 切换到要展示给用户的幻灯片；`insertSlidesFromBase64()` 从另一份幻灯片文件插入幻灯片。

<!--@include: ./_presentation-presentation.md-->

## 文档属性与自定义数据 {#properties}

文档内置属性、自定义属性、标签（挂在幻灯片文件、幻灯片或形状上的键值对）、自定义 XML 部件与绑定。

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  await PowerPoint.run(async (context: any) => {
    // 给第一页打上标签，之后可以按标签找回它。
    context.presentation.slides.getItemAt(0).tags.add("SECTION", "summary");
    context.presentation.properties.title = "2026 年第三季度经营回顾";
    await context.sync();
  });
}
```

<!--@include: ./_presentation-properties.md-->

## 幻灯片、母版与版式 {#slides}

新增幻灯片（可指定版式与母版）、调整顺序（`moveTo`）、套用版式（`applyLayout`）、删除，以及把幻灯片导出为单独的幻灯片文件或渲染成图片。`Slide`、`SlideMaster`、`SlideLayout` 的 `themeColorScheme` 不能 `load`，但可以直接调用它的 `getThemeColor()`、`setThemeColor()`。

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  await PowerPoint.run(async (context: any) => {
    const layouts = context.presentation.slideMasters.getItemAt(0).layouts;
    layouts.load("items/id,items/name");
    await context.sync();
    const blank = layouts.items.find((layout: { name: string }) => layout.name === "Blank") ?? layouts.items[0];
    context.presentation.slides.add({ layoutId: blank.id });
    await context.sync();
  });
}
```

<!--@include: ./_presentation-slides.md-->

## 背景 {#backgrounds}

幻灯片、版式与母版的背景：纯色、渐变、图案、图片或纹理填充，是否沿用母版背景、是否隐藏背景图形。

<!--@include: ./_presentation-backgrounds.md-->

## 形状 {#shapes}

添加文本框、几何形状、线条与表格，组合与取消组合，调整位置、大小、旋转与叠放次序，设置填充、线条与超链接。

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  await PowerPoint.run(async (context: any) => {
    const shapes = context.presentation.slides.getItemAt(0).shapes;
    const box = shapes.addTextBox("由 AI 生成的要点", { left: 60, top: 80, width: 420, height: 60 });
    box.name = "ai-summary";
    box.fill.setSolidColor("#F3F6FF");
    box.lineFormat.color = "#3C6DF0";
    box.textFrame.textRange.font.size = 20;
    box.textFrame.textRange.font.bold = true;
    await context.sync();
  });
}
```

<!--@include: ./_presentation-shapes.md-->

## 文本 {#text}

文本框（`TextFrame`：边距、自动调整、对齐、换行）、文字区域（`TextRange`：内容、子区域、超链接、选中）、字体与段落格式、项目符号。

<!--@include: ./_presentation-text.md-->

## 表格 {#tables}

表格的行列增删、单元格合并与拆分、单元格文字与格式、边框、边距与表格样式设置。用 `ShapeCollection.addTable()` 插入表格，用 `Shape.getTable()` 取已有表格。

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  await PowerPoint.run(async (context: any) => {
    const shape = context.presentation.slides.getItemAt(0).shapes.addTable(3, 2, {
      values: [["城市", "收入"], ["北京", "1280"], ["上海", "1460"]],
      left: 60, top: 180, width: 420,
    });
    const table = shape.getTable();
    table.styleSettings.isFirstRowHighlighted = true;
    table.rows.add(undefined, 1);                     // 在末尾加一行，再写入单元格
    table.getCellOrNullObject(3, 0).text = "合计";
    table.getCellOrNullObject(3, 1).text = "2740";
    await context.sync();
  });
}
```

<!--@include: ./_presentation-tables.md-->

## 超链接 {#hyperlinks}

文字区域与形状上的超链接：读取地址与提示文字、新增、删除，并找回超链接所在的形状或文字。

<!--@include: ./_presentation-hyperlinks.md-->

## 与 PowerPoint（Office.js）的差异 {#differences}

写法与 Office.js 的 PowerPoint API 相同，下面是不同之处：

- **只列出经过确认的成员。** 上面成员表里没有的成员（包括 Office.js 有的成员，例如敏感度标签相关的类）不在本参考的范围内，不保证可用。
- **类型放宽**：枚举类型的属性与参数在本 SDK 的类型里写作 `string`，取值仍是 Office.js 的枚举值（例如 `"Center"`、`"AutoSizeShapeToFitText"`）。
- **签名不同**：个别方法多一个可选参数或返回类型不同，见下表。
- `themeColorScheme`（`Slide`、`SlideMaster`、`SlideLayout`）不能 `load`，可以直接调用其方法。
- **id 格式不同**：形状与幻灯片的 id（例如 `Shape.id`、`Slide.id`）不是 PowerPoint 的数字格式。按 PowerPoint 格式拆解 id 的代码（例如去掉 `"256#"` 前缀、`parseInt(shape.id)`）会出错；请把 id 当作不透明的字符串，只比较是否相等。
- 修改经编辑器的 `change` 事件交给 runtime 合并保存，与界面编辑相同；编辑历史可以撤销 AI 的修改，见[回滚 AI 的修改](../../guide/ai-editing.md#回滚-ai-的修改)。

<!--@include: ./_presentation-differences.md-->

## 相关页面

- [JS API 参考总览](./index.md)、[错误码与宿主接入](./errors-host.md)
- [kit 的 PowerPoint Office.js 参考](../../guide/kit-officejs.md)：同一种写法，在不打开编辑器的情况下处理文件（后续提供）
- <a href="../../api/types#offlinepresentationapi">OfflinePresentationApi</a>（页面接口类型）
