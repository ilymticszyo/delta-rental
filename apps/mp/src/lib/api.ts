import type { CsAgent, DictSet, GuestQuote, LobbyAccount, PricingForm, PricingOptions, SkinDict } from './types'

export class ApiError extends Error {
  constructor(message: string, public code = 0, public errorCode?: string) {
    super(message)
    this.name = 'ApiError'
  }
}

export function messageOf(e: unknown): string {
  if (e instanceof ApiError) return e.message
  if (e instanceof Error && e.message) return e.message
  return '出错了，请稍后重试'
}

const STATUS_MESSAGE: Record<number, string> = {
  400: '请求有误',
  401: '需要登录后才能看这个内容',
  403: '没有权限查看',
  404: '接口不存在，或这个页面和后台不在同一个地址下',
  409: '数据已经变了，请刷新后再试',
  422: '填写的内容没通过校验',
  429: '操作太频繁，请稍后再试',
  500: '服务器开小差了，请稍后再试',
  502: '服务暂不可用',
  503: '服务暂不可用',
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>
type Query = Record<string, string | number | boolean | undefined | null>

function joinUrl(base: string, path: string, query?: Query): string {
  const root = base.replace(/\/$/, '')
  const qs = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&')
  return `${root}${path}${qs ? `?${qs}` : ''}`
}

interface Page<T> { items: T[]; total: number; page: number; pageSize: number }

/** 只调用现有 `/api` 契约。算价原样返回服务器 JSON，不在浏览器里再算一遍。 */
export class LiveApi {
  private fetchFn: FetchLike
  constructor(private base: string, fetchFn?: FetchLike, private timeoutMs = 12000) {
    // 不能把全局 fetch 摘下来直接当函数调用，浏览器会抛 Illegal invocation，请求根本发不出去。
    this.fetchFn = fetchFn ?? ((input, init) => globalThis.fetch(input, init))
  }

  private async request<T>(method: string, path: string, body?: unknown, query?: Query, timeoutMs = this.timeoutMs): Promise<T> {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : undefined
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : undefined
    let res: Response
    try {
      const headers: Record<string, string> = { Accept: 'application/json' }
      let payload: string | undefined
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json'
        payload = JSON.stringify(body)
      }
      res = await this.fetchFn(joinUrl(this.base, path, query), { method, headers, body: payload, signal: ctrl?.signal, credentials: 'same-origin' })
    } catch (e: unknown) {
      const name = e && typeof e === 'object' && 'name' in e ? String((e as { name: string }).name) : ''
      if (name === 'AbortError') throw new ApiError('请求超时，请稍后重试', 0, 'TIMEOUT')
      throw new ApiError('网络错误，接口没有连上。如果这是 GitHub Pages，请改用演示数据。', 0, 'NETWORK_ERROR')
    } finally {
      if (timer) clearTimeout(timer)
    }

    const ct = res.headers.get('Content-Type') ?? ''
    const data = ct.includes('json') ? await res.json().catch(() => null) : null
    if (!res.ok) {
      const err = data && typeof data === 'object' && 'error' in data ? (data as { error?: { message?: string; code?: string } }).error : undefined
      const message = err?.message || STATUS_MESSAGE[res.status] || `请求失败（${res.status}）`
      throw new ApiError(message, res.status, err?.code)
    }
    return data as T
  }

  meta() {
    return this.request<{ version?: string; demo?: boolean }>('GET', '/meta', undefined, undefined, Math.min(this.timeoutMs, 5000))
  }

  async listAccounts(): Promise<LobbyAccount[]> {
    const out: LobbyAccount[] = []
    for (let page = 1; page <= 50; page++) {
      const p = await this.request<Page<LobbyAccount>>('GET', '/lobby/accounts', undefined, { page, pageSize: 200 })
      if (!p || !Array.isArray(p.items)) throw new ApiError('账号列表格式不对，暂时没法展示', 500, 'BAD_RESPONSE')
      out.push(...p.items.map(normalizeAccount))
      if (!p.items.length || out.length >= (p.total ?? out.length)) break
    }
    return out
  }

  async getAccount(id: string): Promise<LobbyAccount | undefined> {
    try {
      const row = await this.request<LobbyAccount | null>('GET', `/lobby/accounts/${encodeURIComponent(id)}`)
      if (!row) return undefined
      return normalizeAccount(row)
    } catch (e) {
      if (e instanceof ApiError && e.code === 404) return undefined
      throw e
    }
  }

  pricingOptions() {
    return this.request<PricingOptions>('GET', '/pricing/options')
  }

  /** 服务器是算价的唯一来源。 */
  quote(input: PricingForm) {
    return this.request<GuestQuote>('POST', '/pricing/quote', input)
  }

  async currentAgent(): Promise<CsAgent | null> {
    const data = await this.request<{ agent: CsAgent | null } | CsAgent | null>('GET', '/cs-agents/current')
    if (!data) return null
    if (typeof data === 'object' && 'agent' in data) return data.agent
    return data
  }

  async agents(): Promise<CsAgent[]> {
    const data = await this.request<CsAgent[] | { items: CsAgent[] }>('GET', '/cs-agents')
    if (Array.isArray(data)) return data
    if (data && Array.isArray(data.items)) return data.items
    throw new ApiError('客服列表格式不对', 500, 'BAD_RESPONSE')
  }

  async dicts(): Promise<Partial<DictSet> | null> {
    try {
      return await this.request<Partial<DictSet>>('GET', '/dicts')
    } catch (e) {
      if (e instanceof ApiError && (e.code === 404 || e.code === 405 || e.code === 501)) return null
      throw e
    }
  }
}

function normalizeAccount(a: LobbyAccount): LobbyAccount {
  const attachments = Array.isArray(a.attachments)
    ? a.attachments.map((x) => ({ ...x, dataUrl: x.dataUrl || x.url }))
    : []
  return { ...a, skins: a.skins ?? [], attachments, remark: a.remark ?? '' }
}

export function mergeDicts(base: DictSet, remote: Partial<DictSet> | null, options: PricingOptions | null): DictSet {
  const next: DictSet = {
    regions: [...base.regions],
    loginMethods: [...base.loginMethods],
    ranks: [...base.ranks],
    safeBoxes: [...base.safeBoxes],
    stamina: [...base.stamina],
    loads: [...base.loads],
    skins: base.skins.map((s) => ({ ...s })),
    channels: [...(options?.channels ?? base.channels)],
    cycles: [...(options?.cycles ?? base.cycles)],
  }
  if (!remote) return next
  const keys = ['regions', 'loginMethods', 'ranks', 'safeBoxes', 'stamina', 'loads'] as const
  for (const k of keys) {
    const v = remote[k]
    if (Array.isArray(v) && v.length) (next[k] as unknown[]) = [...v]
  }
  if (Array.isArray(remote.skins) && remote.skins.length) {
    next.skins = remote.skins.map((s) => (typeof s === 'string' ? { name: s, category: '未配置' } : { name: (s as SkinDict).name, category: (s as SkinDict).category || '未配置' }))
  }
  return next
}
