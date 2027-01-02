import { createHash } from 'node:crypto'
import { escape as e } from './blocks.mjs'
import { address, origin, selection } from './source.mjs'

// The same favicon that appears beside Yann in the public GitBook header.
const logo =
  '<svg class="mark" viewBox="0 0 200 200" aria-hidden="true"><path fill="#111" d="M0 0h200v200H0z"/><path d="M200.563 83.7392H169V144.594H168.092L126.765 83.7392H99.9706V200H131.534V138.918H132.215L174.223 200H200.563V83.7392Z" fill="white"/></svg>'

const paths = {
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  moon: '<path d="M21 16A10 10 0 0 1 8 3a10 10 0 1 0 13 13Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  book: '<path d="M5 19V5q0-2 2-2h12v14H7q-4 1 0 4h12M9 7h6m-6 4h6"/>',
  toc: '<path d="M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1"/>',
  rss: '<circle cx="5" cy="19" r="1.5" fill="currentColor"/><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/>',
  email:
    '<path fill="currentColor" d="M2 5h20v14H2z"/><path d="m2 6 10 8L22 6" stroke="var(--paper)" stroke-width="1.5"/>',
  github:
    '<path stroke="none" fill="currentColor" d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.11.79-.25.79-.55v-2.1c-3.2.7-3.88-1.35-3.88-1.35-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.71 1.25 3.37.95.1-.74.4-1.25.73-1.54-2.56-.3-5.25-1.28-5.25-5.7 0-1.26.45-2.3 1.19-3.11-.12-.29-.51-1.47.11-3.07 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.19-1.49 3.16-1.18 3.16-1.18.63 1.6.24 2.78.12 3.07a4.5 4.5 0 0 1 1.18 3.11c0 4.43-2.7 5.4-5.27 5.68.42.36.78 1.06.78 2.16v3.1c0 .31.22.67.8.55A11.5 11.5 0 0 0 12 .7"/>'
}
const icon = name =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">${paths[name]}</svg>`
const hash = source => createHash('sha256').update(source).digest('base64')
const note = '<span class="note" aria-hidden="true">🗒️</span>'

function sidebar(entries, current, home) {
  const available = new Map(entries.map(p => [p.url, p]))
  const selected = new Set(selection.map(address))
  const tree = new Map()
  const nav = entries.find(p => p.navigation?.length)?.navigation || []
  const rows = [...nav]
  for (const p of entries) {
    if (!nav.some(q => origin + q.href === p.url))
      rows.push({
        title: p.title,
        category: p.category,
        href: p.url.slice(origin.length)
      })
  }
  for (const item of rows) {
    const url = origin + item.href
    const local = available.get(url)
    if (!local && selected.has(url)) continue
    const active = current && local === current
    const href = local ? home + local.slug + '/' : url
    const group = local?.category || item.category || ''
    if (!tree.has(group)) tree.set(group, [])
    tree
      .get(group)
      .push(
        `<a data-post href="${e(href)}"${active ? ' aria-current="page"' : ''}${local ? '' : ' title="在主站阅读"'}>${note}${e(local?.title || item.title)}</a>`
      )
  }
  return Array.from(tree, ([name, links]) =>
    name
      ? `<details name="category"${name === current?.category ? ' open' : ''}><summary>${e(name)}</summary><div>${links.join('')}</div></details>`
      : links.join('')
  ).join('')
}

function layout(entries, options, p, body, links) {
  const { css, js, sync } = options
  const home = p ? '../' : './'
  const canonical = p?.url || origin + '/'
  const title = p?.title || '文章列表'
  const policy = `default-src 'none'; style-src 'sha256-${hash(css)}'; script-src 'sha256-${hash(js)}'; img-src 'self'; base-uri 'none'; form-action 'none'`
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex, follow, noimageindex">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<title>${e(title)} | Yann</title>
<link rel="canonical" href="${e(canonical)}">
<style>${css}</style></head>
<body id="top">
<header id="top-nav"><div>
<a class="logo" href="${home}">${logo}Yann</a>
<button id="theme" aria-label="切换深浅主题">${icon('moon')}</button>
<div class="search">${icon('search')}<input type="search" aria-label="搜索文章" id="find" placeholder="Search" autocomplete="off"><kbd>Ctrl+K</kbd><div id="results" hidden></div></div>
<button class="menu" data-open="list" aria-label="文章列表">${icon('menu')}</button>
</div></header>
<div id="shade"></div>
<div class="frame">
<aside id="side"><nav id="tree" aria-label="文章列表">
<a class="owner" href="${home}"${p ? '' : ' aria-current="page"'}>Yann</a>
${sidebar(entries, p, home)}</nav>
<footer><div><a href="https://github.com/yann0001" aria-label="GitHub">${icon('github')}</a><a href="mailto:yannaa001@iCloud.com" aria-label="邮箱">${icon('email')}</a><a href="${origin}/rss/feed.xml" aria-label="RSS">${icon('rss')}</a></div>
<div>♥  <a href="${origin}/">Yann</a> © 2021–${e(sync.slice(0, 4))}</div>
<small>Powered By <a href="https://github.com/notionnext-org/NotionNext">NotionNext</a></small></footer></aside>
<main><article class="${p?.category === 'Git' ? 'git' : ''}">
<h1>${note}${e(title)}</h1>
${body}
<div class="end"><a href="${e(canonical)}">${p ? '查看原文' : '访问主站'} ↗</a><span>阅读版 · ${e(sync)} 同步</span></div>
</article></main>
<aside id="toc"><small>${p ? e(p.date) + ' 更新' : '文章列表'}</small><nav aria-label="目录">${links}</nav></aside>
</div>
<a class="up" href="#top" aria-label="回到顶部"></a>
<div class="tools"><button data-open="list">${icon('book')}文章列表</button><button data-open="toc">${icon('toc')}目录</button></div>
<dialog id="code-view"><button data-close>关闭 ×</button><pre><code></code></pre></dialog>
<script>${js}</script></body></html>\n`
}

export function indexPage(entries, style) {
  const links = entries
    .map(p => `<a href="./${p.slug}/">${e(p.title)}</a>`)
    .join('')
  const list = entries
    .map(
      p => `<section><h2><a href="./${p.slug}/">${e(p.title)}</a></h2>
    <p>${p.toc
      .filter(t => t.level === 2)
      .map(t => e(t.title))
      .join('　·　')}</p>
    <small>${e(p.category)}　${e(p.date)} 更新　·　约 ${p.minutes} 分钟</small></section>`
    )
    .join('')
  const body = `<div class="prose index"><p>${entries.length ? '以下文章可在本站直接阅读，侧栏中的其他文章链接到主站。' : '暂无可阅读的文章。'}</p>${list}</div>`
  return layout(entries, style, null, body, links)
}

export function articlePage(p, entries, style) {
  const links = p.toc
    .map(
      ({ id, title, level }) =>
        `<a class="level-${level}" href="#${id}"><span>${e(title)}</span></a>`
    )
    .join('')
  const next = entries.find(item => item.slug !== p.slug)
  const body = `${links ? `<nav class="contents" aria-label="本文目录">${links}</nav>` : ''}
  <div class="prose">${p.html}</div>
  <div class="near"><a href="../">‹　文章列表</a>${next ? `<a href="../${next.slug}/">${e(next.title)}　›</a>` : ''}</div>`
  return layout(entries, style, p, body, links)
}
