# 错误码

runtime 的失败响应是 `{"id":…,"ok":false,"code":"…","error":"…"}`。Host 按 `code` 分支；`error` 的英文句子只供人读，不能拿它做相等比较。本页列出协议版本 `"5"` 的错误码：何时出现、下一步。机器可读的码表在 runtime 包的 `guide/host-channel.json`（`errors`），与本页不一致时以包内文件为准。

不认识的 `code` 按一般失败处理：协议内追加错误码时发行版本只升 MINOR（见[版本与兼容性](./versioning.md)）。[结果未知](#结果未知)不是错误码，处理方式写在最后。

编辑器页面接口（JS API）抛出的错误是另一套码，见[错误码与宿主接入](./jsapi/errors-host.md)。

## 速查

| 场景 | `code` |
| --- | --- |
| [帧与字段](#帧与字段) | `request-not-json`、`request-not-object`、`id-required`、`duplicate-id`、`cancelled`、`operation-required`、`unknown-operation`、`unknown-field`、`missing-field`、`forbidden-field`、`response-too-large`、`response-rejected` |
| [必填字段](#必填字段) | `path-required`、`document-id-required`、`target-required`、`suite-required`、`change-body-required`、`password-required` |
| [打开与内容](#打开与内容) | `need-password`、`wrong-password`、`open-failed`、`content-load-failed`、`document-missing`、`suite-missing`、`blank-template-missing`、`legacy-format-unsupported` |
| [编辑与保存](#编辑与保存) | `change-body-rejected`、`media-forbidden`、`save-in-progress`、`save-did-not-complete`、`file-changed`、`path-missing`、`target-in-use`、`unsupported-format`、`pdf-font-missing`、`sheet-not-found`、`convert-failed`、`compose-no-result`、`copy-failed`、`result-unknown` |
| [用户文件访问](#用户文件访问) | `file-locked`、`file-readonly`、`file-access-denied` |
| [媒体](#媒体) | `unknown-media-reference`、`media-kind-rejected`、`media-stream-unavailable`、`media-stream-too-large`、`media-range-unsatisfiable`、`media-budget-exceeded`、`media-write-pending`、`media-evicted`、`media-missing` |
| [字体](#字体) | `font-provider-missing`、`font-request-rejected`、`font-read-rejected`、`font-family-rejected`、`font-stream-unavailable`、`font-stream-too-large`、`not-found` |
| [限制编辑](#限制编辑) | `restriction-invalid`、`restriction-malformed`、`restriction-password-required`、`restriction-password-incorrect`、`restriction-password-already-set`、`restriction-password-not-set`、`protection-unsupported` |
| [订阅证书](#订阅证书) | `license-text-missing`、`license-required`、`license-invalid`、`license-not-yet-valid`、`license-expired`、`license-version-expired`、`license-max-version`、`license-revoked`、`license-issuer-invalid`、`license-issuer-scope`、`license-issuer-expired`、`feature-not-licensed`、`license-clock-behind`、`license-append-env-source` |

## 帧与字段

| `code` | 何时出现 | 下一步 |
| --- | --- | --- |
| `request-not-json` | 命令帧不是 JSON | 改成 JSON 对象再发。这帧响应不带 `id` |
| `request-not-object` | 命令帧不是 JSON 对象 | 改成对象再发。这帧响应不带 `id` |
| `id-required` | 命令帧没有合法 `id` | 补上非负整数，或 1 到 128 字节的非空字符串。这帧响应不带 `id` |
| `duplicate-id` | 同一个 `id` 的上一条还没有写完响应 | 换一个 `id`。先接受的那条仍会回来 |
| `cancelled` | Host 用控制帧 `cancel`（能力 `hostControl`）取消了这条命令，它在开始执行前被取消 | 命令没有执行，没有任何效果。需要时重新发送 |
| `operation-required` | 命令帧没有 `op` | 补上 `guide/host-channel.json` 里列出的 op |
| `unknown-operation` | `op` 不在 `guide/host-channel.json` | 改用已列出的 op |
| `unknown-field` | 请求带了该 op 未列出的字段 | 删掉多余字段再发。顶层 `id` 在解码前取走，不是未知字段 |
| `missing-field` | 缺少该 op 的必填字段，且该字段没有专用码 | 按 `guide/host-channel.json` 的 `required` 补齐 |
| `forbidden-field` | 请求带了工作目录类键 | 删掉这些键。`error` 里会写出键名 |
| `response-too-large` | 文档或响应太大：内容转义后放不进一个响应帧，或文稿、幻灯片超过解码限额（保存、导出合并未保存修改后超过同一组限额也是这个码），或资源超过字节上限 | 新打开、新建、导入没有建立记录；重新导入失败时原记录不变；保存、导出没有写文件，未保存的修改保留。告诉用户文件过大；带 `detail` 时可按它细分，见下文 |
| `response-rejected` | runtime 的响应里出现工作目录键或密码键，被出口过滤拦下 | 当作这一次明确失败，不重放。保留 stderr 日志并报告 runtime 缺陷 |

`response-too-large` 可以带可选的 `detail` 对象 `{resource, actual, limit}`（数字），旧 Host 忽略它。`detail` 同名不同型：只有 `response-too-large` 的 `detail` 是对象，其余码带的 `detail`（例如 `convert-failed`、`unsupported-format`）都是给人看的字符串，不要解析；先按 `code` 分支再读 `detail`。

| `detail.resource` | 含义 | 建议提示 |
| --- | --- | --- |
| `frame`（响应帧） | 内容放不进一个响应帧（`limit` 为帧预算或生效帧上限）；Host 可以声明更大的帧上限，见 [runtime 帧上限](./runtime.md#帧上限) | 内容过大 |
| `input bytes` | 正文超过解码上限：文稿 100MiB、幻灯片 128MiB | 内容过大 |
| `total text bytes`、`string bytes` | 文字总量超过 64MiB，或单个字符串超过 8MiB；纯长段落、文字超过 64MiB 的文稿会落在这里 | 文字过多 |
| `blocks`、`attribute entries`、`total nodes`、`array items`、`meta bytes` | 结构数量超限（块数文稿、幻灯片都是 300000，约 10 万个短段落；属性条目、节点：文稿 5000000、8000000，幻灯片 8000000、16000000）；文件可能很小 | 段落或对象过多 |
| `resource bytes`、`total resource bytes` | 单个资源超过 1GiB，或全部资源超过 4GiB | 文件过大 |

解码类的 `actual` 是解码停下时的计数，常常只比 `limit` 大一点，不是文档的真实总量。不认识的 `resource` 按「文件过大」处理。块数按 runtime 打开时的峰值内存定，比转换器严；字节、属性条目、节点与转换器一致；表格只受帧上限约束。嵌套过深这类结构错误仍回 `convert-failed`。

## 必填字段

| `code` | 何时出现 | 下一步 |
| --- | --- | --- |
| `path-required` | `open` 缺少 `path` | 补上用户文件路径再发 |
| `document-id-required` | 需要 `documentId` 的 op 缺少该字段 | 使用打开、新建或导入返回的 `documentId` |
| `target-required` | `export` 缺少 `target` | 补上目标路径 |
| `suite-required` | `new` 缺少 `suite` | 补上 `document`、`sheet`、`presentation` 或 `pdf` |
| `change-body-required` | `change` 缺少 `body` | 补上页面给出的 changeset 原文 |
| `password-required` | `set-password` 缺少密码，或限制编辑命令缺少新口令 | 补上这一次的明文。不要把空字符串当成密码 |

## 打开与内容

| `code` | 何时出现 | 下一步 |
| --- | --- | --- |
| `need-password` | 打开或导入加密文件，请求里还没有密码 | Host 进程收集明文，带 `password` 重发同一 op。页面不看到明文 |
| `wrong-password` | 这次密码未被接受 | 可以再收集一次。用户取消则停在打开前 |
| `open-failed` | 打开失败，且不是密码错误 | 把失败告诉用户。不要发 `discard` 清理一个还没有的记录 |
| `content-load-failed` | 内容读不出来 | 告诉页面。记录已经存在时不因此发 `discard` |
| `document-missing` | 表里没有这个 `documentId` | 用 `open` 或 `new` 得到一份记录。不要发 `discard` 清理一个还没有的记录 |
| `suite-missing` | 套件名不能识别 | 改用 `document`、`sheet`、`presentation` 或 `pdf` |
| `blank-template-missing` | 该套件没有空白模板 | 不要把这次 `new` 当成已打开。随包 runtime 的三个套件都有模板 |
| `legacy-format-unsupported` | 社区版（`--edition` 输出 `community`）`open`、`import` 的源文件扩展名是 `.doc`、`.xls`、`.ppt`、模板 `.dot`、`.xlt`、`.pot` 或 WPS 的 `.wps`、`.wpt`、`.et`、`.ett`、`.dps`、`.dpt`（`hint` 为「当前版本不支持 .doc/.xls/.ppt（含模板 .dot/.xlt/.pot）与 WPS（.wps/.wpt/.et/.ett/.dps/.dpt）格式，请改用 .docx/.xlsx/.pptx」），或 OOXML 模板、启用宏与放映的格式 `.dotx`、`.docm`、`.dotm`、`.xltx`、`.xlsm`、`.xltm`、`.potx`、`.potm`、`.pptm`、`.ppsx`、`.ppsm`（自本版本起；`hint` 为「当前版本只支持 .docx/.xlsx/.pptx，不支持 Office 模板、启用宏与放映格式（.dotx/.docm/.dotm/.xltx/.xlsm/.xltm/.potx/.potm/.pptm/.ppsx/.ppsm），请先另存为 .docx/.xlsx/.pptx；这些格式仅商业版提供」，见 [runtime 接口](./runtime.md#ooxml-variants)），或 UOF 的 `.uot`、`.uos`、`.uop`，或 `.csv`、`.ods`、`.odt`、`.odp`、`.txt`、`.rtf`（按文件名，不读文件、不读证书；这几种格式的 `hint` 分别说明 UOF、CSV、ODS、ODF、纯文本、RTF 仅商业版提供，见 [runtime 接口](./runtime.md#uof)、[CSV 与 ODS](./runtime.md#csv-ods)、[ODT 与 ODP](./runtime.md#odt-odp)、[TXT 与 RTF](./runtime.md#txt-rtf)）；或打开、导入的是其他扩展名下没有加密的 CFB 文件，例如改名为 `.xlsx` 的 `.xls`（见 [runtime 接口](./runtime.md#文件格式)）。响应带 `reason: "edition"` 和中文 `hint`，不带 `purchaseUrl` | 把 `hint` 展示给用户，请用户先另存为 `.docx`、`.xlsx`、`.pptx` 再打开（UOF、CSV、ODS 需在其他软件里另存），不要重试同一文件，不要提示购买。`open` 没有建立记录，不要发 `discard`；`import` 失败时现有记录不变。写成这些格式的目标回 `unsupported-format`，不回这个码。商业版不回这个码 |

## 编辑与保存

| `code` | 何时出现 | 下一步 |
| --- | --- | --- |
| `change-body-rejected` | `change.body` 不能接受 | 不要把这次 changeset 当成已保存。页面可以再发一份合法原文 |
| `media-forbidden` | `change` 带了 `media` | 去掉该字段，只提交 changeset 原文 |
| `save-in-progress` | 同一记录已有保存在进行 | 等这一次保存的响应。不要并行再发 `save` |
| `save-did-not-complete` | 保存没有完成 | 记录仍在。可以在用户再次要求时重试保存 |
| `file-changed` | 保存写回绑定路径时磁盘哈希变了，且没有 `overwrite: true` | 取得用户选择后再发覆盖、另存或 `import`。不要在这次失败后改写用户文件 |
| `path-missing` | 绑定路径的用户文件不在了 | 另存到新路径，或告诉用户文件已经不在 |
| `target-in-use` | 目标或文件键属于另一行，且没有 `overwrite: true` | 帧里有 `holderDocumentId`。用户确认后再带 `overwrite: true` |
| `unsupported-format` | 保存、另存或导出的目标不是这份文档能写的格式：document 写 `.docx`，sheet 写 `.xlsx`，presentation 写 `.pptx`，pdf 只写 `.pdf`；`full` 另可把 document、sheet、presentation 写成 `.pdf`，把四种文档导出或另存为 `.ofd`，把 pdf 导出或另存为 `.docx`、`.xlsx`、`.pptx`，把 document、sheet、presentation 写成同族 UOF（`.uot`、`.uos`、`.uop`），把 sheet 写成 `.csv`、`.ods`（见 [runtime 接口](./runtime.md#文件格式)）。例如目标是 `.doc`、`.xls`、`.ppt`、WPS 格式或模板、启用宏与放映的格式（`.dot`、`.dotx`、`.dotm`、`.docm`、`.xlt`、`.xltx`、`.xltm`、`.xlsm`、`.pot`、`.potx`、`.potm`、`.pptm`、`.ppsx`、`.ppsm`），`.txt`、`.rtf`，从这些格式打开、有改动的文档 `save` 写回原文件（见 [OOXML 模板与启用宏的格式](./runtime.md#ooxml-variants)、[WPS 格式](./runtime.md#wps)、[TXT 与 RTF](./runtime.md#txt-rtf)），文稿、幻灯片、PDF 写 `.csv`、`.ods`，表格、PDF 写 `.odt`、`.odp`，或在 `community` 里把文稿、表格、幻灯片、Markdown 导出为 `.pdf`、写 `.ofd`、UOF、`.csv`、`.ods`、`.odt`、`.odp`、把 PDF 写成 `.docx`、`.xlsx`、`.pptx`；从 `.ofd` 打开的文档保存回这个 `.ofd`（或另存、导出到同一路径）也返回这个码（见 [OFD](./runtime.md#ofd)）。PDF 转 `.pptx` 时，个别文件的内容转不成幻灯片也返回这个码，另带 `detail`（见 [PDF 转文稿、表格、幻灯片](./runtime.md#pdf-to-office)）：这取决于文件内容，换一种目标或换一个文件可能就成功。响应带中文 `hint`，不带 `reason`。`hint` 随构建不同：一般的目标说明各类文档能写的格式（能导出 PDF 的构建另写明文稿、表格、幻灯片还可以导出或另存为 `.pdf`，支持 OFD 的构建再写明 `.ofd` 与从 `.ofd` 打开的文档怎样保存，能把 PDF 转为文稿、表格、幻灯片的构建再写明 PDF 还可以导出或另存为 `.docx`、`.xlsx`、`.pptx`，带 UOF、CSV、ODS 的构建再写明可写的 UOF 与表格的 `.csv`、`.ods`，能把 Markdown 导出 PDF 的构建再写明 Markdown 还可以导出或另存为 `.pdf`；不支持的格式里写明模板与启用宏的格式打开后请另存为 `.docx`、`.xlsx`、`.pptx`，商业版另写明 `.rtf`、`.txt` 只能打开、须另存为 `.docx`）；没有导出 PDF 的构建收到 `.pdf` 目标时，`hint` 说明本构建为什么不能导出 PDF（原文见 [runtime 接口](./runtime.md#导出-pdf)）；不能把 PDF 转为文稿、表格、幻灯片的构建收到 PDF 的 `.docx`、`.xlsx`、`.pptx` 目标，或 PDF 内容转不成幻灯片时，`hint` 说明原因（原文见 [runtime 接口](./runtime.md#pdf-to-office)） | 把 `hint` 展示给用户，让用户改用对应扩展名另存。编辑没有被合并，仍在记录里，什么都没写；不要提示购买。PDF 内容转不成幻灯片时（带 `detail`）把 `detail` 记进日志、不要解析，也不要按这个码记下「该格式不支持」：换一种目标或换一个文件可以再试 |
| `pdf-font-missing` | 导出 `.pdf`、`.ofd` 或打开 `.ofd` 时没有能画出文档文字的字体：商业版 runtime 包内的保底字体目录 `okfont/` 缺失或不全（被删掉或改动过）；或字体目录里一个字体文件都没有（导出 PDF 或 OFD、打开 OFD 都回这个码）；或文稿、表格里有字体目录中任何字体（含保底字体）都画不出的字（例如辅助平面的音乐符号 U+1D11E，整份不导出；缺字体的回退由转换器处理，runtime 不再把字体名对应到本机字体）；或字体目录里有损坏的字体文件。`okfont/` 完整时，本机没装文档用到的字体本身不会返回这个码，文字改用转换器回退到的字体或保底字体（见 [runtime 接口](./runtime.md#导出-pdf)）。PDF 转 `.docx`、`.xlsx`、`.pptx` 只在字体类失败（例如运行中删掉了字体目录，或包内 `okfont/` 缺失、不全）时回这个码。字体目录见 [runtime 接口](./runtime.md#导出-pdf)。响应带中文 `hint` | 把 `hint` 展示给用户。目标没有写入任何东西，编辑仍在记录里（打开 `.ofd` 时不建记录）。恢复 runtime 包内完整的 `okfont/`（例如重新解压 runtime 包），需要时把字体放进 `<工作根>/user-fonts`，重启 runtime 再导出或打开；文稿、表格、幻灯片也可以改为导出 `.docx`、`.xlsx`、`.pptx`。不要提示购买 |
| `sheet-not-found` | `export` 到 `.csv` 时带的 `sheetId`（能力 `csvSheet`）在这份表格里找不到对应的工作表，或是空串。按工作表 id 精确匹配，不按表名；隐藏表也能指定。在证书卡点、合并与写盘之前返回 | 没有写目标，记录与未保存状态不变。用页面当前的工作表 id 重新发起；不传 `sheetId` 则写第一个可见工作表。runtime 不会换成别的表 |
| `convert-failed` | 这一次导入或导出失败。导出 PDF 时还可能是内容渲染失败（见 [runtime 接口](./runtime.md#导出-pdf)；缺字体另回 `pdf-font-missing`）；导出 OFD 时还可能是 PDF → OFD 转换失败；打开不是合法 OFD 的 `.ofd` 也回这个码；PDF 转 `.docx`、`.xlsx`、`.pptx` 时还可能是转换失败（个别内容转不成幻灯片另回 `unsupported-format`，见 [runtime 接口](./runtime.md#pdf-to-office)）。导出、保存、打开、导入因转换器出错失败时响应另带 `detail`（转换器的错误链，给开发者排查用） | 只失败这一次作业。其他记录继续。把 `detail` 记进日志，不要解析、不要原样展示给用户。导出 PDF 失败时目标没有写入任何东西，编辑仍在记录里，可以改为导出 `.docx`、`.xlsx`、`.pptx` |
| `compose-no-result` | 读内容、保存或导出时合并没有给出结果 | 记录和已提交的变化仍在。告诉用户，不发 `discard` 清理 |
| `copy-failed` | 保存或导出把结果写到目标路径失败 | 记录仍在。检查目标路径后，在用户再次要求时重试或另存 |
| `result-unknown` | runtime 写下提交标记后出错，这次变更是否已落盘未知 | 不要重放。这条记录在 runtime 重启前不再接受变更，重启后 runtime 会恢复到确定状态，再重新打开 |

## 用户文件访问

| `code` | 何时出现 | 下一步 |
| --- | --- | --- |
| `file-locked` | 打开、保存或导出的用户文件被另一个应用以冲突的共享模式或锁占用（如 Word/WPS 正开着它） | 记录仍在、`unsaved` 仍为 true，原文件未变。提示用户关闭占用该文件的程序后重试或另存；`overwrite: true` 不能绕过 |
| `file-readonly` | 保存或导出的目标文件带只读属性（Unix 上即没有写位） | 记录仍在、`unsaved` 仍为 true，原文件未变。提示用户取消只读属性或另存；runtime 不会自动去掉只读属性 |
| `file-access-denied` | 打开或读写用户文件没有权限：ACL、属主、目录不可写或只读文件系统 | 记录仍在、`unsaved` 仍为 true。提示用户另存到有权限的位置，或请管理员调整权限 |

## 媒体

| `code` | 何时出现 | 下一步 |
| --- | --- | --- |
| `unknown-media-reference` | 引用、用途或扩展名不被接受；`change` 引用了没有经 `finish-media-write` 写入、也不在已加载内容里的资源 | 使用 `finish-media-write` 返回的引用，或已加载内容里的引用。`purpose` 只能是 `display` 或 `download`。`change` 被拒时这次变化没有进记录，页面包的 Writer 套件已处理 JS API 插图，见包内 `guide/04-results.md`「JS API 插图」 |
| `media-kind-rejected` | document 或 presentation 写资源没带 `kind`、带错 `kind`，或表格带了 `kind` | document 带 `image` 或 `embedding`，presentation 带 `media` 或 `embeddings`，表格不带 |
| `media-stream-unavailable` | 侧流不可用、编号不对，或请求带了 `bytes`、`path` | 检查第 3 号描述符是管道或 socket（Windows 上两端都是管道），并按 `stream` 写满或读满。没有侧流时不要重试字节操作 |
| `media-stream-too-large` | `open-media-read` 这一次要读的字节超过侧流单段上限 1073741824 | 视频和音频改用 `range` 按段读取。其他资源告诉用户文件过大 |
| `media-range-unsatisfiable` | `open-media-read` 的 `range` 不成立：起点超出资源、后缀为 0 或格式不对 | Host 回 416。多段范围不要转给 runtime |
| `media-budget-exceeded` | `finish-media-write` 这次写入会让这份文档的资源超出单文档上限（默认 1 GiB，`OFFLINE_KIT_MEDIA_BUDGET_DOCUMENT`），或让打开中的文档合计超出进程上限（默认 4 GiB，`OFFLINE_KIT_MEDIA_BUDGET_TOTAL`） | 只是这一次写入失败，已有资源不丢。页面提示空间不足，不要原样重试；资源回收见包内 `guide/05-host.md` |
| `media-write-pending` | `save`、`export`、`import` 到达时该文档有未完成的媒体写入，等待超过 30 秒（`OFFLINE_KIT_MEDIA_WRITE_WAIT_MS`）仍没写完 | 可以重试。检查每个 `begin-media-write` 都发了 `finish-media-write` |
| `media-evicted` | `change` 引用了 runtime 已经删除的资源。防御性错误，正常流程不会出现 | 这次变化没有进记录。保留 stderr 日志并报告 runtime 缺陷 |
| `media-missing` | 保存或导出时，内容引用的资源在记录里找不到（图片会以占位图写出，不报这个码） | 记录仍在，什么都没写。不要重试同一次保存或导出，保留 stderr 日志并报告 runtime 缺陷 |

## 字体

| `code` | 何时出现 | 下一步 |
| --- | --- | --- |
| `font-provider-missing` | 字体枚举失败 | 继续打开和编辑。目录可以只有产品侧以后补上的面 |
| `font-request-rejected` | `font-catalog` 或 `font-prioritize` 带了 `handle`、`documentHandle`、`documentId`、`path` 或 `bytes` | 删掉这些字段再发 |
| `font-read-rejected` | `font-read` 带了上面同样的字段 | 只带 `resourceId` |
| `font-family-rejected` | `font-prioritize` 缺少 `family`，或它为空、含路径分隔符 | 使用目录条目里的字体族名 |
| `font-stream-unavailable` | `font-read` 时侧流不可用 | 同 `media-stream-unavailable`。没有侧流时不要重试 |
| `font-stream-too-large` | 字体文件超过侧流单段上限 | 跳过这个资源，继续打开和编辑 |
| `not-found` | `font-read` 的 `resourceId` 没有对应字节 | 使用 `font-catalog` 条目里的 `resourceId`。不要传文件路径 |

## 限制编辑

| `code` | 何时出现 | 下一步 |
| --- | --- | --- |
| `restriction-invalid` | 限制编辑请求不合法：规则请求格式不对、按用户的规则、新口令不满足 6 到 15 个可见 ASCII 字符，或对表格调用 | 修正请求。离线只支持“所有人”范围 |
| `restriction-malformed` | 文档里已有的限制编辑数据无法解析 | 不要重试。页面按只读处理 |
| `restriction-password-required` | 已设限制编辑口令，请求没带当前口令 | 让用户输入当前口令后重发 |
| `restriction-password-incorrect` | 当前口令不对 | 让用户重新输入 |
| `restriction-password-already-set` | 设置口令时文档已有口令，或规则请求带 `setPassword` 而文档已有口令 | 改用修改口令 |
| `restriction-password-not-set` | 修改口令时文档没有口令 | 改用设置口令 |
| `protection-unsupported` | document 的限制编辑数据不能原样写回 DOCX（例如多条规则、按用户的规则）；`open` PDF 时：文件需要密码，或加密方式不认识；加密 PDF 转成 `.ofd`、`.docx`、`.xlsx`、`.pptx` | 告诉用户这一版离线不能保存这份限制；打开、转换 PDF 时告诉用户文件已加密，不支持此操作。不要重试，不要改用其他模型打开 |

## 订阅证书

收费功能被拒时，失败帧另带 `licenseError`、`licenseErrorCode`、`feature`、`hint`、`purchaseUrl` 等字段，见包内 `guide/07-license.md`。把 `hint` 原样展示给用户即可。

| `code` | 何时出现 | 下一步 |
| --- | --- | --- |
| `license-text-missing` | `set-license` 缺少 `license`（证书原文） | 带上证书原文再发 |
| `license-required` | 没有证书 | 导入证书，或到 `purchaseUrl` 购买 |
| `license-invalid` | 证书格式、签名、产品或密钥不对（证书的 `products` 须含 `officesdk`），或本版本不认识 | 重新下载证书；提示升级时升级 runtime |
| `license-not-yet-valid` | 未到生效时间 | 检查系统时间 |
| `license-expired` | 订阅已到期 | 续订，用 `append: true` 导入续订证书（或与原证书放在同一文件） |
| `license-version-expired` | 当前时间超过本版本出包日期加版本有效期 | 升级到新版本 |
| `license-max-version` | 本版本超过证书的 `maxVersion` | 使用证书允许的版本，或升级证书 |
| `license-revoked` | 证书或它的签发机构已吊销 | 联系客服 |
| `license-issuer-invalid` | 签发机构证书无效，或它的根不受本版本信任 | 请签发机构重新签发，或升级 runtime |
| `license-issuer-scope` | 证书超出签发机构获准的产品、功能或到期时间 | 请签发机构重新签发 |
| `license-issuer-expired` | 证书签发时签发机构的授权不在有效期内 | 请签发机构重新签发 |
| `feature-not-licensed` | 生效证书不含商业版 `commercial` | 购买商业版 |
| `license-clock-behind` | 系统时间早于本版本出包日期、上次使用时间或证书签发时间（容差 1 小时） | 校正系统时间；系统时间曾被调到未来时，删除工作目录下的 `license/last-seen` 后重试 |
| `license-append-env-source` | `set-license` 带 `append: true`，但当前证书来自环境变量 `OFFICESDK_LICENSE` 或 `OFFICESDK_LICENSE_FILE`。响应带 `source`（`env` 或 `env-file`）与中文 `hint` | 把续订证书加进环境变量指定的证书文本或文件，或去掉环境变量后再导入 |

## 结果未知

命令帧已经写入 stdin，但没有收到可用的响应（stdout 关闭、长度超过生效的帧上限（默认 67108864）、响应不是 JSON、进程退出）时，这条命令的结果**未知**。它不是一个 `code`：

- 不要假定成功或失败，停止向这份文档发送保存、导出、导入与放弃；
- 不要重发同一帧确认，也不要用 `discard` 清理记录（记录留在工作根里，重启后可以继续）；
- 不要把页面关闭当成保存成功。

请求在写入前就超过生效的帧上限（默认 67108864 字节）时，帧没有写出，属于明确失败，缩小后可以重试。

## 相关页面

- [runtime 接口](./runtime.md)：命令、字段与文件格式
- [错误码与宿主接入](./jsapi/errors-host.md)：编辑器页面接口的错误码
