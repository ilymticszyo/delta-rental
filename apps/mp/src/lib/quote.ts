import type { GuestQuote, PricingForm } from './types'

export interface QuoteRow { label: string; value: string; emphasis?: boolean }

export function quoteRows(q: GuestQuote | null | undefined): QuoteRow[] {
  if (!q) return []
  const rows: QuoteRow[] = []
  if (q.originalCoinRent != null) {
    const ratio = q.usedRatio != null ? `（实际比例 1:${q.usedRatio}）` : ''
    rows.push({ label: '原纯币租金', value: `${q.originalCoinRent} 元${ratio}` })
  }
  if (q.discountPercent != null) rows.push({ label: '折扣', value: `${q.discountPercent}${q.tierHit ? `（${q.tierHit}）` : ''}` })
  if (q.coinRent != null) rows.push({ label: '纯币租金', value: `${q.coinRent} 元${q.regularDiscountApplied ? '（含熟客折扣）' : ''}` })
  if (q.serviceFee != null) rows.push({ label: '服务费', value: `${q.serviceFee} 元${q.serviceFeeRate != null ? `（${q.serviceFeeRate}%）` : ''}` })
  if (q.ownerSettlement != null) rows.push({ label: '号主可得', value: `${q.ownerSettlement} 元` })
  if (q.extraFee != null) rows.push({ label: '附加服务费', value: `${q.extraFee} 元` })
  if (q.deposit != null) rows.push({ label: '押金', value: `${q.deposit} 元${q.depositWaived ? '（熟客免押）' : ''}` })
  if (q.renterRent != null) rows.push({ label: '租客应付租金', value: `${q.renterRent} 元` })
  if (q.totalAmount != null) rows.push({ label: '总金额', value: `${q.totalAmount} 元`, emphasis: true })
  if (q.rentalDays != null) rows.push({ label: '出租天数', value: `${q.rentalDays} 天` })
  if (q.ruleVersion != null) rows.push({ label: '规则版本', value: `v${q.ruleVersion}` })
  return rows
}

export function quoteText(form: PricingForm, q: GuestQuote): string {
  const lines = [
    '【三角洲行动 出租算价】',
    `纯币：${form.coinAmount}M  总资产：${form.totalAssets}M`,
    `比例：1:${form.coinRatio}${q.usedRatio != null ? `（实际 1:${q.usedRatio}）` : ''}  渠道：${form.channel}  周期：${form.cycle}`,
  ]
  if (form.region) lines.push(`大区：${form.region}${form.loginMethod ? `  上号：${form.loginMethod}` : ''}`)
  if (q.originalCoinRent != null || q.coinRent != null) {
    lines.push(`原租金：${q.originalCoinRent ?? '—'} 元  折扣：${q.discountPercent}  折后租金：${q.coinRent ?? '—'} 元${q.regularDiscountApplied ? '（含熟客折扣）' : ''}`)
  }
  if (q.serviceFee != null || q.ownerSettlement != null) {
    lines.push(`服务费${q.serviceFeeRate != null ? `（${q.serviceFeeRate}%）` : ''}：${q.serviceFee ?? '—'} 元  号主可得：${q.ownerSettlement ?? '—'} 元`)
  }
  lines.push(`附加服务费：${q.extraFee ?? 0} 元  押金：${q.deposit ?? 0} 元${q.depositWaived ? '（熟客免押）' : ''}  总金额：${q.totalAmount ?? '—'} 元`)
  lines.push(`出租天数：${q.rentalDays ?? '—'} 天  规则版本：v${q.ruleVersion}`)
  lines.push('成交在微信里确认，最终以客服为准。AWM / 6头 / 6甲按实际使用从押金扣除。')
  return lines.join('\n')
}

/** 客人门口不展示抽成。演示算价走同一套参考函数后，去掉这三项，和未登录接口的返回对齐。 */
export function guestFromFull(full: GuestQuote & { serviceFee?: number; serviceFeeRate?: number; ownerSettlement?: number }): GuestQuote {
  const { serviceFee: _s, serviceFeeRate: _r, ownerSettlement: _o, ...rest } = full
  return rest
}
