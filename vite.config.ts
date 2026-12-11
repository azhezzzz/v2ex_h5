import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import Vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import VueRouter from 'vue-router/vite'

const { version: appVersion } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string }

const appConfig = JSON.stringify({
  version: appVersion,
  defaultApiBase: '/api/v2ex',
  defaultCdnBase: 'https://cdn.v2ex.com',
})

const appConfigPlugin: Plugin = {
  name: 'app-config',
  transformIndexHtml() {
    return [{ tag: 'meta', attrs: { name: 'app-version', content: appVersion }, injectTo: 'head' }]
  },
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      if (request.url?.split('?')[0] !== '/app-config.json') return next()
      response.setHeader('Cache-Control', 'no-cache')
      response.setHeader('Content-Type', 'application/json; charset=utf-8')
      response.end(appConfig)
    })
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'app-config.json', source: appConfig })
  },
}

const health: Plugin = {
  name: 'dev-health',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      if (request.url?.split('?')[0] !== '/api/health') return next()

      response.setHeader('Cache-Control', 'no-store')
      response.setHeader('Content-Type', 'application/json')
      if (request.method !== 'GET') {
        response.statusCode = 405
        response.setHeader('Allow', 'GET')
        response.end(JSON.stringify({ error: 'Method not allowed' }))
        return
      }
      response.end(JSON.stringify({ ok: true, service: 'vite-dev' }))
    })
  },
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  plugins: [
    VueRouter({ dts: 'typed-router.d.ts', caseSensitive: false }),
    Vue(),
    tailwindcss(),
    health,
    appConfigPlugin,
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'V2EX H5',
        short_name: 'V2EX',
        lang: 'zh-CN',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        background_color: '#F2F2F7',
        theme_color: '#F2F2F7',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,png,svg}'],
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [{
          urlPattern: ({ request, url }) => request.destination === 'image' &&
            !url.pathname.startsWith('/api/') &&
            /(^|\.)v2ex\.(com|co)$/.test(url.hostname),
          handler: 'CacheFirst',
          options: {
            cacheName: 'v2ex-images',
            expiration: { maxEntries: 150, maxAgeSeconds: 604800 },
            cacheableResponse: { statuses: [0, 200] },
          },
        }],
      },
    }),
  ],
  server: {
    proxy: {
      '^/api/v2ex/': {
        target: 'https://www.v2ex.com',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api\/v2ex/, '/api'),
      },
    },
  },
})
