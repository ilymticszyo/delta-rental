<template>
  <div v-if="session.sourceOpen" class="sheet" @click.self="session.sourceOpen = false">
    <div class="sheet-body" role="dialog" aria-label="数据来源">
      <h2>数据来源</h2>
      <button type="button" class="choice" :class="{ on: draft === 'demo' }" @click="draft = 'demo'">
        <b>演示数据</b>
        <span>内置库存。算价走仓库里的参考规则，和网页演示一致。GitHub Pages 用这个。</span>
      </button>
      <button type="button" class="choice" :class="{ on: draft === 'live' }" @click="draft = 'live'">
        <b>连接接口</b>
        <span>读取同域 /api。算价结果由服务器计算，和网页后台是同一套规则。</span>
      </button>
      <div class="field">
        <label for="api-base">接口前缀</label>
        <input id="api-base" v-model="apiBase" placeholder="/api" autocomplete="off" :disabled="draft !== 'live'" />
        <p class="muted">留空表示当前网站的 /api。测试站请把本页面放在同一地址下，例如 /mp/，不要从 https 页面去请求 http。</p>
      </div>
      <div class="row">
        <button class="btn" type="button" @click="session.sourceOpen = false">取消</button>
        <button class="btn primary" type="button" @click="save">应用</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import type { DataMode } from '../lib/mode'
import { applySource, session } from '../session'

const draft = ref<DataMode>(session.mode)
const apiBase = ref(session.apiBase === '/api' ? '' : session.apiBase)

watch(() => session.sourceOpen, (open) => {
  if (!open) return
  draft.value = session.mode
  apiBase.value = session.apiBase === '/api' ? '' : session.apiBase
})

function save() {
  void applySource(draft.value, apiBase.value)
}
</script>
