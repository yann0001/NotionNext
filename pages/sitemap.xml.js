import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { buildSitemapFields } from '@/lib/sitemap-fields'
import { extractLangId, extractLangPrefix } from '@/lib/utils/pageId'
import { getServerSideSitemap } from 'next-sitemap'

export const getServerSideProps = async ctx => {
  const sites = []
  for (const siteId of BLOG.NOTION_PAGE_ID.split(',')) {
    const siteData = await fetchGlobalAllData({
      pageId: extractLangId(siteId),
      from: 'sitemap.xml'
    })
    sites.push({
      baseUrl: siteConfig(
        'LINK',
        siteData.siteInfo?.link,
        siteData.NOTION_CONFIG
      ),
      locale: extractLangPrefix(siteId),
      allPages: siteData.allPages
    })
  }

  ctx.res.setHeader(
    'Cache-Control',
    'public, max-age=3600, stale-while-revalidate=59'
  )
  return getServerSideSitemap(ctx, buildSitemapFields(sites))
}

export default function Sitemap() {
  return null
}
