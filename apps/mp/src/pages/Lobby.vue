<template>
  <PageState>
    <div class="page">
      <p class="notice">公告：这里只做客人和号主看号的门口。成交在微信里谈，由客服在电脑后台登记。AWM / 6头 / 6甲按实际使用从押金扣除。</p>
      <p v-if="session.fallback" class="banner">{{ session.fallback }}</p>
      <p v-else-if="session.mode === 'demo'" class="hint">演示库存，算价规则与网页演示相同。放到测试站的 /mp/ 后会改读真实接口。</p>
      <p v-else class="hint">已连接接口{{ session.serverVersion ? ` v${session.serverVersion}` : '' }}。列表和价格来自后台。</p>

      <div class="search">
        <input v-model="f.keyword" type="search" placeholder="搜索编号或皮肤" enterkeyhint="search" aria-label="搜索编号或皮肤" />
        <button class="btn" type="button" @click="openSheet">筛选{{ extra ? ` ${extra}` : '' }}</button>
      </div>
      <div class="chips" aria-label="快捷筛选">
        <button v-for="q in QUICK_FILTERS" :key="q.key" type="button" class="chip" :class="{ on: f.quick === q.key }" @click="f.quick = f.quick === q.key ? '' : q.key">{{ q.label }}</button>
        <button type="button" class="chip" :class="{ on: sortKey === 'coin' }" @click="toggleSort('coin')">纯币</button>
        <button type="button" class="chip" :class="{ on: sortKey === 'price' }" @click="toggleSort('price')">价格</button>
        <button type="button" class="chip" @click="sortDir = sortDir === 'desc' ? 'asc' : 'desc'">{{ sortDir === 'desc' ? '高到低' : '低到高' }}</button>
      </div>

      <p class="count">共 {{ filtered.length }} 个空闲可租</p>
      <div v-if="!filtered.length" class="state">
        <h2>没有符合条件的账号</h2>
        <p>换个条件，或者清空筛选再看。</p>
        <button class="btn primary" type="button" @click="reset">清空筛选</button>
      </div>
      <article v-for="a in shown" :key="a.id" class="card">
        <div class="row">
          <h2>{{ a.accountNo }}</h2>
          <span class="tag">空闲可租</span>
        </div>
        <p class="muted" style="margin:8px 0 0">纯币 <b style="color:var(--ink)">{{ a.coinAmount }}M</b> · {{ a.safeBox }} 格 · {{ a.rank || '未配置' }} · KD {{ a.secretKd }}</p>
        <p class="muted">{{ a.region || '未配置' }} / {{ a.loginMethod || '未配置' }} / {{ a.channel || '未配置' }}</p>
        <p class="muted">AWM {{ a.awmCount }} · 6头 {{ a.helmet6Count }} · 6甲 {{ a.armor6Count }}</p>
        <div class="skins">
          <span v-for="s in a.skins.slice(0, 3)" :key="s" class="skin">{{ s }}</span>
          <span v-if="a.skins.length > 3" class="muted">+{{ a.skins.length - 3 }}</span>
          <span v-if="!a.skins.length" class="muted">无皮肤</span>
        </div>
        <div class="row">
          <span v-if="a.quote?.totalAmount != null" class="money">¥{{ a.quote.totalAmount }}</span>
          <span v-else class="muted">暂无报价</span>
          <span class="muted">{{ a.quote?.rentalDays ?? '—' }} 天 · 押金 {{ a.quote?.deposit ?? '—' }}</span>
        </div>
        <div class="actions">
          <button class="btn" type="button" @click="copyNo(a.accountNo)">复制编号</button>
          <button class="btn" type="button" @click="go(a)">详情</button>
          <button class="btn primary" type="button" @click="contact(a)">联系客服</button>
        </div>
      </article>
      <button v-if="shown.length < filtered.length" class="btn block" type="button" @click="pageSize += 8">再看 8 个</button>
    </div>

    <Teleport to=".shell">
    <div v-if="sheet" class="sheet" @click.self="sheet = false">
      <div class="sheet-body" role="dialog" aria-label="筛选">
        <h2>筛选</h2>
        <p class="group-label">大区</p>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: !draft.region }" @click="draft.region = ''">不限</button>
          <button v-for="o in session.dicts.regions" :key="o" type="button" class="chip" :class="{ on: draft.region === o }" @click="draft.region = o">{{ o }}</button>
        </div>
        <p class="group-label">登录方式</p>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: !draft.loginMethod }" @click="draft.loginMethod = ''">不限</button>
          <button v-for="o in session.dicts.loginMethods" :key="o" type="button" class="chip" :class="{ on: draft.loginMethod === o }" @click="draft.loginMethod = o">{{ o }}</button>
        </div>
        <p class="group-label">渠道</p>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: !draft.channel }" @click="draft.channel = ''">不限</button>
          <button v-for="o in session.dicts.channels" :key="o" type="button" class="chip" :class="{ on: draft.channel === o }" @click="draft.channel = o">{{ o }}</button>
        </div>
        <p class="group-label">保险格</p>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: draft.safeBox == null }" @click="draft.safeBox = undefined">不限</button>
          <button v-for="o in session.dicts.safeBoxes" :key="o" type="button" class="chip" :class="{ on: draft.safeBox === o }" @click="draft.safeBox = o">{{ o }} 格</button>
        </div>
        <p class="group-label">段位</p>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: !draft.rank }" @click="draft.rank = ''">不限</button>
          <button v-for="o in session.dicts.ranks" :key="o" type="button" class="chip" :class="{ on: draft.rank === o }" @click="draft.rank = o">{{ o }}</button>
        </div>
        <p class="group-label">封禁记录</p>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: !draft.ban }" @click="draft.ban = ''">不限</button>
          <button type="button" class="chip" :class="{ on: draft.ban === 'no' }" @click="draft.ban = 'no'">无封禁</button>
          <button type="button" class="chip" :class="{ on: draft.ban === 'yes' }" @click="draft.ban = 'yes'">有封禁</button>
        </div>
        <p class="group-label">皮肤（需同时拥有）</p>
        <div class="chips">
          <button v-for="s in session.dicts.skins" :key="s.name" type="button" class="chip" :class="{ on: draft.skins.includes(s.name) }" @click="toggleSkin(s.name)">{{ s.name }}</button>
        </div>
        <div class="inline-2">
          <div class="field"><label>纯币最少 (M)</label><input inputmode="decimal" :value="numText(draft.coinMin)" @input="draft.coinMin = parseNum(($event.target as HTMLInputElement).value)" /></div>
          <div class="field"><label>纯币最多 (M)</label><input inputmode="decimal" :value="numText(draft.coinMax)" @input="draft.coinMax = parseNum(($event.target as HTMLInputElement).value)" /></div>
        </div>
        <div class="inline-2">
          <div class="field"><label>总金额最少</label><input inputmode="decimal" :value="numText(draft.priceMin)" @input="draft.priceMin = parseNum(($event.target as HTMLInputElement).value)" /></div>
          <div class="field"><label>总金额最多</label><input inputmode="decimal" :value="numText(draft.priceMax)" @input="draft.priceMax = parseNum(($event.target as HTMLInputElement).value)" /></div>
        </div>
        <div class="inline-3">
          <div class="field"><label>AWM ≥</label><input inputmode="numeric" :value="numText(draft.awm)" @input="draft.awm = parseNum(($event.target as HTMLInputElement).value)" /></div>
          <div class="field"><label>6头 ≥</label><input inputmode="numeric" :value="numText(draft.h6)" @input="draft.h6 = parseNum(($event.target as HTMLInputElement).value)" /></div>
          <div class="field"><label>6甲 ≥</label><input inputmode="numeric" :value="numText(draft.a6)" @input="draft.a6 = parseNum(($event.target as HTMLInputElement).value)" /></div>
        </div>
        <div class="field">
          <label>绝密 KD ≥</label>
          <input inputmode="decimal" :value="numText(draft.kd)" @input="draft.kd = parseNum(($event.target as HTMLInputElement).value)" />
        </div>
        <button type="button" class="chip" :class="{ on: draft.expCard }" @click="draft.expCard = !draft.expCard">有九格体验卡</button>
        <div class="row" style="margin-top:14px">
          <button class="btn" type="button" @click="clearDraft">清空</button>
          <button class="btn primary" type="button" @click="apply">看结果</button>
        </div>
      </div>
    </div>
    </Teleport>
  </PageState>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PageState from '../components/PageState.vue'
import { copyText } from '../lib/clipboard'
import { cloneFilter, emptyFilter, filterAccounts, QUICK_FILTERS, sheetFilterCount, type LobbyFilter, type SortKey } from '../lib/filter'
import { messageOf } from '../lib/api'
import type { LobbyAccount } from '../lib/types'
import { liveClient, reload, session, showToast } from '../session'

const router = useRouter()
const f = reactive<LobbyFilter>(emptyFilter())
const draft = reactive<LobbyFilter>(emptyFilter())
const sortKey = ref<SortKey>('coin')
const sortDir = ref<'asc' | 'desc'>('desc')
const pageSize = ref(8)
const sheet = ref(false)

watch(f, () => { pageSize.value = 8 })
const extra = computed(() => sheetFilterCount(f))
const filtered = computed(() => filterAccounts(session.accounts, f, sortKey.value, sortDir.value))
const shown = computed(() => filtered.value.slice(0, pageSize.value))

function reset() { Object.assign(f, emptyFilter()) }
function openSheet() {
  Object.assign(draft, cloneFilter(f))
  sheet.value = true
}
function apply() {
  Object.assign(f, cloneFilter(draft))
  sheet.value = false
}
function clearDraft() { Object.assign(draft, emptyFilter()) }
function toggleSkin(name: string) {
  draft.skins = draft.skins.includes(name) ? draft.skins.filter((s) => s !== name) : [...draft.skins, name]
}
function toggleSort(key: SortKey) {
  if (sortKey.value === key) sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
  else { sortKey.value = key; sortDir.value = 'desc' }
}
function numText(n: number | undefined) { return n == null ? '' : String(n) }
function parseNum(s: string): number | undefined {
  if (!s.trim()) return undefined
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
}
async function copyNo(no: string) {
  const ok = await copyText(no)
  showToast(ok ? `已复制 ${no}` : '复制失败，请长按编号')
}
function go(a: LobbyAccount) { router.push(`/account/${a.id}`) }
async function contact(a: LobbyAccount) {
  const client = liveClient()
  if (client) {
    try {
      const fresh = await client.getAccount(a.id)
      if (!fresh || fresh.status !== 'listed') {
        showToast('该账号已不可租，请重新选择')
        await reload()
        return
      }
    } catch (e) {
      showToast(messageOf(e))
      return
    }
  }
  router.push({ path: '/contact', query: { account: a.accountNo } })
}
</script>
