import assert from 'node:assert/strict'
import { test } from 'node:test'
import { randomUUID } from 'node:crypto'
import { parseFragment } from 'parse5'
import { renderBlocks } from './blocks.mjs'

function tree() {
  const records = {}
  function add(type, parent, title, attrs = {}) {
    const id = randomUUID()
    const block = {
      id,
      parent_id: parent?.id,
      type,
      content: [],
      properties: { title },
      ...attrs
    }
    records[id] = { value: block }
    parent?.content.push(id)
    return block
  }
  const page = add('page')
  return { add, page, post: { id: page.id, blockMap: { block: records } } }
}

test('preserves code and list nesting, indexes headings and omits unrelated blocks', async () => {
  const { add, page, post } = tree()
  add('text', null, [['unrelated']])
  add('table_of_contents', page)
  add('sub_header', page, [['Git & Java']])
  const li = add('bulleted_list', page, [['one']])
  add('bulleted_list', li, [['nested']])
  add('bulleted_list', page, [['two']])
  add('sub_sub_header', page, [['commands']])
  add('code', page, [['  a\n'], ['\t</code>\n']])
  add('code', page, undefined, {
    properties: { language: [['Mermaid']], title: [['graph LR']] }
  })
  const { html, toc } = await renderBlocks(post)
  assert.deepEqual(
    toc.map(h => h.level),
    [2, 3]
  )
  assert.ok(html.includes(`<h2 id="${toc[0].id}">Git &amp; Java</h2>`))
  assert.ok(
    html.includes('<ul><li>one<ul><li>nested</li></ul></li><li>two</li></ul>')
  )
  assert.ok(html.includes('<code>  a\n\t&lt;/code&gt;\n</code>'))
  assert.ok(html.includes('<details open><summary>MERMAID · 1 line</summary>'))
  assert.equal(html.match(/class="code-box"/g).length, 2)
  assert.equal(html.match(/class="view-code"/g).length, 2)
  assert.ok(!html.includes('unrelated'))
})

test('renders escaped source verbatim in open panels and highlights Java only', async () => {
  const { add, page, post } = tree()
  const source = '\tpublic int n = 42; // <script>\r\nString s = "</code>&";\n'
  for (const language of ['Java', 'Mermaid', '</summary><script>']) {
    add('code', page, undefined, {
      properties: {
        language: [[language]],
        title: [[source.slice(0, 3)], [source.slice(3)]]
      }
    })
  }
  const { html } = await renderBlocks(post)
  assert.ok(html.includes('<summary>JAVA · 3 lines</summary>'))
  assert.doesNotMatch(html, /<script>/)
  for (const type of ['key', 'comment', 'string', 'number']) {
    assert.ok(html.includes(`class="tok-${type}"`))
  }
  const content = node => node.value ?? node.childNodes.map(content).join('')
  const boxes = parseFragment(html).childNodes
  assert.equal(boxes.length, 3)
  for (const [i, box] of boxes.entries()) {
    const [details, button] = box.childNodes
    assert.ok(details.attrs.some(attr => attr.name === 'open'))
    assert.equal(content(button), '在侧栏查看')
    const code = details.childNodes[1].childNodes[0]
    assert.equal(content(code), source)
    assert.equal(
      code.childNodes.some(n => n.tagName === 'span'),
      i === 0
    )
  }
})

test('escapes rich text, accepts only ordinary references, drops tracking and credentials', async () => {
  const { add, page, post } = tree()
  add('text', page, [
    ['<script>', [['b'], ['a', 'javascript:alert(1)']]],
    ['safe', [['a', 'https://example.org/docs?token=hidden#section']]],
    ['skip', [['a', 'https://user:secret@example.org']]],
    ['‣', [['lm', { href: 'https://example.org/', title: '<Author>' }]]]
  ])
  const { html } = await renderBlocks(post)
  assert.doesNotMatch(html, /<script>|javascript:|token|secret/)
  assert.match(html, /<strong>&lt;script&gt;<\/strong>/)
  assert.ok(html.includes('href="https://example.org/docs#section"'))
  assert.ok(html.includes('&lt;Author&gt;'))
})

test('only embeds local images with dimensions and lazy-loads subsequent figures', async () => {
  const { add, page, post } = tree()
  add('image', page)
  add('image', page)
  const image = {
    src: '../images/a.png',
    width: 100,
    height: 50,
    alt: '"示意图"'
  }
  const { html } = await renderBlocks(post, async () => image)
  assert.equal(html.match(/loading="lazy"/g).length, 1)
  assert.equal(html.match(/alt="&quot;示意图&quot;"/g).length, 2)
  for (const src of [
    'https://example.org/a.png',
    'https://example.org/git-flow.svg',
    '../git-flow.svg',
    'unreviewed.svg'
  ]) {
    await assert.rejects(renderBlocks(post, async () => ({ ...image, src })))
  }
})

test('aborts on missing, deleted, private, foreign, duplicated or unsupported blocks', async () => {
  for (const change of [
    b => {
      b.parent_id = randomUUID()
    },
    b => {
      b.id = randomUUID()
    },
    b => {
      b.alive = false
    },
    b => {
      b.private = true
    },
    b => {
      b.type = 'page'
    },
    b => {
      b.type = 'embed'
    },
    (b, p) => p.content.push(b.id),
    (b, p) => p.content.push(randomUUID())
  ]) {
    const { add, page, post } = tree()
    change(add('text', page, [['sample']]), page)
    await assert.rejects(renderBlocks(post))
  }
})
