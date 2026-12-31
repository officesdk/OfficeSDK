# OfficeSDK

OfficeSDK 让桌面与移动应用离线打开、编辑、保存 Word、PowerPoint、Excel 和 PDF 文件，不依赖任何网络服务。

*OfficeSDK lets desktop and mobile apps open, edit and save Word, PowerPoint, Excel and PDF files offline. It has three parts: the editor (an npm page package for the WebView), the runtime (a local document process) and the kit (the document engine, shipped inside the runtime package for now). See the [English overview](https://officesdk.github.io/OfficeSDK/en/guide/overview).*

- 文档：<https://officesdk.github.io/OfficeSDK/>
- editor（npm）：[`@officesdk/officesdk-core-editor`](https://www.npmjs.com/package/@officesdk/officesdk-core-editor)
- runtime 下载：本仓库的 [Releases](https://github.com/officesdk/OfficeSDK/releases)

本仓库是 OfficeSDK editor 与 runtime 唯一的 GitHub 仓库：首页说明、文档站源（`docs/`）、版本对照表，以及 runtime 各平台二进制的 Release。editor 在 npm。每个版本在 npm 与本仓库 Release 同时发布，版本号相同。

## 三个部分

OfficeSDK 由三部分组成，调用顺序是 **editor → runtime → kit**：

| 部分 | 在哪里 | 作用 |
| --- | --- | --- |
| editor（页面整合包 `@officesdk/officesdk-core-editor`） | npm | 运行在应用的 WebView 里，创建 Writer、Slide、Sheet、PDF 编辑器；提供 JS API，让 AI 或业务代码修改用户正在编辑的文档 |
| runtime | 本仓库的 [Releases](https://github.com/officesdk/OfficeSDK/releases)，每个平台一个压缩包 | 随应用分发的本地文档进程，负责打开、合并编辑、保存与导出文件 |
| kit | 目前在 runtime 包里一起提供，以后独立发布 | 文档引擎：格式转换与渲染，由 runtime 调用 |

```mermaid
flowchart LR
  subgraph Host["宿主应用（Host）"]
    AI["AI / 业务代码"]
    Editor["editor<br/>WebView 页面"]
    subgraph Runtime["runtime 本地进程"]
      Kit["kit 文档引擎<br/>目前随 runtime 包提供"]
    end
  end
  Files[("用户文件<br/>.docx .xlsx .pptx .pdf")]
  AI -- "JS API" --> Editor
  Editor <-- "变化 / 内容（经 Host 转发）" --> Runtime
  Runtime <-- "读写" --> Files
```

页面里的 editor 不读写文件，也不直接连接 runtime：宿主应用把 editor 产生的变化转给 runtime（标准输入输出上的命令帧；HarmonyOS 上为 N-API 调用），runtime 用 kit 读写用户文件。三个部分用同一个版本号发布，必须配套使用。

| 想了解 | 文档 |
| --- | --- |
| 三部分的功能与架构图 | [产品概览](https://officesdk.github.io/OfficeSDK/guide/overview) |
| 让 AI 经 editor 的 JS API 修改文档 | [用 JS API 修改文档](https://officesdk.github.io/OfficeSDK/guide/ai-editing) |
| runtime 对宿主承诺的接口 | [runtime 接口](https://officesdk.github.io/OfficeSDK/reference/runtime) |
| kit 的能力与现状 | [kit 文档引擎](https://officesdk.github.io/OfficeSDK/guide/kit) |
| 快速开始、编辑器配置、API 参考 | [文档站](https://officesdk.github.io/OfficeSDK/) |

## 安装 editor

```sh
npm install @officesdk/officesdk-core-editor          # 稳定版
npm install @officesdk/officesdk-core-editor@next     # 预发布版
```

## 获取 runtime

下载命令 `offline-kit`、清单 `kit-manifest.json` 与包内说明里的「Kit」都指 runtime 包。

### 用命令下载

```sh
npx offline-kit fetch --target aarch64-apple-darwin,x86_64-pc-windows-msvc --out vendor/kit
```

`fetch` 下载与已安装的 editor 同版本的 runtime，并校验 SHA-256。

### 从 Release 下载

本仓库的 [Releases](https://github.com/officesdk/OfficeSDK/releases) 每个版本（tag `v<版本>`）附带：

| 文件 | 内容 |
| --- | --- |
| `officesdk-core-runtime-<版本>-<target>.tar.gz` | 各平台的 runtime（内含 kit；0.2.5-rc.7 及以前名为 `offline-kit-<版本>-<target>.tar.gz`） |
| `release.json` | 版本信息与各文件摘要 |
| `SHA256SUMS` | 各文件的 SHA-256 |
| `LICENSE.md` | 许可声明 |
| `kit-manifest.json` | runtime 与编辑器资源的下载清单（按平台列出 runtime 包与包内文件摘要，编辑器资源指向 npm） |

下载、校验并解压（以 `aarch64-apple-darwin` 为例）：

```sh
curl -LO https://github.com/officesdk/OfficeSDK/releases/download/v<版本>/SHA256SUMS
curl -LO https://github.com/officesdk/OfficeSDK/releases/download/v<版本>/officesdk-core-runtime-<版本>-aarch64-apple-darwin.tar.gz
sha256sum -c SHA256SUMS --ignore-missing     # macOS：shasum -a 256 -c SHA256SUMS --ignore-missing
mkdir -p vendor/kit/aarch64-apple-darwin
tar -xzf officesdk-core-runtime-<版本>-aarch64-apple-darwin.tar.gz -C vendor/kit/aarch64-apple-darwin
```

`SHA256SUMS` 里也列着 editor 的 tgz，它不在 Release 里（从 npm 安装），`--ignore-missing` 会跳过它。

支持的平台：`aarch64-apple-darwin`、`x86_64-apple-darwin`、`aarch64-unknown-linux-gnu`、`x86_64-unknown-linux-gnu`、`aarch64-pc-windows-msvc`、`x86_64-pc-windows-msvc`、`aarch64-unknown-linux-ohos`（HarmonyOS，N-API 模块）。每个版本实际提供的平台以该版本 Release 为准。

## 最小示例

```sh
offline-kit-runtime serve --work <可写目录>     # Host 拉起 runtime，读到 ready 帧后发送命令
```

```ts
import { createOfflineEditor, parseResourceCatalog } from "@officesdk/officesdk-core-editor";

const editor = await createOfflineEditor({
  container: document.getElementById("editor")!,
  suite: "document",
  mode: "readonly",
  content,                        // runtime open 响应中的 content
  language: "zh-CN",
  direction: "ltr",
  resources: { baseUrl, catalog: parseResourceCatalog(catalogJson) },
  fontProvider,
});
await editor.start();
```

完整流程见[快速开始](https://officesdk.github.io/OfficeSDK/guide/quick-start)与[打开、编辑、保存](https://officesdk.github.io/OfficeSDK/guide/open-edit-save)；让 AI 修改文档见[用 JS API 修改文档](https://officesdk.github.io/OfficeSDK/guide/ai-editing)。

## 版本

- editor 与 runtime 版本必须一致；runtime 的 ready 帧带 `kitVersion`（字段名里的 kit 即 runtime），页面可用 `getReleaseInfo().version` 对照。
- 预发布版本形如 `X.Y.Z-rc.N`，npm 标签 `next`，Release 标为 Pre-release。
- 兼容性说明见[版本与兼容性](https://officesdk.github.io/OfficeSDK/reference/versioning)。

下表由发版流程自动维护：每个版本一行，列出该版本的 GitHub Release（表中「Kit」即 runtime 包）与同版本的 npm 包。两个标记之间的表格由发版流程生成，请不要手工编辑。

<!-- officesdk-core:versions:start -->
| 版本 | GitHub Release（Kit） | npm（编辑器） | 文档 |
|---|---|---|---|
| 1.0.0 | [v1.0.0](https://github.com/officesdk/OfficeSDK/releases/tag/v1.0.0) | [@officesdk/officesdk-core-editor@1.0.0](https://www.npmjs.com/package/@officesdk/officesdk-core-editor/v/1.0.0) | [文档](https://officesdk.github.io/OfficeSDK/) |
| 0.3.0-rc.47（预发布） | [v0.3.0-rc.47](https://github.com/officesdk/OfficeSDK/releases/tag/v0.3.0-rc.47) | [@officesdk/officesdk-core-editor@0.3.0-rc.47](https://www.npmjs.com/package/@officesdk/officesdk-core-editor/v/0.3.0-rc.47) | [文档](https://officesdk.github.io/OfficeSDK/) |
| 0.3.0-rc.33（预发布） | [v0.3.0-rc.33](https://github.com/officesdk/OfficeSDK/releases/tag/v0.3.0-rc.33) | [@officesdk/officesdk-core-editor@0.3.0-rc.33](https://www.npmjs.com/package/@officesdk/officesdk-core-editor/v/0.3.0-rc.33) | [文档](https://officesdk.github.io/OfficeSDK/) |
| 0.3.0-rc.1（预发布） | [v0.3.0-rc.1](https://github.com/officesdk/OfficeSDK/releases/tag/v0.3.0-rc.1) | [@officesdk/officesdk-core-editor@0.3.0-rc.1](https://www.npmjs.com/package/@officesdk/officesdk-core-editor/v/0.3.0-rc.1) | [文档](https://officesdk.github.io/OfficeSDK/) |
<!-- officesdk-core:versions:end -->

## License

OfficeSDK 的 editor、runtime 与其中的 kit 是闭源商用软件，Copyright © 2026 OfficeSDK.com。它不以任何开源许可发布。使用须遵守 [OfficeSDK EULA](https://officesdk.com/legal/eula)，评估与生产使用都需要许可文件或许可密钥。详见仓库根目录的 `LICENSE.md`。

*The OfficeSDK editor, runtime and kit are closed-source commercial software. Use is governed by the [OfficeSDK EULA](https://officesdk.com/legal/eula). See `LICENSE.md` in this repository.*
