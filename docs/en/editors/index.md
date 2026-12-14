# Common options

`createOfflineEditor(options)` creates an editor and returns a Promise. `suite` chooses the editor and `mode` chooses read-only or edit. The four editors share the options on this page; their differences are on their own pages:

- [Writer (Word)](./writer.md): `suite: "document"`
- [Slide (PowerPoint)](./presentation.md): `suite: "presentation"`
- [Sheet (Excel)](./sheet.md): `suite: "sheet"`
- [PDF](./pdf.md): `suite: "pdf"`

Unknown options are rejected instead of silently ignored. Optional capabilities that are not provided stay off.

## Options at a glance

| Option | Required | Description |
| --- | --- | --- |
| `container` | Yes | The DOM element the editor mounts in |
| `suite` | Yes | `"document"`, `"presentation"`, `"sheet"` or `"pdf"`, the same as `suite` in the runtime's `open` response |
| `mode` | Yes | `"readonly"` or `"edit"` |
| `content` | Yes | `content` from the runtime's `open` / `content` response, passed as is |
| `language` | Yes | UI language, such as `"zh-CN"` or `"en-US"` (the languages each editor supports are on its own page) |
| `direction` | Yes | Only `"ltr"` is supported for now |
| `resources` | Yes | The editor's static resources; see [resources](#resources) |
| `fontProvider` | Yes | Font catalog and font reading; see [fontProvider](#fontprovider) |
| `file` | No | `{ id?, name? }`: `name` is the file name shown to the user (not a path); `id` is the file identifier the editor uses internally, generated when omitted and unrelated to the runtime's `documentId` |
| `assets` | No | Reading pictures and other resources in the document; see [assets](#assets) |
| `attachment` | No | Inserting and previewing attachments; see [attachment](#attachment) |

## resources

The editor's scripts, styles and language files. They are published in the npm package under `dist/resources/` and served to the page by the host at a controlled address.

| Field | Description |
| --- | --- |
| `baseUrl` | Address of the resource folder, ending with `/` |
| `catalog` | The content of `catalog.json`, validated first with `parseResourceCatalog()` |
| `runtimeScripts` | Relative paths of the shared runtime libraries, loaded in order. Writer, Slide and PDF need `["shared/react.js", "shared/react-dom.js", "shared/react-aliases.js"]` |
| `sharedLocaleScripts`, `sharedLocaleNamespaces` | Extra shared language scripts; usually not needed |
| `signal` | An `AbortSignal` that cancels resource loading |
| `timeoutMs` | Resource loading timeout |

Every script and style is checked against its SHA-256 in `catalog.json`. A load failure, a digest mismatch or a missing language makes creation fail.

## fontProvider

The host provides the system font catalog and a way to read font bytes by resource ID:

```ts
interface OfflineFontProvider {
  getSystemCatalog(options?: { signal?: AbortSignal }): Promise<OfflineSystemFontCatalogResult>;
  readResource(resourceId: string, options?: { signal?: AbortSignal }): Promise<Uint8Array>;
}
```

- The font catalog is fixed when the page is created; to pick up later changes in system fonts, create the page again.
- A single catalog query has a 2-second limit.
- Writer, Slide and PDF can also take `productFontCatalog`; see their pages.

## assets

Turns resource references in the document (pictures, attachments and so on) into read addresses provided by the host:

```ts
assets: {
  baseUrl: "app-assets://document/",
  resolveReadUrl: (resourceRef) => hostAssetUrl(resourceRef),
}
```

Do not mix up `resources` and `assets`: the first loads the editor's own files before the editor is created; the second reads the resources in the document content after the document is open.

## attachment

| Field | Mode | Description |
| --- | --- | --- |
| `picker` | Read-only, edit | A custom file picker; when omitted the editor uses `<input type="file">` in the page, or use `createBrowserAttachmentPicker(document)` |
| `preview` | Read-only, edit | `(resourceRef) => void`, called for the host to handle when the user opens an existing attachment |
| `store` | Edit only | The host's write port `OfflineMediaStore`; see below |

```ts
interface OfflineMediaStore {
  store(input: {
    extension: string;
    kind?: "image" | "embedding" | "media" | "embeddings";
    bucket: "images" | "attachments";
    name: string;
    mime: string;
    file: File;
    signal: AbortSignal;
  }): Promise<{ resourceRef: string }>;
  cancel(resourceRef: string): Promise<void>;
}
```

- `store` first hands the file bytes to the runtime, then returns the resource reference the runtime gives back.
- The editor decides `extension` and `kind` per suite; the host writes with them as given and adds no format check of its own. Sheet passes no `kind`.
- `cancel` cancels an insertion that has not finished; calling it again should succeed. It does not delete resources the body already references.
- Inserting pictures and attachments needs both `store` and `assets`; with either one missing, insertion is unavailable.
- Read-only mode does not accept `store`.

## The returned editor object

| Member | Description |
| --- | --- |
| `suite` | The editor type |
| `api` | The in-page API of each editor: `api.writer`, `api.presentation`, `api.sheet`, `api.pdf` |
| `start()` | Starts the editor; a start-up failure is reported by its Promise |
| `on(event, listener)` | Registers a listener and returns a function that removes it. Events are in the table below |
| `state()` | The current state: `stage`, `mode`, `contentReady`, `transferFault` and so on |
| `prepare()` | Finishes input in progress; call it before saving |
| `request(input)` | Runs a page method, such as `freeze` / `unfreeze` |
| `destroy()` | Destroys the page and removes the listeners |

| Event | Callback argument | Description |
| --- | --- | --- |
| `change` | `{ origin, format, body, mediaIds? }` | An edit change. Register it before `start()` and hand it to the host's queue synchronously |
| `stateChange` | Page state | Receives the current state right after registering |
| `transferFault` | Page state | Delivering a change failed |
| `saveIntent`, `saveAsIntent`, `exportIntent`, `closeIntent`, `retryIntent` | Page state | File operations the user triggers in the editor. Each takes only one handler; without one, the operation is refused |

Listeners must run synchronously: returning a Promise or throwing an error makes the current operation fail.

The full types are `OfflineEditorOptions` and `OfflineEditor` in the API reference.
