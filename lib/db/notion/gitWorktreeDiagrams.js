import { sha256 } from 'js-sha256'

const page = '23b3459e-7dca-80af-9787-cd71a6bd821c'
const diagrams = [
  {
    code: '23b3459e-7dca-8010-9706-fd7255d6ae2f',
    image: '23b3459e-7dca-80f0-b861-d62b90a6cd23',
    offset: 1,
    fingerprint:
      '0927ae345809abba11e90b0547ef3100c51ed15b3736d048b82c6d4414f889df',
    name: 'git-flow.svg',
    alt: 'Git 工作区、暂存区、本地仓库和远程仓库之间的操作流程'
  },
  {
    code: '23b3459e-7dca-8079-8a7d-d7359d827fa3',
    image: '23b3459e-7dca-8065-bb68-e9af1596c1d9',
    offset: -1,
    fingerprint:
      '81c5affe7f4f56dfb2a786cef229208a1acd57c7ccda9f94b6c0fc0c0912a8e2',
    name: 'worktree-layout.svg',
    alt: '三个 Git 工作树各自拥有工作区和暂存区，共享同一个本地仓库'
  }
]

// 对两个完整公开块做校验，忽略 JSON 对象键序，保留富文本顺序和全部空白。
function ordered(_key, value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map(key => [key, value[key]])
  )
}

// 仅改 cleanPostForClient 的副本。任意一块更新、移动或被替换后保留原文。
export function prepareGitWorktreeDiagrams(post) {
  if (post.id !== page) return
  const { block, signed_urls } = post.blockMap
  const content = block?.[page]?.value?.content
  if (!Array.isArray(content) || new Set(content).size !== content.length)
    return
  for (const diagram of diagrams) {
    const index = content.indexOf(diagram.code)
    if (index < 0 || content[index + diagram.offset] !== diagram.image) continue
    const code = block[diagram.code]?.value
    const image = block[diagram.image]?.value
    if (sha256(JSON.stringify([code, image], ordered)) !== diagram.fingerprint)
      continue

    const path = '/images/git-worktrees/' + diagram.name
    image.properties = {
      source: [[path]],
      title: [[diagram.name]],
      alt_text: [[diagram.alt]]
    }
    image.format = { display_source: path, block_page_width: true }
    delete image.file_ids
    // react-notion-x 优先读取旧图片的签名地址。
    delete signed_urls?.[diagram.image]
    content.splice(index, 1)
    delete block[diagram.code]
  }
}
