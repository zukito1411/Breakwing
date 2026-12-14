import type { Frame } from './flightFrames'
import { Metalwork, Tile, alloy, gap, glow, graphite, gunmetal, rim, type Point } from './flightMetal'
import type { Livery } from './flightSurfaces'

// Local reinforcements sit across the intake/wing join. Keep the wing
// spar continuous behind the intake rather than piercing its throat.
export function fairing(m: Metalwork, frame: Frame, family: string, paint: Livery) {
  const [x, y, end, w, h] = frame.shoulder
  const { body, trim, stripe, light, elite } = paint
  const outer = x + w
  if (family === 'fast') {
    // Flared rear equipment bays stop short of the wing, preserving the
    // open notch behind each short forward wing.
    m.beam(
      [
        [elite ? -27 : -41, outer - 4, 3, -2, 11],
        [-58, outer + 2, 10, -5, h - 3],
        [-84, outer + 2, 13, -6, h],
        [-95, outer + 2, 10, -5, h - 3],
        [-105, outer - 2, 6, -4, 10],
      ],
      (i, j) =>
        i === 1 ? stripe : i === 2 ? [trim, Tile.Door] : i % 2 ? alloy : [body, j === 1 ? Tile.Grille : Tile.Armor],
      gunmetal,
      graphite
    )
    return
  }
  if (family === 'xwing') {
    // Four annular lips with a deep center and individual compressor ribs.
    const count = 16
    const collar = (depth: number, r: number) =>
      Array.from({ length: count }, (_, i): Point => {
        const a = (i * Math.PI * 2) / count
        return [x + Math.sin(a) * r, y + depth, 15 + Math.cos(a) * r]
      })
    m.join(
      [collar(2.2, 2), collar(3, 4), collar(8, 8.5), collar(8.5, 10.6), collar(6, 11.8), collar(-5, 12)],
      (i, b) => {
        if (b === 0) return gap
        if (b === 1) return i % 2 ? graphite : gunmetal
        if (b === 2) return rim
        if (b === 3) return elite ? stripe : trim
        return [body, Tile.Thin]
      },
      alloy,
      graphite
    )
    return
  }
  if (family === 'dreadnought' || family === 'mesiah') {
    // Overlapping armor shoulders. Two rectangular steps, a deep cut at
    // the root, and a tip that sweeps back towards the engine mounting.
    const mass = family === 'dreadnought' ? 1.12 : 1
    const sx = outer + (elite ? 3 : 1)
    m.beam(
      [
        [y + 3, sx - 4, 2, 4, 8],
        [y - 13, sx, 7, 1, h],
        [y - 29, sx + 1, 7, 0, h + 3],
        [end + 20, sx + 8, 6, 1, h - 6],
        [end + 5, sx + 9, 2, 1, 6],
      ],
      (i, j) =>
        i === 0
          ? [body, j === 2 ? Tile.Recess : Tile.Armor]
          : i === 1
            ? stripe
            : i === 2
              ? [trim, Tile.Flap]
              : i === 7
                ? rim
                : gunmetal,
      trim,
      graphite
    )
    m.beam(
      [
        [3, sx + 2, 2, 2, 5],
        [-13, sx + 9, 6 * mass, 0, 11],
        [-32, sx + 17, 8 * mass, -1, 11],
        [-71, sx + 28, 3, 1, 5],
      ],
      (i, j) => (i === 0 ? [body, j === 1 ? Tile.Door : Tile.Spar] : i % 2 ? trim : gunmetal),
      alloy,
      graphite
    )
    m.beam(
      [
        [y - 13, sx - 2, 1, h - 3, h + 2],
        [y - 27, sx, 2, h - 2, h + 11],
        [-53, sx + 4, 1, h - 7, h],
      ],
      [rim, stripe, body, trim],
      rim,
      trim
    )
    return
  }
  if (family === 'gatling' || family === 'spaceEt') {
    // Outboard wing fences with inset silver hinges.
    const q = family === 'gatling' ? 73 : 62
    const fore = family === 'gatling' ? -10 : -23
    m.beam(
      [
        [fore, q - 3, 2, 1, 5],
        [fore - 13, q, 4, -1, 10],
        [-49, q + 3, 3, -1, 9],
        [-64, q + 5, 1.5, 1, 6],
      ],
      [body, trim, [gunmetal, Tile.Slats], graphite],
      alloy,
      gunmetal
    )
    m.beam(
      [
        [fore - 6, q, 1.1, 5, 9],
        [-40, q + 2, 1.6, 3, 21],
        [-49, q + 3, 1.2, 4, 21],
        [-60, q + 4, 0.9, 4, 8],
      ],
      [stripe, trim, [body, Tile.Fin], alloy],
      rim,
      graphite
    )
    return
  }

  // Darts have raised, swept rails instead of the armored shoulder.
  const lance = family === 'laser',
    long = family === 'mesiahRaptor'
  const fy = lance ? 13 : long ? 40 : 22
  const fx = outer - (lance ? 6 : 3)
  m.beam(
    [
      [fy, fx - 4, 0.95, 6.1, 9],
      [y - 7, fx, 3.7, 1, h + 2],
      [y - 25, fx + 2, 5, 0, h + 5],
      [end + 37, fx + 7, 4, 1, h - 4],
      [end + 9, fx + 9, 1.3, 1, 6],
    ],
    (i, j) =>
      i === 0
        ? [j === 1 ? stripe : body, j === 2 ? Tile.Console : Tile.Thin]
        : i === 1
          ? rim
          : i === 2
            ? [trim, Tile.Flap]
            : gunmetal,
    light + glow,
    graphite
  )
  if (long || elite) {
    m.beam(
      [
        [y - 12, fx + 2, 1.1, h - 2, h + 2],
        [y - 29, fx + 5, 1.8, h - 1, h + 14],
        [y - 40, fx + 7, 1.4, h - 2, h + 14],
        [end + 20, fx + 8, 1, 6, h - 4],
      ],
      [stripe, alloy, body, trim],
      rim,
      graphite
    )
  }
}
