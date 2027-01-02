import fs from 'fs'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { generateSitemapXml } from '@/lib/utils/sitemap.xml'
import { getServerSideProps } from '@/pages/sitemap.xml'

jest.mock('@/blog.config', () => ({
  LINK: 'https://example.com/',
  NOTION_PAGE_ID: 'main,en:second'
}))
jest.mock('@/lib/config', () => ({
  siteConfig: (key, fallback) => fallback
}))
jest.mock('@/lib/db/SiteDataApi', () => ({ fetchGlobalAllData: jest.fn() }))

const site = 'https://example.com'
const article = { type: 'Post', status: 'Published', slug: 'article/one' }
const allPages = [
  article,
  {
    ...article,
    slug: 'article/one',
    publishDate: '2024-01-01',
    lastEditedDate: '2025-03-20T23:59:59Z'
  },
  { ...article, slug: '/article/one/', publishDate: '2024-08-01' },
  {
    ...article,
    type: 'Page',
    slug: 'about',
    lastEditedDate: null,
    publishDate: Date.UTC(2025, 4, 1)
  },
  {
    ...article,
    slug: 'article/A&B',
    lastEditedDate: 'invalid',
    publishDay: '2024-02-03'
  },
  { ...article, slug: 'article/unknown', publishDay: 'invalid' },
  { ...article, slug: 'https://example.com/internal' },
  { ...article, slug: 'hidden', status: 'Invisible' },
  { ...article, slug: 'draft', status: 'Draft' },
  { ...article, slug: 'missing-status', status: undefined },
  { ...article, slug: 'locked', password: 'set' },
  { ...article, slug: 'excluded', noindex: true },
  { ...article, slug: 'menu', type: 'Menu' },
  { ...article, slug: 'child-menu', type: 'SubMenu' },
  { ...article, slug: 'rss/feed.xml' },
  { ...article, slug: 'article/one?pvs=25' },
  { ...article, slug: '#heading' },
  { ...article, slug: 'mailto:abc@example.com' },
  { ...article, slug: '//external.example/path' },
  { ...article, slug: '' }
]

function items(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  expect(doc.querySelector('parsererror')).toBeNull()
  return [...doc.querySelectorAll('url')].map(node => [
    node.querySelector('loc').textContent,
    node.querySelector('lastmod')?.textContent
  ])
}

const expected = [
  [site, undefined],
  [site + '/archive', undefined],
  [site + '/category', undefined],
  [site + '/search', undefined],
  [site + '/tag', undefined],
  [site + '/article/one', '2025-03-20'],
  [site + '/about', '2025-05-01'],
  [site + '/article/A&B', '2024-02-03'],
  [site + '/article/unknown', undefined],
  [site + '/internal', undefined]
]

afterEach(() => jest.restoreAllMocks())

it('writes public HTML destinations with genuine dates in both static copies', () => {
  const write = jest.spyOn(fs, 'writeFileSync').mockImplementation(() => {})
  generateSitemapXml({ allPages })
  expect(write).toHaveBeenCalledTimes(2)
  expect(write.mock.calls[0][1]).toEqual(write.mock.calls[1][1])
  expect(items(write.mock.calls[0][1])).toEqual(expected)
})

it('shares the same filters in the live sitemap and deduplicates across locales', async () => {
  fetchGlobalAllData.mockImplementation(({ pageId }) => ({
    siteInfo: { link: site },
    allPages:
      pageId === 'main'
        ? allPages
        : [article, { ...article, slug: site + '/internal' }]
  }))
  const res = { setHeader: jest.fn(), write: jest.fn(), end: jest.fn() }
  await getServerSideProps({ res })
  expect(items(res.write.mock.calls[0][0])).toEqual([
    ...expected,
    ...['', '/archive', '/category', '/search', '/tag', '/article/one'].map(
      path => [site + '/en' + path, undefined]
    )
  ])
})
