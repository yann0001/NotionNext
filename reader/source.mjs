import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { parse } from 'parse5'
import { localDiagram } from './diagrams.mjs'

export const origin = 'https://notion-next-xi-rouge.vercel.app'
const gitPostId = '23b3459e-7dca-80af-9787-cd71a6bd821c'
export const selection = [
  { slug: 'git-worktrees', id: gitPostId },
  { slug: 'java-strings', id: 'f673825e-d0dc-4736-8d4c-d7f1683eafed' }
]
export const address = item => origin + '/article/' + item.id
export const fingerprint = data =>
  createHash('sha256').update(data).digest('hex').slice(0, 16)

// No credentials or automatic redirects. Never log upstream content or image signatures.
export function get(url) {
  const limit = 5 * 1024 * 1024
  const result = spawnSync(
    'curl',
    [
      '-q',
      '--silent',
      '--proto',
      '=https',
      '--max-time',
      '24',
      '--connect-timeout',
      '9',
      '--max-filesize',
      String(limit),
      '--retry',
      '2',
      '--retry-max-time',
      '50',
      '--compressed',
      '--write-out',
      '\n%{http_code}\t%{content_type}\t%{redirect_url}\t%header{x-robots-tag}',
      url
    ],
    { maxBuffer: limit + 8192, timeout: 80000 }
  )
  if (result.status !== 0)
    throw new Error('Source request failed or response too large')
  const split = result.stdout.lastIndexOf(10)
  const [status, mime, redirect, robots] = result.stdout
    .subarray(split + 1)
    .toString()
    .split('\t')
  return {
    status: Number(status),
    mime: mime.split(';')[0],
    redirect,
    robots,
    body: result.stdout.subarray(0, split)
  }
}

export function readSitemap(response) {
  const data = response.body.toString()
  if (
    response.status !== 200 ||
    !data.includes('<urlset ') ||
    !data.includes('</urlset>')
  ) {
    throw new Error('Invalid main sitemap')
  }
  return new Set(
    Array.from(data.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1].trim())
  )
}

const restricted = value =>
  /(?:^|[,\s:])(noindex|none)(?:[,\s]|$)/i.test(value || '')

// Navigation is a public index only. Never follow links to fetch other posts.
function navigation(rows, sitemap) {
  if (!Array.isArray(rows) || !(sitemap instanceof Set)) return []
  const result = []
  const seen = new Set()
  for (const row of rows) {
    if (
      typeof row?.title !== 'string' ||
      !row.title.trim() ||
      typeof row.href !== 'string' ||
      !/^\/article\/[\p{Script=Han}A-Za-z0-9_@".， -]+$/u.test(row.href) ||
      /wxyaonline\.top/i.test(row.href) ||
      row.hidden ||
      row.private ||
      row.password ||
      row.lock ||
      row.encrypted ||
      row.noindex ||
      row.isLocked ||
      row.isEncrypted ||
      (row.status != null && row.status !== 'Published') ||
      (row.type != null && row.type !== 'Post')
    )
      continue
    // Input slugs are plain text. Encode exactly once, as in the sitemap.
    const url = new URL(row.href, origin)
    if (
      !url.pathname.startsWith('/article/') ||
      url.pathname === '/article/' ||
      !sitemap.has(url.href) ||
      seen.has(url.pathname)
    )
      continue
    seen.add(url.pathname)
    result.push({
      title: row.title.trim(),
      category: typeof row.category === 'string' ? row.category.trim() : '',
      href: url.pathname
    })
  }
  return result
}

export function publicPost(item, response, sitemap) {
  if (
    [301, 302, 307, 308, 401, 403, 404, 410].includes(response.status) ||
    restricted(response.robots)
  )
    return null
  if (response.status !== 200 || response.mime !== 'text/html')
    throw new Error('Source unavailable')
  const page = parse(response.body.toString())
  const canonical = []
  let blocked = false
  let data
  function inspect(node) {
    const attr = name => node.attrs?.find(a => a.name === name)?.value
    if (node.tagName === 'link' && attr('rel') === 'canonical')
      canonical.push(attr('href'))
    if (
      node.tagName === 'meta' &&
      /^(robots|googlebot)$/i.test(attr('name')) &&
      restricted(attr('content'))
    )
      blocked = true
    if (
      node.tagName === 'script' &&
      attr('id') === '__NEXT_DATA__' &&
      attr('type') === 'application/json'
    ) {
      data = node.childNodes[0]?.value
    }
    for (const child of node.childNodes || []) inspect(child)
  }
  inspect(page)
  if (
    blocked ||
    canonical.length !== 1 ||
    canonical[0] !== address(item) ||
    !data
  )
    return null
  let props
  try {
    props = JSON.parse(data).props.pageProps
  } catch {
    throw new Error('Invalid public page data')
  }
  const post = props?.post
  if (
    props?.lock ||
    post?.type !== 'Post' ||
    post.status !== 'Published' ||
    post.id !== item.id ||
    post.href !== '/article/' + item.id ||
    post.password !== '' ||
    post.hidden ||
    post.lock ||
    !post.title ||
    post.blockMap?.block?.[post.id]?.value?.type !== 'page'
  )
    return null
  post.navigation = navigation(props.allNavPages, sitemap)
  return post
}

const descriptions = {
  '23b3459e-7dca-80f0-b861-d62b90a6cd23':
    '远程仓库、本地仓库、暂存区与工作区之间的 Git 操作',
  '23b3459e-7dca-8065-bb68-e9af1596c1d9': '同一个仓库的分支检出到不同工作树'
}
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/

export function picture(block, images, request = get) {
  const source = block.properties?.source?.[0]?.[0]
  if (typeof source !== 'string' || !uuid.test(block.id) || images.size >= 8)
    throw new Error('Unsupported illustration')
  if (block.parent_id === gitPostId) {
    const diagram = localDiagram(source, images, origin)
    if (diagram) return diagram
  }
  const match = /^attachment:([a-f0-9-]+):[\w.-]+\.png$/i.exec(source)
  if (!match || !uuid.test(match[1])) {
    throw new Error('Unsupported illustration')
  }
  const url = new URL(
    'https://www.notion.so/image/' + encodeURIComponent(source)
  )
  url.search = new URLSearchParams({
    table: 'block',
    id: block.id,
    t: block.id
  })
  let res = request(url.href)
  if ([301, 302, 307, 308].includes(res.status)) {
    if (!URL.canParse(res.redirect)) throw new Error('Invalid image redirect')
    const next = new URL(res.redirect)
    if (
      next.origin !== 'https://img.notionusercontent.com' ||
      next.username ||
      next.password ||
      !next.pathname.startsWith('/s3/') ||
      !next.pathname.includes(match[1])
    ) {
      throw new Error('Untrusted image redirect')
    }
    res = request(next.href)
  }
  const { body } = res
  if (
    res.status !== 200 ||
    res.mime !== 'image/png' ||
    body.length < 33 ||
    body.subarray(0, 16).toString('hex') !== '89504e470d0a1a0a0000000d49484452'
  ) {
    throw new Error('Invalid PNG')
  }
  const width = body.readUInt32BE(16)
  const height = body.readUInt32BE(20)
  if (!width || !height || width > 5000 || height > 5000)
    throw new Error('Invalid image dimensions')
  const src = 'figure-' + fingerprint(body) + '.png'
  images.set(src, body)
  return { src, width, height, alt: descriptions[block.id] || '文章配图' }
}
