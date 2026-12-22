import { getCanvasGravityWarp, type GravityWarp } from './blackHoleDistortion'
import type { DestructionStyle } from './destructionProfile'
import type { EnemyBankMotion } from './enemyBanking'
import { hullViewYaw } from './raidView'
import { isRaidMech } from './mechArtwork'
import { projectHullDocking } from './hullDocking'
import { getHullDocking, getHullRegistration } from './liveHullAssets'
import type { StructuralWear } from './types'
import type { DevilMotion } from './devilHull'
import type { OrganicBossPose } from './specialBossGeometry'
export type PilotHullProtection = { field:number; shield:number; wave?:number; dx?:number; dy?:number }
type LiveHullPose = {
  carrierLane?: -1 | 1
  rival?: boolean
  rivalTurn?: number
  pilot?: boolean; ascent?: number; thrust?: number; exhaustPaint?: string; escortRange?: number
  wear?: StructuralWear; steer?: number; bay?: number; service?: number; exposed?: boolean; recoil?: number
  bossForceField?: number; pilotProtection?: PilotHullProtection
  burning?: number; strike?: { side: number; move: string; progress: number; yaw?: number; blend?: number }
  justiceWindup?:number; raiserWindup?:number; raiserTransAm?:boolean
  rebornsWindup?:number
  reborns?: import('./reborns').Reborns
  duel?: import('./duel').Duel
  dragoons?: import('./dragoons').DragoonSalvo
  epyon?: import('./epyon').EpyonState; swordWindup?: number
  climb?: number; firePhase?: number; wingBrace?: number; wingDrive?: boolean
  attack?: number; crouch?: number; deckContact?: number; hit?: number; bossPose?: OrganicBossPose; devilPose?: DevilMotion
  engineBoost?: number; spin?: number; enemyBank?: EnemyBankMotion; dock?: number; depth?: number; damageBlink?: boolean
}
export type LiveHullDraw = LiveHullPose & {
  id: string; key: string; x: number; y: number; size: number; bank: number
  angle: number; alpha: number; landscape: boolean
  inspection?: {pitch:number; focus:number; fold?:number}
  warp?: GravityWarp
}
export type LiveHullDestruction = { distance?: number; id: string; sourceId: string; key: string; x: number; y: number; size: number;
  angle: number; landscape: boolean; age: number; seed: number; alpha: number; tempo: number; style: DestructionStyle; finale: number; driftX: number; driftY: number }
export interface LiveHullSink {
  submitHull(draw: LiveHullDraw): boolean
  submitDestruction?(draw: LiveHullDestruction): boolean
}
let activeSink: LiveHullSink | null = null
export function bindLiveHulls(sink: LiveHullSink | null) { activeSink = sink }
export function unbindLiveHulls(sink: LiveHullSink) { if (activeSink === sink) activeSink = null }
/** GPU actor coordinates already use logical CSS pixels, without a Canvas transform. */
export function submitLiveHull(draw: LiveHullDraw) { return activeSink?.submitHull(draw) ?? false }
export function submitHullDestruction(draw: LiveHullDestruction) { return activeSink?.submitDestruction?.(draw) ?? false }
export function liveHullsEnabled() { return activeSink !== null }
export function drawLiveHull(ctx: CanvasRenderingContext2D, key: string, x: number, y: number,
  size: number, bank: number, alpha: number, landscape: boolean, identity = key,
  pose: LiveHullPose = {}) {
  if (!activeSink) return false
  const transform = ctx.getTransform()
  // Remove the outer tidal transform so the original heading and size survive.
  const warp = getCanvasGravityWarp(ctx)
  const determinant = warp ? warp.xx * warp.yy - warp.xy ** 2 : 1
  const a = warp ? (warp.yy * transform.a - warp.xy * transform.b) / determinant : transform.a
  const b = warp ? (warp.xx * transform.b - warp.xy * transform.a) / determinant : transform.b
  const density = Math.hypot(a, b)
  // Canvas transforms carry the renderer DPR, while world coordinates use CSS pixels.
  const dpr = Number(ctx.canvas.dataset.raidDpr) || window.devicePixelRatio || 1
  return activeSink.submitHull({
    id: identity, key, x: (transform.a * x + transform.c * y + transform.e) / dpr,
    y: (transform.b * x + transform.d * y + transform.f) / dpr,
    size: size * density / dpr, bank, angle: -Math.atan2(b, a), warp,
    alpha: alpha * ctx.globalAlpha, landscape, ...pose,
  })
}


export function sampleLiveHullPoints(key: string, bank: number, landscape: boolean, dock = 0) {
  if (isRaidMech(key)) return null
  const data = getHullRegistration(key)
  if (!data) return null
  const angle = bank * 150 * Math.PI / 180
  const cos = Math.cos(angle), sin = Math.sin(angle)
  const yaw = hullViewYaw(landscape,dock), c = Math.cos(yaw), s = Math.sin(yaw)
  const [sx, sy, ox, oy] = data.registration
  const project = ([x, y, z]: number[]): [number, number] => {
    const px=sx*(cos*x+sin*z)+144*sx+ox-224,pz=sx*(-sin*x+cos*z)
    return [(c*px+s*pz)/448, -(sy*y+224-144*sy-oy)/448]
  }
  return {
    nozzles: data.nozzles.map(point => [...project(point), point[3]*sx/448] as [number, number, number]),
    wing: data.wing.map(project),
  }
}

/** Deck coordinates are physical screen pixels; the model remains in logical flight space. */
export function sampleLiveHullDock(key: string, x: number, y: number, size: number, width: number, height: number, landscape: boolean, canopyOpen=0, dock=0) {
  if (!activeSink || isRaidMech(key)) return undefined
  const registration = getHullRegistration(key), docking = getHullDocking(key)
  return registration && docking ? projectHullDocking(registration,docking,x,y,size,width,height,landscape,canopyOpen,dock) : undefined
}
