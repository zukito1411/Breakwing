import type { ChaseView } from './chaseView'
import type { Vec } from './types'
import { wingPoint, wingRadius, WING_BLAST_RADIUS, WING_BURST_SECONDS, WING_FLASH_SECONDS, WING_PULSE_SECONDS, WING_RAIL_OFFSET, type WingBeam, type WingRay } from './wingBeam'

// Like Mirage's columns, the core, edges and bloom are additive. Project
// the ends separately so the far end narrows toward the chase horizon.
export function drawWingBeam(ctx: CanvasRenderingContext2D, beam: WingBeam, ray: WingRay,
  chase: ChaseView | undefined, width: number, height: number, pilotX: number, pilotY: number,
  socket: (side: -1 | 1) => Vec | undefined, reduced: boolean) {
  const project = (p: Vec & {lift: number}) => ({
    x: (chase ? chase.xAt(p.x,p.y) : p.x) * width / 100,
    y: (chase ? chase.yAt(p.y,p.lift) : p.y) * height / 100,
  })
  const scale = (y: number) => chase ? height * chase.laneWidth / chase.range(y) : width / 100
  const { burst, age } = beam
  const flare = (p: Vec, size: number, alpha: number) => {
    const glow = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,size)
    glow.addColorStop(0,'#ffffff')
    glow.addColorStop(.17,burst ? '#fff5ae' : '#adfff8')
    glow.addColorStop(.44,'rgba(36,255,193,.6)')
    glow.addColorStop(1,'rgba(0,160,255,0)')
    ctx.globalAlpha = alpha
    ctx.fillStyle = glow
    ctx.fillRect(p.x-size,p.y-size,size*2,size*2)
  }
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  if (burst && age >= WING_BURST_SECONDS) {
    if (beam.impact) {
      const p = project(beam.impact)
      const t = Math.min(1,(age-WING_BURST_SECONDS)/WING_FLASH_SECONDS)
      const radius = Math.min(width*.31,Math.max(29,scale(beam.impact.y)*WING_BLAST_RADIUS))
      flare(p,radius*(.66+t),1-t)
      ctx.strokeStyle = '#cffff8'
      ctx.lineWidth = Math.max(1,radius*.052*(1-t))
      ctx.beginPath()
      ctx.arc(p.x,p.y,radius*(.2+.8*Math.sqrt(t)),0,Math.PI*2)
      ctx.stroke()
    }
    ctx.restore()
    return
  }
  const alpha = burst ? Math.min(1,.38+age*5) : Math.min(1,Math.max(0,(1-age/WING_PULSE_SECONDS)*1.7))
  const flicker = reduced ? 1 : 1+.05*Math.sin(age*48)+.036*Math.cos(age*90)
  const rail = (side: -1 | 1) => {
    const tip = socket(side)
    return {x: pilotX+(tip?.x ?? side*width*.018), y: pilotY+(tip?.y ?? -height*.055)}
  }
  const left = rail(-1), right = rail(1)
  const drawRay = (start: Vec, side: number) => {
    const far = wingPoint(ray,0)
    far.x += side*WING_RAIL_OFFSET
    const end = project(far)
    const dx = end.x-start.x, dy = end.y-start.y
    const length = Math.hypot(dx,dy)
    if (length < 1 || (!chase && dy >= 0)) return
    const radius = wingRadius(burst)*flicker
    const nearWidth = Math.min(radius*scale(ray.y),width*(burst ? .071 : .016))
    const farWidth = Math.max(burst ? 3 : 1, Math.min(nearWidth,radius*scale(far.y)))
    ctx.save()
    ctx.translate(start.x,start.y)
    ctx.rotate(Math.atan2(dy,dx))
    const band = (width: number, opacity: number, color: string) => {
      const a = nearWidth*width, b = farWidth*width
      ctx.fillStyle = color
      ctx.globalAlpha = opacity*alpha
      ctx.beginPath()
      ctx.moveTo(0,-a*.24)
      ctx.lineTo(length*.085,-a)
      ctx.lineTo(length,-b)
      ctx.lineTo(length,b)
      ctx.lineTo(length*.085,a)
      ctx.lineTo(0,a*.24)
      ctx.fill()
    }
    band(1.65,.13,'#0bb5ff')
    band(1.1,.27,'#00efbb')
    band(.88,.49,'#12ffbb')
    band(.51,.52,burst ? '#ffcd47' : '#72eaff')
    band(.26,.94,'#fffef3')
    if (!reduced) {
      ctx.strokeStyle = '#d4ffef'
      ctx.lineWidth = Math.max(1,nearWidth*.04)
      ctx.globalAlpha = alpha*.68
      ctx.beginPath()
      for (let i=0; i<8; i++) {
        const t = .1+.85*((age*1.85+i*.379)%1)
        const edge = (i%2 ? -1 : 1)*(.74+.23*Math.sin(i*3+age*12))
        ctx.moveTo(t*length,edge*(nearWidth+(farWidth-nearWidth)*t))
        ctx.lineTo((t+.05)*length,edge*(nearWidth+(farWidth-nearWidth)*(t+.05)))
      }
      ctx.stroke()
    }
    ctx.restore()
    flare(start,nearWidth*1.85,alpha)
  }
  if (burst) {
    drawRay({x:(left.x+right.x)*.5,y:(left.y+right.y)*.5},0)
    if (beam.impact) flare(project(beam.impact),Math.max(10,scale(beam.impact.y)*9),alpha*.85)
  } else {
    drawRay(left,-1)
    drawRay(right,1)
  }
  ctx.restore()
}
