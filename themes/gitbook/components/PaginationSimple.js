import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { useGlobal } from '@/lib/global'

export default function PaginationSimple({ page, totalPage }) {
  const { locale } = useGlobal()
  const router = useRouter()
  const current = Number(page)
  const base = router.asPath
    .split(/[?#]/)[0]
    .replace(/\/$/, '')
    .replace(/\/page\/[1-9]\d*$/, '')
  const href = number => (number === 1 ? base || '/' : `${base}/page/${number}`)

  return (
    <nav className='my-10 flex justify-between font-medium text-black dark:text-gray-100'>
      {current > 1 && (
        <SmartLink
          rel='prev'
          href={href(current - 1)}
          className='py-2 hover:underline'
        >
          ←{locale.PAGINATION.PREV}
        </SmartLink>
      )}
      {current < totalPage && (
        <SmartLink
          rel='next'
          href={href(current + 1)}
          className='ml-auto py-2 hover:underline'
        >
          {locale.PAGINATION.NEXT}→
        </SmartLink>
      )}
    </nav>
  )
}
