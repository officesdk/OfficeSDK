// 把外来的 Markdown 文本（Release 说明、public.d.ts 的 JSDoc 注释）放进 VitePress 页面前的转义。
// VitePress 的 markdown-it 开着 html，页面再交给 Vue 编译：正文里的 `<名字>` 会被当成 HTML 标签，没有闭合就整站构建失败
// （例如 JSDoc 写 "<field> N"）。这里只转代码外的 `<`：
// - 围栏代码块（``` 或 ~~~，按 CommonMark 配对：同一种字符、长度不短于开头）原样；到结尾还没闭合时补一个闭合围栏；
// - 行内代码（任意长度反引号，同一行内配对）原样；
// - `<https://…>` 改成链接，已经转义的 `\<` 原样，其余 `<` 转成 `&lt;`（页面上照样显示 `<`）。
// 不处理：跨行断开的行内代码、4 格缩进代码块、`{{ }}` 插值（gen-releases 另用 <div v-pre> 包住）。

/** 一行 Markdown 正文（代码外）的转义：<https://…> 改成链接，`\<` 原样，其余 < 转成 &lt;。 */
export function escapeProse(text) {
  return text.replace(/<(https?:\/\/[^\s<>]+)>/g, '[$1]($1)').replace(/(\\?)</g, (match, slash) => (slash ? match : '&lt;'));
}

/** 一行里代码外的部分做 escapeProse；行内代码（任意长度反引号）原样保留。 */
export function escapeLine(line) {
  let out = '';
  let i = 0;
  let plain = '';
  while (i < line.length) {
    if (line[i] !== '`') {
      plain += line[i];
      i += 1;
      continue;
    }
    let run = 1;
    while (line[i + run] === '`') run += 1;
    const ticks = '`'.repeat(run);
    const close = line.indexOf(ticks, i + run);
    if (close < 0) {
      plain += ticks;
      i += run;
      continue;
    }
    out += escapeProse(plain) + line.slice(i, close + run);
    plain = '';
    i = close + run;
  }
  return out + escapeProse(plain);
}

/** 多行 Markdown：围栏代码块原样，其余每行交给 mapLine（默认 escapeLine）；到结尾还没闭合的围栏补一个闭合围栏。 */
export function escapeMarkdown(text, mapLine = escapeLine) {
  let fence = null;
  const out = String(text ?? '').split('\n').map(line => {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && !line.slice(line.indexOf(marker) + marker.length).trim()) fence = null;
      return line;
    }
    if (marker) {
      fence = marker;
      return line;
    }
    return mapLine(line);
  });
  if (fence) out.push(fence);
  return out.join('\n');
}
