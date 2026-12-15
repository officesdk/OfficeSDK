# Sheet (Excel)

`suite: "sheet"` opens Excel workbooks (`.xlsx`). The options shared by all editors are in [Common options](./index.md).

## Modes

| Mode | Extra requirements |
| --- | --- |
| `readonly` | Does not accept `user` or `attachment.store` |
| `edit` | Requires `user: { uid, name }` |

Sheets do not use `nextChangeSetRevision`.

## Sheet constraints

| Option | Description |
| --- | --- |
| `language` | `"zh-CN"`, `"en-US"`, `"ja-JP"`, `"es-ES"`, `"fr-FR"`, `"de-DE"` or `"ru-RU"` (exported by the page package as `SHEET_LANGUAGES`); creation fails for a language the resource catalog does not carry. Only `"zh-CN"` has passed the string check; in the other languages a few strings may be missing or leave their parameters unfilled |
| `user` | Required in edit mode; the local user identity |
| `ui` | Optional sheet UI settings, accepted in both read-only and edit mode; see below |

### `ui`

```ts
ui: { versionSwitch: { disabled: true } }
```

| Field | Description |
| --- | --- |
| `versionSwitch.disabled` | When omitted or `true`, hides the toolbar entry that switches to the old UI (an offline page has no account-level UI preference to switch); pass `false` to show it. Hiding it when omitted applies from 0.3.0-rc.3; in 0.3.0-rc.1 and rc.2 the entry is shown when omitted |
| `versionSwitch.feedbackUrl` | Optional feedback link in that entry; only `http:` / `https:` addresses are accepted. Without it there is no feedback link |

`ui` accepts only the two fields above; any other field, or `ui` passed to another editor, is rejected (error code `invalid-request`).

Does not accept `productFontCatalog`, `link`, `help` or `onSdkError`. Sheets only query the font catalog of `fontProvider` and never read font bytes.

## Changes and saving

- The change format is `modoc-v1`.
- Call `editor.prepare()` before saving: it finishes the cell being edited, settles the formula cache and delivers the remaining changes, in that order.
- The full offline behavior of formula content is still being verified; editing, saving and reopening ordinary text cells has been verified.

## Pictures and attachments

Pictures and attachments can be inserted only in edit mode with both `assets` and `attachment.store` provided. An ordinary attachment is written to the runtime first after it is picked, then inserted into the sheet.

## Icon fonts

The icon fonts used by icons such as date mentions in sheets (`DateMentionIcons`, `LockIcons`) ship with the page package: the page registers them when it creates a sheet editor, so the host does not need to provide font files or styles.

## In-page API `api.sheet`

`api.sheet.workbook` provides methods to read and view workbooks, worksheets, selections, ranges and cells, for example:

```ts
if (editor.suite === "sheet") {
  const sheets = editor.api.sheet.workbook.getWorksheets();
}
```

### Writing

For full call examples (AI editing, error handling, read-only mode), see [Edit documents with the JS API](../guide/ai-editing.md#sheet).

In edit mode you can write to the workbook through the editor. Writes reach the host through `change` events, like edits in the UI, and are saved by the runtime.

| Object | Member | Description |
| --- | --- | --- |
| Workbook `workbook` | `addWorksheet(name?, index?)` | Adds a worksheet; added at the end when `index` is omitted. Keeps the current worksheet active (as Excel's `worksheets.add` does) and returns a Promise that settles once switching back has rendered |
| Worksheet | `getRange(range)` | Gets a range by `{ type: "cells", row, column, rowCount, columnCount }` and the like; `null` when there is none |
| Worksheet | `getUsedRange()` | From A1 to the last cell with content; `null` for an empty sheet |
| Worksheet | `rename(name)`, `addRows(index, count)`, `addColumns(index, count)`, `deleteRows(index, count)`, `deleteColumns(index, count)`, `setColumnsWidth([{ column, width }])`, `setFrozenRowCount(count)` | Structure operations |
| Worksheet | `charts.addFromSelection({ range?, chart?: { title?, legendVisible?, position? } })` | Inserts a chart for the selection (or the given range) and returns `{ chartId, chartType }` |
| Range | `setValue(values)` | Writes values row by row, for example `[[{ type: "primitive", value: 1 }, null]]`; `null` clears a cell |
| Range | `setData(data)` | Writes values, formulas (`{ formula: "=A1*2" }`) or styles (`bold`, `color`, `background` and so on) cell by cell |
| Range | `address`, `select()`, `getBounding()` | The A1 address, make it the selection, its position in the window |
| Cell | `setCellFormula(formula)` | Writes a formula; `null` clears it |
| Worksheet | `charts.get(id)`, `charts.getAll()`, `charts.update(id, changes)`, `charts.delete(id)`, `charts.export(charts)` | Reads, changes (type, range, position, and the title, legend, axes, data labels and other `settings`) and deletes charts, and exports chart images by id (`image` is PNG base64 without the `data:image/png;base64,` prefix, like Excel's `Chart.getImage`; the locked Sheet editor returns `undefined` on the offline page for now); all return a Promise |
| Workbook root `api.sheet` | `formula.recalculate()`, `formula.setCalculationOptions(options)`, `formula.getCalculationOptions()` | Recalculates the workbook; calculation mode and iterative calculation |
| Workbook root `api.sheet` | `names.add / get / getAll / update / delete / clear / count` | Defined names |
| Worksheet | `add / get / getAll / update / delete` (plus `deleteByRange`, `clear`, `count` where present) on `pivotTables`, `conditionalFormats`, `dataValidations`, `slicers`, `tableStyles`, `textBoxes` | Pivot tables, conditional formats, data validation (also `getForCell`, `validate`), slicers (also `updateItem`, `setFilter`, `clearFilter`, `deleteItem`), table styles, text boxes |
| Worksheet | `filter.create / get / apply / clear / reapply / sort / reset / delete` | Filter |
| Worksheet | `groups.add / get / getAll / delete / deleteByRange / clear / expand / collapse / expandAll / collapseAll / count` | Row and column groups (outline) |
| Worksheet | `remarks.add / getByCell / getContent / getAll / update / deleteByCell / deleteByRange` | Cell notes |
| Worksheet | `duplicates.remove(options?)`, `duplicates.count(range?)` | Removes duplicate rows; counts repeated values |
| Worksheet | `setVisible`, `setFrozenColumnCount`, `getFrozenRowCount`, `getFrozenColumnCount`, `setGridlineVisible`, `getGridlineVisible`, `setTabColor`, `getTabColor` | Hiding and showing the worksheet (read back with `visible`), freezing, gridlines, tab color |
| Worksheet | `sort(options)`, `fill(options)`, `replace(old, new, range?)` | Sort, fill (including `intelligent` flash fill), replace (returns what was replaced) |
| Worksheet | `setRowsHeight`, `getRowHeight`, `getColumnWidth`, `setRowsVisible`, `getRowVisible`, `setColumnsVisible`, `getColumnVisible` | Row heights and column widths (pixels), hidden rows and columns |
| Worksheet | `autoFitRows(rows)`, `autoFitColumns(columns)`, `getStandardSize()` | Fit row heights and column widths to their content (Excel's `autofitRows` / `autofitColumns`; hidden rows and columns are skipped); read the worksheet's default row height and column width as `{ rowHeight, columnWidth }` (pixels, Excel's `standardHeight` / `standardWidth`, read only). Needs a newer Sheet editor: the locked editor has none of the three, so they read as `undefined` |
| Workbook `workbook` | `deleteWorksheet(id)`, `search(text)` | Deletes a worksheet; finds text in every worksheet and returns the matching cells by worksheet (the view is untouched; `worksheet.search` only highlights) |
| Range | `getFormula()`, `getImage()`, `getSpans()`, `setSpan()`, `removeSpan()` | Formulas, an image of the range, merged areas; merge and unmerge |
| Cell | `setCheckbox(checked)` | Checks or unchecks a checkbox cell |
| Range | `getIntersection(other)`, `getBoundingRect(other)`, `getLastCell()`, `getLastColumn()` | Intersection (`null` when they do not overlap), bounding rectangle, last cell, last column (whole rows and columns end at the worksheet's actual size); `other` is a range, a range value or an A1 address on the same worksheet (such as `"C3:F8"`) |
| Range | `getRangeEdge(direction, activeCell?)` | The edge cell Ctrl+arrow would reach; `direction` is `"Up"`, `"Down"`, `"Left"` or `"Right"`; hidden rows and columns are not skipped, and it stops at the worksheet's actual last row or column |
| Range | `getValuesAsJson()` | Values with their types, shaped like Excel's `valuesAsJson` (dates as serial numbers) |
| Range | `sheetId` | Id of the worksheet the range is on (`workbook.getWorksheetById` finds it), like Excel's `Range.worksheet` |
| Range | `clearAll()`, `clearStyle()` | Clears values, formulas and styles; clears only styles and keeps values |
| Range | `adjustIndent(amount)` | Adds `amount` (a whole number, may be negative) to each cell's indent, kept within 0–250, like Excel's `RangeFormat.adjustIndent` |
| Range | `copyFrom(source, copyType?)` | Excel's `Range.copyFrom` for `"Values"` only: writes the values of `source` (a range, range value or same-sheet address) to the cells starting at this range's top-left cell |
| Range | `moveTo(destination)` | Excel's `Range.moveTo`: moves values and styles to the cells starting at `destination`'s top-left cell and clears this range; a range holding formulas is refused. Unlike Excel, formulas elsewhere that point at the moved cells are not updated, and merged cells, conditional formats and data validations stay where they were |
| Range | `getSpecialCells(cellType, valueType?)` | Excel's `Range.getSpecialCells`: `"Constants"` (filtered by `valueType`), `"Formulas"` or `"Blanks"`, as an array of ranges; empty when no cell matches (Excel throws ItemNotFound) |
| Range | `getBorders()` | Excel's `Range.format.borders` (border collection), inferred from the per-cell borders of `getData`: always 8 sides in Excel's order (`EdgeTop`, `EdgeBottom`, `EdgeLeft`, `EdgeRight`, `InsideVertical`, `InsideHorizontal`, `DiagonalDown`, `DiagonalUp`) as `{ count, tintAndShade, items: [{ sideIndex, border, tintAndShade }] }`; an outer side counts when every cell on that edge has it, an inside side when any shared edge has it, a diagonal when any cell has it; `border` is the `[color, lineStyle]` of the first such cell, or `null` without a line; each side's `tintAndShade` is 0, the collection's is 0 only when all 8 sides have a line, else `null` |
| Range | `find(text, options?)` | Excel's `Range.find` inside this range by displayed text (`completeMatch`, `matchCase`, `searchDirection`; type `OfflineSheetFindOptions`), or `null`; uses the workbook search, so hidden rows count, and does not start after the top-left cell as Excel does |
| Workbook `workbook` | `addSelectionChangedListener(listener)` | Excel's `Workbook.onSelectionChanged`: selection changes on the worksheets that exist when it is called (worksheets added later are not covered); returns the unsubscribe function |
| Worksheet | `conditionalFormats.replace(ruleId, rule)` | Replaces a rule with one of any type (Excel's `changeRuleTo*`) or clears its style, at the old rule's place in the priority order; the new rule has a new id |
| Worksheet | `slicers.getItems(slicerId, fieldIndex?)` | Excel's `Slicer.slicerItems`: the distinct values of the pivot table source column as `{ key, name, isSelected, hasData }`; `hasData` (Excel's `SlicerItem.hasData`) is `true` when a source row with that item survives the other fields' value exclusions (`excludeValues`) on the same pivot table (label filters on other fields are not taken into account); slicers on other sources are refused |
| Worksheet | `tableStyles.setTotalRow(styleId, show)` | Excel's `Table.showTotals`: on grows the table one row down (that row must be empty), off shrinks it one row and clears the total row |
| Worksheet | `tableStyles.sort(styleId, options)`, `tableStyles.reapplySort(styleId)`, `tableStyles.clearSort(styleId)` | Excel's `TableSort.apply` / `reapply` / `clear`: `sort` sorts the rows below the title row (and above the total row) by `options` (type `OfflineSheetTableSortOptions`: `fields: [{ key, ascending? }]`, `key` counting from the table's first column; optional `matchCase` and `method: "PinYin" \| "StrokeCount"`) and keeps the sort state; `reapplySort` sorts again by the kept state and does nothing without one; `clearSort` drops the kept state and leaves the cells as they are. Each is one undo step and returns the table style record, which also reads back `sort` (`{ fields, matchCase, method }`, empty `fields` when there is no sort state). Needs a newer Sheet editor: the locked editor has none of the three, so they read as `undefined` |
| Workbook root `api.sheet` | `batchChanges(callback)` | Writes made in the callback become one undo step (like one Excel `context.sync()`); if it throws after writing, that step is undone before the error is passed on (it can be redone); other writes started while it runs join the same step |

`batchChanges`, `adjustIndent`, `copyFrom`, `moveTo`, `find`, `conditionalFormats.replace` and `tableStyles.setTotalRow` return a Promise, and a failed argument check also comes back as a rejected Promise; those that write are refused on a read-only page. `autoFitRows`, `autoFitColumns`, `getStandardSize`, `getBorders` and `tableStyles.sort / reapplySort / clearSort` return their result directly, not a Promise.

These collections return plain data: ranges inside rules, pivot tables, charts and other records are range values `{ type, row, column, rowCount, columnCount }`. Fields mean what they mean in the locked Sheet editor; the public types name only the identifying fields (`OfflineSheetRule`, `OfflineSheetPivotTable`, `OfflineSheetChart` and so on) and pass the rest through. Worksheet protection is not available offline and is not opened.

```ts
if (editor.suite === "sheet") {
  const sheet = editor.api.sheet.activeSheet;
  sheet.getRange({ type: "cells", row: 0, column: 0, rowCount: 1, columnCount: 2 })
    ?.setValue([[{ type: "primitive", value: "Quantity" }, { type: "primitive", value: 3 }]]);
  sheet.getCell(1, 1)?.setCellFormula("=B1*2");
}
```

On a read-only page the write methods are refused (error code `unsupported`); reading, `select()` and `getBounding()` still work. Saving, pasting, setting text, replacing a whole sheet's content and other entry points are not exposed. Calls are refused while the page is not ready or after it is destroyed.

## Example

```ts
const editor = await createOfflineEditor({
  container,
  suite: "sheet",
  mode: "edit",
  content: opened.content,
  user: { uid: "u-1", name: "Alice" },
  ui: { versionSwitch: { disabled: true } },
  language: "zh-CN",
  direction: "ltr",
  resources,
  fontProvider,
  assets: { baseUrl: "app-assets://sheet/", resolveReadUrl },
  attachment: { store: mediaStore },
});
```
