<template>
  <PageState>
    <div class="page">
      <p v-if="accountNo" class="notice">本次咨询账号：<b>{{ accountNo }}</b>。复制后发给客服即可。</p>
      <p v-if="session.fallback" class="banner">{{ session.fallback }}</p>

      <article class="card center">
        <template v-if="session.current">
          <img v-if="qrSrc" class="qr" :src="qrSrc" alt="客服微信二维码" />
          <h2 style="margin-top:10px">{{ session.current.name }}</h2>
          <p class="muted">微信：{{ session.current.wechat }}{{ session.current.isFallback ? '（当前无排班，显示备用客服）' : '' }}</p>
          <div class="actions">
            <button class="btn" type="button" @click="copyWechat">复制微信</button>
            <button class="btn" type="button" @click="refresh" :disabled="refreshing">{{ refreshing ? '刷新中…' : '刷新' }}</button>
          </div>
          <p class="muted">刷新时间：{{ when }}</p>
          <p v-if="!session.current.qrImageUrl" class="muted">后台目前给的是微信号。这里的二维码按微信号生成，方便保存后用微信扫。</p>
        </template>
        <template v-else>
          <h2>当前暂无可用客服</h2>
          <p class="muted">请稍后再试，或让运营在后台排班里配一个备用客服。</p>
          <button class="btn" type="button" @click="refresh">刷新</button>
        </template>
      </article>

      <article class="card">
        <h3>怎么成交</h3>
        <p class="muted">选好号，复制编号，加当前客服的微信，把编号发过去。租期、押金和交接都在微信里谈。客服再在电脑网页里登记订单。这个页面不收款、不登录。</p>
        <button v-if="accountNo" class="btn block" type="button" @click="copyAccount">复制账号编号 {{ accountNo }}</button>
      </article>

      <p class="section-title">排班</p>
      <article class="card">
        <div v-for="(row, i) in rows" :key="i" class="quote-line">
          <span>{{ row.name }}<br><span class="muted">{{ row.days }}</span></span>
          <b>{{ row.time }}</b>
        </div>
        <p v-if="!rows.length" class="muted">还没有排班。</p>
      </article>

      <button class="btn block" type="button" @click="openSource">切换演示数据 / 接口</button>
    </div>
  </PageState>
</template>

<script setup lang="ts">
import QRCode from 'qrcode'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageState from '../components/PageState.vue'
import { messageOf } from '../lib/api'
import { copyText } from '../lib/clipboard'
import { scheduleRows } from '../lib/cs'
import { openSource, refreshCs, session, showToast } from '../session'

const route = useRoute()
const accountNo = computed(() => String(route.query.account ?? ''))
const rows = computed(() => scheduleRows(session.agents))
const qrSrc = ref('')
const refreshing = ref(false)
const when = computed(() => session.checkedAt ? new Date(session.checkedAt).toLocaleString('zh-CN', { hour12: false }) : '')

watch(() => session.current, async (agent) => {
  qrSrc.value = ''
  if (!agent) return
  if (agent.qrImageUrl) { qrSrc.value = agent.qrImageUrl; return }
  qrSrc.value = await QRCode.toDataURL(`微信:${agent.wechat}`, { width: 392, margin: 1 })
}, { immediate: true })

async function copyWechat() {
  if (!session.current) return
  const ok = await copyText(session.current.wechat)
  showToast(ok ? '已复制微信号' : '复制失败')
}
async function copyAccount() {
  if (!accountNo.value) return
  const ok = await copyText(accountNo.value)
  showToast(ok ? `已复制 ${accountNo.value}` : '复制失败')
}
async function refresh() {
  refreshing.value = true
  try {
    await refreshCs()
    showToast('已刷新当前客服')
  } catch (e) {
    showToast(messageOf(e))
  } finally {
    refreshing.value = false
  }
}
</script>
