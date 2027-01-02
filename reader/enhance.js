;(() => {
  const find = selector => document.querySelector(selector)
  const theme = find('#theme')
  const themeKey = 'yann-reader-dark'
  const dark = enabled => {
    document.documentElement.classList.toggle('dark', enabled)
    theme?.setAttribute('aria-pressed', String(enabled))
  }
  try {
    dark(localStorage.getItem(themeKey) === '1')
  } catch {
    dark(false)
  }
  theme?.addEventListener('click', () => {
    const enabled = !document.documentElement.classList.contains('dark')
    dark(enabled)
    try {
      localStorage.setItem(themeKey, enabled ? '1' : '0')
    } catch {
      // 私密浏览器可能不允许保存偏好。
    }
  })

  const input = find('input#find, #find input')
  const results = find('#results')
  const posts = [...document.querySelectorAll('#tree a[data-post]')]
  function search() {
    if (!input || !results) return
    const query = input.value.trim().toLowerCase()
    results.replaceChildren()
    results.hidden = !query
    if (!query) return
    for (const post of posts) {
      if (!post.textContent.toLowerCase().includes(query)) continue
      const link = post.cloneNode(true)
      link.removeAttribute('aria-current')
      results.append(link)
      if (results.childElementCount === 8) break
    }
    if (!results.childElementCount) results.textContent = '没有匹配的文章'
  }
  input?.addEventListener('input', search)
  input?.addEventListener('focus', search)
  input?.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || !results) return
    event.preventDefault()
    if (!results.hidden) results.querySelector('a')?.click()
  })

  const tree = find('#tree')
  const current = tree?.querySelector('a[aria-current="page"]')
  function revealCurrent() {
    if (!current?.getClientRects().length || !tree.clientHeight) return
    const box = tree.getBoundingClientRect()
    const item = current.getBoundingClientRect()
    if (item.top < box.top || item.bottom > box.bottom) {
      tree.scrollTop += item.top - box.top - (box.height - item.height) / 2
    }
  }
  requestAnimationFrame(revealCurrent)

  const buttons = document.querySelectorAll('[data-open]')
  function panel(name) {
    if (name) document.body.dataset.panel = name
    else delete document.body.dataset.panel
    for (const button of buttons) {
      button.setAttribute('aria-expanded', String(button.dataset.open === name))
    }
    if (name === 'list') requestAnimationFrame(revealCurrent)
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const name = button.dataset.open
      panel(document.body.dataset.panel === name ? null : name)
    })
  }

  const dialog = find('#code-view')
  const code = dialog?.querySelector('pre > code')
  document.addEventListener('click', event => {
    const target = event.target
    if (!(target instanceof Element)) return
    if (results && target !== input && !results.contains(target))
      results.hidden = true
    if (target.closest('#shade, #toc a, #tree a')) panel(null)
    if (!dialog || !code) return
    if (target.closest('#code-view [data-close]')) dialog.close()
    const source = target
      .closest('.view-code')
      ?.closest('.code-box')
      ?.querySelector('pre > code')
    if (source && dialog.showModal) {
      code.replaceChildren(...source.cloneNode(true).childNodes)
      dialog.showModal()
      code.parentElement.scrollTo?.(0, 0)
    }
  })
  document.addEventListener('keydown', event => {
    if (event.isComposing || dialog?.open) return
    if (event.key === 'Escape') {
      panel(null)
      if (results) results.hidden = true
      input?.blur()
    }
    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === 'k' &&
      input?.getClientRects().length
    ) {
      event.preventDefault()
      input.focus()
      input.select()
    }
  })
})()
