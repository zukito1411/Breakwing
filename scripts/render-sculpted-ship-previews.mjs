// Render the actual flight meshes. The hangar uses worker-built airframes
// and four fitted landers. External GLB viewers cannot show the live fleet.
// Run from the repository root with Playwright Chromium available.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const directory = process.argv.slice(2).find(arg=>!arg.startsWith('--')) ?? 'public/assets/ships/previews'
const keys = Object.keys(JSON.parse(await readFile('public/assets/ships/models/v1/manifest.json', 'utf8')))
const interceptorsOnly = process.argv.includes('--interceptors')
const selected = interceptorsOnly ? keys.filter(key=>!key.startsWith('coreLander')) : keys
const server = await createServer({ server: { host: '127.0.0.1', port: 5389, strictPort: true } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1920 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(server.resolvedUrls.local[0] + 'scripts/live-ships-fixture.html')
  await page.waitForFunction(() => window.shipFixture?.ready, null, { timeout: 180000 })
  const previews = new Map()
  for (const key of selected) {
    for (const landscape of [false, true]) {
      const { path, data } = await page.evaluate(async ({ key, landscape }) => {
        const { getRaidPicker3DPreviewPath } = await import('/src/components/games/raid/bankingArt.ts')
        const { scene } = window.shipFixture
        await scene.prepareHull(key)
        const size = innerWidth
        scene.render({ width: size, height: size, dpr: 1, landscape })
        const visible = scene.submitHull({
          id: 'preview', key, x: size / 2, y: size / 2, size: size * .68, bank: 0,
          angle: landscape ? -Math.PI / 2 : 0, alpha: 1, landscape,
        })
        if (!visible) throw Error('Missing preview mesh for ' + key)
        scene.present()
        // Fit the longest axis into a common square, retaining the alpha edge.
        const raw = document.createElement('canvas')
        raw.width = raw.height = size
        const ctx = raw.getContext('2d')
        ctx.drawImage(scene.renderer.domElement, 0, 0)
        const pixels = ctx.getImageData(0, 0, size, size).data
        let x0 = size, y0 = size, x1 = 0, y1 = 0
        for (let i = 3; i < pixels.length; i += 4) {
          if (!pixels[i]) continue
          const x = (i >> 2) % size, y = Math.floor((i >> 2) / size)
          x0 = Math.min(x0, x)
          y0 = Math.min(y0, y)
          x1 = Math.max(x1, x)
          y1 = Math.max(y1, y)
        }
        const span = Math.max(x1 - x0, y1 - y0) + 1
        if (span < 640 || Math.min(x0, y0, size - 1 - x1, size - 1 - y1) < 2)
          throw Error('Empty or clipped preview of ' + key)
        const output = document.createElement('canvas')
        output.width = output.height = 640
        const view = output.getContext('2d')
        view.imageSmoothingQuality = 'high'
        const scale = 600 / span
        view.drawImage(raw, 320 - (x0 + x1 + 1) * scale / 2, 320 - (y0 + y1 + 1) * scale / 2,
          size * scale, size * scale)
        return { path: getRaidPicker3DPreviewPath(key, landscape), data: output.toDataURL('image/webp', .98) }
      }, { key, landscape })
      assert.ok(path && data.startsWith('data:image/webp;base64,'), key)
      previews.set(basename(path), Buffer.from(data.split(',')[1], 'base64'))
    }
    console.log('Rendered', key)
  }
  assert.deepEqual(errors, [])
  assert.equal(previews.size, selected.length * 2)
  await mkdir(directory, { recursive: true })
  for (const [name, bytes] of previews) await writeFile(join(directory, name), bytes)
} finally {
  await browser?.close()
  await server.close()
}
