import type { ChaseView } from './chaseView'
import type { Reborns } from './reborns'

export function drawRebornsFx(ctx:CanvasRenderingContext2D,s:Reborns,chase:ChaseView|undefined,
  width:number,height:number,live:boolean,reduced:boolean){
  const px=(x:number,y:number)=>(chase?chase.xAt(x,y):x)*width/100
  const py=(y:number,z:number)=>(chase?chase.yAt(y,z):y)*height/100
  const unit=Math.max(.85,Math.min(width,height)/480)
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.lineCap='round'
  function ray(b:Reborns['pods'][number],size:number,tint:string,cable=false){
    const x=px(b.x,b.y),y=py(b.y,b.z),tx=px(b.tx,b.ty),ty=py(b.ty,b.tz)
    ctx.beginPath()
    ctx.moveTo(x,y)
    if(cable){
      for(let k=1;k<=12;k++){
        const u=k/12
        ctx.lineTo(x+(tx-x)*u+Math.sin(u*Math.PI)*unit*7,y+(ty-y)*u+(reduced?0:Math.sin(k*2+b.flash*44)*2))
      }
    }else ctx.lineTo(tx,ty)
    ctx.strokeStyle=tint
    ctx.globalAlpha=.24
    ctx.lineWidth=unit*size*3
    ctx.stroke()
    ctx.globalAlpha=.75
    ctx.lineWidth=unit*size
    ctx.stroke()
    ctx.strokeStyle='#fff3fd'
    ctx.lineWidth=unit*size*.43
    ctx.stroke()
  }
  for(let i=0;i<s.pods.length;i++){
    const b=s.pods[i]
    if(!b.out)continue
    if(!live){
      ctx.fillStyle='#ff2948'
      ctx.globalAlpha=b.out
      ctx.fillRect(px(b.x,b.y)-2,py(b.y,b.z)-3,4,9)
    }
    if(b.flash>0)ray(b,i<4?2.8:1.4,i>=8 && !s.burst?'#ffc746':'#ff2466')
  }
  if(s.cable)ray(s.cable,3,'#65abff',true)
  if(s.burst?.beam?.flash)ray(s.burst.beam,11,'#ff185a')
  ctx.restore()
}
