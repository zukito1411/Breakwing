import { PLANET_FLIGHT_PERIOD, PLANET_FLIGHT_VIEW } from './planetFlightCamera'
import { atmosphereNoise, type PlanetAtmosphereKind } from './planetAtmosphereArt'

export type PlanetTerrainPeak = { x: number; distance: number; height: number; radiusX: number; radiusZ: number; seed: number }
export function createPlanetTerrainPeaks(kind: PlanetAtmosphereKind): PlanetTerrainPeak[] {
  const wet = kind === 'pelagic'
  return Array.from({ length: 24 }, (_, i) => {
    const band = Math.floor(i / 8), seed = i * 2.399 + .83
    return { x: (-3.5 + i % 8) * PLANET_FLIGHT_PERIOD / 8 + band * .7 + .14 * Math.sin(seed * 2),
      distance: [1.76, 2.32, 3.14][band] + Math.sin(seed) * .12,
      height: (wet ? [.15, .24, .31] : [.19, .29, .36])[band] * (.85 + .22 * Math.sin(seed * 3)),
      radiusX: [.38, .54, .76][band] * (1 + .18 * Math.cos(seed)),
      radiusZ: [.33, .43, .56][band] * (1 + .15 * Math.sin(seed * 3)), seed }
  })
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))

// Keep the signed field beyond the waterline for the shallow shelf, surf
// and contact shadow. Fade it before the four edges of the mesh tile.
function relief(x: number, z: number, seed: number, wet: boolean) {
  const edge = 1-Math.max(Math.abs(x),Math.abs(z))
  if (edge <= 0) return -.35
  const noise = atmosphereNoise(x*3.6+seed,z*3.6,823)-.46
  const stone = atmosphereNoise(x*10,z*10+seed,543)-.46
  let value: number
  if (wet) {
    // A crooked ridge, an offset headland and two isolated sea stacks.
    // Cut a bay into the leeward side of some islands.
    const u=x+.12*Math.sin(seed+z*4), v=z+.24*Math.cos(seed)*x+.13*Math.sin(5*x+seed)
    const flank=Math.sign(Math.cos(seed))
    const crest=.87-Math.hypot(u*1.14,v*1.92)
    const cape=.65-Math.hypot((x+.36*flank)*1.94,(z-.22)*1.41)
    const bay=Math.hypot((x-.17*flank)*1.7,(z+.38)*1.4)-.32-.28*Math.sin(seed*3)
    const stacks=Math.max(.18+.18*Math.sin(seed)-Math.hypot((x-.61*flank)*2.5,(z+.4)*3.5),
      .15+.14*Math.cos(seed*3)-Math.hypot((x+.42*flank)*3.1,(z+.61)*3.6))
    const shore=Math.max(Math.min(Math.max(crest,cape),bay),stacks)+.47*noise+.21*stone
    value=shore+.09*clamp((shore-.07)*8)+.13*Math.abs(Math.sin(u*12+v*7+seed))*clamp(shore*4)
  } else {
    const r=Math.hypot(x,z), a=Math.atan2(z,x)
    const ribs=Math.sin(a*5+seed+r*3)*.09+Math.sin(a*9-seed*2-r*5)*.055
    const flank=.9-r*1.15+(ribs+.39*noise+.19*stone)*clamp((r-.09)*3.6)
    const rim=.16+.034*Math.cos(seed)+noise*.036
    const caldera=clamp((rim-r)*10)
    value=flank+.18*clamp((flank-.24)*3)-caldera*.23
  }
  return Math.min(value,edge*3.8-.34)
}

export function samplePlanetMountain(x: number, z: number, peak: PlanetTerrainPeak, wet: boolean) {
  return Math.max(0,relief(x,z,peak.seed,wet))*peak.height
}

/** Static, sorted triangles share one GPU buffer. Translation in the flight
 * direction never changes their depth order, so no extra depth pass is needed. */
export function buildPlanetTerrain(kind: PlanetAtmosphereKind, peaks: readonly PlanetTerrainPeak[]) {
  const columns = 40, rows = 32, perPeak = (columns + 1) * (rows + 1)
  const count = peaks.length * perPeak, positions = new Float32Array(count * 3)
  const centers = new Float32Array(count * 2), normals = new Float32Array(count * 3)
  const horizons = new Uint8Array(count * 4)
  // Bounded horizon search in the existing height grid. Skip the immediate
  // neighbour because the local shading normal already covers that slope.
  function horizon(k: number, stride: number, limit: number, spacing: number) {
    let rise = 0
    for (let i=2; i<=limit; i*=2)
      rise = Math.max(rise,(positions[k+1+i*stride]-positions[k+1])/i)
    return Math.round(255*Math.min(1,rise/(spacing*3)))
  }
  const details = new Float32Array(count * 3), triangles: { a: number; b: number; c: number; depth: number }[] = []
  const wet = kind === 'pelagic'
  for (let p = 0; p < peaks.length; p++) {
    const peak = peaks[p]
    for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
      const x = col / columns * 2 - 1, z = row / rows * 2 - 1
      const i = p * perPeak + row * (columns + 1) + col
      const value = relief(x,z,peak.seed,wet), height = Math.max(0,value)*peak.height
      positions.set([x * peak.radiusX, height, z * peak.radiusZ], i * 3)
      centers.set([peak.x, peak.distance], i * 2)
      details.set([x, z, value], i * 3)
      if (row < rows && col < columns) {
        for (const indices of [[i, i + 1, i + columns + 2], [i, i + columns + 2, i + columns + 1]]) {
          const [a, b, c] = indices
          triangles.push({ a, b, c, depth: 0 })
        }
      }
    }
    // Differentiate the actual visible grid, reusing its height samples.
    // Edges sit below the shoreline and must never sample the next island.
    const stride=3*(columns+1)
    const stepX=2*peak.radiusX/columns, stepZ=2*peak.radiusZ/rows
    for (let row=0; row<=rows; row++) for (let col=0; col<=columns; col++) {
      const k=p*perPeak*3+row*stride+col*3
      const dx=col===0||col===columns ? 0 : (positions[k+4]-positions[k-2])*columns/(4*peak.radiusX)
      const dz=row===0||row===rows ? 0 : (positions[k+stride+1]-positions[k-stride+1])*rows/(4*peak.radiusZ)
      const length=Math.hypot(dx,1,dz)
      normals.set([-dx/length,1/length,-dz/length],k)
      const j=k/3*4
      horizons[j]   = horizon(k,3,columns-col,stepX)
      horizons[j+1] = horizon(k,-3,col,stepX)
      horizons[j+2] = horizon(k,stride,rows-row,stepZ)
      horizons[j+3] = horizon(k,-stride,row,stepZ)
    }
  }
  // Forward view looks along the grid rows. Keep each peak contiguous.
  const forward = new Uint16Array(triangles.length * 3)
  const perIsland = columns * rows * 2
  triangles.forEach(({a,b,c}, i) => {
    const end = (Math.floor(i/perIsland)+1)*perIsland
    const at = (end-1-i%perIsland)*3
    forward[at]=a; forward[at+1]=b; forward[at+2]=c
  })
  // All vertex heights are now available, including the following grid row.
  for (const triangle of triangles) triangle.depth = [triangle.a, triangle.b, triangle.c].reduce((sum, v) =>
    sum + PLANET_FLIGHT_VIEW[1] * (positions[v * 3 + 2] + centers[v * 2 + 1]) - PLANET_FLIGHT_VIEW[0] * positions[v * 3 + 1], 0)
  triangles.sort((a, b) => b.depth - a.depth)
  const indices = new Uint16Array(triangles.length * 3)
  triangles.forEach((triangle, i) => indices.set([triangle.a, triangle.b, triangle.c], i * 3))
  return { positions, centers, normals, details, horizons, indices, forward }
}
