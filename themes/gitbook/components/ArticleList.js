import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import PaginationSimple from './PaginationSimple'

export default function ArticleList({
  title,
  posts = [],
  page = 1,
  postCount,
  NOTION_CONFIG
}) {
  const { locale } = useGlobal()
  const size = Number(siteConfig('POSTS_PER_PAGE', 12, NOTION_CONFIG))
  const total =
    size > 0 && postCount > posts.length ? Math.ceil(postCount / size) : 1
  return (
    <section className='pt-12 pb-8'>
      <h1 className='mb-6 text-3xl'>{title || locale.COMMON.ARTICLE_LIST}</h1>
      {posts.length ? (
        <ul className='space-y-3'>
          {posts.map(post => (
            <li key={post.id || post.href}>
              <SmartLink
                href={post.href}
                prefetch={false}
                className='hover:underline'>
                {post.title}
              </SmartLink>
            </li>
          ))}
        </ul>
      ) : (
        <p>{locale.COMMON.NO_RESULTS_FOUND}</p>
      )}
      {total > 1 && <PaginationSimple page={page} totalPage={total} />}
    </section>
  )
}
