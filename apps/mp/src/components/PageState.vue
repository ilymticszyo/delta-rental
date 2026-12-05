<template>
  <div v-if="session.loading" class="state">
    <h2>正在读取</h2>
    <p>马上就好。</p>
  </div>
  <div v-else-if="session.error" class="state">
    <h2>没能连上接口</h2>
    <p>{{ session.error }}</p>
    <div class="row">
      <button class="btn primary" type="button" @click="reload">重试</button>
      <button class="btn" type="button" @click="applySource('demo', session.apiBase)">改用演示数据</button>
    </div>
  </div>
  <slot v-else />
</template>

<script setup lang="ts">
import { applySource, reload, session } from '../session'
</script>
