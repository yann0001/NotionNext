import { notionResultUrl, setCallbackHeaders } from '@/lib/server/notionOAuth'

export async function getServerSideProps({ query, res }) {
  setCallbackHeaders(res)
  const code = Array.isArray(query.code) ? query.code[0] : query.code
  return {
    redirect: {
      destination: await notionResultUrl(code),
      permanent: false
    }
  }
}

// 服务端完成跳转，授权数据不会写入页面 props。
export default function Auth() {
  return null
}
