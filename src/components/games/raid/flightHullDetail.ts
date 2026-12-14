/** Stations measured on the model in flight units, nose along +Y.
 * X=0 is a single fitting. Nonzero X mirrors it across the fuselage. */
type Station = [x: number, y: number, halfWidth: number, halfLength: number, sweep?: number]
type Hull = { roof?: 'delta' | 'cab'; glass?: Station; vents: Station[]; lens: number; trim: number }
const profiles: Record<string, Hull> = {
  rocket: { glass: [0, 53, 12, 36], vents: [[28, -84, 6, 18, -2], [0, -49, 7, 13]], lens: 0x1386df, trim: 0xf2bb57 },
  fast: { roof: 'cab', glass: [0, 25, 11, 22], vents: [[30, -73, 7, 19]], lens: 0x228cb5, trim: 0xffba38 },
  gatling: { roof: 'cab', glass: [0, 27, 11, 29], vents: [[26, -76, 6, 16], [0, -51, 7, 12]], lens: 0x24a4e0, trim: 0xef5156 },
  laser: { roof: 'delta', glass: [0, 54, 12, 30], vents: [[47, -78, 6, 14, -2]], lens: 0x197ec8, trim: 0x39f8f1 },
  dreadnought: { roof: 'delta', glass: [0, 10, 11, 17], vents: [[29, -19, 7, 25, -3], [0, -87, 8, 12]], lens: 0xab621b, trim: 0xf4bd58 },
  xwing: { roof: 'cab', glass: [0, 11, 13, 27], vents: [[23, -42, 7, 18]], lens: 0x1c91bf, trim: 0xef5550 },
  spaceEt: { glass: [0, 20, 12, 39], vents: [[30, -84, 5, 13], [0, -47, 6, 10]], lens: 0x1186ab, trim: 0x51d8fa },
  mesiah: { roof: 'delta', glass: [0, 62, 10, 28], vents: [[26, -76, 5, 19, -1], [0, -14, 8, 16]], lens: 0x4175a9, trim: 0xfac451 },
  mesiahRaptor: { roof: 'delta', glass: [0, 33, 12, 34], vents: [[27, -59, 7, 23, -3]], lens: 0x9c2230, trim: 0xfe4d37 },
  coreLander: { roof: 'cab', glass: [0, 69, 12, 21], vents: [[0, 8, 7, 13]], lens: 0x367698, trim: 0xf35a55 },
  coreLanderBurning: { glass: [0, 67, 14, 23], vents: [[0, 2, 8, 15]], lens: 0xc36830, trim: 0xff8939 },
  coreLanderElite: { glass: [0, 32, 11, 20], vents: [[0, -42, 7, 13]], lens: 0x496782, trim: 0xfa5141 },
  coreLanderBurningElite: { glass: [0, 59, 14, 24], vents: [[0, -31, 8, 14]], lens: 0xc94d25, trim: 0xff9e53 },
  graceFlyby: { roof: 'cab', glass: [0, 78, 9, 15], vents: [[35, 41, 8, 20], [0, 0, 8, 20]], lens: 0x1f7799, trim: 0xf3bf67 },
  rockyFlyby: { vents: [[39, 58, 8, 22], [39, -65, 9, 20]], lens: 0, trim: 0xff9846 },
}

export type FlightDetails = { position: Float32Array; index: Uint32Array; finish: Uint8Array }
type Deck = (x: number, y: number) => number
const seal = 0x101d2c, steel = 0x465263, edge = 0x94a4b4
const clamp = (n: number, magnitude: number) => Math.max(-magnitude, Math.min(n, magnitude))

/** The worker fits each part to the original mesh, including elite variants.
 * The fourth byte selects paint (0), alloy (85), glass (170) or light (255). */
export function buildFlightDetails(key: string, deck: Deck): FlightDetails | undefined {
  const elite = key.endsWith('Elite')
  const family = key.replace(/Elite$/, '').replace(/(Black|White)$/, '')
  const hull = profiles[key] ?? profiles[family]
  if (!hull) return
  const position: number[] = [], index: number[] = [], finish: number[] = []
  function vertex(x: number, y: number, z: number, color: number, material = 85, gain = 1) {
    position.push(x, y, z)
    for (const shift of [16, 8, 0]) finish.push(Math.min(255, Math.round(((color >> shift) & 255) * gain)))
    finish.push(material)
  }
  function bridge(a: number, b: number, sides: number) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      index.push(a+i, a+j, b+i, b+i, a+j, b+j)
    }
  }
  function fit([x, y, w, h, sweep = 0]: Station, glass: boolean) {
    const z = deck(x, y)
    if (!Number.isFinite(z)) return
    // Follow the crown of the deck along the length of the fitting. Do not
    // copy triangulation noise into the clear roof or the parallel louvers.
    const height = (t: number) => {
      const level = deck(x + sweep*t, y + h*t)
      return Number.isFinite(level) ? clamp(level - z, 10) : 0
    }
    const fore = height(.85), aft = height(-.85)
    const side = deck(x + w*.72, y) - deck(x - w*.72, y)
    const roll = Number.isFinite(side) ? clamp(side / 1.44, 5) : 0
    const crown = (u: number, v: number) => z + roll*u + (fore-aft)*v/1.7 + (fore+aft)*v*v/1.445
    const cab = hull.roof === 'cab', delta = hull.roof === 'delta'
    const sides = glass ? 24 : 8
    const shape = (t: number) => delta ? 1 - .49*t : cab ? 1.08-.10*t : 1-.20*t
    const rise = w * (delta ? .46 : .54)
    const corners = [[1,.72],[.68,1],[-.68,1],[-1,.72],[-1,-.72],[-.68,-1],[.68,-1],[1,-.72]]
    let last = -1
    function ring(radius: number, lift: number, color: number, material = 85, join = true) {
      const start = position.length / 3
      for (let i = 0; i < sides; i++) {
        const a = i * Math.PI * 2 / sides
        const v = radius * (glass ? Math.sin(a) : corners[i][1])
        const u = radius * (glass ? Math.cos(a) * shape(v) : corners[i][0])
        const px = x + w*u + sweep*v, py = y + h*v
        // The skirt sinks into the sampled skin even at a stepped shoulder.
        const level = crown(u, v) + lift
        const skin = deck(px, py)
        const bottom = Math.min(level, Number.isFinite(skin) ? skin - 1 : z - 6)
        // Smoked panes darken over the seat and catch the sky toward the nose.
        const tone = .44 + .55*Math.max(0, 1-Math.abs(v-.33)*1.9) + .16*Math.abs(u)
        vertex(px, py, lift < 0 ? bottom : level, color, material, material === 170 ? tone : 1)
      }
      if (join && last >= 0) bridge(last, start, sides)
      last = start
    }
    function cap(lift: number, color: number, material = 85) {
      const center = position.length / 3
      vertex(x, y, z+lift, color, material)
      for (let i = 0; i < sides; i++) index.push(last+i, last+(i+1)%sides, center)
    }
    ring(1.08, -3, seal)
    ring(1.04, 1.3, steel)
    ring(.96, 2.25, elite ? hull.trim : edge)
    ring(.88, 2.4, steel)
    ring(.81, 1.7, seal)
    if (glass) {
      // Separate the glass normals from the metal reveal at the gasket.
      ring(.81, 1.7, 0x071427, 170, false)
      for (const t of [.20, .43, .70, 1.0, 1.32]) {
        ring(.81*Math.cos(t), 1.7 + rise*Math.sin(t), hull.lens, 170)
      }
      cap(1.7 + rise, hull.lens, 170)

      // Follow the curved roof with raised bows separating the windscreen
      // from the aft panel. Long two-pane cockpits get a second frame.
      for (const stop of h > 25 ? [-.46,.36] : [cab ? .28 : -.36]) {
        const start = position.length/3
        for (let i=0; i<=12; i++) {
          const t = (i/12 - .5)*Math.PI
          for (const [offset, height, color] of [[-1.18,-.38,seal],[-.66,.52,steel],[.59,.56,edge],[1.12,-.38,seal]]) {
            const v = stop + offset/h + (delta ? .14 : .045)*Math.cos(t)
            const span = Math.sqrt(.81**2-v*v), u = Math.sin(t)*span*shape(v)
            vertex(x+w*u,y+h*v,crown(u,v)+1.7+rise*Math.cos(t)*span/.81+height,color)
          }
          if (i) for(let j=start+(i-1)*4;j<start+(i-1)*4+3;j++)
            index.push(j,j+4,j+1,j+1,j+4,j+5)
        }
      }
      return
    }
    ring(.75, 1.25, 0x070f1b)
    cap(1.25, 0x050d14)
    if (x && key !== 'rockyFlyby') {
      // A swept intake, open toward the nose with a raised armored spine.
      // Split the ridge for a distinct highlight on each side of the fairing.
      const start = position.length/3
      for (const [v, span, lift, color] of [[-.78,.47,1.75,steel],[-.48,.7,2.9,steel],
        [.33,.82,5.2,edge],[.43,.82,5.4,elite ? hull.trim : edge],[.46,.78,4.72,seal],[.40,.72,1.1,seal]]) {
        for (const a of [-1,-.67,0,.67,1]) {
          const u = span*a
          const roof = lift-Math.abs(a)**3*(lift-1.42)
          vertex(x+w*u+sweep*v, y+h*v, crown(u,v)+roof, color, 85, 1-.48*Math.abs(a))
        }
      }
      for (let i=0; i<5; i++) for (let j=0; j<4; j++) {
        const k=start+i*5+j
        index.push(k,k+1,k+5,k+5,k+1,k+6)
      }
      return
    }
    // Solid angled blades with a recessed status light on the aft lip.
    const blades = elite ? 5 : 4
    for (let i = 0; i <= blades; i++) {
      const v = -.6 + 1.2*i/blades, base = position.length / 3
      const light = i === 0
      for (const [offset, lift, color] of [[-.10, 1, seal], [-.04, 2.62, light ? hull.trim : edge],
        [.04, 2.55, light ? hull.trim : steel], [.10, 1, seal]]) {
        const t = v + offset
        for (const u of [-.69, .69]) vertex(x + w*u + sweep*t, y + h*t, crown(u,t)+lift, color, light ? 255 : 85)
      }
      for (let j = base; j < base + 6; j += 2) index.push(j, j+1, j+2, j+2, j+1, j+3)
    }
  }
  if (hull.glass) fit(hull.glass, true)
  for (const station of hull.vents) {
    fit(station, false)
    const [x,y,w,h,sweep=0] = station
    if (x) fit([-x, y, w, h, -sweep], false)
  }
  return { position: new Float32Array(position), index: new Uint32Array(index), finish: new Uint8Array(finish) }
}
