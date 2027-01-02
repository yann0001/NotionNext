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

test('Font Awesome 仅允许已知字体和样式沿用源站边缘缓存', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => new Response(null))
  for (const [path, mime] of [
    ['/vendor/fontawesome/css/all.min.css', 'text/css; charset=utf-8'],
    ['/vendor/fontawesome/webfonts/fa-brands-400.woff2', 'font/woff2'],
    ['/vendor/fontawesome/webfonts/fa-regular-400.woff2', 'font/woff2'],
    ['/vendor/fontawesome/webfonts/fa-solid-900.woff2', 'font/woff2']
  ]) {
    const headers = {
      'Content-Type': mime,
      'Cache-Control': 'public, max-age=31536000, immutable'
    }
    fetch.mock.mockImplementationOnce(() => new Response('asset', { headers }))
    const res = await visit(path)
    const [, options] = fetch.mock.calls.at(-1).arguments
    assert.deepEqual(options.cf, { cacheTtlByStatus: { '201-599': -1 } })
    assert.equal(res.headers.get('Cache-Control'), 'public, max-age=86400')
    assert.equal(res.headers.get('X-Robots-Tag'), 'noindex')
  }
})

function mockEdge(t, cache) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'caches')
  Object.defineProperty(globalThis, 'caches', {
    configurable: true,
    value: { default: cache }
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'caches', original)
    else delete globalThis.caches
  })
  return async (path, init) => {
    const writes = []
    const res = await worker.fetch(
      new Request(entry + path, init),
      {},
      {
        waitUntil(promise) {
          writes.push(promise)
        }
      }
    )
    await Promise.all(writes)
    return res
  }
}

test('封面和图标在节点缓存一小时，GET、HEAD 共享内容且 HEAD 不写入', async t => {
  const items = new Map()
  const read = mockEdge(t, {
    match: async key => items.get(key)?.clone(),
    put: async (key, response) => items.set(key, response)
  })
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    (url, { method }) =>
      new Response(method === 'HEAD' ? null : url.pathname, {
        headers: {
          'Content-Type':
            url.pathname === '/bg_image.jpg'
              ? 'image/jpeg'
              : 'image/vnd.microsoft.icon',
          'Cache-Control': 'public, max-age=0, must-revalidate'
        }
      })
  )
  for (const path of ['/bg_image.jpg', '/favicon.ico']) {
    await read(path, { method: 'HEAD' })
    const first = await read(path)
    assert.equal(first.headers.get('X-Blog-Cache'), 'MISS')
    const second = await read(path)
    assert.equal(second.headers.get('X-Blog-Cache'), 'HIT')
    assert.equal(second.headers.get('Cache-Control'), 'public, max-age=3600')
    assert.equal(second.headers.get('X-Robots-Tag'), 'noindex')
    assert.equal(await second.text(), path)
    const head = await read(path, { method: 'HEAD' })
    assert.equal(head.headers.get('X-Blog-Cache'), 'HIT')
    assert.equal(await head.text(), '')
  }
  assert.equal(fetch.mock.callCount(), 4)
})

test('带参数、凭据、分段、条件或未知路径的请求不使用新增缓存', async t => {
  const cache = { match: t.mock.fn(), put: t.mock.fn() }
  const read = mockEdge(t, cache)
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    () =>
      new Response('image', {
        headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public' }
      })
  )
  for (const [path, headers] of [
    ['/bg_image.jpg?v=2'],
    ['/bg_image.jpg', { Authorization: 'test' }],
    ['/bg_image.jpg', { Cookie: 'id=test' }],
    ['/bg_image.jpg', { Range: 'bytes=0-1' }],
    ['/bg_image.jpg', { 'If-None-Match': '"abc"' }],
    ['/vendor/fontawesome/css/all.min.css?preview=1'],
    ['/unknown.jpg'],
    ['/images/unknown.jpg'],
    ['/article/bg_image.jpg']
  ]) {
    const res = await read(path, { headers })
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    assert.equal(fetch.mock.calls.at(-1).arguments[1].cache, 'no-store')
  }
  assert.equal(cache.match.mock.callCount(), 0)
  assert.equal(cache.put.mock.callCount(), 0)
})

test('非完整成功响应、类型不符、私有内容与带 Cookie 的结果不缓存', async t => {
  const cache = { match: async () => undefined, put: t.mock.fn() }
  const read = mockEdge(t, cache)
  const fetch = t.mock.method(globalThis, 'fetch', () => new Response(null))
  for (const [status, extra] of [
    [206],
    [404],
    [500],
    [200, { 'Content-Type': 'text/html' }],
    [200, { 'Set-Cookie': 'id=test' }],
    [200, { 'Cache-Control': 'private' }],
    [200, { 'Cloudflare-CDN-Cache-Control': 'no-store' }],
    [200, { Vary: 'Cookie' }]
  ]) {
    const headers = {
      'Cache-Control': 'public',
      'Content-Type': 'image/jpeg',
      ...extra
    }
    fetch.mock.mockImplementationOnce(
      () => new Response('body', { status, headers })
    )
    const res = await read('/bg_image.jpg')
    assert.equal(res.status, status)
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    assert.equal(res.headers.has('Set-Cookie'), false)
  }
  assert.equal(cache.put.mock.callCount(), 0)
})

test('节点缓存无法读写时仍返回资源', async t => {
  const failed = async () => {
    throw new Error('cache unavailable')
  }
  const cache = { match: failed, put: failed }
  const read = mockEdge(t, cache)
  t.mock.method(
    globalThis,
    'fetch',
    () =>
      new Response('cover', {
        headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public' }
      })
  )
  assert.equal(await (await read('/bg_image.jpg')).text(), 'cover')
  cache.match = async () => undefined
  assert.equal(await (await read('/bg_image.jpg')).text(), 'cover')
  cache.match = async () =>
    new Response('old', {
      headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public' }
    })
  cache.put = () => {
    throw new Error('cache disabled')
  }
  const res = await read('/bg_image.jpg')
  assert.equal(res.headers.get('X-Blog-Cache'), 'BYPASS')
  assert.equal(await res.text(), 'cover')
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
