import assert from 'node:assert/strict'
import test from 'node:test'
import worker from './worker.mjs'

const entry = 'https://blog.example'
const origin = 'https://notion-next-xi-rouge.vercel.app'
const visit = (path, init) => worker.fetch(new Request(entry + path, init))

test('仅备用站精确地址返回 Google 验证文件，全程不回源', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => new Response(null))
  const host = 'https://notionnext-blog.yann-blog.workers.dev'
  const file = 'google8d937b96344b7f42.html'
  const url = host + '/' + file
  for (const method of ['GET', 'HEAD']) {
    const res = await worker.fetch(new Request(url, { method }))
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('X-Robots-Tag'), 'noindex')
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    assert.equal(
      await res.text(),
      method === 'HEAD' ? '' : 'google-site-verification: ' + file
    )
  }
  const post = await worker.fetch(new Request(url, { method: 'POST' }))
  assert.equal(post.status, 405)
  for (const other of [origin + '/' + file, url + '?x', host + '/other.html']) {
    assert.equal((await worker.fetch(new Request(other))).status, 404)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('公开浏览、Notion 链接、Next 数据与资源均转发到固定源站', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => new Response(null))
  for (const path of [
    '/',
    '/about',
    '/links/',
    '/archive',
    '/tag',
    '/category',
    '/page/2',
    '/search/Java',
    '/article/692e7e53-6453-476a-8775-1eaa62b19f06',
    '/692e7e536453476a87751eaa62b19f06',
    '/c8c1e29e-9a50-4d07-ab2f-22bb4db5185b',
    '/_next/data/build/zh-CN.json',
    '/_next/data/build/zh-CN/about.json',
    '/_next/static/chunks/pages/%5Bprefix%5D.js',
    '/vendor/fontawesome/a.woff2',
    '/_next/image?url=%2Fbg_image.jpg&w=640&q=75',
    '/rss/feed.xml',
    '/api/notion-comments?postId=abc',
    '/api/rss?format=atom'
  ]) {
    assert.equal((await visit(path)).status, 200, path)
    const [target] = fetch.mock.calls.at(-1).arguments
    assert.equal(target.href, origin + path)
  }
})

test('拒绝写操作、非公开页面、任意图源与歧义路径', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => new Response(null))
  for (const path of [
    '/api/user',
    '/api/cache',
    '/api/revalidate',
    '/auth',
    '/dashboard',
    '/admin',
    '/sign-in',
    '/--------------------------------',
    '/c8c1e29e-9a50-4d07-ab2f22bb4db5185b',
    '/_next/data/build/zh-CN/dashboard.json',
    '/_next/image?url=https://elsewhere.example/x.png',
    '/_next/image?url=/images/../api/cache.png',
    '/_next/image?url=/avatar.png&url=/api/cache',
    '//elsewhere.example',
    '/article/%2fexample',
    '/article/%255c',
    '/article/../api/cache'
  ]) {
    assert.equal((await visit(path)).status, 404, path)
  }
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
    const res = await visit('/api/notion-comments', { method })
    assert.equal(res.status, 405)
    assert.equal(res.headers.get('Allow'), 'GET, HEAD')
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('HEAD 保留查询和必要头，移除凭据、追踪和动态缓存', async t => {
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    () =>
      new Response(null, {
        headers: {
          'Set-Cookie': 'id=test',
          'Cache-Control': 'public, max-age=3600',
          'CDN-Cache-Control': 'public',
          'Cloudflare-CDN-Cache-Control': 'public'
        }
      })
  )
  const res = await visit('/?url=https://elsewhere.example', {
    method: 'HEAD',
    headers: {
      Accept: 'text/html',
      Cookie: 'id=test',
      Authorization: 'test',
      'X-Forwarded-Host': 'elsewhere.example',
      Referer: entry
    }
  })
  const [target, options] = fetch.mock.calls[0].arguments
  assert.equal(target.origin, origin)
  assert.equal(options.method, 'HEAD')
  assert.equal(options.cache, 'no-store')
  assert.equal(options.redirect, 'manual')
  assert.deepEqual([...options.headers], [['accept', 'text/html']])
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex')
  assert.equal(res.headers.get('Cache-Control'), 'no-store')
  assert.equal(res.headers.has('Set-Cookie'), false)
  assert.equal(res.headers.has('CDN-Cache-Control'), false)
  assert.equal(res.headers.has('Cloudflare-CDN-Cache-Control'), false)
})

test('带版本的静态资源不强制缓存，保留返回码与响应体', async t => {
  const cache = 'public, max-age=31536000, immutable'
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    () =>
      new Response('js', {
        headers: { 'Cache-Control': cache }
      })
  )
  const res = await visit('/_next/static/chunks/main-abcd.js')
  assert.equal(res.headers.get('Cache-Control'), cache)
  assert.equal(await res.text(), 'js')
  assert.equal('cache' in fetch.mock.calls[0].arguments[1], false)
  fetch.mock.mockImplementation(() => new Response(null, { status: 404 }))
  const missing = await visit('/_next/static/no.js')
  assert.equal(missing.status, 404)
  assert.equal(missing.headers.get('Cache-Control'), 'no-store')
})

test('只改写同源公开重定向，拒绝跨站、私有路径与回源失败', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('offline')
  })
  assert.equal((await visit('/')).status, 502)
  for (const location of ['//elsewhere.example', '/auth', '/api/cache']) {
    fetch.mock.mockImplementationOnce(
      () => new Response(null, { status: 302, headers: { location } })
    )
    assert.equal((await visit('/')).status, 502)
  }
  fetch.mock.mockImplementationOnce(() =>
    Response.redirect(origin + '/article/abc?pvs=1#title', 308)
  )
  const res = await visit('/')
  assert.equal(res.status, 308)
  assert.equal(res.headers.get('Location'), '/article/abc?pvs=1#title')
})
