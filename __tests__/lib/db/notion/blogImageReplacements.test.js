import { repairBlogImages } from '@/lib/db/notion/blogImageReplacements'

describe('repairBlogImages', () => {
  it('updates broken bookmark previews while retaining the original content', () => {
    const properties = {
      title: [['NestJS']],
      link: [['https://docs.nestjs.com/pipes']]
    }
    const block = {
      type: 'bookmark',
      properties,
      format: {
        bookmark_cover: 'http://nestjs.com/img/nest-og.png',
        bookmark_icon:
          'https://nestjs.inode.club/apple-touch-icon-precomposed.png'
      }
    }
    repairBlogImages(block)
    expect(block.format).toEqual({
      bookmark_cover: 'https://docs.nestjs.com/assets/og-image.jpg',
      bookmark_icon: 'https://docs.nestjs.com/assets/favicons/favicon-32x32.png'
    })
    expect(block.properties).toBe(properties)
  })

  it('also repairs metadata retained when a bookmark becomes text', () => {
    const title = encodeURIComponent('Node.js — Flame Graphs')
    const block = {
      type: 'text',
      format: {
        bookmark_cover: `https://nodejs.org/zh-cn/next-data/og?type=announcement&title=${title}`
      }
    }
    repairBlogImages(block)
    expect(block.format.bookmark_cover).toBe(
      'https://nodejs.org/en/next-data/og/announcement/' + title
    )
  })

  it('repairs inline previews in titles and captions without affecting other marks', () => {
    const image =
      'https://i0.hdslb.com/bfs/archive/19f0f8d6137055223adb5d9eb3bf38a13d1c4c52.jpg@100w_100h_1c.png'
    const preview = {
      href: 'https://www.bilibili.com/',
      icon_url: image + '@57w_57h_1c.png'
    }
    const inner =
      '/api/og?division=Documentation&title=' + encodeURIComponent('定价')
    const thumbnail =
      'https://anthropic.mintlify.app/_next/image?url=' +
      encodeURIComponent(inner)
    const pricing = {
      href: 'https://docs.anthropic.com/',
      thumbnail_url: thumbnail
    }
    const block = {
      type: 'image',
      properties: {
        title: [['video', [['b'], ['lm', preview]]]],
        caption: [['pricing', [['lm', pricing]]]],
        source: [[thumbnail]]
      }
    }
    repairBlogImages(block)
    repairBlogImages(block)
    expect(preview).toEqual({
      href: 'https://www.bilibili.com/',
      icon_url: image
    })
    expect(pricing.thumbnail_url).toBe(
      'https://platform.claude.com/web-api/og/docs/zh-CN/about-claude/pricing'
    )
    expect(block.properties.title[0][1][0]).toEqual(['b'])
    expect(block.properties.source).toEqual([[thumbnail]])
  })

  it('omits only a known unavailable decoration', () => {
    const preview = {
      href: 'https://ai.google.dev/gemini-api/docs/pricing',
      title: 'Pricing',
      thumbnail_url:
        'https://ai.google.dev/static/site-assets/images/share-gemini-api-2.png?hl=zh-CN'
    }
    repairBlogImages({
      properties: { title: [['Pricing', [['lm', preview]]]] }
    })
    expect(preview).toEqual({
      href: 'https://ai.google.dev/gemini-api/docs/pricing',
      title: 'Pricing'
    })
  })

  it('preserves unrelated, malformed and temporarily inaccessible URLs', () => {
    for (const url of [
      'https://unrelated.example/img/nest-og.png',
      'https://anthropic.mintlify.app/_next/image?url=%2Fapi%2Fog%3Ftitle%3Dother',
      'https://npm-compare.com/img/npm-compare/favicon.png',
      'attachment:test:example.png',
      'https://['
    ]) {
      const format = { bookmark_cover: url }
      repairBlogImages({ type: 'bookmark', format })
      expect(format.bookmark_cover).toBe(url)
    }
  })
})
