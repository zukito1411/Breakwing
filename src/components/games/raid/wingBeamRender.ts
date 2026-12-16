import type { ChaseView } from './chaseView'
import type { Vec } from './types'
import { wingPoint, WING_BEAM_RADIUS, WING_BLAST_RADIUS, WING_BURST_SECONDS, WING_FLASH_SECONDS, type WingBeam, type WingRay } from './wingBeam'

// Canvas fallback while the live rig or WebGL renderer is unavailable.
export function drawWingBeam(ctx: CanvasRenderingContext2D, beam: WingBeam, ray: WingRay,
  chase: ChaseView | undefined, width: number, height: number, pilotX: number, pilotY: number,
  socket: (side: -1 | 1) => Vec | undefined, reduced: boolean) {
  const project = (p: Vec & {lift: number}) => ({
    x: (chase ? chase.xAt(p.x,p.y) : p.x) * width / 100,
    y: (chase ? chase.yAt(p.y,p.lift) : p.y) * height / 100,
  })
  const scale = (y: number) => chase ? height * chase.laneWidth / chase.range(y) : width / 100
  const { age } = beam
  const flare = (p: Vec, size: number, alpha: number) => {
    const glow = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,size)
    glow.addColorStop(0,'#ffffff')
    glow.addColorStop(.17,'#fff5ae')
    glow.addColorStop(.44,'rgba(36,255,193,.6)')
    glow.addColorStop(1,'rgba(0,160,255,0)')
    ctx.globalAlpha = alpha
    ctx.fillStyle = glow
    ctx.fillRect(p.x-size,p.y-size,size*2,size*2)
  }
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  if (age >= WING_BURST_SECONDS) {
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
  const alpha = Math.min(1,.38+age*5)
  const left = socket(-1), right = socket(1)
  const start = {
    x: pilotX+((left?.x ?? 0)+(right?.x ?? 0))*.5,
    y: pilotY+((left?.y ?? -height*.055)+(right?.y ?? -height*.055))*.5,
  }
  const end = project(wingPoint(ray,0))
  const dx = end.x-start.x, dy = end.y-start.y
  const length = Math.hypot(dx,dy)
  if (length > 1 && (chase || dy < 0)) {
    const radius = Math.min(WING_BEAM_RADIUS*scale(ray.y),width*.075,height*(chase ? .055 : .115))
    const far = Math.min(radius,WING_BEAM_RADIUS*scale(0))
    ctx.save()
    ctx.translate(start.x,start.y)
    ctx.rotate(Math.atan2(dy,dx))
    ctx.globalAlpha = alpha
    const light = ctx.createLinearGradient(0,-radius*1.7,0,radius*1.7)
    for (const side of [-1,1]) {
      light.addColorStop(.5+side*.5,'rgba(5,121,255,0)')
      light.addColorStop(.5+side*.27,'rgba(0,200,255,.25)')
      light.addColorStop(.5+side*.14,'#21ffd4')
      light.addColorStop(.5+side*.053,'#ffffef')
    }
    ctx.fillStyle = light
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.lineTo(length*.1,-radius*1.7)
    ctx.lineTo(length,-far*1.7)
    ctx.lineTo(length,far*1.7)
    ctx.lineTo(length*.1,radius*1.7)
    ctx.fill()
    ctx.strokeStyle = '#a4fff5'
    ctx.lineWidth = Math.max(1,radius*.046)
    ctx.globalAlpha = alpha*.75
    for (const side of [-1,1]) {
      ctx.beginPath()
      for (let i=0;i<=42;i++) {
        const v=i/42
        const t=reduced ? 0 : age*14
        const edge=.87+.16*Math.sin(v*26-t)+.093*Math.sin(v*89+t*2)
        ctx.lineTo(v*length,side*edge*(radius+(far-radius)*v)*Math.min(1,v*10))
      }
      ctx.stroke()
    }
    ctx.restore()
    flare(start,radius*1.85,alpha)
    if (beam.impact) flare(project(beam.impact),Math.max(10,scale(beam.impact.y)*9),alpha*.85)
  }
  ctx.restore()
}
