import { Matrix4, Mesh, MeshStandardMaterial, type Object3D } from 'three'
import type { LiveHullDraw } from './liveHullBridge'

const smooth = (x:number) => x*x*(3-2*x)
const limb = (root:Object3D,side:number) => {
  const arm=root.getObjectByName('side'+side)!, leg=root.getObjectByName('hip'+side)!
  const hinge=root.getObjectByName('hinge'+side)
  return {
    side, shoulder:arm.getObjectByName('shoulder')!, arm:arm.getObjectByName('arm')!,
    elbow:arm.getObjectByName('elbow')!, hand:arm.getObjectByName('hand')!,
    thigh:leg.getObjectByName('thigh')!, knee:leg.getObjectByName('knee')!, boot:leg.getObjectByName('boot')!,
    hinge, upper:hinge?.getObjectByName('upper'), middle:hinge?.getObjectByName('middle'), lower:hinge?.getObjectByName('lower'),
  }
}

// Keep the palette and all mutable state on the acquired copy. Geometry is
// shared by the pilot, wingmen and short-lived strikes, even in split crews.
export function rigMechHull(object:Object3D) {
  const frame=object.getObjectByName('mech')!
  const palette:Matrix4[]=[]
  const transforms:{bone:Object3D; parent:Matrix4; local:Matrix4}[]=[]
  function bind(bone:Object3D,parent:Matrix4) {
    const local=new Matrix4()
    if(bone.userData.pivot!==undefined)palette[bone.userData.pivot]=local
    transforms.push({bone,parent,local})
    for(const child of bone.children)bind(child,local)
  }
  bind(frame,new Matrix4())
  const power={value:0}
  object.traverse(child=>{
    if(!(child instanceof Mesh) || !(child.material instanceof MeshStandardMaterial))return
    const material=child.material
    material.customProgramCacheKey=()=>'raid-rigid-v2-'+palette.length
    material.onBeforeCompile=shader=>{
      shader.uniforms.mechJoints={value:palette}
      shader.uniforms.mechPower=power
      shader.vertexShader=`uniform mat4 mechJoints[${palette.length}];
        attribute float mechPivot, mechLight, mechFinish;
        varying float vMechLight, vMechFinish;
      `+shader.vertexShader
      shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        mat4 rigid = mechJoints[int(mechPivot)];
        objectNormal = mat3(rigid)*objectNormal;
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed = (rigid*vec4(position,1.)).xyz;
        vMechLight = mechLight;
        vMechFinish = mechFinish;
      `)
      shader.fragmentShader='uniform float mechPower; varying float vMechLight, vMechFinish;\n'+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`
        roughnessFactor = mix(.41,.305,vMechFinish);
        metalnessFactor = mix(.14,.55,vMechFinish);
        #include <lights_physical_fragment>
      `).replace('#include <emissivemap_fragment>',`
        totalEmissiveRadiance += diffuseColor.rgb * .062;
        if(vMechLight > 2.5) totalEmissiveRadiance += mechPower*diffuseColor.rgb*2.4;
        else if(vMechLight > 1.5) totalEmissiveRadiance += mechPower*vec3(.01,.48,.2);
        else if(vMechLight > .5) totalEmissiveRadiance += diffuseColor.rgb*2.;
      `)
    }
  })
  return {frame,transforms,power,engines:frame.getObjectByName('engines')!,
    head:frame.getObjectByName('head')!,chest:frame.getObjectByName('chest')!,
    hatch:frame.getObjectByName('hatch'),halo:frame.getObjectByName('halo'),sides:[limb(frame,-1),limb(frame,1)]}
}

export type MechRig = ReturnType<typeof rigMechHull>

export function poseMechHull(rig:MechRig,draw:LiveHullDraw,chase:boolean,bank:number,time:number) {
  const ninja=draw.key==='spiegel', dock=smooth(draw.crouch??0)
  const burn=smooth(draw.burning??(draw.key==='godGundamBurning'?1:0))
  const strike=draw.strike
  const view=draw.landscape && !chase
  const display=draw.inspection ? 1 : 0
  const flight=draw.inspection || strike ? 0 : 1-dock
  const reach=draw.attack??0
  const drift=Math.sin(time*.003)*flight
  // Rotate inside the camera's longitudinal frame. Leave the back and
  // shoulder line visible even at full climb, without tracking the reticle.
  const pitch=draw.inspection ? 0 : strike ? .13 : chase ? 1.23+dock*.17 : view ? .54+dock*.82 : .12+dock*.18
  rig.frame.rotation.set(pitch+drift*.016,0,flight*bank*-.23,'XYZ')
  rig.frame.position.y=-15*dock
  rig.chest.rotation.set(-.19*dock,.09*bank+ (strike ? strike.side*reach*.32 : 0),0)
  rig.head.rotation.set(flight*(view ? .78 : chase ? .63 : .38)+.18*dock-.07*display,-.28*bank+.065*display,0)
  rig.power.value=ninja?0:burn
  if(rig.hatch)rig.hatch.rotation.x=-2.53*burn
  if(rig.halo)rig.halo.scale.setScalar(burn<.03?0:burn)
  for(const p of rig.sides) {
    const lead=p.side===1
    const active=strike ? p.side===strike.side : !ninja || lead
    const kick=active && strike?.move==='kick'
    const high=strike?.move.startsWith('upper') || strike?.move==='kunaiThrowAbove'
    const sweep=strike?.move.startsWith('katana') || strike?.move==='spin'
    const thrust=active && !kick ? reach : 0
    const bias=lead?1:-1
    const raise=flight*(view ? (lead ? -.52 : .88) : .04)+dock*.22
    p.shoulder.rotation.z=.015+thrust*.24
    p.arm.rotation.set(raise-.16*display+(1.33-raise+(high?.62:0))*thrust,
      sweep ? .9*(1-reach) : (ninja || strike ? -.16 : .47)*thrust,
      .18+.025*display+drift*.025+thrust*(sweep ? .91 : .07),'ZXY')
    p.elbow.rotation.x=.21+display*(.125+bias*.04)+(.47+.16*bias)*flight*(1-thrust)+.8*dock+.52*(1-reach)*(strike?1:0)
    p.elbow.rotation.z=-.14*display
    p.hand.rotation.x=-.11+.35*thrust
    const tuck=view ? (lead ? -.12 : .94) : chase ? .27+bias*(.29+bank*.22) : .16+bias*(.05+bank*.15)
    const spread=display*(ninja?.205:.25)
    p.thigh.rotation.set(.055*display+dock*1.22+flight*(tuck+drift*.035)+(kick?1.65*reach:0),0,spread+.065*(1-display)+.08*flight+.16*dock,'ZXY')
    p.knee.rotation.x=-.11*display-2.02*dock-flight*(view ? (lead ? .23 : 1.48) : chase ? .5+.31*bias : .38+.12*bias)- (kick?.7*(1-reach):0)
    p.boot.rotation.set(.055*display+.8*dock-.14*flight,-(.34-.1*bias)*display,-spread,'ZXY')
    if(p.hinge && p.upper && p.middle && p.lower) {
      // Sweep back in profile so the forward fins clear the helmet.
      p.hinge.rotation.set(view ? flight*.84*burn : -.16*(1-burn),view ? -flight*.8 : 0,view ? -flight*burn*.6 : 0)
      p.upper.rotation.z=-1.014+1.734*burn
      p.middle.rotation.z=-1.138+1.158*burn
      p.lower.rotation.z=-1.29+.49*burn
    }
  }
  for(const {bone,parent,local} of rig.transforms) {
    bone.updateMatrix()
    local.multiplyMatrices(parent,bone.matrix)
  }
}
