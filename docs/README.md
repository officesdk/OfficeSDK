# OfficeSDK documentation

Source of the OfficeSDK documentation site (<https://officesdk.github.io/OfficeSDK/>). The site uses [VitePress](https://vitepress.dev/) and is published to GitHub Pages.

本目录是门面仓库 `officesdk/OfficeSDK` 的 `docs/`，是 OfficeSDK 文档站的源文件，由 OfficeSDK 的发版流程按版本同步，请不要直接在这里修改；问题和建议请提交 issue。

## Build locally

```sh
cd docs
npm ci
npm run build      # generates the API reference from api-src/, checks the guide examples and builds the site
npm run preview
```

- `api-src/public.d.ts`: type declarations of `@officesdk/officesdk-core-editor` for this version; `scripts/gen-api.mjs` turns them into `api/*.md` (Chinese) and `en/api/*.md` (English).
- `scripts/check-examples.mjs` type-checks the TypeScript examples of the JS API guide (`guide/ai-editing.md`, `en/guide/ai-editing.md`) against the same declarations; `npm run build` runs it after the API reference, and `npm test` covers it.
- `api-src/release-public.json`: version information shown on the versioning page.
- `jsapi-src/*.json`: member data of the JS API reference (Writer, Slide, Sheet) and of the kit PowerPoint Office.js reference; `scripts/gen-jsapi.mjs` turns them into the member tables (`_*.md` files included by the reference pages) and checks the Sheet members against `public.d.ts`. `npm run build` runs it before the example check, and `npm test` covers it.

## License

The OfficeSDK editor and runtime are closed-source commercial software. See [OfficeSDK EULA](https://officesdk.com/legal/eula).
