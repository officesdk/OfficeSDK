# Install and start the runtime

The runtime is the local document process you ship with your app; the document engine (the kit) currently ships inside the runtime package too. The runtime must have the same version as the page package `@officesdk/officesdk-core-editor`.

"Kit" in the download command `offline-kit`, the manifest `kit-manifest.json`, the environment variables `OFFLINE_KIT_*` and the package's `guide/` notes means the runtime package. These names are already published and stay as they are. Every interface the runtime commits to is in the [Runtime reference](../reference/runtime.md).

## Supported platforms

| Platform | Target name (target) | Main program in the package |
| --- | --- | --- |
| macOS Apple silicon | `aarch64-apple-darwin` | `offline-kit-runtime` |
| macOS Intel | `x86_64-apple-darwin` | `offline-kit-runtime` |
| Linux arm64 | `aarch64-unknown-linux-gnu` | `offline-kit-runtime` |
| Linux x64 | `x86_64-unknown-linux-gnu` | `offline-kit-runtime` |
| Windows ARM64 | `aarch64-pc-windows-msvc` | `offline-kit-runtime.exe` |
| Windows x64 | `x86_64-pc-windows-msvc` | `offline-kit-runtime.exe` |
| HarmonyOS arm64 | `aarch64-unknown-linux-ohos` | N-API module `liboffline_kit.so`, running inside the app process |

The Windows packages link the C runtime dynamically: the target machine needs the Microsoft Visual C++ 2015-2022 Redistributable (x64 or ARM64, matching the package); without it the runtime does not start. OfficeSDK (Commercial) exports documents, sheets and presentations to PDF and ships the fallback fonts `okfont/` in its package; Linux and HarmonyOS usually have no Office fonts, so text is laid out with the fallback fonts, and for Office-like output the host puts the fonts documents use into `<work root>/user-fonts` before starting the runtime (see the [runtime reference](../reference/runtime.md#export-to-pdf)).

## Download

### With the offline-kit command

After installing the page package, run in your project:

```sh
npx offline-kit info                                    # show the release information of this package
npx offline-kit fetch --target aarch64-apple-darwin --out vendor/kit
npx offline-kit fetch --target aarch64-apple-darwin,x86_64-pc-windows-msvc --out vendor/kit
npx offline-kit outdated --channel stable               # check for a newer stable release
```

`fetch` downloads the runtime of the same version as the package from the GitHub Releases described below (`https://github.com/officesdk/OfficeSDK/releases/download/v<version>/`), verifies its SHA-256 and size, and extracts it to `<out>/<target>/` (replacing the folder as a whole). Downloads are cached in `~/.cache/offline-kit/`, so the command can be repeated offline once the cache is complete. It exits with a non-zero status when the network fails or a digest does not match.

`outdated` and `fetch --channel` learn the latest version of each channel from the dist-tags of `@officesdk/officesdk-core-editor` on npm: `stable` follows `latest`; `rc` follows the newer of `next` and `latest`, so once a stable release is out, the rc channel reports it too.

Environment variables change where the command downloads from and queries:

| Environment variable | Effect |
| --- | --- |
| `OFFLINE_KIT_RELEASE_URL` | A mirror with the same layout as GitHub, up to and including `releases/download/`; the command downloads `<base>v<version>/<file>` |
| `OFFLINE_KIT_NPM_REGISTRY` | The npm registry used to look up channel versions. When unset, the registry from your npm configuration is used (passed in when run through `npx`), then `https://registry.npmjs.org/`; registries configured per scope are not read |
| `OFFLINE_KIT_DIST_URL` | An internal release directory of your organization (with `releases/<version>/` and `channels/<channel>.json`). When set, it takes precedence over the two above |
| `OFFLINE_KIT_CACHE_DIR` | The cache folder |

Wherever it downloads from, the command verifies the files against the SHA-256 in `release.json` and fails on a mismatch.

### From GitHub Releases

The runtime is published in the [Releases of officesdk/OfficeSDK](https://github.com/officesdk/OfficeSDK/releases) (tag `v<version>`). Each release includes:

- `officesdk-core-runtime-<version>-<target>.tar.gz`: the runtime for each platform (named `offline-kit-<version>-<target>.tar.gz` up to 0.2.5-rc.7);
- `release.json`: version information and the digest of each file;
- `SHA256SUMS`: the SHA-256 of each file (the page package listed there is not in the release; install it from npm);
- `LICENSE.md`: the license notice;
- `kit-manifest.json`: the download manifest of the runtime and the editor resources (fields in the [Runtime reference](../reference/runtime.md#kit-manifest-json)). It lists the runtime package of each platform and the digest of every file in it, and points the editor resources to the npm package
  `@officesdk/officesdk-core-editor`. It is meant for callers that download the runtime at run time.

Which release goes with which npm package is shown in the [version table on the repository home page](https://github.com/officesdk/OfficeSDK#版本).

Verify the files after downloading:

```sh
sha256sum -c SHA256SUMS --ignore-missing      # on macOS: shasum -a 256 -c SHA256SUMS --ignore-missing
tar -xzf officesdk-core-runtime-<version>-aarch64-apple-darwin.tar.gz -C vendor/kit/aarch64-apple-darwin
```

## Package files

Keep these files in one folder. The runtime finds them next to its own executable; the start command does not pass their paths.

| File | Purpose |
| --- | --- |
| `offline-kit-runtime` | The document process (`.exe` on Windows) |
| `compose-worker` | Child process for merging sheet edits (`.exe` on Windows) |
| `modoc.js` | The script `compose-worker` loads |
| `mow_wasm.js`, `mow_wasm.d.ts`, `mow_wasm_bg.wasm` | WebAssembly files of the document model |
| `guide/` | The protocol and usage notes shipped with the package; `guide/host-channel.json` is the authoritative definition of every command's fields |
| `release.json` | Release information of this package |
| `LICENSE.md` | The license notice |
| `okfont/` | Commercial edition only: the fallback fonts for PDF export and their licenses; keep it as shipped, PDF export returns `pdf-font-missing` when it is missing or changed |

## Start

```sh
offline-kit-runtime serve --work <writable directory>
```

- The only arguments are `serve` and `--work`. `<writable directory>` is the work root your app gives the runtime; the runtime keeps the records of open documents there. The host does not read its contents.
- Starting without `serve` fails and exits.
- `production.json` in the work root is the conversion configuration: when it is missing the runtime writes the default content, when it exists it is used as is. Restart the runtime after changing it.

Show the version (needs no work root and starts no service):

```sh
offline-kit-runtime --version          # OfficeSDK (Community) <version> (protocol 5, index 3, stable); earlier versions start with OfficeSDK Core
offline-kit-runtime --version --json   # full release information, the same as release.json in the package
```

## The four standard streams

Prepare four pipes when you start the child process:

| Stream | Direction | Content |
| --- | --- | --- |
| stdin | host → runtime | Command frames |
| stdout | runtime → host | Response frames |
| stderr | runtime → host | Error text, for logging only; not command frames |
| file descriptor 3 | both | Media and font bytes |

File descriptor 3 must be a pipe or a socket. In Node.js: `stdio: ["pipe", "pipe", "pipe", "pipe"]`.

On Windows this byte channel is split into two one-way pipes: the runtime's read end and the runtime's write end. You can pass two inheritable handles in the environment variable `OFFLINE_KIT_STREAM_HANDLES=<read handle>,<write handle>`; without it the runtime uses the inherited descriptors 3 (read) and 4 (write), which in Node.js means five `"pipe"`s.

## ready frame

After its start-up checks, the runtime writes its first frame to stdout:

```json
{"ready":true,"protocolVersion":"5","kitVersion":"0.2.5"}
```

The host must read `ready` as `true` before it sends any command. `kitVersion` is only for logging and diagnosis; compare it with `getReleaseInfo().version` in the page, see [Versioning and compatibility](../reference/versioning.md).

## Exit

Closing stdin only means the host sends no more commands. The records of open documents stay in the work root and can continue next time. Send `discard` only when the user explicitly chooses to drop their changes; closing a window does not send `discard`.

## HarmonyOS

HarmonyOS apps cannot run the executables in the package. There the runtime runs as the N-API module `liboffline_kit.so` on a thread of the app process, without `compose-worker`. Command frames, the byte channel, commands and error codes are the same as in process mode. The `index.d.ts` in the package describes the ArkTS interface:

```ts
import kit from 'liboffline_kit.so';

const handle = kit.start(resourceDir, workDir, onFrame, onSide, onExit);
```

`resourceDir` is the folder that holds `modoc.js` (and `okfont/` in the Commercial edition), `workDir` matches the work root of `serve --work`, and `onFrame` receives one command frame at a time without the length prefix (the first is ready). See `guide/` in the package for details.

Steps:

1. Download: `npx offline-kit fetch --target aarch64-unknown-linux-ohos --out vendor/kit`, or download `officesdk-core-runtime-<version>-aarch64-unknown-linux-ohos.tar.gz` from the release as described above and verify it.
2. Put `liboffline_kit.so` into `libs/arm64-v8a/` of the HAP module.
3. Put `index.d.ts` at `src/main/cpp/types/liboffline_kit/index.d.ts`, write `"name": "liboffline_kit.so", "types": "./index.d.ts"` in the `oh-package.json5` in the same folder, and reference that folder in the module dependencies.
4. Put `modoc.js` into rawfile, copy it to a sandbox folder before starting, and pass that folder to `start` as `resourceDir`. With the Commercial edition, put the whole `okfont/` folder into rawfile too and copy it as is into the same sandbox folder (file names contain brackets, such as `NotoSansSC[wght].ttf`; do not rename them).

In `kit-manifest.json` the platform key for HarmonyOS is `openharmony-arm64`, and its entry is in the `module` field (`liboffline_kit.so`); there is no `binary` field.

The HarmonyOS package is a preview for now: the embedding entry has been tested on macOS with the same code but has not yet run on a HarmonyOS device.
