# Runtime reference

This page lists every interface the runtime exposes to the host app (the host below): the host can rely on them, and they evolve under the [versioning rules](./versioning.md) and the [compatibility](#compatibility) notes below. It applies to protocol version `"5"` and work-root index version 3.

The `guide/` folder in the runtime package explains each item, and `guide/host-channel.json` is the machine-readable definition of every command's fields; where they differ from this page, the files in the package win. "Kit" in those notes means the runtime.

## At a glance

| Interface | Purpose |
| --- | --- |
| [Command line](#command-line) | Start the service, query the version and the build edition |
| [Package files](#package-files) | File layout of the runtime package and the start-up check |
| [Standard streams](#standard-streams) | Layout of stdin, stdout, stderr and the byte side stream |
| [Command frames](#command-frames) | Format and pairing of the JSON frames exchanged with the runtime |
| [ready frame](#ready-frame) | Start-up handshake |
| [Commands](#commands) | 26 commands: document sessions, file passwords, media, fonts, edit restriction, subscription licenses |
| [File formats](#file-formats) | What can be opened, saved and exported |
| [Error codes](./errors.md) | Failure `code`s and next steps, and "result unknown" |
| [Side-stream frames](#side-stream-frames) | Chunk format for media and font bytes |
| [Embedded mode](#embedded-mode-harmonyos) | The HarmonyOS N-API interface |
| [Release information](#release-information) | Public fields of `release.json` and `kit-manifest.json` |
| [Compatibility](#compatibility) | What can and cannot change within one protocol version |

The runtime has no HTTP interface. The addresses the page uses to load resources and read media are provided by the host; see [Outside these commitments](#outside-these-commitments).

## Command line

```sh
offline-kit-runtime serve --work <DIR>      # start the service
offline-kit-runtime --version               # one line of version information
offline-kit-runtime --version --json        # full release information (JSON)
offline-kit-runtime --edition               # build edition: community or full
```

| Arguments | Description |
| --- | --- |
| `serve --work <DIR>` | Starts the service. `<DIR>` is the writable work root your app gives the runtime; the runtime keeps the records of open documents there |
| `--version` | Prints one line: `<product name> <version> (protocol <protocol>, index <index version>, <channel>)`, for example `OfficeSDK (Community) <version> (protocol 5, index 3, stable)` from the community edition. The product name is `OfficeSDK (Community)` or `OfficeSDK (Commercial)`; earlier versions print `OfficeSDK Core (Community)` or `OfficeSDK Core (Commercial)`, and versions before the two editions print `offline-kit`. The line is for display and logs: to get the version in code use `--version --json`, to tell the edition use `--edition`. Needs no work root and starts no service |
| `--version --json` | Prints the release information built into the program, identical to `release.json` in the package; fields in [Release information](#release-information) |
| `--edition` | Prints one line with the build edition: `community` (OfficeSDK (Community), the publicly released runtime) or `full` (OfficeSDK (Commercial), which also opens `.doc`, `.xls` and `.ppt`, the templates `.dot`, `.xlt` and `.pot`, and WPS formats; its macOS, Windows, Linux and HarmonyOS packages also export documents, sheets and presentations as PDF, read and write OFD, and convert PDF to documents, sheets and presentations). What each one opens and exports is in [File formats](#file-formats). Needs no work root and starts no service |

Only these four forms are accepted; anything else (including no `serve`) prints the usage and exits with a non-zero status. Install and cache directories are not arguments: the runtime finds its package files next to its own executable.

`production.json` in the work root is the conversion configuration: when it is missing the runtime writes the default content, when it exists it is used as is. The runtime loads it before writing ready; restart the runtime after changing it. If the file cannot be read or is not a JSON object, start-up fails and the file is not overwritten. The export watermark and source (the `export` section) depend on the edition; the runtime actually loads `.kit/convert-community.json` or `.kit/convert-commercial.json` in the work root, generated from `production.json` (do not edit it): OfficeSDK (Community) always stamps an `officesdk.com` brand watermark on the `.docx`, `.xlsx` and `.pptx` files it writes and sets the custom property `Source` = `officesdk.com` in `docProps/custom.xml`, ignoring `export.watermark` and `export.docProps` in `production.json`; OfficeSDK (Commercial) keeps the `export` section of `production.json`, adds no brand watermark, and adds `Source` = `officesdk.com` when none is configured (not when `export.docProps.enable` is `false`). A `.docx` written with the source does not keep its other custom properties.

## Package files

The files of the runtime package sit in one directory; the runtime finds them next to its own executable:

| File | Description |
| --- | --- |
| `offline-kit-runtime` | The runtime program (`.exe` on Windows) |
| `compose-worker` | Child process for merging sheet edits (`.exe` on Windows) |
| `mow_wasm.js`, `mow_wasm.d.ts`, `mow_wasm_bg.wasm` | WebAssembly files of the document model |
| `guide/` | Protocol notes shipped with the package; `guide/host-channel.json` defines every command's fields |
| `release.json` | Release information, see [Release information](#release-information) |
| `LICENSE.md` | License notice |
| `okfont/` | Commercial edition only: the fallback fonts for PDF export and their licenses, see [Export to PDF](#export-to-pdf) |

- Keep this layout when you ship it; do not rename or split the files. `serve` checks that `compose-worker` exists and fails to start without it. The three WebAssembly files ship in the package but `serve` does not read them. `okfont/` does not affect start-up, but keep it as shipped and do not change its files: when it is missing or incomplete, PDF export returns `pdf-font-missing`.
- The HarmonyOS package has different files; see [Embedded mode](#embedded-mode-harmonyos).

## Standard streams

Prepare four pipes when you spawn the process:

| Stream | Direction | Content |
| --- | --- | --- |
| stdin | host → runtime | Command frames |
| stdout | runtime → host | Response frames (the first one is ready) |
| stderr | runtime → host | Error text, for logs only |
| file descriptor 3 | both | Media and font bytes ([side-stream frames](#side-stream-frames)) |

- File descriptor 3 must be a pipe or a socket; otherwise the runtime has no byte channel and the media and font commands are unavailable. In Node.js: `stdio: ["pipe", "pipe", "pipe", "pipe"]`.
- **Windows**: the byte channel is split into two one-way pipes. Set `OFFLINE_KIT_STREAM_HANDLES=<runtime read end>,<runtime write end>` (decimal values of two inheritable handles); without it the runtime uses the inherited descriptors 3 (read) and 4 (write). In Node.js pass five `"pipe"`s; the host writes to index 3 and reads from index 4.

## Command frames

Each frame is a **4-byte big-endian length followed by a UTF-8 JSON object**. The length excludes the 4 bytes; the maximum is 67108864 bytes by default and can be negotiated (see "Frame limit" below).

```text
00 00 00 29   {"id":"1","op":"open","path":"book.xlsx"}
```

- A command object carries a top-level `op` and an `id` generated by the host. `id` is a non-negative integer or a non-empty string of 1 to 128 bytes; the string `"1"` and the number `1` are different ids. The response echoes the `id` unchanged, and the host pairs responses by it.
- A success response carries `"ok": true`; an explicit failure carries `"ok": false`, a stable `code` and an English `error`. Branch on `code`; the `error` sentence may be reworded and must not be compared.
- The runtime accepts up to 8 outstanding commands and runs them one at a time in the order accepted; the 9th stays in the pipe. The host may keep writing but must read stdout at the same time.
- Reusing an `id` whose earlier command has not been answered returns `duplicate-id`; the earlier command still completes.
- Frames without a valid `id`, frames that are not JSON and frames that are not objects get `id-required`, `request-not-json` and `request-not-object`; these three responses carry no `id`.
- There is no JSON-RPC envelope (no `jsonrpc`, `method` or `params`).
- Fields are strings unless stated otherwise; `unsaved`, `hasPassword`, `pending`, `diskChanged` and `overwrite` are booleans, and `length`, `offset` and `totalLength` are numbers. An empty required string counts as missing.
- A field the command does not list returns `unknown-field`; work-directory keys (`workdir`, `cachedir`, `revision` and the like) return `forbidden-field`. Send `overwrite` only when it is `true`.

### Frame limit

- When the host declares nothing, the frame limit is 67108864 bytes both ways; existing hosts are not affected.
- To open documents with larger content, the host declares the largest frame it reads (decimal bytes) when it starts the runtime: in process mode the environment variable `OFFLINE_KIT_MAX_FRAME_BYTES` (set it explicitly at spawn, do not rely on an inherited environment); in HarmonyOS embedded mode the 6th argument of `start`, `maxFrameBytes`.
- A value below 67108864 or not a number counts as 67108864; above 134217728 it counts as 134217728. For content up to 100MiB, declare 105906176.
- For now, do not declare more than 67108864: a document the runtime lets through may still fail in the page editor, and the document page currently cannot decode content above 64MiB (it shows an invalid snapshot error).
- `maxFrameBytes` in the ready frame is the limit in effect, used both ways from then on; a response that would exceed it becomes `response-too-large` (`detail.resource` is `frame`). A ready frame without `maxFrameBytes` (older versions) means 67108864.
- The frame limit only widens the transport. A document still has to pass the decode limits (100MiB input, 64MiB of text in total, and so on); past them the answer is also `response-too-large`, see [Error codes](./errors.md#frames-and-fields).

## ready frame

After its start-up checks, the runtime writes its first frame to stdout, without an `id`:

```json
{"ready":true,"protocolVersion":"5","kitVersion":"0.3.0"}
```

| Field | Description |
| --- | --- |
| `ready` | `true` |
| `protocolVersion` | Protocol version. The host only talks to a runtime with the same protocol version and stops sending otherwise |
| `kitVersion` | Optional: the runtime's release version, for logs and diagnostics only ("Kit" in the field name means the runtime) |
| `maxFrameBytes` | Optional: the command frame limit in effect both ways (see "Frame limit" above); 67108864 when absent |

The host must read `ready: true` before sending any command, and must not reject a ready frame that lacks `kitVersion` or carries extra fields.

## Commands

The fields below follow `guide/host-channel.json`. Every success response carries `ok`, and every failure response carries `ok`, `code` and `error`; the tables do not repeat them.

### Document sessions

| op | Required | Optional | Success response |
| --- | --- | --- | --- |
| `open` | `path` | `password` | `documentId`, `suite`, `content`, `unsaved`; may add `diskChanged`, `nextChangeSetRevision`, `warnings` |
| `new` | `suite` (`document`, `sheet`, `presentation`, `pdf`) | — | `documentId`, `suite`, `content`, `unsaved`; may add `nextChangeSetRevision` |
| `content` | `documentId` | — | As `open` (does not read the user file; no `diskChanged` or `warnings`) |
| `import` | `documentId` | `password`, `overwrite` | As `open`: replaces the current record with the file on disk |
| `change` | `documentId`, `body` | — | Nothing else |
| `save` | `documentId` | `target`, `overwrite` | Nothing else; `rebound: false` when a document, sheet or presentation is saved as `.pdf`, any document is saved as `.ofd`, or a PDF is saved as `.docx`, `.xlsx` or `.pptx` |
| `export` | `documentId`, `target` | `overwrite`, `sheetId` (`.csv` only, see [CSV and ODS](#csv-ods)) | Nothing else |
| `discard` | `documentId` | — | Nothing else |

- `documentId` comes from the runtime and is used by every later command; `suite` decides which editor the page creates; pass `content` to the page unchanged.
- `unsaved: true` means the work root holds unsaved changes from last time and `content` already includes them. `diskChanged` means the user file was changed on disk; send `import` only after the user confirms.
- `nextChangeSetRevision` appears for `document` and `presentation` only; pass it to the page in edit mode.
- `warnings` lists things to tell the user about a successful open (for example that the file's macros were removed); it is absent when there is nothing to say. See [OOXML templates and macro-enabled formats](#ooxml-variants). It is not an error; ignore the key, or a `code` in it, if your host does not know it.
- `change.body` is the `body` of the page's `change` event, unchanged, and must not carry `media`. The host submits one at a time in the order produced; before save, export, import or discard, wait until every submitted `change` has been answered.
- `save` without `target` writes back to the file that was opened; with `target` it saves as a new file and binds to it. `export` writes to `target` without changing the binding. The exception: saving a document, sheet or presentation as `.pdf` (see [Export to PDF](#export-to-pdf); Markdown too in OfficeSDK (Commercial), see [Markdown to PDF](#markdown-pdf)), any document as `.ofd` (see [OFD](#ofd)), or a PDF as `.docx`, `.xlsx` or `.pptx` (see [PDF to document, sheet and presentation](#pdf-to-office)), writes a copy and changes neither the binding nor the unsaved state; the success response carries `rebound: false`. Check `rebound` on every successful `save`: when it is `false` the view stays bound to the original file, so do not change its path, file name or title, and do not clear its unsaved mark. Other successful saves do not carry this field.
- `discard` drops the unsaved changes in the work root. Send it only when the user explicitly discards; closing a window does not.

### File passwords

| op | Required | Success response |
| --- | --- | --- |
| `has-password` | `documentId` | `hasPassword` |
| `session-password` | `documentId` | `password` (the session password of this process in plain text; keep it in the host) |
| `set-password` | `documentId`, `password` | Nothing else |
| `clear-password` | `documentId` | Nothing else |

When opening an encrypted file, send no `password` the first time; after `need-password` or `wrong-password`, the host collects the password and resends the same `open` (or `import`) with `password`. The page never sees file passwords.

### Media

| op | Required | Optional | Success response |
| --- | --- | --- | --- |
| `begin-media-write` | `documentId`, `extension` | `kind` | `stream` |
| `finish-media-write` | `documentId`, `stream` | — | `reference` |
| `open-media-read` | `documentId`, `reference`, `purpose` | `range` | `stream`, `contentType`, `length`; with `range` also `offset`, `totalLength` |

- Writing: `begin-media-write` returns a `stream` → write all bytes for that stream number on the side stream → `finish-media-write` returns a `reference`; pass it to the page unchanged. `extension` is up to 8 letters or digits without a dot; `kind` is `image` or `embedding` for document, `media` or `embeddings` for presentation, `embedding` for pdf, and absent for sheet; a mismatch returns `media-kind-rejected`.
- Reading: `purpose` is `display` or `download`; read exactly `length` bytes for `stream` from the side stream. EMF, WMF and TIFF images in sheets read with `display` come back as PNG previews (not in the Windows packages).
- Video and audio are read in parts: put the single range of an HTTP `Range` header (`bytes=a-b`, `bytes=a-`, `bytes=-n`) in `range`, and answer 206 from `offset` and `totalLength`; an unsatisfiable range returns `media-range-unsatisfiable` and the host answers 416. Do not forward multi-range requests; read the whole resource instead.
- Media commands must not carry `bytes` or `path`.

### Fonts

Call after ready, without `documentId`.

| op | Required | Success response |
| --- | --- | --- |
| `font-catalog` | — | `pending`, `schemaVersion`, `catalogVersion`, `fonts` |
| `font-read` | `resourceId` | `resourceId`, `stream`, `contentType`, `length` (bytes on the side stream) |
| `font-prioritize` | `family` | Nothing else |

While the font index is not ready, `font-catalog` returns an empty `fonts` with `pending: true`. Take `resourceId` from a catalog entry; responses never contain local paths.

### Edit restriction (document)

| op | Required | Optional | Success response |
| --- | --- | --- | --- |
| `restriction-update-rules` | `documentId`, `body` | — | Nothing else |
| `restriction-set-password` | `documentId`, `newPassword` | — | Nothing else |
| `restriction-change-password` | `documentId`, `currentPassword`, `newPassword` | — | Nothing else |
| `restriction-remove-password` | `documentId` | `currentPassword` | Nothing else |
| `restriction-verify-password` | `documentId`, `currentPassword` | — | `status` |

These back Writer's edit-restriction services (`createEditRestrictionServices` in the page package). Offline, only the "everyone" scope is supported; passwords are 6 to 15 visible ASCII characters. A write marks the record unsaved, and the restriction is written into the document on save.

### Subscription licenses

| op | Required | Optional | Success response |
| --- | --- | --- | --- |
| `set-license` | `license` (license text, one certificate per line) | `persist`, `append` | `license` (the status object; the license text is never echoed) |
| `clear-license` | — | `persist` | `license` |
| `license-status` | — | — | `license` |

By default `set-license` replaces the current license; with `persist: true` it is also written to the user configuration directory. To import a renewal, send `append: true`: the new certificates are added after the current ones (duplicates are dropped; the result must stay within 16 certificates and 1 MiB), so paid features keep working while the renewal is not yet valid. When the current license comes from the environment variable `OFFICESDK_LICENSE` or `OFFICESDK_LICENSE_FILE`, appending is refused with `license-append-env-source`. `purchaseUrl` and `accountUrl` in the status, and `purchaseUrl` in a license denial, are full `https://` addresses; show them as they are. License sources, the licensing rules and the status fields are described in `guide/07-license.md` in the package.

The license gate of OfficeSDK (Commercial) is on by default at every version, and release packages cannot turn it off with an environment variable; without a license that includes `commercial`, every paid capability listed below returns `license-required`. Prepare a license before upgrading and import it with `set-license` (in HarmonyOS embedded mode, on every start), or set the environment variable `OFFICESDK_LICENSE` or `OFFICESDK_LICENSE_FILE`. With the gate on, the version validity period is also checked: paid capabilities work for 12 months from the build date, then return `license-version-expired`. OfficeSDK (Community) had the gate off by default before 1.0.0 and on from 1.0.0 (release builds cannot turn it off); its only paid capability is writing `.pdf`.

The license has a single paid key, `commercial` (the commercial edition). A license that includes it allows every paid capability; without it every paid capability is refused (`feature` is `commercial`): opening `.doc`, `.xls`, `.ppt`, the templates `.dot`, `.xlt`, `.pot` and the WPS formats `.wps`, `.wpt`, `.et`, `.ett`, `.dps`, `.dpt`; reading and writing UOF (`.uot`, `.uos`, `.uop`), `.csv`, `.ods`, `.odt` and `.odp`; opening `.txt` and `.rtf`; writing any `.pdf` (Markdown to PDF included) and `.ofd`; converting PDF to `.docx`, `.xlsx` and `.pptx`. Watermarks have nothing to do with the license: the runtime adds no watermark of its own; in OfficeSDK (Community) the files it exports and saves always carry the officesdk.com brand watermark and source (written by the converters, no license removes them), and OfficeSDK (Commercial) adds no watermark by default and only writes the source. Opening, editing and saving `.docx`, `.xlsx` and `.pptx`, their template, macro-enabled and slide-show variants in OfficeSDK (Commercial) (`.dotx`, `.docm`, `.dotm`, `.xltx`, `.xlsm`, `.xltm`, `.potx`, `.potm`, `.pptm`, `.ppsx`, `.ppsm`; OfficeSDK (Community) does not open them), and opening PDF and OFD, are free and never read the license.

## File formats

| `suite` | Opens | Exports (targets of `save`, save-as and `export`) |
| --- | --- | --- |
| `document` | `.docx` (including password-protected files); OfficeSDK (Commercial) also opens `.dotx`, `.docm` and `.dotm` (open only, see [OOXML templates and macro-enabled formats](#ooxml-variants)), `.doc`, `.dot`, `.wps` and `.wpt` (open only, see [WPS formats](#wps)), `.txt` and `.rtf` (open only, see [TXT and RTF](#txt-rtf)), `.uot` and `.odt` | `.docx`; OfficeSDK (Commercial) also exports `.pdf`, `.ofd`, `.uot` and `.odt` |
| `sheet` | `.xlsx` (including password-protected files); OfficeSDK (Commercial) also opens `.xltx`, `.xlsm` and `.xltm` (open only), `.xls`, `.xlt`, `.et` and `.ett` (open only), `.uos`, `.csv` and `.ods` | `.xlsx`; OfficeSDK (Commercial) also exports `.pdf`, `.ofd` (as above), `.uos`, `.csv` and `.ods` |
| `presentation` | `.pptx` (including password-protected files); OfficeSDK (Commercial) also opens `.potx`, `.potm`, `.pptm`, `.ppsx` and `.ppsm` (open only), `.ppt`, `.pot`, `.dps` and `.dpt` (open only), `.uop` and `.odp` | `.pptx`; OfficeSDK (Commercial) also exports `.pdf`, `.ofd` (as above), `.uop` and `.odp` |
| `pdf` | `.pdf`; OfficeSDK (Commercial) also opens `.ofd` (converted to PDF) | `.pdf` (writing any `.pdf` needs a commercial edition license; as of 1.0.0 OfficeSDK (Community) returns `license-required` and writes nothing when there is no license); OfficeSDK (Commercial) also exports `.ofd`, and `.docx`, `.xlsx` and `.pptx` (converted; a copy only) |

The publicly released runtime is OfficeSDK (Community) (`--edition` prints `community`). It opens the `.docx`, `.xlsx`, `.pptx` and `.pdf` files above, including password-protected `.docx`, `.xlsx` and `.pptx` files (see [File passwords](#file-passwords)). It refuses `.doc`, `.xls` and `.ppt`, the binary templates `.dot`, `.xlt` and `.pot`, WPS formats (see [WPS formats](#wps)) and, as of this release, the OOXML template, macro-enabled and slide show formats (see [OOXML templates and macro-enabled formats](#ooxml-variants)) by file name: when the source of `open` or `import` has one of these extensions, it returns `legacy-format-unsupported` without reading the file (`open` creates no record, `import` leaves the existing record unchanged). A file under another extension whose content is a `.doc`, `.xls` or `.ppt` (an unencrypted OLE compound file, such as an `.xls` renamed to `.xlsx`) also returns this code on `open` and `import`. Ask the user to save the file as `.docx`, `.xlsx` or `.pptx` in Office or a similar application first. OfficeSDK (Commercial) (`--edition` prints `full`) also opens `.doc`, `.xls` and `.ppt`, and `.dot`, `.xlt` and `.pot`, as `document`, `sheet` and `presentation`; it still writes only the export formats above, so these files have to be saved as `.docx`, `.xlsx` or `.pptx`.

Save and export write the same kind of file as the original. Writing `.pdf` (including saving or exporting a PDF document as `.pdf`) needs a commercial edition license; as of 1.0.0 OfficeSDK (Community) returns `license-required` and writes nothing when there is no license. The only cross-format conversions are exporting PDF, reading and writing OFD, reading and writing UOF, reading and writing CSV and ODS sheets, reading and writing ODT and ODP documents and presentations, and converting PDF to documents, sheets and presentations, all provided by OfficeSDK (Commercial) only (see [Export to PDF](#export-to-pdf), [OFD](#ofd), [UOF](#uof), [CSV and ODS](#csv-ods), [ODT and ODP](#odt-odp) and [PDF to document, sheet and presentation](#pdf-to-office) below); in both editions `.docx`, `.xlsx` and `.pptx` cannot be written as `.doc`, `.xls`, `.ppt`, WPS formats, the template, macro-enabled and slide show formats (`.dot`, `.dotx`, `.dotm`, `.docm`, `.xlt`, `.xltx`, `.xltm`, `.xlsm`, `.pot`, `.potx`, `.potm`, `.pptm`, `.ppsx`, `.ppsm`), `.rtf`, `.txt` or images; only sheets in OfficeSDK (Commercial) can be written as `.csv` and `.ods`, and only its documents and presentations as `.odt` and `.odp`. A target outside the export column returns `unsupported-format` with a Chinese `hint` naming the formats each kind of document can write; the runtime answers before committing any merge or writing, so nothing is written and no edits are lost; they stay in the record. Up to 0.3.0-rc.18 a sheet saved as `.xls` returned success with `.xlsx` content; it now returns `unsupported-format` too. `new` can create `document`, `sheet`, `presentation` and `pdf` (one blank A4 page for PDF).

### OOXML templates and macro-enabled formats {#ooxml-variants}

OfficeSDK (Commercial) opens Office templates, macro-enabled files and slide shows (OfficeSDK (Community) no longer does as of this release, see the last item of this section): `.dotx`, `.docm` and `.dotm` open as `document`, `.xltx`, `.xlsm` and `.xltm` as `sheet`, and `.potx`, `.potm`, `.pptm`, `.ppsx` and `.ppsm` as `presentation` (extensions are case-insensitive; `.xltm`, `.potm`, `.pptm`, `.ppsx` and `.ppsm` need `"ooxmlVariants2"` in ready `capabilities`). OfficeSDK (Commercial) also opens the older binary templates `.dot`, `.xlt` and `.pot` (as `document`, `sheet` and `presentation`), under the same rules as `.doc`, `.xls` and `.ppt`. When ready `capabilities` contains `"ooxmlVariants"`, the runtime opens these formats and may add `warnings` to successful `open` and `import` responses (see below). Whether `.dot`, `.xlt` and `.pot` open follows `formats.legacyOffice` from `license-status`, just like `.doc`, `.xls` and `.ppt`.

- Open: opening a template edits that template file itself. Password-protected `.dotx`, `.docm` and the like go through [File passwords](#file-passwords) just like `.docx`.
- No write-back: the runtime cannot write any of these nine formats. When a document bound to one of them has edits, `save` back to the original file returns `unsupported-format`; saving as or exporting to these extensions returns `unsupported-format` too, and the `hint` says to save such files as `.docx`, `.xlsx` or `.pptx` after opening them. The runtime answers before committing any merge or writing, so the edits stay in the record. A `save` of a document with no edits writes nothing and succeeds (as with `.doc`).
- Save as a standard format: saving as `.docx`, `.xlsx` or `.pptx` succeeds and rebinds to the new file; later saves work as usual. Other exports (such as `.pdf` in OfficeSDK (Commercial)) work as for a document opened from `.docx`, `.xlsx` or `.pptx`.
- Macros: `.docm`, `.dotm`, `.xlsm`, `.xltm`, `.pptm`, `.potm` and `.ppsm` open without their macros (VBA); the edited and saved files no longer contain macros. When the file contains macros, or is password-protected so the runtime cannot look inside before opening it, the successful `open` and `import` responses also carry `warnings`:

  ```json
  {"ok":true,"documentId":"…","suite":"document","content":"…","unsaved":false,
   "warnings":[{"code":"macros-removed","hint":"此文件包含宏（VBA），OfficeSDK 打开时已移除宏，编辑、保存后的文件都不再含宏；请另存为 .docx"}]}
  ```

  For a sheet the `hint` ends in `.xlsx`, for a presentation in `.pptx`. The warning comes with every open as long as the document is still bound to the macro-enabled file; once it has been saved as `.docx`, `.xlsx` or `.pptx` (and rebound), it no longer appears. Files without macros get no warning.
- Using `warnings`: an optional key, absent when there is nothing to say, and not one of the fields every success response has. Each entry has a `code` (a fixed English code to branch on) and a `hint` (Chinese text you can show as is). The open has succeeded, so this is not an error: show the `hint` to the user (for example in a banner). Ignore a `code` you do not know, or the whole key if your host does not know it. `macros-removed` is the only code so far.
- Limits: macros in `.dot` and `.xlt` (and in `.doc` and `.xls`) are not kept either, but they get no `warnings`. A password-protected macro-enabled file cannot be inspected before opening, so it always gets `macros-removed`, even if it has no macros. For WPS formats, `.odt`, `.odp`, `.txt` and `.rtf` see [WPS formats](#wps), [ODT and ODP](#odt-odp) and [TXT and RTF](#txt-rtf).
- Editions and licenses: `.dotx`, `.docm`, `.dotm`, `.xltx`, `.xlsm`, `.xltm`, `.potx`, `.potm`, `.pptm`, `.ppsx` and `.ppsm` open in OfficeSDK (Commercial) under the free feature `ooxml_edit`, without reading the license. As of this release OfficeSDK (Community) opens only `.docx`, `.xlsx` and `.pptx`: it refuses these eleven by file name with `legacy-format-unsupported` (`reason: "edition"`, `hint` 「当前版本只支持 .docx/.xlsx/.pptx，不支持 Office 模板、启用宏与放映格式（.dotx/.docm/.dotm/.xltx/.xlsm/.xltm/.potx/.potm/.pptm/.ppsx/.ppsm），请先另存为 .docx/.xlsx/.pptx；这些格式仅商业版提供」) without reading the file or the license, and ready `capabilities` has no `"ooxmlVariants"` or `"ooxmlVariants2"`; a file named `.docx`, `.xlsx` or `.pptx` whose content is one of these formats goes to the converter and returns `convert-failed`. `.dot`, `.xlt` and `.pot` open in OfficeSDK (Commercial) only and, with license checks on, need a commercial edition license (license key `commercial`), as `.doc`, `.xls` and `.ppt` do. OfficeSDK (Community) refuses them by file name with `legacy-format-unsupported` and the `hint` 「当前版本不支持 .doc/.xls/.ppt（含模板 .dot/.xlt/.pot）与 WPS（.wps/.wpt/.et/.ett/.dps/.dpt）格式，请改用 .docx/.xlsx/.pptx」; a `.doc` file renamed to `.dotx`, `.docm` and the like is refused by its content too.

### Export to PDF

The macOS, Windows, Linux and HarmonyOS packages of OfficeSDK (Commercial) export documents, sheets and presentations as PDF: send `export` with a `target` ending in `.pdf` (any case), or `save` with such a `target`. The renderer only uses fonts in `<work root>/user-fonts` (placed by the host before the runtime starts), the fallback fonts in `okfont/` in the runtime package, and the system font directories, and looks them up by the names the document uses (such as DengXian, SimSun, Microsoft YaHei, Calibri). Windows ships these fonts; macOS, Linux and HarmonyOS usually do not. When a font a document asks for is not installed, the converter falls back within the font directories, and text it cannot place uses the fallback fonts in `okfont/`: the export succeeds, but glyphs and page breaks differ from the original (see Font fallback below). When `okfont/` in the package is missing or incomplete (deleted or modified), the runtime returns `pdf-font-missing` with a `hint` that says what to do, and writes nothing; when the font directories hold no font file at all, documents, sheets and presentations also return `pdf-font-missing`. To keep the layout as in the original, the host still provides the fonts documents use; the host is responsible for the licenses of the fonts it provides. The publicly released OfficeSDK (Community) does not support it (its packages do not carry `okfont/` either). Where it is not supported, the runtime returns `unsupported-format` with a `hint` that says why, and writes nothing. `formats.officeToPdf` in the `license-status` response tells whether this runtime can export PDF; when it is `false`, do not offer the option.

- Saving as `.pdf` writes a copy: the record stays bound to the original file, the unsaved state does not change, and the success response carries `rebound: false` (see [Document sessions](#document-sessions)). A PDF document (`pdf` suite) saved as `.pdf` still binds to the new file when the license allows it; as of 1.0.0 OfficeSDK (Community) returns `license-required` for that save or export when there is no license, writes nothing and does not rebind.
- Font directories: in order, `<work root>/fonts-ttf` (the cache of converted CFF fonts, see below), `<work root>/user-fonts`, `okfont/` in the package, and the system font directories; for fonts with the same name the earlier directory wins. They are fixed the first time the runtime needs them; fonts added later are used after the runtime restarts.
- Fallback fonts `okfont/`: the Commercial package ships okfont-basic: `required/` holds Carlito, Noto Sans SC and Noto Sans Symbols 2, `serif/` holds Caladea and Noto Serif SC, and `LICENSES/` holds their licenses (SIL OFL 1.1; Apache-2.0 for Caladea). Fonts are recognized by family name: a document that names Carlito, Caladea, Noto Sans SC and the like gets them directly, and other text falls back to them only when its font is not found by name. Their names differ from the Office fonts, so they never shadow installed Office fonts. The desktop runtime looks for the folder next to its executable; on HarmonyOS it looks in `resourceDir` (see [Embedded mode](#embedded-mode-harmonyos)). Noto Sans SC is a variable font: text drawn with it may be embedded in the PDF as Type 3 glyphs, so copying or searching that text may work poorly. When `okfont/` is missing, the runtime's stderr log keeps the converter's text `fallback fonts missing, deploy okfont-basic into the font dirs`.
- Font fallback: for documents, sheets and presentations alike, missing fonts are resolved by the converter within the font directories; the runtime does not change the font names in a document, and never copies or changes a font file. The converter does not guarantee a similar local font, and text is laid out with the fonts actually used, so page breaks may differ from Word on Windows. Known behavior on macOS with only the system fonts and `okfont/`: Chinese text uses Noto Sans SC from `okfont/` (Type 3 glyphs in the PDF), and serif fonts such as SimSun, FangSong, KaiTi and STZhongsong are drawn sans-serif; Korean text may be drawn as boxes; a character only a Windows symbol font has (for example U+1D11E 𝄞) that no font can draw makes the whole export return `pdf-font-missing`. To keep the layout as in the original, put the fonts a document uses in `<work root>/user-fonts`.
- CFF fonts: fonts in `<work root>/user-fonts` that only have CFF outlines (such as the official Noto Sans CJK and Source Han Sans OTF/OTC releases) are converted to TrueType on the local machine and then used. The result is cached in `<work root>/fonts-ttf/` and each source file is converted once (Noto Sans CJK SC Regular takes about 0.85 s the first time and 18.6 MB on disk); later starts reuse it. A font that cannot be converted counts as missing. Only `user-fonts` is converted, never the system fonts, and the result stays on the local machine; check that a commercial font's license allows format conversion. Sheet export to PDF does not use fonts from `user-fonts` yet (an upstream limitation, unrelated to CFF).
- The PDF is never encrypted: a document with a file password exports a PDF without a password; the original file and its password do not change.
- One runtime converts one file at a time: while a large document is exported as PDF, opening, saving and exporting other documents wait for it.
- Some content makes the whole PDF fail to render: a character in a document or sheet that no font in the font directories can draw (for example a supplementary-plane character such as U+1D11E) returns `pdf-font-missing`, other render failures return `convert-failed`; either way nothing is written and the edits stay in the record. A `convert-failed` caused by a converter error may carry `detail`, the converter's error chain for developers: log it, do not parse it or show it to end users.

### OFD

On the platforms that export PDF (macOS, Windows, Linux x64/arm64, HarmonyOS arm64), OfficeSDK (Commercial) also reads and writes OFD; OfficeSDK (Community) does not. When `capabilities` in `ready` contains `"ofd"` and `formats.ofd` in the `license-status` response is `true`, this runtime supports it; when it is `false`, do not offer OFD.

- Export or save as `.ofd` (any case): documents, sheets and presentations go through PDF first, a PDF is converted directly. Only a copy is written, the success response carries `rebound: false`, and an `.ofd` never becomes the bound file. Fonts and watermarks follow the PDF export rules: missing fonts are resolved by the converter within the font directories, with `okfont/` in the package as the last resort, and `pdf-font-missing` is returned when `okfont/` is missing or incomplete or the font directories hold no font file at all; a failed conversion returns `convert-failed`, possibly with `detail`.
- Open `.ofd`: the runtime converts it to PDF and opens it as a PDF (`suite` is `pdf`); the record stays bound to the `.ofd`, and disk changes are detected on the OFD file. Only the first document in the OFD is converted. Fonts not embedded in the OFD are looked up only in the PDF font directories (`<work root>/user-fonts`, `okfont/` in the package, then the system font directories); missing faces fall back to substitutes, and when the font directories hold no font file at all `open` returns `pdf-font-missing`. A file that is not a valid OFD fails to open like a damaged PDF (`convert-failed`).
- A document opened from `.ofd` cannot be saved back to that `.ofd`, nor saved as or exported to the same `.ofd` path: the runtime returns `unsupported-format`, because OFD → PDF → OFD would drop the e-seals and some layout. Save as `.pdf` instead (which binds to the new PDF like any PDF save-as), or export or save as a new `.ofd`.
- A runtime without OFD returns `unsupported-format` for an `.ofd` target and `suite-missing` for opening an `.ofd`.
- With the license gate on, writing `.ofd` needs a commercial edition license (license key `commercial`); opening `.ofd` is free.

### UOF {#uof}

OfficeSDK (Commercial), on every platform, also opens, saves and exports UOF (the Chinese office document format of GB/T 20916); OfficeSDK (Community) does not. When ready `capabilities` contains `"uof"` and `formats.uof` from `license-status` (the same as `formats.otherFormats`) is `true`, the runtime supports it; when it is `false`, do not offer UOF.

- Open: `.uot` (text) opens as `document`, `.uos` (spreadsheet) as `sheet`, `.uop` (presentation) as `presentation` (extensions are case-insensitive). The runtime converts it to `.docx`, `.xlsx` or `.pptx` first and imports that.
- Save: `save` on a document opened from UOF writes back to the original UOF file; it can also be saved as `.docx`, `.xlsx` or `.pptx` (rebinds to the new file), or exported or saved as `.pdf` or `.ofd` (a copy only, as in [Export to PDF](#export-to-pdf) and [OFD](#ofd)).
- Write UOF: documents, sheets and presentations can be exported or saved as the UOF format of their own kind (document `.uot`, sheet `.uos`, presentation `.uop`); saving as UOF rebinds to the UOF file. A UOF target of another kind (for example a document written as `.uos`) returns `unsupported-format`.
- No passwords: `password` is ignored when opening UOF; UOF is written unencrypted, so a document with an open password saved as UOF no longer carries it; `set-password` on a document bound to a UOF file returns `protection-unsupported`.
- With license checks on, opening, importing and writing UOF need a commercial edition license (license key `commercial`). The extension `.uof` remains unsupported: opening returns `suite-missing`, writing returns `unsupported-format` (for `.ods` see [CSV and ODS](#csv-ods) below, for `.odt` and `.odp` [ODT and ODP](#odt-odp), for `.rtf` [TXT and RTF](#txt-rtf)).
- OfficeSDK (Community) returns `legacy-format-unsupported` (`reason: "edition"`, with a `hint` saying UOF is Commercial only) for opening or importing UOF, and `unsupported-format` for writing it.

### CSV and ODS {#csv-ods}

In OfficeSDK (Commercial), on every platform, sheets also open, save and export `.csv` and the ODF spreadsheet format `.ods`; OfficeSDK (Community) does not. When ready `capabilities` contains `"csv"` and `"ods"` and `formats.csv` and `formats.ods` from `license-status` are `true`, the runtime supports them; when they are `false`, do not offer these formats.

- Open: `.csv` and `.ods` open as `sheet` (extensions are case-insensitive); `save` writes back to the original file; they can also be saved as `.xlsx` or `.uos` (rebinds), or exported or saved as `.pdf` or `.ofd` (a copy only). Sheets (including ones opened from `.xlsx`) can be exported or saved as `.csv` and `.ods` (saving rebinds); documents, presentations and PDFs written as these formats return `unsupported-format`.
- Reading CSV: the encoding is detected (UTF-8 with or without BOM, GBK, BIG5, Shift_JIS; UTF-8 when it cannot tell; UTF-16 is not supported); only the comma separates fields (a semicolon- or tab-separated file lands in the first column), with double-quoted fields, `""` escapes and line breaks inside fields. The result is one sheet named after the file; cells hold text only, without formulas or formatting.
- Writing CSV: UTF-8 with BOM, comma-separated, formulas written as their results; only one sheet is written (by default the first visible sheet), and other sheets, formatting and formulas are not. The runtime record keeps the whole workbook: reopening the file with the same work root shows the full content, while another work root or another application sees the CSV itself.
- Choosing the sheet: when ready `capabilities` contains `"csvSheet"`, `export` can carry `sheetId` (the `id` of a sheet in the page) to write that sheet only; it is matched exactly against the id, not the sheet name, and hidden sheets can be chosen. When no sheet has that id, or `sheetId` is an empty string, it returns `sheet-not-found`: nothing is written, the record is unchanged, and the runtime never falls back to another sheet; `null` means not sent. Exporting with `sheetId` onto the `.csv` this document is bound to (which is a save) returns `unsupported-format`. `sheetId` only applies to `.csv` targets; other targets ignore it. A runtime without `csvSheet` returns `unknown-field` for `sheetId`, so check the capability before sending it.
- ODS: reading converts it to `.xlsx` first and imports that; writing writes `.xlsx` and converts it to ODS, keeping every sheet. The package needs `styles.xml` and `meta.xml` (ODS files from common applications have them); encrypted ODS is not supported and returns `convert-failed`. For `.odt` and `.odp` see [ODT and ODP](#odt-odp) below.
- No passwords: `password` is ignored when opening; `.csv` and `.ods` are written unencrypted, so a sheet with an open password saved as them no longer carries it; `set-password` on a document bound to them returns `protection-unsupported`.
- With license checks on, opening, importing and writing `.csv` and `.ods` need a commercial edition license (license key `commercial`), the same as UOF.
- OfficeSDK (Community) returns `legacy-format-unsupported` (`reason: "edition"`, with a `hint` saying CSV or ODS is Commercial only) for opening or importing them, and `unsupported-format` for writing them.

### ODT and ODP {#odt-odp}

In OfficeSDK (Commercial), on every platform, documents and presentations also open, save and export the ODF text `.odt` and the ODF presentation `.odp` (the same switch as `.ods`); OfficeSDK (Community) does not. They are available when ready `capabilities` contains `"odf"` and `formats.odf` from `license-status` is `true`.

- Open: `.odt` opens as `document` and `.odp` as `presentation` (converted through `.docx` and `.pptx`); `save` writes back to the original file, and save-as `.docx` or `.pptx` rebinds. Documents and presentations opened from `.docx` and `.pptx` can also be exported or saved as `.odt` and `.odp`; sheets and PDFs writing these formats get `unsupported-format`.
- Layout and master fidelity is lower than with `.docx` and `.pptx`. No passwords: `password` is ignored when opening and the files are written unencrypted.
- With license checks on they need a commercial edition license (license key `commercial`). OfficeSDK (Community) returns `legacy-format-unsupported` for opening or importing them (the `hint` says ODF is Commercial only) and `unsupported-format` for writing them.

### TXT and RTF {#txt-rtf}

OfficeSDK (Commercial), on every platform, opens plain text `.txt` and RTF `.rtf` read-only; OfficeSDK (Community) does not. They are available when ready `capabilities` contains `"txt"` and `"rtf"` and `formats.txt` and `formats.rtf` from `license-status` are `true`.

- Both open as `document` and are open only: once edited, `save` back, save-as or export to `.txt` or `.rtf` return `unsupported-format`; save as `.docx` (rebinds) to keep the changes.
- Plain text detects its encoding (UTF-8 with or without BOM, GBK, BIG5, Shift_JIS, UTF-16 LE/BE) and is laid out as an A4 document, one paragraph per line. No passwords.
- Content that does not match the extension (for example a binary file renamed to `.txt`) returns `convert-failed` and creates no record.
- With license checks on they need a commercial edition license (license key `commercial`). OfficeSDK (Community) returns `legacy-format-unsupported` for opening or importing them (the `hint` says plain text and RTF are Commercial only).

### Markdown to PDF {#markdown-pdf}

Both editions open and save the `markdown` suite (`.md`, `.markdown`). OfficeSDK (Commercial) can also export or save Markdown as `.pdf` (available when ready `capabilities` contains `"markdownPdf"` and `formats.markdownPdf` from `license-status` is `true`): headings, lists, tables and code blocks are kept, local images are embedded and remote images keep only their alt text. Save-as `.pdf` writes a copy and keeps the binding (`rebound: false`); license checks, fonts and error codes are the same as for exporting documents to PDF (see [Export to PDF](#export-to-pdf)). OfficeSDK (Community) returns `unsupported-format` for `.pdf`. Markdown to `.ofd` or images is not supported yet.

### WPS formats {#wps}

OfficeSDK (Commercial) opens WPS formats read-only: `.wps` and `.wpt` as `document`, `.et` and `.ett` as `sheet`, `.dps` and `.dpt` as `presentation`. They are available when ready `capabilities` contains `"wps"`, under the same rules as `.doc`, `.xls` and `.ppt`:

- WPS formats cannot be written back; save the edits as `.docx`, `.xlsx` or `.pptx` (saving back, saving as or exporting to a WPS extension returns `unsupported-format`).
- Files protected with standard Office encryption go through [File passwords](#file-passwords) as usual; WPS private encryption is not supported and opening returns `convert-failed`. WPS-only extensions in the file are not guaranteed to be kept.
- With license checks on they need a commercial edition license (license key `commercial`). OfficeSDK (Community) refuses them by file name with `legacy-format-unsupported`.

### PDF to document, sheet and presentation {#pdf-to-office}

On the platforms that export PDF (macOS, Windows, Linux x64/arm64, HarmonyOS arm64), OfficeSDK (Commercial) also converts PDF to documents, sheets and presentations; OfficeSDK (Community) does not. When `capabilities` in `ready` contains `"pdfToOffice"` and `formats.pdfToOffice` in the `license-status` response is `true`, this runtime supports it; when it is `false`, do not offer the option.

- Usage: `export`, or `save` with a `target` (save-as), on a `pdf` document, with a target ending in `.docx`, `.xlsx` or `.pptx` (any case). The runtime converts the current PDF content (including unsaved changes) and writes it to the target; a document opened from `.ofd` works the same way. Other extensions (such as `.doc` or `.txt`) still return `unsupported-format`.
- Only a copy is written: the binding and the unsaved state do not change, and the save-as success response carries `rebound: false` (as when a document, sheet or presentation is saved as `.pdf`). To edit the converted file, `open` it; it opens as `document`, `sheet` or `presentation`. When another open document holds the target, the export rule applies: without `overwrite: true` the runtime returns `target-in-use`.
- With the license gate on, export and save-as both need a commercial edition license (license key `commercial`). Without a license the runtime returns `license-required`; when the license does not include `commercial` it returns `feature-not-licensed`. Either way `feature` is `commercial` and nothing is written. Opening PDF stays free, and documents, sheets and presentations saved as their own `.docx`, `.xlsx` and `.pptx` are not affected.
- Watermark: the runtime adds no watermark; files converted from PDF carry neither the brand watermark nor the source.
- Fonts: for `.xlsx` and `.pptx`, text in a PDF without a text layer is recognized from glyph shapes using the PDF font directories (`<work root>/user-fonts`, `okfont/` in the package and the system font directories); `.docx` does not use `user-fonts` and only takes the system fonts as reference. Without any fonts the conversion still runs; it never returns `pdf-font-missing` for that reason.
- As with PDF export, one runtime converts one file at a time, and other commands wait until the conversion finishes. Converting to `.xlsx` or `.pptx` makes the converter read the font directories on every conversion to recognize glyphs (even when the PDF has a text layer), so it is slower and uses more memory than `.docx`. Measured on an Apple silicon Mac with the system fonts: a 1-page contract sample took under 0.5 seconds to `.docx`, and 2- to 3-page table and slide samples took about 3 to 6 seconds to `.xlsx` or `.pptx`, with peak runtime memory about 0.6 to 0.7 GB higher than for `.docx`; actual times vary with the machine, the number of fonts and the PDF content. Treat it as a long operation: show progress, and do not expect other commands to the same runtime to answer right away.
- Where it is not supported, the runtime returns `unsupported-format` with a Chinese `hint` that says why: the Community edition (or, in other builds, the runtime on this platform) cannot convert PDF to documents, sheets and presentations, so a PDF can only be saved or exported as `.pdf`. Nothing is written; do not suggest a purchase. That text is the existing product hint for this missing conversion; saving a PDF itself is a license check, and OfficeSDK (Community) without a license returns `license-required`, not this code.
- When the content of a particular PDF cannot be converted to slides (only `.pptx` targets do this today), the runtime returns `unsupported-format` with a Chinese `hint` saying that this PDF has content that cannot be converted to slides (`.pptx`) and suggesting `.docx` or `.xlsx` instead, or keeping the `.pdf`, plus a `detail` (the converter's diagnostic text: log it, do not parse it or show it to users). This depends on the file's content: another target or another file may succeed, so do not record "this format is unsupported" by the error code. Font failures return `pdf-font-missing`; other conversion failures return `convert-failed`, possibly with `detail`. In every case nothing is written to the target and the PDF's edits stay in the record.

## Error codes

A failure response carries a `code`, and the host branches on it. [Error codes](./errors.md) lists every code by situation: when it occurs, the next step, and [result unknown](./errors.md#result-unknown) when no response arrives.

## Side-stream frames

Media and font bytes never go into the command JSON; they travel on file descriptor 3 (two one-way pipes on Windows). Each chunk is a 16-byte header plus the body:

| Offset | Length | Meaning |
| --- | --- | --- |
| 0 | 8 | Stream number, big-endian unsigned 64-bit |
| 8 | 8 | Body length, big-endian unsigned 64-bit |
| 16 | body length | File bytes |

- The body is at most 1073741824 bytes (1 GiB); above that, the side stream fails. Read large video and audio in parts with `range`.
- `stream` in a command response is the stream number as a decimal string. Bytes may arrive before the matching JSON response; buffer them by stream number and hand them to the page once the response gives `stream` and `length`.

## Embedded mode (HarmonyOS)

HarmonyOS apps cannot run executables, so the runtime runs inside the app process as the N-API module `liboffline_kit.so`. Command frames, side-stream frames, commands and error codes are the same as above. Package files: `liboffline_kit.so` (goes into `libs/arm64-v8a/` of the HAP module), the ArkTS type declarations `index.d.ts`, the three WebAssembly files, `guide/`, `release.json` and `LICENSE.md`, plus `okfont/` in the Commercial edition; there is no `offline-kit-runtime` and no `compose-worker`.

The host prepares a directory in the app sandbox and passes it to `start` as `resourceDir`; the Community edition has nothing to put there. With the Commercial edition, put the whole `okfont/` folder in rawfile and copy it as is to `resourceDir/okfont/` before start-up: file names contain brackets (such as `NotoSansSC[wght].ttf`); do not rename, leave out or change any file, or PDF export returns `pdf-font-missing`.

```ts
import kit from 'liboffline_kit.so';

const handle = kit.start(resourceDir, workDir, onFrame, onSide, onExit);
handle.send(frameBytes);      // the JSON bytes of one command frame, without the length prefix
kit.version();                // the same line as offline-kit-runtime --version
kit.edition();                // the same as offline-kit-runtime --edition: community or full
```

| Member | Description |
| --- | --- |
| `start(resourceDir, workDir, onFrame, onSide, onExit, maxFrameBytes?)` | Starts the runtime and returns a handle at once. `resourceDir` is the sandbox directory for resources (`okfont/` in the Commercial edition), `workDir` matches `serve --work`; `onFrame` receives response frames without the length prefix (the first is ready), `onSide` receives raw side-stream bytes, and `onExit` is called when it stops (`null` after a normal close, error text on failure); the optional `maxFrameBytes` declares the largest frame the host reads, 67108864 when omitted (see "Frame limit") |
| `handle.send(frame)` | Writes one command frame (no length prefix); more than the frame limit in effect (67108864 bytes by default) throws at once, an explicit failure |
| `handle.sideWrite(bytes)` | Writes side-stream bytes (inserting media) |
| `handle.close()` | Like closing stdin: stops after the accepted commands are done |
| `version()` | One line of version information, as `--version` |
| `releaseInfo()` | Release information as JSON text, as `--version --json` |
| `edition()` | The build edition, `community` or `full`, as `--edition` |

- One app process can run only one runtime at a time; a second `start` ends with an error through `onExit`. After `close()`, `start` again with the same `workDir`; starting with a different `workDir` in the same process fails (the conversion configuration is loaded once per process), so restart the app to switch work roots.
- Keep the handle returned by `start`; if it is garbage-collected, that equals `close()`.
- `production.json` is loaded once per process; restart the app after changing it. The runtime passes the configuration path to its internal converter through the process environment variable `CONFIG_PATH`; other code in the app must not read or write that variable.
- During each conversion the runtime temporarily changes the process environment variable `TMPDIR` and restores it afterwards. In embedded mode that is the app's own process: app code must not rely on `TMPDIR` while the runtime is working.
- There is no stderr; start-up errors come back through `onExit`.

## Release information

### release.json

The runtime package and the page package carry the same release information: `release.json` at the root of the runtime package (also the output of `--version --json`) and `dist/release.json` in the page package (read it in the page with `getReleaseInfo()`).

| Field | Description |
| --- | --- |
| `format` | File format version, currently `1` |
| `version` | Release version `X.Y.Z` or `X.Y.Z-rc.N` |
| `channel` | `stable`, `rc` or `dev` |
| `compat.protocolVersion` | Command-frame protocol version, equal to `protocolVersion` in the ready frame |
| `compat.indexVersion` | Work-root index version |
| `compat.readsIndexVersions` | Older index versions it can still open |
| `compat.catalogFormat` | Format version of the editor resource catalog `catalog.json` |
| `compat.downgradeFloor` | The oldest runtime version that can still open a work root written by this version |
| `editors.<name>.version` | Versions of the bundled Writer, Slide, Sheet and PDF editors (keys `writer`, `presentation`, `sheet`, `pdf`) |
| `page.package`, `page.version` | Name and version of the page package |

### kit-manifest.json

Every GitHub Release includes `kit-manifest.json` for hosts that download the runtime and the editor resources at run time ("kit" in the file and field names means the runtime package).

| Field | Description |
| --- | --- |
| `v` | Manifest format version, currently `1` |
| `officeKit` | `version`, `protocol`, `indexVersion`, `readsIndexVersions`, `downgradeFloor` |
| `sources` | Download sources of the runtime packages (the `v<version>/` directory of the GitHub Release) |
| `kit.<platform key>` | One entry per platform: `status`, `file`, `size`, `sha256`, `integrity`, the entry point `binary` (executable) or `module` (`liboffline_kit.so` on HarmonyOS), and digests of every file in the package, `files` |
| `editor` | The page package: `file`, `size`, `sha256`, `integrity`, resource root `root`, npm source `npm` and `sources`, resource digests `files`, and `bundle` when the package carries the single-file page bundle |

`sha256` and `integrity` use SRI notation (`sha256-<base64>`, `sha512-<base64>`).

| Platform key | target | Entry point |
| --- | --- | --- |
| `darwin-arm64` | `aarch64-apple-darwin` | `binary`: `offline-kit-runtime` |
| `darwin-x64` | `x86_64-apple-darwin` | `binary`: `offline-kit-runtime` |
| `linux-arm64` | `aarch64-unknown-linux-gnu` | `binary`: `offline-kit-runtime` |
| `linux-x64` | `x86_64-unknown-linux-gnu` | `binary`: `offline-kit-runtime` |
| `win32-arm64` | `aarch64-pc-windows-msvc` | `binary`: `offline-kit-runtime.exe` |
| `win32-x64` | `x86_64-pc-windows-msvc` | `binary`: `offline-kit-runtime.exe` |
| `openharmony-arm64` | `aarch64-unknown-linux-ohos` | `module`: `liboffline_kit.so` |

`status: stable` means the platform has passed run-time acceptance; `test` means it ships with the release and is still being verified. The platforms of each version are those in its Release.

## Compatibility

- A change of the **protocol version** (`protocolVersion` in the ready frame) or of the work-root index version is a MAJOR release; a host and a runtime with different protocol versions cannot be used together.
- Adding optional fields or error codes within a protocol version is a MINOR release. The host should ignore response fields it does not know and treat unknown `code`s as ordinary failures.
- During `0.x`, an incompatible change may be released as MINOR only (for example a change in a suite's content format or in a required field); the Release notes then describe what to do when upgrading. Check the Release notes before upgrading, and treat `guide/` and `guide/host-channel.json` in the new runtime package as authoritative.
- A newer runtime opens work roots of the index versions listed in `readsIndexVersions`; when going back to an older runtime, its version must not be below `downgradeFloor`.
- The editor and the runtime always use the same version; see [Versioning and compatibility](./versioning.md).

## Outside these commitments

The following may change in any version; do not rely on them:

- Files and folders inside the work root (open records, the index, temporary conversion folders). The host only hands the work root to the runtime and does not read or write its contents.
- The meaning of the fields in `production.json`. They are interpreted by the bundled converter; the runtime only checks that the file is a JSON object.
- How the helper files in the runtime package (`compose-worker`, `mow_wasm*`) are invoked and how they talk to each other. Ship them in the [package layout](#package-files) (on HarmonyOS, also copy `okfont/` as required for `resourceDir`).
- How the runtime uses process environment variables (`CONFIG_PATH`, `TMPDIR`).
- Text on stderr and the wording of the English `error` in failure responses.
- Method names, page bridges and resource addresses of a host in reference integrations. The runtime only understands the command frames above and runs no HTTP service; the addresses the page uses to load resources and read media (a custom protocol or local HTTP) are the host's own.
