import { RIVAL_RADIUS } from './rivals'
import type { Enemy, RivalStrike } from './types'
import type { ChaseView } from './chaseView'
import { SHIP_OPTIONS } from './constants'
import { getRaidGundamName } from './state'

export function rivalName(model: string) {
  const key = model === 'mesiahBlack' ? 'mesiah' : model
  return SHIP_OPTIONS.find(ship => ship.key === key)?.name ?? getRaidGundamName(model)
}

// A compact plate attached to the hostile actor, including in chase view.
// The playfield itself rotates on a landscape phone, the callsign stays level.
export function drawRivalPlate(ctx: CanvasRenderingContext2D, enemy: Enemy, x: number, y: number,
  size: number, width: number, height: number, landscape: boolean) {
  if (!enemy.rival || enemy.hp <= 0) return
  ctx.save()
  const w = landscape ? height : width, h = landscape ? width : height
  if (landscape) {
    ctx.translate(0, height)
    ctx.rotate(-Math.PI / 2)
    ;[x,y] = [height - y,x]
  }
  const unit = Math.min(1.4, Math.max(.87, Math.min(w,h) / 420))
  const half = Math.min(88 * unit, (w - 18) / 2)
  const offset = Math.min(size * .48, h * .23)
  const center = Math.max(half + 6, Math.min(w - half - 6, x))
  const top = Math.max(8, Math.min(h - 31 * unit, y < offset + 54 * unit ? y + offset : y - offset - 24 * unit))
  ctx.translate(Math.round(center), Math.round(top))
  ctx.scale(unit, unit)
  const a = half / unit
  ctx.fillStyle = 'rgba(12,9,20,.92)'
  ctx.strokeStyle = '#ff615e'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-a, 0)
  ctx.lineTo(a, 0)
  ctx.lineTo(a - 7, 22)
  ctx.lineTo(7, 22)
  ctx.lineTo(0, 26)
  ctx.lineTo(-7, 22)
  ctx.lineTo(-a + 7, 22)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.font = 'bold 10px system-ui,sans-serif'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#ff7977'
  ctx.fillText('RIVAL', -a + 8, 8)
  ctx.fillStyle = '#fff5ea'
  ctx.fillText(rivalName(enemy.rival).toUpperCase(), -a + 46, 8, 2 * a - 54)
  ctx.fillStyle = '#552134'
  ctx.fillRect(-a + 9, 15, 2 * a - 18, 4)
  ctx.fillStyle = enemy.shieldTime > 0 ? '#87f2ff' : '#ff435c'
  ctx.fillRect(-a + 9, 15, (2 * a - 18) * Math.min(1, enemy.hp / enemy.maxHp), 4)
  ctx.restore()
}

// Sample the damage boundary in world space. In chase the camera can
// move independently of a locked attack, especially on a climb or dive.
export function drawRivalMark(ctx: CanvasRenderingContext2D, mark: RivalStrike,
  width: number, height: number, chase?: ChaseView) {
  const t = Math.min(1, mark.age / mark.warning)
  const after = mark.age - mark.warning
  if (after >= .2) return
  const arc = (radius: number, fraction: number) => {
    ctx.beginPath()
    const segments = Math.max(1, Math.ceil(fraction * 56))
    for (let i = 0; i <= segments; i++) {
      const angle = Math.PI * (2 * i / segments * fraction - .5)
      const x = mark.x + Math.cos(angle) * radius
      const dy = Math.sin(angle) * radius
      const y = mark.y + (mark.lift === undefined ? dy : 0)
      const px = chase ? chase.xAt(x, y) : x
      const py = chase ? chase.yAt(y, mark.lift === undefined ? 0 : mark.lift - dy * .32) : mark.y + dy
      ctx.lineTo(px * width / 100, py * height / 100)
    }
  }
  ctx.save()
  ctx.globalAlpha *= 1 - Math.max(0, after / .2)
  const weight = Math.max(1.7, Math.min(width, height) * .005)
  arc(RIVAL_RADIUS, 1)
  ctx.fillStyle = after >= 0 ? 'rgba(255,177,80,.55)' : 'rgba(255,38,61,.23)'
  ctx.fill()
  ctx.strokeStyle = '#330a20'
  ctx.lineWidth = weight * 2.5
  ctx.stroke()
  ctx.strokeStyle = '#ff354d'
  ctx.lineWidth = weight * 1.55
  ctx.stroke()
  arc(RIVAL_RADIUS, t)
  ctx.strokeStyle = '#fff0ad'
  ctx.lineWidth = weight
  ctx.stroke()
  arc(RIVAL_RADIUS * (1 - t), 1)
  ctx.strokeStyle = '#ffac54'
  ctx.lineWidth = weight * .76
  ctx.stroke()
  const x = (chase ? chase.xAt(mark.x, mark.y) : mark.x) * width / 100
  const y = (chase ? chase.yAt(mark.y, mark.lift) : mark.y) * height / 100
  // Three diamonds show how many hits are left, including this one.
  ctx.translate(x, y)
  for (let i = 0; i < 3; i++) {
    ctx.save()
    ctx.translate((i - 1) * weight * 5, 0)
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = i < mark.index ? '#701631' : '#fff7bf'
    ctx.strokeStyle = '#8c1420'
    ctx.fillRect(-weight * 1.4, -weight * 1.4, weight * 2.8, weight * 2.8)
    ctx.strokeRect(-weight * 1.4, -weight * 1.4, weight * 2.8, weight * 2.8)
    ctx.restore()
  }
  ctx.restore()
}
