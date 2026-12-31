# Error codes and host integration

This page collects the errors the Writer, Slide and Sheet page APIs throw, and the rules a host app must follow when it uses the JS API. For the complete create, open and save flow, see [Open, edit and save](../../guide/open-edit-save.md).

## Integration rules {#host}

1. **Create in edit mode, register `change` before `start()`.** Changes reach the runtime through the editor's `change` event, which merges and saves them just like edits made in the editor. If no listener is registered before `start()`, delivering later changes fails (`transfer-fault`).
2. **Read `editor.api` after `start()` has finished.** Reading it earlier throws `invalid-state`.
3. **Pick the API by `editor.suite`.** The members of `editor.api` depend on the editor type; check `editor.suite` and TypeScript narrows to the matching interface.
4. **Everything stops working after the page is destroyed.** After `editor.destroy()`, API objects taken earlier throw `disposed`; Slide's `getJsApi().isDisposed()` and Writer's `isDisposed()` let you check first.
5. **Do not write on a read-only page.** A read-only page emits no `change`, so writes never reach the runtime and are never saved; see the table below for each editor.
6. **The host saves.** The JS API has no save or close. When the user or the host decides to save, the host writes the file back through the runtime's `save`.
7. **Rolling back:** Slide can undo through the editor's own history (`editorInternals()`); Writer can turn on change tracking (`changeTrackingMode`) so the user accepts or rejects each change; Sheet does not open its editing history.

```ts
import { createOfflineEditor } from "@officesdk/officesdk-core-editor";

const page = await createOfflineEditor({
  container,
  suite: "sheet",
  mode: "edit",
  content: opened.content,
  user: { uid: "u-1", name: "Alice" },
  language: "zh-CN",
  direction: "ltr",
  resources,
  fontProvider,
});
// Register change first, then start().
page.on("change", (change) => {
  // Queue synchronously; do not return a Promise.
  host.queue({ documentId: opened.documentId, body: change.body, format: change.format });
});
await page.start();
if (page.suite === "sheet") {
  console.log(page.api.sheet.activeSheet.name);
}
```

### In read-only mode {#readonly}

| Editor | In read-only mode |
| --- | --- |
| Writer | `Word.run` can be used for reading; writes never reach the runtime |
| Slide | `getJsApi()` can be used for reading; `undo()` and `redo()` of `editorInternals()` throw `unsupported` |
| Sheet | Reads, `select()` and `getBounding()` work; write members (marked "refused on a read-only page" in the member tables) throw `unsupported` |
| PDF | `exportSnapshot()` works |

## Page API error codes {#codes}

Errors thrown by `editor.api` and the API objects it returns carry a `code`. Branch on it; do not compare `message` text:

| `code` | When | What to do |
| --- | --- | --- |
| `invalid-state` | The page is not ready (`start()` has not finished), is preparing, or has failed after a change delivery fault | Read `editor.api` after `start()` finishes; after a delivery fault, create the editor again |
| `disposed` | The page has been destroyed and the API object no longer works | Get the API again from a new editor |
| `unsupported` | A write on a read-only Sheet page, undo or redo on a read-only Slide page; the editor lacks the capability | Use edit mode or a supported member |
| `invalid-request` | Invalid arguments, for example an unknown field in the `ui` creation option | Fix the arguments according to the type declarations |
| `transfer-fault` | A change happened before the `change` listener was registered, or an earlier change delivery failed (for example the `change` listener threw and the page emitted `transferFault`) | Fix the host's listener and create the editor again |
| `edit-incomplete` | `prepare()` was called while the input in a Sheet cell fails validation (for example a mistyped formula), so the cell is still being edited; or a just-committed array formula was not delivered in time | The page has not failed, so do not recreate the editor: stop this save or close, keep the document unsaved, and ask the user to correct the input or press Esc, then try again; if the input is already committed, try again shortly |

```ts
try {
  if (editor.suite === "sheet") {
    editor.api.sheet.activeSheet.getCell(0, 0)?.setCellFormula("=1+1");
  }
} catch (error) {
  const code = (error as { code?: string }).code;
  if (code === "unsupported") {
    console.warn("This page is read-only; writing is not allowed");
  } else if (code === "disposed" || code === "invalid-state") {
    console.warn("The editor is not available; retry later or create it again");
  } else {
    throw error;
  }
}
```

## Errors of the Office.js-style APIs {#officejs}

Writer's `Word.run` and Slide's `PowerPoint.run` report errors the Office.js way: when a batch fails, the Promise returned by `run` rejects with an `OfficeExtension.Error` carrying `code`, `message` and `debugInfo`.

- Calling a member marked "Not supported", or assigning a "Read-only" member, fails at `context.sync()`.
- Sheet's `text.get()` (not supported) throws a plain error without a `code`; treat it as a failure.
- When a batch fails, changes already `sync`ed before the failure stay in the document; Slide can roll them back through the editing history; see [Roll an AI edit back](../../guide/ai-editing.md#roll-an-ai-edit-back).
- This SDK does not promise specific `code` values; treat any error as a failure and log `message` and `debugInfo`.

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  try {
    await PowerPoint.run(async (context: any) => {
      context.presentation.slides.getItemAt(0).shapes.addTextBox("Hello", { left: 40, top: 40, width: 200, height: 40 });
      await context.sync();
    });
  } catch (error) {
    const { code, message, debugInfo } = error as { code?: string; message?: string; debugInfo?: unknown };
    console.warn("Batch failed", code, message, debugInfo);
  }
}
```

## Errors reported by the editors {#editor-errors}

| Editor | Entry point | Description |
| --- | --- | --- |
| Writer | Creation option `onSdkError(error)` | `error` carries `code`, `severity` (`info` / `warning` / `error` / `fatal`), `retriable` and `message`; see [Writer editor options](../../editors/writer.md) |
| Sheet | `editor.api.sheet.eventSubscription.addErrorListener(listener)` | `listener` receives `{ code, message? }`; `code` is the editor's internal error identifier, not a stable enum: log it, do not branch on it |
| All | Page state `transferFault` | A change delivery failed; see [Common options](../../editors/index.md) |

## Macros (VBA) {#macros}

Documents opened from `.docm`, `.dotm`, `.xlsm`, `.xltm`, `.pptm`, `.potm` or `.ppsm` contain no macros: the runtime removes their VBA when it opens them, so the editor shows no macros and the JS API cannot read or write VBA. Files saved or saved as afterwards contain no macros either.

When a successful `open` or `import` response from the runtime has an entry with `code` `macros-removed` in `warnings`, the host should show its `hint` to the user (for example as a banner) and suggest saving as `.docx`, `.xlsx` or `.pptx`. This is not an error: the document has opened normally, so create the editor as usual. Macros in `.dot` and `.xlt` (and in `.doc` and `.xls`) are not kept either, but they come without this warning. See [OOXML templates and macro-enabled formats](../runtime.md#ooxml-variants) in the runtime reference.

## Related pages

- [JS API reference overview](./index.md)
- [Edit documents with the JS API](../../guide/ai-editing.md)
- [Open, edit and save](../../guide/open-edit-save.md)
