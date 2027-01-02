// Notion 在链接预览中分别保存目标、图标和缩略图。旧域名停用后，这些字段仍会随内容返回。
const retiredOrigin = /^(?:https?:)?\/\/(?:www\.)?wxyaonline\.top\.?(?::\d+)?(?=[/?#]|$)/i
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

function updateField(object, key) {
  const value = object?.[key]
  if (typeof value !== 'string' || !retiredOrigin.test(value)) return false
  object[key] = value.replace(retiredOrigin, origin)
  return true
}

export function normalizeBlogLinks(block) {
  const { properties, format, file, callout } = block
  updateField(properties?.link?.[0], 0)
  updateField(properties?.source?.[0], 0)
  updateField(file, 'url')
  for (const key of ['bookmark_icon', 'bookmark_cover', 'display_source', 'page_icon', 'page_cover']) {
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

  // 仅处理结构化链接，保留正文、代码示例和第三方地址。
  for (const text of [properties?.title, properties?.caption]) {
    if (!Array.isArray(text)) continue
    for (const span of text) {
      if (!Array.isArray(span?.[1])) continue
      for (const mark of span[1]) {
        if (mark?.[0] === 'a') updateField(mark, 1)
        if (mark?.[0] !== 'lm') continue
        const preview = mark[1]
        if (updateField(preview, 'href') && preview.title === 'null | wxya') {
          preview.title = preview.description || '王小扬博客'
        }
        updateField(preview, 'icon_url')
        updateField(preview, 'thumbnail_url')
      }
    }
  }
}
