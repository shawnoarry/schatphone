import bundledAssets from '../../config/bundled-project-assets.json' with { type: 'json' }

export const PROJECT_ASSET_PUBLIC_PREFIX = 'schatphone-assets/'
const LEGACY_ASSET_ORIGIN = 'https://cloudflare-imgbed-7z3.pages.dev'
const LEGACY_ASSET_PATH = `/file/${PROJECT_ASSET_PUBLIC_PREFIX}`
const appBase = import.meta.env?.BASE_URL ?? '/schatphone/'
const sitePrefix = `${appBase}${PROJECT_ASSET_PUBLIC_PREFIX}`
const sourcePathByFile = new Map(
  Object.entries(bundledAssets).map(([sourcePath, file]) => [file, sourcePath]),
)

const normalizeAssetPath = (value = '') => {
  const path = String(value).trim().replaceAll('\\', '/').replace(/^\/+/, '')
  const withoutPrefix = path.startsWith(PROJECT_ASSET_PUBLIC_PREFIX)
    ? path.slice(PROJECT_ASSET_PUBLIC_PREFIX.length)
    : path
  if (
    !withoutPrefix ||
    withoutPrefix.endsWith('/') ||
    withoutPrefix.split('/').some((segment) => !segment || segment === '.' || segment === '..')
  ) {
    return ''
  }
  return withoutPrefix
}

export const projectAssetUrl = (path = '') => {
  const normalized = normalizeAssetPath(path)
  if (!normalized) return ''
  const assetPath = Object.hasOwn(bundledAssets, normalized) ? bundledAssets[normalized] : normalized
  const encodedPath = assetPath.split('/').map(encodeURIComponent).join('/')
  return `${sitePrefix}${encodedPath}`
}

export const getBundledProjectAssetPath = (value) => {
  if (typeof value !== 'string' || !value.startsWith(sitePrefix)) return ''
  try {
    const file = value.slice(sitePrefix.length).split(/[?#]/, 1)[0]
    return sourcePathByFile.get(decodeURIComponent(file)) || ''
  } catch {
    return ''
  }
}

export const resolveLegacyProjectAssetUrl = (value) => {
  try {
    const url = new URL(value)
    if (url.origin !== LEGACY_ASSET_ORIGIN || !url.pathname.startsWith(LEGACY_ASSET_PATH)) return value
    const path = decodeURIComponent(url.pathname.slice(LEGACY_ASSET_PATH.length))
    if (!Object.hasOwn(bundledAssets, path)) return value
    return `${projectAssetUrl(path)}${url.search}${url.hash}`
  } catch {
    return value
  }
}

export const projectUiAssetUrl = (path = '') => {
  const normalized = String(path).trim().replace(/^\/+/, '')
  return normalized ? projectAssetUrl(`images/ui-assets/${normalized}`) : ''
}
