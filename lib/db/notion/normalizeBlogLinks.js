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
  return normalizeBlogUrl(value)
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
          delete preview.icon_url
          delete preview.thumbnail_url
        } else if (preview.title === 'null | wxya') {
          preview.title = preview.description || '王小扬博客'
        }
      }
      updateField(preview, 'icon_url')
      updateField(preview, 'thumbnail_url')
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
  for (const text of [properties?.title, properties?.caption]) {
    if (Array.isArray(text)) text.forEach(updateSpan)
  }
}
