import assert from 'node:assert/strict'
import test from 'node:test'
import { address, origin, publicPost, selection } from './source.mjs'

function menu(allNavPages, sitemap) {
  const item = selection[0]
  const id = item.id
  const post = {
    id,
    title: 'Sample',
    href: '/article/' + id,
    type: 'Post',
    status: 'Published',
    password: '',
    blockMap: { block: { [id]: { value: { type: 'page' } } } }
  }
  const payload = JSON.stringify({
    props: { pageProps: { post, allNavPages } }
  })
  const body = `<link rel="canonical" href="${address(item)}">
    <script id="__NEXT_DATA__" type="application/json">${payload}</script>`
  return publicPost(item, { status: 200, mime: 'text/html', body }, sitemap)
    .navigation
}

test('only expose unique public menu fields in source order', () => {
  const first = { title: '第一篇', category: 'Git', href: '/article/分支 Git' }
  const second = { title: 'Java', category: null, href: '/article/java' }
  const encoded = new URL(first.href, origin)
  const map = new Set([origin + second.href, encoded.href])
  const rows = [
    { ...first, summary: 'not exported' },
    { ...second, href: '/article/not-in-map' },
    second,
    { ...first, title: 'Duplicate' }
  ]
  assert.deepEqual(menu(rows, map), [
    { ...first, href: encoded.pathname },
    { ...second, category: '' }
  ])
  assert.deepEqual(menu(rows), [])
  assert.deepEqual(menu(undefined, map), [])
})

test('reject hidden, locked, untrusted and ambiguous navigation entries', () => {
  const base = { title: 'Test', href: '/article/ok' }
  const paths = [
    '/article/ok?token=abc',
    '/article/ok#secret',
    '/article/%252e%252e',
    '/article/../../article/ok',
    '/article/..',
    '/article/%2f%2fother',
    '//example.com',
    origin + '/article/ok',
    '/article/ok\\evil',
    'https://name:pass@example.com/',
    '/article/www.wxyaonline.top'
  ]
  const flags = [
    { hidden: true },
    { password: 'x' },
    { lock: true },
    { private: true },
    { encrypted: true },
    { status: 'Draft' },
    { type: 'Page' }
  ]
  const sitemap = new Set(
    [base.href, ...paths].map(p => new URL(p, origin).href)
  )
  assert.deepEqual(
    menu(
      [
        ...paths.map(href => ({ ...base, href })),
        ...flags.map(options => ({ ...base, ...options }))
      ],
      sitemap
    ),
    []
  )
})
