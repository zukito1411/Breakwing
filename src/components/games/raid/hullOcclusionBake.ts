/** Project the flight plane once during admission. Fittings and their shadows
 * share this depth field. Index values are local to each set of vertices. */
export function projectHull(points: Float32Array, indices: Uint32Array | null, withUnderside = false) {
  const count = points.length / 3
  const resolution = 128, edge = resolution - 1
  let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity
  for (let i = 0; i < count; i++) {
    left = Math.min(left,points[i*3]); right = Math.max(right,points[i*3])
    bottom = Math.min(bottom,points[i*3+1]); top = Math.max(top,points[i*3+1])
  }
  const span = Math.max(right - left, top - bottom, .0001), scale = edge / span
  const height = new Float32Array(resolution * resolution).fill(-Infinity)
  // The belly looks out towards -Z. Store its outward heights in the same
  // raster pass so the roof never shadows every panel on the opposite side.
  const depth = withUnderside ? new Float32Array(height.length).fill(-Infinity) : undefined
  function stamp(points: Float32Array, indices: Uint32Array | null) {
    const triangleCount = indices?.length ?? points.length / 3
    for (let i = 0; i + 2 < triangleCount; i += 3) {
      const a = (indices?.[i] ?? i) * 3, b = (indices?.[i + 1] ?? i + 1) * 3
      const c = (indices?.[i + 2] ?? i + 2) * 3
      const ax = (points[a] - left) * scale, ay = (points[a + 1] - bottom) * scale
      const bx = (points[b] - left) * scale, by = (points[b + 1] - bottom) * scale
      const cx = (points[c] - left) * scale, cy = (points[c + 1] - bottom) * scale
      const area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
      if (Math.abs(area) < .00001) continue
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(edge, Math.ceil(Math.max(ay, by, cy))); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(edge, Math.ceil(Math.max(ax, bx, cx))); x++) {
          const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / area
          const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / area, w = 1 - u - v
          if (Math.min(u, v, w) < -.001) continue
          const cell = y * resolution + x
          const z = u * points[a + 2] + v * points[b + 2] + w * points[c + 2]
          height[cell] = Math.max(height[cell], z)
          if (depth) depth[cell] = Math.max(depth[cell], -z)
        }
      }
    }
  }
  stamp(points, indices)
  function sample(field: Float32Array, x: number, y: number) {
    const i = Math.round((x - left) * scale), j = Math.round((y - bottom) * scale)
    return i < 0 || i > edge || j < 0 || j > edge ? -Infinity : field[j * resolution + i]
  }
  const deck = (x:number,y:number) => sample(height,x,y)
  const underside = depth && ((x:number,y:number) => -sample(depth,x,y))
  // Keep the angular distribution as well as the total occlusion. The first
  // moment of the open sky is the bent normal used by the moving sun.
  // One normalized RGBA8 replaces one scalar float in the live mesh.
  function sampleSky(points: Float32Array, values: Float32Array | Uint8Array) {
    const count = points.length / 3
    const radii = [2,4,8,16], directions = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4),Math.sin(i * Math.PI / 4)])
    for (let i = 0; i < count; i++) {
      const x = (points[i * 3] - left) * scale, y = (points[i * 3 + 1] - bottom) * scale, z = points[i * 3 + 2]
      const field = depth && z < 0 ? depth : height
      const level = field === height ? z : -z
      let coverage = 0, openX = 0, openY = 0
      for (let direction = 0; direction < 8; direction++) {
        const [dx,dy] = directions[direction]
        let slope = 0
        for (const radius of radii) {
          const sx = Math.round(x + dx * radius), sy = Math.round(y + dy * radius)
          if (sx < 0 || sy < 0 || sx > edge || sy > edge) continue
          const rise = field[sy * resolution + sx] - level - span * .004
          if (rise > 0) slope = Math.max(slope,rise/radius)
        }
        if (slope > 0) {
          const blocked = Math.atan(slope * scale) / (Math.PI * .5)
          coverage += blocked
          openX -= dx * blocked
          openY -= dy * blocked
        }
      }
      const visibility = Math.max(.58, 1 - coverage * .075)
      if (values instanceof Float32Array) values[i] = visibility
      else {
        const up = field === height ? 2 : -2
        const gain = 127 / Math.sqrt(openX*openX + openY*openY + 4)
        values[4*i] = Math.round(visibility*255)
        values[4*i+1] = 128+Math.round(openX*gain)
        values[4*i+2] = 128+Math.round(openY*gain)
        values[4*i+3] = 128+Math.round(up*gain)
      }
    }
  }
  function shade(points: Float32Array) {
    const values = new Float32Array(points.length / 3)
    sampleSky(points,values)
    return values
  }
  function exposure(points: Float32Array) {
    const values = new Uint8Array(points.length / 3 * 4)
    sampleSky(points,values)
    return values
  }
  return { deck, underside, stamp, shade, exposure }
}

export function bakeHullOcclusion(points: Float32Array, indices: Uint32Array | null) {
  return projectHull(points, indices).shade(points)
}
