import { gzipSync, gunzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs'
import assert from 'node:assert/strict'

// Vite runs this for Pages, desktop and Android. Hash the resulting assets with
// the bundle and let Workbox version them with the shell, outside the media packs.
const bundle = await build({
  stdin: { resolveDir: process.cwd() + '/src/components/games/raid',
    contents: "export * from './interceptorBake'; export { bakeProtection } from './liveProtectionGeometry'; export { isInterceptor } from './flightKeys'" },
  platform: 'node', bundle: true, write: false, format: 'esm',
})
const { bakeInterceptor, encodeInterceptor, decodeInterceptor, isInterceptor, bakeProtection } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const manifest = JSON.parse(readFileSync('public/assets/ships/models/v1/manifest.json', 'utf8'))
mkdirSync('.flight-frames', { recursive: true })
for (const file of readdirSync('.flight-frames')) {
  if (file.endsWith('.bin') && !(file.slice(0, -4) in manifest)) unlinkSync('.flight-frames/' + file)
}
for (const [key, { nozzles, registration }] of Object.entries(manifest)) {
  if (!isInterceptor(key)) continue
  const original = bakeInterceptor(key, nozzles)
  const data = encodeInterceptor(original)
  const decoded = decodeInterceptor(data.buffer)
  assert.deepEqual(decoded.values, original.values)
  assert.deepEqual({ ...decoded.panels, index: new Uint32Array(decoded.panels.index) }, original.panels)
  const contours = bakeProtection([original.panels.position], original.panels.index, registration)
  const payload = Buffer.concat([data, new Uint8Array(contours.buffer)])
  const compressed = gzipSync(payload, { level: 6 })
  assert.deepEqual(gunzipSync(compressed), payload)
  writeFileSync('.flight-frames/' + key + '.bin', compressed)
}
