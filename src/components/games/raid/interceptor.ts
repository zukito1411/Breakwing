import { fairing } from './flightFairings'
import { frames, type Frame } from './flightFrames'
import { Metalwork, Tile, alloy, gap, glass, graphite, gunmetal, rim, type Point, type Section } from './flightMetal'
import { fin, wing, type Livery } from './flightSurfaces'
import { exhaust, pod } from './flightPropulsion'

// Interpolate only within the current planar bay. No spline or smoothed
// dorsal normal is shared across a structural break.
function hullAt(frame: Frame, y: number) {
  const ribs = frame.ribs
  let i = 1
  while (i < ribs.length - 1 && ribs[i][0] > y) i++
  const a = ribs[i - 1],
    b = ribs[i],
    t = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0])))
  return { w: a[1] + t * (b[1] - a[1]), floor: a[2] + t * (b[2] - a[2]), roof: a[3] + t * (b[3] - a[3]) }
}

function fuselage(m: Metalwork, frame: Frame, paint: Livery, family: string) {
  const { body, trim, stripe, elite } = paint,
    { ribs, cab } = frame
  const narrow = family === 'fast' || family === 'gatling'
  const heavy = family === 'dreadnought' || family === 'mesiah'
  m.beam(
    ribs.map(([y, w, z, h]) => [y, 0, w, z, h, 0.29]),
    (i, j) => {
      if (i === 0) return [body, j === 0 ? Tile.Shield : Tile.Armor]
      if (i === 4) return [trim, Tile.Door]
      if (i === 1 || i === 7) return [j === 0 && narrow ? gunmetal : body, Tile.Thin]
      if (i === 2 || i === 6) return [j === 0 ? trim : body, j === 0 ? Tile.Thin : Tile.Recess]
      return [j % 2 ? trim : gunmetal, Tile.Spar]
    },
    family === 'fast' ? stripe : trim,
    gunmetal
  )

  // Separate dorsal and ventral maintenance bays terminate within each rib.
  const [center, len] = cab
  const front = ribs[0][0],
    end = center + len
  const fore = [front - 5, front - (front - end) * 0.42, end + 1]
  m.beam(
    fore.map((y, i) => {
      const { w, roof } = hullAt(frame, y)
      return [y, 0, w * (i === 0 ? 0.28 : 0.48), roof - 3, roof + (i === 0 ? 0.5 : 2)]
    }),
    (i, j) => (i === 0 ? [narrow ? gunmetal : trim, j === 0 ? Tile.Thin : Tile.Recess] : i % 2 ? rim : graphite),
    alloy,
    graphite
  )
  const aft = center - len
  for (const [p, q, tile] of [
    [aft + 1, aft * 0.5 - 39, Tile.Armor],
    [aft * 0.5 - 41, -82, Tile.Slats],
    [-84, ribs[ribs.length - 1][0] + 2, Tile.Console],
  ]) {
    const deck = (y: number, k: number, d: number): Section => {
      const { w, roof } = hullAt(frame, y)
      return [y, 0, Math.min(heavy ? 15 : 10, w * 0.6) * k, roof - 5, roof + d]
    }
    m.beam(
      [deck(p, 0.74, 1), deck(p - 4, 1, 4), deck(q + 3, 1, 4), deck(q, 0.81, 2)],
      (i, j) =>
        i === 0 && j === 1 ? [tile === Tile.Slats ? alloy : body, tile] : i === 0 ? trim : i % 2 ? body : graphite,
      gunmetal,
      graphite
    )
  }
  if (heavy) {
    // Long recessed stripe bisects the prow, bounded by two chamfered rails.
    for (const side of [-1, 1]) {
      m.side = side
      m.beam(
        fore.map((y, i) => {
          const { w, roof } = hullAt(frame, y)
          return [y, w * 0.45, w * 0.13, roof - 3, roof + (i === 0 ? 1 : 4)]
        }),
        [body, rim, trim, gunmetal],
        stripe,
        trim
      )
    }
    m.side = 1
  }
  const keel: Section[] = ribs.slice(1).map(([y, w, z]) => [y, 0, w * 0.56, z - 2.8, z + 4])
  m.beam(
    keel,
    (i, j) => (i === 4 ? [j % 2 ? trim : body, j % 2 ? Tile.Slats : Tile.Door] : i === 3 || i === 5 ? rim : gunmetal),
    gunmetal,
    graphite
  )

  for (const side of [-1, 1]) {
    m.side = side
    // The chine grows out of the side wall, with a stepped shoulder and
    // an uninterrupted center web from cockpit sill to belly.
    const start = narrow ? 67 : heavy ? 101 : front - 24
    const rail = (y: number, k: number, t: number, lift: number): Section => {
      const { w, roof, floor } = hullAt(frame, y)
      return [y, w * k, w * t, floor * 0.68, roof + lift, 0.21]
    }
    const mid = heavy ? 42 : narrow ? 36 : 58
    m.beam(
      [
        rail(start, 0.84, 0.13, -3),
        rail(mid, 0.87, 0.27, 1),
        rail(10, 0.87, 0.19, 3),
        rail(-42, 0.89, 0.19, 1),
        rail(-78, 1, 0.19, -3),
      ],
      (i, j) => {
        if (i === 0) return [j === 2 ? trim : body, j === 2 ? Tile.Grille : Tile.Spar]
        if (i === 1) return j === 0 ? stripe : rim
        if (i === 2) return [j === 0 ? body : trim, j === 1 ? Tile.Console : Tile.Thin]
        if (i === 7) return gunmetal
        return i === 4 ? gunmetal : trim
      },
      alloy,
      graphite
    )
    // The heavy frames carry long squared-off fairings. The interceptors
    // carry short swept strakes in the same position.
    if (heavy || family === 'gatling' || family === 'mesiahRaptor') {
      const [x, y, , w, h] = frame.shoulder
      const reach = heavy ? 32 : narrow ? 15 : 23
      m.beam(
        [
          [y + reach, x - w * 0.92, 1.4, 3, 7],
          [y + 8, x - w * 0.97, w * 0.22, 0, h - 3],
          [y - 21, x - w * 0.86, w * 0.32, 2, h + 5],
          [y - 49, x - w * 0.72, w * 0.23, 2, h + 1],
        ],
        (i, j) => (i === 0 ? [j === 0 ? stripe : body, Tile.Flap] : i % 2 ? trim : gunmetal),
        rim,
        graphite
      )
    }
    if (narrow) {
      // Paired forward rails on the two blunt-nosed hulls.
      const w = family === 'fast' ? 7 : 5
      m.beam(
        [
          [front - 1, w, 1.7, -1.9, 4],
          [front - 10, w + 1, 2.3, -3, 5],
          [84, w + 2, 2.4, -4, 6],
          [65, w + 5, 3.8, -5, 9],
        ],
        (i, j) => (j === 0 ? stripe : i === 0 ? [body, Tile.Thin] : i % 2 ? alloy : gunmetal),
        graphite,
        graphite
      )
    }
    if (elite) {
      m.beam(
        [rail(mid - 6, 0.81, 0.07, 2), rail(0, 0.91, 0.12, 6), rail(-33, 0.9, 0.075, 3)],
        [stripe, body, trim, gunmetal],
        alloy,
        graphite
      )
    }
  }
  m.side = 1
}

// Each glass pane ends at a metal arch. The glass is angled on both
// axes, with a flatter windscreen than the crown over the pilot.
function cockpit(m: Metalwork, frame: Frame, paint: Livery) {
  const [center, len, w, h] = frame.cab,
    lens = frame.glass
  const { body, trim, stripe } = paint
  const arch = (t: number, scale: number, height: number, lip = 0): Point[] => {
    const y = center + len * t,
      z = hullAt(frame, y).roof,
      span = w * scale + lip,
      top = z + height * h + lip
    return [
      [-span * 0.51, y, top],
      [span * 0.51, y, top],
      [span * 0.87, y, z + (top - z) * 0.71],
      [span, y, z + 1.8],
      [span * 0.83, y, z - 2],
      [-span * 0.83, y, z - 2],
      [-span, y, z + 1.8],
      [-span * 0.87, y, z + (top - z) * 0.71],
    ]
  }
  m.join(
    [
      arch(1, 0.38, 0.29),
      arch(0.93, 0.55, 0.34),
      arch(0.27, 0.91, 1),
      arch(-0.53, 1, 1.06),
      arch(-0.86, 0.89, 0.79),
      arch(-1, 0.72, 0.51),
    ],
    (i, j) => {
      if (j === 0 || j === 4) return i % 2 ? trim : body
      if (i === 0) return glass + lens
      if (i === 1 || i === 7) return glass + ((lens & 0xfefefe) >> 1)
      return i === 2 || i === 6 ? glass + 0x0c243d : gap
    },
    trim,
    gunmetal
  )
  for (const [t, s, r] of [
    [0.93, 0.55, 0.34],
    [0.27, 0.91, 1],
    [-0.53, 1, 1.06],
    [-0.86, 0.89, 0.79],
  ]) {
    const a = 0.83 / len
    m.join(
      [arch(t + a, s, r, 0.26), arch(t, s, r, 1.12), arch(t - a, s, r, 0.68)],
      (_, j) => (j === 0 ? rim : gunmetal),
      graphite,
      gap
    )
  }
  for (const side of [-1, 1]) {
    m.side = side
    m.beam(
      [
        [1, 0.43],
        [0.38, 0.91],
        [-0.52, 1.03],
        [-1, 0.75],
      ].map(([t, k]): Section => {
        const y = center + len * t,
          z = hullAt(frame, y).roof
        return [y, w * k, 1.86, z - 4, z + 3.6]
      }),
      [trim, body, stripe, gunmetal],
      alloy,
      graphite
    )
  }
  m.side = 1
}

export function buildInterceptor(key: string, nozzles: number[][]) {
  const family = key.replace(/Elite$/, '').replace(/(Black|White)$/, '')
  const frame = frames[family]
  if (!frame) throw new Error('No interceptor frame for ' + key)
  const elite = key.endsWith('Elite'),
    white = key.includes('White')
  const paint: Livery = {
    body: white ? 0xe9eef5 : frame.shell,
    trim: white ? 0x94a7c3 : frame.trim,
    stripe: elite ? 0xffbf4b : frame.accent,
    light: family === 'mesiahRaptor' ? 0xff3739 : 0x4fdbff,
    elite,
  }
  const m = new Metalwork()
  fuselage(m, frame, paint, family)
  cockpit(m, frame, paint)
  const tail = frame.tail
  if (tail?.[0] === 0) fin(m, tail, paint)
  for (const side of [-1, 1]) {
    m.side = side
    if (tail && tail[0] !== 0) fin(m, tail, paint)
    for (const level of family === 'xwing' ? [1, -1] : [1]) {
      m.level = level
      wing(m, frame, paint, family)
      pod(m, frame, paint, family)
      fairing(m, frame, family, paint)
    }
    m.level = 1
  }
  m.side = 1
  for (const nozzle of nozzles) exhaust(m, nozzle, paint)
  return m.build()
}
