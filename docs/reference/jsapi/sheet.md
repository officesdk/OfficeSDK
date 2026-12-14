# Sheet（表格）JS API 参考

Sheet 的页面接口是 `editor.api.sheet`：同步调用的对象接口，直接读写工作簿、工作表、区域与单元格，不需要 `run` / `sync`。写入与界面编辑一样经 `change` 交给 runtime；只读页面调用写入成员会抛出 `unsupported`。怎样把它用在 AI 修改里，见[用 JS API 修改文档](../../guide/ai-editing.md#sheet)。

<!--@include: ./_version.md-->

状态的含义见[总览](./index.md#状态)。说明里标「只读页面拒绝」的是写入成员。

## 入口 {#entry}

`editor.api.sheet` 上的成员：工作簿、活动工作表、选区与活动单元格，以及内容、文字格式与事件订阅三组子接口。

```ts
if (editor.suite === "sheet") {
  const sheet = editor.api.sheet;
  const names = sheet.workbook.getWorksheets().map((ws) => ws.name);
  const active = sheet.activeSheet;
  console.log(names, active.name, active.rowCount, active.columnCount);
}
```

<!--@include: ./_sheet-entry.md-->

## 工作簿 {#workbook}

列出、查找与切换工作表，新增工作表。

<!--@include: ./_sheet-workbook.md-->

## 工作表 {#worksheet}

工作表的基本信息、单元格与区域、选区、查找与定位，以及行列与视图的写入（插入删除行列、列宽、冻结行、重命名）。

```ts
if (editor.suite === "sheet") {
  const ws = editor.api.sheet.activeSheet;
  ws.addRows(0, 1);                                   // 在顶部插入一行
  ws.setColumnsWidth([{ column: 0, width: 120 }, { column: 1, width: 96 }]);
  ws.setFrozenRowCount(1);
  ws.locateCell(0, 0);
}
```

<!--@include: ./_sheet-worksheet.md-->

## 选区与区域 {#range}

`getRange()` 取区域：`{ type: "cells", row, column, rowCount, columnCount }`、`{ type: "rows", row, rowCount }`、`{ type: "columns", column, columnCount }` 或 `{ type: "sheet" }`，行列从 0 开始；没有对应区域时返回 `null`。区域可以按行读写值（`getValue` / `setValue`）、逐格读写值与样式（`getData` / `setData`）、设为选区。

```ts
if (editor.suite === "sheet") {
  const p = (value: string | number) => ({ type: "primitive" as const, value });
  const ws = editor.api.sheet.activeSheet;
  const range = ws.getRange({ type: "cells", row: 0, column: 0, rowCount: 3, columnCount: 2 });
  range?.setValue([
    [p("城市"), p("收入")],
    [p("北京"), p(1280)],
    [p("上海"), p(1460)],
  ]);
  range?.select();
  console.log(range?.address, ws.getUsedRange()?.getText());
}
```

<!--@include: ./_sheet-range.md-->

## 单元格与文字格式 {#cell}

单元格的显示文字、带类型的值、值与样式，以及写入公式。单元格的值是带类型的对象：`{ type: "primitive", value }`、`{ type: "date", value }`、`{ type: "calcError", value: { error } }`；空单元格为 `null`。读取选区文字格式的 `text.get()` 暂不支持；需要文字格式时读 `getCellData()` / `getData()` 的样式键。

```ts
if (editor.suite === "sheet") {
  const ws = editor.api.sheet.activeSheet;
  ws.getRange({ type: "cells", row: 3, column: 0, rowCount: 1, columnCount: 2 })
    ?.setData([[{ value: "合计", bold: true }, { formula: "=SUM(B2:B3)", bold: true, color: "#3C6DF0" }]]);
  const total = ws.getCell(3, 1);
  total?.setCellFormula("=SUM(B2:B3)");
  console.log(total?.getCellText(), total?.getCellValue());
}
```

<!--@include: ./_sheet-cell.md-->

## 图表 {#charts}

按区域插入图表：省略 `range` 时用当前选区；`chart` 可以给标题、是否显示图例与位置。

```ts
if (editor.suite === "sheet") {
  const chart = await editor.api.sheet.activeSheet.charts.addFromSelection({
    range: { type: "cells", row: 0, column: 0, rowCount: 3, columnCount: 2 },
    chart: { title: "各城市收入", legendVisible: false, position: { row: 5, column: 0 } },
  });
  console.log(chart?.chartId, chart?.chartType);
}
```

<!--@include: ./_sheet-charts.md-->

## 内容与事件 {#events}

`content.getContent()` 读取整个工作簿的内容；`eventSubscription` 下的监听函数都返回取消监听的函数，页面销毁时也会自动取消。

```ts
if (editor.suite === "sheet") {
  const off = editor.api.sheet.eventSubscription.addErrorListener((error) => {
    console.warn("表格错误", error.code, error.message);
  });
  const offRange = editor.api.sheet.activeSheet.addRangeListener(({ sheet, ranges }) => {
    console.log("选区变化", sheet, ranges);
  });
  // 不再需要时取消。
  off();
  offRange();
}
```

<!--@include: ./_sheet-events.md-->

## 与 Excel（Office.js）能力的对应 {#excel}

Sheet 没有 `Excel.run` 形态的批处理接口。下表列出 Excel JavaScript API 的成员在本 SDK 里可以用哪个成员完成同样的事（只列本页已支持的成员能覆盖的部分）：

<!--@include: ./_sheet-excel.md-->

- 表里没有的 Excel 能力（筛选、条件格式、数据验证、批注、透视表、保护等）目前没有开放接口。
- 写样式用 `setData()` 的样式键（`bold`、`italic`、`underline`、`strike`、`color`、`background`、`fontFamily`、`fontSize`、`align`、`vertical`、`wrap`、`format` 等），编辑器不认识的键会被忽略。
- Sheet 没有开放编辑历史，不能经 API 撤销。

## 相关页面

- [JS API 参考总览](./index.md)、[错误码与宿主接入](./errors-host.md)
- [Sheet 编辑器配置](../../editors/sheet.md)
- <a href="../../api/types#offlinesheetapi">OfflineSheetApi</a>、<a href="../../api/types#offlinesheetrange">OfflineSheetRange</a>（完整类型）
