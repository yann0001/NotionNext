/**
 * @jest-environment node
 */

import { adjustPageProperties } from '@/lib/db/notion/getPageProperties'

jest.mock('notion-utils', () => ({
  getDateValue: jest.fn(),
  getTextContent: jest.fn()
}))

jest.mock('@/lib/db/notion/getNotionAPI', () => ({
  __esModule: true,
  default: {
    getUsers: jest.fn()
  }
}))

describe('adjustPageProperties', () => {
  it.each([
    ['Page', '/links', 'links', '/links'],
    ['Post', '/guide', 'article/guide', '/article/guide'],
    ['Page', '/', '/', '/'],
    ['Page', 'https://example.com/blog', 'https://example.com/blog', 'https://example.com/blog'],
    ['Page', 'https://github.com/wang1223440313', 'https://github.com/yann0001', 'https://github.com/yann0001'],
    ['Menu', '/links', '/links', '/links'],
    ['SubMenu', '/links', '/links', '/links']
  ])('normalizes the route but preserves navigation for %s %s', (type, slug, expectedSlug, href) => {
    const page = { id: 'page-id', type, slug }
    adjustPageProperties(page, { POST_URL_PREFIX: 'article', PSEUDO_STATIC: false })
    expect(page.slug).toBe(expectedSlug)
    expect(page.href).toBe(href)
  })

  it('does not strip the leading slashes of a protocol-relative slug', () => {
    const page = { id: 'page-id', type: 'Page', slug: '//example.com/blog' }
    adjustPageProperties(page, { PSEUDO_STATIC: false })
    expect(page.slug).toBe('//example.com/blog')
  })

  it('uses category mapping for pages only when the page category is mapped', () => {
    const NOTION_CONFIG = {
      POST_URL_PREFIX: '%category%/%year%/%month%/%day%',
      POST_URL_PREFIX_MAPPING_CATEGORY: {
        Guide: 'manual'
      },
      PSEUDO_STATIC: false
    }

    const mappedPage = {
      id: 'page-id',
      type: 'Page',
      slug: 'a-manual',
      category: 'Guide'
    }
    const plainPage = {
      id: 'plain-id',
      type: 'Page',
      slug: 'a-book',
      category: 'Book'
    }

    adjustPageProperties(mappedPage, NOTION_CONFIG)
    adjustPageProperties(plainPage, NOTION_CONFIG)

    expect(mappedPage.slug).toBe('manual/a-manual')
    expect(mappedPage.href).toBe('/manual/a-manual')
    expect(plainPage.slug).toBe('a-book')
    expect(plainPage.href).toBe('/a-book')
  })
})
