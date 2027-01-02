import { blogCollection } from '@/lib/db/notion/blogIdentity'
import { normalizeBlogLinks } from '@/lib/db/notion/normalizeBlogLinks'
import { pageTitle } from '@/lib/utils/pageTitle'

describe('blog identity', () => {
  it('limits the name override to the blog and avoids duplicate browser titles', () => {
    const original = {
      id: '1fd7b7be-72de-48e5-ad29-2897c1002ef0',
      name: [['wxya']],
      description: [['王小扬博客']]
    }
    const blog = blogCollection(original)
    expect(pageTitle(blog.name[0][0], blog.description[0][0])).toBe('Yann')
    expect(pageTitle('关于', blog.name[0][0])).toBe('关于 | Yann')
    expect(original.name).toEqual([['wxya']])
    const other = { ...original, id: 'another' }
    expect(blogCollection(other)).toBe(other)
  })

  it('updates only the library page, local bookmarks and link preview metadata', () => {
    const library = {
      id: '96fadf1d-ff40-4dc0-9d93-49f89ca59a6a',
      type: 'page',
      properties: { title: [['wxya']] }
    }
    normalizeBlogLinks(library)
    expect(library.properties.title).toEqual([['Yann']])
    const preview = {
      href: 'https://www.wxyaonline.top/',
      title: 'wxya | wxya',
      description: '王小扬博客',
      link_author: '王小扬',
      link_provider: 'wxya'
    }
    const external = { ...preview, href: 'https://example.com/' }
    const title = [['王小扬'], ['‣', [['lm', preview]]], ['‣', [['lm', external]]]]
    normalizeBlogLinks({ type: 'text', properties: { title } })
    expect(preview).toMatchObject({
      title: 'Yann',
      description: 'Yann',
      link_author: 'Yann',
      link_provider: 'Yann'
    })
    expect(external.title).toBe('wxya | wxya')
    expect(title[0][0]).toBe('王小扬')
    const properties = {
      title: [['AI产品 | wxya（个人网站）']],
      description: [['王小扬博客']],
      link: [['https://www.wxyaonline.top/ai']]
    }
    normalizeBlogLinks({ type: 'bookmark', properties })
    expect(properties.title).toEqual([['AI产品 | Yann']])
    expect(properties.description).toEqual([['Yann']])
  })
})
