import { notionResultUrl, setCallbackHeaders } from '@/lib/server/notionOAuth'
import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  setCallbackHeaders(res)
  const code = Array.isArray(req.query.code)
    ? req.query.code[0]
    : req.query.code
  if (!code) {
    return res.status(400).json({ error: '无效请求' })
  }
  return res.redirect(302, await notionResultUrl(code))
}
