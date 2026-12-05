/** 客人门口用到的字段。与网页 `LobbyAccount` / `POST /pricing/quote` 对齐，多出来的内部字段可以出现，但界面默认不靠它们。 */

export type DiscountMode = 'system' | 'custom'
export type AccountStatus = 'draft' | 'listed' | 'rented' | 'settling' | 'off' | 'held'

export interface GuestQuote {
  ruleVersion: number
  discountPercent: number
  tierHit: string | null
  originalCoinRent?: number
  coinRent?: number
  extraFee?: number
  renterRent?: number
  deposit?: number
  totalAmount?: number
  rentalDays?: number
  regularDiscountApplied?: boolean
  depositWaived?: boolean
  usedRatio?: number
  /** 仅当接口把内部字段返回给当前调用方时才有（客人门口通常没有） */
  serviceFeeRate?: number
  serviceFee?: number
  ownerSettlement?: number
}

export interface SkinDict { name: string; category: string }

export interface DictSet {
  regions: string[]
  loginMethods: string[]
  ranks: string[]
  safeBoxes: number[]
  stamina: string[]
  loads: string[]
  skins: SkinDict[]
  channels: string[]
  cycles: string[]
}

export interface PricingOptions {
  version: number
  channels: string[]
  cycles: string[]
  customDiscountMin: number
  customDiscountMax: number
  defaultDeposit: number
}

export interface Attachment { id?: string; name?: string; dataUrl?: string; url?: string }

export interface LobbyAccount {
  id: string
  accountNo: string
  status: AccountStatus
  region: string
  loginMethod: string
  channel: string
  assistTime: string
  banRecord: boolean
  totalAssets: number
  coinAmount: number
  secretKd: number
  level: number
  rank: string
  safeBox: number
  stamina: string
  load: string
  awmCount: number
  helmet6Count: number
  armor6Count: number
  experienceCardCount: number
  skins: string[]
  cycle: string
  coinRatio?: number
  discountMode?: DiscountMode
  customDiscountPercent?: number
  deposit?: number
  remark?: string
  quote: GuestQuote | null
  attachments?: Attachment[]
  createdAt: string
}

export interface CsShift { weekdays: number[]; start: string; end: string }
export interface CsAgent {
  id: string
  name: string
  wechat: string
  isFallback: boolean
  schedule: CsShift[]
  qrImageUrl?: string
}

export interface PricingForm {
  coinAmount: number
  totalAssets: number
  coinRatio: number
  channel: string
  discountMode: DiscountMode
  customDiscountPercent?: number
  cycle: string
  deposit: number
  renterContact?: string
  region?: string
  loginMethod?: string
  assistTime?: string
  safeBox?: number
  awmCount?: number
  helmet6Count?: number
  armor6Count?: number
  skins?: string[]
  rank?: string
}

export const STATUS_LABEL: Record<AccountStatus, string> = {
  draft: '草稿 / 待确认',
  listed: '空闲可租',
  rented: '租赁中',
  settling: '待结算',
  off: '已下架',
  held: '已回收持有',
}
