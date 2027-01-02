import {
  canonicalPostPath,
  compactPageId,
  findPostByPath
} from '@/lib/utils/postPath'

const id = '2ac3459e-7dca-80b8-8dfd-c684aba323db'
const compact = id.replace(/-/g, '')
const article = { id, type: 'Post', slug: 'article/custom' }

it('resolves full ID aliases to the same article without changing its metadata', () => {
  const pages = [{ ...article, type: 'Menu' }, article]
  for (const path of [
    id,
    compact,
    compact.toUpperCase(),
    'article/' + id,
    'p/' + compact
  ]) {
    expect(findPostByPath(pages, path)).toBe(article)
  }
  const exact = { type: 'Post', slug: compact }
  expect(findPostByPath([...pages, exact], compact)).toBe(exact)
  expect(findPostByPath(pages, 'article/custom')).toBe(article)
})

it('does not identify pages by truncated or malformed IDs', () => {
  for (const path of [
    id.slice(14),
    compact + 'z',
    '-' + compact,
    '0'.repeat(31) + 'x'
  ]) {
    expect(compactPageId(path)).toBeNull()
    expect(findPostByPath([article], path)).toBeNull()
  }
  expect(
    canonicalPostPath({ id, status: 'Invisible', type: 'page' })
  ).toBeNull()
  expect(
    canonicalPostPath({ id, status: 'Published', type: 'text' })
  ).toBeNull()
})
