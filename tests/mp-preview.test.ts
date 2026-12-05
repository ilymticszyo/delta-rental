import { describe, expect, it } from 'vitest'
import { calcPricing } from '../src/domain/pricing'
import { defaultPricingRule } from '../src/config/rules'
import { ApiError, LiveApi } from '../apps/mp/src/lib/api'
import { pickCurrentAgent } from '../apps/mp/src/lib/cs'
import { demoCatalog, demoCsAgents, demoQuote } from '../apps/mp/src/lib/demo'
import { emptyFilter, filterAccounts } from '../apps/mp/src/lib/filter'
import { decideMode, liveBlockReason, normalizeApiBase } from '../apps/mp/src/lib/mode'
import { validatePricing } from '../apps/mp/src/lib/validate'
import type { LobbyAccount, PricingForm } from '../apps/mp/src/lib/types'

const form = (patch: Partial<PricingForm> = {}): PricingForm => ({
  coinAmount: 100, totalAssets: 150, coinRatio: 20, channel: '普通区', discountMode: 'system', cycle: '10M/天', deposit: 200, ...patch,
})

function account(patch: Partial<LobbyAccount> = {}): LobbyAccount {
  return {
    id: 'a1', accountNo: 'DF10001', status: 'listed', region: 'QQ区', loginMethod: '扫码', channel: '普通区',
    assistTime: '全天', banRecord: false, totalAssets: 200, coinAmount: 100, secretKd: 1.2, level: 40, rank: '黄金',
    safeBox: 9, stamina: '4级', load: '4级', awmCount: 2, helmet6Count: 1, armor6Count: 0, experienceCardCount: 0,
    skins: ['威龙·赤焰'], cycle: '10M/天', coinRatio: 20, remark: '可续租', quote: { ruleVersion: 1, discountPercent: 100, tierHit: null, totalAmount: 700, coinRent: 500, deposit: 200, rentalDays: 10, extraFee: 0 },
    createdAt: '2026-11-01T00:00:00.000Z', ...patch,
  }
}

describe('手机预览 · 模式', () => {
  it('GitHub Pages 自动用演示数据', () => {
    const d = decideMode({ search: '', hash: '#/lobby', storedMode: null, storedApi: null, envMode: 'auto', hostname: 'ilymticszyo.github.io', protocol: 'https:' })
    expect(d.mode).toBe('demo')
    expect(d.explicit).toBe(false)
  })
  it('地址栏和本地选择优先于自动判断', () => {
    const q = decideMode({ search: '?mode=live&api=http://127.0.0.1:8080', hash: '', storedMode: 'demo', storedApi: null, envMode: 'demo', hostname: 'ilymticszyo.github.io', protocol: 'https:' })
    expect(q).toMatchObject({ mode: 'live', explicit: true, apiBase: 'http://127.0.0.1:8080/api' })
    const stored = decideMode({ search: '', hash: '', storedMode: 'live', storedApi: '/api', envMode: 'demo', hostname: 'github.io', protocol: 'https:' })
    expect(stored.mode).toBe('live')
    expect(stored.explicit).toBe(true)
  })
  it('只填了域名时补上 /api', () => {
    expect(normalizeApiBase('')).toBe('/api')
    expect(normalizeApiBase('http://106.15.108.94/')).toBe('http://106.15.108.94/api')
    expect(normalizeApiBase('http://106.15.108.94/api/')).toBe('http://106.15.108.94/api')
  })
  it('https 页面点名去请求 http 时给出原因，而不是发请求', () => {
    expect(liveBlockReason('https:', 'http://106.15.108.94/api')).toMatch(/https/)
    expect(liveBlockReason('http:', '/api')).toBeNull()
    expect(liveBlockReason('https:', '/api')).toBeNull()
  })
})

describe('手机预览 · 大厅筛选', () => {
  const list = [
    account(),
    account({ id: 'a2', accountNo: 'DF10002', region: 'VX区', loginMethod: '均可', safeBox: 4, skins: ['破晓爪刀'], coinAmount: 40, quote: { ruleVersion: 1, discountPercent: 98, tierHit: '300M 档', totalAmount: 200, coinRent: 200, deposit: 0, rentalDays: 4, extraFee: 0 }, createdAt: '2026-11-02T00:00:00.000Z' }),
    account({ id: 'a3', accountNo: 'DF9', banRecord: true, safeBox: 6, skins: ['威龙·赤焰', '破晓爪刀'], experienceCardCount: 1 }),
  ]
  it('编号不区分大小写，皮肤要同时拥有', () => {
    expect(filterAccounts(list, { ...emptyFilter(), keyword: 'df10002' }, 'coin', 'desc').map((a) => a.accountNo)).toEqual(['DF10002'])
    expect(filterAccounts(list, { ...emptyFilter(), skins: ['威龙·赤焰', '破晓爪刀'] }, 'coin', 'desc').map((a) => a.accountNo)).toEqual(['DF9'])
  })
  it('登录方式选扫码时，「均可」仍算符合；快捷筛选看保险格和折扣', () => {
    const scan = filterAccounts(list, { ...emptyFilter(), loginMethod: '扫码' }, 'newest', 'asc').map((a) => a.accountNo)
    expect(scan).toEqual(['DF10001', 'DF9', 'DF10002'])
    expect(filterAccounts(list, { ...emptyFilter(), quick: 'box4' }, 'coin', 'desc').map((a) => a.accountNo)).toEqual(['DF10002'])
    expect(filterAccounts(list, { ...emptyFilter(), quick: 'discount' }, 'coin', 'desc').map((a) => a.accountNo)).toEqual(['DF10002'])
    expect(filterAccounts(list, { ...emptyFilter(), quick: 'small' }, 'price', 'asc').map((a) => a.accountNo)).toEqual(['DF10002'])
  })
  it('没有结果', () => {
    expect(filterAccounts(list, { ...emptyFilter(), region: '不存在' }, 'coin', 'desc')).toEqual([])
  })
})

describe('手机预览 · 算价', () => {
  const opt = { version: 1, channels: ['普通区', '平台专区'], cycles: ['10M/天'], customDiscountMin: 80, customDiscountMax: 100, defaultDeposit: 0 }
  it('演示算价与网页参考实现一致，且不带抽成', () => {
    const input = form()
    const full = calcPricing(input, defaultPricingRule)
    const guest = demoQuote(input)
    expect(full.coinRent).toBe(500)
    expect(guest.coinRent).toBe(full.coinRent)
    expect(guest.totalAmount).toBe(full.totalAmount)
    expect(guest.rentalDays).toBe(full.rentalDays)
    expect(guest).not.toHaveProperty('serviceFee')
    expect(guest).not.toHaveProperty('ownerSettlement')
    expect(validatePricing({ ...input, coinAmount: 0 }, opt)).toContain('纯币需大于 0')
  })
  it('演示大厅报价也来自同一函数，只保留空闲可租', () => {
    const cat = demoCatalog(new Date(2026, 11, 7, 10, 0, 0))
    expect(cat.accounts.length).toBeGreaterThan(0)
    expect(cat.accounts.every((a) => a.status === 'listed')).toBe(true)
    expect(JSON.stringify(cat)).not.toMatch(/admin123|owner123|demo123/)
    for (const a of cat.accounts) {
      const full = calcPricing({
        coinAmount: a.coinAmount, totalAssets: a.totalAssets, coinRatio: a.coinRatio ?? 0, channel: a.channel,
        discountMode: a.discountMode ?? 'system', customDiscountPercent: a.customDiscountPercent, cycle: a.cycle, deposit: a.deposit ?? 0,
      }, defaultPricingRule)
      expect(a.quote?.coinRent).toBe(full.coinRent)
      expect(a.quote?.totalAmount).toBe(full.totalAmount)
      expect(a.quote).not.toHaveProperty('ownerSettlement')
    }
    expect(cat.currentName).toBe('客服小鹿')
  })
  it('接口模式原样使用服务器返回，不在本地重算', async () => {
    const calls: { url: string; body?: string }[] = []
    let n = 0
    const fetchFn = async (url: string, init?: RequestInit) => {
      calls.push({ url, body: typeof init?.body === 'string' ? init.body : undefined })
      n += 1
      const ok = n === 1
      const payload = ok
        ? { ruleVersion: 9, discountPercent: 100, tierHit: null, originalCoinRent: 1, coinRent: 1, extraFee: 0, renterRent: 1, deposit: 0, totalAmount: 2, rentalDays: 3, regularDiscountApplied: false, depositWaived: false }
        : { error: { code: 'VALIDATION_FAILED', message: '纯币需大于 0' } }
      return new Response(JSON.stringify(payload), { status: ok ? 200 : 422, headers: { 'Content-Type': 'application/json' } })
    }
    const api = new LiveApi('http://example.test/api', fetchFn)
    const q = await api.quote(form())
    expect(q.coinRent).toBe(1)
    expect(q.totalAmount).toBe(2)
    expect(calls[0].url).toBe('http://example.test/api/pricing/quote')
    expect(calls[0].body).toContain('"coinAmount":100')
    await expect(api.quote(form({ coinAmount: 0 }))).rejects.toMatchObject({ message: '纯币需大于 0', code: 422 })
  })
  it('网络失败和超时有明确文案', async () => {
    const api = new LiveApi('/api', async () => { throw new Error('offline') })
    await expect(api.meta()).rejects.toBeInstanceOf(ApiError)
    await expect(api.meta()).rejects.toMatchObject({ errorCode: 'NETWORK_ERROR' })
  })
})

describe('手机预览 · 客服排班（演示）', () => {
  it('工作日上午是小鹿，晚上是阿杰，周六上午十点前用备用', () => {
    expect(pickCurrentAgent(demoCsAgents, new Date(2026, 11, 7, 10, 0))?.name).toBe('客服小鹿')
    expect(pickCurrentAgent(demoCsAgents, new Date(2026, 11, 7, 18, 0))?.name).toBe('客服阿杰')
    expect(pickCurrentAgent(demoCsAgents, new Date(2026, 11, 7, 8, 30))?.name).toBe('值班客服（备用）')
    expect(pickCurrentAgent(demoCsAgents, new Date(2026, 11, 5, 11, 0))?.name).toBe('客服阿杰')
    expect(pickCurrentAgent(demoCsAgents, new Date(2026, 11, 5, 9, 15))?.isFallback).toBe(true)
  })
})
