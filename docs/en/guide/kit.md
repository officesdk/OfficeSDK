# kit document engine

The kit is the document engine of OfficeSDK. It reads and writes Word, Excel, PowerPoint and PDF files with no Office installation, no UI and no network. Its capabilities fall into four groups:

| Capability | Description |
| --- | --- |
| Conversion | Converts between Office files (`.docx`, `.xlsx`, `.pptx`, including password-protected files) and editor content in both directions |
| In-place Office.js editing | Changes the original file with standard Office.js code (`PowerPoint.run`, `Word.run`, `Excel.run`); untouched parts stay as they were |
| Rendering | Renders pages or slides to preview images |
| Layout checks | Finds problems such as overflowing text, shapes off the page, overlaps and missing fonts, with their locations, so AI can fix them itself |

The kit can run as a command-line tool or as an MCP server for AI clients.

## How to use it today

**For now the kit ships inside the runtime package: you do not install it or call it separately.** The runtime uses it for conversion whenever it opens, saves or exports a file.

| Capability | Today (through the runtime) | Later |
| --- | --- | --- |
| Open `.docx`, `.xlsx`, `.pptx` (including password-protected files), `.pdf` | Available: the runtime's `open` | — |
| Open template, macro-enabled and slide show formats (`.dotx`, `.docm`, `.dotm`, `.xltx`, `.xlsm`, `.xltm`, `.potx`, `.potm`, `.pptm`, `.ppsx`, `.ppsm`) | Available in OfficeSDK (Commercial): they open as documents, sheets and presentations but cannot be written back: to keep edits, save them as `.docx`, `.xlsx` or `.pptx`; macros (VBA) in macro-enabled files (`.docm`, `.dotm`, `.xlsm`, `.xltm`, `.pptm`, `.potm`, `.ppsm`) are removed on open, and the `open` response carries `warnings` to tell the user (see the [runtime reference](../reference/runtime.md#ooxml-variants)). As of this release the publicly released runtime, OfficeSDK (Community), opens only `.docx`, `.xlsx` and `.pptx` and returns `legacy-format-unsupported` for these formats | — |
| Open `.doc`, `.xls`, `.ppt`, the templates `.dot`, `.xlt`, `.pot` and WPS formats (`.wps`, `.wpt`, `.et`, `.ett`, `.dps`, `.dpt`) | Available in OfficeSDK (Commercial), read-only; save them as `.docx`, `.xlsx` or `.pptx` after opening; WPS private encryption is not supported (see the [runtime reference](../reference/runtime.md#wps)). The publicly released runtime, OfficeSDK (Community), does not open these files (renamed ones included); it returns `legacy-format-unsupported`; use `.docx`, `.xlsx` or `.pptx` instead, and save existing files in one of these formats before opening them (see the [runtime reference](../reference/runtime.md#file-formats)) | — |
| Open password-protected `.doc`, `.xls`, `.ppt` and WPS files (`.wps`, `.et`, `.dps`) | Available in OfficeSDK (Commercial): the same password flow as `.docx` (`need-password` without a password, `wrong-password` for a wrong one); saving them as `.docx`, `.xlsx` or `.pptx` encrypts the new file with the same password. Not supported: WPS account encryption, document permissions (IRM), enterprise security documents, and CryptoAPI-encrypted `.doc` files with embedded objects. The publicly released runtime, OfficeSDK (Community), does not open these formats | — |
| Save as `.doc`, `.xls`, `.ppt`, a WPS format, or a template, macro-enabled or slide show format | Not available (same in Community and Commercial); returns `unsupported-format` | — |
| Save and export `.docx`, `.xlsx`, `.pptx` | Available: the runtime's `save` and `export`, writing the same kind of file as the original (formats per suite in the [runtime reference](../reference/runtime.md#file-formats)) | — |
| Save and export `.pdf` | Opening a PDF is available. Writing `.pdf` needs a commercial edition license (`commercial`): OfficeSDK (Commercial) can write it when the license allows; as of 1.0.0 the publicly released runtime, OfficeSDK (Community), returns `license-required` with a `hint` and writes nothing when there is no license (see the [runtime reference](../reference/runtime.md#file-formats)) | — |
| Export `.docx`, `.xlsx` and `.pptx` as `.pdf` | Available in OfficeSDK (Commercial) (macOS, Windows, Linux and HarmonyOS packages): the runtime's `export` or a save as `.pdf`; the package ships fallback fonts, so on Linux and HarmonyOS without Office fonts the text uses them, and for Office-like layout the host provides the fonts documents use. The publicly released runtime, OfficeSDK (Community), does not provide it and returns `unsupported-format` (see the [runtime reference](../reference/runtime.md#export-to-pdf)) | — |
| Open, save and export UOF (`.uot`, `.uos`, `.uop`) | Available in OfficeSDK (Commercial) (all platforms): `.uot` opens as a document, `.uos` as a sheet and `.uop` as a presentation; they save back to the original UOF file and can be saved as `.docx`/`.xlsx`/`.pptx`, `.pdf` or `.ofd`; documents, sheets and presentations can be exported or saved as the UOF format of their kind. UOF does not support passwords. The publicly released runtime, OfficeSDK (Community), does not provide it (see the [runtime reference](../reference/runtime.md#uof)) | — |
| Open, save and export `.csv` and `.ods` | Available in OfficeSDK (Commercial) (all platforms): they open as sheets, save back to the original file and can be saved as `.xlsx` and other formats; sheets can be exported or saved as `.csv` and `.ods`. CSV encoding is detected, only commas separate fields, and only one sheet is written (the first visible sheet unless the export names one); neither supports passwords. The publicly released runtime, OfficeSDK (Community), does not provide them (see the [runtime reference](../reference/runtime.md#csv-ods)) | — |
| Open, save and export `.odt` and `.odp` | Available in OfficeSDK (Commercial) (all platforms): they open as documents and presentations, save back to the original file and can be saved as `.docx` and `.pptx`; documents and presentations can be exported or saved as `.odt` and `.odp`; no passwords. The publicly released runtime, OfficeSDK (Community), does not provide them (see the [runtime reference](../reference/runtime.md#odt-odp)) | — |
| Open `.txt` and `.rtf` | Available in OfficeSDK (Commercial) (all platforms): they open read-only as documents, plain text with its encoding detected (UTF-8, GBK, BIG5, Shift_JIS, UTF-16); save as `.docx` to keep changes. The publicly released runtime, OfficeSDK (Community), does not provide them (see the [runtime reference](../reference/runtime.md#txt-rtf)) | — |
| Markdown to PDF | Available in OfficeSDK (Commercial) (platforms that export PDF): Markdown can be exported or saved as `.pdf` (a copy), keeping headings, lists, tables, code blocks and local images. OfficeSDK (Community) does not provide it (see the [runtime reference](../reference/runtime.md#markdown-pdf)) | — |
| Export or save as `.ofd`; open `.ofd` | Available in OfficeSDK (Commercial) (same platforms as PDF export): documents, sheets, presentations and PDFs can be exported or saved as `.ofd` (a copy; the binding does not change); an opened `.ofd` is converted to PDF and opened as a PDF, but cannot be saved back to the original `.ofd`. The publicly released runtime, OfficeSDK (Community), does not provide it (see the [runtime reference](../reference/runtime.md#ofd)) | — |
| Convert `.pdf` to `.docx`, `.xlsx` or `.pptx` | Available in OfficeSDK (Commercial) (same platforms as PDF export): a PDF can be exported or saved as `.docx`, `.xlsx` or `.pptx` (converted; a copy, the binding does not change); to edit the converted file, `open` it. The publicly released runtime, OfficeSDK (Community), does not provide it and returns `unsupported-format` (see the [runtime reference](../reference/runtime.md#pdf-to-office)) | — |
| Other cross-format conversion | Not provided; returns `unsupported-format` | With the standalone kit release |
| Previews of EMF, WMF and TIFF images in sheets | Available | — |
| Standalone command-line tool and MCP server | Not provided | With the standalone kit release |
| Office.js editing in the background, without an editor | Not provided | With the standalone kit release |
| Rendering previews and layout checks | Not provided | With the standalone kit release |
| More input and output formats | Not provided | As described at the standalone release |

To let AI change documents inside your app today, use the editor JS API; see [Edit documents with the JS API](./ai-editing.md).

## How it differs from the editor JS API

Both use Office.js-style APIs; they suit different jobs:

| | Editor JS API | kit (once released standalone) |
| --- | --- | --- |
| What it changes | The document the user **is editing** in the editor | Files on disk |
| UI | Changes show up live and the user keeps editing | None |
| Rollback | Slide can undo through the editing history | The caller keeps the original file |
| Saving | The runtime merges and saves through `change` | Writes files directly |
| Good for | In-app AI assistants, what-you-see edits | Background batch work, servers and unattended AI agents |

## Platforms

While the kit ships inside the runtime package, it runs on the runtime's platforms; see [Install and start the runtime](./install-kit.md#supported-platforms). Platforms and downloads of the standalone kit will be described in its release notes.

## Learn more

The PowerPoint Office.js coverage, `ext` extensions and command-line / MCP tools of the separately released kit are in the [kit PowerPoint Office.js reference (preview)](./kit-officejs.md), which also compares it with the editor Slide JS API.

A full introduction to the kit (capabilities, formats, Office.js coverage, check rules) is on GitHub: [officekit](https://github.com/officesdk/OfficeSDK/tree/main/officekit). Capabilities it describes that this SDK does not ship yet follow the notes of the standalone release.
