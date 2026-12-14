// Measure the actual planform in rig coordinates. A per-model crop or a
// bounding box cannot detect a forward wing, a missing notch or a swept tail.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHull } from './flight-geometry.mjs'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/components/games/raid/interceptor.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
})
const { buildInterceptor } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64')
)
const fleet = JSON.parse(readFileSync('public/assets/ships/models/v1/manifest.json', 'utf8'))

function footprint({ position: p, index }) {
  const mask = new Uint8Array(288 * 288)
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3
    const ax = p[a] + 143.5,
      ay = 143.5 - p[a + 1],
      bx = p[b] + 143.5,
      by = 143.5 - p[b + 1],
      cx = p[c] + 143.5,
      cy = 143.5 - p[c + 1]
    const area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if (Math.abs(area) < 1e-6) continue
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(287, Math.max(ay, by, cy)); y++) {
      for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(287, Math.max(ax, bx, cx)); x++) {
        const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / area,
          v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / area
        if (Math.min(u, v, 1 - u - v) >= -1e-6) mask[y * 288 + x] = 1
      }
    }
  }
  return mask
}

const scores = []
for (const [key, data] of Object.entries(fleet)) {
  if (key.startsWith('coreLander')) continue
  const original = footprint(readHull('public/assets/ships/models/v1/' + key + '.glb'))
  const current = footprint(buildInterceptor(key, data.nozzles))
  let overlap = 0,
    union = 0
  for (let i = 0; i < original.length; i++) {
    overlap += original[i] & current[i]
    union += original[i] | current[i]
  }
  const score = overlap / union
  // Allow bevels, fins and the registered nozzle collars to differ. Check
  // each variant independently so a lost wing cannot hide in the average.
  assert.ok(score >= 0.92, key + ' silhouette overlap fell to ' + (score * 100).toFixed(1) + '%')
  scores.push(score)
}
assert.equal(scores.length, 20)
const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length
console.log('Verified ' + scores.length + ' registered silhouettes, mean overlap ' + (mean * 100).toFixed(1) + '%')
