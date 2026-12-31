# kit 的 PowerPoint Office.js 参考（预览）

::: warning 后续提供
本页介绍随**独立发布的 kit** 提供的能力：不打开编辑器、在后台用 Office.js 修改 PowerPoint 文件，以及命令行工具与 MCP 服务。**当前 runtime 包随附的 kit 只做格式转换，不包含这些能力。** 下面的成员覆盖是预览，以独立发布时的说明为准。现在要在应用里让 AI 修改幻灯片文件，请用 editor 的 [Slide JS API](../reference/jsapi/presentation.md)。
:::

kit 用标准的 Office.js PowerPoint 写法直接修改 `.pptx` 文件：没有界面，一段脚本就是一次 `PowerPoint.run`，修改写回原文件，没改的部分原样保留。除了 Office.js 的标准成员，kit 还在 `ext` 下补充了 Office.js 没有的常用能力（版面检查、演讲者备注、切换、动画、图表、阴影、渐变等）。

## 与 editor Slide JS API 的关系 {#relation}

两者是**同一种脚本写法**（`PowerPoint.run` + `load` / `sync`），面向不同的场景，覆盖面也不同：

| | editor 的 Slide JS API | kit（独立发布后） |
| --- | --- | --- |
| 修改的对象 | 用户在编辑器里**正在编辑**的幻灯片文件 | 磁盘上的 `.pptx` 文件 |
| 界面 | 修改实时显示，用户可以继续编辑 | 无界面；可以渲染预览图 |
| 出错时 | 已 `sync` 的修改留在文档里，可沿编辑历史撤销 | 整段脚本的修改自动撤销 |
| 保存 | 经 `change` 由 runtime 合并、保存 | 直接写出文件 |
| 版面检查 | 不提供 | `ext.inspect()` 返回问题清单 |
| Office.js 之外的能力 | 不提供 `ext` | `ext` 扩展（见下文） |
| 适合 | 应用内的 AI 助手、所见即所得的修改 | 后台批量处理、服务端与 AI Agent 无人值守处理 |

不带 `ext` 的脚本两边都能运行，前提是只用两边都提供的成员。按类对照两边的成员数（editor 一列只计已支持的成员）：

<!--@include: ./_kit-compare.md-->

## 脚本示例 {#example}

```js
await PowerPoint.run(async (context) => {
  const slide = context.presentation.slides.getItemAt(0);
  const box = slide.shapes.addTextBox("2026 年第三季度经营回顾", { left: 40, top: 30, width: 640, height: 60 });
  box.textFrame.textRange.font.size = 32;
  slide.ext.notes.textRange.text = "开场先讲结论。";        // 演讲者备注（扩展）
  const report = context.presentation.ext.inspect();     // 版面检查（扩展）
  await context.sync();
  return report.value.summary;                           // { slides, errors, warnings, infos }
});
```

脚本运行在隔离环境里：只有 ECMAScript 内置对象、`PowerPoint`、`OfficeExtension`、精简的 `Office` 与 `console`，不能访问文件和网络；图片等外部内容以 Base64 传入。

## 版面检查 `ext.inspect()` {#inspect}

`presentation.ext.inspect(options)` 与 `slide.ext.inspect(options)` 检查本批之前所有修改之后的文档，`sync()` 之后读取结果。问题清单具体到哪一页、哪个形状、该怎么改，方便 AI 自己修正。

| 规则 | 检查内容 | 默认级别 |
| --- | --- | --- |
| `text-overflow` | 文字超出文本框（未开启自动缩放时），给出溢出量 | error |
| `off-slide` | 形状全部或部分超出幻灯片 | warning |
| `overlap` | 两个有文字的形状重叠，或文字压在另一个形状上 | warning |
| `empty-placeholder` | 留有未填写的占位符 | warning |
| `font-fallback` | 字体缺失而回退，给出实际使用的字体 | warning |
| `low-contrast` | 文字与背景的对比度不足 | warning |
| `tiny-text` | 字号小于阈值（默认 10 pt） | info |
| `misalignment` | 本应对齐的形状差了 1 pt 以内 | info |

选项：`rules`（只运行这些规则）、`tolerance`（几何检查的容差，默认 0.5 pt）、`minFontSize`（`tiny-text` 的阈值）。

## 命令行与 MCP {#tools}

kit 可以作为命令行工具运行，也可以作为 MCP 服务接入 AI 客户端，两者共用同一套会话：一个会话对应一份常驻内存的幻灯片文件，多段脚本依次作用在它上面。

| MCP 工具 | 参数 | 返回 |
| --- | --- | --- |
| `open` | `.pptx`（Base64 或路径），或留空新建 | 会话 id 与文档结构摘要 |
| `run` | 会话 id、脚本（JavaScript 或 TypeScript）、超时、要读入的文件 | 脚本返回值、控制台输出、错误（含是否已撤销）、本次改动的幻灯片 |
| `render` | 会话 id、幻灯片列表、宽度、是否拼成网格 | PNG 预览图 |
| `inspect` | 会话 id、规则选项 | 版面检查报告 |
| `outline` | 会话 id | 每张幻灯片的版式与形状列表（名称、类型、位置、文字摘要） |
| `save` | 会话 id、输出位置 | `.pptx` 或文件路径 |
| `api_reference` | 主题（可选） | 给 AI 读的 API 参考的对应部分 |
| `close` | 会话 id | 释放会话 |

命令行提供 `run`（对文件运行脚本并写出结果）、`render`（渲染预览图）、`inspect`（版面检查）与 `mcp`（以标准输入输出或 HTTP 启动 MCP 服务）四个子命令；命令名与参数以独立发布时的说明为准。

## Office.js 标准成员 {#standard}

按 Office.js 预览版类型（`@types/office-js-preview` 1.0.737）的 PowerPoint API 列出 kit 已实现的成员。说明取自 Office.js 的成员说明。

<!--@include: ./_kit-standard.md-->

## `ext` 扩展成员 {#ext}

Office.js 没有的能力，从对象的 `ext` 属性进入（例如 `slide.ext.notes`、`shape.ext.shadow`、`shapes.ext.addChart(…)`）。只用标准成员的脚本也能在 PowerPoint 加载项里运行；用到 `ext` 的脚本只能在 kit 里运行。

<!--@include: ./_kit-ext.md-->

## 相关页面

- [kit 文档引擎](./kit.md)
- [Slide JS API 参考](../reference/jsapi/presentation.md)
- [用 JS API 修改文档](./ai-editing.md)
