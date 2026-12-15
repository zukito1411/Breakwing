import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { Tile } from './flightMetal'

/** Batch hard-edged, bevelled hull panels into a single vertex-coloured mesh. */
export class Plating {
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private paint = new Color()
  private uv?: number[]
  constructor(textured=false) {
    if (textured) this.uv=[]
  }
  plate(x: number, y: number, z: number, w: number, h: number, d: number, paint: number,
    bevel = 0, slope = 0) {
    const start = this.positions.length / 3
    const b = Math.min(bevel, w * 0.23, h * 0.5, d * 0.23)
    this.paint.setHex(paint)
    const c = Math.cos(slope), s = Math.sin(slope)
    const ring = (top: number, inset: number) => {
      for (let i=0; i<4; i++) {
        const dx = (i === 0 || i === 3 ? -1 : 1) * (w * 0.5 - inset)
        const dz = (i < 2 ? 1 : -1) * (d * 0.5 - inset)
        this.positions.push(x + dx*c - top*s, y + dx*s + top*c, z + dz)
        this.colors.push(this.paint.r, this.paint.g, this.paint.b)
      }
    }
    const face = (a: number, p: number, q: number, r: number) => {
      this.indices.push(start+a,start+p,start+q,start+a,start+q,start+r)
      if (!this.uv) return
      // Each flat face owns its UVs after expansion. Keep fasteners off
      // thin chamfers and select panel aspect before rotating the plate.
      const end=a<4 && r<4 || a>=top
      const width=end?w:a%2?d:w, height=end?d:a>=4?b:h
      const small=Math.min(width,height), large=Math.max(width,height)
      const tile=small<.75 || large>small*12 ? Tile.Bare : large>small*3 ? Tile.Spar :
        end ? (w>10 ? Tile.Walkway : Tile.Armor) : a%2 ? Tile.Shield : Tile.Door
      const u=((tile%4)+.024)*.25, v=((tile>>2)+.024)*.25
      const U=u+.238,V=v+.238
      this.uv.push(u,v,U,v,U,V,u,v,U,V,u,V)
    }
    ring(-h * 0.5, 0)
    if (b) ring(h * 0.5 - b, 0)
    ring(h * 0.5, b)
    const top = b ? 8 : 4
    face(3,2,1,0)
    face(top,top+1,top+2,top+3)
    for (let i = 0; i < top; i++) {
      const next = i % 4 === 3 ? i-3 : i+1
      face(i,next,next+4,i+4)
    }
  }
  geometry() {
    const buffer = new BufferGeometry()
    buffer.setAttribute('position', new Float32BufferAttribute(this.positions,3))
    buffer.setAttribute('color', new Float32BufferAttribute(this.colors,3))
    buffer.setIndex(this.indices)
    // Hard normals preserve the break between a plate and its chamfer.
    const flat = buffer.toNonIndexed()
    if (this.uv) flat.setAttribute('uv',new Float32BufferAttribute(this.uv,2))
    flat.computeVertexNormals()
    buffer.dispose()
    return flat
  }
}
