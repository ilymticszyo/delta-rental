<template>
  <div class="stage">
    <div class="shell">
      <header class="nav">
        <button v-if="showBack" class="back" type="button" @click="back">返回</button>
        <span v-else />
        <h1>{{ title }}</h1>
        <button class="mode" type="button" @click="openSource">{{ session.mode === 'demo' ? '演示' : '接口' }}</button>
      </header>
      <main ref="mainEl" class="main">
        <router-view />
      </main>
      <nav v-if="tab" class="tabbar" aria-label="底部导航">
        <router-link to="/lobby" :class="{ on: tab === 'lobby' }">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>
          大厅
        </router-link>
        <router-link to="/pricing" :class="{ on: tab === 'pricing' }">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>
          算价
        </router-link>
        <router-link to="/contact" :class="{ on: tab === 'contact' }">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 0 1 14 0"/><path d="M5 12v4.5A2.5 2.5 0 0 0 7.5 19H9v-7H7.2A2.2 2.2 0 0 0 5 14.2V12z"/><path d="M19 12v2.2a2.2 2.2 0 0 1-2.2 2.2H15V12h4z"/><path d="M12 19.5h2.2"/></svg>
          客服
        </router-link>
      </nav>
      <SourceSheet />
      <div v-if="session.toast" class="toast" role="status">{{ session.toast }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SourceSheet from './components/SourceSheet.vue'
import { openSource, session } from './session'

const route = useRoute()
const router = useRouter()
const mainEl = ref<HTMLElement | null>(null)
const title = computed(() => String(route.meta.title ?? '三角洲租号'))
const tab = computed(() => route.meta.tab as string | undefined)
const showBack = computed(() => route.name === 'detail')

function back() {
  if (window.history.length > 1) router.back()
  else router.push('/lobby')
}

watch(() => route.fullPath, () => { mainEl.value?.scrollTo({ top: 0 }) })
</script>
