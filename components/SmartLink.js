import Link from 'next/link'
import { siteConfig } from '@/lib/config'

// 只让显示偏好跨页生效，避免把登录回调、搜索词、Notion 分享参数等扩散到全站。
const displayParams = ['theme', 'lite', 'mode', 'locale', 'lang']

const getPersistedQuery = hasTargetParam => {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  const preserved = {}
  for (const key of displayParams) {
    if (hasTargetParam(key)) continue
    if (key === 'locale' && hasTargetParam('lang')) continue
    if (key === 'lang' && (hasTargetParam('locale') || preserved.locale)) continue
    const value = params.get(key)
    if (value) preserved[key] = value
  }
  return preserved
}

// 过滤 <a> 标签不能识别的 props
const filterDOMProps = props => {
  const {
    passHref,
    legacyBehavior,
    prefetch,
    placeholderSrc,
    fallbackSrc,
    ...rest
  } = props
  return rest
}

// 过滤不应该透传给 next/link 的非链接属性
const filterLinkProps = props => {
  const {
    placeholderSrc,
    fallbackSrc,
    src,
    alt,
    width,
    height,
    loading,
    decoding,
    onLoad,
    onError,
    ...rest
  } = props
  return rest
}

const SmartLink = ({ href, children, ...rest }) => {
  const LINK = siteConfig('LINK')

  const urlString = typeof href === 'string' ? href : href?.pathname || ''
  const isWebUrl = /^https?:\/\//i.test(urlString)
  let isExternal = urlString.startsWith('//')
  if (isWebUrl) {
    try {
      isExternal = new URL(urlString).origin !== new URL(LINK).origin
    } catch {
      isExternal = true
    }
  }

  const mergePreservedQueryForStringHref = value => {
    if (typeof value !== 'string' || !value || value.startsWith('#')) return value
    const hashIndex = value.indexOf('#')
    const path = hashIndex < 0 ? value : value.slice(0, hashIndex)
    const hash = hashIndex < 0 ? '' : value.slice(hashIndex)
    const queryIndex = path.indexOf('?')
    const target = new URLSearchParams(queryIndex < 0 ? '' : path.slice(queryIndex))
    const extra = new URLSearchParams(getPersistedQuery(key => target.has(key))).toString()
    if (!extra) return value
    const separator = queryIndex < 0 ? '?' : /[?&]$/.test(path) ? '' : '&'
    return `${path}${separator}${extra}${hash}`
  }

  const mergePreservedQueryForObjectHref = value => {
    if (!value || typeof value !== 'object') return value
    if (typeof value.query === 'string' || value.search) return value
    const preservedQuery = getPersistedQuery(key =>
      Object.prototype.hasOwnProperty.call(value.query || {}, key)
    )
    if (Object.keys(preservedQuery).length === 0) return value
    return {
      ...value,
      query: {
        ...preservedQuery,
        ...(value.query || {})
      }
    }
  }

  if (isExternal && typeof href === 'string') {
    return (
      <a
        href={href}
        target='_blank'
        rel='noopener noreferrer'
        {...filterDOMProps(rest)}>
        {children}
      </a>
    )
  }

  // 非 HTTP 协议和对象形式的外链不参与合并。
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(urlString)
  if (isExternal || href?.host || href?.hostname || href?.protocol || (hasScheme && !isWebUrl)) {
    const externalProps = isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {}
    return (
      <Link href={href} {...externalProps} {...filterLinkProps(rest)}>
        {children}
      </Link>
    )
  }

  // 内部链接（可为对象形式）
  const mergedHref =
    typeof href === 'string'
      ? mergePreservedQueryForStringHref(href)
      : mergePreservedQueryForObjectHref(href)

  return (
    <Link href={mergedHref} {...filterLinkProps(rest)}>
      {children}
    </Link>
  )
}

export default SmartLink
