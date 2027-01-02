import { render } from '@testing-library/react'
import SmartLink from '@/components/SmartLink'

jest.mock('@/lib/config', () => ({
  siteConfig: () => 'https://example.com/'
}))

const link = href =>
  render(<SmartLink href={href}>Page</SmartLink>).getByRole('link')

describe('SmartLink navigation', () => {
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('does not spread auth feedback, tracking or search parameters', () => {
    window.history.replaceState(null, '', '/?msg=无效请求&pvs=25&s=old&code=abc&custom=x')
    expect(link('/article/post#one')).toHaveAttribute('href', '/article/post#one')
  })

  it('only keeps display settings and respects the destination language, query and hash', () => {
    window.history.replaceState(null, '', '/?pvs=25&theme=old&mode=dark&lite=true&locale=en-US')
    const anchor = link('/article/post?theme=new&lang=zh-CN&s=key%20word#one')
    expect(anchor).toHaveAttribute(
      'href',
      '/article/post?theme=new&lang=zh-CN&s=key%20word&lite=true&mode=dark#one'
    )
  })

  it('keeps explicit object query values without copying unrelated source values', () => {
    window.history.replaceState(null, '', '/?theme=book&lite=true&lang=fr&msg=bad&pvs=25')
    const anchor = link({
      pathname: '/search',
      query: { s: 'next', lite: 'false', msg: 'ok', locale: 'en' },
      hash: 'result'
    })
    expect(anchor).toHaveAttribute('href', '/search?theme=book&s=next&lite=false&msg=ok&locale=en#result')
  })

  it('does not inherit source parameters on external object links', () => {
    window.history.replaceState(null, '', '/?theme=book&msg=bad')
    const anchor = link({
      pathname: 'https://other.test/page',
      query: { foo: 'bar' },
      hash: 'section'
    })
    expect(anchor).toHaveAttribute('href', 'https://other.test/page?foo=bar#section')
    expect(anchor).toHaveAttribute('target', '_blank')
  })

  it.each([
    '#heading',
    '//other.test/path?foo=one#two',
    'https://example.com.other.test/path?foo=one#two',
    'https://other.test/path?foo=one#two',
    'mailto:person@example.com'
  ])('does not change anchors or external destinations: %s', href => {
    window.history.replaceState(null, '', '/?theme=book&msg=bad')
    expect(link(href)).toHaveAttribute('href', href)
  })
})
