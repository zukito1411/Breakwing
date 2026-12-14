import type { Frame } from './flightFrames'
import type { Livery } from './flightSurfaces'
import { Metalwork, Tile, alloy, gap, glow, graphite, gunmetal, rim, section, type Point } from './flightMetal'

// Stations start at the back wall of the intake, turn out over its rim
// and then run aft along the outside. The opening is real negative space.
export function pod(m: Metalwork, frame: Frame, paint: Livery, family: string) {
  const [x, y, aft, w, h] = frame.shoulder
  const { body, trim, light, stripe, elite } = paint
  const split = family === 'xwing',
    wide = family === 'fast' || family === 'gatling'
  const floor = split ? 3 : wide ? -11 : -9
  const z = (floor + h) / 2,
    d = (h - floor) / 2
  function duct(station: number, width: number, height: number, bevel: number, offset = 0) {
    return section(x + offset, station, w * width, z - d * height, z + d * height, bevel)
  }
  const heavy = family === 'dreadnought' || family === 'mesiah'
  const dart = family === 'laser' || family === 'mesiahRaptor'
  const out = family === 'mesiah' ? -6 : 0
  const cut = y - (y - aft) * 0.55
  const aftWidth = family === 'laser' ? 1.34 : wide || family === 'rocket' ? 1.17 : split ? 0.83 : 0.99
  m.join(
    [
      duct(y - 10, 0.57, 0.55, 0.28),
      duct(y + 1, 0.74, heavy ? 0.8 : 0.71, heavy ? 0.13 : 0.26),
      duct(y + 2, 0.9, heavy ? 0.95 : 0.87, heavy ? 0.15 : 0.25),
      duct(y - 1, 1, 1, heavy ? 0.17 : 0.22),
      duct(cut, 1, 1, 0.22),
      duct(aft + 8, aftWidth, dart ? 0.72 : 0.88, 0.3, out),
      duct(aft, aftWidth * 0.94, 0.8, 0.32, out),
    ],
    (i, j) => {
      if (j === 0) return i % 2 ? graphite : 0x202c3a
      if (j === 1) return i === 1 || i === 7 ? light + glow : rim
      if (j === 2) return elite ? stripe : trim
      if (j === 5) return gunmetal
      if (i === 0 || i === 4) return [body, j === 3 ? Tile.Shield : Tile.Armor]
      if (i === 2 || i === 6) return [j === 3 ? trim : gunmetal, j === 3 ? Tile.Door : Tile.Engine]
      if (i === 1 || i === 7) return j === 3 ? body : stripe
      return trim
    },
    0x070e19,
    graphite
  )
  // The splitter and guide vanes are behind the lip.
  if (!split)
    for (const k of heavy ? [-0.42, 0, 0.42] : [-0.34, 0, 0.34]) {
      const p = x + w * k,
        half = k === 0 ? 0.86 : 0.42
      m.beam(
        [
          [y - 2, p, half, z - d * 0.6, z + d * 0.59],
          [y - 10.2, p, half, z - d * 0.55, z + d * 0.55],
        ],
        [graphite],
        k === 0 ? alloy : gunmetal,
        graphite
      )
    }
  // Leave the aft end of the heat exchanger free for its recessed lamp.
  const grateEnd = cut + (split ? 9 : 14)
  const vent = y - (y - grateEnd) * (wide ? 0.5 : 0.31)
  m.beam(
    [
      [y - 2, x, w * 0.36, h - 2, h + 0.65],
      [vent, x, w * (dart ? 0.41 : 0.64), h - 3, h + 3.2],
      [grateEnd, x, w * (dart ? 0.41 : 0.64), h - 3, h + 3.2],
      [cut + 1, x, w * 0.56, h - 3, h + 3.2],
      [cut - 4, x, w * 0.51, h - 3, h + 0.5],
    ],
    (i, j) =>
      i === 0
        ? [j === 1 ? gunmetal : body, j === 1 ? (heavy ? Tile.Door : Tile.Grille) : Tile.Thin]
        : i % 2
          ? trim
          : graphite,
    rim,
    graphite
  )
  // Telescoping shutters ride above the exchanger. Keep the ribbed
  // floor and service lights in place when the two leaves slide apart.
  const blades = heavy ? 4 : wide ? 3 : dart ? 6 : 5
  for (let j = 0; j < blades; j++) {
    const y0 = vent - ((vent - grateEnd) * (j + 0.6)) / blades
    m.beam(
      [
        [y0, x, w * (dart ? 0.31 : 0.52), h + 2.9, h + 4.65],
        [y0 - 1.5, x, w * (dart ? 0.31 : 0.52), h + 2.8, h + 4],
      ],
      [alloy, gunmetal, graphite, gunmetal],
      graphite,
      rim
    )
  }
  const lamp =
    family === 'fast' || family === 'dreadnought' ? 0xffa129 : split || family === 'gatling' ? 0xff3832 : light
  const ring = (r: number, lift: number) =>
    Array.from({ length: 12 }, (_, i): Point => {
      const theta = (i * Math.PI) / 6
      return [x + Math.sin(theta) * r, cut + (split ? 5 : 7) + Math.cos(theta) * r * (split ? 1 : 1.32), h + lift]
    })
  m.join(
    [ring(4.5, 1.7), ring(4.5, 3.7), ring(3.9, 4.5), ring(3, 4.5), ring(2.5, 4), ring(1.8, 4.7)],
    (_, j) => [graphite, alloy, elite ? 0xffbd47 : rim, gap, lamp + glow][j],
    gunmetal,
    0xffefd7 + glow
  )

  const front = vent - 1, back = grateEnd + 1
  for (const sign of [-1,1]) {
    const offset = x + sign * w * .181
    m.joint = 3 * sign
    m.pivot = w
    m.beam([
      [front, offset, w*.14, h+4.74, h+5.38],
      [front-2, offset, w*.17, h+4.74, h+6.3],
      [back+2, offset, w*.17, h+4.74, h+6.05],
      [back, offset, w*.126, h+4.74, h+5.15],
    ], (edge,bay) => edge === 0 ? bay === 1 ? [body, Tile.Thin] : stripe
      : edge === 1 || edge === 7 ? alloy : graphite, rim, gunmetal)
  }
  m.joint = m.pivot = 0

  // Double fuel-line recesses on the otherwise blind rear bulkheads.
  if (heavy || family === 'mesiahRaptor') {
    for (const dx of [-0.34, 0.34]) {
      const a = x + out + dx * w
      m.beam(
        [
          [aft + 3, a, w * 0.25, z - 5, z + 5],
          [aft - 1, a, w * 0.26, z - 6, z + 6],
          [aft - 3, a, w * 0.21, z - 5, z + 5],
        ],
        [body, alloy, gunmetal, graphite],
        graphite,
        gap
      )
      for (const dz of [-3, 0, 3])
        m.beam(
          [
            [aft - 2, a, w * 0.16, z + dz - 0.55, z + dz + 0.55],
            [aft - 3.3, a, w * 0.16, z + dz - 0.55, z + dz + 0.55],
          ],
          [trim],
          graphite,
          dz === 0 ? light + glow : alloy
        )
    }
  }
  const p = x + w * 0.83
  m.beam(
    [
      [y + 4, p, 1.25, z + 1, h - 3],
      [y - 8, p, 2.7, z - 1, h + 2],
      [cut + 3, p, 2.3, z + 1, h + 0.5],
      [cut - 8, p, 1.6, z + 1, h - 3],
    ],
    (i, j) => (i === 0 ? stripe : i === 2 ? [body, Tile.Thin] : j === 0 ? alloy : trim),
    light + glow,
    graphite
  )
  if (elite) {
    m.beam(
      [
        [y + 12, x - w * 0.7, 1.3, h - 9, h - 4],
        [y - 4, x - w * 0.7, 3.4, h - 11, h + 3],
        [cut, x - w * 0.7, 2.4, h - 6, h + 1],
      ],
      [stripe, body, gunmetal, trim],
      rim,
      graphite
    )
  }
  // Ventral service channel and rear heat shielding.
  const underside = floor - (split ? 1.8 : 3)
  m.beam(
    [
      [y - 3, x, w * 0.5, floor - 1, floor + 2],
      [y - 11, x, w * 0.75, underside, floor + 3],
      [cut, x, w * 0.72, underside, floor + 3],
      [aft + 4, x + out, w * 0.45, floor + 1, z],
    ],
    (i, j) =>
      i === 4 ? [j === 1 ? trim : gunmetal, j === 1 ? Tile.Recess : Tile.Engine] : i === 3 || i === 5 ? body : graphite,
    trim,
    graphite
  )
}

// A nozzle's last ring is inset into its own collar. Its center and the
// exhaust aperture come directly from the same data as the flight effects.
export function exhaust(m: Metalwork, nozzle: number[], paint: Livery) {
  const [x, y, z, diameter] = nozzle,
    radius = diameter * 0.5
  const sectors = 12
  m.joint = 1
  m.pivot = y
  // The broad outer collars meet the engine rails above the nozzle.
  // Keep the exit and its inner rings on the registered diameter.
  const shroud = z === 5 && Math.abs(x) > 26 ? 1.52 : 1.17
  function loop(step: number, scale: number) {
    return Array.from({ length: sectors }, (_, i): Point => {
      const a = ((i + 0.5) * Math.PI * 2) / sectors
      return [x + radius * scale * Math.sin(a), y + step, z + radius * scale * Math.cos(a)]
    })
  }
  const { stripe, light, elite } = paint
  const length = z === 15 || z === -15 ? 40 : Math.abs(x) < 2 && diameter < 16 ? 23 : 31
  m.join(
    [
      loop(length, shroud * 0.93),
      loop(17, shroud),
      loop(15, shroud + 0.12),
      loop(12, shroud + 0.12),
      loop(11, shroud),
      loop(9, shroud + 0.04),
      loop(1, 1.05),
      loop(0, 1),
      loop(0, 0.85),
      loop(7, 0.72),
      loop(8, 0.55),
      loop(10, 0.51),
    ],
    (i, j) => {
      switch (j) {
        case 0:
          return [i % 2 ? gunmetal : alloy, Tile.Walkway]
        case 1:
          return rim
        case 2:
          return i % 3 === 0 ? alloy : elite ? stripe : gunmetal
        case 3:
          return alloy
        case 4:
          return gap
        case 5:
          return [i % 2 ? alloy : gunmetal, Tile.Thin]
        case 6:
          return graphite
        case 7:
          return rim
        case 8:
          return i % 2 ? 0x172237 : gap
        case 9:
          return i % 3 === 0 ? 0xdafaff + glow : light + glow
        default:
          return gunmetal
      }
    },
    graphite,
    0x286185 + glow
  )
  m.joint = m.pivot = 0
}
