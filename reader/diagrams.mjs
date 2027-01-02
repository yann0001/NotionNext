import { readFileSync } from 'node:fs'
import { parseFragment } from 'parse5'

export const isDiagramFile = name =>
  name === 'git-flow.svg' || name === 'worktree-layout.svg'

// Only copy reviewed repository files. Never fetch or inline an upstream SVG.
export function localDiagram(source, images, origin) {
  const path = '/images/git-worktrees/'
  const prefix = [
    path,
    origin + path,
    'https://yann0001.github.io/NotionNext/git-worktrees/'
  ].find(value => source.startsWith(value))
  if (!prefix) return
  const src = source.slice(prefix.length)
  if (!isDiagramFile(src)) return
  const body = readFileSync(new URL('../public' + path + src, import.meta.url))
  const svg = parseFragment(body.toString()).childNodes.find(
    node => node.tagName === 'svg'
  )
  const box = svg?.attrs
    .find(attr => attr.name === 'viewBox')
    ?.value.trim()
    .split(/[\s,]+/)
    .map(Number)
  if (box?.length !== 4 || !box.every(Number.isFinite))
    throw new Error('Invalid diagram viewBox')
  const alt = svg.childNodes.find(node => node.tagName === 'desc')
    ?.childNodes[0]?.value
  images.set(src, body)
  return { src, width: box[2], height: box[3], alt }
}
