import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: '/',              // 改回根路径
  server: {
    port: 5173,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    cors: true            // 添加 CORS 支持
  },
  preview: {
    port: 5173,
    host: '0.0.0.0',
    allowedHosts: true
  }
})