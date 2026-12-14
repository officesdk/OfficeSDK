# JS API 参考

editor 的页面接口按编辑器区分，经 `editor.api` 取得（`start()` 完成之后）。本参考按模块列出 Writer、Slide、Sheet 三个编辑器开放的对象与成员、支持状态和与 Office.js 的差异；用法与完整流程见[用 JS API 修改文档](../../guide/ai-editing.md)。

| 编辑器 | 入口 | 风格 | 参考 |
| --- | --- | --- | --- |
| Writer（文稿） | `editor.api.writer.Word` | Office.js 的 `Word.run` 批处理 | [Writer JS API](./writer.md) |
| Slide（幻灯片） | `editor.api.presentation.getJsApi()` | Office.js 的 `PowerPoint.run` 批处理 | [Slide JS API](./presentation.md) |
| Sheet（表格） | `editor.api.sheet` | 同步调用的对象接口 | [Sheet JS API](./sheet.md) |
| PDF | `editor.api.pdf.exportSnapshot()` | 读取当前 PDF 字节，没有写入接口 | [用 JS API 修改文档 · PDF](../../guide/ai-editing.md#pdf) |

错误码、只读模式的行为与宿主接入要点见[错误码与宿主接入](./errors-host.md)。不打开编辑器、在后台用 Office.js 处理文件属于 kit，见 [kit 的 PowerPoint Office.js 参考](../../guide/kit-officejs.md)（后续提供）。

## 状态

| 状态 | 含义 |
| --- | --- |
| 已支持 | 可以使用；可写属性可以赋值，方法可以调用 |
| 只读 | 可以读取、用来定位或注册监听，本身不修改文档；对它赋值或用它写入会被拒绝。修改请用表里标「已支持」的成员 |
| 暂不支持 | 类型里有，调用会失败（Office.js 风格的接口在 `context.sync()` 时失败；Sheet 的 `text.get()` 抛出不带 `code` 的错误） |
| 未核对 | 只在某个版本的成员表按页面整合包的类型声明生成（该版本还没有源码核对数据）时出现，页面顶部会有说明：类型里有这个成员，但没有逐个核对实现，不代表已经实现，以实际行为为准 |

成员表只列出当前版本经过确认的成员：每个成员的状态依据编辑器的实现逐个核对，随编辑器版本更新。例外是成员表按类型声明生成的版本：这时列出类型里声明的全部成员，状态都是「未核对」。成员表里没有的成员不在本参考的范围内，不保证可用。

## 读成员表

| 列 | 含义 |
| --- | --- |
| 成员 | 成员名 |
| 种类 | 属性、方法、集合（返回对象集合的属性）或事件 |
| 类型 | 属性的类型，或方法的参数与返回类型 |
| 读写 | 属性是只读还是可读写；方法与事件为「—」 |
| 状态 | 见上 |
| 说明 | 成员做什么；Sheet 的写入成员注明「只读页面拒绝」 |

每个 Office.js 风格的对象都有的通用成员不逐个列出：`load()`（声明要读取的属性）、`set()`（一次设置多个属性）、`toJSON()`、`track()` / `untrack()`（跨批处理保持引用）、`context`、`isNullObject`（`…OrNullObject` 方法的结果是否为空）。

## 模块

| Writer | Slide | Sheet |
| --- | --- | --- |
| [文档与运行时](./writer.md#document) | [幻灯片文件与运行时](./presentation.md#presentation) | [入口](./sheet.md#entry) |
| [文档属性与自定义数据](./writer.md#properties) | [文档属性与自定义数据](./presentation.md#properties) | [工作簿](./sheet.md#workbook) |
| [正文、段落、区域与节](./writer.md#text) | [幻灯片、母版与版式](./presentation.md#slides) | [工作表](./sheet.md#worksheet) |
| [字符格式与样式](./writer.md#styles) | [背景](./presentation.md#backgrounds) | [选区与区域](./sheet.md#range) |
| [列表](./writer.md#lists) | [形状](./presentation.md#shapes) | [单元格与文字格式](./sheet.md#cell) |
| [表格](./writer.md#tables) | [文本](./presentation.md#text) | [图表](./sheet.md#charts) |
| [内容控件](./writer.md#content-controls) | [表格](./presentation.md#tables) | [内容与事件](./sheet.md#events) |
| [批注、修订与标注](./writer.md#review) | [超链接](./presentation.md#hyperlinks) | [与 Excel 能力的对应](./sheet.md#excel) |
| [域、脚注尾注与图片](./writer.md#fields) | [与 PowerPoint 的差异](./presentation.md#differences) | |
| [与 Word 的差异](./writer.md#differences) | | |

## 与自动生成的 API 参考的关系

<a href="../../api/">API 参考</a>由页面整合包的类型声明自动生成，列出全部导出与类型（包括 `editor.api` 各接口的类型）。本参考补充 Office.js 风格接口里每个对象的成员与支持状态，两者互相对照使用。
