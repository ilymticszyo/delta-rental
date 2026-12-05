<template>
  <PageState>
    <div v-if="!session.ready || loading" class="page"><p class="hint">正在读取这个账号…</p></div>
    <div v-else-if="error" class="page">
      <div class="state">
        <h2>账号没打开</h2>
        <p>{{ error }}</p>
        <button class="btn" type="button" @click="router.push('/lobby')">返回大厅</button>
      </div>
    </div>
    <div v-else-if="!account" class="page">
      <div class="state">
        <h2>账号不存在</h2>
        <p>可能已经下架，回大厅再挑一个。</p>
        <button class="btn primary" type="button" @click="router.push('/lobby')">返回大厅</button>
      </div>
    </div>
    <div v-else class="page">
      <p v-if="account.status !== 'listed'" class="banner">该账号当前为「{{ STATUS_LABEL[account.status] }}」，暂不可租，请重新选择。</p>
      <article class="card">
        <div class="row">
          <h2>{{ account.accountNo }}</h2>
          <span class="tag" :class="{ warn: account.status !== 'listed' }">{{ STATUS_LABEL[account.status] }}</span>
        </div>
        <div class="actions">
          <button class="btn" type="button" @click="copyNo">复制编号</button>
          <button class="btn primary" type="button" :disabled="account.status !== 'listed'" @click="contact">联系客服</button>
        </div>
      </article>

      <p class="section-title">报价</p>
      <article class="card">
        <template v-if="account.quote">
          <div v-for="row in rows" :key="row.label" class="quote-line" :class="{ em: row.emphasis }">
            <span>{{ row.label }}</span><b>{{ row.value }}</b>
          </div>
          <p class="muted" style="margin-top:10px">AWM / 6头 / 6甲按实际使用从押金扣除。服务费和号主到手不在这个门口展示。</p>
        </template>
        <p v-else class="muted">这个号暂时没有可展示的报价。</p>
        <button class="btn block" type="button" style="margin-top:12px" @click="toPricing">用这个号的参数算一笔</button>
      </article>

      <p class="section-title">资产</p>
      <article class="card">
        <dl class="kv">
          <div><dt>大区</dt><dd>{{ account.region || '未配置' }}</dd></div>
          <div><dt>登录方式</dt><dd>{{ account.loginMethod || '未配置' }}</dd></div>
          <div><dt>上架渠道</dt><dd>{{ account.channel || '未配置' }}</dd></div>
          <div><dt>辅助上号</dt><dd>{{ account.assistTime || '未配置' }}</dd></div>
          <div><dt>纯币</dt><dd>{{ account.coinAmount }} M</dd></div>
          <div><dt>总资产</dt><dd>{{ account.totalAssets }} M</dd></div>
          <div><dt>比例</dt><dd>1 : {{ account.coinRatio ?? '—' }}</dd></div>
          <div><dt>等级</dt><dd>{{ account.level }}</dd></div>
          <div><dt>段位</dt><dd>{{ account.rank || '未配置' }}</dd></div>
          <div><dt>绝密 KD</dt><dd>{{ account.secretKd }}</dd></div>
          <div><dt>保险格</dt><dd>{{ account.safeBox }} 格</dd></div>
          <div><dt>体力</dt><dd>{{ account.stamina || '未配置' }}</dd></div>
          <div><dt>负重</dt><dd>{{ account.load || '未配置' }}</dd></div>
          <div><dt>AWM</dt><dd>{{ account.awmCount }}</dd></div>
          <div><dt>6 头</dt><dd>{{ account.helmet6Count }}</dd></div>
          <div><dt>6 甲</dt><dd>{{ account.armor6Count }}</dd></div>
          <div><dt>九格体验卡</dt><dd>{{ account.experienceCardCount }}</dd></div>
          <div><dt>封禁记录</dt><dd>{{ account.banRecord ? '有' : '无' }}</dd></div>
          <div><dt>周期</dt><dd>{{ account.cycle || '未配置' }}</dd></div>
          <div class="wide"><dt>对外备注</dt><dd>{{ account.remark || '—' }}</dd></div>
        </dl>
      </article>

      <p class="section-title">皮肤（{{ account.skins.length }}）</p>
      <article class="card">
        <div v-if="account.skins.length" class="skins">
          <span v-for="s in account.skins" :key="s" class="skin">{{ s }} · {{ category(s) }}</span>
        </div>
        <p v-else class="muted">无皮肤</p>
        <div v-if="shots.length" class="skins" style="margin-top:10px">
          <img v-for="(src, i) in shots" :key="i" :src="src" alt="资产截图" style="width:100%;border-radius:12px" />
        </div>
      </article>

    </div>
  </PageState>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageState from '../components/PageState.vue'
import { messageOf } from '../lib/api'
import { copyText } from '../lib/clipboard'
import { quoteRows } from '../lib/quote'
import { STATUS_LABEL, type LobbyAccount, type PricingForm } from '../lib/types'
import { liveClient, session, showToast } from '../session'

const route = useRoute()
const router = useRouter()
const account = ref<LobbyAccount | null>(null)
const loading = ref(false)
const error = ref('')

const rows = computed(() => quoteRows(account.value?.quote))
const shots = computed(() => (account.value?.attachments ?? []).map((a) => a.dataUrl || a.url).filter((x): x is string => !!x))

function category(name: string) {
  return session.dicts.skins.find((s) => s.name === name)?.category ?? '未配置'
}

async function load(id: string) {
  error.value = ''
  account.value = null
  if (session.error) return
  const client = liveClient()
  if (!client) {
    account.value = session.accounts.find((a) => a.id === id) ?? null
    return
  }
  loading.value = true
  try {
    account.value = (await client.getAccount(id)) ?? null
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    loading.value = false
  }
}

watch(() => [route.params.id, session.ready, session.mode, session.error] as const, () => {
  if (!session.ready) return
  const id = String(route.params.id || '')
  if (id) void load(id)
}, { immediate: true })

async function copyNo() {
  if (!account.value) return
  const ok = await copyText(account.value.accountNo)
  showToast(ok ? `已复制 ${account.value.accountNo}` : '复制失败，请长按编号')
}
function contact() {
  if (!account.value || account.value.status !== 'listed') return
  router.push({ path: '/contact', query: { account: account.value.accountNo } })
}
function toPricing() {
  const a = account.value
  if (!a) return
  const seed: PricingForm = {
    coinAmount: a.coinAmount,
    totalAssets: a.totalAssets,
    coinRatio: a.coinRatio || 20,
    channel: a.channel,
    cycle: a.cycle,
    deposit: a.deposit ?? a.quote?.deposit ?? session.options.defaultDeposit,
    discountMode: a.discountMode ?? 'system',
    customDiscountPercent: a.customDiscountPercent,
    region: a.region,
    loginMethod: a.loginMethod,
    assistTime: a.assistTime,
    safeBox: a.safeBox,
    awmCount: a.awmCount,
    helmet6Count: a.helmet6Count,
    armor6Count: a.armor6Count,
    skins: [...a.skins],
    rank: a.rank,
  }
  sessionStorage.setItem('mp:pricing-seed', JSON.stringify(seed))
  router.push('/pricing')
}
</script>
