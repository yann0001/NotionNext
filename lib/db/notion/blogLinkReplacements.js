// 只修正核实过的具体链接。保留未匹配地址的参数、片段和原始协议。
const replacements = new Map([
  [
    'https://users.ece.cmu.edu/~adrian/731-sp04/readings/GL-cap.pdf',
    {
      url: 'https://www.comp.nus.edu.sg/~gilbert/pubs/BrewersConjecture-SigAct.pdf',
      title: 'CAP 定理原文 · Seth Gilbert 与 Nancy Lynch（PDF）'
    }
  ],
  [
    'https://www.typeorm.org/transactions',
    {
      url: 'https://typeorm.io/docs/transactions/',
      title: 'TypeORM 事务处理'
    }
  ],
  [
    'https://typeorm.bootcss.com/find-options',
    {
      url: 'https://typeorm.io/docs/working-with-entity-manager/find-options/',
      title: 'TypeORM 查询选项'
    }
  ],
  [
    // 原仓库已下线，固定到多个分支共同保留的小米团队 README。
    'https://github.com/XiaoMi/mone?tab=readme-ov-file',
    {
      url: 'https://github.com/wodiwudi/mone/blob/0dd694fb684fb3ddcf4892f1458c86612a12892e/README.md'
    }
  ],
  [
    'https://cloud.tencent.com/developer/tools/blog-entry?target=https%3A%2F%2Fgithub.com%2Fdocker%2Fcompose%2Freleases&source=article&objectId=1942706',
    { url: 'https://github.com/docker/compose/releases' }
  ],
  [
    'https://cloud.tencent.com/developer/tools/blog-entry?target=https%3A%2F%2Fwww.runoob.com%2Fdocker%2Fdocker-compose.html&source=article&objectId=1942706',
    { url: 'https://www.runoob.com/docker/docker-compose.html' }
  ],
  [
    'https://onecompiler.com/questions/3sse5cz2w/how-to-disable-freemarker-templates-in-spring-boot',
    {
      url: 'https://docs.spring.io/spring-boot/3.5/appendix/application-properties/index.html#application-properties.templating.spring.freemarker.enabled',
      title: 'Spring Boot 3.5 · FreeMarker 配置'
    }
  ],
  [
    'https://nestjs.inode.club/',
    { url: 'https://docs.nestjs.com/', title: 'NestJS 官方文档' }
  ],
  [
    'https://github.com/bmadcode/BMAD-METHOD/blob/main/bmad-core/user-guide.md',
    {
      url: 'https://github.com/bmad-code-org/BMAD-METHOD/blob/e60af8f6cf7b03f8996cc05c224a1498e098e6b7/bmad-core/user-guide.md'
    }
  ],
  ['https://github.com/davidkimai', { url: 'https://github.com/jasontang-ai' }],
  [
    // npm 的 promise-pool 包指向该仓库，支持文中所述的 add、pause 和 resume。
    'https://github.com/rxaviers/promise-pool',
    { url: 'https://github.com/vilicvane/promise-pool' }
  ],
  [
    'https://bluebirdjs.com/docs/api-reference.html',
    {
      url: 'https://github.com/petkaantonov/bluebird/blob/master/docs/docs/api-reference.md'
    }
  ],
  ['https://github.com/wang1223440313', { url: 'https://github.com/yann0001' }],
  [
    'https://dlcdn.apache.org/maven/maven-3/3.9.8/binaries/apache-maven-3.9.8-bin.tar.gz',
    {
      url: 'https://archive.apache.org/dist/maven/maven-3/3.9.8/binaries/apache-maven-3.9.8-bin.tar.gz'
    }
  ],
  [
    'https://github.com/Ghlerrix/NotionNext/blob/ghlcode.cn/.github/workflows/pushUrl.yml',
    {
      url: 'https://github.com/yann0001/NotionNext/blob/main/.github/workflows/pushUrl.yml'
    }
  ],
  [
    'https://github.com/Ghlerrix/NotionNext/blob/ghlcode.cn/pushUrl.py',
    { url: 'https://github.com/yann0001/NotionNext/blob/main/pushUrl.py' }
  ],
  [
    'https://ghlcode.cn/fe032806-5362-4d82-b746-a0b26ce8b9d9',
    {
      url: 'https://github.com/notionnext-org/NotionNext/pull/1461',
      title: 'Ghlerrix 在 NotionNext 中实现 pushUrl 的改动'
    }
  ],
  [
    'https://github.com/google/styleguide/blob/gh-pages/intellij-java-google-style.xml',
    // Google 在 355ad72 中删除了旧格式文件，此处固定到删除前的版本。
    {
      url: 'https://github.com/google/styleguide/blob/eaa0a05ec282e893ba314f1e6aeb9ef9f6674249/intellij-java-google-style.xml'
    }
  ],
  [
    'https://dev.nodejs.cn/learn/understanding-processnexttick/',
    {
      url: 'https://nodejs.org/learn/asynchronous-work/understanding-processnexttick',
      title: 'Node.js — 理解 process.nextTick()'
    }
  ],
  [
    'https://nestjs.inode.club/fundamentals/lifecycle-events',
    {
      url: 'https://docs.nestjs.com/fundamentals/lifecycle-events',
      title: 'NestJS 生命周期事件'
    }
  ],
  [
    'https://pm2.fenxianglu.cn/docs/advanced/graceful-start-shutdown/',
    {
      url: 'https://pm2.keymetrics.io/docs/usage/signals-clean-restart/',
      title: 'PM2 优雅启动与关闭'
    }
  ],
  [
    'https://pesktop.com/zh/windows/virtual_audio_cable',
    {
      url: 'https://vac.muzychenko.net/en/download.htm',
      title: 'Virtual Audio Cable 官方下载'
    }
  ],
  [
    'https://www.feishu.cn/hc/zh-CN/articles/236028437163-' +
      encodeURIComponent('机器人消息内容支持的文本样式'),
    {
      url: 'https://open.feishu.cn/document/client-docs/bot-v3/add-custom-bot',
      title: '飞书开放平台 · 自定义机器人使用指南'
    }
  ],
  [
    'https://cursor101.com/zh/cursor/rules',
    {
      url: 'https://cursor.com/docs/context/rules',
      title: 'Cursor 规则配置'
    }
  ],
  [
    'https://aicoding.csdn.net/678d86c8911edf5f3b034999.html',
    {
      url: 'https://cursor.com/docs/context/ignore-files',
      title: 'Cursor 忽略文件配置（.cursorignore）'
    }
  ],
  [
    'https://asenkits.top/article/b9731bb2-db28-4876-a9c1-bd6f0f1ec6d9?theme=heo',
    {
      url: 'https://developers.google.com/search/docs/fundamentals/get-on-google?hl=zh-cn'
    }
  ],
  [
    'https://asenkits.top/article/262d3b54-7e79-4063-95e6-622873766543?theme=heo',
    {
      url: 'https://github.com/notionnext-org/NotionNext/blob/main/docs/user-guide/deploy-vercel.md'
    }
  ]
])

// 仅移除链接样式和跳转，保留原文。最后三项是 Notion 误识别成网址的文件名。
const retiredLinks = new Set([
  'https://github.com/G33kzD3n/Catalogue',
  'https://5x6nfnwb-3000.asse.devtunnels.ms/',
  'https://www.cmrsilo.top/',
  'www.cmrsilo.top/',
  'https://giac.msup.com.cn/2022sh/course?id=16326',
  'https://github.com/yanyiwu/nodejieba/releases/download/v3.4.4/nodejieba-v3.4.4-node-v93-linux-x64.tar.gz',
  'https://requirements.md/',
  'https://design.md/',
  'https://tasks.md/'
])

function key(url) {
  return typeof url === 'string' ? url.replace(/^http:\/\//, 'https://') : url
}

export function replaceBlogLink(url) {
  return replacements.get(key(url))?.url ?? url
}

export function replacementTitle(url) {
  return replacements.get(key(url))?.title
}

export function isRetiredBlogLink(url) {
  return retiredLinks.has(key(url))
}
