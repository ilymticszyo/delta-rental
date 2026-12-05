import { createRouter, createWebHashHistory } from 'vue-router'
import Lobby from './pages/Lobby.vue'
import Detail from './pages/Detail.vue'
import Pricing from './pages/Pricing.vue'
import Contact from './pages/Contact.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/lobby' },
    { path: '/lobby', name: 'lobby', component: Lobby, meta: { title: '账号大厅', tab: 'lobby' } },
    { path: '/account/:id', name: 'detail', component: Detail, meta: { title: '账号详情' } },
    { path: '/pricing', name: 'pricing', component: Pricing, meta: { title: '出租算价', tab: 'pricing' } },
    { path: '/contact', name: 'contact', component: Contact, meta: { title: '联系客服', tab: 'contact' } },
  ],
  scrollBehavior() { return { top: 0 } },
})

export default router
