# Writer (Word) JS API reference

The Writer page API is the Office.js-style `Word` namespace: inside a `Word.run` batch, `load` the properties you need, then read or change them after `context.sync()`. The entry point is `editor.api.writer.Word`. You can read in both read-only and edit mode; writes happen only in edit mode and obey edit restrictions just like typing in the editor. For how to use it for AI editing, see [Edit documents with the JS API](../../guide/ai-editing.md#writer).

<!--@include: ./_version.md-->

For what each status means, see the [overview](./index.md#status). The common members every object has (`load()`, `set()`, `toJSON()`, `track()`, `untrack()`, `context`, `isNullObject`) are not listed one by one.

## Overview

<!--@include: ./_writer-summary.md-->

## Entry point and batches {#entry}

| Member | Description |
| --- | --- |
| `Word.run(batch)` | Runs a batch; `batch` receives a `Word.RequestContext` and reaches the document through `context.document` |
| `editor.api.writer.Office`, `OfficeExtension` | Office.js common namespaces (the `OfficeExtension.Error` type and so on) |
| `editor.api.writer.getProfileIdentity()`, `isDisposed()` | Editor identity; `true` once the page is destroyed |

For the full `Word` types, import `WriterJsApi` from the subpath `@officesdk/officesdk-core-editor/writer-types` (requires `@types/react`); see [Writer editor options](../../editors/writer.md#in-page-api-api-writer).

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

## Document and runtime {#document}

`Document` is the root object: the body, sections, content controls, styles, document properties and the change tracking mode all come from it. `getSelection()` returns the user's current selection and `search()` searches the whole document.

```ts
if (editor.suite === "document") {
  const { Word } = editor.api.writer as { Word: any };
  await Word.run(async (context: any) => {
    // Turn on change tracking so later edits show as tracked changes the user can accept or reject one by one.
    context.document.changeTrackingMode = "TrackAll";
    const selection = context.document.getSelection();
    selection.load("text");
    await context.sync();
    console.log("Selected text:", selection.text);
  });
}
```

<!--@include: ./_writer-document.md-->

## Document properties and custom data {#properties}

Built-in document properties (title, author, keywords…), custom properties, settings and custom XML parts. Custom XML parts can currently be added and read; changing and deleting them is not supported yet.

<!--@include: ./_writer-properties.md-->

## Body, paragraphs, ranges and sections {#text}

The body (`Body`), paragraphs (`Paragraph`), ranges (`Range`) and sections (`Section`) are the main objects for reading and writing text. Insert with `insertText`, `insertParagraph`, `insertTable`, `insertBreak` and so on; the location argument is the same as in Office.js (`"Start"`, `"End"`, `"Before"`, `"After"`, `"Replace"`). Inserting HTML, OOXML or a whole file is not supported yet.

```ts
if (editor.suite === "document") {
  const { Word } = editor.api.writer as { Word: any };
  await Word.run(async (context: any) => {
    const results = context.document.body.search("quarterly goals", { matchCase: true });
    results.load("items");
    await context.sync();
    for (const range of results.items) {
      range.font.highlightColor = "#FFF2CC";   // highlight every hit
    }
    context.document.body.insertParagraph("The goals above were marked by AI.", "End");
    await context.sync();
  });
}
```

<!--@include: ./_writer-text.md-->

## Character formatting and styles {#styles}

`Font` sets bold, color, size and other character formatting; `Style` and `StyleCollection` manage document styles. Add a style with `addStyle()` or import styles with `importStylesFromJson()`.

<!--@include: ./_writer-styles.md-->

## Lists {#lists}

Attach a paragraph to a list (`attachToList`), start a new list (`startNewList`), and set the bullet, numbering, indents and starting number of each level.

<!--@include: ./_writer-lists.md-->

## Tables {#tables}

Insert tables (`insertTable` with a 2D array of strings), add and delete rows and columns, merge and split cells, and set styles and borders.

```ts
if (editor.suite === "document") {
  const { Word } = editor.api.writer as { Word: any };
  await Word.run(async (context: any) => {
    const table = context.document.body.insertTable(3, 2, "End", [
      ["City", "Revenue"],
      ["Beijing", "1280"],
      ["Shanghai", "1460"],
    ]);
    table.headerRowCount = 1;
    table.styleFirstColumn = false;
    table.addRows("End", 1, [["Total", "2740"]]);
    await context.sync();
  });
}
```

<!--@include: ./_writer-tables.md-->

## Content controls {#content-controls}

Rich text content controls can be inserted, found by tag or title, read and written, and made non-editable or non-deletable. The members specific to checkbox, drop-down list and combo box content controls are not supported yet.

<!--@include: ./_writer-content-controls.md-->

## Comments, tracked changes and annotations {#review}

Comments can be added (`Range.insertComment`), replied to, resolved and deleted. Tracked changes can be read and accepted or rejected as a whole on the collection (`acceptAll`, `rejectAll`); `accept()` and `reject()` on a single tracked change are not supported yet.

```ts
if (editor.suite === "document") {
  const { Word } = editor.api.writer as { Word: any };
  await Word.run(async (context: any) => {
    const first = context.document.body.paragraphs.getFirst();
    first.getRange("Whole").insertComment("Consider a more specific title.");
    const changes = context.document.body.getTrackedChanges();
    changes.load("items");
    await context.sync();
    console.log("Tracked changes:", changes.items.length);
  });
}
```

<!--@include: ./_writer-review.md-->

## Fields, notes and pictures {#fields}

Fields (read results, update, lock), footnotes and endnotes (insert, delete, read their body) and inline pictures (insert from Base64, resize, set alternative text).

<!--@include: ./_writer-fields.md-->

## Differences from Word (Office.js) {#differences}

You write code the same way as with the Office.js Word API. The differences:

- **Only confirmed members are listed.** Members missing from the tables above (including ones Office.js has) are outside this reference and not guaranteed to work.
- **Members marked "Not supported"** exist in the types but calls are refused:
  - Inserting HTML, OOXML or a whole file: `insertHtml`, `insertOoxml`, `insertFileFromBase64` (`Body`, `Paragraph`, `Range`, `ContentControl`, `InlinePicture`, `Document`).
  - The members specific to checkbox, drop-down list and combo box content controls, and content control list items (`ContentControlListItem`).
  - `accept()` and `reject()` on a single tracked change: use `acceptAll()` and `rejectAll()` on the collection.
  - Changing and deleting custom XML parts; `Document.save()` and `close()`; `Application.openDocument()` and `retrieveStylesFromBase64()`. Saving is done by the host through the runtime; see [Open, edit and save](../../guide/open-edit-save.md).
- **Read-only members** are for reading, locating or listening and do not change the document by themselves; to change something, use a member marked "Supported" (for example, `range.font.bold = true` sets a writable property of `Font`).
- Changes reach the runtime through the editor's `change` event, which merges and saves them just like edits made in the editor; writes on a read-only page are never saved.

## Related pages

- [JS API reference overview](./index.md), [Error codes and host integration](./errors-host.md)
- [Edit documents with the JS API](../../guide/ai-editing.md)
- <a href="../../api/types#offlinewriterapi">OfflineWriterApi</a> (page API types)
