import { reactive } from 'vue'
import { LiveApi, mergeDicts, messageOf } from './lib/api'
import { pickCurrentAgent } from './lib/cs'
import { bundledDicts, demoCsAgents, demoCatalog, pricingOptionsFromRule } from './lib/demo'
import { decideMode, liveBlockReason, normalizeApiBase, type DataMode } from './lib/mode'
import type { CsAgent, DictSet, LobbyAccount, PricingOptions } from './lib/types'

const MODE_KEY = 'mp:mode'
const API_KEY = 'mp:apiBase'

export const session = reactive({
  ready: false,
  loading: false,
  mode: 'demo' as DataMode,
  explicit: false,
  apiBase: '/api',
  error: '' as string,
  /** 自动探测失败后改看演示数据时的说明。明确选择接口时不走这条，改显示 error。 */
  fallback: '' as string,
  accounts: [] as LobbyAccount[],
  dicts: bundledDicts() as DictSet,
  options: pricingOptionsFromRule() as PricingOptions,
  agents: [] as CsAgent[],
  current: null as CsAgent | null,
  checkedAt: '' as string,
  serverVersion: '' as string,
  toast: '' as string,
  sourceOpen: false,
})

let api: LiveApi | null = null
let toastTimer = 0

export function showToast(text: string) {
  session.toast = text
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => { session.toast = '' }, 1800)
}

export function liveClient(): LiveApi | null {
  return session.mode === 'live' ? api : null
}

function readStore(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}

function writeStore(key: string, value: string | null) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch { /* 隐私模式写不进本地存储时，这次选择仍然生效 */ }
}

function applyDemo(now = new Date()) {
  const cat = demoCatalog(now)
  session.accounts = cat.accounts
  session.dicts = bundledDicts()
  session.options = pricingOptionsFromRule()
  session.agents = demoCsAgents.map((a) => ({ ...a, schedule: a.schedule.map((s) => ({ ...s, weekdays: [...s.weekdays] })) }))
  session.current = pickCurrentAgent(session.agents, now)
  session.checkedAt = now.toISOString()
  session.serverVersion = ''
  api = null
}

export async function boot() {
  session.loading = true
  const d = decideMode({
    search: location.search,
    hash: location.hash,
    storedMode: readStore(MODE_KEY),
    storedApi: readStore(API_KEY),
    envMode: import.meta.env.VITE_MP_MODE,
    hostname: location.hostname,
    protocol: location.protocol,
  })
  session.mode = d.mode
  session.explicit = d.explicit
  session.apiBase = d.apiBase
  await reload()
  session.ready = true
}

export async function reload() {
  session.loading = true
  session.error = ''
  session.fallback = ''
  try {
    if (session.mode === 'demo') {
      applyDemo()
      return
    }
    const blocked = liveBlockReason(location.protocol, session.apiBase)
    if (blocked) throw new Error(blocked)
    api = new LiveApi(session.apiBase)
    let meta: { version?: string }
    try {
      meta = await api.meta()
    } catch (e) {
      if (!session.explicit) {
        session.mode = 'demo'
        session.fallback = `接口暂时连不上（${messageOf(e)}），已改看演示数据。`
        applyDemo()
        return
      }
      throw e
    }
    if (!meta || typeof meta.version !== 'string') throw new Error('接口有响应，但不是这套租号后台（缺少版本号）。')
    session.serverVersion = meta.version
    const [accounts, options, agents, current, remoteDicts] = await Promise.all([
      api.listAccounts(),
      api.pricingOptions(),
      api.agents(),
      api.currentAgent(),
      api.dicts(),
    ])
    session.accounts = accounts.filter((a) => a.status === 'listed')
    session.options = options
    session.dicts = mergeDicts(bundledDicts(), remoteDicts, options)
    session.agents = agents
    session.current = current
    session.checkedAt = new Date().toISOString()
  } catch (e) {
    api = null
    session.accounts = []
    session.current = null
    session.error = messageOf(e)
  } finally {
    session.loading = false
  }
}

export async function refreshCs() {
  if (session.mode === 'demo') {
    const now = new Date()
    session.current = pickCurrentAgent(session.agents, now)
    session.checkedAt = now.toISOString()
    return
  }
  if (!api) {
    await reload()
    return
  }
  session.current = await api.currentAgent()
  session.agents = await api.agents()
  session.checkedAt = new Date().toISOString()
}

export async function applySource(mode: DataMode, apiBaseRaw: string) {
  const apiBase = normalizeApiBase(apiBaseRaw)
  writeStore(MODE_KEY, mode)
  writeStore(API_KEY, apiBase === '/api' ? null : apiBase)
  session.mode = mode
  session.explicit = true
  session.apiBase = apiBase
  session.sourceOpen = false
  await reload()
}

export function openSource() { session.sourceOpen = true }
