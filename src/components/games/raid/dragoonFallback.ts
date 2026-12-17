import type { ChaseView } from './chaseView'
import { undocked, type DragoonSalvo } from './dragoons'

// The static backup suit has no joints. Keep its active attacks readable
// during WebGL context recovery using the same targets and pulse clock.
export function drawDragoonFallback(ctx:CanvasRenderingContext2D,s:DragoonSalvo,chase:ChaseView|undefined,
  width:number,height:number,ox:number,oy:number){
  const size=Math.min(width,height)/480
  for(let i=0;i<s.pods.length;i++){
    const p=s.pods[i], u=undocked(s.age,i)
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
