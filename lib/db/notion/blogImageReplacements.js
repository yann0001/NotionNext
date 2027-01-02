// 正文图只匹配完整原地址。保留作者选择的其他图片及带签名的地址。
const articleImages = new Map([
  // 《同源》同名配图见 https://www.helloworld.net/p/17715676482
  [
    'https://s3.mdedit.online/blog/image-20200412171942421.png',
    'https://helloworldnet.staticone.net/legacy-blog-images/img-hello-world.oss-cn-beijing.aliyuncs.com/2db690f243c62a7d653be4fb6c4f5d68f095a092f8358a68e2eab79293329d2a.png'
  ],
  // 使用该文已引用的阮一峰《MVC，MVP 和 MVVM 的图示》中的对应关系图。
  // https://www.ruanyifeng.com/blog/2015/02/mvcmvp_mvvm.html
  [
    'https://blog.nodejitsu.com/content/images/2014/Feb/mvc.png',
    'https://www.ruanyifeng.com/blogimg/asset/2015/bg2015020105.png'
  ],
  [
    'https://blog.nodejitsu.com/content/images/2014/Feb/mvp.png',
    'https://www.ruanyifeng.com/blogimg/asset/2015/bg2015020109.png'
  ],
  [
    'https://blog.nodejitsu.com/content/images/2014/Feb/mvvm.png',
    'https://www.ruanyifeng.com/blogimg/asset/2015/bg2015020110.png'
  ]
])

// 《never》原作者清理图床前的最后一版，限定文中使用的六个原始文件。
const neverImages = [
  '202312101846296.webp',
  '202312101723883.png',
  '202312101726419.png',
  '202312101736486.png',
  '202312101744234.png',
  '202312101747411.png'
]
for (const filename of neverImages) {
  const path = 'resume/my-project/AIgongkong/' + filename
  articleImages.set(
    'https://fastly.jsdelivr.net/gh/xiangshu233/blogAssets/' + path,
    'https://raw.githubusercontent.com/xiangshu233/blogAssets/b6113354475701d3cddc697bf475979b7f3282c6/' +
      path
  )
}

// 《结合pm2的内存限制》中三张文档截图的原站已不可用。
// 只对原有的三个无说明图片块提供相应版本的文档链接，保留所在列表的顺序。
const nodeScreenshots = new Map([
  ['6c64058d-3b36-425e-9867-287de1e95059', ['1460000041472493', 16]],
  ['609be081-759e-45f3-8a09-29944e933f3e', ['1460000041472494', 12]],
  ['53ca99df-75ea-4bb9-b2f2-5342228b0525', ['1460000041472495', 11]]
])

function restoreNodeReference(block, src) {
  const match = nodeScreenshots.get(block.id)
  if (!match || block.properties?.caption || block.properties?.title) return
  const [image, version] = match
  if (src !== 'https://segmentfault.com/img/remote/' + image) return
  const url = `https://nodejs.org/docs/latest-v${version}.x/api/buffer.html#buffer_buffer_constants_max_length`
  block.type = 'text'
  delete block.properties.source
  block.properties.title = [
    ['原截图已失效，请查看'],
    [
      `Node.js ${version}.x 官方文档中的 buffer.constants.MAX_LENGTH`,
      [['a', url]]
    ],
    ['。']
  ]
}

// Notion 创建书签时会保存当时的预览图。只更新已确认失效的元数据，
// null 表示没有可用的同源或官方预览，保留链接、文字和正文图片。
const previews = new Map([
  ['kimmking.cn/img/favicon.ico', 'https://kimmking.cn/apple-touch-icon.png'],
  ['jecloud.net/favicon1.ico', 'https://jecloud.net/favicon.ico'],
  [
    'chosen.ink/wp-store/2022/02/cropped-ahacker.png',
    'https://oss.infvie.com/wp-store/2025/07/favicon.ico'
  ],
  // 该书签原站仅支持 HTTP，沿用 Notion 的 HTTPS 书签图片代理。
  [
    'hardyfish.top/%E5%A4%B4%E5%83%8F.jpg',
    'http://hardyfish.top/img/user/%E5%A4%B4%E5%83%8F.jpg'
  ],
  [
    'g.alicdn.com/taefed/innovation-contest-protal/0.1.5/favicon.png',
    'https://www.taobao.com/favicon.ico'
  ],
  [
    'portrait.gitee.com/uploads/avatars/namespace/331/995973_baomidou_1610034362.png',
    'https://gitee.com/uploads/avatars/namespace/331/995973_baomidou_1610034362.png'
  ],
  [
    'rank.opencompass.org.cn/logo.png',
    'https://rank.opencompass.org.cn/icon-logo.svg'
  ],
  [
    'openaiapi-site.azureedge.net/public-assets/d/fdc0d4bc9e/favicon.svg',
    'https://developers.openai.com/favicon.svg'
  ],
  [
    'wordpress.deeplearning.ai/wp-content/uploads/2023/04/DLAI-OAI-Image-Preview.png',
    'https://home-wordpress.deeplearning.ai/wp-content/uploads/2023/04/DLAI-OAI-Image-Preview.png'
  ],
  [
    'www.jenkins-zh.cn/apple-touch-icon.png',
    'https://www.jenkins.io/apple-touch-icon.png'
  ],
  [
    'dicedb.io/favicon.png',
    'https://avatars.githubusercontent.com/u/112580013'
  ],
  [
    'dicedb.io/img/general-cover.png',
    'https://opengraph.githubassets.com/6b102b7e8eebc55ed9a9445af30d92a06f2731ae829f2f135e62ca1b7c9d0edd/dicedb/dicedb'
  ],
  [
    'kiali.io/favicons/android-192x192.png',
    'https://kiali.io/apple-touch-icon.png'
  ],
  [
    'pyroscope.io/favicon.ico',
    'https://grafana.com/static/assets/img/fav32.png'
  ],
  [
    'www.digitalocean.com/_next/static/media/android-chrome-512x512.5f2e6221.png',
    'https://www.digitalocean.com/_do-www-marketing/d9cdb32f/_next/static/media/apple-touch-icon.9537f22a.png'
  ],
  [
    'openvpn.net/wp-content/uploads/cropped-openvpn-192x192.png',
    'https://openvpn.net/favicon.ico'
  ],
  [
    'download.pingcap.com/images/pingcap-opengraph.jpg',
    'https://docs-download.pingcap.com/media/images/opengraph.jpg'
  ],
  ['sealos.run/img/favicon.ico', 'https://sealos.run/favicon.ico'],
  ['kubeblocks.io/img/favicon2.png', 'https://kubeblocks.io/favicon.ico'],
  [
    'stackoverflow.com/Content/Sites/stackoverflow/Img/apple-touch-icon.png',
    'https://cdn.sstatic.net/Sites/stackoverflow/Img/apple-touch-icon.png'
  ],
  [
    'stackoverflow.com/Content/Sites/stackoverflow/Img/apple-touch-icon@2.png',
    'https://cdn.sstatic.net/Sites/stackoverflow/Img/apple-touch-icon@2.png'
  ],
  [
    'cdn.learnku.com//uploads/communities/Y7fElYYwCFjTTXCdwPNW.png!/both/44x44',
    'https://learnku.com/favicon.ico'
  ],
  [
    'www.restcloud.cn/site/assets/images/icon-img/restcloud.ico',
    'https://www.restcloud.cn/cn/res/images/favicon.ico'
  ],
  [
    'developer.ibm.com/images/staticPages/favicon.ico',
    'https://developer.ibm.com/images/favicon.ico'
  ],
  [
    'portrait.gitee.com/uploads/avatars/namespace/2284/6854763_mindspore_1604325217.png',
    'https://gitee.com/uploads/avatars/namespace/2284/6854763_mindspore_1604325217.png'
  ],
  [
    'maven.apache.org/favicon.ico',
    'https://maven.apache.org/images/maven-logo-black-on-white.png'
  ],
  [
    'labs.mysql.com/common/themes/sakila/favicon.ico',
    'https://www.mysql.com/favicon.ico'
  ],
  [
    'logback.qos.ch/favicon.ico',
    'https://logback.qos.ch/images/logos/Logback_72dpi.png'
  ],
  [
    'docs.docker.com/favicons/docs@2x.ico',
    'https://docs.docker.com/assets/images/favicon-48x48.png'
  ],
  [
    'www.elastic.co/android-chrome-192x192.png',
    'https://www.elastic.co/favicon-32x32.png'
  ],
  [
    'jimmysong.io/kubernetes-handbook/gitbook/images/apple-touch-icon-precomposed-152.png',
    'https://jimmysong.io/images/favicon/apple-touch-icon.png'
  ],
  [
    'observability.cn/observability.png',
    'https://observability.cn/favicon.ico'
  ],
  [
    'doc.keydatas.com/asset/img/favicon.ico',
    'https://doc.keydatas.com/gitbook/images/apple-touch-icon-precomposed-152.png'
  ],
  ['www.typeorm.org/img/favicon.ico', 'https://typeorm.io/img/favicon.ico'],
  [
    'www.typeorm.org/img/favicon-32x32.png',
    'https://typeorm.io/img/typeorm-icon-colored.png'
  ],
  [
    'redis.com/wp-content/uploads/2024/03/redis-dual-source-available-licensing-blog-url-preview-1200x628-1.png',
    'https://cdn.sanity.io/images/sy1jschh/production/c6a1e8ef62d09f3b5bd30380d9b922777d6975bc-772x552.png'
  ],
  [
    'redis.com/wp-content/themes/wpx/assets/images/favicons/android-chrome-192x192.png',
    'https://redis.io/apple-icon.png'
  ],
  [
    'macxzb.com/wp-content/themes/MACXZB/favicon.ico',
    'https://macxzb.com/favicon.ico'
  ],
  [
    'www.digit77.com/lib/img/logo.svg',
    'https://www.digit77.com/images/logo-s.png'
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
  ['iuian.cn/static/icon.png', null],
  ['www.lanyiit.com/favicon.ico', null],
  ['open.uupt.com/favicon.ico', null],
  ['river106.cn/img/favicon.png', null],
  ['cdn.yuxianghe.net/image/icon/icon.jpg', null],
  ['blog.unclezs.com/img/favicon.ico', null],
  [
    'scontent-iad3-2.xx.fbcdn.net/v/t39.2365-6/423162455_1781617662307455_5553649501199931039_n.jpg',
    null
  ],
  [
    'www.arubanetworks.com/wp-content/themes/Aruba2015/images/favicon/apple-touch-icon.png',
    null
  ],
  [
    'www.arubanetworks.com/wp-content/themes/Aruba2015/images/hpe-aruba-networking-logo_1200x627.png',
    null
  ],
  ['dydytt.net/favicon.ico', null],
  ['www.tizi365.com/favicon.ico', null],
  [
    'cdn.linux.do/uploads/default/optimized/1X/3a18b4b0da3e8cf96f7eea15241c3d251f28a39b_2_32x32.png',
    null
  ],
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
  ['dify-6c0370d8.mintlify.app/_next/image:产品简介', null],
  ['automq.mintlify.app/_next/image:与 Apache Kafka 的区别', null],
  ['anthropic.mintlify.app/_next/image:常见工作流程', null],
  ['anthropic.mintlify.app/_next/image:Sub agents', null],
  ['agent-skills.mintlify.app/mintlify-assets/_next/image:Overview', null],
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
    if (/^\/(?:_mintlify\/)?api\/og\?/.test(inner)) {
      const title = new URLSearchParams(
        inner.slice(inner.indexOf('?') + 1)
      ).get('title')
      return mintlify.get(path + ':' + title)
    }
  }
  // B 站旧图标叠加了两次裁剪参数，保留第一组即可恢复原视频缩略图。
  if (
    /^i[012]\.hdslb\.com\/bfs\/archive\/[a-f0-9]+\.jpg@100w_100h_1c\.png@57w_57h_1c\.png$/.test(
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
  if (block?.type === 'image') {
    const source = block.properties?.source?.[0]
    const restored = articleImages.get(source?.[0])
    const display = articleImages.get(block.format?.display_source)
    if (restored) source[0] = restored
    if (display) block.format.display_source = display
    restoreNodeReference(block, source?.[0])
  }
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
