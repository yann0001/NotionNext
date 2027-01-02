# Yann 静态阅读版

[阅读目录](https://yann0001.github.io/NotionNext/) · [Git worktrees](https://yann0001.github.io/NotionNext/git-worktrees/) · [Java 字符串比较](https://yann0001.github.io/NotionNext/java-strings/)

演示版只同步 [source.mjs](source.mjs) 中 `selection` 指定的两篇。保留 [Vercel 主站](https://notion-next-xi-rouge.vercel.app/) 与原有站点地图。每个阅读页都声明 `noindex`，规范网址指向主站对应原文。页面是公开的，不适合存放私密资料。

## 同步与下线

[GitHub Actions](../.github/workflows/reader-pages.yml) 在北京时间 07:23 和 19:23 计划执行，也可在 main 分支手动运行。先构建和测试，再由独立任务把 `reader/dist/` 部署到 GitHub Pages。使用仓库的临时权限，无需 Notion 密钥、额外服务或自定义域名。

1. 与主站的公开站点地图取交集，逐篇核对规范网址、发布状态及密码限制。普通读者能看到的页面数据已包含代码块，直接复制首屏 HTML 会丢失部分正文。
2. 从当前文章根块按顺序生成 HTML。Git 文章引用的[两张 SVG](../public/images/git-worktrees/)从仓库复制到阅读页同目录，不下载或内嵌外部 SVG。Mermaid 保留可折叠源码。PNG 图片从正文中的 Notion 附件获取，检查来源与格式后按内容摘要命名。布局、图片和字体不依赖外链。外部参考资料仍是可点击链接。
3. 每次完整重建，只上传静态成品。未公开、加密、撤下或已移出站点地图的文章不会进入新版本。单篇请求或渲染失败时跳过该篇并在 Actions 警告。站点地图无法读取、两篇均发生构建错误或部署失败时，线上保留上次成功版本。

紧急撤稿时从 `selection` 移除相应项后立即手动运行任务，待部署完成再验证旧链接及图片。主站缓存、Actions 排队与 Pages 的缓存都可能延迟下线。若需立即停止整个站点，请在仓库 Settings → Pages 使用 Unpublish site 并暂停本工作流。仅暂停定时任务不会撤下已发布内容。

## 阅读界面

参照主站 GitBook 主题保留顶部栏、分类树、文内目录和手机底部导航。侧栏以主站公开导航和站点地图的交集为准，演示清单外的文章仅保留标题与主站链接，不复制正文。桌面端按 Ctrl+K 可搜索标题。

样式和固定交互脚本随每篇 HTML 返回，通过 CSP 摘要校验。正文、插图、分类折叠及文内锚点无需 JavaScript。标题搜索、深浅色切换、代码侧栏和手机抽屉依赖本地脚本。未加载评论、统计服务、外部图标字体或 Mermaid 运行时。

## 本地复核

使用 Node 22 和 curl 8，进入 `reader/` 运行。构建会重新生成本目录的 `dist/`，该目录只存放可重建成品。

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

检查两个文章入口、目录跳转、图片、代码横向滚动，以及源代码中的 `canonical` 和 `noindex`。扩展范围前逐篇检查新增块类型、图片来源和内容的公开范围。
