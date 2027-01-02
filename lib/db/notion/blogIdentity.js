// 只覆盖本站数据库与旧站卡片的显示名，保留 Notion 原文与其他站点的元数据。
const name = 'Yann'
const collectionId = '1fd7b7be72de48e5ad292897c1002ef0'
const libraryId = '96fadf1dff404dc09d9349f89ca59a6a'

export function blogCollection(collection) {
  if (collection?.id?.replace(/-/g, '') !== collectionId) return collection
  return { ...collection, name: [[name]], description: [[name]] }
}

function blogLabel(value) {
  if (typeof value !== 'string') return value
  if (['王小扬', '王小扬博客', 'wxya', 'null | wxya', 'wxya | wxya'].includes(value)) {
    return name
  }
  return value.replace(/ \| wxya(?:（个人网站）)?$/, ' | ' + name)
}

export function updateBlogPreview(preview, origin) {
  if (!String(preview.href).startsWith(origin + '/')) return
  for (const key of ['title', 'description', 'link_author', 'link_provider']) {
    if (typeof preview[key] === 'string') preview[key] = blogLabel(preview[key])
  }
}

export function updateBlogCard(block, origin) {
  const { properties, type } = block
  const library = type === 'page' && block.id?.replace(/-/g, '') === libraryId
  const local = String(properties?.link?.[0]?.[0]).startsWith(origin + '/')
  if (library || (local && type === 'bookmark')) {
    const title = properties?.title?.[0]
    if (title) title[0] = blogLabel(title[0])
  }
  const description = properties?.description?.[0]
  if (local && description) description[0] = blogLabel(description[0])
}
