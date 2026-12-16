import { excaliburArc, excaliburContact, excaliburGrowth, lashContact, sweepHalfTime } from './epyonMotion'
import type { Shot } from './types'
import { sampleWave, waveSegments, waveShape } from './epyonWave'
import type { ChaseView } from './chaseView'

// One continuous cutting edge, with energy peeling away behind it.
// Local -Y points downrange in both orientations. The simulated age
// keeps the wake in sync through pauses and different render rates.
export function drawEpyonWave(ctx: CanvasRenderingContext2D, shot: Shot, x: number, y: number, span: number, reduced: boolean, sideView: boolean) {
  const finisher = shot.angle === 0
  const age = shot.epyonAge ?? 0
  const shape = waveShape(shot,span,reduced,sideView)
  const drift = reduced ? 0 : age * 2.4
  ctx.save()
  // Keep the wrist angle as the edge travels downrange.
  ctx.translate(x, y - shape.offset)
  ctx.rotate(shape.angle)
  ctx.scale(shape.size, shape.height)
  ctx.globalCompositeOperation = 'lighter'

  // Reveal the advancing end of the crescent last, in swing order.
  if (age<.078 && !reduced) {
    ctx.beginPath()
    ctx.rect(shape.from,-1,shape.to-shape.from,2.6)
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

const ridge=new Float32Array((waveSegments+1)*3)

// Project before tapering the glow so even a distant vertical cut keeps
// sharp tips. Scratch space is shared by the sequential Canvas draws.
const maxTrace=40
const projected=new Float32Array(Math.max(waveSegments+1,maxTrace)*2)
const normals=new Float32Array(projected.length)
export function drawChaseWave(ctx:CanvasRenderingContext2D,view:ChaseView,shot:Shot,
  width:number,height:number,reduced:boolean) {
  const source=view.waveSources.get(shot)
  if(!source)return
  sampleWave(ridge,source,width,height,false,reduced,view.flight)
  const liftScale=view.flight.enabled ? 1 : view.laneWidth/.043
  for(let i=0;i<=waveSegments;i++){
    const station=ridge[3*i+1]
    projected[2*i]=view.xAt(ridge[3*i],station)*width*.01
    projected[2*i+1]=view.yAt(station,ridge[3*i+2]*liftScale)*height*.01
  }
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  drawEdge(ctx,waveSegments,.041)
  ctx.restore()
}

// One uninterrupted strip per glow layer. Stamping short strokes at each
// recorded tip would leave bright dots at high frame rates.
function drawEdge(ctx:CanvasRenderingContext2D,segments:number,spread:number) {
  if(segments<1)return
  // A fresh sweep has just two samples. Give it a center to taper from.
  if(segments===1){
    projected[4]=projected[2]
    projected[5]=projected[3]
    projected[2]=(projected[0]+projected[4])*.5
    projected[3]=(projected[1]+projected[5])*.5
    segments=2
  }
  const end=2*segments
  const span=Math.hypot(projected[end]-projected[0],projected[end+1]-projected[1])
  if(span<1)return
  for(let i=2;i<end;i+=2){
    const dx=projected[i+2]-projected[i-2],dy=projected[i+3]-projected[i-1]
    const taper=(1-(2*i/end-1)**2)/Math.max(.01,Math.hypot(dx,dy))
    normals[i]=-dy*taper
    normals[i+1]=dx*taper
  }
  normals[end]=normals[end+1]=0
  for(let layer=0;layer<widths.length;layer++){
    const radius=.56+Math.max(3,span*spread)*widths[layer]
    ctx.beginPath()
    ctx.moveTo(projected[0],projected[1])
    for(let n=2;n<2*end;n+=2){
      const i=n<=end ? n : 2*end-n
      const scale=n<=end ? -.56*radius : radius
      ctx.lineTo(projected[i]+normals[i]*scale,projected[i+1]+normals[i+1]*scale)
    }
    ctx.fillStyle=colors[layer]
    ctx.fill()
  }
}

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

type Blade = {key:object;x:number;y:number;tx:number;ty:number}
type Trace = Blade & {time:number}
const sweeps=new WeakMap<object,{width:number;height:number;path:Trace[]}>()

// Sweep the actual projected blade between poses. History belongs to this
// pilot's rig, and ages on the combat clock so a pause freezes the ribbon.
function drawSweep(ctx:CanvasRenderingContext2D,blade:Blade,age:number,reduced:boolean) {
  const t=age-excaliburContact
  const life=reduced?.095:.23
  if(t< -sweepHalfTime || t>sweepHalfTime+life){
    sweeps.delete(blade.key)
    return
  }
  const {width,height}=ctx.canvas
  let history=sweeps.get(blade.key)
  if(!history || history.width!==width || history.height!==height){
    history={width,height,path:[]}
    sweeps.set(blade.key,history)
  }
  const path=history.path
  const last=path[path.length-1]
  if(last && (last.time>t || t-last.time>life))path.length=0
  if(t<=sweepHalfTime){
    if(path.length && last.time===t)path.pop()
    path.push({...blade,time:t})
  }
  while(path.length>2 && (path[1].time<t-life || path.length>maxTrace))path.shift()
  if(path.length<2)return
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  projected[0]=path[0].tx
  projected[1]=path[0].ty
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    projected[2*i]=b.tx
    projected[2*i+1]=b.ty
    const heat=Math.max(0,1-(t-b.time)/life)
    if(!heat)continue
    // Translucent fan behind the moving hand. Its outer edge is the
    // path the tip actually took, including perspective foreshortening.
    ctx.globalAlpha=heat*(reduced?.11:.27)
    ctx.fillStyle='#24ff68'
    ctx.beginPath()
    ctx.moveTo(a.x,a.y)
    ctx.lineTo(a.tx,a.ty)
    ctx.lineTo(b.tx,b.ty)
    ctx.lineTo(b.x,b.y)
    ctx.fill()
  }
  ctx.globalAlpha=Math.max(0,1-(t-path[path.length-1].time)/life)*(reduced?.38:1)
  drawEdge(ctx,path.length-1,.082)
  ctx.restore()
}

// Extend the illuminated edge from the baked wrist when live hulls
// are disabled. The side and rear images have different grip positions.
export function drawEpyonCharge(ctx:CanvasRenderingContext2D,state:import('./epyon').EpyonState,
  x:number,y:number,size:number,side:boolean,reduced:boolean) {
  const age=state.excaliburAge
  const growth=excaliburGrowth(state.excaliburCharge,age)
  if(!growth || state.fold>=.5)return
  const hx=x+size*(side?.085:.13),hy=y-size*(side?.15:0)
  const rest=side?.82-Math.PI/2:.36
  let angle=rest
  if(age!==undefined){
    const arc=excaliburArc(age)
    const weight=Math.max(0,Math.min(1,(age-.12)/.4,(1.42-age)/.4))
    angle+=((side?-arc:arc)-Math.PI/2-rest)*weight
  }
  const length=(side?.46:.22)*(1+3.3*growth)
  if(age!==undefined)drawSweep(ctx,{key:state,x:hx,y:hy,
    tx:hx+Math.cos(angle)*size*length,ty:hy+Math.sin(angle)*size*length},age,reduced)
  ctx.save()
  ctx.translate(hx,hy)
  ctx.rotate(angle)
  ctx.scale(size,size)
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=Math.min(1,growth*6)
  for(let i=0;i<widths.length;i++){
    const r=widths[i]*(.052+.098*growth)
    ctx.fillStyle=colors[i]
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.lineTo(.11*length,-r)
    ctx.lineTo(length,0)
    ctx.lineTo(.11*length,r)
    ctx.fill()
  }
  ctx.restore()
}

export function drawExcalibur(ctx:CanvasRenderingContext2D,state:import('./epyon').EpyonState,
  x:number,y:number,w:number,h:number,held:number,reduced:boolean,side:boolean,blade?:Blade) {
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
    if(blade)drawSweep(ctx,blade,age,reduced)
  }
  ctx.restore()
}
