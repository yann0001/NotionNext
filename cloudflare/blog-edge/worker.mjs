const ORIGIN = 'https://notion-next-xi-rouge.vercel.app'
// 只为备用站提供 Google 指定的公开文件，避免在其他部署上验证所有权。
const GOOGLE_FILE = 'google8d937b96344b7f42.html'
const GOOGLE_URL =
  'https://notionnext-blog.yann-blog.workers.dev/' + GOOGLE_FILE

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
  async fetch(request) {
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
    const options = { method, headers, redirect: 'manual' }
    if (!isStatic) options.cache = 'no-store'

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

      // 仅允许有版本号的 Next 静态资源沿用源站的缓存策略。
      if (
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
      return response
    } catch {
      return reject(502)
    }
  }
}
