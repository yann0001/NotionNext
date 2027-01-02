import {
  isRetiredBlogLink,
  replaceBlogLink,
  replacementTitle
} from '@/lib/db/notion/blogLinkReplacements'

describe('replaceBlogLink', () => {
  it.each([
    [
      'https://github.com/XiaoMi/mone?tab=readme-ov-file',
      'https://github.com/wodiwudi/mone/blob/0dd694fb684fb3ddcf4892f1458c86612a12892e/README.md'
    ],
    [
      'https://cloud.tencent.com/developer/tools/blog-entry?target=https%3A%2F%2Fgithub.com%2Fdocker%2Fcompose%2Freleases&source=article&objectId=1942706',
      'https://github.com/docker/compose/releases'
    ],
    [
      'https://cloud.tencent.com/developer/tools/blog-entry?target=https%3A%2F%2Fwww.runoob.com%2Fdocker%2Fdocker-compose.html&source=article&objectId=1942706',
      'https://www.runoob.com/docker/docker-compose.html'
    ],
    [
      'https://github.com/bmadcode/BMAD-METHOD/blob/main/bmad-core/user-guide.md',
      'https://github.com/bmad-code-org/BMAD-METHOD/blob/e60af8f6cf7b03f8996cc05c224a1498e098e6b7/bmad-core/user-guide.md'
    ],
    ['https://github.com/davidkimai', 'https://github.com/jasontang-ai'],
    [
      'https://github.com/rxaviers/promise-pool',
      'https://github.com/vilicvane/promise-pool'
    ],
    [
      'https://bluebirdjs.com/docs/api-reference.html',
      'https://github.com/petkaantonov/bluebird/blob/master/docs/docs/api-reference.md'
    ],
    ['https://github.com/wang1223440313', 'https://github.com/yann0001'],
    ['http://github.com/wang1223440313', 'https://github.com/yann0001'],
    [
      'https://dlcdn.apache.org/maven/maven-3/3.9.8/binaries/apache-maven-3.9.8-bin.tar.gz',
      'https://archive.apache.org/dist/maven/maven-3/3.9.8/binaries/apache-maven-3.9.8-bin.tar.gz'
    ],
    [
      'https://github.com/Ghlerrix/NotionNext/blob/ghlcode.cn/.github/workflows/pushUrl.yml',
      'https://github.com/yann0001/NotionNext/blob/main/.github/workflows/pushUrl.yml'
    ],
    [
      'https://github.com/Ghlerrix/NotionNext/blob/ghlcode.cn/pushUrl.py',
      'https://github.com/yann0001/NotionNext/blob/main/pushUrl.py'
    ],
    [
      'https://github.com/google/styleguide/blob/gh-pages/intellij-java-google-style.xml',
      'https://github.com/google/styleguide/blob/eaa0a05ec282e893ba314f1e6aeb9ef9f6674249/intellij-java-google-style.xml'
    ],
    [
      'https://asenkits.top/article/b9731bb2-db28-4876-a9c1-bd6f0f1ec6d9?theme=heo',
      'https://developers.google.com/search/docs/fundamentals/get-on-google?hl=zh-cn'
    ],
    [
      'https://asenkits.top/article/262d3b54-7e79-4063-95e6-622873766543?theme=heo',
      'https://github.com/notionnext-org/NotionNext/blob/main/docs/user-guide/deploy-vercel.md'
    ]
  ])('points %s to the verified resource', (input, expected) => {
    expect(replaceBlogLink(input)).toBe(expected)
    expect(replaceBlogLink(expected)).toBe(expected)
    expect(isRetiredBlogLink(input)).toBe(false)
    expect(replacementTitle(input)).toBeUndefined()
  })

  it.each([
    ['https://www.typeorm.org/transactions', 'typeorm.io'],
    ['https://typeorm.bootcss.com/find-options', 'typeorm.io'],
    [
      'https://users.ece.cmu.edu/~adrian/731-sp04/readings/GL-cap.pdf',
      'www.comp.nus.edu.sg'
    ],
    [
      'https://onecompiler.com/questions/3sse5cz2w/how-to-disable-freemarker-templates-in-spring-boot',
      'docs.spring.io'
    ],
    ['https://nestjs.inode.club/', 'docs.nestjs.com'],
    [
      'https://pesktop.com/zh/windows/virtual_audio_cable',
      'vac.muzychenko.net'
    ],
    [
      'https://dev.nodejs.cn/learn/understanding-processnexttick/',
      'nodejs.org'
    ],
    [
      'https://nestjs.inode.club/fundamentals/lifecycle-events',
      'docs.nestjs.com'
    ],
    [
      'https://pm2.fenxianglu.cn/docs/advanced/graceful-start-shutdown/',
      'pm2.keymetrics.io'
    ],
    ['http://cursor101.com/zh/cursor/rules', 'cursor.com'],
    ['https://aicoding.csdn.net/678d86c8911edf5f3b034999.html', 'cursor.com'],
    ['https://ghlcode.cn/fe032806-5362-4d82-b746-a0b26ce8b9d9', 'github.com'],
    [
      'https://www.feishu.cn/hc/zh-CN/articles/236028437163-%E6%9C%BA%E5%99%A8%E4%BA%BA%E6%B6%88%E6%81%AF%E5%86%85%E5%AE%B9%E6%94%AF%E6%8C%81%E7%9A%84%E6%96%87%E6%9C%AC%E6%A0%B7%E5%BC%8F',
      'open.feishu.cn'
    ]
  ])('provides a fresh title for the replacement of %s', (input, host) => {
    const output = replaceBlogLink(input)
    expect(new URL(output).hostname).toBe(host)
    expect(replacementTitle(input)).toBeTruthy()
    expect(replacementTitle(output)).toBeUndefined()
  })

  it.each([
    'https://github.com/G33kzD3n/Catalogue',
    'https://5x6nfnwb-3000.asse.devtunnels.ms/',
    'https://www.cmrsilo.top/',
    'www.cmrsilo.top/',
    'http://requirements.md/',
    'http://design.md/',
    'http://tasks.md/',
    'https://giac.msup.com.cn/2022sh/course?id=16326',
    'https://github.com/yanyiwu/nodejieba/releases/download/v3.4.4/nodejieba-v3.4.4-node-v93-linux-x64.tar.gz'
  ])('preserves %s as text without a click target', input => {
    expect(isRetiredBlogLink(input)).toBe(true)
    expect(replaceBlogLink(input)).toBe(input)
  })

  it.each([
    null,
    undefined,
    0,
    {},
    'toString',
    'https://github.com/wang1223440313/project',
    'http://github.com/wang1223440313?tab=repositories',
    'https://github.com/wang1223440313#about',
    'https://example.com/?url=https://github.com/wang1223440313',
    'https://giac.msup.com.cn/2022sh/course?id=16327',
    'https://design.md/page',
    'https://www.zhihu.com/question/39604940'
  ])('leaves unrelated values untouched (%p)', input => {
    expect(replaceBlogLink(input)).toBe(input)
    expect(isRetiredBlogLink(input)).toBe(false)
    expect(replacementTitle(input)).toBeUndefined()
  })
})
