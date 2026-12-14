# Sheet (Excel) JS API reference

The Sheet page API is `editor.api.sheet`: a synchronous object API that reads and writes workbooks, worksheets, ranges and cells directly, with no `run` / `sync`. Writes reach the runtime through `change` just like edits made in the editor; on a read-only page, write members throw `unsupported`. For how to use it for AI editing, see [Edit documents with the JS API](../../guide/ai-editing.md#sheet).

<!--@include: ./_version.md-->

For what each status means, see the [overview](./index.md#status). Members described as "refused on a read-only page" are write members.

## Entry point {#entry}

The members of `editor.api.sheet`: the workbook, the active worksheet, the selections and the active cell, plus three sub-APIs for content, text formatting and event subscriptions.

```ts
if (editor.suite === "sheet") {
  const sheet = editor.api.sheet;
  const names = sheet.workbook.getWorksheets().map((ws) => ws.name);
  const active = sheet.activeSheet;
  console.log(names, active.name, active.rowCount, active.columnCount);
}
```

<!--@include: ./_sheet-entry.md-->

## Workbook {#workbook}

List, find and switch worksheets; add worksheets.

<!--@include: ./_sheet-workbook.md-->

## Worksheets {#worksheet}

Basic worksheet information, cells and ranges, selections, search and navigation, and writes to rows, columns and the view (insert and delete rows and columns, column widths, frozen rows, rename).

```ts
if (editor.suite === "sheet") {
  const ws = editor.api.sheet.activeSheet;
  ws.addRows(0, 1);                                   // insert a row at the top
  ws.setColumnsWidth([{ column: 0, width: 120 }, { column: 1, width: 96 }]);
  ws.setFrozenRowCount(1);
  ws.locateCell(0, 0);
}
```

<!--@include: ./_sheet-worksheet.md-->

## Selections and ranges {#range}

`getRange()` takes `{ type: "cells", row, column, rowCount, columnCount }`, `{ type: "rows", row, rowCount }`, `{ type: "columns", column, columnCount }` or `{ type: "sheet" }`, with zero-based rows and columns, and returns `null` when there is no such range. A range can read and write values row by row (`getValue` / `setValue`), read and write values and styles cell by cell (`getData` / `setData`), and become the selection.

```ts
if (editor.suite === "sheet") {
  const p = (value: string | number) => ({ type: "primitive" as const, value });
  const ws = editor.api.sheet.activeSheet;
  const range = ws.getRange({ type: "cells", row: 0, column: 0, rowCount: 3, columnCount: 2 });
  range?.setValue([
    [p("City"), p("Revenue")],
    [p("Beijing"), p(1280)],
    [p("Shanghai"), p(1460)],
  ]);
  range?.select();
  console.log(range?.address, ws.getUsedRange()?.getText());
}
```

<!--@include: ./_sheet-range.md-->

## Cells and text formatting {#cell}

A cell's displayed text, typed value, value and style, and writing formulas. Cell values are typed objects: `{ type: "primitive", value }`, `{ type: "date", value }` or `{ type: "calcError", value: { error } }`; an empty cell is `null`. `text.get()`, which reads the text formatting of a selection, is not supported yet; read the style keys of `getCellData()` / `getData()` instead.

```ts
if (editor.suite === "sheet") {
  const ws = editor.api.sheet.activeSheet;
  ws.getRange({ type: "cells", row: 3, column: 0, rowCount: 1, columnCount: 2 })
    ?.setData([[{ value: "Total", bold: true }, { formula: "=SUM(B2:B3)", bold: true, color: "#3C6DF0" }]]);
  const total = ws.getCell(3, 1);
  total?.setCellFormula("=SUM(B2:B3)");
  console.log(total?.getCellText(), total?.getCellValue());
}
```

<!--@include: ./_sheet-cell.md-->

## Charts {#charts}

Insert a chart from a range; without `range` the current selection is used. `chart` can set the title, whether the legend shows, and the position.

```ts
if (editor.suite === "sheet") {
  const chart = await editor.api.sheet.activeSheet.charts.addFromSelection({
    range: { type: "cells", row: 0, column: 0, rowCount: 3, columnCount: 2 },
    chart: { title: "Revenue by city", legendVisible: false, position: { row: 5, column: 0 } },
  });
  console.log(chart?.chartId, chart?.chartType);
}
```

<!--@include: ./_sheet-charts.md-->

## Content and events {#events}

`content.getContent()` reads the content of the whole workbook. Every listener under `eventSubscription` returns a function that stops listening; listeners also stop when the page is destroyed.

```ts
if (editor.suite === "sheet") {
  const off = editor.api.sheet.eventSubscription.addErrorListener((error) => {
    console.warn("Sheet error", error.code, error.message);
  });
  const offRange = editor.api.sheet.activeSheet.addRangeListener(({ sheet, ranges }) => {
    console.log("Selection changed", sheet, ranges);
  });
  // Stop listening when no longer needed.
  off();
  offRange();
}
```

<!--@include: ./_sheet-events.md-->

## Mapping from Excel (Office.js) capabilities {#excel}

Sheet has no `Excel.run`-style batch API. The table lists which member of this SDK does the same job as a member of the Excel JavaScript API (only where a supported member on this page covers it):

<!--@include: ./_sheet-excel.md-->

- Excel capabilities missing from the table (filters, conditional formats, data validation, comments, pivot tables, protection and so on) have no open API yet.
- Write styles with the style keys of `setData()` (`bold`, `italic`, `underline`, `strike`, `color`, `background`, `fontFamily`, `fontSize`, `align`, `vertical`, `wrap`, `format`…); keys the editor does not know are ignored.
- Sheet does not open its editing history, so changes cannot be undone through the API.

## Related pages

- [JS API reference overview](./index.md), [Error codes and host integration](./errors-host.md)
- [Sheet editor options](../../editors/sheet.md)
- <a href="../../api/types#offlinesheetapi">OfflineSheetApi</a>, <a href="../../api/types#offlinesheetrange">OfflineSheetRange</a> (full types)
