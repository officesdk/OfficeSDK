# kit PowerPoint Office.js reference (preview)

::: warning Coming later
This page describes capabilities of the **separately released kit**: changing PowerPoint files with Office.js in the background, without an editor, plus a command-line tool and an MCP server. **The kit bundled in the current runtime package only converts formats and does not include these capabilities.** The member coverage below is a preview; the notes of the separate release prevail. To let AI change a presentation in your app today, use the editor's [Slide JS API](../reference/jsapi/presentation.md).
:::

The kit changes `.pptx` files directly with the standard Office.js PowerPoint API: there is no UI, one script is one `PowerPoint.run`, changes are written back to the original file, and everything you did not change is kept as is. Besides the standard Office.js members, the kit adds common capabilities Office.js lacks under `ext` (layout inspection, speaker notes, transitions, animations, charts, shadows, gradients and more).

## Relation to the editor Slide JS API {#relation}

Both use **the same way of writing scripts** (`PowerPoint.run` plus `load` / `sync`), for different scenarios and with different coverage:

| | editor Slide JS API | kit (once released separately) |
| --- | --- | --- |
| What it changes | The presentation the user **is editing** in the editor | A `.pptx` file on disk |
| UI | Changes show at once and the user keeps editing | No UI; can render preview images |
| On error | Changes already `sync`ed stay; undo through the editing history | The whole script's changes are rolled back automatically |
| Saving | The runtime merges and saves through `change` | Writes the file directly |
| Layout inspection | Not provided | `ext.inspect()` returns a list of problems |
| Beyond Office.js | No `ext` | `ext` extensions (see below) |
| Good for | In-app AI assistants, WYSIWYG changes | Background batch jobs, servers and unattended AI agents |

A script without `ext` runs on both, as long as it only uses members both provide. Member counts per class on each side (the editor column counts supported members only):

<!--@include: ./_kit-compare.md-->

## Script example {#example}

```js
await PowerPoint.run(async (context) => {
  const slide = context.presentation.slides.getItemAt(0);
  const box = slide.shapes.addTextBox("Q3 2026 business review", { left: 40, top: 30, width: 640, height: 60 });
  box.textFrame.textRange.font.size = 32;
  slide.ext.notes.textRange.text = "Open with the conclusion.";   // speaker notes (extension)
  const report = context.presentation.ext.inspect();               // layout inspection (extension)
  await context.sync();
  return report.value.summary;                                     // { slides, errors, warnings, infos }
});
```

Scripts run in an isolated environment: only ECMAScript built-ins, `PowerPoint`, `OfficeExtension`, a minimal `Office` and `console` are available, with no file or network access; pictures and other external content are passed in as Base64.

## Layout inspection `ext.inspect()` {#inspect}

`presentation.ext.inspect(options)` and `slide.ext.inspect(options)` check the document after every change made earlier in the batch; read the result after `sync()`. Each problem names the slide, the shape and how to fix it, so an AI can correct its own work.

| Rule | What it checks | Default level |
| --- | --- | --- |
| `text-overflow` | Text overflows its box (when autofit is off), with the overflow amount | error |
| `off-slide` | A shape lies wholly or partly outside the slide | warning |
| `overlap` | Two shapes with text overlap, or text covers another shape | warning |
| `empty-placeholder` | A placeholder was left empty | warning |
| `font-fallback` | A font is missing and was replaced; names the font actually used | warning |
| `low-contrast` | Text contrast against its background is too low | warning |
| `tiny-text` | Font size is below the threshold (10 pt by default) | info |
| `misalignment` | Shapes that should align are off by up to 1 pt | info |

Options: `rules` (run only these rules), `tolerance` (geometry tolerance, 0.5 pt by default) and `minFontSize` (the `tiny-text` threshold).

## Command line and MCP {#tools}

The kit runs as a command-line tool or as an MCP server for AI clients; both share the same sessions. A session holds one presentation in memory and runs scripts on it one after another.

| MCP tool | Arguments | Returns |
| --- | --- | --- |
| `open` | A `.pptx` (Base64 or path), or nothing for a new one | Session id and a summary of the document structure |
| `run` | Session id, script (JavaScript or TypeScript), timeout, files to read in | The script's return value, console output, errors (including whether changes were rolled back) and the slides changed |
| `render` | Session id, slide list, width, whether to tile into a grid | PNG previews |
| `inspect` | Session id, rule options | Layout inspection report |
| `outline` | Session id | Each slide's layout and shapes (name, type, position, text summary) |
| `save` | Session id, output location | `.pptx` or file path |
| `api_reference` | Topic (optional) | The matching part of an API reference written for AI |
| `close` | Session id | Releases the session |

The command line has four subcommands: `run` (run a script on a file and write the result), `render` (render previews), `inspect` (layout inspection) and `mcp` (start the MCP server over standard input/output or HTTP). Command names and options follow the notes of the separate release.

## Office.js standard members {#standard}

The members the kit implements, per the PowerPoint API of the Office.js preview types (`@types/office-js-preview` 1.0.737). Descriptions come from the Office.js member descriptions.

<!--@include: ./_kit-standard.md-->

## `ext` extension members {#ext}

Capabilities Office.js lacks, reached through an object's `ext` property (for example `slide.ext.notes`, `shape.ext.shadow` or `shapes.ext.addChart(…)`). Scripts that use only standard members also run in PowerPoint add-ins; scripts using `ext` run only in the kit.

<!--@include: ./_kit-ext.md-->

## Related pages

- [kit document engine](./kit.md)
- [Slide JS API reference](../reference/jsapi/presentation.md)
- [Edit documents with the JS API](./ai-editing.md)
