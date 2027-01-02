// eslint-disable-next-line @next/next/no-document-import-in-page
import BLOG from '@/blog.config'
import { coverFallbacks, fontAssets } from '@/lib/blogAssets'
import Document, { Head, Html, Main, NextScript } from 'next/document'

const fonts = fontAssets(BLOG.FONT_AWESOME)

// 在水合前监听图片错误。只回退构建清单中固定的远端资源，原地址不再匹配。
const assetFallback = `
(function () {
  var covers = ${JSON.stringify(coverFallbacks)}
  function localStyle(link) {
    if (!link || !link.hasAttribute('integrity')) return
    link.removeAttribute('integrity')
    link.removeAttribute('crossorigin')
    link.href = '/vendor/fontawesome/css/all.min.css'
    link.rel = 'stylesheet'
  }
  document.addEventListener('error', function (event) {
    var item = event.target
    if (item.tagName === 'IMG' && covers[item.src]) item.src = covers[item.src]
    if (item.id === 'font-awesome-css') localStyle(item)
  }, true)
  setTimeout(function () {
    var link = document.getElementById('font-awesome-css')
    if (link && !link.sheet) localStyle(link)
  }, 3000)
})()
`

// 预先设置深色模式的脚本内容
const darkModeScript = `
(function() {
  const darkMode = localStorage.getItem('darkMode')

  const prefersDark =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches

  const defaultAppearance = '${BLOG.APPEARANCE || 'auto'}'

  let shouldBeDark = darkMode === 'true' || darkMode === 'dark'

  if (darkMode === null) {
    if (defaultAppearance === 'dark') {
      shouldBeDark = true
    } else if (defaultAppearance === 'auto') {
      // 检查是否在深色模式时间范围内
      const date = new Date()
      const hours = date.getHours()
      const darkTimeStart = ${BLOG.APPEARANCE_DARK_TIME ? BLOG.APPEARANCE_DARK_TIME[0] : 18}
      const darkTimeEnd = ${BLOG.APPEARANCE_DARK_TIME ? BLOG.APPEARANCE_DARK_TIME[1] : 6}
      
      shouldBeDark = prefersDark || (hours >= darkTimeStart || hours < darkTimeEnd)
    }
  }
  
  // 立即设置 html 元素的类
  document.documentElement.classList.add(shouldBeDark ? 'dark' : 'light')
})()
`

class MyDocument extends Document {
  static async getInitialProps(ctx) {
    const initialProps = await Document.getInitialProps(ctx)
    return { ...initialProps }
  }

  render() {
    return (
      <Html lang={BLOG.LANG}>
        <Head>
          <link rel='preconnect' href='https://images.unsplash.com' />
          <link rel='dns-prefetch' href='//images.unsplash.com' />

          <script dangerouslySetInnerHTML={{ __html: assetFallback }} />
          {/* 优先取正文用到的实心图标，其余字形按页面需要加载。 */}
          {BLOG.FONT_AWESOME && (
            <>
              {fonts.preload && (
                <link
                  rel='preload'
                  href={fonts.preload}
                  as='font'
                  type='font/woff2'
                  crossOrigin='anonymous'
                />
              )}
              <style
                dangerouslySetInnerHTML={{
                  __html:
                    '.fa,.fas,.far,.fab,.fa-solid,.fa-regular,.fa-brands{display:inline-flex;width:1.25em;min-width:1.25em;height:1em;align-items:center;justify-content:center;text-align:center;line-height:1}'
                }}
              />
              <link
                id='font-awesome-css'
                rel='preload'
                as='style'
                href={fonts.style}
                crossOrigin={fonts.integrity ? 'anonymous' : undefined}
                integrity={fonts.integrity}
              />
              <script
                dangerouslySetInnerHTML={{
                  __html:
                    "requestAnimationFrame(function(){var l=document.getElementById('font-awesome-css');if(l)l.rel='stylesheet'})"
                }}
              />
              <noscript>
                <link rel='stylesheet' href={BLOG.FONT_AWESOME} />
              </noscript>
            </>
          )}

          {/* 预先设置深色模式，避免闪烁 */}
          <script dangerouslySetInnerHTML={{ __html: darkModeScript }} />
        </Head>

        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    )
  }
}

export default MyDocument
