<template>
  <PageState>
    <div class="page">
      <p class="notice">算价按当前规则出结果，成交仍在微信里确认。改了表单需要重新计算。</p>
      <p v-if="session.fallback" class="banner">{{ session.fallback }}</p>
      <p v-else-if="session.mode === 'demo'" class="hint">演示模式走仓库参考规则（与网页演示相同），不套用熟客档案。连上接口后由服务器计算，熟客折扣也由服务器识别。</p>

      <div class="field">
        <label for="coin">纯币 (M)</label>
        <input id="coin" v-model.number="form.coinAmount" inputmode="decimal" />
      </div>
      <div class="inline-2">
        <div class="field">
          <label for="assets">总资产 (M)</label>
          <input id="assets" v-model.number="form.totalAssets" inputmode="decimal" />
        </div>
        <div class="field">
          <label for="ratio">纯币比例 1:</label>
          <input id="ratio" v-model.number="form.coinRatio" inputmode="decimal" />
        </div>
      </div>
      <div class="field">
        <label for="channel">上架渠道</label>
        <select id="channel" v-model="form.channel">
          <option v-for="o in session.options.channels" :key="o" :value="o">{{ o }}</option>
        </select>
      </div>
      <div class="inline-2">
        <div class="field">
          <label for="cycle">周期</label>
          <select id="cycle" v-model="form.cycle">
            <option v-for="o in session.options.cycles" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
        <div class="field">
          <label for="deposit">押金 (元)</label>
          <input id="deposit" v-model.number="form.deposit" inputmode="numeric" />
        </div>
      </div>
      <div class="field">
        <label>折扣</label>
        <div class="seg">
          <button type="button" class="chip" :class="{ on: form.discountMode === 'system' }" @click="form.discountMode = 'system'">系统推荐</button>
          <button type="button" class="chip" :class="{ on: form.discountMode === 'custom' }" @click="form.discountMode = 'custom'">自定义</button>
        </div>
        <input v-if="form.discountMode === 'custom'" v-model.number="form.customDiscountPercent" inputmode="numeric" :placeholder="`${session.options.customDiscountMin}-${session.options.customDiscountMax}`" style="margin-top:8px" />
      </div>
      <div class="field">
        <label for="renter">租客联系方式（可选）</label>
        <input id="renter" v-model="form.renterContact" placeholder="熟客优惠由服务器识别" autocomplete="off" />
      </div>

      <p class="section-title">顺便记下，方便复制给客服</p>
      <div class="inline-2">
        <div class="field">
          <label for="region">大区</label>
          <select id="region" v-model="form.region">
            <option value="">未选</option>
            <option v-for="o in session.dicts.regions" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
        <div class="field">
          <label for="login">上号方式</label>
          <select id="login" v-model="form.loginMethod">
            <option value="">未选</option>
            <option v-for="o in session.dicts.loginMethods" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label for="assist">辅助上号时段</label>
        <input id="assist" v-model="form.assistTime" placeholder="如 09:00-23:00 / 全天" />
      </div>

      <p v-for="e in errors" :key="e" class="err">{{ e }}</p>
      <p v-if="calcError" class="err">{{ calcError }}</p>
      <button class="btn primary block" type="button" :disabled="busy" @click="calc">{{ busy ? '正在计算…' : '立即精准计算' }}</button>

      <article v-if="result" ref="resultEl" class="card" style="margin-top:14px">
        <h3>计算结果</h3>
        <p v-if="result.regularDiscountApplied || result.depositWaived" class="hint">已识别熟客{{ result.regularDiscountApplied ? '，已带入熟客折扣' : '' }}{{ result.depositWaived ? '，免押金' : '' }}。</p>
        <div v-for="row in rows" :key="row.label" class="quote-line" :class="{ em: row.emphasis }">
          <span>{{ row.label }}</span><b>{{ row.value }}</b>
        </div>
        <p class="muted">{{ session.mode === 'live' ? '这一笔由服务器按当前规则算出。' : '这一笔按仓库参考规则算出，不是测试站实时规则。' }}</p>
        <button class="btn block" type="button" style="margin-top:8px" @click="copyResult">复制算价结果</button>
      </article>
    </div>
  </PageState>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import PageState from '../components/PageState.vue'
import { messageOf } from '../lib/api'
import { copyText } from '../lib/clipboard'
import { demoQuote } from '../lib/demo'
import { quoteRows, quoteText } from '../lib/quote'
import type { GuestQuote, PricingForm } from '../lib/types'
import { validatePricing } from '../lib/validate'
import { liveClient, session, showToast } from '../session'

function blank(): PricingForm {
  return {
    coinAmount: 100,
    totalAssets: 150,
    coinRatio: 20,
    channel: session.options.channels[0] ?? '普通区',
    cycle: session.options.cycles.includes('10M/天') ? '10M/天' : (session.options.cycles[0] ?? '10M/天'),
    deposit: session.options.defaultDeposit ?? 0,
    discountMode: 'system',
    customDiscountPercent: 95,
    renterContact: '',
    region: session.dicts.regions[0] ?? '',
    loginMethod: session.dicts.loginMethods[0] ?? '',
    assistTime: '全天',
  }
}

const form = reactive<PricingForm>(blank())
const result = ref<GuestQuote | null>(null)
const resultEl = ref<HTMLElement | null>(null)
const errors = ref<string[]>([])
const calcError = ref('')
const busy = ref(false)
const rows = computed(() => quoteRows(result.value))

function readSeed() {
  const raw = sessionStorage.getItem('mp:pricing-seed')
  if (!raw) return
  sessionStorage.removeItem('mp:pricing-seed')
  try {
    const seed = JSON.parse(raw) as PricingForm
    Object.assign(form, blank(), seed)
    result.value = null
  } catch { /* 坏掉的草稿直接忽略 */ }
}
readSeed()

watch(form, () => { result.value = null; errors.value = []; calcError.value = '' })
watch(() => session.mode, () => { result.value = null })

async function calc() {
  errors.value = validatePricing(form, session.options)
  calcError.value = ''
  result.value = null
  if (errors.value.length) return
  const client = liveClient()
  busy.value = true
  try {
    if (client) result.value = await client.quote({ ...form, renterContact: form.renterContact?.trim() || undefined })
    else result.value = demoQuote(form)
    await nextTick()
    resultEl.value?.scrollIntoView({ block: 'nearest' })
  } catch (e) {
    calcError.value = messageOf(e)
  } finally {
    busy.value = false
  }
}

async function copyResult() {
  if (!result.value) return
  const ok = await copyText(quoteText(form, result.value))
  showToast(ok ? '已复制算价结果' : '复制失败')
}
</script>
