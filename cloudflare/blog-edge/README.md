# 给博客增加 Cloudflare 入口

[博客主站](https://notion-next-xi-rouge.vercel.app/)由 Vercel 部署。这里提供可选的只读入口。合并代码只会运行测试，不会创建 Worker、改动 DNS 或变更站点地图和必应推送地址。

## 有自有域名时

原先的接法可以直接使用 Cloudflare DNS 和代理，无需运行这个 Worker。只能管理自己控制的域名，无法把 Vercel 分配的 `vercel.app` 子域转交给 Cloudflare。

1. 在 Cloudflare 托管新域名。在 Vercel 项目的 Settings → Domains 添加准备使用的主机名。
2. 在 Cloudflare 按 Vercel 当前显示的记录值配置 DNS，先选 DNS only。核对域名归属、HTTPS 证书和页面内容，不要沿用旧站的 IP 或 CNAME。
3. 确实需要代理时，使用 [Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/)，再把博客记录切换到 Proxied。最初禁用额外缓存。保留 HTTP 端口 80 的 `/.well-known/acme-challenge/*` 验证路径，不重定向或缓存。HTTPS 下的 `/.well-known/vercel/*` 也应直达源站且不缓存。
4. 对比代理和源站的首页、`/links`、文章、图片和站点地图。发布新版本后检查页面引用的脚本是否仍有效。遇到证书、重定向或缓存问题，将记录改回 DNS only 并清除相关缓存。

代理会增加一次网络转发，Vercel 的机器人防护会受影响，源站仍可直连。参见 [Vercel 反向代理说明](https://vercel.com/docs/security/reverse-proxy)。确认新域名长期使用后，再单独迁移站点主地址、搜索验证和 GitHub 推送目标。

## 没有自有域名时

可用 [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) 试用并行入口。只有访问新地址的请求经过 Cloudflare。此入口固定回源到上面的 Vercel 站点，返回 `X-Robots-Tag: noindex`，不作为搜索引擎收录地址。

- 只允许公开页面和资源的 GET、HEAD 请求。不转发登录凭据，不设置 Cookie，不支持登录和提交评论。
- [备用站](https://notionnext-blog.yann-blog.workers.dev/)在 Google Search Console 中单独验证。Worker 仅在该主机的指定网址直接提供 Google 公开验证文件，后续部署请保留。更换域名或复制项目时，按新资源重新验证。站点地图和收录仍使用 Vercel 主站。
- 版本化的 `/_next/static/` 沿用源站缓存策略。列入 `localAssets` 的 Font Awesome 字体和样式通过 [fetch](https://developers.cloudflare.com/workers/runtime-apis/request/) 沿用源站的边缘缓存，浏览器可缓存 1 天。内置封面、头像和图标通过 [Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/) 在当前节点及浏览器缓存 1 小时。同一网址更新内容时注意缓存有效期。
- 新增缓存仅适用于不带查询参数、凭据、分段或条件头的固定文件。仅将公开、类型相符的完整 200 图片响应写入缓存。HTML、接口、Google 验证文件和其他动态内容仍返回 `no-store`。
- 验证时对备用站的 `/bg_image.jpg` 和 `/favicon.ico` 各发两次 GET，查看 `X-Blog-Cache`。首次未命中时返回 `MISS`，同节点写入成功后再取应为 `HIT`。缓存读写失败仍返回原图。字体和样式查看 `CF-Cache-Status`。命中缓存可减少回源，仍计入 Worker 请求。
- 新增自定义单页或语言时，同步检查 `worker.mjs` 中的公开路径及对应测试。更换源站时同时核对固定的 `ORIGIN` 和测试。

在本目录用 Node.js 22 运行测试和本地打包检查，无需账号。

```sh
node --test worker.test.mjs
npx wrangler@4 deploy --dry-run
```

需要公开备用入口时，在已授权的 Workers Free 账号中确认项目名 `notionnext-blog` 未被占用，执行 `npx wrangler@4 deploy`。核验发布结果中的地址及响应头。若要撤下入口，在该 Worker 的 Settings → Domains & Routes 关闭 workers.dev。不要把令牌写进仓库。

长期关闭时，将 `wrangler.toml` 里的 `workers_dev` 同时改为 `false`，以免下次部署重新开放。

## 仓库中的其他 Cloudflare 配置

- [Notion 图片示例](../notion-image-proxy/)只代理图片，与这个入口独立。
- [VitePress 工作流](../../.github/workflows/deploy-docs-site.yml)发布的是项目使用手册。本 fork 默认跳过，只有单独配置 Cloudflare Pages 凭据并将仓库变量 `DEPLOY_DOCS_TO_CLOUDFLARE` 设为 `true` 才会发布手册。博客不依赖它。
