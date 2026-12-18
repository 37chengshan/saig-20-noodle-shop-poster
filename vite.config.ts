import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 3050,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3052',
        changeOrigin: true,
      },
      '/generated': {
        target: 'http://127.0.0.1:3052',
        changeOrigin: true,
      },
    },
  },
  build: { outDir: 'dist' },
})
