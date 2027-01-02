// Notion 创建书签时会保存当时的预览图。只更新已确认失效的元数据，
// null 表示没有可用的同源或官方预览，保留链接、文字和正文图片。
const previews = new Map([
  [
    'maven.apache.org/favicon.ico',
    'https://maven.apache.org/images/maven-logo-black-on-white.png'
  ],
  [
    'labs.mysql.com/common/themes/sakila/favicon.ico',
    'https://www.mysql.com/favicon.ico'
  ],
  ['nestjs.com/img/nest-og.png', 'https://docs.nestjs.com/assets/og-image.jpg'],
  [
    'nestjs.inode.club/nest-og.png',
    'https://docs.nestjs.com/assets/og-image.jpg'
  ],
  [
    'nestjs.inode.club/apple-touch-icon-precomposed.png',
    'https://docs.nestjs.com/assets/favicons/favicon-32x32.png'
  ],
  [
    'about.gitlab.com/images/open-graph/open-graph-gitlab.png',
    'https://about.gitlab.com/img/og'
  ],
  [
    'pm2.fenxianglu.cn/img/img-logo-short.png',
    'https://pm2.keymetrics.io/favicon-32x32.png'
  ],
  [
    'docs.bullmq.io/~gitbook/ogimage/-LnJwc2Jkbokzh_bHVdz',
    'https://bullmq.io/images/cover.jpg'
  ],
  [
    'cms.admin.containerize.com/templates/asposeapp/images/apple-touch-icon.png',
    'https://cms.admin.containerize.com/templates/asposecloud/images/apple-touch-icon.png'
  ],
  ['img.alicdn.com/favicon.ico', 'https://www.taobao.com/favicon.ico'],
  [
    'mintlify.s3-us-west-1.amazonaws.com/cursor/_generated/favicon/apple-touch-icon.png',
    'https://cursor.com/favicon.ico'
  ],
  [
    'mintlify.s3.us-west-1.amazonaws.com/cursor/_generated/favicon/apple-touch-icon.png',
    'https://cursor.com/favicon.ico'
  ],
  [
    'www.gstatic.com/devrel-devsite/prod/vbad538e1d00a1e89dedb22ab9f1082402199c262867d664247ae54051f01abb8/googledevai/images/favicon-new.png',
    'https://www.gstatic.com/images/branding/productlogos/ai_studio/v1/web-64dp/logo_ai_studio_color_1x_web_64dp.png'
  ],
  [
    'www.zhouweitong.site/static/icon.png',
    'https://www.zhouweitong.site/img/og_image.png'
  ],
  [
    'kubernetes.io/images/kubernetes-horizontal-color.png',
    'https://kubernetes.io/images/kubernetes.png'
  ],
  [
    'www.feishu.cn/hc/zh-CN/articles/img_v2_e254ea9e-76a4-4d92-99cf-acbaa64bafdg',
    'https://p1-hera.feishucdn.com/tos-cn-i-jbbdkfciu3/84a9f036fe2b44f99b899fff4beeb963~tplv-jbbdkfciu3-image:100:100.image'
  ],
  [
    'dev.nodejs.cn/icons/icon-512x512.png',
    'https://nodejs.cn/static/images/favicons/favicon.png'
  ],
  [
    'developer.mozilla.org/favicon-48x48.cbbd161b.png',
    'https://developer.mozilla.org/favicon.ico'
  ],
  [
    'developer.mozilla.org/mdn-social-share.cd6c4a5a.png',
    'https://developer.mozilla.org/mdn-social-share.png'
  ],
  [
    'www.geeksforgeeks.org/wp-content/uploads/gfg_200X200.png',
    'https://media.geeksforgeeks.org/wp-content/cdn-uploads/gfg_favicon.png'
  ],
  [
    'qn11.tool.lu/201711/08/002819v0Gaydtvy2P4y03G_144x144.png',
    'https://tool.lu/favicon.ico'
  ],
  ['qn11.tool.lu/202111/23/135406hUyR4KvpgePlGuTh_1200x630.png', null],
  [
    'linux.do/uploads/default/optimized/3X/9/d/9dd49731091ce8656e94433a26a3ef36062b3994_2_32x32.png',
    null
  ],
  [
    'linux.do/uploads/default/original/3X/9/d/9dd49731091ce8656e94433a26a3ef36062b3994.png',
    null
  ],
  ['laiyong.wang/images/cute.png', null],
  ['cursor101.com/favicon-32x32.png', null],
  [
    'mintlify.s3.us-west-1.amazonaws.com/cursor/images/og/context/rules.png',
    null
  ],
  ['mintlify.s3.us-west-1.amazonaws.com/cursor/images/og/deeplinks.png', null],
  ['ai.google.dev/static/site-assets/images/share-gemini-api-2.png', null],
  ['linxiaobai.github.io/favicon.ico', null],
  ['coolshell.cn/favicon.png', null],
  ['coolshell.cn/wp-content/uploads/2011/03/me.jpg', null]
])

// 同一图片接口还承载其他文章，需匹配内层的分享卡片标题。
const mintlify = new Map([
  ['anthropic.mintlify.app/_next/image:常见工作流程', null],
  [
    'anthropic.mintlify.app/_next/image:定价',
    'https://platform.claude.com/web-api/og/docs/zh-CN/about-claude/pricing'
  ],
  ['cursor.mintlify.app/mintlify-assets/_next/image:JetBrains', null],
  [
    'browsermcp.mintlify.app/mintlify-assets/_next/image:Set up MCP server',
    'https://browsermcp.io/og/docs/ai-apps.png'
  ]
])

function replacement(src) {
  if (typeof src !== 'string' || !/^https?:\/\//i.test(src)) return
  let url
  try {
    url = new URL(src)
  } catch {
    return
  }
  const path = url.host + url.pathname
  if (
    path === 'nodejs.org/zh-cn/next-data/og' &&
    url.searchParams.get('type') === 'announcement'
  ) {
    const title = url.searchParams.get('title')
    if (
      [
        'Node.js — Using Heap Snapshot',
        'Node.js — Flame Graphs',
        'Node.js — Profiling Node.js Applications'
      ].includes(title)
    ) {
      return (
        'https://nodejs.org/en/next-data/og/announcement/' +
        encodeURIComponent(title)
      )
    }
  }
  if (path.endsWith('/_next/image')) {
    const inner = url.searchParams.get('url')
    if (inner?.startsWith('/api/og?')) {
      const title = new URLSearchParams(inner.slice('/api/og?'.length)).get(
        'title'
      )
      return mintlify.get(path + ':' + title)
    }
  }
  // B 站旧图标叠加了两次裁剪参数，保留第一组即可恢复原视频缩略图。
  if (
    /^i[01]\.hdslb\.com\/bfs\/archive\/[a-f0-9]+\.jpg@100w_100h_1c\.png@57w_57h_1c\.png$/.test(
      path
    )
  ) {
    return src.replace('@57w_57h_1c.png', '')
  }
  return previews.get(path)
}

function repairField(object, key) {
  const value = replacement(object?.[key])
  if (value === null) delete object[key]
  else if (value !== undefined) object[key] = value
}

export function repairBlogImages(block) {
  // 部分书签转为普通文本后，旧的 bookmark_* 仍保存在 format 中。
  if (block?.format) {
    repairField(block.format, 'bookmark_icon')
    repairField(block.format, 'bookmark_cover')
  }
  for (const text of [block?.properties?.title, block?.properties?.caption]) {
    if (!Array.isArray(text)) continue
    for (const span of text) {
      if (!Array.isArray(span?.[1])) continue
      for (const mark of span[1]) {
        if (mark?.[0] !== 'lm') continue
        repairField(mark[1], 'icon_url')
        repairField(mark[1], 'thumbnail_url')
      }
    }
  }
}
