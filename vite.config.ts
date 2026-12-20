import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Build a versioned media index for the optional full offline install. Workbox
// precaches the shell and also serves individual media requests on demand.
const media = readdirSync('public', { recursive: true, encoding: 'utf8' })
  .map(entry => entry.replace(/\\/g, '/'))
  .filter(path => !/^assets\/(ui|brand)\/[^/]+\.(png|webp)$/i.test(path))
  .filter(path => /^(assets|audio)\/.+\.(png|webp|jpe?g|wav|ogg|mp3|glb)$/i.test(path)).sort()
const revision = createHash('sha256')
let bytes = 0
for (const path of media) {
  const data = readFileSync('public/' + path)
  bytes += data.length
  revision.update(path).update(data)
}
const cacheName = 'breakwing-media-' + revision.digest('hex').slice(0, 16)

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'breakwing-offline-catalog',
      apply: 'build',
      buildStart() {
        execFileSync(process.execPath, ['scripts/bake-interceptors.mjs'], { stdio: 'inherit' })
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'offline-files.json', source: JSON.stringify({ cacheName, media, bytes }) })
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pwa-192x192.png', 'pwa-512x512.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Breakwing',
        short_name: 'Breakwing',
        description: 'Launch from a carrier, fly a fighter or a mech, and defend Pelagic solo or with a wingman.',
        theme_color: '#050816',
        background_color: '#050816',
        display: 'standalone',
        orientation: 'any',
        scope: '.',
        start_url: '.',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['assets/*.bin', '**/*.{js,css,html,ico,svg,json,webmanifest}', '*.png', 'assets/brand/*.png', 'assets/ui/*.{png,webp}'],
        // Keep the old sheets in source history/comparisons without fetching
        // both artwork generations during offline installation.
        globIgnores: ['assets/raid-fx/combat-atlas-v1.png', 'assets/raid-fx/explosion-atlas-v1.png'],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: ({url, sameOrigin}) => sameOrigin && /\.(png|webp|jpe?g|wav|ogg|mp3|glb)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName, rangeRequests: true, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
      devOptions: {
        enabled: true,
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
})
