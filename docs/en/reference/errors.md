# Error codes

A runtime failure response is `{"id":…,"ok":false,"code":"…","error":"…"}`. The host branches on `code`; the English sentence in `error` is for people to read and must not be compared for equality. This page lists the error codes of protocol version `"5"`: when it occurs and what to do next. The machine-readable table is `guide/host-channel.json` (`errors`) in the runtime package; where it and this page disagree, the package file wins.

Treat an unknown `code` as a general failure: adding error codes within the protocol only raises the MINOR release version (see [Versioning and compatibility](./versioning.md)). [Result unknown](#result-unknown) is not an error code; how to handle it is at the end.

Errors thrown by the editor's in-page API (JS API) use a separate set of codes; see [Error codes and host integration](./jsapi/errors-host.md).

## Quick reference

| Situation | `code` |
| --- | --- |
| [Frames and fields](#frames-and-fields) | `request-not-json`, `request-not-object`, `id-required`, `duplicate-id`, `cancelled`, `operation-required`, `unknown-operation`, `unknown-field`, `missing-field`, `forbidden-field`, `response-too-large`, `response-rejected` |
| [Required fields](#required-fields) | `path-required`, `document-id-required`, `target-required`, `suite-required`, `change-body-required`, `password-required` |
| [Opening and content](#opening-and-content) | `need-password`, `wrong-password`, `open-failed`, `content-load-failed`, `document-missing`, `suite-missing`, `blank-template-missing`, `legacy-format-unsupported` |
| [Editing and saving](#editing-and-saving) | `change-body-rejected`, `media-forbidden`, `save-in-progress`, `save-did-not-complete`, `file-changed`, `path-missing`, `target-in-use`, `unsupported-format`, `pdf-font-missing`, `sheet-not-found`, `convert-failed`, `compose-no-result`, `copy-failed`, `result-unknown` |
| [User file access](#user-file-access) | `file-locked`, `file-readonly`, `file-access-denied` |
| [Media](#media) | `unknown-media-reference`, `media-kind-rejected`, `media-stream-unavailable`, `media-stream-too-large`, `media-range-unsatisfiable`, `media-budget-exceeded`, `media-write-pending`, `media-evicted`, `media-missing` |
| [Fonts](#fonts) | `font-provider-missing`, `font-request-rejected`, `font-read-rejected`, `font-family-rejected`, `font-stream-unavailable`, `font-stream-too-large`, `not-found` |
| [Edit restriction](#edit-restriction) | `restriction-invalid`, `restriction-malformed`, `restriction-password-required`, `restriction-password-incorrect`, `restriction-password-already-set`, `restriction-password-not-set`, `protection-unsupported` |
| [Subscription licenses](#subscription-licenses) | `license-text-missing`, `license-required`, `license-invalid`, `license-not-yet-valid`, `license-expired`, `license-version-expired`, `license-max-version`, `license-revoked`, `license-issuer-invalid`, `license-issuer-scope`, `license-issuer-expired`, `feature-not-licensed`, `license-clock-behind`, `license-append-env-source` |

## Frames and fields

| `code` | When it occurs | Next step |
| --- | --- | --- |
| `request-not-json` | The command frame is not JSON | Send it again as a JSON object. This response carries no `id` |
| `request-not-object` | The command frame is not a JSON object | Send it again as an object. This response carries no `id` |
| `id-required` | The command frame has no valid `id` | Use a non-negative integer, or a non-empty string of 1 to 128 bytes. This response carries no `id` |
| `duplicate-id` | The response to an earlier request with the same `id` has not been written yet | Use another `id`. The request accepted first still gets its response |
| `cancelled` | The host cancelled this request with the `cancel` control frame (capability `hostControl`) before it started | The request did not run and had no effect. Send it again if needed |
| `operation-required` | The command frame has no `op` | Add an op listed in `guide/host-channel.json` |
| `unknown-operation` | The `op` is not in `guide/host-channel.json` | Use a listed op |
| `unknown-field` | The request has a field the op does not list | Remove the extra field and send again. The top-level `id` is taken before decoding and is not an unknown field |
| `missing-field` | A required field of the op is missing and the field has no dedicated code | Add the fields in `required` of `guide/host-channel.json` |
| `forbidden-field` | The request has work-directory keys | Remove those keys. `error` names them |
| `response-too-large` | The document or response is too large: the escaped content does not fit in one response frame, a document or presentation exceeds the decode limits (also when saving or exporting merges the unsaved changes past the same limits), or a resource exceeds its byte limit | A new open, new or import created no record; a failed re-import leaves the existing record unchanged; a failed save or export wrote no file and keeps the unsaved changes. Tell the user the file is too large; with `detail`, you may word it more precisely, see below |
| `response-rejected` | The runtime's response contained a work-directory key or a password key and the outbound filter stopped it | Treat it as an explicit failure of this request and do not replay it. Keep the stderr log and report a runtime defect |


`response-too-large` may carry an optional `detail` object `{resource, actual, limit}` (numbers); older hosts ignore it. `detail` has different types under the same name: only `response-too-large` carries an object; on every other code (such as `convert-failed` and `unsupported-format`) it is a string for people and must not be parsed. Branch on `code` first, then read `detail`.

| `detail.resource` | Meaning | Suggested message |
| --- | --- | --- |
| `frame` (response frame) | The content does not fit in one response frame (`limit` is the frame budget or the frame limit in effect); the host can declare a larger frame limit, see [runtime frame limit](./runtime.md#frame-limit) | Content too large |
| `input bytes` | The content exceeds the decode limit: 100MiB for documents, 128MiB for presentations | Content too large |
| `total text bytes`, `string bytes` | Text over 64MiB in total, or one string over 8MiB; long-paragraph documents with more than 64MiB of text land here | Too much text |
| `blocks`, `attribute entries`, `total nodes`, `array items`, `meta bytes` | Too many structures (300000 blocks for documents and presentations, about 100,000 short paragraphs; attribute entries and nodes: 5000000 and 8000000 for documents, 8000000 and 16000000 for presentations); the file itself may be small | Too many paragraphs or objects |
| `resource bytes`, `total resource bytes` | One resource over 1GiB, or all resources over 4GiB | File too large |

For decode limits, `actual` is the count where decoding stopped, often just above `limit`, not the document's real total. Treat an unknown `resource` as "file too large". The block limit is set by the runtime's peak memory when it opens a document and is stricter than the converter's; bytes, attribute entries and nodes match the converter; sheets are only bound by the frame limit. Structural errors such as nesting too deep still return `convert-failed`.

## Required fields

| `code` | When it occurs | Next step |
| --- | --- | --- |
| `path-required` | `open` has no `path` | Send again with the user's file path |
| `document-id-required` | An op that needs `documentId` does not have it | Use the `documentId` returned by open, new or import |
| `target-required` | `export` has no `target` | Add the target path |
| `suite-required` | `new` has no `suite` | Add `document`, `sheet`, `presentation` or `pdf` |
| `change-body-required` | `change` has no `body` | Add the changeset text the page produced |
| `password-required` | `set-password` has no password, or an edit-restriction command has no new password | Add the plain text for this request. Do not use an empty string as a password |

## Opening and content

| `code` | When it occurs | Next step |
| --- | --- | --- |
| `need-password` | An encrypted file is opened or imported and the request has no password yet | The host process collects the plain text and resends the same op with `password`. The page never sees the plain text |
| `wrong-password` | This password was not accepted | Collect it again. If the user cancels, stop before opening |
| `open-failed` | Opening failed for a reason other than the password | Tell the user. Do not send `discard` to clean up a record that does not exist |
| `content-load-failed` | The content could not be read | Tell the page. If the record exists, do not send `discard` because of this |
| `document-missing` | The table has no record with this `documentId` | Get a record with `open` or `new`. Do not send `discard` to clean up a record that does not exist |
| `suite-missing` | The suite name is not recognized | Use `document`, `sheet`, `presentation` or `pdf` |
| `blank-template-missing` | The suite has no blank template | Do not treat this `new` as opened. The bundled runtime has templates for every suite |
| `legacy-format-unsupported` | In OfficeSDK (Community) (`--edition` prints `community`), the source of `open` or `import` has the extension `.doc`, `.xls` or `.ppt` or one of the templates `.dot`, `.xlt`, `.pot` or the WPS formats `.wps`, `.wpt`, `.et`, `.ett`, `.dps`, `.dpt` (the `hint` is 「当前版本不支持 .doc/.xls/.ppt（含模板 .dot/.xlt/.pot）与 WPS（.wps/.wpt/.et/.ett/.dps/.dpt）格式，请改用 .docx/.xlsx/.pptx」), or one of the OOXML template, macro-enabled and slide show formats `.dotx`, `.docm`, `.dotm`, `.xltx`, `.xlsm`, `.xltm`, `.potx`, `.potm`, `.pptm`, `.ppsx`, `.ppsm` (as of this release; the `hint` is 「当前版本只支持 .docx/.xlsx/.pptx，不支持 Office 模板、启用宏与放映格式（.dotx/.docm/.dotm/.xltx/.xlsm/.xltm/.potx/.potm/.pptm/.ppsx/.ppsm），请先另存为 .docx/.xlsx/.pptx；这些格式仅商业版提供」, see the [Runtime reference](./runtime.md#ooxml-variants)), or the extension `.uot`, `.uos`, `.uop` (UOF), `.csv`, `.ods`, `.odt`, `.odp`, `.txt` or `.rtf` (decided by file name, without reading the file or the license; for these formats the `hint` says UOF, CSV, ODS, ODF, plain text or RTF is Commercial only, see the Runtime reference on [UOF](./runtime.md#uof), [CSV and ODS](./runtime.md#csv-ods), [ODT and ODP](./runtime.md#odt-odp) and [TXT and RTF](./runtime.md#txt-rtf)); or the file opened or imported is an unencrypted CFB file under another extension, such as an `.xls` renamed to `.xlsx` (see the [Runtime reference](./runtime.md#file-formats)). The response carries `reason: "edition"` and a Chinese `hint`, and no `purchaseUrl` | Show the `hint` to the user and ask them to save the file as `.docx`, `.xlsx` or `.pptx` before opening it. Do not retry the same file and do not suggest a purchase. `open` created no record, so do not send `discard`; a failed `import` leaves the existing record unchanged. Targets in these formats return `unsupported-format`, not this code. OfficeSDK (Commercial) never returns this code |

## Editing and saving

| `code` | When it occurs | Next step |
| --- | --- | --- |
| `change-body-rejected` | `change.body` cannot be accepted | Do not treat this changeset as saved. The page can send a valid one again |
| `media-forbidden` | `change` carries `media` | Remove that field and submit only the changeset text |
| `save-in-progress` | A save of the same record is already running | Wait for the response of that save. Do not send another `save` in parallel |
| `save-did-not-complete` | The save did not complete | The record is still there. Retry the save when the user asks again |
| `file-changed` | The disk hash of the bound path changed before writing back, and there is no `overwrite: true` | Get the user's choice, then overwrite, save as another file, or `import`. Do not rewrite the user's file after this failure |
| `path-missing` | The user file at the bound path is gone | Save to a new path, or tell the user the file is gone |
| `target-in-use` | The target or file key belongs to another row, and there is no `overwrite: true` | The frame carries `holderDocumentId`. Resend with `overwrite: true` after the user confirms |
| `unsupported-format` | The target of save, save-as or export is not a format this document can write: `document` writes `.docx`, `sheet` `.xlsx`, `presentation` `.pptx`, and `pdf` only `.pdf`; `full` can also write `document`, `sheet` and `presentation` as `.pdf`, export or save all four as `.ofd`, export or save `pdf` as `.docx`, `.xlsx` or `.pptx`, write `document`, `sheet` and `presentation` as the UOF format of their kind (`.uot`, `.uos`, `.uop`), write `sheet` as `.csv` or `.ods`, and write `document` and `presentation` as `.odt` and `.odp` (see the [Runtime reference](./runtime.md#file-formats)). For example a target of `.doc`, `.xls` or `.ppt`, of a WPS format, or of a template, macro-enabled or slide show format (`.dot`, `.dotx`, `.dotm`, `.docm`, `.xlt`, `.xltx`, `.xltm`, `.xlsm`, `.pot`, `.potx`, `.potm`, `.pptm`, `.ppsx`, `.ppsm`), of `.txt` or `.rtf`, a `save` back to such a file of a document opened from it with edits (see [OOXML templates and macro-enabled formats](./runtime.md#ooxml-variants), [WPS formats](./runtime.md#wps) and [TXT and RTF](./runtime.md#txt-rtf)), a document, presentation or PDF written as `.csv` or `.ods`, a sheet or PDF written as `.odt` or `.odp`, or, in `community`, a document, sheet, presentation or Markdown exported as `.pdf`, an `.ofd`, UOF, `.csv`, `.ods`, `.odt` or `.odp` target, or a PDF written as `.docx`, `.xlsx` or `.pptx`; saving a document opened from `.ofd` back to that `.ofd` (or saving as or exporting to the same path) also returns this code (see [OFD](./runtime.md#ofd)). When a PDF is converted to `.pptx`, content of a particular file that cannot be converted to slides also returns this code, with `detail` (see [PDF to document, sheet and presentation](./runtime.md#pdf-to-office)): this depends on the file's content, and another target or another file may succeed. The response carries a Chinese `hint` and no `reason`. The `hint` depends on the build: for most targets it names the formats each kind of document can write (builds that export PDF also say documents, sheets and presentations can be exported or saved as `.pdf`, builds with OFD also cover `.ofd` and how to save a document opened from `.ofd`, builds that convert PDF to documents, sheets and presentations also say a PDF can be exported or saved as `.docx`, `.xlsx` or `.pptx`, builds with UOF, CSV and ODS also name the UOF formats and a sheet's `.csv` and `.ods`, and builds that export Markdown to PDF also say Markdown can be exported or saved as `.pdf`; the Commercial edition also says `.rtf` and `.txt` only open and must be saved as `.docx`; the list of refused formats says template and macro-enabled files should be saved as `.docx`, `.xlsx` or `.pptx` after opening); when a build without PDF export receives a `.pdf` target, the `hint` explains why this build cannot export PDF (see [Export to PDF](./runtime.md#export-to-pdf)); when a build that cannot convert PDF to documents, sheets and presentations receives a `.docx`, `.xlsx` or `.pptx` target for a PDF, or a PDF's content cannot be converted to slides, the `hint` explains why (see the [Runtime reference](./runtime.md#pdf-to-office)) | Show the `hint` to the user and ask them to save with the matching extension. The edits were not merged and stay in the record; nothing was written. Do not suggest a purchase. When a PDF's content cannot be converted to slides (the response carries `detail`), log `detail` without parsing it, and do not record "this format is unsupported" by this code: the user can try another target or another file |
| `pdf-font-missing` | Exporting `.pdf` or `.ofd`, or opening `.ofd`, and no font can draw the document's text: the fallback font folder `okfont/` in the Commercial runtime package is missing or incomplete (deleted or modified); or the font directories contain no font file at all (exporting PDF or OFD and opening OFD all return this code); or a document or sheet contains a character no font in the font directories can draw, the fallback fonts included (for example the supplementary-plane music symbol U+1D11E; nothing is exported — font fallback is left to the converter, the runtime no longer maps font names to local fonts); or a font file in the font directories is damaged. While `okfont/` is complete, fonts a document uses that are not installed do not by themselves cause this code: the text uses the font the converter falls back to, or the fallback fonts (see [Export to PDF](./runtime.md#export-to-pdf)). Converting a PDF to `.docx`, `.xlsx` or `.pptx` returns this code only when a font operation fails (for example a font directory removed while the runtime runs, or `okfont/` missing or incomplete). The font directories are described in [Export to PDF](./runtime.md#export-to-pdf). The response carries a Chinese `hint` | Show the `hint` to the user. Nothing was written to the target and the edits stay in the record (opening `.ofd` creates no record). Restore the complete `okfont/` in the runtime package (for example by unpacking the runtime package again), put fonts in `<work root>/user-fonts` if needed, restart the runtime and export or open again; documents, sheets and presentations can also be exported as `.docx`, `.xlsx` or `.pptx` instead. Do not suggest a purchase |
| `sheet-not-found` | The `sheetId` of an `export` to `.csv` (capability `csvSheet`) matches no sheet in this workbook, or is an empty string. It is matched exactly against the sheet id, not the sheet name; hidden sheets can be chosen. Returned before the license check, merging and writing | Nothing was written; the record and the unsaved state are unchanged. Retry with a sheet id from the page; without `sheetId` the first visible sheet is written. The runtime never falls back to another sheet |
| `convert-failed` | This import or export failed. When exporting PDF it can also mean rendering the content failed (see [Export to PDF](./runtime.md#export-to-pdf); missing fonts return `pdf-font-missing` instead); when exporting OFD, the PDF → OFD conversion failed; opening an `.ofd` that is not a valid OFD also returns this code; when converting a PDF to `.docx`, `.xlsx` or `.pptx`, the conversion failed (content that cannot be converted to slides returns `unsupported-format` instead, see the [Runtime reference](./runtime.md#pdf-to-office)). When an export, save, open or import fails because of a converter error, the response also carries `detail` (the converter's error chain, for developers) | Only this job failed. Other records carry on. Log `detail`; do not parse it or show it to the user as is. When a PDF export fails, nothing was written to the target and the edits stay in the record; the user can export `.docx`, `.xlsx` or `.pptx` instead |
| `compose-no-result` | Merging produced no result while reading content, saving or exporting | The record and the committed changes are still there. Tell the user; do not clean up with `discard` |
| `copy-failed` | Writing the result of a save or export to the target path failed | The record is still there. Check the target path, then retry or save as another file when the user asks again |
| `result-unknown` | The runtime failed after writing the commit marker, so it is unknown whether this change reached the disk | Do not replay it. The record accepts no more changes until the runtime restarts; after the restart the runtime recovers to a definite state, then open it again |

## User file access

| `code` | When it occurs | Next step |
| --- | --- | --- |
| `file-locked` | The user file being opened, saved or exported is held by another application with a conflicting share mode or lock (for example, it is open in Word) | The record is still there, `unsaved` is still true and the original file is unchanged. Ask the user to close the program holding the file, then retry or save as another file; `overwrite: true` does not get around it |
| `file-readonly` | The target file of a save or export has the read-only attribute (no write bit on Unix) | The record is still there, `unsaved` is still true and the original file is unchanged. Ask the user to clear the read-only attribute or save as another file; the runtime never clears it itself |
| `file-access-denied` | No permission to open, read or write the user file: ACL, owner, a directory that is not writable, or a read-only file system | The record is still there and `unsaved` is still true. Ask the user to save to a location they can write to, or ask an administrator to change the permissions |

## Media

| `code` | When it occurs | Next step |
| --- | --- | --- |
| `unknown-media-reference` | The reference, purpose or extension is not accepted; or `change` references a resource that was neither written through `finish-media-write` nor present in the loaded content | Use the reference returned by `finish-media-write`, or one from the loaded content. `purpose` is `display` or `download`. A rejected `change` is not added to the record. The page package's Writer suite already handles pictures inserted through the JS API; see "JS API pictures" in `guide/04-results.md` in the package |
| `media-kind-rejected` | A resource write for `document` or `presentation` has no `kind` or the wrong `kind`, or a sheet write has a `kind` | `document` uses `image` or `embedding`, `presentation` uses `media` or `embeddings`, sheets send none |
| `media-stream-unavailable` | The side stream is unavailable or has the wrong number, or the request carries `bytes` or `path` | Check that file descriptor 3 is a pipe or socket (two pipes on Windows), and write or read exactly `stream` bytes. Without a side stream, do not retry byte operations |
| `media-stream-too-large` | The bytes one `open-media-read` would read exceed the side-stream chunk limit of 1073741824 | Read video and audio in parts with `range`. For other resources, tell the user the file is too large |
| `media-range-unsatisfiable` | The `range` of `open-media-read` is invalid: the start is past the resource, the suffix is 0, or the format is wrong | The host answers 416. Do not pass multi-range requests to the runtime |
| `media-budget-exceeded` | This `finish-media-write` would take the document's resources over the per-document limit (1 GiB by default, `OFFLINE_KIT_MEDIA_BUDGET_DOCUMENT`), or the open documents together over the process limit (4 GiB by default, `OFFLINE_KIT_MEDIA_BUDGET_TOTAL`) | Only this write failed; no existing resource is lost. The page tells the user that space has run out; do not retry it unchanged. Resource reclamation is described in `guide/05-host.md` in the package |
| `media-write-pending` | `save`, `export` or `import` arrived while the document had an unfinished media write, which was still unfinished after 30 seconds (`OFFLINE_KIT_MEDIA_WRITE_WAIT_MS`) | Retry. Check that every `begin-media-write` is followed by `finish-media-write` |
| `media-evicted` | `change` references a resource the runtime has deleted. A defensive error that normal operation never produces | The change is not added to the record. Keep the stderr log and report a runtime defect |
| `media-missing` | A resource the content references cannot be found in the record during a save or export (a missing picture is written as a placeholder instead and does not return this code) | The record is still there and nothing was written. Do not retry the same save or export; keep the stderr log and report a runtime defect |

## Fonts

| `code` | When it occurs | Next step |
| --- | --- | --- |
| `font-provider-missing` | Font enumeration failed | Keep opening and editing. The catalog may contain only the faces the product adds later |
| `font-request-rejected` | `font-catalog` or `font-prioritize` carries `handle`, `documentHandle`, `documentId`, `path` or `bytes` | Remove these fields and send again |
| `font-read-rejected` | `font-read` carries the same fields as above | Send only `resourceId` |
| `font-family-rejected` | `font-prioritize` has no `family`, or it is empty or contains a path separator | Use a family name from a catalog entry |
| `font-stream-unavailable` | The side stream is unavailable during `font-read` | As for `media-stream-unavailable`. Without a side stream, do not retry |
| `font-stream-too-large` | The font file exceeds the side-stream chunk limit | Skip this resource and keep opening and editing |
| `not-found` | No bytes match the `resourceId` of `font-read` | Use the `resourceId` from a `font-catalog` entry. Do not pass a file path |

## Edit restriction

| `code` | When it occurs | Next step |
| --- | --- | --- |
| `restriction-invalid` | The edit-restriction request is invalid: a malformed rules request, a per-user rule, a new password that is not 6 to 15 visible ASCII characters, or a call on a sheet | Fix the request. Offline, only the "everyone" scope is supported |
| `restriction-malformed` | The document's existing edit-restriction data cannot be parsed | Do not retry. The page treats the document as read-only |
| `restriction-password-required` | An edit-restriction password is set and the request does not carry the current one | Ask the user for the current password and send again |
| `restriction-password-incorrect` | The current password is wrong | Ask the user to enter it again |
| `restriction-password-already-set` | Setting a password while the document already has one, or a rules request carries `setPassword` while the document already has one | Change the password instead |
| `restriction-password-not-set` | Changing the password while the document has none | Set a password instead |
| `protection-unsupported` | The document's edit-restriction data cannot be written back to DOCX as is (for example several rules, or per-user rules); on `open` of a PDF: the file needs a password or uses an unknown encryption method; converting an encrypted PDF to `.ofd`, `.docx`, `.xlsx`, or `.pptx` | Tell the user this restriction cannot be saved offline in this release; when opening or converting a PDF, tell the user the file is encrypted and the operation is not supported. Do not retry and do not open the file with another model |

## Subscription licenses

When a paid feature is refused, the failure frame also carries `licenseError`, `licenseErrorCode`, `feature`, `hint`, `purchaseUrl` and other fields; see `guide/07-license.md` in the package. Show the `hint` to the user as is.

| `code` | When it occurs | Next step |
| --- | --- | --- |
| `license-text-missing` | `set-license` has no `license` (the license text) | Send again with the license text |
| `license-required` | There is no license | Import a license, or purchase one at `purchaseUrl` |
| `license-invalid` | The license format, signature, product or key is wrong (the license's `products` must include `officesdk`), or this release does not recognize it | Download the license again; upgrade the runtime when asked to |
| `license-not-yet-valid` | The license is not valid yet | Check the system time |
| `license-expired` | The subscription has expired | Renew and import the renewal license with `append: true` (or put it in the same file as the original) |
| `license-version-expired` | The current time is past this release's build date plus the release validity period | Upgrade to a newer release |
| `license-max-version` | This release is newer than the license's `maxVersion` | Use a release the license allows, or upgrade the license |
| `license-revoked` | The license or its issuer has been revoked | Contact support |
| `license-issuer-invalid` | The issuer certificate is invalid, or its root is not trusted by this release | Ask the issuer to issue the license again, or upgrade the runtime |
| `license-issuer-scope` | The license goes beyond the products, features or expiry the issuer is allowed | Ask the issuer to issue the license again |
| `license-issuer-expired` | The issuer's authorization was not valid when the license was issued | Ask the issuer to issue the license again |
| `feature-not-licensed` | The effective license does not include the commercial edition (license key `commercial`) | Purchase the commercial edition |
| `license-clock-behind` | The system time is earlier than this release's build date, the last-use time or the license's issue time (1 hour tolerance) | Correct the system time; if the system time was once set in the future, delete `license/last-seen` in the work directory and retry |
| `license-append-env-source` | `set-license` carries `append: true` but the current license comes from the environment variable `OFFICESDK_LICENSE` or `OFFICESDK_LICENSE_FILE`. The response carries `source` (`env` or `env-file`) and a Chinese `hint` | Add the renewal license to the license text or file the environment variable names, or remove the environment variable and import again |

## Result unknown

When a command frame has been written to stdin but no usable response arrives (stdout closes, the length is over the frame limit in effect (67108864 by default), the response is not JSON, the process exits), the result of that command is **unknown**. It is not a `code`:

- Do not assume success or failure; stop sending save, export, import and discard for that document.
- Do not resend the same frame to find out, and do not clean up with `discard` (the record stays in the work root and can continue after a restart).
- Do not treat closing the page as a successful save.

A request that exceeds the frame limit in effect (67108864 bytes by default) before it is written is never sent; that is an explicit failure and may be retried smaller.

## Related pages

- [Runtime reference](./runtime.md): commands, fields and file formats
- [Error codes and host integration](./jsapi/errors-host.md): error codes of the editor's in-page API
