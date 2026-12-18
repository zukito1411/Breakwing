import type { ChaseView } from './chaseView'
import { contacts, LAND, RETURN, type Duel } from './duel'

// A short contact trail on the impact plane. The blades and Fatum-01 are
// physical parts of the rig. Only trace a small proxy during WebGL recovery.
export function drawJusticeFx(ctx:CanvasRenderingContext2D,d:Duel,view:ChaseView|undefined,
  w:number,h:number,ox:number,oy:number,fallback:boolean,reduced:boolean){
  const f=d.flight, c=d.cut
  if(!c && !(f && fallback))return
  const scale=Math.min(w,h)/480
  ctx.save()
  if(f && fallback){
    const u=Math.min(1,f.age/.42,(LAND-f.age)/(LAND-RETURN))
    const x=ox+((view?view.xAt(f.px,f.py):f.px)*w*.01-ox)*u
    const y=oy+((view?view.yAt(f.py,f.altitude):f.py)*h*.01-oy)*u
    const tx=(view?view.xAt(f.x,f.y):f.x)*w*.01,ty=(view?view.yAt(f.y,f.lift):f.y)*h*.01
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(Math.atan2(ty-y,tx-x)+Math.PI*.5)
    ctx.scale(scale,scale)
    for(const side of [-1,1]){
      ctx.scale(side,1)
      ctx.beginPath()
      ctx.moveTo(0,-10);ctx.lineTo(32,4);ctx.lineTo(7,8);ctx.lineTo(0,6)
      ctx.fillStyle='#a9144a';ctx.fill()
      ctx.strokeStyle='#ffc8dc';ctx.lineWidth=1;ctx.stroke()
      ctx.fillStyle='#eee';ctx.fillRect(3,-14,2,14)
      if(f.flash){
        ctx.strokeStyle='#6cffcb';ctx.lineWidth=2.5;ctx.beginPath()
        ctx.moveTo(4,-14);ctx.lineTo(0,-Math.hypot(tx-x,ty-y)/scale);ctx.stroke()
      }
      ctx.scale(side,1)
    }
    ctx.restore()
  }
  if(c && c.id>=0){
    const x=(view?view.xAt(c.x,c.y):c.x)*w*.01, y=(view?view.yAt(c.y,c.lift):c.y)*h*.01
    const last=c.burst?contacts[Math.max(0,c.hits-1)]:.19
    const t=Math.max(0,Math.min(1,(c.age-last+.035)/.23))
    ctx.translate(x,y)
    ctx.scale(scale,scale)
    ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha*=Math.sin(t*Math.PI)
    const end=c.burst && c.hits===contacts.length
    const length=(end?119:c.burst?82:50)*(reduced?1:.66+t*.66)
    for(let i=0;i<(end?2:1);i++){
      ctx.rotate(i===0?(c.hits+c.move)%2===0?.68:-.68:1.46)
      for(const [thickness,color] of [[13,'#f0206734'],[5,'#fe318aaa'],[1.45,'#ffeffc']] as const){
        ctx.fillStyle=color
        ctx.beginPath()
        ctx.moveTo(-length,12);ctx.quadraticCurveTo(0,-12-thickness,length,10)
        ctx.quadraticCurveTo(0,-12+thickness,-length,12);ctx.fill()
      }
    }
  }
  ctx.restore()
}
