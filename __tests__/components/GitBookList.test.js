import { render } from '@testing-library/react'
import { useRouter } from 'next/router'
import ArticleList from '@/themes/gitbook/components/ArticleList'
import Search from '@/pages/search'

jest.mock('@/lib/db/SiteDataApi', () => ({}))
jest.mock('@/themes/theme', () => ({
  DynamicLayout: ({ posts }) => posts.map(post => post.title).join(',')
}))

jest.mock('next/router', () => ({ useRouter: jest.fn() }))
jest.mock('@/lib/config', () => ({
  siteConfig: (key, fallback) => (key === 'POSTS_PER_PAGE' ? 2 : fallback)
}))
jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    locale: {
      COMMON: { ARTICLE_LIST: 'Articles', NO_RESULTS_FOUND: 'No results' },
      PAGINATION: { PREV: 'Previous', NEXT: 'Next' }
    }
  })
}))

const posts = [{ href: '/article/one', title: 'Article' }]

it('searches single-select categories with repeated query parameters', () => {
  useRouter.mockReturnValue({ query: { s: ['node', 'duplicate'] } })
  const { container } = render(
    <Search
      posts={[
        { title: 'A', category: 'Node.js' },
        { title: 'B', tags: ['Node'] },
        { title: 'C', category: 'Other' }
      ]}
    />
  )
  expect(container.textContent).toBe('A,B')
})

it('shows crawlable links for tags and drops transient parameters from pagination', () => {
  useRouter.mockReturnValue({ asPath: '/tag/C%23?pvs=25#top' })
  const { container, getByText } = render(
    <ArticleList title='C#' posts={posts} postCount={4} />
  )
  expect(getByText('Article')).toHaveAttribute('href', '/article/one')
  expect(container.querySelector('[rel=prev]')).toBeNull()
  expect(container.querySelector('[rel=next]')).toHaveAttribute(
    'href',
    '/tag/C%23/page/2'
  )
})

it('links to the original category without a page-1 alias or a link beyond the last page', () => {
  useRouter.mockReturnValue({ asPath: '/category/db/page/2?msg=error' })
  const { container } = render(
    <ArticleList posts={posts} postCount={3} page='2' />
  )
  expect(container.querySelector('[rel=prev]')).toHaveAttribute(
    'href',
    '/category/db'
  )
  expect(container.querySelector('[rel=next]')).toBeNull()
})

it('shows a result message instead of a blank list', () => {
  const { getByText } = render(<ArticleList posts={[]} />)
  expect(getByText('No results')).toBeInTheDocument()
})
