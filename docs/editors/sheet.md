# Sheet（表格）

`suite: "sheet"`，打开 Excel 工作簿（`.xlsx`）。公共配置项见[公共配置项](./index.md)。

## 模式

| 模式 | 额外要求 |
| --- | --- |
| `readonly` | 不接受 `user` 与 `attachment.store` |
| `edit` | 必须传 `user: { uid, name }` |

表格不使用 `nextChangeSetRevision`。

## Sheet 专有约束

| 配置项 | 说明 |
| --- | --- |
| `language` | `"zh-CN"`、`"en-US"`、`"ja-JP"`、`"es-ES"`、`"fr-FR"`、`"de-DE"`、`"ru-RU"`（页面包导出的 `SHEET_LANGUAGES`）；资源目录里没有的语言在创建时失败。通过词条核验的只有 `"zh-CN"`，其余语言个别词条可能缺失或不替换参数 |
| `user` | 编辑模式必填，本地用户身份 |
| `ui` | 可选，表格界面设置，只读与编辑模式都接受，见下 |

### `ui`

```ts
ui: { versionSwitch: { disabled: true } }
```

| 字段 | 说明 |
| --- | --- |
| `versionSwitch.disabled` | 省略或为 `true` 时隐藏工具栏里切换到旧版界面的入口（离线页面没有账号级的界面偏好可切换）；传 `false` 时显示。省略即隐藏是 0.3.0-rc.3 起的行为，0.3.0-rc.1、rc.2 省略时显示 |
| `versionSwitch.feedbackUrl` | 可选，入口里的反馈链接，只接受 `http:` / `https:` 地址；省略时没有反馈链接 |

`ui` 只接受上面两个字段，其他字段或其他编辑器传 `ui` 会被拒绝（错误码 `invalid-request`）。

不接受 `productFontCatalog`、`link`、`help`、`onSdkError`。表格只查询 `fontProvider` 的字体目录，不读取字体字节。

## 变化与保存

- 变化格式为 `modoc-v1`。
- 保存前调用 `editor.prepare()`：依次结束正在编辑的单元格、稳定公式缓存、交付剩余变化。
- 含公式内容的完整离线行为仍在验证中，普通文本单元格的编辑、保存和重新打开已验证。

## 图片与附件

编辑模式同时提供 `assets` 与 `attachment.store` 时，才能插入图片和附件。普通附件在选择后先写入 runtime，再插入表格。

## 图标字体

表格里日期提及等图标用到的图标字体（`DateMentionIcons`、`LockIcons`）随页面整合包提供：创建表格编辑器时页面自动注册，Host 不需要另外提供字体文件或样式。

## 页面内接口 `api.sheet`

`api.sheet.workbook` 提供工作簿、工作表、选区、区域、单元格的读取与视图方法，例如：

```ts
if (editor.suite === "sheet") {
  const sheets = editor.api.sheet.workbook.getWorksheets();
}
```

### 写入

完整的调用示例（AI 修改、错误处理、只读模式）见[用 JS API 修改文档](../guide/ai-editing.md#sheet)。

编辑模式下可以经编辑器写入工作簿。写入和界面上的编辑一样，经 `change` 事件交给 Host，由 runtime 保存。

| 对象 | 成员 | 说明 |
| --- | --- | --- |
| 工作簿 `workbook` | `addWorksheet(name?, index?)` | 新增工作表，`index` 省略时加在最后；不切换活动表（与 Excel 的 `worksheets.add` 一致），返回 Promise，切回原表的渲染完成后兑现 |
| 工作表 | `getRange(range)` | 按 `{ type: "cells", row, column, rowCount, columnCount }` 等取区域，没有时为 `null` |
| 工作表 | `getUsedRange()` | 从 A1 到最后一个有内容的单元格，空表为 `null` |
| 工作表 | `rename(name)`、`addRows(index, count)`、`addColumns(index, count)`、`deleteRows(index, count)`、`deleteColumns(index, count)`、`setColumnsWidth([{ column, width }])`、`setFrozenRowCount(count)` | 结构操作 |
| 工作表 | `charts.addFromSelection({ range?, chart?: { title?, legendVisible?, position? } })` | 按选区（或给定区域）插入图表，返回 `{ chartId, chartType }` |
| 区域 | `setValue(values)` | 按行写值，例如 `[[{ type: "primitive", value: 1 }, null]]`，`null` 清空 |
| 区域 | `setData(data)` | 逐格写值、公式（`{ formula: "=A1*2" }`）或样式（`bold`、`color`、`background` 等） |
| 区域 | `address`、`select()`、`getBounding()` | A1 地址、设为选区、在窗口中的位置 |
| 单元格 | `setCellFormula(formula)` | 写公式，`null` 清空 |
| 工作表 | `charts.get(id)`、`charts.getAll()`、`charts.update(id, changes)`、`charts.delete(id)`、`charts.export(charts)` | 读取、修改（类型、区域、位置、`settings` 里的标题 / 图例 / 坐标轴 / 数据标签等）、删除图表，按图表 id 导出图片（`image` 同 Excel `Chart.getImage`，是不带 `data:image/png;base64,` 前缀的 PNG base64；锁定的 Sheet 编辑器在离线页面暂时返回 `undefined`），都返回 Promise |
| 工作簿根 `api.sheet` | `formula.recalculate()`、`formula.setCalculationOptions(options)`、`formula.getCalculationOptions()` | 整簿重算与计算选项（模式、迭代计算） |
| 工作簿根 `api.sheet` | `names.add / get / getAll / update / delete / clear / count` | 定义名称 |
| 工作表 | `pivotTables`、`conditionalFormats`、`dataValidations`、`slicers`、`tableStyles`、`textBoxes` 的 `add / get / getAll / update / delete`（及各自的 `deleteByRange`、`clear`、`count` 等） | 透视表、条件格式、数据验证（另有 `getForCell`、`validate`）、切片器（另有 `updateItem`、`setFilter`、`clearFilter`、`deleteItem`）、表格样式、文本框 |
| 工作表 | `filter.create / get / apply / clear / reapply / sort / reset / delete` | 筛选 |
| 工作表 | `groups.add / get / getAll / delete / deleteByRange / clear / expand / collapse / expandAll / collapseAll / count` | 行列分组（大纲） |
| 工作表 | `remarks.add / getByCell / getContent / getAll / update / deleteByCell / deleteByRange` | 单元格备注 |
| 工作表 | `duplicates.remove(options?)`、`duplicates.count(range?)` | 删除重复行、统计重复值 |
| 工作表 | `setVisible`、`setFrozenColumnCount`、`getFrozenRowCount`、`getFrozenColumnCount`、`setGridlineVisible`、`getGridlineVisible`、`setTabColor`、`getTabColor` | 隐藏与显示工作表（`visible` 读回）、冻结、网格线、标签颜色 |
| 工作表 | `sort(options)`、`fill(options)`、`replace(old, new, range?)` | 排序、填充（含 `intelligent` 智能填充）、替换（返回替换结果） |
| 工作表 | `setRowsHeight`、`getRowHeight`、`getColumnWidth`、`setRowsVisible`、`getRowVisible`、`setColumnsVisible`、`getColumnVisible` | 行高列宽（像素）与行列隐藏 |
| 工作表 | `autoFitRows(rows)`、`autoFitColumns(columns)`、`getStandardSize()` | 按内容自动调整行高、列宽（同 Excel `autofitRows` / `autofitColumns`，隐藏行列跳过）；读工作表默认行高与列宽，返回 `{ rowHeight, columnWidth }`（像素，同 Excel `standardHeight` / `standardWidth`，只读）。需要较新的 Sheet 编辑器，当前锁定的编辑器没有这三个方法，读回 `undefined` |
| 工作簿 `workbook` | `deleteWorksheet(id)`、`search(text)` | 删除工作表；在所有工作表查找文字，按表返回匹配的单元格（不改界面，`worksheet.search` 只做高亮） |
| 区域 | `getFormula()`、`getImage()`、`getSpans()`、`setSpan()`、`removeSpan()` | 读公式、区域图片、合并区域，合并与取消合并 |
| 单元格 | `setCheckbox(checked)` | 勾选或取消复选框单元格 |
| 区域 | `getIntersection(other)`、`getBoundingRect(other)`、`getLastCell()`、`getLastColumn()` | 交集（不相交为 `null`）、外接矩形、最后一格、最后一列（整行、整列按工作表实际的行列数算）；`other` 可以是区域、区域值或同表的 A1 地址（如 `"C3:F8"`） |
| 区域 | `getRangeEdge(direction, activeCell?)` | 按 Ctrl+方向键的规则找边缘单元格，`direction` 为 `"Up"`、`"Down"`、`"Left"`、`"Right"`；不跳过隐藏行列，走到工作表实际的最后一行或一列为止 |
| 区域 | `getValuesAsJson()` | 带类型的值，形状同 Excel 的 `valuesAsJson`（日期为序列号） |
| 区域 | `sheetId` | 所在工作表的 id（`workbook.getWorksheetById` 可取到），对应 Excel 的 `Range.worksheet` |
| 区域 | `clearAll()`、`clearStyle()` | 清除值、公式与样式；只清样式、保留值 |
| 区域 | `adjustIndent(amount)` | 每格缩进加 `amount`（整数，可为负），结果限在 0–250，同 Excel `RangeFormat.adjustIndent` |
| 区域 | `copyFrom(source, copyType?)` | 同 Excel `Range.copyFrom`，只支持 `"Values"`：把 `source`（区域、区域值或同表地址）的值写到本区域左上角起的格子 |
| 区域 | `moveTo(destination)` | 同 Excel `Range.moveTo`：值和样式移到 `destination` 左上角起的格子并清掉原区域；含公式的区域拒绝。与 Excel 不同：别处指向被移动格的公式不跟着改，合并、条件格式、数据验证不搬 |
| 区域 | `getSpecialCells(cellType, valueType?)` | 同 Excel `Range.getSpecialCells`：`"Constants"`（可按 `valueType` 筛）、`"Formulas"`、`"Blanks"`，返回区域数组；没有匹配时为空数组（Excel 抛 ItemNotFound） |
| 区域 | `getBorders()` | 同 Excel `Range.format.borders`（边框集合），按 `getData` 的逐格边框推断：固定 8 条边，按 Excel 边序（`EdgeTop`、`EdgeBottom`、`EdgeLeft`、`EdgeRight`、`InsideVertical`、`InsideHorizontal`、`DiagonalDown`、`DiagonalUp`）返回 `{ count, tintAndShade, items: [{ sideIndex, border, tintAndShade }] }`；外框整条边的格子都有线才算，内部线有一处共边有线即算，斜线任一格有即算；`border` 为第一处的 `[颜色, 线型]`，没有线为 `null`；每条边 `tintAndShade` 为 0，集合的只在 8 条边都有线时为 0，否则为 `null` |
| 区域 | `find(text, options?)` | 同 Excel `Range.find`，在本区域内按显示文字查找（`completeMatch`、`matchCase`、`searchDirection`，类型 `OfflineSheetFindOptions`），找不到为 `null`；用工作簿查找，隐藏行也算，不按 Excel 从左上角之后开始找 |
| 工作簿 `workbook` | `addSelectionChangedListener(listener)` | 同 Excel `Workbook.onSelectionChanged`：订阅调用时已有的各工作表的选区变化（之后新增的表不覆盖），返回取消订阅函数 |
| 工作表 | `conditionalFormats.replace(ruleId, rule)` | 换成任意类型的规则（Excel 的 `changeRuleTo*`）或清除样式，放回原优先级；新规则换新 id |
| 工作表 | `slicers.getItems(slicerId, fieldIndex?)` | 同 Excel `Slicer.slicerItems`：透视表来源列的去重值，返回 `{ key, name, isSelected, hasData }`；`hasData` 同 Excel `SlicerItem.hasData`：同一透视表其他字段按值排除（`excludeValues`）后，来源里还有该项的行即为 `true`（其他字段的标签筛选不计入）；其他来源的切片器拒绝 |
| 工作表 | `tableStyles.setTotalRow(styleId, show)` | 同 Excel `Table.showTotals`：开时表往下扩一行（该行须为空），关时收回一行并清掉汇总行 |
| 工作表 | `tableStyles.sort(styleId, options)`、`tableStyles.reapplySort(styleId)`、`tableStyles.clearSort(styleId)` | 同 Excel `TableSort.apply` / `reapply` / `clear`：`sort` 按 `options`（类型 `OfflineSheetTableSortOptions`：`fields: [{ key, ascending? }]`，`key` 从表的第一列数起；可选 `matchCase`、`method: "PinYin" \| "StrokeCount"`）排序标题行以下（汇总行以上）的行并保留排序状态；`reapplySort` 按保留的状态再排，没有状态时不做事；`clearSort` 只清掉排序状态，单元格不变。各为一次撤销，返回表格样式记录，记录多读回 `sort`（`{ fields, matchCase, method }`，没有排序状态时 `fields` 为空）。需要较新的 Sheet 编辑器，当前锁定的编辑器没有这三个方法，读回 `undefined` |
| 工作簿根 `api.sheet` | `batchChanges(callback)` | 回调里的写入合成一次撤销（类似 Excel 的一次 `context.sync()`）；回调出错且已有写入时先撤销再抛错（可重做）；批次进行中开始的其他写入并进同一步 |

`batchChanges`、`adjustIndent`、`copyFrom`、`moveTo`、`find`、`conditionalFormats.replace`、`tableStyles.setTotalRow` 返回 Promise，参数校验失败也以 rejected 返回；其中写入的成员在只读页面拒绝。`autoFitRows`、`autoFitColumns`、`getStandardSize`、`getBorders` 与 `tableStyles.sort / reapplySort / clearSort` 直接返回结果，不是 Promise。

上面集合返回的都是纯数据（规则、透视表、图表等记录里的区域是 `{ type, row, column, rowCount, columnCount }` 区域值）。字段含义与锁定的 Sheet 编辑器一致，公开类型只写出标识字段（`OfflineSheetRule`、`OfflineSheetPivotTable`、`OfflineSheetChart` 等），其余字段原样透传。工作表保护离线不可用，不开放。

```ts
if (editor.suite === "sheet") {
  const sheet = editor.api.sheet.activeSheet;
  sheet.getRange({ type: "cells", row: 0, column: 0, rowCount: 1, columnCount: 2 })
    ?.setValue([[{ type: "primitive", value: "数量" }, { type: "primitive", value: 3 }]]);
  sheet.getCell(1, 1)?.setCellFormula("=B1*2");
}
```

只读页面调用写入方法会被拒绝（错误码 `unsupported`）；读取、`select()`、`getBounding()` 照常可用。保存、粘贴、设置文本、整表替换内容等其他入口不开放。页面未就绪或已销毁时，调用会被拒绝。

## 示例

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
