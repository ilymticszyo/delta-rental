import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

// 相对 base：同一份产物可放在网站根目录，或放在 /mp/ 等子路径，不必按路径重新打包。
// 开发时把同域 /api 代理到本地假后端或测试站（VITE_MP_API_PROXY）。
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // loadEnv 只读 .env 文件。命令行里的 VITE_MP_API_PROXY 在 process.env，两边都认。
  const proxyTarget = env.VITE_MP_API_PROXY || process.env.VITE_MP_API_PROXY || 'http://127.0.0.1:8080'
  const proxy = { '/api': { target: proxyTarget, changeOrigin: true } }
  return {
    base: './',
    plugins: [vue()],
    server: { port: 5174, strictPort: true, proxy },
    preview: { port: 4174, strictPort: true, proxy },
  }
})
