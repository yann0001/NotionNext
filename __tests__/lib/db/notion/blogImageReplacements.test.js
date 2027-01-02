import { repairBlogImages } from '@/lib/db/notion/blogImageReplacements'

describe('repairBlogImages', () => {
  it('uses the last verified revision for the original TypeScript illustrations only', () => {
    const folder = 'resume/my-project/AIgongkong/'
    const old =
      'https://fastly.jsdelivr.net/gh/xiangshu233/blogAssets/' + folder
    const raw =
      'https://raw.githubusercontent.com/xiangshu233/blogAssets/b6113354475701d3cddc697bf475979b7f3282c6/' +
      folder
    for (const name of [
      '202312101846296.webp',
      '202312101726419.png',
      'other.png'
    ]) {
      const source = [[old + name]]
      repairBlogImages({ type: 'image', properties: { source } })
      expect(source[0][0]).toBe((name === 'other.png' ? old : raw) + name)
    }
  })

  it.each([
    ['6c64058d-3b36-425e-9867-287de1e95059', '1460000041472493', 16],
    ['609be081-759e-45f3-8a09-29944e933f3e', '1460000041472494', 12],
    ['53ca99df-75ea-4bb9-b2f2-5342228b0525', '1460000041472495', 11]
  ])(
    'links the missing screenshot in %s to the correct Node.js version',
    (id, file, version) => {
      const url = 'https://segmentfault.com/img/remote/' + file
      const block = { id, type: 'image', properties: { source: [[url]] } }
      repairBlogImages(block)
      repairBlogImages(block)
      expect(block.type).toBe('text')
      expect(block.properties.source).toBeUndefined()
      expect(block.properties.title[0][0]).toContain('原截图已失效')
      expect(block.properties.title[1][1]).toEqual([
        [
          'a',
          `https://nodejs.org/docs/latest-v${version}.x/api/buffer.html#buffer_buffer_constants_max_length`
        ]
      ])
      const changed = {
        id,
        type: 'image',
        properties: { source: [[url + '?version=2']] }
      }
      repairBlogImages(changed)
      expect(changed.type).toBe('image')
    }
  )

  it.each([
    ['mvc', 'bg2015020105'],
    ['mvp', 'bg2015020109'],
    ['mvvm', 'bg2015020110']
  ])(
    'restores the corresponding %s diagram without changing other image sources',
    (name, file) => {
      const original =
        'https://blog.nodejitsu.com/content/images/2014/Feb/' + name + '.png'
      const thumbnail = 'https://example.org/thumb.png'
      const image = {
        type: 'image',
        properties: { source: [[original]] },
        format: { display_source: thumbnail }
      }
      repairBlogImages(image)
      expect(image.properties.source[0][0]).toBe(
        'https://www.ruanyifeng.com/blogimg/asset/2015/' + file + '.png'
      )
      expect(image.format.display_source).toBe(thumbnail)
    }
  )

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
