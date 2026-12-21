import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Mesh,
  ShaderMaterial, Vector3, type Object3D } from 'three'
import { freedomTip, podLength } from './freedomArmor'
import { cannonTip } from './justiceArmor'
import { railTip } from './wingArmor'
import type { MechRig } from './mechHullRig'
import type { CoreLanderCombatModel } from './types'
import { ease } from './burstIntro'

// One indexed batch for the plasma cores, coronae and converging sparks.
// The GPU expands each socket in view space as the camera moves around it.
const ports=13, motes=22, count=ports*(1+motes)
const mint=[.07,1,.47], ice=[.06,.88,1], red=[1,.035,.12], blue=[.08,.36,1]
const gold=[1,.43,.035], violet=[.67,.26,1]

export class BurstCharge {
  private centers=new Float32BufferAttribute(new Float32Array(12*count),3).setUsage(DynamicDrawUsage)
  private paint=new Float32BufferAttribute(new Float32Array(16*count),4).setUsage(DynamicDrawUsage)
  private point=new Vector3()
  private used=0
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>

  constructor(){
    const geometry=new BufferGeometry(), index:number[]=[], corners:number[]=[]
    for(let i=0;i<count;i++){
      const base=i*4, mote=i%(1+motes)
      index.push(base,base+1,base+2,base+2,base+1,base+3)
      for(let j=0;j<4;j++)corners.push(j%2?1:-1,j<2?-1:1,mote?i+1:0)
    }
    geometry.setIndex(index)
    geometry.setAttribute('position',this.centers)
    geometry.setAttribute('tint',this.paint)
    geometry.setAttribute('corner',new Float32BufferAttribute(corners,3))
    const material=new ShaderMaterial({
      transparent:true,depthWrite:false,blending:CustomBlending,
      // The live canvas composites over a second, transparent sky layer.
      // Accumulate radiance, but only cover the sky where plasma is luminous.
      blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:OneFactor,blendDstAlpha:OneMinusSrcAlphaFactor,
      uniforms:{clock:{value:0},power:{value:0},side:{value:0}},
      vertexShader:`
        attribute vec4 tint;
        attribute vec3 corner;
        uniform float clock,power,side;
        varying vec2 uv0;
        varying vec3 hue;
        varying float intensity,pointSize;
        void main(){
          vec4 p=viewMatrix*vec4(position,1.);
          float id=corner.z;
          float size=tint.w;
          vec2 xy=corner.xy;
          pointSize=id;
          hue=tint.rgb;
          intensity=power;
          uv0=xy;
          if(id>0.){
            float seed=fract(id*.618033989);
            float phase=fract(seed+clock*(.97+fract(id*.321)*.85));
            float r=(1.-phase)*(1.-phase);
            float a=id*2.39+clock*1.5+phase*1.45;
            vec2 axis=vec2(cos(a),sin(a));
            float h=sin(3.14159*phase);
            xy=axis*(.10+1.11*r+xy.x*(.024+.125*r))+vec2(-axis.y,axis.x)*xy.y*.014;
            p.z+=cos(id*7.24)*size*r*.68;
            intensity*=h;
          } else {
            xy=mix(xy,vec2(-xy.y,xy.x),side);
            xy*=.66+.34*power;
          }
          p.xy+=size*xy;
          p.z+=size*.095;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 uv0;
        varying vec3 hue;
        varying float intensity,pointSize;
        uniform float clock;
        void main(){
          vec2 uv=uv0;
          float r=length(uv);
          if(r>1.)discard;
          if(pointSize>0.){
            float a=intensity*(1.-r*r);
            gl_FragColor=vec4((hue+vec3(.34))*a,a);
            return;
          }
          float phi=atan(uv.y,uv.x+.00001);
          float hot=1.-smoothstep(.045,.126,r);
          float radial=exp(-5.5*r)*(1.-smoothstep(.65,1.,r));
          float lens=exp(-abs(uv.y)*96.-abs(uv.x)*3.4);
          float shard=pow(abs(cos(phi*3.+clock*1.25)),18.)*exp(-9.*r);
          float twist=.018*sin(phi*5.-clock*12.)+.009*cos(phi*13.+clock*8.);
          float arc=abs(r-.21-twist);
          float arcLight=(1.-smoothstep(.002,.018,arc))*max(0.,sin(3.*phi+clock*8.));
          vec3 light=hue*(1.6*radial+arcLight+.8*shard+1.35*lens);
          light+=vec3(hot+.6*lens+.29*shard);
          gl_FragColor=vec4(light*intensity,min(1.,max(light.r,max(light.g,light.b))*intensity));
        }`,
    })
    this.mesh=new Mesh(geometry,material)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=8
    this.mesh.visible=false
  }

  private add(joint:Object3D,x:number,y:number,z:number,color:number[],size:number){
    const v=this.point.set(x,y,z).applyMatrix4(joint.matrixWorld)
    for(let j=0;j<(1+motes)*4;j++){
      this.centers.setXYZ(this.used,v.x,v.y,v.z)
      this.paint.setXYZW(this.used++,color[0],color[1],color[2],size)
    }
  }

  update(rig:MechRig,key:CoreLanderCombatModel,t:number,scale:number,side:boolean,reduced:boolean){
    this.used=0
    const u=this.mesh.material.uniforms
    u.clock.value=reduced?0:t*1.9
    u.side.value=Number(side)
    u.power.value=ease(.16,.76,t)*(.91+.45*ease(.79,.94,t))*(1-ease(.96,1,t))
    for(const p of rig.sides){
      if(rig.raiser)this.add(rig.raiser.drives[p.side<0?0:1].binder,0,-34,0,mint,scale*54)
      if(key==='infiniteJustice' && rig.justice){
        const j=rig.justice, i=p.side<0?0:1
        this.add(j.wings[i].grip,0,-22,0,red,scale*44*ease(.24,.35,t))
        this.add(j.cannons,p.side*cannonTip[0],cannonTip[1]-j.cannons.position.y,0,mint,scale*13*(1-ease(.47,.63,t)))
        this.add(j.wings[i].greave,0,-3,0,red,scale*26*ease(.85,.99,t))
      }
      if(key==='wingGundam')this.add(p.rail!,...railTip,ice,scale*52)
      if(key==='strikeFreedom'){
        this.add(p.rail!,...freedomTip,red,scale*43)
        this.add(rig.hipRails!,p.side*54.9*.925,-98,3.6,blue,scale*39)
        for(const b of p.binders!)this.add(b.pod,0,podLength,0,mint,scale*32*ease(.24,.49,t))
      }
      if(key==='godGundam')this.add(p.hand,0,-8,-3,gold,scale*(p.side===1?58:39))
      if(key==='spiegel')this.add(p.elbow,43,56,0,violet,scale*33)
    }
    if(rig.reborns){
      this.add(rig.reborns.rifle,0,-82,-12,red,scale*19)
      rig.reborns.fangs.forEach(({bone},i)=>this.add(bone,0,i<4?-74:-32,0,i%3?red:gold,scale*(i<4?48:29)))
    }
    if(rig.dragon)this.add(rig.dragon.edge,0,0,-1,mint,scale*62)
    this.mesh.geometry.setDrawRange(0,this.used/4*6)
    this.centers.needsUpdate=this.paint.needsUpdate=true
    this.mesh.visible=u.power.value>0
  }
  dispose(){
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
