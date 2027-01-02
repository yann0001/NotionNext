jest.mock('@/lib/db/notion/getNotionAPI', () => ({}))
jest.mock('p-limit', () => () => fn => fn())
jest.mock('notion-utils', () => ({
  getBlockValue: jest.fn(entry => entry?.value?.value || entry?.value || entry)
}))

import {
  formatNotionBlock,
  hasExpiredSignedUrls,
  preferStablePdfSignedUrls
} from '@/lib/db/notion/getPostBlocks'
import {
  isExternalVideoEmbedUrl,
  isAppleMusicEmbedUrl,
  normalizeExternalMediaBlock
} from '@/lib/db/notion/normalizeExternalMediaBlock'

describe('formatNotionBlock', () => {
  it('keeps the new official image when a bookmark also changes its destination', () => {
    const value = {
      type: 'bookmark',
      properties: {
        link: [['https://nestjs.inode.club/fundamentals/lifecycle-events']],
        title: [['旧文档']]
      },
      format: {
        bookmark_cover: 'https://nestjs.inode.club/nest-og.png',
        bookmark_icon: 'https://nestjs.inode.club/old.ico'
      }
    }
    const result = formatNotionBlock({ card: { value } })
    expect(result.card.value.properties.link[0][0]).toBe('https://docs.nestjs.com/fundamentals/lifecycle-events')
    expect(result.card.value.format.bookmark_cover).toBe('https://docs.nestjs.com/assets/og-image.jpg')
    expect(result.card.value.format.bookmark_icon).toBeUndefined()
    expect(formatNotionBlock(result)).toEqual(result)
  })

  it('updates exact URL labels when the destination has already migrated', () => {
    const origin = new URL(process.env.NEXT_PUBLIC_LINK || 'https://notion-next-xi-rouge.vercel.app').origin
    const old = 'https://www.wxyaonline.top/sitemap.xml'
    const url = origin + '/sitemap.xml'
    const title = [
      [old, [['a', url]]],
      ['说明', [['a', old]]],
      [old, [['a', 'https://example.com/']]]
    ]
    const value = { id: 'link', type: 'text', properties: { title } }
    const result = formatNotionBlock({ link: { value } })
    expect(result.link.value.properties.title).toEqual([
      [url, [['a', url]]],
      ['说明', [['a', url]]],
      title[2]
    ])
    expect(formatNotionBlock(result)).toEqual(result)
  })

  it('uses the local cover only for the unavailable random image service', () => {
    const origin = new URL(process.env.NEXT_PUBLIC_LINK || 'https://notion-next-xi-rouge.vercel.app').origin
    const custom = 'https://images.unsplash.com/photo-123'
    const page = page_cover => ({ value: { type: 'page', format: { page_cover } } })
    const result = formatNotionBlock({
      post: page('https://source.unsplash.com/random/720x480?t=abc'),
      custom: page(custom)
    })
    expect(result.post.value.format.page_cover).toBe(origin + '/bg_image.jpg')
    expect(result.custom.value.format.page_cover).toBe(custom)
  })

  it('preserves literal error examples and styling without dead download links', () => {
    const url = 'https://github.com/yanyiwu/nodejieba/releases/download/v3.4.4/nodejieba-v3.4.4-node-v93-linux-x64.tar.gz'
    const title = [[url, [['a', url], ['b']]]]
    const value = { id: 'note', type: 'text', properties: { title } }
    const result = formatNotionBlock({ note: { value } })
    expect(result.note.value.properties.title).toEqual([[url, [['b']]]])
    expect(title[0][1]).toHaveLength(2)
  })

  it('updates retired blog cards and images without changing the cached block', () => {
    const old = 'https://www.wxyaonline.top'
    const origin = new URL(process.env.NEXT_PUBLIC_LINK || 'https://notion-next-xi-rouge.vercel.app').origin
    const path = '/692e7e536453476a87751eaa62b19f06?pvs=25#view'
    const preview = {
      href: old + path,
      title: 'null | wxya',
      description: '王小扬博客',
      icon_url: old + '/favicon.ico',
      thumbnail_url: 'https://www.notion.so/images/cover.jpg'
    }
    const card = {
      id: 'card',
      type: 'text',
      properties: {
        link: [[old + path]],
        title: [['‣', [['lm', preview]]], ['更多', [['a', '//wxyaonline.top/about']]]]
      },
      format: { bookmark_icon: old + '/favicon.ico' }
    }
    const image = {
      id: 'image',
      type: 'image',
      properties: { source: [['http://WXYAONLINE.TOP/icon.png']] }
    }
    const result = formatNotionBlock({ card: { value: card }, image: { value: image } })
    expect(result.card.value.properties.link[0][0]).toBe(origin + path)
    expect(result.card.value.properties.title[0][1][0][1]).toEqual({
      ...preview,
      href: origin + path,
      icon_url: origin + '/favicon.ico',
      title: 'Yann',
      description: 'Yann'
    })
    expect(result.card.value.properties.title[1][1][0][1]).toBe(origin + '/about')
    expect(result.card.value.format.bookmark_icon).toBe(origin + '/favicon.ico')
    expect(result.image.value.properties.source[0][0]).toBe(origin + '/icon.png')
    expect(preview.href).toBe(old + path)
  })

  it('updates callout links before generating the title and icon', () => {
    const origin = new URL(process.env.NEXT_PUBLIC_LINK || 'https://notion-next-xi-rouge.vercel.app').origin
    const value = {
      id: 'note',
      type: 'callout',
      callout: {
        icon: { type: 'external', external: { url: 'https://wxyaonline.top/icon.png' } },
        rich_text: [{ plain_text: '关于', href: 'https://wxyaonline.top/about' }]
      }
    }
    const note = formatNotionBlock({ note: { value } }).note.value
    expect(note.format.page_icon).toBe(origin + '/icon.png')
    expect(note.properties.title[0][1][0][1]).toBe(origin + '/about')
    expect(JSON.stringify(note)).not.toContain('wxyaonline.top')
  })

  it('preserves prose and links to unrelated hosts', () => {
    const title = [
      ['https://www.wxyaonline.top/example'],
      ['external', [['a', 'https://www.wxyaonline.top.example.org/test']]],
      ['other', [['a', 'https://example.org/?url=https://wxyaonline.top/']]]
    ]
    const value = { id: 'text', type: 'text', properties: { title } }
    expect(formatNotionBlock({ text: { value } }).text.value.properties.title).toEqual(title)
  })

  it('detects Apple Music single-track embed URLs', () => {
    expect(
      isAppleMusicEmbedUrl(
        'https://embed.music.apple.com/us/song/neon-blue/324357768'
      )
    ).toBe(true)

    expect(
      isAppleMusicEmbedUrl(
        'https://embed.music.apple.com/us/album/girls-come-too/324357208'
      )
    ).toBe(false)
  })

  it('rewrites Apple Music song video blocks to embeds directly', () => {
    const blockValue = {
      type: 'video',
      properties: {
        source: [
          ['https://embed.music.apple.com/us/song/neon-blue/324357768']
        ]
      }
    }

    normalizeExternalMediaBlock(blockValue)

    expect(blockValue.type).toBe('embed')
  })

  it('rewrites external video player pages to embeds directly', () => {
    const url =
      'https://www.happinessrailway.com/dplayer.htm?n=https%3A%2F%2Fvip.lz-cdn16.com%2F20230312%2F12364_a86fbcc4%2Findex.m3u8'
    const blockValue = {
      type: 'video',
      properties: {
        source: [[url]]
      }
    }

    expect(isExternalVideoEmbedUrl(url)).toBe(true)
    normalizeExternalMediaBlock(blockValue)

    expect(blockValue.type).toBe('embed')
  })

  it('leaves non-matching video blocks unchanged during direct normalization', () => {
    const blockValue = {
      type: 'video',
      properties: {
        source: [['https://www.youtube.com/watch?v=dQw4w9WgXcQ']]
      }
    }

    normalizeExternalMediaBlock(blockValue)

    expect(blockValue.type).toBe('video')
  })

  it('normalizes Apple Music song embeds from video blocks to embed blocks', () => {
    const formatted = formatNotionBlock({
      'apple-music-song': {
        value: {
          id: 'apple-music-song',
          type: 'video',
          properties: {
            source: [[
              'https://embed.music.apple.com/us/song/never-gonna-give-you-up/1559523357?i=1559523359'
            ]]
          }
        }
      }
    })

    expect(formatted['apple-music-song'].value.type).toBe('embed')
  })

  it('normalizes external video player pages from video blocks to embed blocks', () => {
    const formatted = formatNotionBlock({
      'external-player': {
        value: {
          id: 'external-player',
          type: 'video',
          properties: {
            source: [[
              'https://www.happinessrailway.com/dplayer.htm?n=https%3A%2F%2Fvip.lz-cdn16.com%2F20230312%2F12364_a86fbcc4%2Findex.m3u8'
            ]]
          }
        }
      }
    })

    expect(formatted['external-player'].value.type).toBe('embed')
  })

  it('relinks synced block content children to the original parent', () => {
    const formatted = formatNotionBlock({
      page: {
        value: {
          id: 'page',
          type: 'page',
          content: ['sync']
        }
      },
      sync: {
        value: {
          id: 'sync',
          type: 'sync_block',
          parent_id: 'page',
          content: ['notice-line']
        }
      },
      'notice-line': {
        value: {
          id: 'notice-line',
          type: 'text',
          parent_id: 'sync',
          properties: {
            title: [['Notice']]
          }
        }
      }
    })

    expect(formatted.page.value.content).toEqual(['sync_child_0'])
    expect(formatted.sync).toBeUndefined()
    expect(formatted['notice-line']).toBeUndefined()
    expect(formatted.sync_child_0.value.id).toBe('sync_child_0')
    expect(formatted.sync_child_0.value.parent_id).toBe('page')
  })

  it('relinks synced block inline children to the original parent', () => {
    const formatted = formatNotionBlock({
      page: {
        value: {
          id: 'page',
          type: 'page',
          content: ['sync']
        }
      },
      sync: {
        value: {
          id: 'sync',
          type: 'sync_block',
          parent_id: 'page',
          children: [
            {
              value: {
                id: 'inline-child',
                type: 'text',
                parent_id: 'sync',
                properties: {
                  title: [['Inline notice']]
                }
              }
            }
          ]
        }
      }
    })

    expect(formatted.page.value.content).toEqual(['sync_child_0'])
    expect(formatted.sync).toBeUndefined()
    expect(formatted.sync_child_0.value.id).toBe('sync_child_0')
    expect(formatted.sync_child_0.value.parent_id).toBe('page')
  })

  it('keeps regular hosted videos as video blocks', () => {
    const formatted = formatNotionBlock({
      'hosted-video': {
        value: {
          id: 'hosted-video',
          type: 'video',
          properties: {
            source: [['https://cdn.example.com/videos/demo.mp4']]
          }
        }
      }
    })

    expect(formatted['hosted-video'].value.type).toBe('video')
  })

  it('marks newer Notion callouts with removed icons', () => {
    const formatted = formatNotionBlock({
      callout: {
        value: {
          id: 'callout',
          type: 'callout',
          format: {
            page_icon: '💡'
          },
          callout: {
            icon: null,
            color: 'gray_background',
            rich_text: [
              {
                plain_text: 'No icon',
                annotations: { bold: true }
              }
            ]
          }
        }
      }
    })

    expect(formatted.callout.value.format.page_icon).toBeUndefined()
    expect(formatted.callout.value.format.callout_no_icon).toBe(true)
    expect(formatted.callout.value.format.block_color).toBe('gray_background')
    expect(formatted.callout.value.properties.title).toEqual([
      ['No icon', [['b']]]
    ])
  })

  it('maps newer Notion callout emoji icons to legacy renderer fields', () => {
    const formatted = formatNotionBlock({
      callout: {
        value: {
          id: 'callout',
          type: 'callout',
          callout: {
            icon: {
              type: 'emoji',
              emoji: '✅'
            }
          }
        }
      }
    })

    expect(formatted.callout.value.format.page_icon).toBe('✅')
    expect(formatted.callout.value.format.callout_no_icon).toBeUndefined()
  })

  it('rewrites newer Notion pdf file URLs to signed URLs', () => {
    const formatted = formatNotionBlock({
      pdf: {
        value: {
          id: 'pdf-block',
          type: 'pdf',
          properties: {
            source: [[
              'https://prod-files-secure.s3.us-west-2.amazonaws.com/space/file.pdf'
            ]]
          }
        }
      }
    })

    expect(formatted.pdf.value.properties.source[0][0]).toBe(
      'https://notion.so/signed/https%3A%2F%2Fprod-files-secure.s3.us-west-2.amazonaws.com%2Fspace%2Ffile.pdf?table=block&id=pdf-block'
    )
  })

  it('does not rewrite lookalike Notion file URLs', () => {
    const url = 'https://evil.example/secure.notion-static.com/file.pdf'
    const formatted = formatNotionBlock({
      pdf: {
        value: {
          id: 'pdf-block',
          type: 'pdf',
          properties: {
            source: [[url]]
          }
        }
      }
    })

    expect(formatted.pdf.value.properties.source[0][0]).toBe(url)
  })

  it('detects expired cached Notion signed URLs', () => {
    expect(
      hasExpiredSignedUrls({
        signed_urls: {
          pdf: 'https://file.notion.so/f/file.pdf?expirationTimestamp=1'
        }
      })
    ).toBe(true)
  })

  it('uses stable Notion signed entry for pdf preview URLs', () => {
    const recordMap = {
      signed_urls: {
        pdf: 'https://file.notion.so/f/file.pdf?expirationTimestamp=1'
      },
      block: {
        pdf: {
          value: {
            id: 'pdf',
            type: 'pdf',
            properties: {
              source: [['https://prod-files-secure.s3.us-west-2.amazonaws.com/file.pdf']]
            }
          }
        }
      }
    }

    preferStablePdfSignedUrls(recordMap)

    expect(recordMap.signed_urls.pdf).toBe(
      'https://notion.so/signed/https%3A%2F%2Fprod-files-secure.s3.us-west-2.amazonaws.com%2Ffile.pdf?table=block&id=pdf'
    )
  })

  it.each(['tab', 'tabs'])(
    'maps Notion %s containers to internal tabs embeds',
    originalType => {
      const formatted = formatNotionBlock({
        tabs: {
          value: {
            id: 'tabs',
            type: originalType,
            format: {
              block_color: 'gray_background'
            },
            content: ['tab-a', 'tab-b']
          }
        },
        'tab-a': {
          value: {
            id: 'tab-a',
            type: 'text',
            parent_id: 'tabs',
            properties: {
              title: [['First']]
            }
          }
        }
      })

      expect(formatted.tabs.value.type).toBe('embed')
      expect(formatted.tabs.value.content).toEqual(['tab-a', 'tab-b'])
      expect(formatted.tabs.value.format).toMatchObject({
        block_color: 'gray_background',
        embed_variant: 'notion_tabs',
        notion_next_original_type: originalType
      })
      expect(formatted['tab-a'].value.type).toBe('text')
    }
  )
})
