import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      // O front chama /api/v1/...; em dev o Vite repassa para o back e evita CORS.
      // Sem o Origin, o back não aplica CORS (a chamada passa a ser servidor a servidor) e a porta
      // do Vite não precisa estar liberada em CORS_ORIGENS.
      proxy: {
        '/api': {
          target: env.API_PROXY_TARGET || 'http://localhost:8080',
          changeOrigin: true,
          configure: (proxy) => proxy.on('proxyReq', (requisicao) => requisicao.removeHeader('origin')),
        },
      },
    },
  }
})
