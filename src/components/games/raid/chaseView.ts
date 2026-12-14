import type { Vec } from './types'

const unit = (v: number) => Math.max(0, Math.min(1, v))
const signed = (v: number) => Math.max(-1, Math.min(1, v))
const ease = (t: number) => unit(t) ** 2 * (3 - 2 * unit(t))

// The campaign owns hit positions. Treat them as bearings through the lens,
// then intersect each ray with the appropriate plane in camera space. This
// leaves a projectile, its warning and its hit test on the same sight line.
export class ChaseView {
  private time = -1
  private run = -1
  private previousX = 50
  private previousY = 82
  private followX = 50
  private followY = 82
  pilotY = 82
  pan = 0
  tilt = 0
  turn = 0
  climb = 0
  distance = 0
  speed = 0
  fixed = false
  deck: number | undefined
  launch = 0
  reduced = false

  reset() { this.time = -1 }

  update(time: number, run: number, pilot: Vec, paused: boolean, reduced: boolean,
    shared: boolean, boost: number, launch?: number, approach?: number) {
    const deck = launch !== undefined || approach !== undefined
    const x = shared || deck ? 50 : pilot.x
    const y = shared || deck ? 82 : pilot.y
    const snap = this.time < 0 || run !== this.run || time < this.time || time - this.time > 350
    const dt = snap || paused ? 0 : Math.min(0.065, (time - this.time) / 1000)
    this.fixed = shared || deck
    this.reduced = reduced
    this.pilotY = Math.max(30, Math.min(93, y))
    if (snap || reduced || this.fixed) {
      this.followX = x
      this.followY = y
      this.turn = this.climb = 0
      if (run !== this.run) this.distance = 0
    } else if (dt > 0) {
      const blend = 1 - Math.exp(-dt * 6)
      const helm = 1 - Math.exp(-dt * 8)
      this.followX += (x - this.followX) * blend
      this.followY += (y - this.followY) * blend
      this.turn += (signed((x - this.previousX) / (dt * 45)) - this.turn) * helm
      this.climb += (signed((this.previousY - y) / (dt * 45)) - this.climb) * helm
    }
    this.time = time
    this.run = run
    this.previousX = x
    this.previousY = y
    this.pan = signed((this.followX - 50) / 46)
    this.tilt = signed((this.followY - 70) / 50)
    this.speed = reduced ? 0 : 0.17 + 0.12 * Math.max(0, boost)
    this.launch = launch === undefined ? 0 : unit(launch)
    this.deck = reduced ? undefined : approach !== undefined
      ? -7 * (1 - ease(approach)) : launch !== undefined && launch < 1
        ? 9.6 * this.launch ** 2 : undefined
    this.distance += dt * this.speed * (deck ? this.launch * 3 : 1)
  }

  // Off-axis lens follows the pilot without sliding their collision point.
  eyeX(width: number) { return width * (0.5 + 0.38 * this.pan) }
  eyeY(height: number) { return height * (0.48 + 0.28 * this.tilt) }
  range(y: number) {
    return 1 + Math.max(0, (this.pilotY - y) * 0.01) * 1.85
  }
  readonly fighterSize = 1.32
  fighterScale(y: number) {
    return this.fighterSize / this.range(y)
  }

  // Shielded fighters share the projected enemy mask with capital ships.
  fighterField(shield = 0, flash = 0) {
    return shield > 0 ? .74 + .26 * unit(flash/.18) : .86 * unit(flash/.34)
  }
  pitch(y: number) {
    // At the top of a climb keep the upper skin visible over the aft engines.
    return -1.43 + this.climb * 0.12 + Math.max(0, 0.6 - y) * 0.37
  }
  // Let the camera catch the flight as it leaves the catapult.
  launchY() { return 65 - 7 * ease(this.launch) + 24 * ease((this.launch - 0.67) / 0.33) }
}

export function chasePilotScale(width: number, height: number) {
  return Math.max(0.85, Math.min(2.65, Math.min(height * 0.37, width * 0.22) /
    (width < 860 ? 72 : width > 1100 ? 100 : 88)))
}

// A fine sight in the direction of automatic fire. It never locks an enemy,
// changes the shot origin, or obscures the ship at the upper flight limit.
export function drawFlightSight(ctx: CanvasRenderingContext2D, pilot: Vec, w: number, h: number,
  color: string) {
  if (pilot.y <= 36 || pilot.y > 97) return
  const size = Math.max(8, Math.min(14, h * 0.021))
  ctx.save()
  ctx.translate(w * pilot.x * 0.01, h * Math.min(0.42, pilot.y * 0.01 - 0.24))
  ctx.globalAlpha = unit((pilot.y - 36) / 11) * 0.76
  ctx.strokeStyle = color
  ctx.lineWidth = 1.25
  ctx.beginPath()
  for (let i=0; i<4; i++) {
    const a = Math.PI * i / 2
    ctx.moveTo(Math.cos(a) * size * 0.68, Math.sin(a) * size * 0.68)
    ctx.lineTo(Math.cos(a) * size * 1.42, Math.sin(a) * size * 1.42)
    ctx.moveTo(Math.cos(a + 0.28) * size, Math.sin(a + 0.28) * size)
    ctx.arc(0, 0, size, a + 0.28, a + Math.PI/2 - 0.28)
  }
  ctx.stroke()
  ctx.fillStyle = '#eafcff'
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}
