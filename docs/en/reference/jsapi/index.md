# JS API reference

The editor's page API depends on the editor type and is reached through `editor.api` (after `start()` has finished). This reference lists, module by module, the objects and members that Writer, Slide and Sheet open, their support status and how they differ from Office.js. For usage and the complete flow, see [Edit documents with the JS API](../../guide/ai-editing.md).

| Editor | Entry point | Style | Reference |
| --- | --- | --- | --- |
| Writer (Word) | `editor.api.writer.Word` | Office.js `Word.run` batches | [Writer JS API](./writer.md) |
| Slide (PowerPoint) | `editor.api.presentation.getJsApi()` | Office.js `PowerPoint.run` batches | [Slide JS API](./presentation.md) |
| Sheet (Excel) | `editor.api.sheet` | Synchronous object API | [Sheet JS API](./sheet.md) |
| PDF | `editor.api.pdf.exportSnapshot()` | Reads the current PDF bytes; no write API | [Edit documents with the JS API · PDF](../../guide/ai-editing.md#pdf) |

For error codes, read-only behavior and host integration, see [Error codes and host integration](./errors-host.md). Processing files in the background with Office.js, without an editor, belongs to the kit; see the [kit PowerPoint Office.js reference](../../guide/kit-officejs.md) (coming later).

## Status

| Status | Meaning |
| --- | --- |
| Supported | Can be used: writable properties can be assigned and methods called |
| Read-only | Can be read, used to locate content or to register listeners, but does not change the document by itself; assigning it or writing through it is refused. Use a member marked "Supported" to change things |
| Not supported | Present in the types, but calls fail (Office.js-style APIs fail at `context.sync()`; Sheet's `text.get()` throws an error without a `code`) |
| Not verified | Appears only when a version's member tables were generated from the page package's type declarations (no source verification is available for that version yet), with a note at the top of the page: the member is declared in the types, but its implementation was not checked one by one, so it is not necessarily implemented; actual behavior prevails |

The member tables list only the members confirmed for the current version: the status of each member is checked one by one against the editor implementation and updated with each editor version. The exception is a version whose tables were generated from the type declarations: they then list every declared member, all with the status "Not verified". Members missing from the tables are outside this reference and not guaranteed to work.

## Reading the member tables

| Column | Meaning |
| --- | --- |
| Member | Member name |
| Kind | Property, method, collection (a property returning a collection of objects) or event |
| Type | Type of a property, or the parameters and return type of a method |
| Access | Whether a property is read-only or read/write; "—" for methods and events |
| Status | See above |
| Description | What the member does; Sheet write members are marked "refused on a read-only page" |

The common members every Office.js-style object has are not listed one by one: `load()` (declares the properties to read), `set()` (sets several properties at once), `toJSON()`, `track()` / `untrack()` (keep a reference across batches), `context`, and `isNullObject` (whether the result of an `…OrNullObject` method is empty).

## Modules

| Writer | Slide | Sheet |
| --- | --- | --- |
| [Document and runtime](./writer.md#document) | [Presentation and runtime](./presentation.md#presentation) | [Entry point](./sheet.md#entry) |
| [Document properties and custom data](./writer.md#properties) | [Document properties and custom data](./presentation.md#properties) | [Workbook](./sheet.md#workbook) |
| [Body, paragraphs, ranges and sections](./writer.md#text) | [Slides, masters and layouts](./presentation.md#slides) | [Worksheets](./sheet.md#worksheet) |
| [Character formatting and styles](./writer.md#styles) | [Backgrounds](./presentation.md#backgrounds) | [Selections and ranges](./sheet.md#range) |
| [Lists](./writer.md#lists) | [Shapes](./presentation.md#shapes) | [Cells and text formatting](./sheet.md#cell) |
| [Tables](./writer.md#tables) | [Text](./presentation.md#text) | [Charts](./sheet.md#charts) |
| [Content controls](./writer.md#content-controls) | [Tables](./presentation.md#tables) | [Content and events](./sheet.md#events) |
| [Comments, tracked changes and annotations](./writer.md#review) | [Hyperlinks](./presentation.md#hyperlinks) | [Mapping from Excel](./sheet.md#excel) |
| [Fields, notes and pictures](./writer.md#fields) | [Differences from PowerPoint](./presentation.md#differences) | |
| [Differences from Word](./writer.md#differences) | | |

## Relation to the generated API reference

The <a href="../../api/">API reference</a> is generated from the page package's type declarations and lists every export and type (including the types of each `editor.api` interface). This reference adds the members and support status of each object in the Office.js-style APIs; use the two side by side.
