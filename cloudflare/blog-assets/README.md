# Yann 博客静态资源

此项目只发布版本化的 Font Awesome 样式和 WOFF2 字体，以及 [清单](manifest.json) 中 4 张已公开的 Notion 内置封面。没有动态脚本，不代理任意网址，也不转发 Notion 的 Cookie。原博客和备用站保留本地字体。正文与 Next.js 构建资源继续跟随同一次 Vercel 部署。

## 加载方式

默认只对上述 4 张公开封面使用独立静态站。两个入口的图标样式和字体均从各自的 `/vendor/fontawesome/` 读取，仅预加载实心图标。这样在独立域名连接缓慢时，图标仍可用。列表和侧栏中的文章链接不再因进入视口而批量预取数据。

若目标读者所在网络可稳定访问独立域名，可在构建时设置 `NEXT_PUBLIC_BLOG_ASSETS=cdn` 让字体也从静态站加载。此时样式完整性校验失败、加载失败或 3 秒内尚未加载完成会改用本站样式。

## 发布与回退

1. 在本目录使用 Node.js 22 和 curl 运行 `node build.mjs`。脚本检查封面 SHA-256、生成的 CSS 完整性和输出文件清单。已有旧版本文件时请用干净的构建目录。不要把整个仓库或 public 目录发布到 Cloudflare。
2. 运行 `npx wrangler@4 deploy --dry-run`，在本人的 Workers Free 账号确认项目名为 `yann-assets` 后执行 `npx wrangler@4 deploy`。仅更改博客文章时不需要发布。更换字体时须递增路径版本，核对 CSS 完整性值，并在主站切换前先验证新地址。
3. 从仓库根运行 `python3 -B scripts/blog_health.py`，检查主备站、字体跨域、样式完整性、封面和其他个人站点。[每日巡检](../../.github/workflows/blog-health.yml) 默认北京时间 06:47 触发。手动运行仅支持本仓库的 main 分支。
4. CDN 异常时网页自动回退到本站样式和 Notion 原图。如需停用，在主站设 `NEXT_PUBLIC_BLOG_ASSETS=off` 并重新构建，待旧页面完成切换后再考虑撤下静态站。

纯静态文件使用 [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)，不要启用全局 Worker 脚本优先路由。此项目与只读备用入口 [blog-edge](../blog-edge/) 分开发布。
