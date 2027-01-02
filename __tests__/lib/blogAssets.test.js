import { coverFallbacks, fontAssets, publicCover } from '@/lib/blogAssets'
import { normalizeBlogLinks } from '@/lib/db/notion/normalizeBlogLinks'
import { mapImgUrl } from '@/lib/db/notion/mapImage'

jest.mock('@/lib/config', () => ({ siteConfig: () => 1080 }))

const cdn = 'https://yann-assets.yann-blog.workers.dev'
const path = '/images/page-cover/nasa_fingerprints_of_water_on_the_sand.jpg'
const original = 'https://www.notion.so' + path

test.each(['git-flow', 'worktree-layout'])(
  'Git 插图 %s 使用当前站点的静态路径，不经过 Notion 图片代理',
  name => {
    const local = '/images/git-worktrees/' + name + '.svg'
    const source = 'https://notion-next-xi-rouge.vercel.app' + local
    const block = { type: 'image', id: 'diagram' }
    expect(mapImgUrl(source, block)).toBe(local)
    expect(mapImgUrl(local, block)).toBe(local)
    expect(mapImgUrl('https://example.org' + local, block)).not.toBe(local)
    expect(mapImgUrl(source + '?version=2', block)).not.toBe(local)
  }
)

test('公共封面可从资源域名回退到原图，重复转换不附加参数', () => {
  for (const url of [path, original, cdn + path]) {
    expect(mapImgUrl(url, { id: 'about' })).toBe(cdn + path)
  }
  expect(coverFallbacks[cdn + path]).toBe(original)
  expect(Object.keys(coverFallbacks)).toHaveLength(4)
})

test.each([
  original + '?signature=private',
  'https://www.notion.so/image/attachment%3Aabc',
  'https://example.org' + path,
  'https://www.notion.so/images/page-cover/other.jpg',
  '//www.notion.so' + path,
  undefined
])('不代理未登记的地址 %s', url => {
  expect(publicCover(url)).toBe(url)
})

test('预览缩略图使用静态站，原文链接不变', () => {
  const preview = { href: original, thumbnail_url: original }
  const block = {
    type: 'text',
    properties: { title: [['预览', [['lm', preview]]]] }
  }
  normalizeBlogLinks(block)
  expect(preview).toEqual({ href: original, thumbnail_url: cdn + path })
})

test('保留自定义字体配置，默认从当前入口预加载实心图标', () => {
  const style = 'https://example.org/css/custom.css'
  expect(fontAssets(style)).toEqual({ style })
  expect(fontAssets(style, 'cdn')).toEqual({ style })
  const local = '/vendor/fontawesome/css/all.min.css'
  const expected = {
    style: local,
    preload: '/vendor/fontawesome/webfonts/fa-solid-900.woff2'
  }
  expect(fontAssets(local, '')).toEqual(expected)
  expect(fontAssets(local, 'off')).toEqual(expected)
})

test('显式选择 CDN 时保留带完整性校验的版本化字体样式', () => {
  const font = fontAssets('/vendor/fontawesome/css/all.min.css', 'cdn')
  expect(font.style).toBe(cdn + '/fontawesome/6.4.2-1/css/all.min.css')
  expect(font.preload).toBe(
    cdn + '/fontawesome/6.4.2-1/webfonts/fa-solid-900.woff2'
  )
  expect(font.integrity).toMatch(/^sha384-/)
})
