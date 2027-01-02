import fs from 'fs'
import { Feed } from 'feed'
import { generateRss, shouldGenerateRssForLocale } from '@/lib/utils/rss'
import { fetchGlobalAllData, getPostBlocks } from '@/lib/db/SiteDataApi'
import { formatNotionBlock } from '@/lib/db/notion/getPostBlocks'
import { adapterNotionBlockMap } from '@/lib/utils/notion.util'
import rssHandler from '@/pages/api/rss'

const addItemMock = jest.fn()
const rss2Mock = jest.fn(() => '<rss>ok</rss>')
const atom1Mock = jest.fn(() => '<atom>ok</atom>')
const json1Mock = jest.fn(() => '{"ok":true}')

jest.mock('feed', () => ({
  Feed: jest.fn().mockImplementation(() => ({
    addItem: addItemMock,
    rss2: rss2Mock,
    atom1: atom1Mock,
    json1: json1Mock
  }))
}))

jest.mock('react-dom/server', () => ({
  __esModule: true,
  default: {
    renderToString: jest.fn(() => '<div>rss-content</div>')
  }
}))

jest.mock('@/components/NotionPage', () => ({
  __esModule: true,
  default: () => null
}))

jest.mock('@/lib/db/SiteDataApi', () => ({
  fetchGlobalAllData: jest.fn(),
  getPostBlocks: jest.fn()
}))

jest.mock('@/lib/db/notion/getPostBlocks', () => ({
  formatNotionBlock: jest.fn(block => block)
}))

jest.mock('@/lib/utils/notion.util', () => ({
  adapterNotionBlockMap: jest.fn(blockMap => blockMap)
}))

describe('generateRss', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(fs, 'statSync').mockImplementation(() => {
      throw new Error('ENOENT')
    })
    jest.spyOn(fs, 'mkdirSync').mockImplementation(() => {})
    jest.spyOn(fs, 'writeFileSync').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('normalizes site, subpath and article links in static feeds', async () => {
    await generateRss({
      NOTION_CONFIG: { SUB_PATH: '/blog', RSS_FULL_CONTENT: 'false' },
      siteInfo: { link: 'https://example.com/' },
      latestPosts: [
        { slug: '/article/hello', publishDay: '2026-08-25' },
        { slug: 'https://other.example/article/outside' }
      ]
    })

    expect(Feed).toHaveBeenCalledWith(
      expect.objectContaining({
        link: 'https://example.com/blog',
        favicon: 'https://example.com/favicon.png'
      })
    )
    expect(addItemMock).toHaveBeenCalledTimes(1)
    expect(addItemMock).toHaveBeenCalledWith(
      expect.objectContaining({ link: 'https://example.com/article/hello' })
    )
  })

  it('normalizes article links in the RSS API', async () => {
    fetchGlobalAllData.mockResolvedValue({
      siteInfo: { link: 'https://example.com/' },
      allPages: [{ slug: '/article/hello', type: 'Post', status: 'Published' }]
    })
    const res = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      send: jest.fn()
    }

    await rssHandler({ method: 'GET', query: {} }, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(addItemMock).toHaveBeenCalledWith(
      expect.objectContaining({ link: 'https://example.com/article/hello' })
    )
  })

  it('adapts and formats blockMap before rendering RSS content', async () => {
    const rawBlockMap = {
      block: {
        x1: { id: 'x1', type: 'text' }
      }
    }
    const adaptedBlockMap = {
      block: {
        y1: { id: 'y1', type: 'text' }
      }
    }
    const formattedBlock = {
      y1: { id: 'y1', type: 'text', properties: {} }
    }

    getPostBlocks.mockResolvedValue(rawBlockMap)
    adapterNotionBlockMap.mockReturnValue(adaptedBlockMap)
    formatNotionBlock.mockReturnValue(formattedBlock)

    await generateRss({
      NOTION_CONFIG: {
        AUTHOR: 'author',
        LANG: 'zh-CN',
        SUB_PATH: '',
        CONTACT_EMAIL: ''
      },
      siteInfo: {
        title: 'site',
        description: 'desc',
        link: 'https://example.com'
      },
      latestPosts: [
        {
          id: 'post-1',
          slug: 'hello',
          title: 'Hello',
          summary: 'Summary',
          publishDay: '2026-02-18'
        }
      ]
    })

    expect(getPostBlocks).toHaveBeenCalledWith('post-1', 'rss-content')
    expect(adapterNotionBlockMap).toHaveBeenCalledWith(rawBlockMap)
    expect(formatNotionBlock).toHaveBeenCalledWith(
      expect.objectContaining({
        y1: expect.objectContaining({ id: 'y1', type: 'text' })
      })
    )
    expect(addItemMock).toHaveBeenCalledWith(
      expect.objectContaining({
        content: '<div>rss-content</div>'
      })
    )
    expect(fs.writeFileSync).toHaveBeenCalledTimes(3)
  })

  it('uses summary without fetching blocks when RSS_FULL_CONTENT is disabled', async () => {
    await generateRss({
      NOTION_CONFIG: {
        AUTHOR: 'author',
        LANG: 'zh-CN',
        SUB_PATH: '',
        CONTACT_EMAIL: '',
        RSS_FULL_CONTENT: 'false'
      },
      siteInfo: {
        title: 'site',
        description: 'desc',
        link: 'https://example.com'
      },
      latestPosts: [
        {
          id: 'post-1',
          slug: 'hello',
          title: 'Hello',
          summary: 'Summary',
          publishDay: '2026-08-25'
        }
      ]
    })

    expect(getPostBlocks).not.toHaveBeenCalled()
    expect(adapterNotionBlockMap).not.toHaveBeenCalled()
    expect(formatNotionBlock).not.toHaveBeenCalled()
    expect(addItemMock).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Summary',
        content: 'Summary'
      })
    )
    expect(fs.writeFileSync).toHaveBeenCalledTimes(3)
  })

  it('generates RSS only for the default locale during multi-locale builds', () => {
    expect(shouldGenerateRssForLocale({ locale: undefined })).toBe(true)
    expect(
      shouldGenerateRssForLocale({ locale: 'zh-CN', defaultLocale: 'zh-CN' })
    ).toBe(true)
    expect(
      shouldGenerateRssForLocale({ locale: 'en', defaultLocale: 'zh-CN' })
    ).toBe(false)
  })
})
