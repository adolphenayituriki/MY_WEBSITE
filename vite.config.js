import dns from 'node:dns'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Runs the same API as Vercel inside `npm run dev` and `npm run preview`
function localApi(mode) {
  const mount = async (server) => {
    // On some computers Node only finds a local DNS address that does not answer,
    // which stops it from finding MongoDB Atlas. Public DNS is used there instead.
    if (dns.getServers().every((ip) => ip === '127.0.0.1' || ip === '::1')) dns.setServers(['1.1.1.1', '8.8.8.8'])
    const env = loadEnv(mode, process.cwd(), '')
    for (const [key, value] of Object.entries(env)) process.env[key] ??= value
    const { default: api } = await import('./server/app.js')
    server.middlewares.use((req, res, next) => (req.url.startsWith('/api/') ? api(req, res, next) : next()))
  }
  return { name: 'local-api', configureServer: mount, configurePreviewServer: mount }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localApi(mode)],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-router-dom')) return 'react-vendor'
        },
      },
    },
  },
}))
