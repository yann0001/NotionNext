import {
  stripTransientQueryParamsFromAsPath,
  stripTransientQueryParamsFromUrl
} from '@/lib/utils/stripTransientUrlParams'

describe('stripTransientQueryParamsFromUrl', () => {
  it('keeps share links free of login messages and Notion tracking parameters', () => {
    const url = 'https://blog.example.com/post?msg=error&pvs=25&lang=en#part'
    expect(stripTransientQueryParamsFromUrl(url)).toBe(
      'https://blog.example.com/post?lang=en#part'
    )
    expect(stripTransientQueryParamsFromAsPath('/post?pvs=25&msg=error#part')).toBe('/post#part')
  })

  it('removes giscus and target from full URL', () => {
    const u =
      'https://blog.example.com/post/foo?giscus=abc&x=1&target=comment#h'
    const out = stripTransientQueryParamsFromUrl(u)
    expect(out).toBe('https://blog.example.com/post/foo?x=1#h')
  })
})

describe('stripTransientQueryParamsFromAsPath', () => {
  it('strips giscus from asPath', () => {
    expect(stripTransientQueryParamsFromAsPath('/a/b?giscus=1')).toBe('/a/b')
  })
  it('preserves other query and hash', () => {
    expect(
      stripTransientQueryParamsFromAsPath('/p?k=1&giscus=x#c')
    ).toBe('/p?k=1#c')
  })
})
