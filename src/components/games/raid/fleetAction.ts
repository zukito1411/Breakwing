import {
  BOSS_FX,
  COMBAT_TILE,
  drawBossFx,
  drawRaidCombatTexture,
  getRaidCombatFrame,
  getRaidExplosionFrame,
} from './combatArt'
import { flightRotation } from './flightEffects'
import { drawLiveHull } from './liveHullBridge'
import type { FlightCopy } from './flightText'
import type { Rescue } from './sortie'
import type { Enemy, Player } from './types'

const sat = (n: number) => Math.max(0, Math.min(1, n))
const tau = Math.PI * 2

function flare(
  ctx: CanvasRenderingContext2D,
  tile: number,
  x: number,
  y: number,
  w: number,
  h: number,
  rotation: number,
  alpha: number,
) {
  const frame = getRaidCombatFrame(tile)
  if (frame && alpha > 0.005) drawRaidCombatTexture(ctx, frame, x, y, w, h, rotation, true, alpha)
}
function pulse(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, t: number) {
  if (t <= 0 || t >= 1) return
  const texture = getRaidExplosionFrame(t)
  if (texture) drawRaidCombatTexture(ctx, texture, x, y, size, size, t * 0.25, true, sat((1 - t) * 2))
}
function tag(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  width: number,
  height: number,
  side: boolean,
  color: string,
  opacity: number,
) {
  ctx.save()
  if (side) {
    ctx.translate(0, height)
    ctx.rotate(-Math.PI / 2)
    const old = x
    x = height - y
    y = old
  }
  const w = side ? height : width
  ctx.font = '600 11px system-ui,sans-serif'
  ctx.textAlign = 'center'
  const half = Math.min(w * 0.4, ctx.measureText(label).width * 0.5 + 10)
  x = Math.max(half + 5, Math.min(w - half - 5, x))
  ctx.globalAlpha *= opacity
  ctx.fillStyle = 'rgba(1,11,23,.8)'
  ctx.fillRect(x - half, y - 14, 2 * half, 21)
  ctx.fillStyle = color
  ctx.fillRect(x - half, y - 14, 2, 21)
  ctx.fillText(label, x, y, 2 * half - 8)
  ctx.restore()
}

/** Keep the streak on the hull's forward axis. Start at the nose so it
 * can't show through a cockpit when the two ships are close together. */
function traceBolt(
  ctx: CanvasRenderingContext2D,
  tile: number,
  x: number,
  y: number,
  dx: number,
  dy: number,
  size: number,
  progress: number,
  length: number,
  width: number,
  alpha: number,
) {
  const span = Math.hypot(dx, dy)
  if (span <= size * 0.45) return
  const start = (size * 0.45) / span
  const along = start + (1 - start) * progress
  flare(ctx, tile, x + dx * along, y + dy * along, length, width, Math.atan2(dy, dx), alpha)
}

export function drawDistantBattle(
  ctx: CanvasRenderingContext2D, w: number, h: number, side: boolean, battle: number,
) {
  const fade = sat(Math.min(battle, 1 - battle) * 6)
  const size = Math.max(10, Math.min(w, h) * 0.045)
  const cx = w * (0.08 + battle * 0.15) + size * 0.7
  const cy = h * (0.14 + battle * 0.14) - size
  const dx = size * 1.4
  const dy = -size * (3 - Math.min(1, battle / 0.72) * 1.6)
  const ax = cx - dx / 2, ay = cy - dy / 2
  const bx = cx + dx / 2, by = cy + dy / 2
  // The allied interceptor is authored nose-up, the hostile fighter nose-down.
  ctx.save()
  ctx.translate(ax, ay)
  ctx.rotate(flightRotation(dx, dy))
  drawLiveHull(ctx, 'rocket', 0, 0, size, 0, fade * 0.33, side, 'fx:distant-battle-a')
  ctx.restore()
  ctx.save()
  ctx.translate(bx, by)
  ctx.rotate(flightRotation(-dx, -dy, true))
  drawLiveHull(ctx, 'fighterCinder', 0, 0, size * 0.8, 0, fade * 0.3, side, 'fx:distant-battle-b')
  ctx.restore()
  const volley = battle / 0.72
  if (volley < 1) {
    const exchange = (volley * 4) % 1
    if (exchange < 0.5) {
      traceBolt(ctx, COMBAT_TILE.hotBolt, bx, by, -dx, -dy, size * 0.8, exchange * 2, size * 0.7, size * 0.15, fade * 0.35)
    } else {
      traceBolt(ctx, COMBAT_TILE.ionNeedle, ax, ay, dx, dy, size, exchange * 2 - 1, size * 0.7, size * 0.15, fade * 0.35)
    }
  } else {
    const burst = getRaidExplosionFrame(Math.min(1, (battle - 0.72) / 0.28))
    if (burst) drawRaidCombatTexture(ctx, burst, bx, by, size * 1.5, size * 1.5, 0, true, fade * 0.4)
  }
}

// The time line belongs to the campaign clock. Nothing here can target the pilot.
export function drawSectorAction(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  side: boolean,
  stage: number,
  age: number,
  reduced: boolean,
) {
  if (stage === 13 || (stage === 1 && age < 25)) return
  const t = age - (stage === 1 ? 26 : stage % 2 ? 22 : 27)
  if (t < 0 || t >= 22) return
  const unit = Math.min(w, h),
    opacity = sat(t / 2) * sat((22 - t) / 3)
  const x = w * (stage % 2 ? 0.77 : 0.22),
    y = h * (0.035 + t * 0.017)
  const station = stage % 3 === 0,
    abandoned = stage === 11 || stage === 12
  ctx.save()
  ctx.globalAlpha *= opacity
  // Ring trusses sit on a tilted service plane. Missing spans expose a
  // derelict's central spine in the abandoned corridor.
  if (station || abandoned) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(0.38)
    ctx.scale(1, 0.45)
    const r = unit * 0.135
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24 + (reduced ? 0 : t * 0.019)
      if (abandoned && (i % 7 === 1 || i % 7 === 2)) continue
      ctx.strokeStyle = i % 3 ? '#314056' : '#6f7582'
      ctx.lineWidth = r * 0.13
      ctx.beginPath()
      ctx.arc(0, 0, r, a, a + 0.23)
      ctx.stroke()
      ctx.strokeStyle = abandoned ? '#c18149' : '#a3e2ff'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(0, 0, r * 1.05, a, a + 0.13)
      ctx.stroke()
      if (i % 4 === 0) {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
        ctx.strokeStyle = '#455867'
        ctx.stroke()
      }
    }
    ctx.restore()
    drawLiveHull(ctx, 'dreadnought', x, y, unit * 0.15, 0.15, 1, side, 'story:spire', { depth: 490 })
    if (abandoned) {
      for (let i = 0; i < 5; i++) {
        const a = i * 2.39
        ctx.save()
        ctx.translate(x + Math.sin(a) * unit * 0.18, y + Math.cos(a) * unit * 0.12)
        ctx.rotate(a)
        drawLiveHull(ctx, 'rocket', 0, 0, unit * 0.08, 0.19, 1, side, 'story:wreck' + i, {
          depth: 470,
          wear: { portLoss: 1, starboardLoss: 1, keelLoss: 0.92 },
        })
        ctx.restore()
      }
    }
  }
  const arrival = sat((t - 1) / 1.35),
    jump = Math.sin(arrival * Math.PI)
  const exitY = y + unit * (station ? 0.32 : 0.145)
  if (!reduced && !abandoned && jump > 0.001) {
    flare(ctx, COMBAT_TILE.shock, x, exitY, unit * 0.32, unit * 0.13, 0.22, jump * 0.92)
    flare(ctx, COMBAT_TILE.ionImpact, x, exitY, unit * 0.55, unit * 0.048, 0.22, jump)
  }
  if (!abandoned && arrival > 0) {
    const cy = exitY + unit * (1 - arrival) ** 3 * 0.68
    drawLiveHull(ctx, 'mesiahBlack', x, cy, unit * 0.245, 0.09, arrival, side, 'story:jump', {
      depth: 440,
      engineBoost: 0.6 * jump,
    })
    // Keep each side visually distinct using the same models as live combat.
    const escort = stage % 2 ? 'gatling' : 'rocket'
    const raider = stage % 2 ? 'fighterViolet' : 'fighterCinder'
    for (let j = 0; j < 6; j++) {
      const wing = j % 2 ? 1 : -1
      const rank = Math.floor(j / 2)
      const lane = x + wing * unit * (0.106 + 0.036 * rank)
      const offset = unit * (0.01 + 0.015 * Math.sin(j + t * 0.34))
      const gap = unit * (0.172 - 0.004 * t + 0.065 * rank)
      const size = unit * (j === 0 ? 0.079 : 0.055)
      for (let team = 0; team < 2; team++) {
        const hostile = team === 1
        const sign = hostile ? -1 : 1
        const i = j + 6 * team
        const ax = lane + sign * offset
        const ay = y + sign * gap
        // Only the lead pair attacks the station. The rest engage the escorts.
        const strike = station && hostile && rank === 0
        const tx = strike ? x : lane - sign * offset
        const ty = strike ? y : y - sign * gap
        const dx = tx - ax, dy = ty - ay
        ctx.save()
        ctx.translate(ax, ay)
        ctx.rotate(flightRotation(dx, dy, hostile))
        drawLiveHull(ctx, hostile ? raider : escort, 0, 0, size, 0.08, arrival, side, 'story:screen' + i, {
          depth: 500,
        })
        ctx.restore()
        if (reduced) continue
        const cycle = (t * 0.44 + i * 0.413) % 1
        if (cycle < 0.2) {
          traceBolt(ctx, hostile ? COMBAT_TILE.hotBolt : COMBAT_TILE.ionNeedle,
            ax, ay, dx, dy, size, cycle * 5, unit * 0.06, unit * 0.008, 0.62)
        } else if (cycle < 0.33) {
          pulse(ctx, tx, ty, unit * (strike ? 0.066 : 0.045), (cycle - 0.2) / 0.13)
        }
      }
    }
  }
  ctx.restore()
}

export function drawRescue(
  ctx: CanvasRenderingContext2D,
  r: Rescue,
  words: FlightCopy,
  w: number,
  h: number,
  side: boolean,
  reduced: boolean,
) {
  if (r.status === 'lost' || r.status === 'waiting') return
  const span = Math.min(w, h),
    x = (w * r.x) / 100,
    y = (h * r.y) / 100
  if (r.status !== 'sos') {
    const left = r.status === 'delivered' ? 3.1 - r.age : 2.5 - r.age + r.rescuedAt
    if (left > 0)
      tag(
        ctx,
        r.status === 'delivered' ? words.delivered : r.relayed && r.blocked !== undefined ? words.blocked : words.aboard,
        side ? w * 0.25 : w * 0.5,
        side ? h * 0.5 : h * 0.25,
        w,
        h,
        side,
        '#a4ffe4',
        sat(left * 2),
      )
    return
  }
  ctx.save()
  const t = r.age,
    fade = sat((5 - t) / 0.75)
  if (fade > 0) {
    const bx = w * (r.stage % 2 === 0 ? 0.24 : 0.76),
      by = h * (0.228 + 0.01 * t)
    ctx.save()
    ctx.translate(bx, by)
    ctx.rotate(0.7 + t * 0.09)
    drawLiveHull(ctx, 'rocket', 0, 0, span * 0.156, 0.16, fade, side, 'story:evac', {
      depth: 190,
      wear: { portLoss: 1, keelLoss: 0.85 },
    })
    ctx.restore()
    if (!reduced) {
      pulse(ctx, bx, by, span * 0.169, t / 1.16)
      pulse(ctx, bx + span * 0.024, by, span * 0.107, (t - 0.37) / 0.87)
    }
  }
  const s = Math.max(11, span * 0.034),
    f = reduced ? 0.5 : (t * 0.85) % 1
  ctx.translate(x, y)
  ctx.strokeStyle = '#80ffcf'
  ctx.lineWidth = 1.4
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.25
    ctx.beginPath()
    ctx.arc(0, 0, s * 1.25, a, a + 1.04)
    ctx.stroke()
  }
  ctx.globalAlpha = 0.6 * (1 - f)
  ctx.beginPath()
  ctx.arc(0, 0, s * (1.25 + f * 0.75), 0, tau)
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.rotate(-0.3)
  ctx.fillStyle = '#11273a'
  ctx.fillRect(-s * 0.43, -s * 0.7, s * 0.86, s * 1.4)
  ctx.fillStyle = '#c5d8e8'
  ctx.fillRect(-s * 0.32, -s * 0.59, s * 0.64, s * 1.18)
  ctx.fillStyle = '#126765'
  ctx.fillRect(-s * 0.26, -s * 0.45, s * 0.52, s * 0.44)
  ctx.fillStyle = '#e79e48'
  ctx.fillRect(-s * 0.36, s * 0.23, s * 0.72, s * 0.19)
  flare(ctx, COMBAT_TILE.ionImpact, 0, s * 0.64, s * 0.96, s * 0.85, 0, 0.7)
  ctx.restore()
  const objective = r.stage === 7 ? words.escort + ' · ' + Math.min(100, Math.floor((r.escort ?? 0) / 1.2 * 100)) + '%'
    : r.relayed ? words.block : words.sos
  if (r.relayed && r.supplyX !== undefined) {
    const supply = r.supplyX * w / 100
    ctx.save()
    ctx.strokeStyle = '#ffd276'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(supply,y,s * 1.15,0,tau)
    ctx.stroke()
    ctx.fillStyle = '#ffd276'
    ctx.fillRect(supply-s*.62,y-s*.13,s*1.24,s*.26)
    ctx.fillRect(supply-s*.13,y-s*.62,s*.26,s*1.24)
    ctx.restore()
    tag(ctx, words.supply, side ? supply+2.6*s : supply, side ? y : y-s*2, w,h,side,'#ffd276',.96)
  }
  if (t < 4.8 || t > 7 || r.stage === 7 || r.stage === 12)
    tag(ctx, objective, side ? x + (x < 88 ? 2.6 : -2.15) * s : x, side ? y : y - s * 2, w, h, side, '#86ffda', 0.91)
}

export function drawResponse(
  ctx: CanvasRenderingContext2D,
  enemies: readonly Enemy[],
  w: number,
  h: number,
  reduced: boolean,
  chase?: import('./chaseView').ChaseView,
) {
  let marks = 0
  for (const e of enemies) {
    if (e.hp <= 0 || (!e.scorch && e.repairTarget == null && !e.retreating && !e.ambush)) continue
    const x = (e.x * w) / 100,
      y = (e.y * h) / 100
    if (e.repairTarget != null) {
      const a = enemies.find((ally) => ally.id === e.repairTarget && ally.hp > 0)
      if (a) {
        const dx = ((a.x - e.x) * w) / 100,
          dy = ((a.y - e.y) * h) / 100
        ctx.save()
        ctx.strokeStyle = '#84ffd6'
        ctx.globalAlpha = 0.7
        ctx.setLineDash([4, 3])
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + dx, y + dy)
        ctx.stroke()
        ctx.restore()
        const glow = 19 * (chase?.effectScale(a) ?? 1)
        flare(ctx, COMBAT_TILE.charge, x + dx, y + dy, glow, glow, 0, 0.67)
      }
    }
    if (e.ambush || e.retreating) drawBossFx(ctx, BOSS_FX.aim, x, y, 24, 24, 0.53)
    if (e.scorch && !e.isBoss && !e.isMiniBoss && !e.bossKind && marks++ < 14) {
      const lateral = chase ? h * chase.laneWidth / chase.depthOf(e) : w / 100
      const sx = x + (e.scarX ?? 0) * lateral
      const sy = chase ? y : y + ((e.scarY ?? 0) * h) / 100
      const s = Math.max(8, Math.min(w, h) * 0.033) * (chase?.effectScale(e) ?? 1)
      const heat = sat(e.scorch * 2.4)
      flare(ctx, COMBAT_TILE.fireImpact, sx, sy, s * heat, s * heat * 0.48, e.id, heat * 0.85)
      if (!reduced && heat > 0.25) flare(ctx, COMBAT_TILE.spark, sx, sy, s * 1.55, s * 0.15, 0.22, heat)
    }
  }
}

export function drawDodge(
  ctx: CanvasRenderingContext2D,
  p: Player,
  w: number,
  h: number,
  side: boolean,
  words: FlightCopy,
  reduced: boolean,
) {
  if (!p.dodge || p.hp <= 0) return
  const t = 1 - p.dodge / 0.42,
    x = (p.x * w) / 100,
    y = (p.y * h) / 100,
    s = Math.min(w, h) * 0.067
  if (!reduced)
    flare(ctx, COMBAT_TILE.ionNeedle, x + s * (p.dodgeSide ?? 1), y + t * s, s * 2.7, s * 0.15, Math.PI / 2, 1 - t)
  tag(ctx, words.pass, side ? x + s : x, side ? y : y + s * 1.5, w, h, side, '#a7f4ff', 1 - t * t)
}

export function drawCapitalBreak(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  age: number,
  finale: number,
  seed: number,
) {
  const t = age - finale
  if (t < -0.32 || t > 1.55) return
  for (let i = 0; i < 5; i++) {
    const a = seed + i * 2.4
    pulse(
      ctx,
      x + Math.sin(a) * size * 0.28,
      y + Math.cos(a) * size * 0.19,
      size * (0.32 + i * 0.041),
      (t + 0.3 - i * 0.19) / 0.62,
    )
  }
  if (t > 0 && t < 0.86) {
    const k = t / 0.86
    flare(ctx, COMBAT_TILE.shock, x, y, size * (0.3 + 1.95 * k), size * (0.21 + k), 0.25, (1 - k) * 0.85)
    flare(ctx, COMBAT_TILE.ionImpact, x, y, size * 2.15, size * 0.13, 0.25, (1 - k) ** 3)
  }
}
