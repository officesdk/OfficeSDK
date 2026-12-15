# Slide (PowerPoint) JS API reference

The Slide page API is the Office.js-style `PowerPoint` namespace: inside a `PowerPoint.run` batch, `load` the properties you need, then read or change them after `context.sync()`. The entry point is `editor.api.presentation.getJsApi()`, which returns `PowerPoint`, `Office` and `OfficeExtension` bound to the current editor. To roll an AI edit back, use the editing history of `editorInternals()`; see [Edit documents with the JS API](../../guide/ai-editing.md#presentation).

<!--@include: ./_version.md-->

For what each status means, see the [overview](./index.md#status). The common members every object has (`load()`, `set()`, `toJSON()`, `track()`, `untrack()`, `context`, `isNullObject`) are not listed one by one.

## Overview

<!--@include: ./_presentation-summary.md-->

## Entry point and batches {#entry}

| Member | Description |
| --- | --- |
| `getJsApi().PowerPoint.run(batch)` | Runs a batch; `batch` receives a `PowerPoint.RequestContext` and reaches the presentation through `context.presentation` |
| `getJsApi().Office`, `OfficeExtension` | Office.js common namespaces (the `OfficeExtension.Error` type and so on) |
| `getJsApi().isDisposed()` | `true` once the editor is unmounted or destroyed; the object has no `dispose()` and stops working with the editor |
| `editorInternals()` | Editing history: `getDocument()`, `undo()`, `redo()`, `on("commit" \| "state-change")` |
| `exportSnapshot()` | Returns a JSON snapshot (string) of the page's current presentation |

The page package declares the namespaces as `object`; use them the Office.js way. The examples take them out with `as { PowerPoint: any }`.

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

## Presentation and runtime {#presentation}

`Presentation` is the root object: slides, slide masters, document properties, tags, custom XML and bindings all come from it. `getSelectedSlides()`, `getSelectedShapes()` and `getSelectedTextRange()` read the user's current selection; `setSelectedSlides()` switches to the slide you want to show the user; `insertSlidesFromBase64()` inserts slides from another presentation.

<!--@include: ./_presentation-presentation.md-->

## Document properties and custom data {#properties}

Built-in document properties, custom properties, tags (key/value pairs on the presentation, a slide or a shape), custom XML parts and bindings.

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  await PowerPoint.run(async (context: any) => {
    // Tag the first slide so it can be found again later.
    context.presentation.slides.getItemAt(0).tags.add("SECTION", "summary");
    context.presentation.properties.title = "Q3 2026 business review";
    await context.sync();
  });
}
```

<!--@include: ./_presentation-properties.md-->

## Slides, masters and layouts {#slides}

Add slides (optionally with a layout and master), reorder them (`moveTo`), apply a layout (`applyLayout`), delete them, and export slides as their own presentation or render them as images. The `themeColorScheme` of `Slide`, `SlideMaster` and `SlideLayout` cannot be `load`ed, but you can call its `getThemeColor()` and `setThemeColor()` directly.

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

## Backgrounds {#backgrounds}

Backgrounds of slides, layouts and masters: solid, gradient, pattern, picture or texture fills, whether the master background is followed, and whether background graphics are hidden.

<!--@include: ./_presentation-backgrounds.md-->

## Shapes {#shapes}

Add text boxes, geometric shapes, lines and tables; group and ungroup; set position, size, rotation and z-order; set fill, line and hyperlinks.

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  await PowerPoint.run(async (context: any) => {
    const shapes = context.presentation.slides.getItemAt(0).shapes;
    const box = shapes.addTextBox("Key points generated by AI", { left: 60, top: 80, width: 420, height: 60 });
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

## Text {#text}

Text frames (`TextFrame`: margins, autofit, alignment, word wrap), text ranges (`TextRange`: content, substrings, hyperlinks, selection), font and paragraph formatting, and bullets.

<!--@include: ./_presentation-text.md-->

## Tables {#tables}

Add and delete rows and columns, merge and split cells, set cell text and formatting, borders, margins and table style settings. Insert a table with `ShapeCollection.addTable()` and get an existing one with `Shape.getTable()`.

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  await PowerPoint.run(async (context: any) => {
    const shape = context.presentation.slides.getItemAt(0).shapes.addTable(3, 2, {
      values: [["City", "Revenue"], ["Beijing", "1280"], ["Shanghai", "1460"]],
      left: 60, top: 180, width: 420,
    });
    const table = shape.getTable();
    table.styleSettings.isFirstRowHighlighted = true;
    table.rows.add(undefined, 1);                     // add a row at the end, then fill its cells
    table.getCellOrNullObject(3, 0).text = "Total";
    table.getCellOrNullObject(3, 1).text = "2740";
    await context.sync();
  });
}
```

<!--@include: ./_presentation-tables.md-->

## Hyperlinks {#hyperlinks}

Hyperlinks on text ranges and shapes: read the address and screen tip, add and delete them, and find the shape or text a hyperlink is on.

<!--@include: ./_presentation-hyperlinks.md-->

## Differences from PowerPoint (Office.js) {#differences}

You write code the same way as with the Office.js PowerPoint API. The differences:

- **Only confirmed members are listed.** Members missing from the tables above (including ones Office.js has, for example the sensitivity label classes) are outside this reference and not guaranteed to work.
- **Types relaxed**: properties and parameters of enum types are typed as `string` in this SDK; the values are still the Office.js enum values (for example `"Center"` or `"AutoSizeShapeToFitText"`).
- **Signatures differ**: a few methods take an extra optional parameter or return a different type; see the table below.
- `themeColorScheme` (`Slide`, `SlideMaster`, `SlideLayout`) cannot be `load`ed; call its methods directly.
- **Ids use a different format**: shape and slide ids (for example `Shape.id` and `Slide.id`) are not in PowerPoint's numeric format. Code that parses ids the PowerPoint way (for example stripping a `"256#"` prefix or calling `parseInt(shape.id)`) breaks; treat ids as opaque strings and only compare them for equality.
- Changes reach the runtime through the editor's `change` event, which merges and saves them just like edits made in the editor; the editing history can undo an AI edit; see [Roll an AI edit back](../../guide/ai-editing.md#roll-an-ai-edit-back).

<!--@include: ./_presentation-differences.md-->

## Related pages

- [JS API reference overview](./index.md), [Error codes and host integration](./errors-host.md)
- [kit PowerPoint Office.js reference](../../guide/kit-officejs.md): the same way of writing scripts, for processing files without an editor (coming later)
- <a href="../../api/types#offlinepresentationapi">OfflinePresentationApi</a> (page API types)
