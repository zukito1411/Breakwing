import type { Shot } from './types'

// A tapered crescent retains its edge at oblique angles and at chase range.
// Its four contours share a center and need no offscreen buffers or filters.
export function drawEpyonWave(ctx:CanvasRenderingContext2D,shot:Shot,x:number,y:number,span:number){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(shot.angle??0)
  ctx.scale(span,span)
  ctx.globalCompositeOperation='lighter'
  for(let layer=0;layer<4;layer++){
    const t=layer===0?.52:layer===1?.29:layer===2?.145:.052
    ctx.fillStyle=layer===0?'rgba(12,255,80,.14)':layer===1?'rgba(31,255,45,.36)':layer===2?'#17ec55':'#e0ffbb'
    ctx.beginPath()
    ctx.moveTo(-1,.42)
    ctx.quadraticCurveTo(0,-.66-t*.29,1,.42)
    ctx.quadraticCurveTo(0,-.66+t,-1,.42)
    ctx.fill()
  }
  ctx.restore()
}

// Software fallback for devices without the live Three rig.
export function drawEpyonLash(ctx:CanvasRenderingContext2D,s:{phase:number;move:number;fold:number},x:number,y:number,tx:number,ty:number,size:number){
  const reach=Math.min(1,(s.phase-.17)/.37,(.98-s.phase)/.39)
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
