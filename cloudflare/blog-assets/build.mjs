import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import manifest from './manifest.json' with { type: 'json' }

// 仅发布清单中的文件，禁止将整个 public 或仓库目录上传。
const output = new URL('./dist/', import.meta.url)
const source = new URL('../../public/vendor/fontawesome/', import.meta.url)
const fonts = manifest.fontPath.slice(1) + '/'
const files = new Map()
const css = await readFile(new URL('css/all.min.css', source), 'utf8')
// 本地发行包没有 ttf。主站保留同版 WOFF2，供单个 CDN 字体加载失败时重试。
const stylesheet = css.replace(
  /url\(\.\.\/webfonts\/([\w-]+)\.ttf\) format\("truetype"\)/g,
  'url(https://notion-next-xi-rouge.vercel.app/vendor/fontawesome/webfonts/$1.woff2) format("woff2")'
)
files.set(fonts + 'css/all.min.css', stylesheet)
const integrity =
  'sha384-' + createHash('sha384').update(stylesheet).digest('base64')
if (manifest.cssIntegrity !== integrity)
  throw new Error('请检查 CSS 版本并更新完整性校验 ' + integrity)
for (const [, name] of stylesheet.matchAll(
  /url\(\.\.\/webfonts\/([\w-]+\.woff2)\)/g
)) {
  const path = 'webfonts/' + name
  files.set(fonts + path, await readFile(new URL(path, source)))
}
if (files.size !== 5) throw new Error('请先核对 Font Awesome 版本和文件清单')

for (const [file, expected] of Object.entries(manifest.covers)) {
  if (!/^[a-z0-9_]+\.(?:png|jpg)$/.test(file)) throw new Error('封面文件名无效')
  const path = 'images/page-cover/' + file
  const data = execFileSync('curl', [
    '-q',
    '--fail',
    '--silent',
    '--show-error',
    '--retry',
    '2',
    '--max-time',
    '30',
    manifest.notion + '/' + path
  ])
  if (createHash('sha256').update(data).digest('hex') !== expected) {
    throw new Error('封面内容与已核验版本不符，停止打包 ' + file)
  }
  files.set(path, data)
}
files.set('_headers', await readFile(new URL('./_headers', import.meta.url)))
await mkdir(output, { recursive: true })
for (const path of await readdir(output, {
  recursive: true,
  withFileTypes: true
})) {
  if (path.isDirectory()) continue
  const name = relative(
    fileURLToPath(output),
    resolve(path.parentPath, path.name)
  )
    .split(sep)
    .join('/')
  if (!path.isFile() || !files.has(name)) {
    throw new Error('输出目录存在未列入清单的文件 ' + path.name)
  }
}
for (const [path, data] of files) {
  const dest = new URL(path, output)
  await mkdir(new URL('.', dest), { recursive: true })
  await writeFile(dest, data)
}
console.log('已构建 %d 个静态文件', files.size - 1)
