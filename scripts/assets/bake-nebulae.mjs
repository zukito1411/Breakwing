// Deterministic, offline optical-depth bake. Requires ImageMagick with libwebp.
// No noise generation, filtering or extra texture samplers during play.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const tile = 1024,
  n = tile * 2,
  image = Buffer.alloc(n * n * 3)
const lattice = new Float32Array(65536)
let seed = 0x46107
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
for (let i = 0; i < lattice.length; i++) lattice[i] = random() * 2 - 1
function noise(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y)
  let u = x - a,
    v = y - b
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  const i = (a + 257 * b) & 65535
  return (
    (lattice[i] * (1 - u) + lattice[(i + 1) & 65535] * u) * (1 - v) +
    (lattice[(i + 257) & 65535] * (1 - u) + lattice[(i + 258) & 65535] * u) * v
  )
}
function turbulence(x, y, steps, falloff = 0.55) {
  let weight = 0.55,
    field = 0
  for (let i = 0; i < steps; i++) {
    field += noise(x, y) * weight
    const a = 1.63 * x + 1.24 * y
    y = 1.63 * y - 1.24 * x + 27.1
    x = a + 39.76
    weight *= falloff
  }
  return field
}
const colors = [
  [
    [19, 42, 104],
    [58, 168, 255],
    [222, 232, 255],
  ],
  [
    [73, 26, 18],
    [245, 115, 41],
    [255, 238, 171],
  ],
  [
    [16, 51, 63],
    [61, 163, 156],
    [211, 245, 218],
  ],
  [
    [56, 25, 101],
    [168, 66, 213],
    [255, 183, 159],
  ],
]
for (let zone = 0; zone < 4; zone++) {
  const [haze, gas, front] = colors[zone]
  for (let j = 0; j < tile; j++)
    for (let i = 0; i < tile; i++) {
      const u = i / tile - 0.5,
        v = j / tile - 0.5,
        x = u * 3.3 + zone * 32,
        y = v * 3.3 + 14.18
      const wx = turbulence(x, y, 6),
        wy = turbulence(x + 16, y - 21, 6)
      const a = x + wx * 0.56,
        b = y + wy * 0.57
      const dust = turbulence(a * 3.25, b * 3.25, 7, 0.62)
      const fine = turbulence(a * 18 - 17, b * 18 + 9, 5, 0.6)
      const f = u + wx * 0.13 + fine * 0.011,
        g = v + wy * 0.13 + dust * 0.039
      // Emission pillars, a broken shell, a pair of tidal streamers and a rift.
      const band =
        zone === 0
          ? g - f * 0.68 - 0.11 + wx * 0.21
          : zone === 1
            ? Math.hypot(f + 0.21, (g - 0.05) * 1.2) - 0.47
            : zone === 2
              ? Math.abs(g + f * 0.45 - 0.06 + wx * 0.12) - 0.158
              : g + Math.sin(4 * f - 0.2) * 0.17 + dust * 0.067
      const d = Math.abs(band)
      const arc = Math.exp(-d * 7.1)
      const mass = arc * Math.max(0, 0.65 + dust * 0.79 + wx * 0.32 + fine * 0.26)
      const bright = Math.exp(-d * 36) * Math.max(0, 0.6 + wy + fine * 0.41)
      const edge = Math.max(0, 1 - 4.2 * Math.abs(dust + 0.26 * fine - 0.12))
      const cloud = Math.max(0, 0.34 + wx * 0.52 + wy * 0.28 + fine * 0.07)
      const transmittance = Math.exp(-Math.max(0, wy * 0.83 - dust - 0.21) * 3.1)
      const p = 3 * ((j + (zone >> 1) * tile) * n + i + (zone & 1) * tile)
      const grain = (random() - 0.5) * 1.4
      for (let c = 0; c < 3; c++) {
        const flux =
          haze[c] * (cloud * 0.75 + arc * 0.2) + gas[c] * mass * 0.83 + front[c] * (bright * 0.54 + edge * 0.22 * mass)
        image[p + c] = Math.max(0, Math.min(255, 3 + grain + 247 * (1 - Math.exp((-flux * transmittance) / 231))))
      }
    }
}
const out = fileURLToPath(new URL('../../public/assets/raid-fx/cosmos-regions-remaster-v3.webp', import.meta.url))
const result = spawnSync(
  'convert',
  ['-size', n + 'x' + n, '-depth', '8', 'rgb:-', '-define', 'webp:lossless=true', '-define', 'webp:method=6', out],
  { input: image },
)
if (result.status !== 0) throw result.error ?? Error(result.stderr.toString())
console.log('Baked four 1024px regional gas plates.')
