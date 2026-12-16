import { excaliburContact, lashContact } from './epyonMotion'
import type { Shot } from './types'

// One continuous cutting edge, with energy peeling away behind it.
// Local -Y points downrange in both orientations. The simulated age
// keeps the wake in sync through pauses and different render rates.
export function drawEpyonWave(ctx: CanvasRenderingContext2D, shot: Shot, x: number, y: number, span: number, reduced: boolean, sideView: boolean) {
  const finisher = shot.angle === 0
  const age = shot.epyonAge ?? 0
  const ramp = reduced ? 1 : 1 - Math.max(0, 1 - age / .135) ** 2
  const drift = reduced ? 0 : age * 2.4
  const size = span * (.46 + .54 * ramp)
  ctx.save()
  // Launch on the tangent of the wrist arc. Both tips trail the hot
  // edge as it straightens into the lane, even in the rotated side view.
  const lean = reduced ? 0 : Math.max(0, 1 - age / .26)
  ctx.translate(x, y - span*(sideView?.71:.46)*(1-ramp))
  ctx.rotate((shot.angle ?? 0) * (.18 + .82 * lean*lean))
  ctx.scale(size, size * (finisher ? .88 : 1))
  ctx.globalCompositeOperation = 'lighter'

  // Reveal the advancing end of the crescent last, in swing order.
  if (age<.078 && !reduced) {
    const across = age/.078
    const start = sideView && (shot.angle ?? 0)<=0 ? -1.3 : .45-1.75*across
    ctx.beginPath()
    ctx.rect(start,-1,.85+1.75*across,2.6)
    ctx.clip()
  }
  // Draw the soft penumbra first. The narrow hot ridge leads the much
  // broader translucent wake, so the center of the hit stays legible.
  for (let layer = 0; layer < 7; layer++) {
    const w = widths[layer], extent = 1 + .16*w
    ctx.fillStyle = colors[layer]
    ctx.beginPath()
    ctx.moveTo(-extent,.50)
    ctx.quadraticCurveTo(0,-.84 - w*.34,extent,.50)
    ctx.quadraticCurveTo(0,-.84 + w*.98,-extent,.50)
    ctx.fill()
  }

  // Fine streamers shear off the edge along the local arc tangent.
  const count = finisher ? 19 : 13
  for (let i=0; i<count; i++) {
    const u = (i * .618034 + drift) % 1
    const side = i%2 ? -1 : 1
    const px = side*(.07+.82*((i*.754878)%1))
    const py = -.15 + .67*px*px
    const len = (.09+.33*u)*(1-.38*Math.abs(px))
    const flare = .014*(1-u)
    const dx = px*len*.54
    ctx.fillStyle = i%3 ? 'rgba(50,255,75,.49)' : 'rgba(199,255,50,.7)'
    ctx.beginPath()
    ctx.moveTo(px-flare,py+u*.09)
    ctx.quadraticCurveTo(px-dx*.8,py+len*.23,px-dx,py+len)
    ctx.quadraticCurveTo(px-dx*.6,py+len*.23,px+flare,py+u*.09)
    ctx.fill()
    if (reduced) continue
    const sx = px+dx*.37, sy = py+len+.15*u
    ctx.fillStyle = i%2 ? '#c6ff7f' : '#31ff61'
    ctx.beginPath()
    ctx.moveTo(sx-.008,sy)
    ctx.lineTo(sx+.008,sy)
    ctx.lineTo(sx+px*.025,sy+.042*(1-u))
    ctx.fill()
  }
  for (const side of [-1,1]) {
    ctx.beginPath()
    ctx.moveTo(side*1.09,.47)
    ctx.quadraticCurveTo(side*.64,-.14,side*.10,-.22)
    ctx.quadraticCurveTo(side*.63,-.11,side*1.09,.47)
    ctx.fillStyle = 'rgba(178,255,81,.75)'
    ctx.fill()
  }
  ctx.restore()
}
const widths = [.93,.66,.47,.34,.235,.142,.059]
const colors = [
  'rgba(16,250,100,.055)', 'rgba(10,250,45,.12)', 'rgba(12,255,61,.2)',
  'rgba(8,250,54,.32)', 'rgba(36,255,25,.55)', 'rgba(116,255,55,.78)', '#eaffcf',
]

// Software fallback for devices without the live Three rig.
export function drawEpyonLash(ctx:CanvasRenderingContext2D,s:{phase:number;move:number;fold:number},x:number,y:number,tx:number,ty:number,size:number){
  const reach=Math.min(1,(s.phase-.17)/(lashContact-.17),(.98-s.phase)/.39)
  if(reach<=0)return
  const cast=reach*reach*(3-2*reach)*Math.max(0,1-s.fold/.44)
  const arc=size*cast*(s.move===3?-.32:s.move===4?.29:-.11)
  ctx.save()
  let px=x,py=y
  for(let i=1;i<=16;i++){
    const u=i/16
    const nx=x+(tx-x)*cast*u+Math.sin(Math.PI*u)*arc,ny=y+(ty-y)*cast*u
    ctx.beginPath()
    ctx.moveTo(px,py)
    ctx.lineTo(nx,ny)
    ctx.strokeStyle='#253046'
    ctx.lineWidth=Math.max(1.5,size*(.039-u*.018))
    ctx.stroke()
    ctx.lineWidth*=.32
    ctx.strokeStyle=i%2===0?'#f04e50':'#9bb9dc'
    ctx.stroke()
    px=nx
    py=ny
  }
  ctx.restore()
}

// Paint the charge at the pilot, then let a narrow wake cross the arena.
// The blade itself is attached to the wrist in the live hull. The same
// wake also conveys the attack if the device falls back to sprite drawing.
export function drawExcalibur(ctx:CanvasRenderingContext2D,state:import('./epyon').EpyonState,
  x:number,y:number,w:number,h:number,held:number,reduced:boolean,side:boolean) {
  const age=state.excaliburAge
  if(!held && age===undefined)return
  ctx.save()
  const radius=Math.min(78,Math.max(32,Math.min(w,h)*.101))
  if(held && age===undefined) {
    ctx.translate(x,y)
    if(side)ctx.rotate(-Math.PI/2)
    const cooling=Math.ceil(state.excaliburCooldown??0)
    ctx.lineCap='round'
    ctx.beginPath()
    ctx.arc(0,0,radius,0,Math.PI*2)
    ctx.strokeStyle='rgba(5,18,28,.74)'
    ctx.lineWidth=6
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0,0,radius,-Math.PI/2,Math.PI*(held*2-.5))
    ctx.lineWidth=3.5
    ctx.strokeStyle=cooling?'#ffa942':'#8affae'
    ctx.stroke()
    ctx.textAlign='center'
    ctx.font='bold 11px system-ui'
    ctx.lineWidth=3
    ctx.strokeStyle='#071420'
    ctx.fillStyle='#f1fff1'
    const label='EXCALIBUR  '+(cooling?cooling+'s':Math.floor(held*100)+'%')
    ctx.strokeText(label,0,-radius-8)
    ctx.fillText(label,0,-radius-8)
  }
  if(age!==undefined){
    ctx.globalCompositeOperation='lighter'
    const t=age-excaliburContact
    const fade=Math.max(0,1-Math.abs(t)/.48)
    if(t<0 && !reduced){
      ctx.globalAlpha=fade
      for(let i=0;i<26;i++){
        const a=i*2.4+t*2, r=radius*(.3+((-t*2+i*.38)%1)*2)
        ctx.beginPath()
        ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
        ctx.lineTo(x+Math.cos(a)*r*.64,y+Math.sin(a)*r*.64)
        ctx.strokeStyle=i%2?'#56ff8e':'#cfff6c'
        ctx.lineWidth=1.6
        ctx.stroke()
      }
    }
    if(t>-.15 && t<.48){
      const u=Math.min(1,(t+.15)/.26)
      const span=Math.hypot(w,h)*.61
      ctx.translate(w*.5,h*.45)
      ctx.rotate(-.40)
      ctx.globalAlpha=fade*(reduced?.45:1)
      ctx.scale(span,span)
      if(!reduced){
        ctx.beginPath()
        ctx.rect(-1,-1,u*2,2)
        ctx.clip()
      }
      for(let i=0;i<7;i++){
        const thickness=widths[i]*(reduced?.04:.07+.12*fade)
        const bend=.18+(reduced?0:t*.45)
        ctx.beginPath()
        ctx.moveTo(-1,-bend)
        ctx.quadraticCurveTo(0,bend-thickness,1,-bend)
        ctx.quadraticCurveTo(0,bend+thickness*.44,-1,-bend)
        ctx.fillStyle=colors[i]
        ctx.fill()
      }
      if(!reduced)for(let i=0;i<32;i++){
        const px=((i*.618034)%1)*1.6-.8
        const py=-2*px*px*(.18+t*.45)
        const dy=(i%2?1:-1)*(.018+.17*Math.max(t,0))*(.3+(i*.37)%1)
        ctx.beginPath()
        ctx.moveTo(px,py)
        ctx.lineTo(px+dy*.7,py+dy)
        ctx.strokeStyle=i%3?'#60ff91':'#fff9ad'
        ctx.lineWidth=.002
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}
