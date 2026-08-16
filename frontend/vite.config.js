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
    build: {
      // Vite 6's default target (~Chrome 107+) is too new for the aging
      // webviews this app needs to run on; ES2020 keeps coverage wide
      // without bloating the output with downlevel helpers.
      target: 'es2020',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (
                id.includes('react-dom') ||
                id.includes('react/') ||
                id.includes('react-router') ||
                id.includes('scheduler')
              ) {
                return 'react-vendor'
              }
            }
          },
        },
      },
    },
    server: {
      proxy: { '/api': apiProxy },
      allowedHosts: ['.monkeycode-ai.live'],
    },
    preview: { proxy: { '/api': apiProxy } },
  }
})
