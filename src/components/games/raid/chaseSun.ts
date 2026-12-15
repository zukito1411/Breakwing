import { Container, Sprite, Texture } from 'pixi.js'
import type { ChaseView } from './chaseView'

// A single distant bearing feeds the photosphere, key light and lens. Shift
// the gate with attitude, never with the screen position of the player.
export function sunBearing(out:{x:number; y:number}, view:ChaseView, width:number, height:number,
  stage:number, side:number, elevation:number) {
  const latitude = .20 + .065*Math.sin(stage*2.41) + (elevation+.4)*.22
  const azimuth = .234 + .096*Math.cos(stage*1.63)
  out.x=width*(.5+Math.sign(side)*azimuth+view.skyX)
  out.y=height*(latitude+view.skyY)
}

function plate(size:number, paint:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  if (!ctx) return Texture.EMPTY
  ctx.translate(size/2,size/2)
  ctx.scale(size/2,size/2)
  paint(ctx)
  return Texture.from(canvas)
}

// Bake the diffraction spikes and corona at admission. During play only
// sprite transforms and exposure change. No screen copy or blur pass.
function bakeSun(ctx:CanvasRenderingContext2D) {
  const fire=ctx.createRadialGradient(0,0,0,0,0,1)
  fire.addColorStop(0,'#fff')
  fire.addColorStop(.034,'#fffdeb')
  fire.addColorStop(.045,'#ffe3a8')
  fire.addColorStop(.073,'rgba(255,182,98,.88)')
  fire.addColorStop(.13,'rgba(255,146,75,.48)')
  fire.addColorStop(.29,'rgba(255,119,50,.21)')
  fire.addColorStop(.58,'rgba(255,98,26,.07)')
  fire.addColorStop(1,'rgba(255,89,16,0)')
  ctx.fillStyle=fire
  ctx.fillRect(-1,-1,2,2)
  ctx.globalCompositeOperation='lighter'
  const ray=ctx.createLinearGradient(0,0,1,0)
  ray.addColorStop(0,'#fff7d5')
  ray.addColorStop(.24,'rgba(255,208,151,.58)')
  ray.addColorStop(1,'rgba(255,164,105,0)')
  ctx.fillStyle=ray
  for (let i=0;i<54;i++) {
    ctx.save()
    const strong=i<6
    ctx.rotate(strong ? i*Math.PI/3-.13 : i*2.399963)
    const length=strong ? .99 : .24+.26*(1+Math.sin(i*13.7))
    ctx.scale(length,1)
    const width=strong ? .024 : .014+.012*Math.cos(i*5.3)
    for (let k=1;k<=4;k++) {
      ctx.globalAlpha=(strong ? .21 : .069)*k*.34
      ctx.beginPath()
      ctx.moveTo(0,-width/k); ctx.lineTo(1,0); ctx.lineTo(0,width/k)
      ctx.fill()
    }
    ctx.restore()
  }
}

function bakeAperture(ctx:CanvasRenderingContext2D) {
  const ghost=ctx.createRadialGradient(0,0,0,0,0,1)
  ghost.addColorStop(0,'rgba(255,255,255,.25)')
  ghost.addColorStop(.67,'rgba(255,255,255,.48)')
  ghost.addColorStop(1,'#fff')
  ctx.fillStyle=ghost
  ctx.strokeStyle='#fff'
  ctx.lineWidth=.025
  ctx.beginPath()
  for(let i=0;i<6;i++) ctx.lineTo(.95*Math.cos(i*Math.PI/3),.95*Math.sin(i*Math.PI/3))
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}

// Distance along the optical axis, diameter in viewport heights, intensity, tint.
const elements=[
  [.34,.024,.46,0xffb577],[.48,.066,.18,0xeb7845],[.67,.019,.38,0x75eaff],
  [1.21,.044,.2,0x79e8c4],[1.43,.096,.14,0x45cfff],[1.51,.037,.24,0x75eeed],
  [1.78,.18,.093,0x8990ff],[2.19,.29,.068,0xff734b],
] as const

export class ChaseSun {
  readonly ghosts=new Container()
  readonly disc=new Sprite(Texture.EMPTY)
  private readonly optics=elements.map(()=>new Sprite(Texture.EMPTY))
  private aperture=Texture.EMPTY
  prepare(sky:Container,scene:Container) {
    this.disc.texture=plate(512,bakeSun)
    this.aperture=plate(96,bakeAperture)
    this.disc.anchor.set(.5)
    this.disc.blendMode='add'
    this.disc.visible=this.ghosts.visible=false
    sky.addChild(this.disc)
    scene.addChild(this.ghosts)
    for(let i=0;i<this.optics.length;i++){
      const sprite=this.optics[i]
      sprite.texture=this.aperture
      sprite.tint=elements[i][3]
      sprite.anchor.set(.5)
      sprite.blendMode='add'
      this.ghosts.addChild(sprite)
    }
    return [this.disc.texture,this.aperture]
  }

  draw(view:ChaseView,w:number,h:number,x:number,y:number,gain:number,low:boolean) {
    this.disc.visible=gain>.003
    this.ghosts.visible=false
    if(!this.disc.visible)return
    this.disc.position.set(x,y)
    this.disc.width=this.disc.height=h*1.12
    this.disc.alpha=gain
    const dx=w*.5-x,dy=h*.5-y
    const alignment=Math.max(0,1-(dx*dx+dy*dy)/(h*h*1.12))
    const intensity=gain*alignment*alignment*(view.reduced ? .32 : 1)
    if(intensity<.014)return
    this.ghosts.visible=true
    this.ghosts.alpha=intensity
    for(let i=0;i<this.optics.length;i++) {
      const ghost=this.optics[i]
      ghost.visible=!low || i<5
      const [along,size,alpha]=elements[i]
      ghost.position.set(x+dx*along,y+dy*along)
      ghost.width=ghost.height=h*size
      ghost.rotation=.21-.06*view.turn
      ghost.alpha=alpha
    }
  }

  dispose() {
    if(this.disc.texture!==Texture.EMPTY)this.disc.texture.destroy(true)
    if(this.aperture!==Texture.EMPTY)this.aperture.destroy(true)
  }
}
