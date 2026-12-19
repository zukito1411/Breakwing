import type { Vec } from './types'

const DEAD_ZONE = .1

/** The first contact sets neutral. Holding a direction keeps applying thrust
 * even when the browser has no new pointer events to deliver. */
export class ChaseTouchStick {
  private ring: HTMLDivElement | null = null
  private originX = 0
  private originY = 0
  private reach = 1
  private x = 0
  private y = 0
  private readonly target = { x: 0, y: 0 }

  get active() { return this.ring !== null }

  begin(ring: HTMLDivElement | null, bounds: DOMRect, x: number, y: number, swap = false, sensitivity = 100) {
    const left = x - bounds.left, top = y - bounds.top
    if (!ring || (swap ? left < bounds.width * .6 : left > bounds.width * .4) || top < bounds.height * .45) return false
    this.ring = ring
    this.originX = x
    this.originY = y
    this.x = this.y = 0
    ring.dataset.active = 'true'
    const radius = ring.offsetWidth / 2
    this.reach = Math.max(1, radius * .7 * 100 / sensitivity)
    // Keep the ring on screen, but measure from the actual thumb-down
    // position so a tap beside a screen edge never moves the ship.
    ring.style.left = Math.max(0, Math.min(bounds.width - 2 * radius, left - radius)) + 'px'
    ring.style.top = Math.min(bounds.height - 2 * radius, top - radius) + 'px'
    return true
  }

  move(x: number, y: number) {
    if (!this.ring) return
    const dx = x - this.originX, dy = y - this.originY
    const distance = Math.hypot(dx, dy)
    const travel = Math.min(1, distance / this.reach)
    const t = Math.max(0, (travel - DEAD_ZONE) / (1 - DEAD_ZONE))
    // Radial response for fine corrections and equal speed on diagonals.
    const gain = t * (.58 + .42 * t) / Math.max(1, distance)
    this.x = dx * gain
    this.y = dy * gain
    const offset = this.reach * travel / Math.max(1, distance)
    this.ring.style.setProperty('--stick-x', dx * offset + 'px')
    this.ring.style.setProperty('--stick-y', dy * offset + 'px')
  }

  // Use the same short lead as a controller stick, relative to the pilot's
  // current input coordinates (altitude in solo, shared plane in co-op).
  targetFor(pilot: Vec, lead: number) {
    this.target.x = Math.max(4, Math.min(96, pilot.x + this.x * lead))
    this.target.y = Math.max(13, Math.min(93, pilot.y + this.y * lead))
    return this.target
  }

  reset() {
    if (!this.ring) return
    delete this.ring.dataset.active
    this.ring.style.removeProperty('left')
    this.ring.style.removeProperty('top')
    this.ring.style.removeProperty('--stick-x')
    this.ring.style.removeProperty('--stick-y')
    this.x = this.y = 0
    this.ring = null
  }
}
