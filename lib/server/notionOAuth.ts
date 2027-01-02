import axios from 'axios'
import type { ServerResponse } from 'http'

export function setCallbackHeaders(res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Robots-Tag', 'noindex')
  res.setHeader('Referrer-Policy', 'no-referrer')
}

// 只将固定结果带到浏览器。授权码、响应正文和请求异常都留在服务端。
export async function notionResultUrl(code?: string): Promise<string> {
  const result = (msg: string) =>
    `/auth/result?${new URLSearchParams({ msg }).toString()}`

  if (!code) return result('无效请求')
  const clientId = process.env.OAUTH_CLIENT_ID
  const clientSecret = process.env.OAUTH_CLIENT_SECRET
  const redirectUri = process.env.OAUTH_REDIRECT_URI
  if (!clientId || !clientSecret || !redirectUri) return result('授权失败')

  const encoded = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  try {
    const { status } = await axios.post(
      'https://api.notion.com/v1/oauth/token',
      {
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri
      },
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Basic ${encoded}`
        }
      }
    )
    return result(status === 200 ? '授权成功' : '授权失败')
  } catch {
    return result('授权失败')
  }
}
