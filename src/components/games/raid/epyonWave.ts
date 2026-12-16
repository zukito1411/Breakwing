import type { ChaseFlight } from './chaseFlight'
import type { Shot, Enemy } from './types'

// The artwork measures from the center to a tip, in pixels. Keep the
// wind-up, roll and finisher on the same clock as the collision curve.
export function waveSpan(shot:Shot, width:number, height:number) {
  return Math.min(width,height)*(shot.angle===0 ? .223 : .18)
}

export function waveShape(shot:Shot, span:number, reduced:boolean, side:boolean) {
  const age=shot.epyonAge ?? 0
  const ramp=reduced ? 1 : 1-Math.max(0,1-age/.135)**2
  const lean=reduced ? 0 : Math.max(0,1-age/.26)
  const size=span*(.46+.54*ramp)
  const reveal=reduced ? 1 : Math.min(1,age/.078)
  const from=side && (shot.angle??0)<=0 ? -1.3 : .45-1.75*reveal
  return {size, height:size*(shot.angle===0?.88:1), offset:span*(side?.71:.46)*(1-ramp),
    angle:(shot.angle??0)*(.18+.82*lean*lean), from, to:from+.85+1.75*reveal}
}

export const waveSegments=16

// Sample the luminous ridge, not the decorative wake. In chase the arc
// lies in the flight plane, with the tips trailing behind the center.
// Project these same points for drawing so altitude and range agree.
export function sampleWave(points:Float32Array,shot:Shot,width:number,height:number,side:boolean,reduced:boolean,flight?:ChaseFlight) {
  const span=flight ? waveSpan(shot,100,100) : waveSpan(shot,width,height)
  const shape=waveShape(shot,span,reduced,side)
  const cos=Math.cos(shape.angle), sin=Math.sin(shape.angle)
  const sx=flight ? 1 : 100/width
  const sy=flight ? .23 : 100/height
  const start=Math.max(-1,shape.from), end=Math.min(1,shape.to)
  for(let i=0;i<=waveSegments;i++){
    const u=start+(end-start)*i/waveSegments
    const x=u*shape.size, y=(.67*u*u-.17)*shape.height
    const station=shot.y+(x*sin+y*cos-shape.offset)*sy
    points[3*i]=shot.x+(x*cos-y*sin)*sx
    points[3*i+1]=station
    points[3*i+2]=flight ? flight.shotLift(shot,station) : 0
  }
}

// A wave is rare and spans several collision buckets. Sample its hot ridge
// once per tick and walk the enemy list once. Only the host needs the hit
// history, so it lives with the shot without entering co-op snapshots.
const waves=new WeakMap<Shot,Wave>()
class Wave {
  readonly struck=new Set<number>()
  readonly points=new Float32Array((waveSegments+1)*3)
  readonly previous=new Float32Array(this.points.length)
  ready=false
  thickness=0
  minY=0
  maxY=0
  hitX=0
  hitY=0
  hitLift=0

  update(shot:Shot,width:number,height:number,side:boolean,reduced:boolean,flight?:ChaseFlight) {
    this.thickness=shot.radius*.35
    if(this.ready)this.previous.set(this.points)
    sampleWave(this.points,shot,width,height,side,reduced,flight)
    if(!this.ready)this.previous.set(this.points)
    this.minY=this.maxY=this.points[1]
    for(let i=1;i<this.points.length;i+=3){
      this.minY=Math.min(this.minY,this.points[i],this.previous[i])
      this.maxY=Math.max(this.maxY,this.points[i],this.previous[i])
    }
    this.ready=true
    return this
  }

  hit(enemy:Enemy,lift=0) {
    const radius=enemy.radius+this.thickness
    if(enemy.y<this.minY-radius || enemy.y>this.maxY+radius || this.struck.has(enemy.id))return false
    let nearest=Infinity
    // Test the current arc and the halfway sweep between simulation
    // ticks so small scouts cannot slip through a fast-moving edge.
    const a=this.points, b=this.previous
    for(let t=0;t<=.5;t+=.5){
      let x=a[0]+(b[0]-a[0])*t, y=a[1]+(b[1]-a[1])*t, z=a[2]+(b[2]-a[2])*t
      for(let i=3;i<a.length;i+=3){
        const nx=a[i]+(b[i]-a[i])*t, ny=a[i+1]+(b[i+1]-a[i+1])*t, nz=a[i+2]+(b[i+2]-a[i+2])*t
        const dx=nx-x, dy=ny-y, dz=nz-z
        const ex=enemy.x-x, ey=enemy.y-y, ez=lift-z
        const along=Math.max(0,Math.min(1,(ex*dx+ey*dy+ez*dz)/(dx*dx+dy*dy+dz*dz || 1)))
        // Use the closest contact for armor and sparks. A left-to-right
        // first match would bias every centered boss hit to one shoulder.
        const distance=(ex-dx*along)**2+(ey-dy*along)**2+(ez-dz*along)**2
        if(distance<nearest){
          nearest=distance
          this.hitX=x+dx*along
          this.hitY=y+dy*along
          this.hitLift=z+dz*along
        }
        x=nx;y=ny;z=nz
      }
    }
    if(nearest>radius*radius)return false
    this.struck.add(enemy.id)
    return true
  }
}

export function epyonWave(shot:Shot) {
  let wave=waves.get(shot)
  if(!wave){wave=new Wave();waves.set(shot,wave)}
  return wave
}
