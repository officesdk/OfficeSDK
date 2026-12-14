# PDF

`suite: "pdf"` opens PDF files. The options shared by all editors are in [Common options](./index.md).

## Modes

| Mode | Extra requirements |
| --- | --- |
| `readonly` | Does not accept `attachment.store` |
| `edit` | Requires `attachment.store`: every change is a full PDF snapshot written to the runtime through it |

PDF does not use `nextChangeSetRevision`.

## PDF options

| Option | Required | Description |
| --- | --- | --- |
| `attachment.store` | Required in edit mode | See above |
| `embeddableFonts` | No | Fonts the host is allowed to distribute with files (`OfflinePdfEmbeddableFont`: `family`, `weight`, `resourceId` and so on). When an edit writes characters the original file's fonts do not have, these fonts are embedded; when provided they take precedence over `productFontCatalog` |
| `productFontCatalog` | No | The font package bundled with your app; the editor picks embeddable fonts from it |

Without either of them, edited text can only use the glyphs already in the original file. Does not accept `user`, `link`, `help` or `onSdkError`.

`language` sets the interface language. The PDF editor ships `zh-CN`, `en-US`, `ja-JP`, `es-ES`, `fr-FR`, `de-DE`, `ru-RU` and `pt-BR`; any other language uses the closest one of the same language, then Chinese. The resource catalog must also carry the shared component language pack for it, otherwise creation fails.

## Changes

The change format is `pdf-snapshot-v1`: each delivery is a full snapshot, not an incremental change. The original file and each snapshot are stored as runtime media and read through `assets.resolveReadUrl`.

## In-page API `api.pdf`

| Member | Description |
| --- | --- |
| `exportSnapshot()` | Returns the page's current PDF bytes (`ArrayBuffer`), to compare with the snapshot the runtime merged |

## Example

```ts
const editor = await createOfflineEditor({
  container,
  suite: "pdf",
  mode: "edit",
  content: opened.content,
  language: "zh-CN",
  direction: "ltr",
  resources,
  fontProvider,
  embeddableFonts,
  assets: { baseUrl: "app-assets://pdf/", resolveReadUrl },
  attachment: { store: snapshotStore },
});
```
