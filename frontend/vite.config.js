import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function resolveBackendPort() {
  try {
    const envPath = path.resolve(process.cwd(), '../backend/.env')
    const content = fs.readFileSync(envPath, 'utf8')
    const match = content.match(/^PORT\s*=\s*(\d+)/m)
    if (match) return match[1]
  } catch {
    // Fallback to default port if backend/.env is absent
  }
  return '5001'
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: `http://localhost:${resolveBackendPort()}`,
        changeOrigin: true,
      },
    },
  },
})
