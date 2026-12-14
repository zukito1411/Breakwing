import { Metalwork, Tile, alloy, gap, graphite, gunmetal, rim, type Point } from './flightMetal'
import type { Livery } from './flightSurfaces'

// Stepped casings with a dark inset face, machined collar and a tapered
// base. The section runs around the axis so the bands survive a full roll.
function casing(
  m: Metalwork,
  x: number,
  z: number,
  front: number,
  rear: number,
  r: number,
  band: number,
  shell: number
) {
  const ring = (t: number, k: number) =>
    Array.from({ length: 12 }, (_, i): Point => {
      const theta = ((i + 0.5) * Math.PI) / 6
      return [x + r * k * Math.sin(theta), front + (rear - front) * t, z + r * k * Math.cos(theta)]
    })
  m.join(
    [
      ring(0.05, 0.41),
      ring(0, 0.57),
      ring(0.04, 0.79),
      ring(0.14, 0.82),
      ring(0.16, 0.74),
      ring(0.58, 0.86),
      ring(0.6, 1),
      ring(0.69, 1),
      ring(0.72, 0.93),
      ring(1, 1.04),
    ],
    (i, j) => {
      if (j === 0 || j === 3) return graphite
      if (j === 1 || j === 5 || j === 7) return rim
      if (j === 2 || j === 6) return band
      return [i % 3 === 0 ? gunmetal : shell, Tile.Thin]
    },
    gap,
    graphite
  )
}

// Red Wraith has a three-part prow. Crimson Saw carries a single, wider
// central casing with two shorter side guards.
export function prow(m: Metalwork, fast: boolean, { stripe, trim }: Livery) {
  casing(m, 0, 2, 134, 70, fast ? 6.2 : 8.4, fast ? stripe : alloy, gunmetal)
  for (const side of [-1, 1]) {
    m.side = side
    if (fast) casing(m, 9.8, 1, 124, 69, 3.9, alloy, graphite)
    else
      m.beam(
        [
          [115, 8.8, 1.8, -2, 5],
          [106, 10, 3, -3, 7],
          [83, 10.2, 3.8, -5, 8],
          [75, 10, 4.2, -5, 10],
        ],
        (i, j) => (j === 2 ? stripe : i % 2 ? alloy : [gunmetal, Tile.Thin]),
        trim
      )
  }
  m.side = 1
}

// Raised chines follow the leading edge of the original nose, including
// the notches between the cheek plates and the main wing.
export function cheek(m: Metalwork, family: string, paint: Livery) {
  const { body, trim, stripe, elite } = paint
  const faces = (i: number, j: number) => {
    if (i === 0) return [body, j === 1 ? Tile.Armor : Tile.Spar] as [number, Tile]
    if (i === 1) return stripe
    if (i === 2) return [trim, Tile.Thin] as [number, Tile]
    return i === 7 ? rim : gunmetal
  }
  switch (family) {
    case 'fast':
      casing(m, 35.5, 16, 68, 14, 8.5, stripe, trim)
      casing(m, 59.5, 10, 49, 4, 9.5, stripe, trim)
      m.beam(
        [
          [54, 34, 6, 8, 14],
          [32, 34, 12, 7, 17],
          [21, 42, 15, 6, 13],
          [1, 48, 11, 2, 10],
        ],
        faces
      )
      // The outer pair are mounted above the thin wing on a short saddle.
      m.beam(
        [
          [28, 59.5, 4, 2, 10],
          [16, 59.5, 8, 1, 13],
          [-7, 59.5, 6, 1, 11],
          [-18, 59.5, 2, 1, 6],
        ],
        faces
      )
      break
    case 'gatling':
      casing(m, 38, 17, elite ? 48 : 44, 10, 9, stripe, body)
      break
    case 'rocket':
      m.beam(
        [
          [74, 21, 1.8, 6, 9],
          [43, 28, elite ? 10 : 6, 6.5, 13],
          [16, 33, elite ? 15 : 9, 6, 20],
          [-5, 32, elite ? 15 : 10, 7, 18],
          [-25, 30, 7, 7, 12],
        ],
        faces
      )
      break
    case 'spaceEt':
      m.beam(
        [
          [55, 18, 2, 6, 9],
          [34, 23, elite ? 11 : 5, 6.5, 13],
          [15, 29, elite ? 15 : 10, 6, 17],
          [-10, 28, 11, 6, 13],
        ],
        faces
      )
      break
    case 'laser':
      m.beam(
        [
          [78, 29, 2, 1, 6],
          [55, 32, elite ? 14 : 12, 1, 17],
          [49, 33, 12, 1, 18],
          [31, 29, 9, 1, 16],
          [-15, 24, 7, 1, 10],
        ],
        faces
      )
      m.beam(
        [
          [94, 16, 1, 3, 7],
          [54, 26, 4, 6, 21],
          [36, 25, 3, 6, 20],
          [-25, 24, 1, 2, 12],
        ],
        [stripe, rim, trim, graphite],
        rim
      )
      break
    case 'dreadnought':
      m.beam(
        [
          [97, 20, 2, 1, 6],
          [69, 31, 12, 6.5, 15],
          [51, 39, 15, 6, 21],
          [43, 36, 9, 7, 18],
          [15, 34, 12, 7, 15],
        ],
        faces
      )
      break
    case 'mesiah':
      m.beam(
        [
          [86, elite ? 32 : 28, 2, 3, 7],
          [69, 25, elite ? 15 : 10, 6, 17],
          [43, 26, elite ? 17 : 12, 6, 22],
          [12, 25, 9, 3, 16],
        ],
        faces
      )
      for (const x of [46, 55]) casing(m, elite ? x + 2 : x, 15, x === 46 ? 46 : 42, 0, 5.6, 0xd52931, trim)
      break
    case 'mesiahRaptor':
      m.beam(
        [
          [96, 28, 2, 5.5, 8],
          [72, 32, 5, 6, 11],
          [44, 35, 13, 6, 17],
          [26, 36, 13, 7, 20],
          [-5, 37, 15, 7, 14],
        ],
        faces
      )
      m.beam(
        [
          [66, 24, 2, 1, 7],
          [36, 28, 6, 1, 14],
          [-13, 23, 7, 1, 16],
        ],
        faces
      )
      m.beam(
        [
          [-68, 30, 7, -2, 13],
          [-94, 32, 11, -4, 12],
          [-112, 31, 8, -2, 9],
          [-128, 26, 1, 1, 6],
        ],
        faces
      )
  }
}
