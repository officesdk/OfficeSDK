# Writer (Word)

`suite: "document"` opens Word documents (`.docx`). The options shared by all editors are in [Common options](./index.md).

## Modes

| Mode | Extra requirements |
| --- | --- |
| `readonly` | Does not accept `nextChangeSetRevision` or `attachment.store` |
| `edit` | Requires `nextChangeSetRevision`: take the field of the same name from the runtime's `open` / `content` response. The page numbers its changes on from it, so the runtime can append them after the unsaved changes |

## Writer options

| Option | Required | Description |
| --- | --- | --- |
| `nextChangeSetRevision` | Required in edit mode | See above |
| `productFontCatalog` | No | The product font catalog bundled with your app. When provided it is preferred; when omitted only system fonts are used and a fallback font that actually exists is chosen. Creation fails when it is omitted and no system fonts are available |
| `user` | No | `{ uid, name, anonymous? }`, used by features that need an author, such as comments; pass a stable user identifier. Pass `anonymous: true` when the user is not signed in and the app assigned an anonymous identity: the editor does not treat that user as the file creator, and the edit restriction entry asks the user to sign in first. Omitted or `false` means signed in |
| `editRestriction` | No | The edit restriction service. Create it with `createEditRestrictionServices(host)` on top of the runtime's edit restriction commands |
| `fileCreator` | No | The creator ID recorded in the document: the `creatorId` the runtime returns in `open` and `content` responses for a Writer document, or `null` when there is none. When given, only a `user.uid` equal to it may manage edit restriction; everyone else sees the entry disabled with the "only the file creator" tooltip. When omitted, the local user is the creator. Takes effect only together with `editRestriction` and `user` |
| `memberDirectory` | No | The member directory behind the "specified members" edit restriction: `{ recentContacts(), search({ keyword, page }), department({ departmentId, page, pageSize }), userInfo(userId) }`; a member `id` is the numeric cloud account ID. Used only for a signed-in `user` (not `anonymous`); without it, "specified members" and member search stay disabled. "Specified members" rules only take effect in the current session; while the document holds one, saving returns `protection-unsupported` |
| `link` | No | `{ generate(params) }`; the host generates file links |
| `help` | No | `{ helpCenter?, helpConsult? }`, the actions of the help entries; the entries are hidden when it is not provided |
| `onSdkError` | No | `(error: OfflineWriterError) => void`, receives the errors the editor reports, with `code`, `severity` (`info`/`warning`/`error`/`fatal`), `retriable` and `message` |

## Languages

The current release includes `zh-CN` and `en-US`; only the `ltr` direction is supported.

## In-page API `api.writer`

| Member | Description |
| --- | --- |
| `Word`, `Office`, `OfficeExtension` | The scripting API of the current document (in both read-only and edit mode). In read-only mode it is only for reading and writes never reach the runtime; in edit mode, writes are subject to edit restriction just like typing in the UI. `Word.Public.print` is exposed (same browser print as Cmd/Ctrl+P); `Word.Public.export` and `Word.History` stay hidden |
| `bookmarks.list({ limit })` | Lists the display fields of the bookmarks |
| `exportSnapshot()` | Returns a JSON snapshot of the page's current document, to compare with the content the runtime merged |
| `getProfileIdentity()`, `isDisposed()` | The editor identity, and whether the editor handle has stopped working (after the page is destroyed, touching an API object throws `disposed`) |

Import the full `Word` API types from the sub-entry (requires `@types/react`):

```ts
import type { WriterJsApi } from "@officesdk/officesdk-core-editor/writer-types";

if (editor.suite === "document") {
  const word = editor.api.writer.Word as Omit<WriterJsApi["Word"], "History">;
  const text = await word.run(async (context) => {
    const body = context.document.body;
    body.load("text");
    await context.sync();
    return body.text;
  });
}
```

After the page is destroyed, every API object taken from it stops working. For an example of changing the document with AI through `Word.run`, see [Edit documents with the JS API](../guide/ai-editing.md#writer).

## Content security policy

Writer loads its built-in model through a `data:` address, so the page's CSP must allow `connect-src 'self' data:`. Other resource sources should still be limited to the host's controlled addresses.

## Fullscreen

The status bar "Fullscreen" button puts the Writer editor container into browser fullscreen (`requestFullscreen()`) so it fills
the screen; Esc or "Exit fullscreen" restores it. Writer follows the page's `fullscreenchange` to update the button, so the host
does not need to forward fullscreen events.

An Electron host that sets `session.setPermissionRequestHandler` must call back `true` for `fullscreen`: when it is denied,
`requestFullscreen()` in Electron neither completes nor fails, and the button stays on "Processing".

```ts
session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) => {
  callback(["fullscreen", "clipboard-read", "clipboard-sanitized-write"].includes(permission));
});
```

Element fullscreen only fills the `webContents` that hosts the page. If the host places the editor in a child view such as
`WebContentsView` with its own UI above it, listen for `enter-html-full-screen` / `leave-html-full-screen` on that `webContents`:
on enter, stretch the view over the window and hide the host's top bar; on leave, restore the layout.

## Example

```ts
const editor = await createOfflineEditor({
  container,
  suite: "document",
  mode: "edit",
  content: opened.content,
  nextChangeSetRevision: opened.nextChangeSetRevision,
  file: { name: "Contract.docx" },
  language: "zh-CN",
  direction: "ltr",
  resources,
  fontProvider,
  productFontCatalog,
  user: { uid: "u-1", name: "Alice" },
  assets: { baseUrl: "app-assets://document/", resolveReadUrl },
  attachment: { store: mediaStore },
  onSdkError: (error) => console.warn(error.code, error.message),
});
```
