// 只接受完整 Notion ID。导航数据中的 short_id 不足以区分两篇文章。
export function compactPageId(value) {
  if (typeof value !== 'string') return null
  if (
    !/^(?:[a-f0-9]{32}|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(
      value
    )
  ) {
    return null
  }
  return value.replace(/-/g, '').toLowerCase()
}

export function findPostByPath(pages, path) {
  const exact = pages?.find(
    p => p && !p.type?.includes('Menu') && p.slug === path
  )
  if (exact) return exact

  // 旧文章的 ID 别名和 Notion 内链沿用数据库中的 slug、可见性和密码设置。
  const id = compactPageId(path.split('/').pop())
  if (!id) return null
  return (
    pages?.find(
      p => p && !p.type?.includes('Menu') && compactPageId(p.id) === id
    ) || null
  )
}

export function canonicalPostPath(post) {
  if (post?.slug) return post.slug
  // 独立子页不在文章数据库里，没有 slug，使用站内链接采用的短横线省略格式。
  if (
    post?.status === 'Published' &&
    ['page', 'collection_view_page'].includes(post.type)
  ) {
    return compactPageId(post.id)
  }
  return null
}
