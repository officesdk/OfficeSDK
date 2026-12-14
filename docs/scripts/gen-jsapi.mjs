#!/usr/bin/env node
// 由 jsapi-src/ 的数据生成 JS API 参考页里引用的成员表片段（构建步骤，`npm run build` / `npm run dev` 会跑它）。
//
//   node scripts/gen-jsapi.mjs [--src <jsapi-src 目录>] [--dts <public.d.ts>] [--check]
//
// 输出（文件名以 _ 开头，不单独成页，由页面用 <!--@include: ./_xxx.md--> 引入）：
//   reference/jsapi/_<套件>-<模块>.md、_<套件>-summary.md、_presentation-differences.md、_sheet-excel.md、_version.md、
//   guide/_kit-*.md；英文版写到 en/ 下的同名位置。
// 自检：
//   - 表格页列出的包装层成员必须都在 public.d.ts 对应接口里（--dts 指定；否则顺序同 gen-api：api-src/public.d.ts →
//     ../packages/editor/dist/esm/public.d.ts；都没有时跳过并提示）。
//   - 页面里的 include 都要有对应的生成文件；文稿 / 幻灯片示例里用到的成员都要在数据里。
//   - 成员表数据依据的编辑器版本与当前版本（api-src/release-public.json，源码仓库里是 ../editors.lock.json）不一致时，页面顶部加提示、打印警告，不失败。
//   - 源码仓库里（存在 ../scripts/release/docs-check.mjs）生成结果再过一遍对外文档检查，命中即失败。
// 按类型声明生成的数据（meta.basis === 'types'，公开构建拿不到同版本源码核对数据时由 jsapi-verify --types-only 生成）：成员状态是
// declared（「未核对」），_version.md 换成未核对说明，概览表多一列「未核对」，kit 对照的 editor 列按已声明计，_sheet-excel.md 只写一句说明。
// 没有 basis、没有 declared 成员的数据（源码核对数据）输出与以前逐字节相同。
// --check：生成到临时目录做上述检查，不改动站点文件。零依赖（只用 Node 内置模块）。
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOCS_CHECK = resolve(SITE, '../scripts/release/docs-check.mjs');
export const SUITES = ['writer', 'presentation', 'sheet'];

const L = {
  zh: {
    member: '成员', kind: '种类', type: '类型', access: '读写', status: '状态', description: '说明', signature: '签名',
    kinds: { property: '属性', method: '方法', collection: '集合', event: '事件' },
    statuses: { supported: '已支持', readonly: '只读', unsupported: '暂不支持', declared: '未核对' },
    accesses: { r: '只读', rw: '读写', '-': '—' },
    writeNote: '只读页面拒绝',
    module: '模块', objects: '对象', members: '成员', object: '对象',
    excel: 'Excel 成员', sdk: '本 SDK 对应成员', group: '分组',
    officeJs: 'Office.js 声明', thisSdk: '本 SDK 声明', change: '差异', relaxed: '类型放宽', changed: '签名不同',
    cls: '类', editorCount: 'editor Slide JS API（已支持）', kitStandard: 'kit 标准成员', kitExt: 'kit 扩展成员',
    editorDeclared: 'editor Slide JS API（已声明，未核对）',
    total: '合计', ext: '扩展',
    version: (meta, current) => current
      ? `::: warning 版本提示\n成员表依据 ${editors(meta, 'zh')} 整理；当前版本是 ${editors(current, 'zh')}，个别成员可能有出入，以实际行为为准。\n:::\n`
      : `成员表依据 ${editors(meta, 'zh')} 整理。\n`,
    typesVersion: (meta, current) => [
      '::: info 未核对',
      `本版本的成员表按页面整合包（${editors(meta, 'zh')}）的类型声明生成，未经源码逐个核对：状态一律为「未核对」，只表示类型里有这个成员，`
        + '不代表已经实现，以实际行为为准。类型里声明的成员都会列出，包括经过核对的成员表不列出的运行时与扩展成员；说明字典里还没有的成员暂用类型声明里的英文说明。',
      ...(current ? ['', `当前版本是 ${editors(current, 'zh')}，个别成员可能有出入。`] : []),
      ':::', '',
    ].join('\n'),
    sheetExcelTypes: '本版本的成员表未经源码核对，暂不列出 Excel 成员的对应关系。\n',
  },
  en: {
    member: 'Member', kind: 'Kind', type: 'Type', access: 'Access', status: 'Status', description: 'Description', signature: 'Signature',
    kinds: { property: 'Property', method: 'Method', collection: 'Collection', event: 'Event' },
    statuses: { supported: 'Supported', readonly: 'Read-only', unsupported: 'Not supported', declared: 'Not verified' },
    accesses: { r: 'Read', rw: 'Read/write', '-': '—' },
    writeNote: 'refused on a read-only page',
    module: 'Module', objects: 'Objects', members: 'Members', object: 'Object',
    excel: 'Excel member', sdk: 'Member in this SDK', group: 'Group',
    officeJs: 'Office.js declaration', thisSdk: 'This SDK', change: 'Difference', relaxed: 'Type relaxed', changed: 'Signature differs',
    cls: 'Class', editorCount: 'editor Slide JS API (supported)', kitStandard: 'kit standard members', kitExt: 'kit extensions',
    editorDeclared: 'editor Slide JS API (declared, not verified)',
    total: 'Total', ext: 'Extension',
    version: (meta, current) => current
      ? `::: warning Version note\nThe member tables were compiled for ${editors(meta)}; the current version is ${editors(current)}. A few members may differ; actual behavior prevails.\n:::\n`
      : `The member tables were compiled for ${editors(meta)}.\n`,
    typesVersion: (meta, current) => [
      '::: info Not verified',
      `The member tables for this version were generated from the type declarations of the page package (${editors(meta)}) and have not been `
        + 'verified member by member against the editor implementation: every status is "Not verified", which only means the member is declared '
        + 'in the types, not that it is implemented; actual behavior prevails. Every declared member is listed, including runtime and extension '
        + 'members that verified tables leave out; members missing from the description dictionary use the English description from the declarations.',
      ...(current ? ['', `The current version is ${editors(current)}. A few members may differ.`] : []),
      ':::', '',
    ].join('\n'),
    sheetExcelTypes: 'The member tables for this version have not been verified, so the mapping to Excel members is not listed.\n',
  },
};

function editors(meta, lang = 'en') {
  const labels = { writer: 'Writer', presentation: 'Slide', sheet: 'Sheet' };
  return SUITES.filter(key => meta[key]).map(key => `${labels[key]} ${meta[key]}`).join(lang === 'zh' ? '、' : ', ');
}

/** 表格单元格：转义竖线与换行，代码用反引号包起来。 */
export function cell(text) {
  return String(text ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ');
}
const code = text => (text ? `\`${cell(text)}\`` : '');

/** 成员说明：「类.成员」覆盖 → 英文优先用类型声明里的说明 → 字典。 */
export function describe(terms, owner, member, lang) {
  const override = terms[`${owner}.${member.name}`];
  if (override) return override[lang];
  if (lang === 'en' && member.en) return member.en;
  const entry = terms[member.name];
  if (!entry?.[lang]) throw new Error(`说明字典缺 ${member.name}（${lang}）`);
  return entry[lang];
}

function table(head, rows) {
  return [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');
}

function memberRows(members, terms, owner, lang, { write = false } = {}) {
  const t = L[lang];
  return members.map(m => [
    `\`${m.name}\``, t.kinds[m.kind], code(m.type), t.accesses[m.access] ?? '—',
    t.statuses[m.status], cell(describe(terms, owner, m, lang) + (write && m.write ? (lang === 'zh' ? `（${t.writeNote}）` : ` (${t.writeNote})`) : '')),
  ]);
}

/** 文稿 / 幻灯片：每个模块一个片段，按类列成员表。 */
export function renderEditorModule(module, terms, lang, namespace) {
  const t = L[lang];
  const parts = [];
  for (const cls of module.classes) {
    parts.push(`### ${namespace}.${cls.name} {#${namespace.toLowerCase()}-${cls.name.toLowerCase()}}`, '');
    parts.push(table([t.member, t.kind, t.type, t.access, t.status, t.description], memberRows(cls.members, terms, cls.name, lang)), '');
  }
  return `${parts.join('\n').trim()}\n`;
}

/** 成员表里的状态（与 scripts/docs/jsapi-extract.mjs 的 STATUSES 一致；declared 只出现在 --types-only 的数据里）。 */
const STATUSES = ['supported', 'readonly', 'unsupported', 'declared'];

function counts(members) {
  const c = { total: members.length, ...Object.fromEntries(STATUSES.map(s => [s, 0])) };
  for (const m of members) {
    if (!STATUSES.includes(m.status)) throw new Error(`成员 ${m.name} 的状态不认识：${m.status}`);
    c[m.status] += 1;
  }
  return c;
}

/** 数据里有没有 declared（未核对）成员。 */
function hasDeclared(suite) {
  return suite.modules.some(module => [...(module.classes ?? []), ...(module.objects ?? [])].some(owner => owner.members.some(m => m.status === 'declared')));
}

/** 概览表：按模块统计；有未核对（declared）成员时多一列「未核对」，没有时与以前的表逐字节相同。 */
export function renderEditorSummary(suite, lang) {
  const t = L[lang];
  const columns = ['supported', 'readonly', 'unsupported', ...(hasDeclared(suite) ? ['declared'] : [])];
  const rows = [];
  const all = { total: 0, ...Object.fromEntries(STATUSES.map(s => [s, 0])) };
  for (const module of suite.modules) {
    const members = module.classes.flatMap(c => c.members);
    const c = counts(members);
    for (const key of Object.keys(all)) all[key] += c[key];
    rows.push([`[${module.title[lang]}](#${module.id})`, module.classes.length, c.total, ...columns.map(key => c[key])]);
  }
  rows.push([`**${t.total}**`, '', all.total, ...columns.map(key => all[key])]);
  return `${table([t.module, t.objects, t.members, ...columns.map(key => t.statuses[key])], rows)}\n`;
}

export function renderSheetModule(module, terms, lang) {
  const t = L[lang];
  const parts = [];
  for (const object of module.objects) {
    parts.push(`### ${object.name} {#sheet-${object.name.replace(/\W+/g, '-').toLowerCase()}}`, '');
    // 片段被 reference/jsapi/sheet.md 与 en/reference/jsapi/sheet.md include：同一相对地址分别指向 /api/types 与 /en/api/types。
    if (object.iface) parts.push(`${lang === 'zh' ? '类型：' : 'Type: '}<a href="../../api/types#${object.iface.toLowerCase()}">${object.iface}</a>`, '');
    const owner = object.name.split('.').pop();
    parts.push(table([t.member, t.kind, t.type, t.access, t.status, t.description], memberRows(object.members, terms, owner, lang, { write: true })), '');
  }
  return `${parts.join('\n').trim()}\n`;
}

/** Excel 对照；按类型声明生成的数据（types）没有已支持判定，只写一句说明而不是空表。 */
export function renderSheetExcel(sheet, lang, { types = false } = {}) {
  const t = L[lang];
  if (types) return t.sheetExcelTypes;
  const rows = sheet.excel.map(row => [`\`${row.excel}\``, t.kinds[row.kind] ?? '', row.sdk.map(s => `\`${s}\``).join(lang === 'zh' ? '、' : ', ')]);
  return `${table([t.excel, t.kind, t.sdk], rows)}\n`;
}

export function renderDifferences(presentation, lang) {
  const t = L[lang];
  const rows = presentation.differences.map(d => [`\`${d.className}.${d.member}\``, d.change === 'relaxed' ? t.relaxed : t.changed, code(d.officeJs), code(d.sdk)]);
  return `${table([t.member, t.change, t.officeJs, t.thisSdk], rows)}\n`;
}

export function renderKit(kit, terms, lang, { ext }) {
  const t = L[lang];
  const parts = [];
  for (const cls of kit.classes) {
    const members = cls.members.filter(m => m.ext === ext);
    if (!members.length) continue;
    parts.push(`### ${cls.name} {#kit-${ext ? 'ext-' : ''}${cls.name.toLowerCase()}}`, '');
    parts.push(table([t.member, t.kind, t.signature, t.description],
      members.map(m => [`\`${m.name}\``, t.kinds[m.kind], code(m.signature), cell(describe(terms, cls.name, m, lang))])), '');
  }
  return `${parts.join('\n').trim()}\n`;
}

/**
 * editor Slide JS API 与 kit 的按类对照：editor 已支持成员数、kit 标准成员数、kit 扩展成员数。
 * 演示数据是按类型声明生成的（有 declared 成员）时，editor 列按「已声明」计数并换列名，不当作已支持数。
 */
export function renderKitCompare(kit, presentation, lang) {
  const t = L[lang];
  const declared = hasDeclared(presentation);
  const editor = new Map();
  for (const module of presentation.modules) {
    for (const cls of module.classes) editor.set(cls.name, cls.members.filter(m => m.status !== 'unsupported').length);
  }
  const names = [...new Set([...editor.keys(), ...kit.classes.filter(c => !c.ext).map(c => c.name)])].sort();
  const kitOf = new Map(kit.classes.map(c => [c.name, c]));
  const sum = [0, 0, 0];
  const rows = names.map(name => {
    const k = kitOf.get(name);
    const values = [editor.get(name) ?? 0, k ? k.members.filter(m => !m.ext).length : 0, k ? k.members.filter(m => m.ext).length : 0];
    values.forEach((v, i) => { sum[i] += v; });
    return [`\`${name}\``, ...values.map(v => v || '—')];
  });
  const extOnly = kit.classes.filter(c => c.ext);
  const extCount = extOnly.reduce((n, c) => n + c.members.length, 0);
  rows.push([lang === 'zh' ? `扩展类（${extOnly.length} 个）` : `Extension classes (${extOnly.length})`, '—', '—', extCount]);
  sum[2] += extCount;
  rows.push([`**${t.total}**`, sum[0], sum[1], sum[2]]);
  return `${table([t.cls, declared ? t.editorDeclared : t.editorCount, t.kitStandard, t.kitExt], rows)}\n`;
}

/** 生成全部片段：返回 { 相对站点根的路径: 内容 }。 */
export function renderAll(data, { current } = {}) {
  const out = {};
  const types = data.meta?.basis === 'types';
  for (const lang of ['zh', 'en']) {
    const ref = lang === 'zh' ? 'reference/jsapi' : 'en/reference/jsapi';
    const guide = lang === 'zh' ? 'guide' : 'en/guide';
    for (const key of ['writer', 'presentation']) {
      const suite = data[key];
      out[`${ref}/_${key}-summary.md`] = renderEditorSummary(suite, lang);
      for (const module of suite.modules) out[`${ref}/_${key}-${module.id}.md`] = renderEditorModule(module, data.terms, lang, suite.namespace);
    }
    for (const module of data.sheet.modules) out[`${ref}/_sheet-${module.id}.md`] = renderSheetModule(module, data.terms, lang);
    out[`${ref}/_sheet-excel.md`] = renderSheetExcel(data.sheet, lang, { types });
    out[`${ref}/_presentation-differences.md`] = renderDifferences(data.presentation, lang);
    out[`${ref}/_version.md`] = (types ? L[lang].typesVersion : L[lang].version)(data.meta.editors, current);
    out[`${guide}/_kit-standard.md`] = renderKit(data.kit, data.terms, lang, { ext: false });
    out[`${guide}/_kit-ext.md`] = renderKit(data.kit, data.terms, lang, { ext: true });
    out[`${guide}/_kit-compare.md`] = renderKitCompare(data.kit, data.presentation, lang);
  }
  return out;
}

export function loadData(src) {
  const read = name => JSON.parse(readFileSync(resolve(src, name), 'utf8'));
  return { writer: read('writer.json'), presentation: read('presentation.json'), sheet: read('sheet.json'),
    kit: read('kit-powerpoint.json'), terms: read('terms.json'), meta: read('meta.json') };
}

/** 当前版本的编辑器版本：公开构建用 api-src/release-public.json，源码仓库里用 ../editors.lock.json。不一致时返回当前版本，否则 null。 */
export function versionMismatch(meta, { releasePublic, editorsLock } = {}) {
  let current = null;
  if (releasePublic && existsSync(releasePublic)) current = JSON.parse(readFileSync(releasePublic, 'utf8')).editors ?? null;
  else if (editorsLock && existsSync(editorsLock)) current = JSON.parse(readFileSync(editorsLock, 'utf8')).editors ?? null;
  if (!current) return null;
  const versions = Object.fromEntries(SUITES.map(key => [key, current[key]?.version ?? null]));
  return SUITES.some(key => versions[key] && meta.editors[key] && versions[key] !== meta.editors[key]) ? versions : null;
}

/** public.d.ts 里一个接口的成员名（按行首的「名字(」「名字:」「readonly 名字:」识别，只看第一层）。 */
export function interfaceMembers(dts, name) {
  const start = dts.search(new RegExp(`interface ${name}\\b[^{]*\\{`));
  if (start < 0) return null;
  let depth = 0;
  let body = '';
  for (let i = dts.indexOf('{', start); i < dts.length; i += 1) {
    const ch = dts[i];
    if (ch === '{') depth += 1;
    if (ch === '}') depth -= 1;
    if (depth === 1 && ch !== '{') body += ch;
    if (depth === 1 && ch === '{') body += '{';
    if (depth === 0) break;
  }
  return new Set([...body.matchAll(/^\s*(?:readonly\s+)?(\w+)\??\s*[(:<]/gm)].map(m => m[1]));
}

/** 表格包装层成员与 public.d.ts 一致：返回不一致项。 */
export function checkSheetAgainstDts(sheet, dts) {
  const problems = [];
  const root = interfaceMembers(dts, 'OfflineSheetApi');
  if (!root) return ['public.d.ts 里没有 OfflineSheetApi'];
  for (const object of sheet.modules.flatMap(m => m.objects)) {
    if (object.iface) {
      const names = interfaceMembers(dts, object.iface);
      if (!names) { problems.push(`public.d.ts 里没有 ${object.iface}`); continue; }
      for (const m of object.members) if (!names.has(m.name)) problems.push(`${object.iface}.${m.name}`);
    } else {
      const path = object.name.split('.').pop();
      if (!root.has(path)) { problems.push(`OfflineSheetApi.${path}`); continue; }
      const block = new RegExp(`readonly ${path}: \\{([\\s\\S]*?)\\n    \\};`).exec(dts)?.[1] ?? '';
      for (const m of object.members) if (!new RegExp(`\\b${m.name}\\(`).test(block)) problems.push(`OfflineSheetApi.${path}.${m.name}`);
    }
  }
  return problems;
}

/** 示例代码里以 `.名字(` / `.名字 =` / `.名字;` 等形式用到的成员名。 */
export function exampleMembers(text) {
  return new Set([...text.matchAll(/\.([A-Za-z_]\w*)\b(?!\s*:)/g)].map(m => m[1]));
}

/** 文稿 / 幻灯片示例用到的、数据里没有的成员（JS 内置与通用成员除外）。 */
export function unknownExampleMembers(markdown, suite, extra = []) {
  const known = new Set([...extra, 'load', 'set', 'toJSON', 'track', 'untrack', 'isNullObject', 'context', 'sync', 'run', 'value', 'items']);
  for (const module of suite.modules) for (const cls of module.classes) for (const m of cls.members) known.add(m.name);
  const builtins = new Set(['log', 'warn', 'error', 'length', 'map', 'find', 'filter', 'forEach', 'push', 'join', 'trim', 'slice', 'includes',
    'then', 'catch', 'api', 'writer', 'presentation', 'sheet', 'suite', 'getJsApi', 'editorInternals', 'Word', 'PowerPoint', 'Office',
    'OfficeExtension', 'code', 'message', 'debugInfo', 'every', 'some', 'reduce', 'toFixed', 'keys', 'entries', 'from', 'all', 'resolve',
    'startsWith', 'endsWith', 'split', 'replace', 'toUpperCase', 'toLowerCase', 'flat', 'flatMap', 'at', 'indexOf', 'stringify', 'parse']);
  const unknown = new Set();
  for (const block of markdown.matchAll(/```ts\n([\s\S]*?)```/g)) {
    for (const name of exampleMembers(block[1].replace(/"[^"\n]*"|'[^'\n]*'|`[^`\n]*`/g, '""'))) {
      if (!known.has(name) && !builtins.has(name) && !/^[A-Z]/.test(name)) unknown.add(name);
    }
  }
  return [...unknown].sort();
}

/** 页面里引用的 include 片段名。 */
export function includesOf(markdown) {
  return [...markdown.matchAll(/<!--@include:\s*\.\/(_[\w.-]+\.md)\s*-->/g)].map(m => m[1]);
}

function argValue(args, flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

function pagesUsingIncludes() {
  const dirs = ['reference/jsapi', 'en/reference/jsapi', 'guide', 'en/guide'];
  const pages = [];
  for (const dir of dirs) {
    const full = resolve(SITE, dir);
    if (!existsSync(full)) continue;
    for (const name of readdirSync(full)) if (name.endsWith('.md') && !name.startsWith('_')) pages.push(`${dir}/${name}`);
  }
  return pages;
}

export async function main(args = process.argv.slice(2)) {
  const check = args.includes('--check');
  const src = resolve(argValue(args, '--src') ?? resolve(SITE, 'jsapi-src'));
  const data = loadData(src);
  const problems = [];
  const current = versionMismatch(data.meta, { releasePublic: resolve(SITE, 'api-src/release-public.json'), editorsLock: resolve(SITE, '../editors.lock.json') });
  if (current) console.warn(`提示：成员表依据的编辑器版本（${editors(data.meta.editors)}）与当前版本（${editors(current)}）不一致，页面上已加提示；需要时重新抽取成员数据`);
  const dtsArg = argValue(args, '--dts');
  if (dtsArg !== undefined && !existsSync(resolve(dtsArg))) throw new Error(`--dts 指定的 public.d.ts 不存在：${dtsArg}`);
  const dtsPath = dtsArg !== undefined ? resolve(dtsArg)
    : [resolve(SITE, 'api-src/public.d.ts'), resolve(SITE, '../packages/editor/dist/esm/public.d.ts')].find(existsSync);
  if (dtsPath) problems.push(...checkSheetAgainstDts(data.sheet, readFileSync(dtsPath, 'utf8')).map(p => `表格成员不在 public.d.ts 里：${p}`));
  else console.warn('提示：找不到 public.d.ts，跳过表格成员与 public.d.ts 的一致性检查');
  const files = renderAll(data, { current });
  for (const page of pagesUsingIncludes()) {
    const markdown = readFileSync(resolve(SITE, page), 'utf8');
    for (const include of includesOf(markdown)) {
      if (!files[`${dirname(page)}/${include}`]) problems.push(`${page} 引用的片段不存在：${include}`);
    }
    const suite = /jsapi\/(writer|presentation)\.md$/.exec(page)?.[1];
    if (suite) {
      const unknown = unknownExampleMembers(markdown, data[suite]);
      if (unknown.length) problems.push(`${page} 示例用到数据里没有的成员：${unknown.join(' ')}`);
    }
  }
  const out = check ? mkdtempSync(join(tmpdir(), 'gen-jsapi-')) : SITE;
  try {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(resolve(out, path)), { recursive: true });
      writeFileSync(resolve(out, path), text);
    }
    if (existsSync(DOCS_CHECK)) {
      const { checkDocs } = await import(pathToFileURL(DOCS_CHECK).href);
      const report = await checkDocs(Object.keys(files).map(path => resolve(out, path)), { base: out });
      for (const hit of report.failures) problems.push(`对外文档检查命中：${hit.file}:${hit.line} [${hit.rule}] ${hit.match}`);
    }
  } finally {
    if (check) rmSync(out, { recursive: true, force: true });
  }
  if (problems.length) throw new Error(`JS API 参考生成检查不通过（${problems.length} 处）：\n  ${problems.slice(0, 40).join('\n  ')}`);
  console.log(`JS API 参考片段${check ? '检查通过' : '已生成'}：${Object.keys(files).length} 个（来源 ${relative(process.cwd(), src) || src}）`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.message);
    process.exit(1);
  });
}
