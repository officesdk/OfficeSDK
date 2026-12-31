import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';

// 文档站是门面仓库 officesdk/OfficeSDK 的项目页 https://officesdk.github.io/OfficeSDK/（源在该仓库的 docs/）：
// base 必须与仓库名一致（区分大小写），也要与 scripts/release/lib.mjs 的 DOCS_URL 路径一致（scripts/release/test/lib.test.mjs 检查）。
// 仓库改名时同步改这里的默认值，配自定义域名时把 DOCS_BASE 设成 "/"（可在 deploy.yml 的 build 步骤加 env）。
const base = process.env.DOCS_BASE || '/OfficeSDK/';
const releaseFile = fileURLToPath(new URL('../api-src/release-public.json', import.meta.url));
const version: string | undefined = existsSync(releaseFile)
  ? JSON.parse(readFileSync(releaseFile, 'utf8')).version
  : undefined;

const zhSidebar = [
  {
    text: '了解 OfficeSDK',
    items: [
      { text: '产品概览', link: '/guide/overview' },
      { text: 'kit 文档引擎', link: '/guide/kit' },
      { text: 'kit Office.js 参考（预览）', link: '/guide/kit-officejs' },
    ],
  },
  {
    text: '开始',
    items: [
      { text: '快速开始', link: '/guide/quick-start' },
      { text: '安装与启动 runtime', link: '/guide/install-kit' },
      { text: '打开、编辑、保存', link: '/guide/open-edit-save' },
      { text: '用 JS API 修改文档', link: '/guide/ai-editing' },
    ],
  },
  {
    text: '编辑器配置',
    items: [
      { text: '公共配置项', link: '/editors/' },
      { text: 'Writer（文稿）', link: '/editors/writer' },
      { text: 'Slide（幻灯片）', link: '/editors/presentation' },
      { text: 'Sheet（表格）', link: '/editors/sheet' },
      { text: 'PDF', link: '/editors/pdf' },
    ],
  },
  {
    text: 'JS API 参考',
    items: [
      { text: '总览', link: '/reference/jsapi/' },
      { text: 'Writer（文稿）', link: '/reference/jsapi/writer' },
      { text: 'Slide（幻灯片）', link: '/reference/jsapi/presentation' },
      { text: 'Sheet（表格）', link: '/reference/jsapi/sheet' },
      { text: '错误码与宿主接入', link: '/reference/jsapi/errors-host' },
    ],
  },
  {
    text: '参考',
    items: [
      { text: 'API 参考', link: '/api/' },
      { text: '类型', link: '/api/types' },
      { text: 'runtime 接口', link: '/reference/runtime' },
      { text: '错误码', link: '/reference/errors' },
      { text: '功能与函数', link: '/reference/features' },
      { text: '版本与兼容性', link: '/reference/versioning' },
      { text: '版本记录', link: '/reference/releases' },
      { text: '许可', link: '/license' },
    ],
  },
];

const enSidebar = [
  {
    text: 'About OfficeSDK',
    items: [
      { text: 'Overview', link: '/en/guide/overview' },
      { text: 'kit document engine', link: '/en/guide/kit' },
      { text: 'kit Office.js reference (preview)', link: '/en/guide/kit-officejs' },
    ],
  },
  {
    text: 'Getting started',
    items: [
      { text: 'Quick start', link: '/en/guide/quick-start' },
      { text: 'Install and start the runtime', link: '/en/guide/install-kit' },
      { text: 'Open, edit and save', link: '/en/guide/open-edit-save' },
      { text: 'Edit documents with the JS API', link: '/en/guide/ai-editing' },
    ],
  },
  {
    text: 'Editor options',
    items: [
      { text: 'Common options', link: '/en/editors/' },
      { text: 'Writer (Word)', link: '/en/editors/writer' },
      { text: 'Slide (PowerPoint)', link: '/en/editors/presentation' },
      { text: 'Sheet (Excel)', link: '/en/editors/sheet' },
      { text: 'PDF', link: '/en/editors/pdf' },
    ],
  },
  {
    text: 'JS API reference',
    items: [
      { text: 'Overview', link: '/en/reference/jsapi/' },
      { text: 'Writer (Word)', link: '/en/reference/jsapi/writer' },
      { text: 'Slide (PowerPoint)', link: '/en/reference/jsapi/presentation' },
      { text: 'Sheet (Excel)', link: '/en/reference/jsapi/sheet' },
      { text: 'Error codes and host integration', link: '/en/reference/jsapi/errors-host' },
    ],
  },
  {
    text: 'Reference',
    items: [
      { text: 'API reference', link: '/en/api/' },
      { text: 'Types', link: '/en/api/types' },
      { text: 'Runtime reference', link: '/en/reference/runtime' },
      { text: 'Error codes', link: '/en/reference/errors' },
      { text: 'Features and functions', link: '/en/reference/features' },
      { text: 'Versioning and compatibility', link: '/en/reference/versioning' },
      { text: 'Release history', link: '/en/reference/releases' },
      { text: 'License', link: '/en/license' },
    ],
  },
];

export default defineConfig({
  base,
  title: 'OfficeSDK',
  cleanUrls: true,
  lastUpdated: false,
  // 产物文件名的哈希用十六进制：默认的 base64 字符含 `_`，会随机拼出「字母_数字」的编号形状，被文档内容检查误判。
  vite: { build: { rollupOptions: { output: { hashCharacters: 'hex' } } } },
  srcExclude: ['**/_*.md', 'README.md'],
  head: [['meta', { name: 'theme-color', content: '#3c6df0' }]],
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      description: 'OfficeSDK 离线编辑套件文档：editor、runtime 与 kit',
      themeConfig: {
        nav: [
          { text: '概览', link: '/guide/overview' },
          { text: '指南', link: '/guide/quick-start' },
          { text: '编辑器配置', link: '/editors/' },
          { text: 'JS API', link: '/reference/jsapi/' },
          { text: 'API', link: '/api/' },
          { text: 'runtime', link: '/reference/runtime' },
          { text: '版本', link: '/reference/versioning' },
          { text: '版本记录', link: '/reference/releases' },
          ...(version ? [{ text: `v${version}`, link: '/reference/versioning' }] : []),
        ],
        sidebar: zhSidebar,
        outline: { level: [2, 3], label: '本页内容' },
        docFooter: { prev: '上一页', next: '下一页' },
        darkModeSwitchLabel: '外观',
        sidebarMenuLabel: '菜单',
        returnToTopLabel: '回到顶部',
        langMenuLabel: '切换语言',
        notFound: { title: '页面不存在', quote: '这个地址没有对应的页面，可能已移动或输入有误。', linkText: '回到首页' },
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      description: 'OfficeSDK offline editing documentation: editor, runtime and kit',
      themeConfig: {
        nav: [
          { text: 'Overview', link: '/en/guide/overview' },
          { text: 'Guide', link: '/en/guide/quick-start' },
          { text: 'Editor options', link: '/en/editors/' },
          { text: 'JS API', link: '/en/reference/jsapi/' },
          { text: 'API', link: '/en/api/' },
          { text: 'Runtime', link: '/en/reference/runtime' },
          { text: 'Versioning', link: '/en/reference/versioning' },
          { text: 'Release history', link: '/en/reference/releases' },
          ...(version ? [{ text: `v${version}`, link: '/en/reference/versioning' }] : []),
        ],
        sidebar: { '/en/': enSidebar },
        outline: { level: [2, 3] },
        footer: {
          message: 'The OfficeSDK editor and runtime are closed-source commercial software; their use is governed by the <a href="https://officesdk.com/legal/eula">OfficeSDK EULA</a>.',
          copyright: 'Copyright © 2026 OfficeSDK.com',
        },
      },
    },
  },
  themeConfig: {
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: 'https://github.com/officesdk/OfficeSDK' }],
    footer: {
      message: 'OfficeSDK 的 editor 与 runtime 为闭源商用软件，使用须遵守 <a href="https://officesdk.com/legal/eula">OfficeSDK EULA</a>。',
      copyright: 'Copyright © 2026 OfficeSDK.com',
    },
  },
});
