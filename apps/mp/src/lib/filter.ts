import type { LobbyAccount } from './types'

export interface LobbyFilter {
  keyword: string
  region: string
  loginMethod: string
  channel: string
  safeBox?: number
  rank: string
  ban: '' | 'yes' | 'no'
  skins: string[]
  coinMin?: number
  coinMax?: number
  priceMin?: number
  priceMax?: number
  awm?: number
  h6?: number
  a6?: number
  kd?: number
  expCard: boolean
  quick: string
}

export type SortKey = 'coin' | 'price' | 'ratio' | 'awm' | 'h6' | 'a6' | 'newest'

export const SORT_LABELS: Record<SortKey, string> = {
  coin: '纯币',
  price: '总金额',
  ratio: '比例',
  awm: 'AWM',
  h6: '六头',
  a6: '六甲',
  newest: '最新上架',
}

export const QUICK_FILTERS = [
  { key: 'discount', label: '折扣区' },
  { key: 'small', label: '小额区' },
  { key: 'box9', label: '9 格' },
  { key: 'box6', label: '6 格' },
  { key: 'box4', label: '4 格' },
]

export function emptyFilter(): LobbyFilter {
  return {
    keyword: '', region: '', loginMethod: '', channel: '', safeBox: undefined, rank: '', ban: '', skins: [],
    coinMin: undefined, coinMax: undefined, priceMin: undefined, priceMax: undefined,
    awm: undefined, h6: undefined, a6: undefined, kd: undefined, expCard: false, quick: '',
  }
}

export function cloneFilter(f: LobbyFilter): LobbyFilter {
  return { ...f, skins: [...f.skins] }
}

/** 和网页大厅同一套条件：皮肤多选是「同时拥有」；登录方式选了具体项时，「均可」仍算符合。 */
export function matchAccount(a: LobbyAccount, f: LobbyFilter): boolean {
  const kw = f.keyword.trim().toLowerCase()
  if (kw && !a.accountNo.toLowerCase().includes(kw) && !a.skins.some((s) => s.toLowerCase().includes(kw)) && !(a.remark ?? '').toLowerCase().includes(kw)) return false
  if (f.region && a.region !== f.region) return false
  if (f.loginMethod && a.loginMethod !== f.loginMethod && a.loginMethod !== '均可') return false
  if (f.channel && a.channel !== f.channel) return false
  if (f.safeBox != null && a.safeBox !== f.safeBox) return false
  if (f.rank && a.rank !== f.rank) return false
  if (f.ban === 'no' && a.banRecord) return false
  if (f.ban === 'yes' && !a.banRecord) return false
  if (f.skins.length && !f.skins.every((s) => a.skins.includes(s))) return false
  if (f.coinMin != null && a.coinAmount < f.coinMin) return false
  if (f.coinMax != null && a.coinAmount > f.coinMax) return false
  if (f.priceMin != null && (a.quote?.totalAmount ?? 0) < f.priceMin) return false
  if (f.priceMax != null && (a.quote?.totalAmount ?? 0) > f.priceMax) return false
  if (f.awm != null && a.awmCount < f.awm) return false
  if (f.h6 != null && a.helmet6Count < f.h6) return false
  if (f.a6 != null && a.armor6Count < f.a6) return false
  if (f.kd != null && a.secretKd < f.kd) return false
  if (f.expCard && !a.experienceCardCount) return false
  if (f.quick === 'discount' && (a.quote?.discountPercent ?? 100) >= 100) return false
  if (f.quick === 'small' && (a.quote?.totalAmount ?? Infinity) > 300) return false
  if (f.quick === 'box9' && a.safeBox !== 9) return false
  if (f.quick === 'box6' && a.safeBox !== 6) return false
  if (f.quick === 'box4' && a.safeBox !== 4) return false
  return true
}

const getters: Record<SortKey, (a: LobbyAccount) => number | string> = {
  coin: (a) => a.coinAmount,
  price: (a) => a.quote?.totalAmount ?? 0,
  ratio: (a) => a.coinRatio ?? 0,
  awm: (a) => a.awmCount,
  h6: (a) => a.helmet6Count,
  a6: (a) => a.armor6Count,
  newest: (a) => a.createdAt,
}

export function filterAccounts(list: LobbyAccount[], f: LobbyFilter, sortKey: SortKey, sortDir: 'asc' | 'desc'): LobbyAccount[] {
  const out = list.filter((a) => matchAccount(a, f))
  const g = getters[sortKey]
  const dir = sortDir === 'asc' ? 1 : -1
  return out.sort((x, y) => (g(x) > g(y) ? dir : g(x) < g(y) ? -dir : x.accountNo.localeCompare(y.accountNo)))
}

export function sheetFilterCount(f: LobbyFilter): number {
  let n = 0
  if (f.region) n++
  if (f.loginMethod) n++
  if (f.channel) n++
  if (f.safeBox != null) n++
  if (f.rank) n++
  if (f.ban) n++
  if (f.skins.length) n++
  if (f.coinMin != null || f.coinMax != null) n++
  if (f.priceMin != null || f.priceMax != null) n++
  if (f.awm != null) n++
  if (f.h6 != null) n++
  if (f.a6 != null) n++
  if (f.kd != null) n++
  if (f.expCard) n++
  return n
}
