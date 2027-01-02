import {
  normalizeBlogLinks,
  prepareFriendLinks
} from '@/lib/db/notion/normalizeBlogLinks'

describe('Notion 数据库和子页面', () => {
  it.each(['page', 'table_row'])('只替换 %s 单元格中的结构化链接', type => {
    const old = 'https://github.com/wang1223440313'
    const now = 'https://github.com/yann0001'
    const block = { type, properties: { key: [[old, [['a', old]]], [old]] } }
    normalizeBlogLinks(block)
    expect(block.properties.key).toEqual([[now, [['a', now]]], [old]])
  })

  it('同一条链接同时替换目标和图标时保留新站图标', () => {
    const info = {
      href: 'https://www.typeorm.org/transactions',
      icon_url: 'https://www.typeorm.org/img/favicon.ico',
      thumbnail_url: 'https://www.typeorm.org/obsolete.png'
    }
    const block = {
      type: 'text',
      properties: { title: [['‣', [['lm', info]]]] }
    }
    normalizeBlogLinks(block)
    expect(info.href).toBe('https://typeorm.io/docs/transactions/')
    expect(info.icon_url).toBe('https://typeorm.io/img/favicon.ico')
    expect(info.thumbnail_url).toBeUndefined()
  })

  it('友链卡片跳转到真实网站，过滤空行和过期域名，其他表格不变', () => {
    const row = url => ({
      value: { properties: { title: [['友链']], col: [[url]] } }
    })
    const group = { blockIds: ['ok', 'empty', 'retired', 'local'] }
    const map = {
      collection: {
        table: { value: { schema: { col: { name: 'URL-TEXT' } } } }
      },
      collection_query: {
        table: { view: { collection_group_results: group } }
      },
      block: {
        ok: row('https://example.org/blog'),
        local: row('javascript:example'),
        retired: row('https://www.cmrsilo.top/'),
        empty: { value: {} }
      }
    }
    const post = { slug: 'other', blockMap: map }
    prepareFriendLinks(post)
    expect(group.blockIds).toHaveLength(4)
    post.slug = 'links'
    prepareFriendLinks(post)
    expect(group.blockIds).toEqual(['ok', 'local'])
    expect(post.friendLinks).toEqual({ ok: 'https://example.org/blog' })
    expect(map.block.retired).toBeDefined()
  })
})
