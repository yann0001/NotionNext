import { publicCover } from '@/lib/blogAssets'
import { updateBlogCard, updateBlogPreview } from './blogIdentity'
import { repairBlogImages } from './blogImageReplacements'
import {
  isRetiredBlogLink,
  replaceBlogLink,
  replacementTitle
} from './blogLinkReplacements'

// Notion 在链接预览中分别保存目标、图标和缩略图。旧域名停用后，这些字段仍会随内容返回。
const retiredOrigin =
  /^(?:https?:)?\/\/(?:www\.)?wxyaonline\.top\.?(?::\d+)?(?=[/?#]|$)/i
const fallbackOrigin = 'https://notion-next-xi-rouge.vercel.app'

function blogOrigin() {
  const link = process.env.NEXT_PUBLIC_LINK
  if (link) {
    try {
      const url = new URL(link)
      if (url.protocol === 'https:' && !retiredOrigin.test(url.origin)) {
        return url.origin
      }
    } catch {
      // 部署配置不可用时，仍使用有效的博客地址。
    }
  }
  return fallbackOrigin
}

const origin = blogOrigin()

export function normalizeBlogUrl(value) {
  if (typeof value !== 'string') return value
  return retiredOrigin.test(value)
    ? value.replace(retiredOrigin, origin)
    : replaceBlogLink(value)
}

// 仅替换已停服的随机封面，保留作者选用的具体图片。
export function normalizeBlogCover(value) {
  if (
    typeof value === 'string' &&
    /^https?:\/\/source\.unsplash\.com\/random\/720x480\/?(?:[?#]|$)/i.test(
      value
    )
  ) {
    return origin + '/bg_image.jpg'
  }
  return publicCover(normalizeBlogUrl(value))
}

function updateField(object, key) {
  const value = object?.[key]
  const next = normalizeBlogUrl(value)
  if (next === value) return false
  object[key] = next
  return true
}

// 失效的参考资料保留标题。错误日志、文件名等示例保留原文和其余样式。
function updateSpan(span) {
  if (!Array.isArray(span?.[1])) return
  span[1] = span[1].filter(mark => {
    if (mark?.[0] === 'a') {
      const target = mark[1]
      if (isRetiredBlogLink(target)) return false
      updateField(mark, 1)
      if (normalizeBlogUrl(span[0]) === mark[1]) span[0] = mark[1]
    }
    if (mark?.[0] === 'lm' && mark[1]) {
      const preview = mark[1]
      const title = replacementTitle(preview.href)
      if (isRetiredBlogLink(preview.href)) {
        span[0] = preview.title || preview.href
        return false
      }
      if (updateField(preview, 'href')) {
        if (title) {
          preview.title = title
          delete preview.description
          // 已替换到新文档站的图片可继续使用，不保留旧站品牌图。
          const prefix = new URL(preview.href).origin + '/'
          for (const key of ['icon_url', 'thumbnail_url']) {
            if (!String(preview[key]).startsWith(prefix)) delete preview[key]
          }
        }
      }
      updateBlogPreview(preview, origin)
      updateField(preview, 'icon_url')
      updateField(preview, 'thumbnail_url')
      if (preview.thumbnail_url) {
        preview.thumbnail_url = publicCover(preview.thumbnail_url)
      }
    }
    return true
  })
  if (!span[1].length) span.splice(1, 1)
}

export function normalizeBlogLinks(block) {
  if (block.type === 'code') return
  const { properties, format, file, callout } = block
  const oldIcon = format?.bookmark_icon
  const oldCover = format?.bookmark_cover
  repairBlogImages(block)
  const target = properties?.link?.[0]?.[0]
  if (isRetiredBlogLink(target)) {
    delete properties.link
    if (block.type === 'bookmark') {
      block.type = 'text'
      properties.title = [[properties.title?.[0]?.[0] || target]]
      delete properties.description
      delete block.format
    }
  } else if (
    updateField(properties?.link?.[0], 0) &&
    block.type === 'bookmark'
  ) {
    const title = replacementTitle(target)
    if (title) {
      properties.title = [[title]]
      delete properties.description
      // 清掉随旧目标保存的预览，保留本次已核实并替换的图片。
      if (oldIcon === format?.bookmark_icon) delete format?.bookmark_icon
      if (oldCover === format?.bookmark_cover) delete format?.bookmark_cover
    }
  }
  updateBlogCard(block, origin)
  if (format?.bookmark_cover) {
    format.bookmark_cover = publicCover(format.bookmark_cover)
  }
  updateField(properties?.source?.[0], 0)
  updateField(file, 'url')
  if (format?.page_cover)
    format.page_cover = normalizeBlogCover(format.page_cover)
  for (const key of [
    'bookmark_icon',
    'bookmark_cover',
    'display_source',
    'page_icon',
    'uri',
    'original_url'
  ]) {
    updateField(format, key)
  }

  // GitHub 预览还把作者链接保存为属性值和关联记录的索引，需同步迁移。
  if (block.type === 'external_object_instance' && format) {
    if (Array.isArray(format.attributes)) {
      for (const attr of format.attributes) {
        if (Array.isArray(attr?.values)) {
          attr.values = attr.values.map(normalizeBlogUrl)
          // GitHub 用户卡的 Login 是独立文本，迁移主页时也要同步更新。
          if (
            attr.id === 'title' &&
            attr.name === 'Login' &&
            attr.values.length === 1
          ) {
            const href = 'https://github.com/' + attr.values[0]
            if (format.uri !== href && normalizeBlogUrl(href) === format.uri) {
              attr.values[0] = new URL(format.uri).pathname.slice(1)
            }
          }
        }
      }
    }
    const related = format.related_external_object_uris_to_instance_ids
    for (const uri of Object.keys(related || {})) {
      const current = normalizeBlogUrl(uri)
      if (current === uri) continue
      related[current] ??= related[uri]
      delete related[uri]
    }
  }

  // 在转换新版提示块之前修正原始字段，防止旧地址被复制到标题和图标。
  if (callout) {
    for (const type of ['external', 'file', 'custom_emoji']) {
      updateField(callout.icon?.[type], 'url')
    }
    if (Array.isArray(callout.rich_text)) {
      for (const item of callout.rich_text) {
        updateField(item, 'href')
        updateField(item?.text?.link, 'url')
      }
    }
  }

  // 仅处理结构化链接，保留正文和代码示例。
  // 表格行和数据库记录的列名由 Notion 生成，链接也可能在自定义列里。
  const fields =
    block.type === 'table_row' || block.type === 'page'
      ? Object.values(properties || {})
      : [properties?.title, properties?.caption]
  for (const text of fields) {
    if (Array.isArray(text)) text.forEach(updateSpan)
  }
}

// 友链画册把目标存在 URL-TEXT 列，默认打开的数据库行没有正文。
// 只处理该画册的展示列表，不删除 Notion 记录或其他页面的数据库行。
export function prepareFriendLinks(post) {
  if (post?.slug !== 'links') return
  const map = post.blockMap
  for (const [id, views] of Object.entries(map?.collection_query || {})) {
    const schema = map.collection?.[id]?.value?.schema
    const column = Object.keys(schema || {}).find(
      key => schema[key]?.name === 'URL-TEXT'
    )
    if (!column) continue
    for (const view of Object.values(views || {})) {
      const group = view?.collection_group_results
      if (!Array.isArray(group?.blockIds)) continue
      group.blockIds = group.blockIds.filter(row => {
        const props = map.block?.[row]?.value?.properties
        const href = normalizeBlogUrl(props?.[column]?.[0]?.[0])
        if (!props?.title?.[0]?.[0] || isRetiredBlogLink(href)) return false
        if (typeof href !== 'string' || !href.startsWith('https://'))
          return true
        try {
          const url = new URL(href)
          if (!url.username && !url.password) {
            post.friendLinks ??= {}
            post.friendLinks[row] = url.href
          }
        } catch {
          // 非网址保留原数据库行的站内跳转。
        }
        return true
      })
    }
  }
}
