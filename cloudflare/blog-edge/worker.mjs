const ORIGIN = 'https://notion-next-xi-rouge.vercel.app'
// 只为备用站提供 Google 指定的公开文件，避免在其他部署上验证所有权。
const GOOGLE_FILE = 'google8d937b96344b7f42.html'
const GOOGLE_URL =
  'https://notionnext-blog.yann-blog.workers.dev/' + GOOGLE_FILE

// 仅匹配 public/ 内固定的文件。不要将可读路径整段加入缓存。
const localAssets = new Map([
  ['/vendor/fontawesome/css/all.min.css', 'text/css'],
  ['/vendor/fontawesome/webfonts/fa-brands-400.woff2', 'font/woff2'],
  ['/vendor/fontawesome/webfonts/fa-regular-400.woff2', 'font/woff2'],
  ['/vendor/fontawesome/webfonts/fa-solid-900.woff2', 'font/woff2'],
  ['/vendor/fontawesome/webfonts/fa-v4compatibility.woff2', 'font/woff2'],
  ['/bg_image.jpg', 'image/jpeg'],
  ['/favicon.ico', 'image/vnd.microsoft.icon'],
  ['/favicon.png', 'image/png'],
  ['/favicon.svg', 'image/svg+xml'],
  ['/avatar.png', 'image/png'],
  ['/avatar.svg', 'image/svg+xml'],
  ['/icon-192.png', 'image/png'],
  ['/icon-192-maskable.png', 'image/png'],
  ['/icon-512.png', 'image/png'],
  ['/icon-512-maskable.png', 'image/png']
])

function assetType(url, headers) {
  if (url.search || url.hash) return
  const type = localAssets.get(url.pathname)
  if (!type) return
  for (const key of [
    'authorization',
    'cookie',
    'range',
    'if-none-match',
    'if-modified-since'
  ]) {
    if (headers.has(key)) return
  }
  return type
}

function publicResponse(response, type) {
  const { headers } = response
  const mime = headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
  if (
    response.status !== 200 ||
    mime !== type ||
    headers.has('Set-Cookie') ||
    headers.has('Location') ||
    headers.has('Content-Range')
  ) {
    return false
  }
  if (!/^(accept-encoding)?$/i.test(headers.get('Vary') || '')) return false
  for (const key of [
    'Cache-Control',
    'CDN-Cache-Control',
    'Cloudflare-CDN-Cache-Control'
  ]) {
    if (/\b(private|no-store|no-cache)\b/i.test(headers.get(key) || '')) {
      return false
    }
  }
  return /\bpublic\b/i.test(headers.get('Cache-Control') || '')
}

// 只发布本站公开路由。增加自定义页面时同时更新这里和对应的测试。
const readOnly = new Set([
  '/feed',
  '/rss/feed.xml',
  '/rss/feed.json',
  '/rss/atom.xml',
  '/api/rss',
  '/api/notion-comments',
  '/sitemap.xml',
  '/robots.txt',
  '/manifest.json',
  '/sw.js'
])

function publicPage(path) {
  return (
    /^\/(?:index|about|links|archive|[a-f0-9]{32})?$/i.test(path) ||
    /^\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(path) ||
    /^\/(?:article|category|page|search|tag)(?:\/|$)/.test(path)
  )
}

function publicAsset(path) {
  return (
    /^\/(?:vendor|brand|css|images|js|svg|themes|videos|webfonts)\//.test(
      path
    ) || /^\/[\w-]+\.(?:ico|png|jpe?g|svg|webp|gif|avif)$/.test(path)
  )
}

function publicRoute(url) {
  const path = url.pathname
  // 拒绝多次转义、分隔符和歧义路径。URL 已标准化普通的点路径。
  if (/\/\/|%(?:25|2f|5c|00)/i.test(path)) return false
  if (path.startsWith('/_next/static/')) return true
  if (path === '/_next/image') {
    // 不向访问者开放任意外链图片回源。
    const images = url.searchParams.getAll('url')
    return (
      images.length === 1 &&
      publicAsset(images[0]) &&
      !/[\\%?#]|\/\.{1,2}\//.test(images[0]) &&
      /\.(?:png|webp|jpe?g|gif|avif|ico)$/i.test(images[0])
    )
  }
  // 客户端切换页面时，Next.js 通过带构建号的 JSON 路径读取内容。
  const data = path.match(/^\/_next\/data\/[\w-]+(?:\/zh-CN)?(\/.+)\.json$/)
  if (data) return publicPage(data[1]) || data[1] === '/zh-CN'
  const route = path.replace(/\/$/, '') || '/'
  return publicPage(route) || publicAsset(route) || readOnly.has(route)
}

function reject(status) {
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
  if (status === 405) headers.Allow = 'GET, HEAD'
  return new Response(null, { status, headers })
}

export default {
  async fetch(request, _env, ctx) {
    const { method } = request
    if (method !== 'GET' && method !== 'HEAD') return reject(405)
    const url = new URL(request.url)
    if (url.href === GOOGLE_URL) {
      const body = 'google-site-verification: ' + GOOGLE_FILE
      return new Response(method === 'HEAD' ? null : body, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex'
        }
      })
    }
    if (!publicRoute(url)) return reject(404)

    const target = new URL(ORIGIN)
    target.pathname = url.pathname
    target.search = url.search
    const headers = new Headers()
    for (const key of [
      'accept',
      'range',
      'if-none-match',
      'if-modified-since'
    ]) {
      const value = request.headers.get(key)
      if (value) headers.set(key, value)
    }
    const isStatic = target.pathname.startsWith('/_next/static/')
    const type = assetType(url, request.headers)
    const isImage = type?.startsWith('image/')
    const options = { method, headers, redirect: 'manual' }
    if (type && !isImage) {
      // 字体与样式遵循源站的公开缓存头，禁止缓存非 200 响应。
      options.cf = { cacheTtlByStatus: { '201-599': -1 } }
    } else if (!isStatic) {
      options.cache = 'no-store'
    }

    // 可变图片先检查响应再写入，避免强制缓存非公开内容。
    let cache
    if (isImage) {
      try {
        cache = globalThis.caches?.default
        const hit = await cache?.match(url.href)
        if (hit && publicResponse(hit, type)) {
          const result = new Response(method === 'HEAD' ? null : hit.body, hit)
          result.headers.set('X-Robots-Tag', 'noindex')
          result.headers.set('X-Blog-Cache', 'HIT')
          return result
        }
      } catch {
        cache = undefined
      }
    }

    try {
      const upstream = await fetch(target, options)
      const response = new Response(upstream.body, upstream)
      const out = response.headers
      const location = out.get('Location')
      if (location !== null) {
        const next = new URL(location, target)
        if (next.origin !== ORIGIN || !publicRoute(next)) return reject(502)
        out.set('Location', next.pathname + next.search + next.hash)
      }

      const store = type && publicResponse(upstream, type)
      if (store) {
        out.set(
          'Cache-Control',
          isImage ? 'public, max-age=3600' : 'public, max-age=86400'
        )
      } else if (
        !isStatic ||
        !upstream.ok ||
        out.has('Set-Cookie') ||
        /html/i.test(out.get('Content-Type') || '')
      ) {
        out.set('Cache-Control', 'no-store')
        out.delete('CDN-Cache-Control')
        out.delete('Cloudflare-CDN-Cache-Control')
      }
      out.delete('Set-Cookie')
      out.set('X-Robots-Tag', 'noindex')
      if (store && isImage && method === 'GET' && cache && ctx?.waitUntil) {
        try {
          ctx.waitUntil(cache.put(url.href, response.clone()).catch(() => {}))
          out.set('X-Blog-Cache', 'MISS')
        } catch {
          out.set('X-Blog-Cache', 'BYPASS')
        }
      }
      return response
    } catch {
      return reject(502)
    }
  }
}
