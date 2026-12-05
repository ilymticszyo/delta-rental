export type DataMode = 'demo' | 'live'

export interface ModeInput {
  search: string
  hash: string
  storedMode: string | null
  storedApi: string | null
  envMode: string | undefined
  hostname: string
  protocol: string
}

export interface ModeDecision {
  mode: DataMode
  /** 用户、链接或构建明确指定了模式。明确要接口时，失败只显示错误，不悄悄换成演示数据。 */
  explicit: boolean
  apiBase: string
}

function param(search: string, hash: string, key: string): string | null {
  const fromSearch = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get(key)
  if (fromSearch) return fromSearch
  const q = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : ''
  const v = new URLSearchParams(q).get(key)
  return v || null
}

/** 留空表示当前网站的 `/api`。填了域名但没写路径时，补上 `/api`。 */
export function normalizeApiBase(raw: string | null | undefined): string {
  const v = (raw ?? '').trim()
  if (!v) return '/api'
  const noTrail = v.replace(/\/+$/, '')
  if (/^https?:\/\//i.test(noTrail)) {
    try {
      const u = new URL(noTrail)
      if (u.pathname === '' || u.pathname === '/') return `${u.origin}/api`
      return noTrail
    } catch {
      return noTrail
    }
  }
  return noTrail.startsWith('/') ? noTrail : `/${noTrail}`
}

export function liveBlockReason(pageProtocol: string, apiBase: string): string | null {
  if (pageProtocol === 'https:' && /^http:\/\//i.test(apiBase)) {
    return '当前页面是 https，浏览器不允许它去请求 http 接口。GitHub Pages 请看演示数据；要看真实库存和算价，请把这个页面放到测试站同一个地址下（例如 /mp/）。'
  }
  return null
}

function isPagesHost(hostname: string, protocol: string): boolean {
  return protocol === 'file:' || /(^|\.)github\.io$/i.test(hostname)
}

/**
 * 决定演示还是接口。
 * 优先级：地址栏 mode → 本机记住的选择 → 构建时 VITE_MP_MODE → 自动。
 * 自动：GitHub Pages / 本地文件用演示；其他地址先试同域 `/api`。
 */
export function decideMode(input: ModeInput): ModeDecision {
  const qMode = param(input.search, input.hash, 'mode')
  const qApi = param(input.search, input.hash, 'api')
  const apiBase = normalizeApiBase(qApi || input.storedApi)
  const env = (input.envMode ?? 'auto').trim()
  if (qMode === 'demo' || qMode === 'live') return { mode: qMode, explicit: true, apiBase }
  if (input.storedMode === 'demo' || input.storedMode === 'live') return { mode: input.storedMode, explicit: true, apiBase }
  if (env === 'demo' || env === 'live') return { mode: env, explicit: true, apiBase }
  if (isPagesHost(input.hostname, input.protocol)) return { mode: 'demo', explicit: false, apiBase }
  return { mode: 'live', explicit: false, apiBase }
}
