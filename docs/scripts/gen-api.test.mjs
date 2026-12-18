import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { main, outputDirs, parseDts, renderPages, renderRelease } from './gen-api.mjs';

const DTS = `/** Creates an editor. */
export declare function createThing(options: ThingOptions): Promise<Thing>;

/** Options. */
declare interface ThingOptions {
    name: string;
}
export { ThingOptions }
export { ThingOptions as LegacyThingOptions }

declare interface Hidden {
    id: string;
}

export declare type Thing = { hidden: Hidden };

export declare const KINDS: readonly ["a", "b"];

export declare class ThingError extends Error {
}
`;

test('收集导出、别名与未导出的辅助类型', () => {
  const parsed = parseDts(DTS);
  assert.deepEqual([...parsed.exported.keys()].sort(), ['KINDS', 'LegacyThingOptions', 'Thing', 'ThingError', 'ThingOptions', 'createThing']);
  assert.equal(parsed.exported.get('LegacyThingOptions'), 'ThingOptions');
  assert.equal(parsed.declarations.get('Hidden').kind, 'interface');
  const pages = renderPages(parsed, null);
  assert.deepEqual([...pages.documented].sort(), [...parsed.exported.keys()].sort());
  assert.match(pages.index, /### createThing\n\nCreates an editor\./);
  assert.match(pages.index, /## 类\n\n### ThingError/);
  assert.match(pages.types, /### ThingOptions\n\n别名：`LegacyThingOptions`/);
  assert.match(pages.types, /## 辅助类型[\s\S]*### Hidden/);
  assert.doesNotMatch(pages.index, /declare /);
  // frontmatter 在第一行，VitePress 才会解析它而不是当正文渲染
  assert.match(pages.index, /^---\ntitle: API 参考\n/);
  assert.match(pages.types, /^---\ntitle: 类型\n/);
});

test('导出找不到声明时失败', () => {
  assert.throws(() => parseDts('export { Missing }\n'), /找不到声明/);
});

test('版本片段：有发行信息时列出版本与编辑器版本，没有时说明本地构建', () => {
  const text = renderRelease({ version: '1.2.3', channel: 'stable',
    compat: { protocolVersion: '5', indexVersion: 3, readsIndexVersions: [1, 2, 3], downgradeFloor: '0.1.0' },
    editors: { writer: { version: '0.1.3' }, pdf: { version: '0.2.1' } } });
  assert.match(text, /\| 版本 \| `1\.2\.3` \|/);
  assert.match(text, /可读：1、2、3/);
  assert.match(text, /Writer（文稿） 编辑器 \| `0\.1\.3`/);
  assert.doesNotMatch(text, /Sheet/);
  assert.match(renderRelease(null), /本地构建/);
});

test('英文页：页面框架用英文，声明与注释照原文，导出同样齐全', () => {
  const parsed = parseDts(DTS);
  const pages = renderPages(parsed, null, 'en');
  assert.deepEqual([...pages.documented].sort(), [...parsed.exported.keys()].sort());
  assert.match(pages.index, /^---\ntitle: API reference\n/);
  assert.match(pages.types, /^---\ntitle: Types\n/);
  assert.match(pages.index, /# API reference\n\n> Generated from `public\.d\.ts`, the type declarations of `@officesdk\/officesdk-core-editor \(local build\)`/);
  assert.match(pages.index, /declarations and their comments are taken from that file as they are/);
  assert.match(pages.index, /Interfaces and type aliases are in \[Types\]\(\.\/types\.md\)\./);
  assert.match(pages.index, /### createThing\n\nCreates an editor\./);
  assert.match(pages.index, /## Functions\n\n### createThing/);
  assert.match(pages.index, /## Classes\n\n### ThingError/);
  assert.match(pages.index, /## Constants\n\n### KINDS/);
  assert.match(pages.types, /## Interfaces\n\n### ThingOptions\n\nAliases: `LegacyThingOptions`/);
  assert.match(pages.types, /## Type aliases\n\n### Thing\b/);
  assert.match(pages.types, /## Helper types\n\nThese types are not exported[\s\S]*### Hidden/);
  assert.doesNotMatch(`${pages.index}\n${pages.types}`, /[一-鿿]/);
  assert.throws(() => renderPages(parsed, null, 'fr'), /未知语言/);
});

test('英文版本片段', () => {
  const text = renderRelease({ version: '1.2.3', channel: 'stable',
    compat: { protocolVersion: '5', indexVersion: 3, readsIndexVersions: [1, 2, 3], downgradeFloor: '0.1.0' },
    editors: { writer: { version: '0.1.3' }, sheet: { version: '5.1.0' } } }, 'en');
  assert.match(text, /^\| Item \| Value \|\n\| --- \| --- \|\n\| Version \| `1\.2\.3` \|/);
  assert.match(text, /\| Work-root index version \| `3` \(readable: 1, 2, 3\) \|/);
  assert.match(text, /\| Downgrade floor \| `0\.1\.0` \|/);
  assert.match(text, /\| Writer \(Word\) editor \| `0\.1\.3` \|/);
  assert.match(text, /\| Sheet \(Excel\) editor \| `5\.1\.0` \|/);
  assert.doesNotMatch(text, /Slide|[一-鿿]/);
  assert.match(renderRelease(null, 'en'), /::: info Local build/);
});

test('命令行：中英各写出三份页面（--out 的目录名是 api 时英文写到同级 en/api）', async () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'gen-api-'));
  try {
    writeFileSync(resolve(dir, 'public.d.ts'), DTS);
    writeFileSync(resolve(dir, 'release.json'), JSON.stringify({ version: '1.2.3' }));
    await main(['--dts', resolve(dir, 'public.d.ts'), '--release', resolve(dir, 'release.json'), '--out', resolve(dir, 'api')]);
    assert.match(readFileSync(resolve(dir, 'api/index.md'), 'utf8'), /@officesdk\/officesdk-core-editor@1\.2\.3/);
    assert.match(readFileSync(resolve(dir, 'api/types.md'), 'utf8'), /### Thing\b/);
    assert.match(readFileSync(resolve(dir, 'api/_release.md'), 'utf8'), /1\.2\.3/);
    assert.match(readFileSync(resolve(dir, 'en/api/index.md'), 'utf8'), /^---\ntitle: API reference\n[\s\S]*@officesdk\/officesdk-core-editor@1\.2\.3/);
    assert.match(readFileSync(resolve(dir, 'en/api/types.md'), 'utf8'), /### Thing\b/);
    assert.match(readFileSync(resolve(dir, 'en/api/_release.md'), 'utf8'), /\| Version \| `1\.2\.3` \|/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('命令行：--out-en 指定英文目录；--out 目录名不是 api 又没有 --out-en 时报错且不写文件', async () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'gen-api-'));
  try {
    writeFileSync(resolve(dir, 'public.d.ts'), DTS);
    await main(['--dts', resolve(dir, 'public.d.ts'), '--out', resolve(dir, 'zh-out'), '--out-en', resolve(dir, 'en-out')]);
    assert.match(readFileSync(resolve(dir, 'zh-out/index.md'), 'utf8'), /title: API 参考/);
    assert.match(readFileSync(resolve(dir, 'en-out/index.md'), 'utf8'), /title: API reference/);
    await assert.rejects(main(['--dts', resolve(dir, 'public.d.ts'), '--out', resolve(dir, 'other')]), /用 --out-en 指定/);
    assert.equal(existsSync(resolve(dir, 'other')), false);
    assert.throws(() => outputDirs(['--out', resolve(dir, 'x'), '--out-en', resolve(dir, 'x')]), /不能是同一个目录/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('不传 --out 时写到站点的 api/ 与 en/api/', () => {
  const dirs = outputDirs([]);
  assert.match(dirs.zh, /[\\/]website[\\/]api$/);
  assert.match(dirs.en, /[\\/]website[\\/]en[\\/]api$/);
});

test('JSDoc 正文里代码外的 < 转义（"<field> N" 曾让 VitePress 报未闭合标签）；行内代码、链接、已转义的 \\< 与声明代码块原样', () => {
  const dts = [
    '/**',
    ' * Name falls back to the smallest free "<field> N"; a < b. Generic `Map<K, V>` and ``a<b`` stay.',
    ' * See <https://example.com/x> and \\<raw>.',
    ' * @param name a `<T>` or <U>',
    ' */',
    'export declare function pick(name: string): Array<string>;',
    '',
  ].join('\n');
  for (const lang of ['zh', 'en']) {
    const { index } = renderPages(parseDts(dts), null, lang);
    assert.match(index, /smallest free "&lt;field> N"; a &lt; b\. Generic `Map<K, V>` and ``a<b`` stay\./);
    assert.match(index, /See \[https:\/\/example\.com\/x\]\(https:\/\/example\.com\/x\) and \\<raw>\./);
    assert.match(index, /- `@param` a `<T>` or &lt;U>/);
    assert.match(index, /```ts\nfunction pick\(name: string\): Array<string>;\n```/, '声明代码块不转义');
    assert.doesNotMatch(index.replace(/```ts[\s\S]*?```/g, '').replace(/(`+)[^`\n]*?\1/g, '').replace(/<!--.*?-->/g, ''), /(^|[^\\])<[A-Za-z]/, '代码外不剩 HTML 标签');
  }
});
