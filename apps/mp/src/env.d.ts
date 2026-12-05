/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MP_MODE?: string
  readonly VITE_MP_API_PROXY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}
