import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { build } from './build.mjs'
import { address, origin, picture, selection } from './source.mjs'

const child = 'a1234567-1234-1234-1234-123456789abc'

function source(item, options = {}) {
  const { id, slug } = item
  const post = {
    id,
    title: 'Title ' + slug,
    status: 'Published',
    type: 'Post',
    password: '',
    href: '/article/' + id,
    category: 'Test',
    lastEditedDate: '2026-12-01',
    blockMap: {
      block: {
        [id]: { value: { id, type: 'page', content: [child] } },
        [child]: {
          value: {
            id: child,
            type: 'text',
            parent_id: id,
            properties: { title: [['Body ' + slug]] }
          }
        }
      }
    },
    ...options.post
  }
  const payload = JSON.stringify({
    props: { pageProps: { post, unrelated: 'private-fixture' } }
  })
  const body = `<link rel="canonical" href="${options.canonical ?? address(item)}">
    <meta name="robots" content="${options.meta ?? 'index'}">
    <script type="application/json" id="__NEXT_DATA__">${payload}</script>`
  return { status: 200, mime: 'text/html', body, ...options.response }
}

function mockSite(target, options = {}) {
  const allowed = selection.filter(p => p !== target || !options.missing)
  const urls = [...allowed.map(address), origin + '/unselected']
  const body =
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map(url => '<url><loc>' + url + '</loc></url>').join('') +
    '</urlset>'
  return url => {
    if (url === origin + '/sitemap.xml') return { status: 200, body }
    const item = allowed.find(p => address(p) === url)
    assert.ok(item, 'Only fetch posts in both the sitemap and the selection')
    return source(item, item === target ? options : {})
  }
}

test('reads only selected public blocks and keeps indexing on the original site', async () => {
  const files = await build(mockSite())
  for (const [path, canonical] of [
    ['index.html', origin + '/'],
    ...selection.map(p => [p.slug + '/index.html', address(p)])
  ]) {
    const html = files.get(path)
    assert.ok(html.includes(`rel="canonical" href="${canonical}"`))
    assert.match(html, /name="robots" content="noindex/)
    assert.doesNotMatch(html, /__NEXT_DATA__|private-fixture|<script src/i)
    for (const [tag, file] of [
      ['script', 'enhance.js'],
      ['style', 'style.css']
    ]) {
      const source = readFileSync(new URL(file, import.meta.url), 'utf8')
      const hash = createHash('sha256').update(source).digest('base64')
      assert.ok(html.includes('sha256-' + hash))
      assert.ok(html.includes(`<${tag}>${source}</${tag}>`))
      assert.equal(html.split(`<${tag}>`).length, 2)
    }
  }
  for (const { slug } of selection) {
    assert.ok(files.get('index.html').includes('Title ' + slug))
    assert.ok(files.get(slug + '/index.html').includes('Body ' + slug))
  }
})

test('a withdrawn article disappears from every file and cross-link', async () => {
  const changes = [
    { missing: true },
    { response: { status: 404 } },
    { post: { type: 'Page' } },
    { post: { status: 'Draft' } },
    { post: { hidden: true } },
    { post: { lock: true } },
    { post: { password: 'secret' } },
    { post: { id: child } },
    { canonical: origin + '/other' },
    { meta: 'follow, NOINDEX' },
    { response: { robots: 'googlebot: noindex' } }
  ]
  for (const item of selection) {
    for (const change of changes) {
      const files = await build(mockSite(item, change))
      assert.equal(files.has(item.slug + '/index.html'), false)
      for (const [path, value] of files) {
        if (path.endsWith('.html')) assert.ok(!value.includes(item.slug))
      }
      assert.equal(
        [...files.keys()].filter(path => path.endsWith('.html')).length,
        selection.length
      )
    }
  }
})

test('one failed post does not block withdrawal of the other', async () => {
  const site = mockSite(selection[0], { missing: true })
  const files = await build(url => {
    if (url === address(selection[1])) throw new Error('network error')
    return site(url)
  })
  assert.deepEqual(
    [...files.keys()].filter(name => name.endsWith('.html')),
    ['index.html']
  )
})

test('Git diagrams use local files for both the normalized and published URLs', async () => {
  const item = selection.find(p => p.slug === 'git-worktrees')
  const names = ['git-flow.svg', 'worktree-layout.svg']
  const ids = [child, 'b1234567-1234-1234-1234-123456789abc']
  for (const prefix of [
    '/images/git-worktrees/',
    origin + '/images/git-worktrees/',
    'https://yann0001.github.io/NotionNext/git-worktrees/'
  ]) {
    const block = {
      [item.id]: { value: { id: item.id, type: 'page', content: ids } }
    }
    for (const [i, id] of ids.entries()) {
      block[id] = {
        value: {
          id,
          parent_id: item.id,
          type: 'image',
          properties: { source: [[prefix + names[i]]] }
        }
      }
    }
    const files = await build(mockSite(item, { post: { blockMap: { block } } }))
    const html = files.get(item.slug + '/index.html')
    const article = html.slice(
      html.indexOf('<article '),
      html.indexOf('</article>')
    )
    const images = article.match(/<img [^>]+>/g)
    assert.equal(images.length, 2)
    assert.doesNotMatch(article, /<svg\b|<img src="https?:/)
    for (const [i, name] of names.entries()) {
      const local = readFileSync(
        new URL('../public/images/git-worktrees/' + name, import.meta.url)
      )
      const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/.exec(local)
      assert.deepEqual(files.get(item.slug + '/' + name), local)
      assert.ok(images[i].includes(`src="${name}"`))
      assert.ok(images[i].includes(`width="${width}" height="${height}"`))
      assert.match(images[i], /alt="[^"]+"/)
    }
  }
})

test('only the two approved diagram paths on the Git page can select an SVG', () => {
  const images = new Map()
  const prefix = '/images/git-worktrees/'
  for (const [item, source] of [
    [selection[0], prefix + '../git-flow.svg'],
    [selection[0], prefix + 'unreviewed.svg'],
    [selection[0], 'https://example.org' + prefix + 'git-flow.svg'],
    [selection[1], prefix + 'git-flow.svg']
  ]) {
    const block = {
      id: child,
      parent_id: item.id,
      properties: { source: [[source]] }
    }
    assert.throws(() => picture(block, images, assert.fail), /Unsupported/)
  }
  assert.equal(images.size, 0)
})

test('rejects redirected images outside Notion and invalid MIME or magic bytes', () => {
  const block = {
    id: child,
    properties: { source: [[`attachment:${child}:sample.png`]] }
  }
  const images = new Map()
  const path = '/s3/' + child
  for (const redirect of [
    'invalid?signature=example',
    'https://img.notionusercontent.com.example.org' + path,
    'http://img.notionusercontent.com' + path,
    'https://img.notionusercontent.com/s3/other'
  ]) {
    let calls = 0
    assert.throws(
      () =>
        picture(block, images, () => {
          calls++
          return { status: 302, redirect }
        }),
      /redirect/i
    )
    assert.equal(calls, 1)
  }
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0wAAAABJRU5ErkJggg==',
    'base64'
  )
  for (const [mime, body] of [
    ['text/html', png],
    ['image/png', Buffer.alloc(64)]
  ]) {
    assert.throws(
      () =>
        picture(block, images, () => ({
          status: 200,
          mime,
          body
        })),
      /PNG/
    )
  }
  assert.equal(images.size, 0)
  const image = picture(block, images, () => ({
    status: 200,
    mime: 'image/png',
    body: png
  }))
  assert.deepEqual(images.get(image.src), png)
})
