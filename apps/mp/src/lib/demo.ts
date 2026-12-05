import { dicts as seedDicts, defaultPricingRule } from '../../../../src/config/rules'
import { calcPricing } from '../../../../src/domain/pricing'
import { demoCsAgents, seedAccounts } from '../../../../src/mock/seed'
import { pickCurrentAgent } from './cs'
import { guestFromFull } from './quote'
import type { DictSet, GuestQuote, LobbyAccount, PricingForm, PricingOptions } from './types'

export function pricingOptionsFromRule(): PricingOptions {
  return {
    version: defaultPricingRule.version,
    channels: Object.keys(defaultPricingRule.channelFeeRates),
    cycles: Object.keys(defaultPricingRule.cycleValues),
    customDiscountMin: defaultPricingRule.customDiscountMin,
    customDiscountMax: defaultPricingRule.customDiscountMax,
    defaultDeposit: defaultPricingRule.defaultDeposit,
  }
}

export function bundledDicts(): DictSet {
  const opt = pricingOptionsFromRule()
  return {
    regions: [...seedDicts.regions],
    loginMethods: [...seedDicts.loginMethods],
    ranks: [...seedDicts.ranks],
    safeBoxes: [...seedDicts.safeBoxes],
    stamina: [...seedDicts.stamina],
    loads: [...seedDicts.loads],
    skins: seedDicts.skins.map((s) => ({ ...s })),
    channels: opt.channels,
    cycles: opt.cycles,
  }
}

/** 演示算价：调用网页同一套 `calcPricing`，再按客人门口去掉抽成字段。不读取测试站。 */
export function demoQuote(input: PricingForm): GuestQuote {
  const full = calcPricing({
    coinAmount: input.coinAmount,
    totalAssets: input.totalAssets,
    coinRatio: input.coinRatio,
    channel: input.channel,
    discountMode: input.discountMode,
    customDiscountPercent: input.customDiscountPercent,
    cycle: input.cycle,
    deposit: input.deposit,
  }, defaultPricingRule)
  return guestFromFull(full)
}

export function demoCatalog(now = new Date()): { accounts: LobbyAccount[]; currentName: string | null } {
  const accounts = seedAccounts().map((a, i): LobbyAccount => {
    const n = 10001 + i
    const quote = demoQuote({
      coinAmount: a.coinAmount,
      totalAssets: a.totalAssets,
      coinRatio: a.coinRatio,
      channel: a.channel,
      discountMode: a.discountMode,
      customDiscountPercent: a.customDiscountPercent,
      cycle: a.cycle,
      deposit: a.deposit,
    })
    return {
      id: `a${n}`,
      accountNo: `DF${n}`,
      status: a.status,
      region: a.region,
      loginMethod: a.loginMethod,
      channel: a.channel,
      assistTime: a.assistTime,
      banRecord: a.banRecord,
      totalAssets: a.totalAssets,
      coinAmount: a.coinAmount,
      secretKd: a.secretKd,
      level: a.level,
      rank: a.rank,
      safeBox: a.safeBox,
      stamina: a.stamina,
      load: a.load,
      awmCount: a.awmCount,
      helmet6Count: a.helmet6Count,
      armor6Count: a.armor6Count,
      experienceCardCount: a.experienceCardCount,
      skins: [...a.skins],
      cycle: a.cycle,
      coinRatio: a.coinRatio,
      discountMode: a.discountMode,
      customDiscountPercent: a.customDiscountPercent,
      deposit: a.deposit,
      remark: a.remark,
      quote,
      attachments: [],
      createdAt: new Date(Date.UTC(2026, 10, 1) + i * 3600_000).toISOString(),
    }
  }).filter((a) => a.status === 'listed')
  return { accounts, currentName: pickCurrentAgent(demoCsAgents, now)?.name ?? null }
}

export { demoCsAgents }
