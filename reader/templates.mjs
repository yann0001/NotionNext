import { escape as e } from './blocks.mjs'
import { origin } from './source.mjs'

const mark =
  '<svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none"><path d="M3 6q7-2 13 2 6-4 13-2v20q-7-2-13 1-6-3-13-1zM16 8v19" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path fill="#d65228" d="M20 5l5-1v13l-2.5-1.9L20 18z"/></svg>'
const arrow =
  '<svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><path d="M4 10h12m-6-6 6 6-6 6"/></svg>'

function layout({ css, heading, canonical, content, back, sync }) {
  const root = back ? '../' : './'
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, follow, noimageindex">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<title>${e(heading)} · Yann 阅读版</title>
<link rel="canonical" href="${e(canonical)}">
<link rel="stylesheet" href="${root}${css}">
</head>
<body id="top">
<header class="bar"><div class="wrap">
<a class="logo" href="${root}">${mark}Yann <span>阅读版</span></a>
<a class="original" href="${e(canonical)}">${back ? '查看原文' : '访问主站'} ${arrow}</a>
</div></header>
<main class="wrap">${content}</main>
<footer class="wrap"><span>同步于 ${e(sync)} · 北京时间</span><a href="#top">回到顶部 ↑</a></footer>
</body></html>\n`
}

function motif(slug) {
  const tree = slug === 'git-worktrees'
  const drawing = tree
    ? `<path d="M12 52h136M53 52q11 0 17-15t18-15h35M75 52q11 0 17 15t18 15h38" />
      <g fill="var(--paper)"><circle cx="31" cy="52" r="6"/><circle cx="62" cy="52" r="6"/><circle cx="109" cy="52" r="6"/><circle cx="91" cy="22" r="6"/></g>
      <g fill="currentColor"><circle cx="123" cy="22" r="6"/><circle cx="129" cy="82" r="6"/></g>`
    : `<rect x="85" y="32" width="61" height="40" rx="20"/><path d="M19 26h26q12 0 18 12t22 14M19 78h26q12 0 18-12t22-14"/>
      <circle cx="24" cy="26" r="6" fill="currentColor"/><circle cx="24" cy="78" r="6" fill="var(--paper)"/>
      <text x="115" y="58" font-family="monospace" font-size="18" text-anchor="middle" stroke="none" fill="currentColor">abc</text>`
  return `<svg class="art ${tree ? 'branch' : 'pool'}" viewBox="0 0 160 104" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">${drawing}</g></svg>`
}

const info = p =>
  `<div class="info"><b>${e(p.category)}</b><span>${e(p.date)} 更新</span><span>约 ${p.minutes} 分钟</span></div>`

export function indexPage(entries, style) {
  const rows = entries
    .map(
      p => `<li><a href="./${p.slug}/" class="entry">
  ${motif(p.slug)}<div>${info(p)}<h2>${e(p.title)}</h2>
  <p>${p.toc
    .filter(x => x.level === 2)
    .slice(0, 2)
    .map(x => e(x.title.replace(/^[一二三四五六七八九十]+、/, '')))
    .join('　/　')}</p>
  </div>${arrow}</a></li>`
    )
    .join('')
  const content = `<section class="intro"><h1>技术笔记<span>.</span></h1>
  <span>${entries.length} 篇文章</span></section>
  ${rows ? '<ul class="index">' + rows + '</ul>' : '<p>暂无可阅读的文章。</p>'}`
  return layout({
    ...style,
    heading: '技术笔记',
    canonical: origin + '/',
    content
  })
}

export function articlePage(p, others, style) {
  const links = p.toc
    .map(
      ({ id, title, level }) =>
        `<a class="level-${level}" href="#${id}">${e(title)}</a>`
    )
    .join('')
  const next = others.find(item => item.slug !== p.slug)
  const content = `<a class="back" href="../">← 全部笔记</a>
  <div class="reading"><article>
  <header class="headline">${info(p)}<h1>${e(p.title)}</h1></header>
  ${links ? `<details class="compact"><summary>本文目录</summary><nav>${links}</nav></details>` : ''}
  <div class="prose">${p.html}</div>
  ${next ? `<a class="next" href="../${next.slug}/"><small>继续阅读</small><strong>${e(next.title)}　→</strong></a>` : ''}
  </article>
  ${links ? `<nav class="toc" aria-label="本文目录"><b>本文目录</b>${links}</nav>` : ''}
  </div>`
  return layout({
    ...style,
    back: true,
    heading: p.title,
    canonical: p.url,
    content
  })
}
