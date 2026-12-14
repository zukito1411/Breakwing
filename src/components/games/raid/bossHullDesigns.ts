import { BOSS_KEEL_DESIGNS, sampleBossKeel } from './bossKeelDesigns'
/** Component positions follow the approved 512px top-view paintings. Heights
 * are fractions of hull span, independent of display size and flight view.
 * This admission-only data is shared with the geometry worker. */
export type BossDeckSection = {
  x: number; y: number; rx: number; ry: number; height: number
  angle?: number; round?: number; inner?: number
}
export type BossBarrel = {
  root: readonly [number, number]; muzzle: readonly [number, number]
  radius: number; height: number; mount?: boolean
}
export type BossHullDesign = {
  sections: BossDeckSection[]; recesses: BossDeckSection[]; barrels: BossBarrel[]
  keel: number
}
const section = (x: number, y: number, rx: number, ry: number, height: number,
  round = 4, angle = 0): BossDeckSection => ({ x, y, rx, ry, height, round, angle })
const barrel = (x: number, y: number, mx: number, my: number, radius: number,
  height: number, mount = true): BossBarrel => ({ root: [x, y], muzzle: [mx, my], radius, height, mount })
const pair = (x: number, y: number, rx: number, ry: number, height: number, round = 4) =>
  [section(x, y, rx, ry, height, round), section(512 - x, y, rx, ry, height, round)]
const twinBarrels = (x: number, y: number, mx: number, my: number, radius: number, height: number) =>
  [barrel(x, y, mx, my, radius, height), barrel(512-x, y, 512-mx, my, radius, height)]

function carrier(stage: number): BossHullDesign {
  const later = stage !== 1
  const sections = [section(256, 245, 70, 178, .115), section(256, 174, 32, 98, .17),
    ...pair(144, 252, 63, 151, .10), ...pair(73, 217, 46, 60, .055),
    ...pair(188, 104, 33, 60, .14), section(256, 86, 40, 43, .19)]
  const recesses = stage === 1 ? [...pair(112, 280, 33, 52, .054)] : []
  const barrels = stage === 1 ? [barrel(256, 402, 256, 477, 19, .09),
    ...twinBarrels(218, 398, 218, 450, 14, .09), ...twinBarrels(185, 385, 185, 425, 12, .085),
    ...twinBarrels(143, 162, 143, 79, 7, .10)]
    : [barrel(256, 397, 256, 473, 14, .12), ...twinBarrels(222, 385, 222, 460, 13, .105),
      ...twinBarrels(190, 373, 190, 443, 12, .09)]
  if (stage === 7) {
    sections.push(...pair(140, 141, 47, 111, .16), section(256, 214, 49, 101, .205))
    recesses.push(...pair(144, 151, 23, 75, .11))
  }
  if (stage === 13) {
    sections.push(...pair(140, 151, 53, 49, .165, 2), section(256, 232, 46, 142, .21),
      ...pair(112, 279, 58, 54, .125))
    recesses.push(...pair(114, 276, 40, 23, .078))
  }
  return { sections, recesses, barrels, keel: later ? .064 : .052 }
}

function orrery(stage: number): BossHullDesign {
  const prism = stage === 8
  const sections = [section(256, 256, 91, 91, prism ? .20 : .17, 2)]
  const recesses = [{ ...section(256, 256, 126, 126, .058, 2), inner: .72 }]
  const barrels: BossBarrel[] = []
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a)
    sections.push(section(256+c*151, 256+s*151, 69, prism ? 35 : 46,
      prism ? .105 : .095, 4, a), section(256+c*87, 256+s*87, 27, 31, .132, 4, a))
    // Existing inward tubes are reactor feed conduits. Separate outward
    // batteries sit on the outer pods, with unobstructed radial firing arcs.
    if (!prism) barrels.push(barrel(256+c*183, 256+s*183, 256+c*234, 256+s*234,
      stage === 14 ? 7 : 8, .116))
  }
  return { sections, recesses, barrels, keel: .055 }
}

function reaper(stage: number): BossHullDesign {
  const sections = [section(256, 180, 57, 121, .15), section(256, 124, 39, 55, .185),
    ...pair(121, 209, 49, 66, .09, 2), ...pair(78, 166, 30, 87, .072),
    ...pair(78, 314, 27, 85, .064), ...pair(186, 311, 26, 66, .102)]
  for (let i = 0; i < 4; i++) sections.push(section(256, 90+i*45, 42-i*3, 20, .18-i*.014))
  return { sections, recesses: [], keel: .044, barrels: [
    ...twinBarrels(89, 371, 110, stage === 3 ? 474 : 455, 7, .07),
    ...twinBarrels(185, 328, 176, 396, 8, .105),
  ] }
}

function razor(): BossHullDesign {
  const sections = [section(256, 204, 52, 163, .148), ...pair(131, 179, 48, 52, .116, 2),
    ...pair(147, 320, 32, 82, .105), section(256, 355, 30, 89, .125)]
  for (let i = 0; i < 6; i++) sections.push(section(256, 67+i*33, 34+i*2, 19, .17-i*.007))
  return { sections, recesses: [], keel: .05, barrels: [barrel(256, 357, 256, 423, 8, .13),
    ...twinBarrels(147, 341, 147, 405, 8, .11)] }
}

function fortress(stage: number): BossHullDesign {
  const cathedral = stage === 12
  const sections = [section(256, 257, 107, 108, .108), ...pair(96, 236, 64, 158, .145),
    section(256, 211, 43, 134, cathedral ? .235 : .17), ...pair(119, 93, 35, 64, .175),
    ...pair(174, 316, 37, 56, .12)]
  if (cathedral) sections.push(...pair(114, 170, 28, 110, .225), section(256, 128, 28, 90, .255),
    ...pair(49, 273, 22, 65, .11))
  return { sections, recesses: [section(256, 276, 20, 38, .086)], keel: .072,
    barrels: [...twinBarrels(cathedral ? 123 : 80, 389, cathedral ? 123 : 80, 478, 10, .13),
      ...twinBarrels(cathedral ? 208 : 174, 389, cathedral ? 208 : 174, 478, 10, .125)] }
}

function hydra(): BossHullDesign {
  const sections = [section(256, 194, 67, 100, .155), ...pair(124, 209, 63, 65, .108),
    section(256, 320, 43, 108, .165), ...pair(117, 323, 37, 96, .13)]
  for (let i = 0; i < 5; i++) {
    sections.push(section(256, 237+i*30, 40, 18, .19-i*.009),
      ...pair(117, 238+i*29, 32, 18, .155-i*.007))
  }
  return { sections, recesses: [], keel: .057, barrels: [barrel(256, 417, 256, 491, 11, .12),
    ...twinBarrels(113, 398, 113, 462, 10, .10)] }
}

function squid(): BossHullDesign {
  return { sections: [section(256,186,78,174,.22,2),section(256,203,45,65,.27,2),
    ...pair(129,186,49,100,.105,2),section(256,292,43,64,.18,2)],
    recesses: [], barrels: [], keel: .085 }
}

function cobra(): BossHullDesign {
  return { sections: [section(256,165,67,105,.26,2),...pair(151,222,99,113,.12,2),
    section(256,323,64,127,.18,2),section(256,97,40,70,.21,2)],
    recesses: [section(256,207,32,48,.06,2)], barrels: [], keel: .095 }
}

function mothership(): BossHullDesign {
  const sections=[section(256,256,213,213,.105,2),section(256,256,174,174,.14,2),
    section(256,256,125,125,.18,2),section(256,256,39,209,.245),section(256,256,56,61,.27,2)]
  const recesses=[{...section(256,256,153,153,.084,2),inner:.88},
    {...section(256,256,98,98,.115,2),inner:.8}]
  const barrels: BossBarrel[]=[]
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a)
    sections.push(section(256+c*172,256+s*172,28,28,.175,2))
    barrels.push(barrel(256+c*174,256+s*174,256+c*225,256+s*225,7,.145))
  }
  return {sections,recesses,barrels,keel:.095}
}

export const BOSS_HULL_DESIGNS: Readonly<Record<number, BossHullDesign>> = {
  1: carrier(1), 2: orrery(2), 3: reaper(3), 4: razor(), 5: squid(), 6: fortress(6),
  7: carrier(7), 8: orrery(8), 9: reaper(9), 11: hydra(), 12: fortress(12),
  10: cobra(), 13: carrier(13), 14: orrery(14), 15: mothership(),
}

/** Reactor windows and eyes in the original UV frame. The first coordinate
 * is distance from the spine, so off-center fittings occur in pairs. */
export const BOSS_FOCI: Readonly<Record<number, readonly [number,number,number,number]>> = {
  1:[0,.347,.038,.054], 2:[0,.49,.094,.094], 3:[0,.35,.032,.048],
  4:[.247,.34,.052,.052], 5:[0,.40,.059,.052], 6:[0,.552,.031,.052],
  7:[.211,.234,.036,.099], 8:[0,.46,.078,.114], 9:[0,.385,.031,.054],
  10:[.045,.28,.026,.018], 11:[.282,.797,.037,.037], 12:[0,.527,.032,.081],
  13:[0,.389,.032,.074], 14:[0,.5,.078,.078], 15:[0,.5,.033,.042],
}
const focalPoints = new Map(Object.entries(BOSS_FOCI).map(([stage,focus])=>[BOSS_HULL_DESIGNS[Number(stage)], focus]))

function focalRelief(design:BossHullDesign,u:number,v:number) {
  const focus=focalPoints.get(design)
  if(!focus)return 0
  const [offset,cy,rx,ry]=focus, x=Math.abs(Math.abs(u-.5)-offset)/rx, y=Math.abs(v-cy)/ry
  if(x>1.46||y>1.46)return 0
  const diamond=design===BOSS_HULL_DESIGNS[8] || design===BOSS_HULL_DESIGNS[9]
  const r=diamond ? x+y*.86 : Math.hypot(x,y)
  const lens=diamond ? Math.max(0,1-r) : Math.max(0,1-r*r)
  const bezel=Math.max(0,1-Math.abs(r-1.21)/.24)
  const seam=Math.max(0,1-Math.abs(r-.95)/.17)
  return .033*lens+.017*bezel-.009*seam
}

const keelDesigns = new Map(Object.entries(BOSS_KEEL_DESIGNS).map(([stage,keel]) => [BOSS_HULL_DESIGNS[Number(stage)],keel]))

function coverage(part: BossDeckSection, x: number, y: number, armor = false) {
  const dx = x-part.x, dy = y-part.y, c = Math.cos(part.angle ?? 0), s = Math.sin(part.angle ?? 0)
  const px = Math.abs((c*dx+s*dy)/part.rx), py = Math.abs((-s*dx+c*dy)/part.ry)
  const n = part.round ?? 4, radius = (px**n+py**n)**(1/n)
  const bevel = Math.max(0, Math.min(1, (1-radius)/.32))
  const inner = part.inner ? Math.max(0,Math.min(1,(radius-part.inner)/.12)) : 1
  const shoulder = bevel*bevel*(3-2*bevel)*inner
  if (!armor || radius >= .82) return shoulder
  // Round machinery has a rolled lip around a convex hub. Longitudinal
  // armor gets a recessed perimeter seam and two raised structural rails.
  // Work in the part's frame so angled and radial pods keep their own axes.
  if (n === 2) {
    const hub = Math.max(0, 1 - (radius/.58)**2)
    const trench = Math.max(0, 1 - Math.abs(radius-.565)/.102)
    return shoulder * (1 + .14*hub - .135*trench)
  }
  const seam = Math.max(0, 1 - Math.abs(radius-.61)/.076)
  const side = part.rx < part.ry ? px : py, along = part.rx < part.ry ? py : px
  const rail = Math.max(0, 1-Math.abs(side-.43)/.12) * Math.max(0, Math.min(1, (.58-along)/.19))
  return shoulder * (1 - .105*seam + .076*rail)
}

/** Deck loft follows armor, machinery and cavities, never painted luminance. */
export function sampleBossDeck(design: BossHullDesign, u: number, v: number) {
  const x=u*512, y=v*512
  let height=.036
  for (const part of design.sections) height=Math.max(height,.036+(part.height-.036)*coverage(part,x,y,true))
  for (const part of design.recesses) height += (Math.min(height,part.height)-height)*coverage(part,x,y)
  return height
}

/** Match weapon seating and the worker's loft, including the deck datum. */
export function bossDeckElevation(design: BossHullDesign, u: number, v: number, bevel = 1) {
  const focalDetail=focalRelief(design,u,v)
  if(design===BOSS_HULL_DESIGNS[15]) {
    const radius=Math.hypot(u-.5,v-.5)/.445
    const dome=Math.sqrt(Math.max(0,1-radius*radius))
    // A broad curved saucer carries the registered deck relief. The outer
    // contour meets a thin rim instead of extruding every painted protrusion.
    const machinery=Math.max(0,sampleBossDeck(design,u,v)-.105)*.60
    // The central spine crosses two annular armor belts. Recess the joints
    // between their segments, leaving the eight turret bases intact.
    const angle=Math.atan2(v-.5,u-.5)
    const inner=Math.max(0,1-Math.abs(radius-.505)/.067)
    const outer=Math.max(0,1-Math.abs(radius-.86)/.055)
    const joint=Math.max(0,1-3.8*Math.abs(Math.cos(8*angle)))
    const rings=.019*(inner+outer)*(1-1.45*joint)
    return .008+bevel*(.025+.090*dome+machinery+rings+focalDetail)
  }
  if(design===BOSS_HULL_DESIGNS[5]||design===BOSS_HULL_DESIGNS[10]) {
    const squid=design===BOSS_HULL_DESIGNS[5],x=u-.5
    const dome=(cx:number,cy:number,rx:number,ry:number)=>
      Math.sqrt(Math.max(0,1-((u-cx)/rx)**2-((v-cy)/ry)**2))
    // Living curved mantles/hoods: no capital-ship terrace plateaus across
    // painted faces. Eyes, crown, forehead and recessed throat have volume.
    const mantle=squid?.045+.105*dome(.5,.29,.24,.35)
      :.045+.065*dome(.5,.39,.49,.39)+.07*dome(.5,.26,.17,.22)
    const focal=squid?.065*dome(.5,.40,.105,.11):.045*dome(.5,.28,.10,.10)
    const throat=squid?0:.05*dome(.5,.42,.075,.105)
    const spine=.018*Math.max(0,1-Math.abs(x)/.045)
    // Lobed mantle scales sweep toward the squid's brow. The cobra flares
    // its hood outward with lateral ribs framing the recessed throat.
    const wing=Math.abs(x)
    const shell=squid ? dome(.5,.24,.205,.26) : dome(.5,.32,.452,.31)
    const wave=squid ? v-.72*wing : v+.47*wing
    const pitch=wave/(squid ? .091 : .105)
    const fold=Math.max(0,1-Math.abs(pitch-Math.round(pitch))*3.2)
    const brow=dome(.5+(x<0?-1:1)*(squid?.081:.104),squid?.37:.315,.058,.069)
    return .008+bevel*(mantle+focal+spine-throat+.024*brow+.018*shell*fold+focalDetail)
  }
  return .008 + bevel*(sampleBossDeck(design,u,v)*.85+focalDetail)
}

/** Mechanical underframes are independent of their unchanged upper decks.
 * Special organic bodies and the final saucer retain their existing profiles. */
export function bossKeelElevation(design: BossHullDesign,u:number,v:number,bevel=1,
  deckHeight=bossDeckElevation(design,u,v,bevel)) {
  if(design===BOSS_HULL_DESIGNS[15]) {
    const radius=Math.hypot(u-.5,v-.5)/.445
    const lens=Math.sqrt(Math.max(0,1-radius*radius))
    const collar=.008*Math.exp(-(((radius-.25)/.08)**2))
    return -.008-bevel*(.018+.105*lens+collar)
  }
  const architecture=keelDesigns.get(design)
  if(architecture)return sampleBossKeel(architecture,u,v,bevel)
  return -design.keel*(.5+Math.min(1,deckHeight/.08)*.5)
}
