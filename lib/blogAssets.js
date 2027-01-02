import manifest from '@/cloudflare/blog-assets/manifest.json'

// 保留本站原始路径，部署时可通过 NEXT_PUBLIC_BLOG_ASSETS=off 独立回退。
const active = process.env.NEXT_PUBLIC_BLOG_ASSETS !== 'off'
const origin = manifest.notion
const cdn = manifest.cdn
const coverPaths = Object.keys(manifest.covers).map(
  name => '/images/page-cover/' + name
)
export const coverFallbacks = active
  ? Object.fromEntries(coverPaths.map(path => [cdn + path, origin + path]))
  : {}

export function publicCover(url) {
  if (!active || typeof url !== 'string') return url
  const path = url.startsWith(origin + '/') ? url.slice(origin.length) : url
  return coverPaths.includes(path) ? cdn + path : url
}

export function fontAssets(style, mode = process.env.NEXT_PUBLIC_BLOG_ASSETS) {
  if (style !== '/vendor/fontawesome/css/all.min.css') return { style }
  // 两个入口都有本地副本，优先复用页面连接，避免图标依赖额外的域名。
  if (mode !== 'cdn') {
    return { style, preload: '/vendor/fontawesome/webfonts/fa-solid-900.woff2' }
  }
  const base = cdn + manifest.fontPath
  return {
    style: base + '/css/all.min.css',
    preload: base + '/webfonts/fa-solid-900.woff2',
    integrity: manifest.cssIntegrity
  }
}
