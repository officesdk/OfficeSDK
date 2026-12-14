# Quick start

OfficeSDK has three parts. They share one version number and must be used together (see the [Overview](./overview.md) for the big picture):

| Part | Form | Where it runs | What it does |
| --- | --- | --- | --- |
| editor (page package `@officesdk/officesdk-core-editor`) | npm package | A WebView page in your app | Loads the editor resources, creates the editor and hands the user's edits to the host as changes |
| runtime | One archive per platform | A local process shipped with your app | Opens files, receives changes, saves and exports files |
| kit | Inside the runtime package for now | Called by the runtime | Conversion and rendering; see [kit document engine](./kit.md) |

The page does not connect to the runtime directly. The host app (the host below) relays between them: page → host → runtime.

## 1. Install the page package

```sh
npm install @officesdk/officesdk-core-editor
# pre-releases are under the next tag
npm install @officesdk/officesdk-core-editor@next
```

Requires Node.js 20.19 or later (only at build time).

## 2. Get the runtime of the same version

The page package includes the `offline-kit` command (the "kit" in the command name means the runtime package). It downloads the runtime for the platforms you choose, matching the package version:

```sh
npx offline-kit fetch --target aarch64-apple-darwin,x86_64-pc-windows-msvc --out vendor/kit
```

You can also download it from GitHub Releases; see [Install and start the runtime](./install-kit.md).

## 3. Start the runtime

The host starts the runtime process and passes it a writable work directory:

```sh
offline-kit-runtime serve --work <writable directory>
```

The host can send commands only after the runtime writes its first frame `{"ready":true,...}` to standard output.

## 4. Create an editor in the page

The page first loads the resource catalog `catalog.json` (published in the npm package under `dist/resources/` and served to the page by the host at a controlled address), then creates the editor. This example opens a document read-only:

```ts
import { createOfflineEditor, parseResourceCatalog } from "@officesdk/officesdk-core-editor";

const baseUrl = "app-resources://officesdk/";          // resource address provided by the host
const catalog = parseResourceCatalog(await (await fetch(new URL("catalog.json", baseUrl))).json());

const editor = await createOfflineEditor({
  container: document.getElementById("editor")!,
  suite: "document",            // document | presentation | sheet | pdf
  mode: "readonly",
  content,                      // the content the host got from the runtime's open response
  language: "zh-CN",
  direction: "ltr",
  resources: {
    baseUrl,
    catalog,
    // runtime libraries shared by Writer, Slide and PDF, loaded in this order
    runtimeScripts: ["shared/react.js", "shared/react-dom.js", "shared/react-aliases.js"],
  },
  fontProvider,                 // system font catalog and font reading provided by the host
});

editor.on("stateChange", (state) => console.log(state.stage));
await editor.start();
```

In edit mode the page must also hand its changes to the host; see [Open, edit and save](./open-edit-save.md). The options of each editor are in [Common options](../editors/index.md).

### Loading without a bundler: the single-file page package

When the page loads the package with `import` directly in the WebView, without a bundler, there are two ways to do it, with exactly the same exports:

- Single file: `dist/bundle/offline-editor.js` (package subpath `@officesdk/officesdk-core-editor/bundle/offline-editor.js`), a self-contained ES module. The host only needs to serve this one file to the page at a controlled address:

  ```ts
  const { createOfflineEditor, parseResourceCatalog } = await import("app-resources://officesdk/editor/offline-editor.js");
  ```

- Folder: the whole `dist/esm/` folder, with the entry `dist/esm/index.js`. Its modules import each other by relative paths, so no bundler is needed either.

Neither way imports any other package; the editor resources are still loaded from `dist/resources/` according to `catalog.json`. The digest of the single-file package is recorded in `editor.bundle` of each version's `kit-manifest.json`, so a host that downloads it itself can verify it.

## Next steps

- [Overview](./overview.md)
- [Install and start the runtime](./install-kit.md)
- [Open, edit and save](./open-edit-save.md)
- [Edit documents with the JS API](./ai-editing.md)
- [Runtime reference](../reference/runtime.md)
- [Editor options](../editors/index.md)
- [Versioning and compatibility](../reference/versioning.md)
