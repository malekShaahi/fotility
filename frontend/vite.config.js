import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiProxy = {
    target: env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:3000',
    changeOrigin: true,
    secure: false,
    // A backend cookie scoped explicitly to 127.0.0.1 would otherwise be
    // rejected when the frontend is opened on localhost or a LAN hostname.
    cookieDomainRewrite: '',
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      proxy: { '/api': apiProxy },
      allowedHosts: ['.monkeycode-ai.live'],
    },
    preview: { proxy: { '/api': apiProxy } },
  }
})
