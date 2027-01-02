/** @jest-environment node */
import { getServerSideProps } from '@/pages/auth'
import handler from '@/pages/api/auth/callback/notion'

const mockPost = jest.fn()
jest.mock('axios', () => ({ post: (...args) => mockPost(...args) }))

function response() {
  return {
    setHeader: jest.fn(),
    redirect: jest.fn(),
    status: jest.fn().mockReturnThis(),
    json: jest.fn()
  }
}

describe('Notion OAuth callback results', () => {
  const originalEnv = process.env
  beforeEach(() => {
    process.env = {
      OAUTH_CLIENT_ID: 'example',
      OAUTH_CLIENT_SECRET: 'mock-secret',
      OAUTH_REDIRECT_URI: 'https://example.com/auth'
    }
    for (const method of ['log', 'warn', 'error']) {
      jest.spyOn(console, method).mockImplementation(() => {})
    }
  })
  afterEach(() => {
    process.env = originalEnv
    jest.restoreAllMocks()
    mockPost.mockReset()
  })

  it.each([
    ['success', '授权成功'],
    ['unexpected status', '授权失败'],
    ['network failure', '授权失败']
  ])('only redirects to a fixed message on %s', async (mode, msg) => {
    if (mode === 'network failure') {
      mockPost.mockRejectedValue(new Error('mock-secret'))
    } else {
      mockPost.mockResolvedValue({
        status: mode === 'success' ? 200 : 400,
        statusText: 'provider text',
        data: { access_token: 'mock-token', owner: 'private' }
      })
    }
    const destination = '/auth/result?msg=' + encodeURIComponent(msg)
    const query = { code: 'sample' }
    const page = response()
    const api = response()
    await expect(getServerSideProps({ query, res: page })).resolves.toEqual({
      redirect: { destination, permanent: false }
    })
    await handler({ query }, api)
    expect(api.redirect).toHaveBeenCalledWith(302, destination)
    for (const res of [page, api]) {
      expect(res.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'private, no-store'
      )
      expect(res.setHeader).toHaveBeenCalledWith('X-Robots-Tag', 'noindex')
      expect(res.setHeader).toHaveBeenCalledWith(
        'Referrer-Policy',
        'no-referrer'
      )
    }
    expect(mockPost).toHaveBeenCalledTimes(2)
    expect(mockPost).toHaveBeenCalledWith(
      'https://api.notion.com/v1/oauth/token',
      {
        grant_type: 'authorization_code',
        code: 'sample',
        redirect_uri: 'https://example.com/auth'
      },
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: expect.stringMatching(/^Basic /)
        })
      })
    )
    expect(console.log).not.toHaveBeenCalled()
    expect(console.warn).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()
  })

  it('does not exchange a missing code or echo the incoming query', async () => {
    const query = { msg: 'private' }
    const api = response()
    const page = await getServerSideProps({ query, res: response() })
    expect(page.redirect.destination).toBe(
      '/auth/result?msg=' + encodeURIComponent('无效请求')
    )
    await handler({ query }, api)
    expect(api.status).toHaveBeenCalledWith(400)
    expect(api.json).toHaveBeenCalledWith({ error: '无效请求' })
    expect(mockPost).not.toHaveBeenCalled()
  })
})
