import { buildSitemapLoc, toSitemapDateString } from './sitemap-utils'

const sections = ['', 'archive', 'category', 'search', 'tag']

function getLastModified(post) {
  for (const date of [post.lastEditedDate, post.publishDate, post.publishDay]) {
    if (!date) continue
    const day = toSitemapDateString(date, null)
    if (day) return day
  }
}

// 动态和构建期站点地图共用同一套公开网址及日期规则。
export function buildSitemapFields(sites) {
  const fields = new Map()
  for (const { baseUrl, locale, allPages } of sites) {
    function add(slug, lastmod) {
      const url = buildSitemapLoc({ baseUrl, locale, slug })
      if (!url || /[?#]|\/rss\/feed\.xml\/?$/i.test(url)) return

      // 当前 next-sitemap 会把 loc 直接拼入 XML。
      const loc = url.replace(/\/+$/, '').replace(/&/g, '&amp;')
      const previous = fields.get(loc)
      if (previous && (!lastmod || previous.lastmod >= lastmod)) return
      fields.set(loc, lastmod ? { loc, lastmod } : { loc })
    }

    for (const slug of sections) add(slug)
    for (const post of allPages ?? []) {
      const slug = typeof post?.slug === 'string' && post.slug.trim()
      if (!slug || post.password || post.noindex) continue
      // Notion 已将自定义状态映射成 Published。兼容旧静态列表中的纯链接。
      const legacyLink = post.type === undefined && post.status === undefined
      if (!legacyLink && post.status !== 'Published') continue
      if (['Menu', 'SubMenu', 'Notice'].includes(post.type)) continue
      if (/^(?!https?:\/\/)[a-z][a-z\d+.-]*:/i.test(slug)) continue
      add(slug, getLastModified(post))
    }
  }
  return [...fields.values()]
}
