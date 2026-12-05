import type { PricingForm, PricingOptions } from './types'

export function validatePricing(form: PricingForm, opt: PricingOptions): string[] {
  const errs: string[] = []
  if (!(form.coinAmount > 0)) errs.push('纯币需大于 0')
  if (!(form.totalAssets >= 0)) errs.push('总资产不能为负')
  if (!(form.coinRatio > 0)) errs.push('纯币比例需大于 0')
  if (!form.channel || !opt.channels.includes(form.channel)) errs.push('请选择上架渠道')
  if (!form.cycle || !opt.cycles.includes(form.cycle)) errs.push('请选择周期')
  if (!(form.deposit >= 0)) errs.push('押金不能为负')
  if (form.discountMode === 'custom') {
    const d = form.customDiscountPercent
    if (d == null || !Number.isInteger(d) || d < opt.customDiscountMin || d > opt.customDiscountMax) {
      errs.push(`自定义折扣需为 ${opt.customDiscountMin}-${opt.customDiscountMax} 的整数`)
    }
  }
  return errs
}
