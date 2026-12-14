// +Y forward, +Z dorsal. Each face owns its corners. This lets adjacent
// panels share an edge without blending either their normals or their paint.
export type Point = [number, number, number]
export type Section = [y: number, x: number, halfWidth: number, floor: number, roof: number, bevel?: number]
export const enum Tile {
  Bare,
  Armor,
  Door,
  Grille,
  Spar,
  Flap,
  Fin,
  Slats,
  Console,
  Engine,
  Walkway,
  Avionics,
  Recess,
  Chevron,
  Thin,
  Shield,
}
export type Paint = number | [color: number, tile: Tile]
type Strip = Paint[] | ((edge: number, bay: number) => Paint)
export const glass = 0x1000000,
  glow = 0x2000000
export const gap = 0x111925,
  graphite = 0x293748,
  gunmetal = 0x48586b,
  alloy = 0x8799ac,
  rim = 0xd1dce6

type FoilHinges = Map<number, number>
export class Metalwork {
  private positions: number[] = []
  private indices: number[] = []
  private finish: number[] = []
  // Per-corner joint and lever arm in the original flight plane. Fixed
  // plating, moving hardware and their paint stay in the same indexed draw.
  private joints: number[] = []
  hinges?: FoilHinges
  joint = 0
  pivot = 0
  private uv: number[] = []
  side = 1
  level = 1

  // The UV gutter keeps filtered lettering and seams inside their panel.
  face(points: Point[], paint: Paint) {
    const [rgb, tile] = typeof paint === 'number' ? [paint, Tile.Bare] : paint
    const type = rgb >= glow ? 255 : rgb >= glass ? 170 : 0
    const base = this.positions.length / 3
    for (let i = 0; i < points.length; i++) {
      const [x, y, z] = points[i]
      this.positions.push(x * this.side, y, z * this.level)
      const lever = this.joint === 1 ? Math.max(0, this.pivot + 12 - y)
        : this.joint === 2 ? ((this.hinges?.get(x) ?? this.pivot) - y) * this.level : this.pivot
      this.joints.push(this.joint, Math.round(lever))
      this.finish.push((rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, type)
      // End caps are convex fans. Spread their UVs around the entire
      // perimeter instead of collapsing the last triangles onto one texel.
      const angle = (i * Math.PI * 2) / points.length
      const u = points.length > 4 ? 0.5 + 0.471 * Math.sin(angle) : i === 1 || i === 2 ? 0.971 : 0.029
      const v = points.length > 4 ? 0.5 - 0.471 * Math.cos(angle) : i > 1 ? 0.971 : 0.029
      this.uv.push(((tile % 4) + u) * 0.25, ((tile >> 2) + v) * 0.25)
      if (i >= 2) {
        if (this.side * this.level > 0) this.indices.push(base, base + i - 1, base + i)
        else this.indices.push(base, base + i, base + i - 1)
      }
    }
  }

  // Each strip runs from the first station to the last. Outer shells use
  // capped ends. Open strips form the rolled lips and inner walls of ducts.
  join(rings: Point[][], paint: Strip, front?: number, back?: number) {
    const n = rings[0].length
    if (front !== undefined) this.face(rings[0], front)
    for (let b = 0; b < rings.length - 1; b++) {
      const a = rings[b],
        c = rings[b + 1]
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        this.face([a[i], c[i], c[j], a[j]], typeof paint === 'function' ? paint(i, b) : paint[i % paint.length])
      }
    }
    if (back !== undefined) this.face(rings[rings.length - 1].slice().reverse(), back)
  }

  // Chamfered sections have vertical webs between the two shoulders. No
  // equatorial surface spans the section or projects a top view on its wall.
  beam(sections: Section[], paint: Strip, front = alloy, back = graphite) {
    this.join(
      sections.map(([y, x, w, z, h, b = 0.24]) => section(x, y, w, z, h, b)),
      paint,
      front,
      back
    )
  }

  build() {
    return {
      position: new Float32Array(this.positions),
      joints: new Int8Array(this.joints),
      index: new Uint32Array(this.indices),
      finish: new Uint8Array(this.finish),
      uv: new Float32Array(this.uv),
    }
  }
}

export function section(x: number, y: number, w: number, z: number, h: number, b: number): Point[] {
  const d = (h - z) * b,
    a = w * (1 - b)
  return [
    [x - a, y, h],
    [x + a, y, h],
    [x + w, y, h - d],
    [x + w, y, z + d],
    [x + a, y, z],
    [x - a, y, z],
    [x - w, y, z + d],
    [x - w, y, h - d],
  ]
}
