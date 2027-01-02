import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  address,
  get,
  origin,
  picture,
  publicPost,
  readSitemap,
  selection
} from './source.mjs'
import { renderBlocks } from './blocks.mjs'
import { articlePage, indexPage } from './templates.mjs'

export async function build(request = get) {
  const sitemap = readSitemap(request(origin + '/sitemap.xml'))
  const entries = []
  let failures = 0
  for (const item of selection) {
    const url = address(item)
    try {
      const post = sitemap.has(url) && publicPost(item, request(url), sitemap)
      if (!post) {
        console.log('Skipping non-public post:', item.slug)
        continue
      }
      const images = new Map()
      const { html, toc } = await renderBlocks(post, block =>
        picture(block, images, request)
      )
      entries.push({
        slug: item.slug,
        url,
        html,
        toc,
        images,
        title: post.title,
        category: post.category,
        navigation: post.navigation,
        date: new Date(post.lastEditedDate).toISOString().slice(0, 10),
        minutes: Math.max(1, Number.parseInt(post.readTime, 10) || 1)
      })
    } catch {
      // Never let an unrelated image failure prevent withdrawal of another post.
      failures++
      console.warn('::warning::Reader omitted a failed post: ' + item.slug)
    }
  }
  if (failures === selection.length)
    throw new Error('All article requests failed')
  const read = name => readFile(new URL(name, import.meta.url), 'utf8')
  const style = {
    css: await read('style.css'),
    js: await read('enhance.js'),
    sync: new Date()
      .toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })
      .slice(0, 16)
  }
  const files = new Map([['index.html', indexPage(entries, style)]])
  for (const p of entries) {
    files.set(p.slug + '/index.html', articlePage(p, entries, style))
    for (const [file, body] of p.images) files.set(p.slug + '/' + file, body)
  }
  return files
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // A fresh output directory prevents removed articles or old images reaching Pages.
  const out = fileURLToPath(new URL('dist/', import.meta.url))
  const files = await build()
  await rm(out, { recursive: true, force: true })
  for (const [filename, body] of files) {
    const path = join(out, filename)
    await mkdir(join(path, '..'), { recursive: true })
    await writeFile(path, body)
    console.log(filename, Buffer.byteLength(body), 'bytes')
  }
}
