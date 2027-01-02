import { render } from '@testing-library/react'
import { useRouter } from 'next/router'
import AuthResult from '@/pages/auth/result'

jest.mock('@/lib/db/SiteDataApi', () => ({}))
jest.mock('next/router', () => ({ useRouter: jest.fn() }))

it.each([
  ['授权成功', '授权成功'],
  ['授权失败', '授权失败'],
  ['old-response', '无效请求'],
  [['授权成功', 'old-response'], '无效请求']
])('shows only a fixed result for %s', (msg, label) => {
  useRouter.mockReturnValue({ isReady: true, query: { msg } })
  const { getByRole } = render(<AuthResult />)
  expect(getByRole('status').textContent).toBe(label)
  expect(getByRole('link')).toHaveAttribute('href', '/')
})
