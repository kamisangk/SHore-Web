import path from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://127.0.0.1:8080',
        ws: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return
          }

          if (id.includes('naive-ui')) {
            return 'naive'
          }

          if (id.includes('echarts')) {
            return 'charts'
          }

          if (id.includes('xterm')) {
            return 'terminal'
          }

          if (id.includes('vue-router') || id.includes('\\vue\\') || id.includes('/vue/')) {
            return 'vue'
          }

          return 'vendor'
        },
      },
    },
  },
})
