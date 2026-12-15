import type { DestructionParticle } from './destructionEffects'
import { Color, Vector3, type Matrix4, type MeshStandardMaterial } from 'three'
import type { Player, Ripple, Shot } from './types'
import { getWeaponIgnition, sampleRaidMuzzleFlash, type RaidMuzzleFlash } from './weaponPresentation'

export type CombatLightInput = {
  destructionEffects?: readonly DestructionParticle[]
  time: number; paused: boolean; ripples: readonly Ripple[]; shots: readonly Shot[]
  muzzles: readonly RaidMuzzleFlash[]
  deepSpace?: boolean
  chase?: import('./chaseView').ChaseView
}
/** Four analytic light lobes, evaluated inside existing hull draws. No shadow
 * maps, extra light objects, postprocessing or light-dependent shader variants. */
export class CombatLightField {
  readonly worldPositions = new Float32Array(16)
  readonly positions = {value:new Float32Array(16)}
  readonly colors = {value:new Float32Array(16)}
  private count=0
  private readonly selected=new Int32Array(3)
  private readonly scores=new Float32Array(3)
  private readonly color=new Color()
  private readonly viewPoint=new Vector3()
  update(width: number, height: number, view: Matrix4, input?: CombatLightInput,
    special?: {point:Vector3;radius:number;energy:number}) {
    this.count=0;this.positions.value.fill(0);this.colors.value.fill(0)
    if (!input) return
    const chase=input.chase
    const cx=chase?.eyeX(width) ?? 0, cy=chase?.eyeY(height) ?? 0, f=chase?.focal(height) ?? 0
    if(chase && special && special.energy>0) {
      const {point,radius,energy}=special
      this.add(point.x,point.y,point.z,radius,1,.42,.11,energy)
    }
    // Delayed core/partial failures light nearby hulls at the actual blast,
    // rather than emitting an early explosion just to drive the lighting.
    let blast:DestructionParticle|undefined,blastScore=0
    for(const particle of input.destructionEffects ?? []) {
      if(particle.kind!=='explosion')continue
      const score=particle.width*(1-particle.progress)**2
      if(score>blastScore){blast=particle;blastScore=score}
    }
    // Unproject screen-space flashes back to their hull plane before
    // evaluating falloff. A distant kill must never light the cockpit.
    if(blast && this.count<4) {
      const d=blast.distance ?? 1
      this.add(cx+(blast.x*width/100-cx)*d,height-cy-(blast.y*height/100-cy)*d,30+(1-d)*f,
        Math.max(65,Math.min(300,blast.width*d*1.25)),1,.42,.12,2.6*(1-blast.progress)**2)
    }
    // Reserve up to two of the existing four lights for firing pilots.
    let firstPilot: Player | undefined
    if (!input.paused) for (let i = input.muzzles.length - 1; i >= 0; i--) {
      const muzzle = input.muzzles[i]
      const age = sampleRaidMuzzleFlash(input.time, muzzle)
      if (age >= 1 || muzzle.owner.hp <= 0 || muzzle.owner === firstPilot) continue
      const style = getWeaponIgnition(muzzle.kind)
      const [red, green, blue] = style.rgb
      const port = input.chase?.muzzle(muzzle.owner,muzzle.x,muzzle.y)
      this.add((port?.x ?? muzzle.owner.x + muzzle.x) * width / 100, height - (port?.y ?? muzzle.owner.y + muzzle.y) * height / 100,
        20, style.size * 1.35, red, green, blue, (1 - age) ** 1.5 * (input.deepSpace ? 3.4 : 1.9))
      if (firstPilot) break
      firstPilot = muzzle.owner
    }
    this.selected.fill(-1);this.scores.fill(0)
    for(let i=input.ripples.length-1;i>=0;i--){
      const r=input.ripples[i],age=1-r.life/Math.max(.001,r.maxLife)
      if(age<0 || age>.68 || r.size<5 || r.x< -5 || r.x>105 || r.y< -5 || r.y>105)continue
      const score=r.size*(1-age)*(1-age)
      for(let slot=0;slot<3;slot++)if(score>this.scores[slot]){
        for(let j=2;j>slot;j--){this.selected[j]=this.selected[j-1];this.scores[j]=this.scores[j-1]}
        this.selected[slot]=i;this.scores[slot]=score;break
      }
    }
    for(const index of this.selected){
      if(index<0 || this.count>=4)break
      const r=input.ripples[index],age=1-r.life/Math.max(.001,r.maxLife)
      this.color.set(r.color)
      const d=chase?.depthOf(r) ?? 1
      this.add(cx+(r.x*width/100-cx)*d,height-cy-(r.y*height/100-cy)*d,36+(1-d)*f,Math.max(65,Math.min(270,r.size*12)),
        this.color.r,this.color.g,this.color.b,2.5*Math.exp(-age*6))
    }
    for (let i=input.shots.length-1;i>=0 && this.count<4;i--) {
      const s=input.shots[i]
      if (s.kind!=='rocket' && s.kind!=='homing' || s.y<0 || s.y>100) continue
      const warm=s.kind==='rocket'
      const d=chase?.depthOf(s) ?? 1
      this.add(cx+(s.x*width/100-cx)*d,height-cy-(s.y*height/100-cy)*d,14+(1-d)*f,58,warm?1:.2,warm?.38:.65,warm?.08:1,.7)
    }
    // Transform up to four light centers once per frame. The fourth component
    // stores the radius in world units, unchanged by the rigid view transform.
    const positions = this.positions.value
    this.worldPositions.set(positions)
    for (let i=0; i<this.count*4; i+=4) {
      this.viewPoint.fromArray(positions,i).applyMatrix4(view).toArray(positions,i)
    }
  }
  private add(x:number,y:number,z:number,r:number,red:number,green:number,blue:number,power:number) {
    const i=this.count++*4
    const positions=this.positions.value,colors=this.colors.value
    positions[i]=x;positions[i+1]=y;positions[i+2]=z;positions[i+3]=r
    colors[i]=red;colors[i+1]=green;colors[i+2]=blue;colors[i+3]=power
  }
}

export function bindCombatLighting(material: MeshStandardMaterial, field: CombatLightField, intact = false) {
  const previous=material.onBeforeCompile, key=material.customProgramCacheKey()
  material.onBeforeCompile=(shader,renderer)=>{
    previous.call(material,shader,renderer)
    shader.uniforms.raidBlastPositions=field.positions;shader.uniforms.raidBlastColors=field.colors
    // StandardMaterial already projects each vertex, including instances and
    // animated fragments. Reuse that view-space position for every local light.
    shader.fragmentShader='uniform vec4 raidBlastPositions[4], raidBlastColors[4];\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      for(int raidLight=0;raidLight<4;raidLight++) {
        vec4 source=raidBlastPositions[raidLight];
        if(source.w>0.) {
          vec3 delta=source.xyz+vViewPosition;
          float distance2=dot(delta,delta);
          if(distance2>=source.w*source.w) continue;
          // Finite emitter with inverse-square attenuation and a smooth
          // cutoff. Keep the core bounded even as it crosses a hull.
          float ratio=distance2/(source.w*source.w);
          float range=1.-ratio*ratio;
          vec3 direction=delta*inversesqrt(max(distance2,.00001));
          float incidence=max(0.,dot(normal,direction));
          vec3 radiance=raidBlastColors[raidLight].rgb*raidBlastColors[raidLight].a
            *(1.65*range*range*incidence/(1.+8.*ratio))${intact ? '*raidCavity' : ''};
          reflectedLight.directDiffuse += material.diffuseColor*radiance;
          // A glint travels across facing panels as the blast passes.
          float glint=max(0.,dot(reflect(-direction,normal),geometryViewDir));
          glint*=glint; glint*=glint; glint*=glint;
          float lobe=mix(glint*glint*glint*glint,glint,material.roughness);
          reflectedLight.directSpecular += radiance*(lobe*(1.-material.roughness))*(.48+material.specularColor);
        }
      }
    `)
  }
  material.customProgramCacheKey=()=>key+':local-blast-v3'
}
