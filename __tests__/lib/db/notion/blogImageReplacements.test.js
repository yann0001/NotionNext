import { repairBlogImages } from '@/lib/db/notion/blogImageReplacements'

describe('repairBlogImages', () => {
  it('restores only the exact missing URL diagram and preserves its caption', () => {
    const original = 'https://s3.mdedit.online/blog/image-20200412171942421.png'
    const image = {
      type: 'image',
      properties: { source: [[original]], caption: [['URL']] },
      format: { display_source: original }
    }
    repairBlogImages(image)
    repairBlogImages(image)
    const source = image.properties.source[0][0]
    expect(source).toMatch(
      /^https:\/\/helloworldnet\.staticone\.net\/legacy-blog-images\/.+\.png$/
    )
    expect(image.format.display_source).toBe(source)
    expect(image.properties.caption).toEqual([['URL']])
    const other = original + '?version=next'
    image.properties.source = [[other]]
    repairBlogImages(image)
    expect(image.properties.source).toEqual([[other]])
  })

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

  it('repairs both uses of the same logo and retains working cover images', () => {
    const old = 'https://www.digit77.com/lib/img/logo.svg'
    const fixed = 'https://www.digit77.com/images/logo-s.png'
    const format = { bookmark_icon: old, bookmark_cover: old }
    repairBlogImages({ type: 'bookmark', format })
    expect(format).toEqual({ bookmark_icon: fixed, bookmark_cover: fixed })
    format.bookmark_icon = 'https://docs.docker.com/favicons/docs@2x.ico'
    repairBlogImages({ type: 'bookmark', format })
    expect(format).toEqual({
      bookmark_icon: 'https://docs.docker.com/assets/images/favicon-48x48.png',
      bookmark_cover: fixed
    })
  })

  it('matches the exact shared card title and preserves the linked page', () => {
    const href = 'https://agentskills.io/home'
    const api =
      'https://agent-skills.mintlify.app/mintlify-assets/_next/image?url='
    const stale = {
      href,
      thumbnail_url:
        api + encodeURIComponent('/_mintlify/api/og?title=Overview')
    }
    const other =
      api + encodeURIComponent('/_mintlify/api/og?title=Overview%20of%20tools')
    const current = { href, thumbnail_url: other }
    repairBlogImages({
      properties: {
        title: [
          ['a', [['lm', stale]]],
          ['b', [['lm', current]]]
        ]
      }
    })
    expect(stale).toEqual({ href })
    expect(current).toEqual({ href, thumbnail_url: other })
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
