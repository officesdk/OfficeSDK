# Slide (PowerPoint)

`suite: "presentation"` opens PowerPoint presentations (`.pptx`). The options shared by all editors are in [Common options](./index.md).

## Modes

| Mode | Extra requirements |
| --- | --- |
| `readonly` | Does not accept `nextChangeSetRevision` or `attachment.store` |
| `edit` | Requires `nextChangeSetRevision`, taken from the field of the same name in the runtime's `open` / `content` response |

## Slide options

| Option | Required | Description |
| --- | --- | --- |
| `nextChangeSetRevision` | Required in edit mode | See above |
| `productFontCatalog` | No | The product font catalog bundled with your app, as for Writer |

Does not accept `user`, `link`, `help` or `onSdkError`.

## Changes and media

- The change format is `mop-v1`.
- Inserted pictures are written to the runtime through `attachment.store`; their references look like `mop-asset:/media/<SHA-256>.<extension>`.

## In-page API `api.presentation`

| Member | Description |
| --- | --- |
| `exportSnapshot()` | Returns a JSON snapshot of the page's current presentation, to compare with the content the runtime merged |
| `getJsApi()` | The editor's Office.js-style API, bound to this editor: `PowerPoint` (including `PowerPoint.run`), `Office`, `OfficeExtension` and `isDisposed()` |
| `editorInternals()` | The editor's editing history: `getDocument()` (`canUndo`, `canRedo`, `store.encodeBinary()`), `undo()`, `redo()`, `on("commit" \| "state-change", listener)` |

- Both APIs are available once the page is ready (`start()` has finished); calls after the page is destroyed are refused.
- Changes made through `getJsApi()` reach the host through `change` events, like edits in the UI, and are saved by the runtime.
- The object `getJsApi()` returns has no `dispose()`: the handle stops working with the editor, and `isDisposed()` tells you when.
- `undo()` and `redo()` go through the editor's own history, and the changes an undo produces also reach the host through `change` events; on a read-only page they are refused (error code `unsupported`).
- `on()` returns a function that removes the listener; all listeners are removed when the page is destroyed. Other internal editor methods are not exposed.

### Example: AI editing and rollback

For the fuller walkthrough (read first then change, select the changed slide, read-only mode, error handling), see [Edit documents with the JS API](../guide/ai-editing.md#presentation).

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  const history = editor.api.presentation.editorInternals();
  const baseline = history.getDocument().store.encodeBinary();

  await PowerPoint.run(async (context: any) => {
    const shapes = context.presentation.slides.getItemAt(0).shapes;
    shapes.load("items");
    await context.sync();
    shapes.items[0].textFrame.textRange.text = "New title";
    await context.sync();
  });

  // Roll back: undo through the editor history until the presentation is back to its state before the edit.
  const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (let step = 0; step < 200 && !same(history.getDocument().store.encodeBinary(), baseline); step++) {
    if (!history.getDocument().canUndo) break;
    history.undo();
  }
}
```

## Example

```ts
const editor = await createOfflineEditor({
  container,
  suite: "presentation",
  mode: "edit",
  content: opened.content,
  nextChangeSetRevision: opened.nextChangeSetRevision,
  language: "zh-CN",
  direction: "ltr",
  resources,
  fontProvider,
  assets: { baseUrl: "app-assets://presentation/", resolveReadUrl },
  attachment: { store: mediaStore },
});
```
