# kit 文档引擎

kit 是 OfficeSDK 的文档引擎：不需要 Office、不需要界面、不连网络，读写 Word、Excel、PowerPoint 与 PDF 文件。它的能力有四类：

| 能力 | 说明 |
| --- | --- |
| 格式转换 | 在 Office 文件（`.docx`、`.xlsx`、`.pptx`，包括设了打开密码的文件）与编辑器内容之间双向转换 |
| Office.js 原地修改 | 用标准的 Office.js 写法（`PowerPoint.run`、`Word.run`、`Excel.run`）直接修改原文件，没改的部分原样保留 |
| 渲染 | 把页面或幻灯片渲染成预览图 |
| 版面检查 | 找出文字溢出、超出页面、遮挡、字体缺失等问题，给出位置，方便 AI 自己修正 |

kit 可以作为命令行工具运行，也可以作为 MCP 服务接入 AI 客户端。

## 现在怎么用

**kit 目前随 runtime 包一起提供，不需要单独安装，也不单独调用。** runtime 打开、保存、导出文件时，由 kit 完成格式转换。

| 能力 | 现在（经 runtime） | 后续 |
| --- | --- | --- |
| 打开 `.docx`、`.xlsx`、`.pptx`（包括设了打开密码的文件）、`.pdf` | 可用：runtime 的 `open` | — |
| 打开模板、启用宏与放映的格式（`.dotx`、`.docm`、`.dotm`、`.xltx`、`.xlsm`、`.xltm`、`.potx`、`.potm`、`.pptm`、`.ppsx`、`.ppsm`） | OfficeSDK 商业版可用：分别按文稿、表格、幻灯片打开，但不能写回原格式，要保存修改请另存为 `.docx`、`.xlsx`、`.pptx`；带宏文件（`.docm`、`.dotm`、`.xlsm`、`.xltm`、`.pptm`、`.potm`、`.ppsm`）里的宏（VBA）打开时被移除，`open` 响应带 `warnings` 提示用户（见 [runtime 接口](../reference/runtime.md#ooxml-variants)）。公开发布的 runtime（OfficeSDK 社区版）自 自本版本起只打开 `.docx`、`.xlsx`、`.pptx`，这些格式返回 `legacy-format-unsupported` | — |
| 打开 `.doc`、`.xls`、`.ppt`、模板 `.dot`、`.xlt`、`.pot` 与 WPS 格式（`.wps`、`.wpt`、`.et`、`.ett`、`.dps`、`.dpt`） | OfficeSDK 商业版可用（只读），打开后另存为 `.docx`、`.xlsx`、`.pptx`；WPS 私有加密不支持（见 [runtime 接口](../reference/runtime.md#wps)）。公开发布的 runtime（OfficeSDK 社区版）不打开（改了扩展名的这类文件同样不打开），返回 `legacy-format-unsupported`；请改用 `.docx`、`.xlsx`、`.pptx`，已有文件先另存为这些格式再打开（见 [runtime 接口](../reference/runtime.md#文件格式)） | — |
| 打开设了打开密码的 `.doc`、`.xls`、`.ppt` 与 WPS 文件（`.wps`、`.et`、`.dps`） | OfficeSDK 商业版可用：与 `.docx` 一样走密码流程（不带密码回 `need-password`，密码错回 `wrong-password`）；打开后另存为 `.docx`、`.xlsx`、`.pptx` 时用同一个密码加密。不支持：WPS 账号加密、文档权限管理（IRM）、企业安全文档，以及带嵌入对象的 CryptoAPI 加密 `.doc`。公开发布的 runtime（OfficeSDK 社区版）不打开这些格式 | — |
| 保存为 `.doc`、`.xls`、`.ppt`、WPS 与模板、启用宏、放映的格式 | 不提供（社区版与商业版相同），返回 `unsupported-format` | — |
| 保存与导出 `.docx`、`.xlsx`、`.pptx` | 可用：runtime 的 `save`、`export`，写与原文件同类的文件（各套件可写的格式见 [runtime 接口](../reference/runtime.md#文件格式)） | — |
| 保存与导出 `.pdf` | 打开 PDF 可用。写出 `.pdf` 要商业版证书 `commercial`：OfficeSDK 商业版在证书放行时可用；公开发布的 runtime（OfficeSDK 社区版）1.0.0 起无证书时返回 `license-required`（带 `hint`），不写文件（见 [runtime 接口](../reference/runtime.md#文件格式)） | — |
| 把 `.docx`、`.xlsx`、`.pptx` 导出为 `.pdf` | OfficeSDK 商业版可用（macOS、Windows、Linux、HarmonyOS 包）：经 runtime 的 `export` 或另存为 `.pdf`；包内带保底字体，Linux 与 HarmonyOS 没有 Office 字体时文字改用保底字体，要与 Office 版式一致需要 Host 准备文档用到的字体。公开发布的 runtime（OfficeSDK 社区版）不提供，返回 `unsupported-format`（见 [runtime 接口](../reference/runtime.md#导出-pdf)） | — |
| 打开、保存、导出 UOF（`.uot`、`.uos`、`.uop`） | OfficeSDK 商业版可用（所有平台）：`.uot` 按文稿、`.uos` 按表格、`.uop` 按幻灯片打开，能保存回原 UOF 文件，也能另存为 `.docx`/`.xlsx`/`.pptx`、`.pdf`、`.ofd`；文稿、表格、幻灯片能导出或另存为同族 UOF。UOF 不支持密码。公开发布的 runtime（OfficeSDK 社区版）不提供（见 [runtime 接口](../reference/runtime.md#uof)） | — |
| 打开、保存、导出 `.csv`、`.ods` | OfficeSDK 商业版可用（所有平台）：按表格打开，能保存回原文件，也能另存为 `.xlsx` 等；表格能导出或另存为 `.csv`、`.ods`。CSV 编码自动识别、只认逗号分隔，写出时只写一个工作表（默认第一个可见工作表，导出时可指定）；二者不支持密码。公开发布的 runtime（OfficeSDK 社区版）不提供（见 [runtime 接口](../reference/runtime.md#csv-ods)） | — |
| 打开、保存、导出 `.odt`、`.odp` | OfficeSDK 商业版可用（所有平台）：分别按文稿、幻灯片打开，能保存回原文件，也能另存为 `.docx`、`.pptx`；文稿、幻灯片能导出或另存为 `.odt`、`.odp`；不支持密码。公开发布的 runtime（OfficeSDK 社区版）不提供（见 [runtime 接口](../reference/runtime.md#odt-odp)） | — |
| 打开 `.txt`、`.rtf` | OfficeSDK 商业版可用（所有平台）：按文稿只读打开，纯文本自动识别编码（UTF-8、GBK、BIG5、Shift_JIS、UTF-16）；保存修改须另存为 `.docx`。公开发布的 runtime（OfficeSDK 社区版）不提供（见 [runtime 接口](../reference/runtime.md#txt-rtf)） | — |
| Markdown 导出 PDF | OfficeSDK 商业版可用（能导出 PDF 的平台）：Markdown 导出或另存为 `.pdf`（只写副本），标题、列表、表格、代码块与本地图片保留。社区版不提供（见 [runtime 接口](../reference/runtime.md#markdown-pdf)） | — |
| 导出、另存为 `.ofd`；打开 `.ofd` | OfficeSDK 商业版可用（与导出 PDF 相同的平台）：文稿、表格、幻灯片、PDF 都能导出或另存为 `.ofd`（只写副本，不改绑定）；打开 `.ofd` 时转成 PDF，按 PDF 打开，但不能直接保存回原 `.ofd`。公开发布的 runtime（OfficeSDK 社区版）不提供（见 [runtime 接口](../reference/runtime.md#ofd)） | — |
| 把 `.pdf` 转为 `.docx`、`.xlsx`、`.pptx` | OfficeSDK 商业版可用（与导出 PDF 相同的平台）：PDF 导出或另存为 `.docx`、`.xlsx`、`.pptx`（转换，只写副本，不改绑定）；要编辑转出的文件，再用 `open` 打开它。公开发布的 runtime（OfficeSDK 社区版）不提供，返回 `unsupported-format`（见 [runtime 接口](../reference/runtime.md#pdf-to-office)） | — |
| 其他跨格式转换 | 不提供，返回 `unsupported-format` | 随独立发布的 kit 提供 |
| 表格中 EMF、WMF、TIFF 图片的预览 | 可用 | — |
| 独立的命令行工具与 MCP 服务 | 不提供 | 随独立发布的 kit 提供 |
| 不打开编辑器、在后台用 Office.js 修改文件 | 不提供 | 随独立发布的 kit 提供 |
| 渲染预览图、版面检查 | 不提供 | 随独立发布的 kit 提供 |
| 更多输入与输出格式 | 不提供 | 以独立发布时的说明为准 |

现在要在应用里让 AI 修改文档，请用 editor 的 JS API，见[用 JS API 修改文档](./ai-editing.md)。

## 与 editor JS API 的区别

两者都用 Office.js 风格的接口，适用场景不同：

| | editor 的 JS API | kit（独立发布后） |
| --- | --- | --- |
| 修改的对象 | 用户在编辑器里**正在编辑**的文档 | 磁盘上的文件 |
| 界面 | 修改实时显示，用户可以继续编辑 | 无界面 |
| 回滚 | Slide 可沿编辑历史撤销 | 由调用方自己保留原文件 |
| 保存 | 经 `change` 由 runtime 合并、保存 | 直接写出文件 |
| 适合 | 应用内的 AI 助手、所见即所得的修改 | 后台批量处理、服务端与 AI Agent 无人值守处理 |

## 平台

目前 kit 随 runtime 包提供，平台与 runtime 相同，见[安装与启动 runtime](./install-kit.md#支持的平台)。独立发布后的平台与下载方式，以届时的 Release 说明为准。

## 了解更多

独立发布的 kit 的 PowerPoint Office.js 成员覆盖、`ext` 扩展与命令行 / MCP 工具见 [kit 的 PowerPoint Office.js 参考（预览）](./kit-officejs.md)，其中也有它与 editor Slide JS API 的对照。

kit 的完整介绍（能力、格式、Office.js 覆盖范围、检查规则）见 GitHub 上的 [officekit 介绍](https://github.com/officesdk/OfficeSDK/tree/main/officekit)。其中尚未随本 SDK 提供的能力，以独立发布时的说明为准。
