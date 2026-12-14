import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  cell, checkSheetAgainstDts, describe, includesOf, interfaceMembers, loadData, main, renderAll, renderDifferences, renderEditorModule,
  renderEditorSummary, renderKitCompare, renderSheetModule, unknownExampleMembers, versionMismatch,
} from './gen-jsapi.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const terms = {
  text: { zh: '文字', en: 'Text' }, insertHtml: { zh: '插入 HTML', en: 'Inserts HTML' }, style: { zh: '样式名', en: 'Style name' },
  get: { zh: '读取', en: 'Gets' }, addWorksheet: { zh: '新增工作表', en: 'Adds a worksheet' }, 'worksheet.rename': { zh: '重命名工作表', en: 'Renames it' },
  rename: { zh: '泛用', en: 'generic' },
};
const writer = { suite: 'writer', namespace: 'Word', modules: [{ id: 'text', title: { zh: '正文', en: 'Body' }, classes: [{ name: 'Body', members: [
  { name: 'text', kind: 'property', type: 'string', access: 'r', status: 'readonly', en: '' },
  { name: 'style', kind: 'property', type: '"A" | "B"', access: 'rw', status: 'supported', en: 'Specifies the style.' },
  { name: 'insertHtml', kind: 'method', type: '(html: string) => Range', access: '-', status: 'unsupported', en: '' },
] }] }] };

test('成员表：状态、读写、竖线转义、英文优先用声明里的说明', () => {
  const zh = renderEditorModule(writer.modules[0], terms, 'zh', 'Word');
  assert.match(zh, /### Word\.Body \{#word-body\}/);
  assert.match(zh, /\| `text` \| 属性 \| `string` \| 只读 \| 只读 \| 文字 \|/);
  assert.match(zh, /`"A" \\\| "B"` \| 读写 \| 已支持 \| 样式名/);
  assert.match(zh, /\| `insertHtml` \| 方法 \| `\(html: string\) => Range` \| — \| 暂不支持 \| 插入 HTML \|/);
  const en = renderEditorModule(writer.modules[0], terms, 'en', 'Word');
  assert.match(en, /Read-only \| Text \|/);
  assert.match(en, /Supported \| Specifies the style\. \|/);
  assert.match(en, /Not supported \| Inserts HTML \|/);
  assert.equal(cell('a|b\nc'), 'a\\|b c');
});

test('说明缺字典项时失败；「对象.成员」覆盖优先', () => {
  assert.throws(() => describe({}, 'Body', { name: 'nope', en: '' }, 'zh'), /说明字典缺 nope/);
  assert.equal(describe(terms, 'worksheet', { name: 'rename', en: 'The write operations below…' }, 'en'), 'Renames it');
});

test('汇总表按模块统计并链接到模块锚点', () => {
  const summary = renderEditorSummary(writer, 'zh');
  assert.match(summary, /\| \[正文\]\(#text\) \| 1 \| 3 \| 1 \| 1 \| 1 \|/);
  assert.match(summary, /\| \*\*合计\*\* \|  \| 3 \| 1 \| 1 \| 1 \|/);
});

test('表格：写入成员注明只读页面拒绝，暂不支持如实显示', () => {
  const module = { id: 'workbook', objects: [{ name: 'workbook', iface: 'OfflineSheetWorkbook', members: [
    { name: 'addWorksheet', kind: 'method', type: '(name?: string) => void', access: '-', write: true, status: 'supported', en: '' },
    { name: 'get', kind: 'method', type: '() => string', access: '-', write: false, status: 'unsupported', en: '' },
  ] }] };
  const zh = renderSheetModule(module, terms, 'zh');
  assert.match(zh, /新增工作表（只读页面拒绝）/);
  assert.match(zh, /\| `get` \| 方法 \| `\(\) => string` \| — \| 暂不支持 \| 读取 \|/);
  assert.match(zh, /href="\.\.\/\.\.\/api\/types#offlinesheetworkbook"/);
  const en = renderSheetModule(module, terms, 'en');
  assert.match(en, /Adds a worksheet \(refused on a read-only page\)/);
  // 英文片段在 en/reference/jsapi/ 下被 include，链到英文 API 参考 /en/api/types，不能多退一级回到中文页
  assert.match(en, /Type: <a href="\.\.\/\.\.\/api\/types#offlinesheetworkbook">OfflineSheetWorkbook<\/a>/);
});

test('幻灯片差异与 kit 对照', () => {
  const presentation = { modules: [{ classes: [{ name: 'Slide', members: [{ status: 'supported' }, { status: 'unsupported' }] }] }],
    differences: [{ className: 'Slide', member: 'type', change: 'relaxed', officeJs: 'type: PowerPoint.T | "A"', sdk: 'type: string' }] };
  assert.match(renderDifferences(presentation, 'zh'), /\| `Slide\.type` \| 类型放宽 \| `type: PowerPoint\.T \\\| "A"` \| `type: string` \|/);
  const kit = { classes: [
    { name: 'Slide', ext: false, members: [{ name: 'a', ext: false }, { name: 'ext', ext: true }] },
    { name: 'Shape', ext: false, members: [{ name: 'b', ext: false }] },
    { name: 'SlideExt', ext: true, members: [{ name: 'notes', ext: true }, { name: 'transition', ext: true }] },
  ] };
  const compare = renderKitCompare(kit, presentation, 'zh');
  assert.match(compare, /\| `Shape` \| — \| 1 \| — \|/);
  assert.match(compare, /\| `Slide` \| 1 \| 1 \| 1 \|/);
  assert.match(compare, /\| 扩展类（1 个） \| — \| — \| 2 \|/);
  assert.match(compare, /\| \*\*合计\*\* \| 1 \| 2 \| 3 \|/);
});

test('版本不一致时返回当前版本，一致或没有来源时返回 null', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'gen-jsapi-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const meta = { editors: { writer: '1', presentation: '2', sheet: '3' } };
  const file = join(dir, 'release.json');
  writeFileSync(file, JSON.stringify({ editors: { writer: { version: '1' }, presentation: { version: '2' }, sheet: { version: '3' }, pdf: { version: '9' } } }));
  assert.equal(versionMismatch(meta, { releasePublic: file }), null);
  writeFileSync(file, JSON.stringify({ editors: { writer: { version: '1' }, presentation: { version: '2.1' }, sheet: { version: '3' } } }));
  assert.deepEqual(versionMismatch(meta, { releasePublic: file }), { writer: '1', presentation: '2.1', sheet: '3' });
  assert.equal(versionMismatch(meta, { releasePublic: join(dir, 'none.json') }), null);
  const data = loadData(resolve(SITE, 'jsapi-src'));
  assert.match(renderAll(data, { current: { writer: 'x', presentation: 'y', sheet: 'z' } })['reference/jsapi/_version.md'], /::: warning 版本提示/);
  assert.doesNotMatch(renderAll(data)['en/reference/jsapi/_version.md'], /warning/);
});

test('表格成员与 public.d.ts 一致性检查', () => {
  const dts = `export declare interface OfflineSheetApi {
    readonly workbook: OfflineSheetWorkbook;
    readonly text: {
        get(range?: X): Partial<{
            bold: boolean;
        }>;
    };
}
export declare interface OfflineSheetWorkbook {
    getWorksheets(): OfflineSheetWorksheet[];
    /** doc */
    addWorksheet(name?: string, index?: number): void;
}`;
  assert.deepEqual([...interfaceMembers(dts, 'OfflineSheetWorkbook')].sort(), ['addWorksheet', 'getWorksheets']);
  assert.deepEqual([...interfaceMembers(dts, 'OfflineSheetApi')].sort(), ['text', 'workbook']);
  const sheet = { modules: [{ objects: [
    { name: 'workbook', iface: 'OfflineSheetWorkbook', members: [{ name: 'addWorksheet' }, { name: 'removeWorksheet' }] },
    { name: 'editor.api.sheet.text', iface: null, members: [{ name: 'get' }, { name: 'apply' }] },
  ] }] };
  assert.deepEqual(checkSheetAgainstDts(sheet, dts), ['OfflineSheetWorkbook.removeWorksheet', 'OfflineSheetApi.text.apply']);
});

test('示例成员检查与 include 解析', () => {
  const md = '```ts\nconst body = context.document.body;\nbody.insertHtml("<b>.x</b>");\nbody.load("text");\nbody.secretThing();\nconsole.log(items.length);\n```\n<!--@include: ./_writer-text.md-->';
  const suite = { modules: [{ classes: [{ members: [{ name: 'body' }, { name: 'document' }, { name: 'insertHtml' }] }] }] };
  assert.deepEqual(unknownExampleMembers(md, suite), ['secretThing']);
  assert.deepEqual(includesOf(md), ['_writer-text.md']);
});

test('真实数据：全部片段可生成，页面引用的片段都存在', () => {
  const files = renderAll(loadData(resolve(SITE, 'jsapi-src')));
  for (const lang of ['', 'en/']) {
    for (const name of ['_writer-summary.md', '_writer-text.md', '_presentation-shapes.md', '_presentation-differences.md', '_sheet-range.md', '_sheet-excel.md', '_version.md']) {
      assert.ok(files[`${lang}reference/jsapi/${name}`], `${lang}${name}`);
    }
    for (const name of ['_kit-standard.md', '_kit-ext.md', '_kit-compare.md']) assert.ok(files[`${lang}guide/${name}`]);
  }
  assert.match(files['reference/jsapi/_sheet-cell.md'], /\| `get` \| 方法 \|.*\| 暂不支持 \|/);
  for (const text of Object.values(files)) assert.doesNotMatch(text, /\[object Object\]|\| undefined \|/);
  void readFileSync;
});

test('--dts 指定表格比对用的 public.d.ts：文件不存在时失败', async () => {
  await assert.rejects(main(['--check', '--dts', join(tmpdir(), 'no-such-public.d.ts')]), /--dts 指定的 public\.d\.ts 不存在/);
});

// ---- 按类型声明生成的数据（meta.basis === 'types'，成员状态 declared）与源码核对数据的输出不变 ----

/** 片段的指纹：按路径排序拼接后取 sha256。 */
function digest(files) {
  const hash = createHash('sha256');
  for (const path of Object.keys(files).sort()) hash.update(`${path}\n${files[path]}\n`);
  return hash.digest('hex');
}

/**
 * 加入 declared / basis 支持之前的 renderAll 对提交的 jsapi-src（0.3.0-rc.9 的数据，6 个文件的指纹 input）算出的输出指纹
 * （不带 current、带 current）。
 */
const BEFORE = {
  input: '9afa6e8707520839c65b706e88223620bcfa30abaa2427ce1270ad8aad313012',
  plain: '2558ec7fee5ea81021ae9fa7a024d048bb7746c11555d2f3b75a78f7900f8a33',
  current: 'a20af054eec06131e706e415e60e7a808d208a866e2c54151ac80d15a00d7a4b',
};

test('没有 basis、没有 declared 成员的数据（提交的 jsapi-src）输出与加入未核对状态之前逐字节相同', () => {
  const src = resolve(SITE, 'jsapi-src');
  const data = loadData(src);
  assert.equal(data.meta.basis, undefined);
  const plain = renderAll(data);
  const current = renderAll(data, { current: { writer: '9.9.9', presentation: '8.8.8', sheet: '7.7.7' } });
  // 输出指纹只对那一份输入成立：数据重新抽取后（输入指纹变了）不比，其余断言照跑。
  const input = createHash('sha256');
  for (const name of ['kit-powerpoint.json', 'meta.json', 'presentation.json', 'sheet.json', 'terms.json', 'writer.json']) input.update(readFileSync(resolve(src, name)));
  if (input.digest('hex') === BEFORE.input) {
    assert.equal(digest(plain), BEFORE.plain);
    assert.equal(digest(current), BEFORE.current);
  }
  for (const text of Object.values(plain)) assert.doesNotMatch(text, /未核对|Not verified|已声明|declared/);
  const { writer: w, presentation: p, sheet: s } = data.meta.editors;
  assert.equal(plain['reference/jsapi/_version.md'], `成员表依据 Writer ${w}、Slide ${p}、Sheet ${s} 整理。\n`);
});

/** 固定的小数据集（没有 basis、没有 declared）：覆盖成员表、概览、表格、Excel 对照、差异、kit 与版本说明的全部渲染分支。 */
const LOCK_FIXTURE = () => ({
  writer: { suite: 'writer', namespace: 'Word', modules: [
    { id: 'document', title: { zh: '文档', en: 'Document' }, classes: [{ name: 'Document', members: [
      { name: 'body', kind: 'property', type: 'Body', access: 'r', status: 'supported', en: 'Gets the body.' },
      { name: 'onChanged', kind: 'event', type: 'EventHandlers<Args>', access: '-', status: 'readonly', en: '' },
    ] }] },
    { id: 'text', title: { zh: '正文', en: 'Body' }, classes: [
      { name: 'Body', members: [
        { name: 'text', kind: 'property', type: 'string', access: 'r', status: 'readonly', en: '' },
        { name: 'style', kind: 'property', type: '"A" | "B"', access: 'rw', status: 'supported', en: 'Specifies the style.' },
        { name: 'insertHtml', kind: 'method', type: '(html: string) => Range', access: '-', status: 'unsupported', en: '' },
      ] },
      { name: 'ParagraphCollection', members: [{ name: 'items', kind: 'collection', type: 'Paragraph[]', access: 'r', status: 'supported', en: '' }] },
    ] },
  ] },
  presentation: { suite: 'presentation', namespace: 'PowerPoint', modules: [
    { id: 'slides', title: { zh: '幻灯片', en: 'Slides' }, classes: [{ name: 'Slide', members: [
      { name: 'delete', kind: 'method', type: '() => void', access: '-', status: 'supported', en: 'Deletes the slide.' },
      { name: 'layout', kind: 'property', type: 'SlideLayout', access: 'r', status: 'unsupported', en: '' },
    ] }] },
  ], differences: [{ className: 'Slide', member: 'layout', change: 'relaxed', officeJs: 'layout: PowerPoint.SlideLayout | null', sdk: 'readonly layout: unknown' },
    { className: 'Slide', member: 'delete', change: 'changed', officeJs: 'delete(): void', sdk: 'delete(): Promise<void>' }] },
  sheet: { suite: 'sheet', modules: [
    { id: 'workbook', title: { zh: '工作簿', en: 'Workbook' }, objects: [{ name: 'workbook', iface: 'OfflineSheetWorkbook', members: [
      { name: 'addWorksheet', kind: 'method', type: '(name?: string) => void', access: '-', write: true, status: 'supported', en: '' },
      { name: 'name', kind: 'property', type: 'string', access: 'r', write: false, status: 'readonly', en: 'The name.' },
    ] }] },
    { id: 'cell', title: { zh: '单元格', en: 'Cells' }, objects: [{ name: 'editor.api.sheet.text', iface: null, members: [
      { name: 'get', kind: 'method', type: '() => string', access: '-', write: false, status: 'unsupported', en: '' },
    ] }] },
  ], excel: [{ excel: 'Excel.Workbook.worksheets.add', kind: 'method', sdk: ['workbook.addWorksheet'] },
    { excel: 'Excel.Range.text', kind: 'property', sdk: ['editor.api.sheet.text.get', 'workbook.name'] }] },
  kit: { suite: 'kit-powerpoint', classes: [
    { name: 'Slide', ext: false, members: [{ name: 'delete', kind: 'method', ext: false, signature: 'delete(): void' },
      { name: 'notes', kind: 'property', ext: true, signature: 'readonly notes: Notes' }] },
    { name: 'Shape', ext: false, members: [{ name: 'name', kind: 'property', ext: false, signature: 'name: string' }] },
    { name: 'SlideExt', ext: true, members: [{ name: 'transition', kind: 'property', ext: true, signature: 'transition: string' }] },
  ] },
  terms: {
    body: { zh: '正文', en: 'Body' }, onChanged: { zh: '内容变化事件', en: 'Content changed' }, text: { zh: '文字', en: 'Text' },
    style: { zh: '样式名', en: 'Style name' }, insertHtml: { zh: '插入 HTML', en: 'Inserts HTML' }, items: { zh: '集合里的对象', en: 'Items' },
    delete: { zh: '删除', en: 'Deletes' }, layout: { zh: '版式', en: 'Layout' }, addWorksheet: { zh: '新增工作表', en: 'Adds a worksheet' },
    name: { zh: '名称', en: 'Name' }, get: { zh: '读取', en: 'Gets' }, notes: { zh: '备注', en: 'Notes' }, transition: { zh: '切换效果', en: 'Transition' },
    'Shape.name': { zh: '形状名称', en: 'Shape name' },
  },
  meta: { editorPackage: '1.0.0', editors: { writer: '1.1.0', presentation: '1.2.0', sheet: '1.3.0' }, officeJsTypes: '1.0.737' },
});

/** 加入 declared / basis 支持之前的 renderAll（670a8c6 的 gen-jsapi.mjs）对 LOCK_FIXTURE 渲染的 26 个片段的指纹（不带 current、带 current）。 */
const LOCK_DIGESTS = {
  plain: 'edbe45807793904cde16cda4156337df42ec922c35b1f0620623d2098a86470b',
  current: '1db2bd3e5a4e016ab7c1c95e900a82831334e3f6b2f077f0c046371f39638a37',
};

test('固定数据集（没有 basis、没有 declared）的渲染与加入未核对状态之前逐字节相同（不依赖提交的数据）', () => {
  const plain = renderAll(LOCK_FIXTURE());
  const current = renderAll(LOCK_FIXTURE(), { current: { writer: '2.1.0', presentation: '1.2.0', sheet: '2.3.0' } });
  assert.equal(Object.keys(plain).length, 26);
  assert.equal(digest(plain), LOCK_DIGESTS.plain);
  assert.equal(digest(current), LOCK_DIGESTS.current);
  // 几个片段的原文（同样取自改动前的输出），指纹不符时便于看出差在哪里。
  assert.equal(plain['reference/jsapi/_writer-summary.md'], [
    '| 模块 | 对象 | 成员 | 已支持 | 只读 | 暂不支持 |', '| --- | --- | --- | --- | --- | --- |', '| [文档](#document) | 1 | 2 | 1 | 1 | 0 |',
    '| [正文](#text) | 2 | 4 | 2 | 1 | 1 |', '| **合计** |  | 6 | 3 | 2 | 1 |', ''].join('\n'));
  assert.equal(plain['reference/jsapi/_sheet-excel.md'], ['| Excel 成员 | 种类 | 本 SDK 对应成员 |', '| --- | --- | --- |',
    '| `Excel.Workbook.worksheets.add` | 方法 | `workbook.addWorksheet` |', '| `Excel.Range.text` | 属性 | `editor.api.sheet.text.get`、`workbook.name` |', ''].join('\n'));
  assert.equal(plain['reference/jsapi/_version.md'], '成员表依据 Writer 1.1.0、Slide 1.2.0、Sheet 1.3.0 整理。\n');
  assert.equal(plain['en/guide/_kit-compare.md'], ['| Class | editor Slide JS API (supported) | kit standard members | kit extensions |', '| --- | --- | --- | --- |',
    '| `Shape` | — | 1 | — |', '| `Slide` | 1 | 1 | 1 |', '| Extension classes (1) | — | — | 1 |', '| **Total** | 1 | 2 | 2 |', ''].join('\n'));
  assert.equal(current['en/reference/jsapi/_version.md'], '::: warning Version note\nThe member tables were compiled for Writer 1.1.0, Slide 1.2.0, Sheet 1.3.0; '
    + 'the current version is Writer 2.1.0, Slide 1.2.0, Sheet 2.3.0. A few members may differ; actual behavior prevails.\n:::\n');
});

/** 把一份数据改成按类型声明生成的样子：所有成员 declared、Excel 对照为空、meta.basis = types。 */
function typesData(data) {
  const declareAll = members => members.map(m => ({ ...m, status: 'declared' }));
  const declare = suite => ({ ...suite, modules: suite.modules.map(module => ({ ...module,
    ...(module.classes ? { classes: module.classes.map(c => ({ ...c, members: declareAll(c.members) })) } : {}),
    ...(module.objects ? { objects: module.objects.map(o => ({ ...o, members: declareAll(o.members) })) } : {}) })) });
  return { ...data, writer: declare(data.writer), presentation: declare(data.presentation), sheet: { ...declare(data.sheet), excel: [] },
    meta: { ...data.meta, basis: 'types' } };
}

test('declared 成员：中文「未核对」、英文 Not verified；概览表多一列「未核对」', () => {
  const declaredWriter = { ...writer, modules: [{ ...writer.modules[0],
    classes: [{ name: 'Body', members: writer.modules[0].classes[0].members.map(m => ({ ...m, status: 'declared' })) }] }] };
  assert.match(renderEditorModule(declaredWriter.modules[0], terms, 'zh', 'Word'), /\| `text` \| 属性 \| `string` \| 只读 \| 未核对 \| 文字 \|/);
  assert.match(renderEditorModule(declaredWriter.modules[0], terms, 'en', 'Word'), /\| Read \| Not verified \| Text \|/);
  const summary = renderEditorSummary(declaredWriter, 'zh');
  assert.match(summary, /^\| 模块 \| 对象 \| 成员 \| 已支持 \| 只读 \| 暂不支持 \| 未核对 \|$/m);
  assert.match(summary, /\| \[正文\]\(#text\) \| 1 \| 3 \| 0 \| 0 \| 0 \| 3 \|/);
  assert.match(summary, /\| \*\*合计\*\* \|  \| 3 \| 0 \| 0 \| 0 \| 3 \|/);
  assert.match(renderEditorSummary(declaredWriter, 'en'), /\| Not verified \|$/m);
  assert.doesNotMatch(renderEditorSummary(writer, 'zh'), /未核对/, '没有 declared 时不加列');
  assert.throws(() => renderEditorSummary({ modules: [{ id: 'x', title: { zh: 'x' }, classes: [{ name: 'X', members: [{ name: 'a', status: 'maybe' }] }] }] }, 'zh'),
    /状态不认识：maybe/);
});

test('basis === types：版本说明换成未核对说明（仍写出编辑器版本），kit 对照按已声明计，Excel 对照只写一句说明', () => {
  const data = typesData(loadData(resolve(SITE, 'jsapi-src')));
  const files = renderAll(data);
  const { writer: w, presentation: p, sheet: s } = data.meta.editors;
  const zh = files['reference/jsapi/_version.md'];
  assert.match(zh, /^::: info 未核对\n/);
  assert.ok(zh.includes(`按页面整合包（Writer ${w}、Slide ${p}、Sheet ${s}）的类型声明生成，未经源码逐个核对`), zh);
  assert.match(zh, /状态一律为「未核对」/);
  assert.match(zh, /包括经过核对的成员表不列出的运行时与扩展成员/);
  assert.match(zh, /暂用类型声明里的英文说明/);
  const en = files['en/reference/jsapi/_version.md'];
  assert.match(en, /^::: info Not verified\n/);
  assert.ok(en.includes(`type declarations of the page package (Writer ${w}, Slide ${p}, Sheet ${s})`), en);
  assert.match(en, /including runtime and extension members/);
  assert.equal(files['reference/jsapi/_sheet-excel.md'], '本版本的成员表未经源码核对，暂不列出 Excel 成员的对应关系。\n');
  assert.match(files['en/reference/jsapi/_sheet-excel.md'], /not been verified, so the mapping to Excel members is not listed/);
  const kit = files['guide/_kit-compare.md'];
  assert.match(kit, /^\| 类 \| editor Slide JS API（已声明，未核对） \| kit 标准成员 \| kit 扩展成员 \|$/m);
  assert.doesNotMatch(kit, /（已支持）/);
  assert.match(files['en/guide/_kit-compare.md'], /editor Slide JS API \(declared, not verified\)/);
  assert.match(files['reference/jsapi/_writer-summary.md'], /\| 未核对 \|$/m);
  assert.match(renderAll(data, { current: { writer: 'x', presentation: 'y', sheet: 'z' } })['reference/jsapi/_version.md'], /当前版本是 Writer x、Slide y、Sheet z/);
  for (const text of Object.values(files)) assert.doesNotMatch(text, /\[object Object\]|\| undefined \||NaN/);
});
