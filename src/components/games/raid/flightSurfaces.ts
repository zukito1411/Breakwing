import { type Foil, type Frame } from './flightFrames'
import { Metalwork, Tile, alloy, gap, glow, graphite, gunmetal, rim, type Point } from './flightMetal'

export type Livery = { body: number; trim: number; stripe: number; light: number; elite: boolean }

function taper(wing: Foil[], a: number, b: number, lift: number, depth: number) {
  return wing.map(([x, f, r, z, d]): Point[] => {
    const y = r + (f - r) * a,
      s = (f - r) * (b - a),
      h = z + d * lift,
      t = d * depth
    return [
      [x, y, h - t * 0.23],
      [x, y + s * 0.08, h],
      [x, y + s * 0.81, h],
      [x, y + s, h - t * 0.36],
      [x, y + s, h - t * 0.73],
      [x, y + s * 0.82, h - t],
      [x, y + s * 0.08, h - t],
      [x, y, h - t * 0.74],
    ]
  })
}

// Independent wing skins, movable surfaces and a reinforced root. The
// chordwise breaks are shared at every station even as the foil tapers.
export function wing(m: Metalwork, frame: Frame, colors: Livery, family: string) {
  const { body, trim, stripe, elite, light } = colors,
    wing = elite && frame.eliteWing ? frame.eliteWing : frame.wing
  const broad = family === 'fast' || family === 'gatling'
  const split = family === 'xwing'
  const dart = family === 'laser' || family === 'mesiahRaptor'
  const colorWidth = family === 'fast' ? 0.62 : broad ? 0.39 : dart ? 0.11 : split ? 0.38 : 0.17
  const leading = family === 'spaceEt' ? 0.3 : family === 'fast' ? 0.86 : 0.77
  if (frame.tailplane) {
    const tail = frame.tailplane
    m.join(
      taper(tail, 0, 1, 0.5, 1),
      [graphite, [body, Tile.Spar], trim, gunmetal, trim, [trim, Tile.Shield], gunmetal, alloy],
      gunmetal,
      graphite
    )
    m.join(taper(tail, 0.1, 0.21, 0.57, 0.26), [graphite, stripe, rim, gunmetal], graphite, stripe)
    m.join(
      taper(tail, 0.47, 0.89, 0.82, 0.56),
      [gunmetal, [elite ? trim : body, Tile.Flap], rim, graphite],
      graphite,
      trim
    )
  }
  m.join(
    taper(wing, 0, 1, 0.47, 1),
    (edge, bay) => {
      if (edge === 1) return [bay === 0 ? trim : body, Tile.Spar]
      if (edge === 5) return [bay === 0 ? gunmetal : trim, Tile.Shield]
      if (edge === 2) return rim
      if (edge === 4) return trim
      return graphite
    },
    graphite,
    gunmetal
  )
  // Painted inlay is carried around the bevel to the end of the wing.
  m.join(
    taper(wing, leading - colorWidth, leading, 0.535, 0.175),
    (edge, bay) => {
      if (edge === 1) {
        if (family === 'fast' && bay === wing.length - 3) return [0xe4202d, Tile.Chevron]
        if (split && bay !== wing.length - 2) return [body, Tile.Thin]
        return [stripe, Tile.Thin]
      }
      return edge === 2 ? stripe : edge === 0 ? gunmetal : graphite
    },
    stripe,
    stripe
  )
  const flap = wing.slice(1)
  m.joint = 2
  m.hinges = new Map(flap.map(([x,f,r]) => [x,r+(f-r)*(family==='spaceEt'?.12:.24)]))
  m.join(
    taper(flap, 0.012, family === 'spaceEt' ? 0.12 : 0.24, 0.575, 0.92),
    [
      graphite,
      [family === 'gatling' ? gunmetal : elite ? trim : body, Tile.Flap],
      rim,
      gap,
      gunmetal,
      gunmetal,
      gap,
      alloy,
    ],
    alloy,
    graphite
  )
  m.hinges = undefined
  m.joint = m.pivot = 0
  if (!split) {
    const root = wing.slice(0, broad ? 3 : 4)
    m.join(
      taper(root, 0.29, 0.69, 1.06, 0.88),
      [gunmetal, [body, Tile.Armor], trim, graphite, gunmetal, gunmetal, gap, alloy],
      graphite,
      trim
    )
    m.join(
      taper(root, 0.315, 0.395, 1.13, 0.26),
      [graphite, [elite ? stripe : trim, Tile.Thin], rim, gap, gap, gap, gap, gap],
      gunmetal,
      alloy
    )
  }
  if (elite) {
    m.join(
      taper(wing, 0.87, 0.95, 0.52, 0.42),
      [gunmetal, family === 'spaceEt' ? stripe : 0xffbf4b, rim, graphite, gunmetal, gunmetal, graphite, alloy],
      alloy,
      stripe
    )
  }
  const [x, f, r, z] = wing[wing.length - 1]
  if (split) {
    // These four booms terminate at the paired registration markers.
    m.beam(
      [
        [73, x, 1.7, z - 1.7, z + 1.7],
        [60, x, 2, z - 2, z + 2],
        [58, x, 1.45, z - 1.45, z + 1.45],
        [2, x, 1.65, z - 1.65, z + 1.65],
        [-10, x, 3, z - 3, z + 3],
        [-63, x, 3.2, z - 3.1, z + 3.1],
        [-58, x, 2, z - 2, z + 2],
      ],
      (i, j) => (j === 1 || j === 3 ? stripe : i % 2 ? alloy : [j === 4 ? body : gunmetal, Tile.Thin]),
      light + glow,
      graphite
    )
    m.beam(
      [
        [-27, x - 4, 4, z - 3, z + 2.7],
        [-54, x - 4, 4, z - 3, z + 2.7],
      ],
      [stripe, trim],
      gunmetal,
      gunmetal
    )
  } else {
    const cx = x - (broad || dart ? 3 : 6)
    const tip = r + (f - r) * 0.67
    m.beam(
      [
        [f + 3, cx, 1.6, z - 1, z + 2],
        [tip, cx, 3, z - 2, z + 4],
        [r + Math.min(5, (f - r) * 0.25), cx, 2, z - 1, z + 2],
      ],
      [elite ? stripe : trim, alloy, body, gunmetal],
      glow + light,
      graphite
    )
    if (family === 'spaceEt') fin(m, [101, elite ? -50 : -57, -101, 2, 23, 18, 6], colors)
  }
}

export function fin(m: Metalwork, tail: NonNullable<Frame['tail']>, colors: Livery) {
  const [x, y, r, z, h, sweep, cant] = tail
  const { body, trim, stripe, elite } = colors
  const root = x === 0 ? 4.5 : 3.4
  // Rings face downward at the root. Sweep and a clipped trailing edge
  // leave a flat chord at the tip, even on the outward-canted stabilizers.
  function ring(t: number): Point[] {
    const cx = x + cant * t,
      cz = z + (h - z) * t,
      w = root * (1 - 0.75 * t)
    const front = y - t * sweep,
      rear = r - t * sweep * 0.37
    return [
      [cx - w * 0.24, front, cz],
      [cx + w * 0.24, front, cz],
      [cx + w, front - 5, cz],
      [cx + w * 0.69, rear + 3, cz],
      [cx + w * 0.45, rear, cz],
      [cx - w * 0.45, rear, cz],
      [cx - w * 0.69, rear + 3, cz],
      [cx - w, front - 5, cz],
    ]
  }
  m.join(
    [ring(0), ring(0.21), ring(0.79), ring(0.85), ring(1)],
    (i, j) => {
      if (j === 0) return gunmetal
      if (j === 2) return elite ? rim : stripe
      if (j === 3) return stripe
      if (i === 2 || i === 6) return [rim, Tile.Fin]
      return i === 0 ? rim : trim
    },
    graphite,
    alloy
  )
  m.beam(
    [
      [y + 6, x, root * 0.75, z - 2, z + 3],
      [y - 10, x, root * 1.65, z - 3, z + 7],
      [r + 8, x, root * 1.32, z - 4, z + 6],
      [r - 3, x, root * 0.76, z - 4, z + 2],
    ],
    [trim, body, [gunmetal, Tile.Walkway], graphite],
    alloy,
    graphite
  )
}
