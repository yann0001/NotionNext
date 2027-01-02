// 只修正核实过的具体链接。保留未匹配地址的参数、片段和原始协议。
const replacements = new Map([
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
