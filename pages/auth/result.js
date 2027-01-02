import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'

export const getStaticProps = async () => {
  const props = await fetchGlobalAllData({ from: 'auth' })
  delete props.allPages
  return { props }
}

// 回调结果不是文章，不进入缺失文章的 404 跳转，也不显示原始查询参数。
export default function AuthResult() {
  const { query, isReady } = useRouter()
  const message = ['授权成功', '授权失败'].includes(query.msg)
    ? query.msg
    : '无效请求'
  return (
    <section className='py-12'>
      <Head>
        <title>授权结果</title>
      </Head>
      <h1 className='mb-4 text-2xl'>授权结果</h1>
      {isReady && <p role='status'>{message}</p>}
      <Link className='mt-4 inline-block underline' href='/'>
        返回首页
      </Link>
    </section>
  )
}
