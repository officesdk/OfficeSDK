import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { main, renderFragment, renderNotes, validateHistory } from './gen-releases.mjs';

const REPO = 'officesdk/OfficeSDK';
const entry = (version, extra = {}) => ({
  version, channel: /-/.test(version) ? 'rc' : 'stable', date: '2026-12-09',
  url: `https://github.com/${REPO}/releases/tag/v${version}`,
  npm: { package: '@officesdk/officesdk-core-editor', version, url: `https://www.npmjs.com/package/@officesdk/officesdk-core-editor/v/${version}` },
  notes: '### Upgrade notes\n\n- Prints `OfficeSDK (Community) <version>`; see <https://officesdk.github.io/OfficeSDK/>.\n- Put fonts in <work root>/user-fonts.\n\n```sh\nnpm install <pkg>\n```',
  compat: { protocolVersion: '5', indexVersion: 3, readsIndexVersions: [1, 2, 3], catalogFormat: 1, downgradeFloor: '0.1.0' },
  editors: { writer: '0.1.3-rc.22', presentation: '0.1.1-rc.15', sheet: '5.1.0-beta.24', pdf: '0.3.1' },
  kits: [{ target: 'aarch64-apple-darwin', file: `officesdk-core-runtime-${version}-aarch64-apple-darwin.tar.gz`, sha256: 'a'.repeat(64),
    url: `https://github.com/${REPO}/releases/download/v${version}/officesdk-core-runtime-${version}-aarch64-apple-darwin.tar.gz` }],
  ...extra,
});
const HISTORY = { format: 1, repo: REPO, releases: [entry('0.3.0-rc.33'), entry('0.3.0-rc.1', { notes: '' })] };

test('中英片段：每个版本一节，新版本在前，含日期、渠道、Release 与 npm 链接、兼容性、编辑器列表、Kit 文件与 SHA-256、发布说明', () => {
  const zh = renderFragment(HISTORY, 'zh');
  const en = renderFragment(HISTORY, 'en');
  assert.ok(zh.indexOf('## v0.3.0-rc.33') < zh.indexOf('## v0.3.0-rc.1'));
  for (const text of [zh, en]) {
    assert.match(text, /\| \[v0\.3\.0-rc\.33\]\(https:\/\/github\.com\/officesdk\/OfficeSDK\/releases\/tag\/v0\.3\.0-rc\.33\) \|/);
    assert.match(text, /\[@officesdk\/officesdk-core-editor@0\.3\.0-rc\.33\]\(https:\/\/www\.npmjs\.com\/package\/@officesdk\/officesdk-core-editor\/v\/0\.3\.0-rc\.33\)/);
    assert.match(text, /^- Writer 0\.1\.3-rc\.22$/m);
    assert.match(text, /^- Slide 0\.1\.1-rc\.15$/m);
    assert.match(text, /\| `aarch64-apple-darwin` \| \[`officesdk-core-runtime-0\.3\.0-rc\.33-aarch64-apple-darwin\.tar\.gz`\]\(https:\/\/github\.com\/[^)]+\) \| `a{64}` \|/);
    assert.match(text, /\| 2026-12-09 \|/);
    assert.match(text, /<div v-pre>\n\n#### Upgrade notes/);
  }
  assert.match(zh, /\| 渠道 \| 预发布（rc） \|/);
  assert.match(zh, /这个版本没有单独的发布说明。/);
  assert.match(en, /\| Channel \| Pre-release \(rc\) \|/);
  assert.match(en, /This release has no separate release notes\./);
  assert.doesNotMatch(zh + en, /commercial|商业版/i);
});

test('发布说明转义：代码外的 < 转成 &lt;、<https://…> 改成链接，行内代码与代码块原样；标题降一级', () => {
  const out = renderNotes('### New\n\n- a `<b>` c <d> and <https://x.example/y>.\n- ``code with ` and <e>`` ok <f\n\n```html\n<div>{{ x }}</div>\n```\n##### Deep');
  assert.match(out, /^#### New$/m);
  assert.match(out, /^- a `<b>` c &lt;d> and \[https:\/\/x\.example\/y\]\(https:\/\/x\.example\/y\)\.$/m);
  assert.match(out, /^- ``code with ` and <e>`` ok &lt;f$/m);
  assert.match(out, /^<div>\{\{ x \}\}<\/div>$/m);
  assert.match(out, /^###### Deep$/m);
});

test('发布说明的围栏：按字符与长度配对，没闭合时补闭合，外面的 </div> 不会落进代码块', () => {
  assert.equal(renderNotes('a <b>\n```sh\nx <y>\n'), 'a &lt;b>\n```sh\nx <y>\n\n```');
  assert.equal(renderNotes('````md\n```\n<in>\n````\n<out>'), '````md\n```\n<in>\n````\n&lt;out>');
  assert.equal(renderNotes('~~~\n```\n<in>\n~~~\n<out>'), '~~~\n```\n<in>\n~~~\n&lt;out>');
  const fragment = renderFragment({ ...HISTORY, releases: [entry('0.3.0-rc.33', { notes: '- x\n```\nunclosed <a>' })] }, 'en');
  assert.match(fragment, /unclosed <a>\n```\n\n<\/div>/);
});

test('数据校验：字段不合格（链接、文件名、摘要、版本、渠道）即失败；没有数据写本地构建说明，空列表写没有版本', () => {
  const bad = [
    e => ({ ...e, url: 'https://evil.example/' }),
    e => ({ ...e, channel: 'beta' }),
    e => ({ ...e, version: '0.3.0-rc.33<script>' }),
    e => ({ ...e, kits: [{ ...e.kits[0], file: 'a b.tar.gz' }] }),
    e => ({ ...e, kits: [{ ...e.kits[0], sha256: 'xyz' }] }),
    e => ({ ...e, kits: [] }),
    e => ({ ...e, editors: { writer: '1.0 | x' } }),
    e => ({ ...e, npm: { ...e.npm, url: 'https://evil.example/' } }),
  ];
  for (const tweak of bad) assert.throws(() => validateHistory({ ...HISTORY, releases: [tweak(entry('0.3.0-rc.33'))] }), /releases-public\.json 不合格/);
  assert.throws(() => validateHistory({ format: 2, repo: REPO, releases: [] }), /format 应为 1/);
  assert.match(renderFragment(null, 'zh'), /::: info 本地构建/);
  assert.match(renderFragment(null, 'en'), /::: info Local build/);
  assert.match(renderFragment({ format: 1, repo: REPO, releases: [] }, 'en'), /There are no published releases/);
});

test('main：读 --releases 写两份片段；商业版内容即失败、不写文件', async () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'gen-releases-'));
  try {
    const input = resolve(dir, 'releases-public.json');
    const out = resolve(dir, 'zh.md');
    const outEn = resolve(dir, 'en.md');
    writeFileSync(input, JSON.stringify(HISTORY));
    await main(['--releases', input, '--out', out, '--out-en', outEn]);
    assert.match(readFileSync(out, 'utf8'), /## v0\.3\.0-rc\.33/);
    assert.match(readFileSync(outEn, 'utf8'), /Release notes/);
    rmSync(out);
    rmSync(outEn);
    writeFileSync(input, JSON.stringify({ ...HISTORY, releases: [entry('0.3.0-rc.33', { notes: 'Available in the Commercial edition.' })] }));
    await assert.rejects(main(['--releases', input, '--out', out, '--out-en', outEn]), /商业版/);
    assert.equal(existsSync(out), false);
    await assert.rejects(main(['--releases', resolve(dir, 'missing.json'), '--out', out, '--out-en', outEn]), /不存在/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
