/** Project the same cloud banks and vents that Pixi displays into logical
 * flight coordinates. Rebuild the bounded list once, query without readback. */
export class SurfaceLighting {
  private readonly spots = new Float32Array(64 * 5)
  private count = 0

  reset() { this.count = 0 }

  // Positive energy means heat. Negative energy blocks direct sunlight.
  add(x: number, y: number, rx: number, ry: number, energy: number) {
    if (this.count >= this.spots.length || !(rx > 0 && ry > 0) || !energy) return
    const a = this.spots, i = this.count
    a[i] = x; a[i+1] = y
    a[i+2] = 1/(rx*rx); a[i+3] = 1/(ry*ry); a[i+4] = energy
    this.count += 5
  }

  sample(x: number, y: number, heat = false) {
    let amount = 0
    const a = this.spots
    for (let i = 0; i < this.count; i += 5) {
      if ((a[i+4] > 0) !== heat) continue
      const dx = x-a[i], dy = y-a[i+1]
      const q = 1 - dx*dx*a[i+2] - dy*dy*a[i+3]
      if (q > 0) amount += Math.abs(a[i+4])*q*q
    }
    return Math.min(heat ? 1 : .69, amount)
  }
}
