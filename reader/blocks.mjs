import { isDiagramFile } from './diagrams.mjs'

const escapes = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}
export function escape(value) {
  return String(value).replace(/[&<>"']/g, char => escapes[char])
}

// 两篇样文的参考资料都可直接按路径访问，不带分享、跟踪和签名参数。
function reference(href, label) {
  if (
    typeof href !== 'string' ||
    !/^https?:\/\//i.test(href) ||
    !URL.canParse(href)
  ) {
    return label
  }
  const url = new URL(href)
  if (url.username || url.password) return label
  url.search = ''
  if (/[?=&]/.test(url.hash)) url.hash = ''
  return `<a href="${escape(url.href)}" rel="noreferrer">${label}</a>`
}

function text(spans) {
  return spans.map(([value]) => value).join('')
}

function rich(spans) {
  return spans
    .map(([value, marks = []]) => {
      let label = escape(value).replace(/\r?\n/g, '<br>')
      for (const [mark, data] of marks) {
        switch (mark) {
          case 'b':
            label = `<strong>${label}</strong>`
            break
          case 'i':
            label = `<em>${label}</em>`
            break
          case 's':
            label = `<del>${label}</del>`
            break
          case 'c':
            label = `<code>${label}</code>`
            break
          case 'a':
            label = reference(data, label)
            break
          case 'lm':
            label = reference(data.href, escape(data.title || value))
            break
        }
      }
      return label
    })
    .join('')
}

// 在源代码上分词，再分别转义，避免把源码中的标签或实体当成 HTML。
const javaTokens =
  /(?<comment>\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<string>"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*')|(?<number>\b(?:0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?)[fFdDlL]?\b)|(?<key>\b(?:abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|false|final|finally|float|for|if|implements|import|instanceof|int|interface|long|native|new|null|package|private|protected|public|return|short|static|super|switch|synchronized|this|throw|throws|true|try|void|volatile|while)\b)/g

function highlightJava(source) {
  let html = ''
  let cursor = 0
  for (const match of source.matchAll(javaTokens)) {
    const kind = Object.keys(match.groups).find(
      key => match.groups[key] !== undefined
    )
    html += escape(source.slice(cursor, match.index))
    html += `<span class="tok-${kind}">${escape(match[0])}</span>`
    cursor = match.index + match[0].length
  }
  return html + escape(source.slice(cursor))
}

function codeBlock(block, spans) {
  const language = String(
    block.properties?.language?.[0]?.[0] || 'Plain Text'
  ).toUpperCase()
  const source = text(spans)
  const lines = source.split(/\r\n?|\n/).length
  const label = `${escape(language)} · ${lines} ${lines === 1 ? 'line' : 'lines'}`
  const code = language === 'JAVA' ? highlightJava(source) : escape(source)
  // 浏览器解析时会把回车归一成换行，显式编码以保留复制时的原始文本。
  const pre = `<pre tabindex="0"><code>${code.replace(/\r/g, '&#13;')}</code></pre>`
  return `<div class="code-box"><details open><summary>${label}</summary>${pre}</details><button type="button" class="view-code">在侧栏查看</button></div>`
}

function picture({ src, width, height, alt }, lazy) {
  if (
    (!isDiagramFile(src) &&
      !/^(?:\.\.?\/)?(?:[\w-]+\/)*[\w.-]+\.(?:png|jpe?g|webp)$/i.test(src)) ||
    ![width, height].every(n => Number.isSafeInteger(n) && n > 0)
  ) {
    throw new Error('预期本地图片及其原始尺寸')
  }
  const img = `<img src="${src}" alt="${escape(alt || '')}" width="${width}" height="${height}" decoding="async"${lazy ? ' loading="lazy"' : ''}>`
  return `<figure><a href="${src}">${img}</a></figure>`
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const lists = new Map([
  ['bulleted_list', 'ul'],
  ['numbered_list', 'ol']
])

export async function renderBlocks(post, saveImage) {
  const records = post.blockMap.block
  const seen = new Set()
  const toc = []
  let images = 0

  // 只从当前页沿 content 向下走，忽略记录表中其他页面和游离数据。
  function read(id, parent) {
    const row = records[id]
    const block = row?.value
    if (
      !uuid.test(id) ||
      !block ||
      block.id !== id ||
      seen.has(id) ||
      block.alive === false ||
      block.private ||
      row.role === 'none' ||
      (parent ? block.parent_id !== parent.id : block.type !== 'page') ||
      (block.content !== undefined && !Array.isArray(block.content))
    ) {
      throw new Error('正文块不可访问或层级异常')
    }
    seen.add(id)
    if (seen.size > 1000) throw new Error('正文块数量超限')
    return block
  }

  const root = read(post.id)
  const top = root.content.some(id => records[id]?.value?.type === 'header')
    ? 'header'
    : 'sub_header'

  async function children(parent, depth) {
    if (depth > 12) throw new Error('正文嵌套过深')
    let output = ''
    let list
    for (const id of parent.content) {
      const block = read(id, parent)
      const spans = block.properties?.title || []
      const next = lists.get(block.type)
      if (next !== list) {
        if (list) output += `</${list}>`
        if (next) output += `<${next}>`
        list = next
      }

      if (list) {
        const nested = block.content?.length
          ? await children(block, depth + 1)
          : ''
        output += `<li>${rich(spans)}${nested}</li>`
        continue
      }

      switch (block.type) {
        case 'table_of_contents':
          break // 由页面模板统一生成目录。
        case 'header':
        case 'sub_header':
        case 'sub_sub_header': {
          const level = block.type === top ? 2 : 3
          const anchor = 'section-' + (toc.length + 1)
          toc.push({ id: anchor, title: text(spans), level })
          output += `<h${level} id="${anchor}">${rich(spans)}</h${level}>`
          break
        }
        case 'text':
          if (spans.length) output += `<p>${rich(spans)}</p>`
          break
        case 'quote':
          output += `<blockquote>${rich(spans)}</blockquote>`
          break
        case 'divider':
          output += '<hr>'
          break
        case 'code':
          output += codeBlock(block, spans)
          break
        case 'image':
          output += picture(await saveImage(block), images++ > 0)
          break
        default:
          throw new Error('正文含未支持的块类型')
      }
      if (block.content?.length) output += await children(block, depth + 1)
    }
    return output + (list ? `</${list}>` : '')
  }

  const html = await children(root, 1)
  if (!html) throw new Error('正文为空')
  return { html, toc }
}
