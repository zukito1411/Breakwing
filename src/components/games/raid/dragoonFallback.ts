import type { ChaseView } from './chaseView'
import { BURST_PERIOD, HUNT_START, undocked, type DragoonSalvo } from './dragoons'

// The static backup suit has no joints. Keep its active attacks readable
// during WebGL context recovery using the same targets and pulse clock.
export function drawDragoonFallback(ctx:CanvasRenderingContext2D,s:DragoonSalvo,chase:ChaseView|undefined,
  width:number,height:number,ox:number,oy:number,reduced=false){
  const size=Math.min(width,height)/480
  if(s.burst){
    for(const [i,g] of s.burst.guns.entries()){
      if(!g.flash)continue
      const rifle=i<2, side=i%2===0?-1:1
      const tx=(chase?chase.xAt(g.tx,g.ty):g.tx)*width*.01
      const ty=(chase?chase.yAt(g.ty,g.tz):g.ty)*height*.01
      const x=ox+side*(rifle?16:7)*size,y=oy-(rifle?21:8)*size
      const length=Math.hypot(tx-x,ty-y)/size
      const time=reduced ? .13 : s.age-HUNT_START
      const color=rifle?'#ff1840':'#167cff'
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      ctx.globalAlpha*=Math.min(1,g.flash*15)
      ctx.translate(x,y)
      ctx.rotate(Math.atan2(ty-y,tx-x))
      ctx.scale(size,size)
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.lineTo(length,0)
      ctx.strokeStyle=color+'42'
      ctx.lineWidth=20
      ctx.stroke()
      ctx.strokeStyle=color+'d0'
      ctx.lineWidth=9
      ctx.stroke()
      ctx.strokeStyle=rifle?'#ffd6cd':'#ccf8ff'
      ctx.lineWidth=3
      ctx.stroke()
      for(const bank of [-1,1]){
        ctx.beginPath()
        for(let j=0;j<=44;j++){
          const u=j/44
          const bend=2.7*Math.sin(j*3.61+time*32+i)+1.7*Math.sin(j*1.24-time*24)
          ctx.lineTo(length*u,bank*(9+bend)*Math.min(1,7*u,7*(1-u)))
        }
        ctx.strokeStyle=rifle?'#ff694a':'#4edaff'
        ctx.lineWidth=1.35
        ctx.stroke()
      }
      for(const center of [0,length,length*(time/BURST_PERIOD%1)]){
        const glow=ctx.createRadialGradient(center,0,0,center,0,22)
        glow.addColorStop(0,'#ffffff')
        glow.addColorStop(.23,color+'cc')
        glow.addColorStop(1,color+'00')
        ctx.fillStyle=glow
        ctx.fillRect(center-22,-22,44,44)
      }
      ctx.restore()
    }
  }
  for(let i=0;i<s.pods.length;i++){
    const p=s.pods[i], u=undocked(s,i)
    if(u<=0)continue
    const x=ox+((chase?chase.xAt(p.x,p.y):p.x)*width*.01-ox)*u
    const y=oy+((chase?chase.yAt(p.y,p.lift):p.y)*height*.01-oy)*u
    const tx=(chase?chase.xAt(p.tx,p.ty):p.tx)*width*.01
    const ty=(chase?chase.yAt(p.ty,p.tz):p.ty)*height*.01
    ctx.save()
    ctx.globalAlpha*=u
    if(p.flash>0){
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(tx,ty)
      ctx.strokeStyle='#10ff864f'
      ctx.lineWidth=5*size
      ctx.stroke()
      ctx.strokeStyle='#baffcd'
      ctx.lineWidth=1.6*size
      ctx.stroke()
    }
    ctx.translate(x,y)
    ctx.rotate(Math.atan2(ty-y,tx-x))
    ctx.scale(size,size)
    ctx.fillStyle='#72dcff'
    ctx.beginPath()
    ctx.moveTo(-6,-1.4)
    ctx.lineTo(-15,0)
    ctx.lineTo(-6,1.4)
    ctx.fill()
    ctx.fillStyle='#1852e9'
    ctx.strokeStyle='#8ebdff'
    ctx.lineWidth=.8
    ctx.beginPath()
    ctx.moveTo(-6,-2.5)
    ctx.lineTo(11,0)
    ctx.lineTo(-6,2.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
}
