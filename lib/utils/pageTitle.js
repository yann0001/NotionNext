export function pageTitle(title, suffix) {
  return [...new Set([title, suffix].filter(Boolean))].join(' | ')
}
