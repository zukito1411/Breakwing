import { raiserBurstContacts } from './raiserTransAm'
import type { ChaseView } from './chaseView'
import { contacts, LAND, RETURN, type Duel } from './duel'

// A short contact trail on the impact plane. The blades and Fatum-01 are
// physical parts of the rig. Only trace a small proxy during WebGL recovery.
export function drawJusticeFx(ctx:CanvasRenderingContext2D,d:Duel,view:ChaseView|undefined,
  w:number,h:number,ox:number,oy:number,fallback:boolean,reduced:boolean){
  const f=d.flight, c=d.cut, gn=d.blade!==undefined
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
  if(c && c.id>=0 && c.hits){
    const x=(view?view.xAt(c.x,c.y):c.x)*w*.01, y=(view?view.yAt(c.y,c.lift):c.y)*h*.01
    const beats=gn?raiserBurstContacts:contacts
    const last=c.burst?beats[c.hits-1]:.19
    const t=Math.min(1,Math.max(0,(c.age-last)/(gn&&c.burst?.19:.26)))
    if(t<1){
      // The rig draws each moving edge. Put a brief, expanding contact
      // flash on the struck surface, only after the damage tick.
      const end=c.burst && c.hits===beats.length, kick=!gn && (c.burst?c.hits-1:c.move)===2
      const radius=(end?65:kick?42:c.burst?33:19)*scale
      ctx.translate(x,y)
      ctx.globalCompositeOperation='lighter'
      ctx.globalAlpha*=(1-t)*(1-t)*(reduced?.4:1)
      const hot=ctx.createRadialGradient(0,0,0,0,0,radius)
      hot.addColorStop(0,'#fff6ff')
      hot.addColorStop(.13,gn?'#baffee':'#ffc2e4')
      hot.addColorStop(.32,gn?'#1afca9aa':'#ff3268a8')
      hot.addColorStop(1,gn?'#01bd8200':'#d1055500')
      ctx.fillStyle=hot
      ctx.fillRect(-radius,-radius,2*radius,2*radius)
      ctx.rotate(kick?-.18:(c.hits+c.move)%2?.71:-.82)
      if(!reduced){
        const r=radius*(.38+2.08*(1-(1-t)**3))
        ctx.strokeStyle=gn?'#7affe58c':'#ff7ab18c'
        ctx.lineWidth=scale*(end?3:1.38)*(1-t)
        ctx.beginPath()
        ctx.ellipse(0,0,r,r*(end?.92:.47),.26,0,Math.PI*2)
        ctx.stroke()
      }
      for(let i=0;i<(end?2:1);i++){
        if(i)ctx.rotate(1.48)
        const l=radius*(reduced?1.3:1.45+2.45*t)
        ctx.fillStyle=gn?'#e4fffb':'#ffecfb'
        ctx.beginPath()
        ctx.moveTo(-l,0);ctx.lineTo(0,-2.51*scale);ctx.lineTo(l,0);ctx.lineTo(0,2.51*scale)
        ctx.fill()
      }
    }
  }
  ctx.restore()
}
