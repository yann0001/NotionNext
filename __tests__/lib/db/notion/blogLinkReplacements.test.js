import {
  isRetiredBlogLink,
  replaceBlogLink,
  replacementTitle
} from '@/lib/db/notion/blogLinkReplacements'

describe('replaceBlogLink', () => {
  it.each([
    [
      'https://github.com/Apipost-Team/runnerGo',
      'https://github.com/Runner-Go-Team/RunnerGo'
    ],
    [
      'https://www.52im.net/thread-1243-1-1.html',
      'https://developer.aliyun.com/article/633688'
    ],
    [
      'https://www.52im.net/thread-2737-1-1.html',
      'https://cloud.tencent.com/developer/article/1499266'
    ],
    [
      'https://www.52im.net/thread-3757-1-1.html',
      'https://cloud.tencent.com/developer/article/1908685'
    ],
    [
      'https://feisky.gitbooks.io/sdn/content/sdn/',
      'https://github.com/feiskyer/sdn-handbook/blob/master/sdn/index.md'
    ],
    [
      'https://cloud.tencent.com/developer/tools/blog-entry?target=https%3A%2F%2Fmp.weixin.qq.com%2Fs%3F__biz%3DMzg2NTU3NjgxOA%3D%3D%26mid%3D2247486256%26idx%3D1%26sn%3Dfc79db31281029eda35e1ac8ce475d8e%26scene%3D21%23wechat_redirect',
      'https://mp.weixin.qq.com/s?__biz=Mzg2NTU3NjgxOA==&mid=2247486256&idx=1&sn=fc79db31281029eda35e1ac8ce475d8e&scene=21#wechat_redirect'
    ],
    [
      'https://jenkins-zh.cn/wechat/articles/2019/05/2019-05-06-jenkins-plugin-develop-within-two-days-part01/',
      'https://github.com/jenkins-zh/wechat/blob/master/articles/2019/05/2019-05-06-jenkins-plugin-develop-within-two-days-part01.md'
    ],
    [
      'https://jenkins-zh.github.io/wechat/articles/2019/05/2019-05-08-jenkins-plugin-develop-within-two-days-part02/',
      'https://github.com/jenkins-zh/wechat/blob/master/articles/2019/05/2019-05-08-jenkins-plugin-develop-within-two-days-part02.md'
    ],
    [
      'https://river106.cn/posts/3cd293f.html',
      'https://river106.cn/archives/dyAlBqWA'
    ],
    [
      'https://lq782655835.github.io/blogs/vue/vue3-design-thought.html',
      'https://lq782655835.github.io/blogs/vue/vue3-code-1.design-thought.html'
    ],
    [
      'https://lq782655835.github.io/blogs/vue/vue3-reactive.html',
      'https://lq782655835.github.io/blogs/vue/vue3-code-2.reactive.html'
    ],
    [
      'https://github.com/wang1223440313/NLP_ability',
      'https://github.com/yann0001/NLP_ability'
    ],
    ['https://github.com/hiwepy', 'https://github.com/loong10k'],
    [
      'https://about.sourcegraph.com/blog/graphql/graphql-at-twitter',
      'https://github.com/sourcegraph/about/blob/main/content/blogposts/graphql/graphql-at-twitter.md'
    ],
    [
      'https://github.com/caoxudong/oracle_jrockit_the_definitive_guide/blob/master/chap3/3.3.md',
      'https://github.com/chainho/oracle_jrockit_the_definitive_guide/blob/6db05a277e12b350d07d3d5d4de3a0abffda4c12/chap3/3.3.md'
    ],
    [
      'https://github.com/Azure/azure-rest-api-specs/tree/main/specification/cognitiveservices/data-plane/AzureOpenAI/inference/preview',
      'https://github.com/Azure/azure-rest-api-specs/tree/main/specification/cognitiveservices/data-plane/OpenAIInference/preview'
    ],
    [
      'https://github.com/prisma/prisma/issues/1708',
      'https://github.com/prisma/orm/issues/1708'
    ],
    [
      'https://taobaofed.org/blog/2016/04/15/how-to-find-memory-leak/',
      'https://nodejs.org/learn/diagnostics/memory/using-heap-snapshot'
    ],
    [
      'https://lq782655835.github.io/blogs/js/Iteration_protocols',
      'https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Iteration_protocols'
    ],
    [
      'https://taligarsiel.com/Projects/howbrowserswork1.htm',
      'https://web.dev/articles/howbrowserswork'
    ],
    [
      'https://ustbhuangyi.github.io/vue-analysis/reactive/next-tick.html',
      'https://ustbhuangyi.github.io/vue-analysis/v2/reactive/next-tick.html'
    ],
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
    ['https://higress.io/plugin/', 'higress.io'],
    [
      'https://nodejs.cn/api/cli/max_old_space_size_size_in_megabytes.html',
      'nodejs.org'
    ],
    ['https://www.aliyun.com/product/luban', 'luban.taobao.com'],
    ['https://www.jenkins-zh.cn/', 'github.com'],
    [
      'https://cloud.tencent.com/developer/article/2312534',
      'guangzhengli.github.io'
    ],
    [
      'https://kubesphere.io/zh/docs/v3.4/quick-start/all-in-one-on-linux/',
      'github.com'
    ],
    [
      'https://kubeblocks.io/docs/release-0.7/user_docs/overview/supported-addons',
      'github.com'
    ],
    [
      'https://kubesphere.io/zh/docs/v3.4/installing-on-linux/high-availability-configurations/set-up-ha-cluster-using-keepalived-haproxy/#keepalived',
      'github.com'
    ],
    [
      'https://platform.openai.com/docs/guides/fine-tuning/fine-tuning-integrations',
      'developers.openai.com'
    ],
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
    'https://blog.nodejitsu.com/scaling-isomorphic-javascript-code/',
    'https://link.segmentfault.com/?enc=%2FshsNtXSyclFHhXYxlzjpw%3D%3D.atIHD3AnPlwjmXSlqJk%2BSc2WtQy7BMB6tKKqCxFNqsc%3D',
    'https://link.segmentfault.com/?enc=EjhShbl5lIEHVlFxJnV3Pw%3D%3D.uCv0ff%2FjMA%2Bnpgx5D6WcC6W6ONRVU8HVAhVFw6qoamw%3D',
    'https://cloud.tencent.com/act/pro/promotion-cvm?from_column=20065&from=20065',
    'https://orchestrator.md/',
    'https://personas.md/',
    'https://commands.md/',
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
