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
    material.customProgramCacheKey=()=>'raid-rigid-v3-'+palette.length
    material.onBeforeCompile=shader=>{
      shader.uniforms.mechJoints={value:palette}
      shader.uniforms.mechPower=power
      shader.vertexShader=`uniform mat4 mechJoints[${palette.length}];
        attribute float mechPivot, mechLight, mechFinish;
        varying float vMechLight, vMechFinish; varying vec2 vMechDetail;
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
        vMechDetail = mechLight > 2.5 ? position.xy : vec2(uv.y,0.);
      `)
      shader.fragmentShader='uniform float mechPower; varying float vMechLight, vMechFinish; varying vec2 vMechDetail;\n'+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        float access = 1.;
        if(vMechLight>2.5) {
          float arc = length(vMechDetail)-105.;
          float rim = abs(arc);
          float hot = 1.-smoothstep(.42,1.42+fwidth(arc),rim);
          float falloff = max(0.,1.-rim/9.);
          vec3 plasma = mix(vec3(1.,.046,.004),vec3(1.,.47,.035),smoothstep(-4.,.5,arc));
          totalEmissiveRadiance += mechPower*(plasma*falloff*falloff*1.6 + hot*vec3(2.7,1.45,.6));
          diffuseColor.a *= falloff*falloff;
          if(diffuseColor.a<.022)discard;
        }
        #ifdef USE_MAP
          float cavity = texture2D(map,vMapUv).r;
          if(vMapUv.y < .058 && vMapUv.y > .004){
            if(cavity > .46)discard;
          } else {
            // Keep dark grooves defined up close. At distance the mip chain
            // averages tiny fittings and their gutters into the same texel.
            access = mix(.12,1.,cavity);
            diffuseColor.rgb *= access;
          }
        #else
          // A missing map must not leave solid rectangles on the armor.
          if(vMechLight<2.5 && vMechDetail.x>.004 && vMechDetail.x<.058)discard;
        #endif
      `).replace('#include <lights_physical_fragment>',`
        roughnessFactor = mix(.36,.27,vMechFinish);
        metalnessFactor = mix(.19,.54,vMechFinish);
        roughnessFactor += .17*(1.-access);
        #include <lights_physical_fragment>
      `).replace('#include <emissivemap_fragment>',`
        totalEmissiveRadiance += diffuseColor.rgb * .052;
        if(vMechLight > 2.5) diffuseColor.rgb *= .08;
        else if(vMechLight > 1.5) totalEmissiveRadiance += mechPower*vec3(.01,.48,.2);
        else if(vMechLight > .5) totalEmissiveRadiance += diffuseColor.rgb*2.6/max(.25,access);
      `)
    }
  })
  return {frame,transforms,power,engines:frame.getObjectByName('engines')!,
    head:frame.getObjectByName('head')!,chest:frame.getObjectByName('chest')!,
    hatch:frame.getObjectByName('hatch'),halo:frame.getObjectByName('halo'),sides:[limb(frame,-1),limb(frame,1)]}
}

export type MechRig = ReturnType<typeof rigMechHull>

const clamp = (x:number) => Math.min(1,Math.max(-1,x))
const ease = (start:number,end:number,t:number) => smooth(Math.max(0,Math.min(1,(t-start)/(end-start))))
const mix = (a:number,b:number,t:number) => a+(b-a)*t

// The frame carries the pelvis. Arm/heavy leg pivots are mirrored by the
// model, so a positive local splay moves either limb away from the ribs.
function poseFlight(rig:MechRig,draw:LiveHullDraw,chase:boolean,turn:number,climb:number,time:number) {
  const ninja=draw.key==='spiegel', view=draw.landscape && !chase
  const display=draw.inspection ? 1 : 0, dock=smooth(draw.crouch??0)
  const flight=(1-display)*(1-dock)
  // In the side camera the playfield is rotated clockwise. Forward travel
  // stretches the suit out, reverse travel brings the feet under the pilot.
  const bank=view ? 0 : turn*flight
  const lift=(view ? -turn : climb)*flight
  const drive=view ? climb*flight : 0
  const rise=Math.max(0,lift), dive=Math.max(0,-lift)
  const boost=Math.max(0,drive), brake=Math.max(0,-drive)
  const sway=Math.sin(time*.003)*flight
  const lean=Math.abs(bank)
  const pitch=display ? 0 : chase ? 1.23+dock*.17 : view ? .34+dock*1.02 : .16+dock*.14

  // Both ends of the actual firing cycle describe the same frame. Hold
  // through the cooldown wrap so the last rendered hands are at release
  // when the simulation reads the muzzle, even at the fast Burning cadence.
  const phase=draw.firePhase
  const release=phase===undefined ? draw.attack??0
    : 1-ease(.075,.36,phase)+ease(.64,.90,phase)
  const recoil=phase===undefined ? 0 : ease(.055,.21,phase)*(1-ease(.21,.43,phase))
  const load=phase===undefined ? 0 : ease(.30,.64,phase)*(1-ease(.64,.88,phase))
  const follow=ninja && phase!==undefined ? ease(.02,.23,phase)*(1-ease(.23,.49,phase)) : 0
  const brace=flight*(.17*load+.09*recoil-.19*release)
  const twist=ninja ? -.52*load+.36*release+.47*follow : -.22*load+.09*recoil
  const bodyPitch=pitch+.018*sway+.21*rise-.17*dive-.61*boost+.36*brake-.11*lean+flight*(.055*load-.07*release)
  const shoulderPitch=brace-.15*boost-.10*lean-.09*dive
  rig.frame.rotation.set(bodyPitch,flight*twist*.26,-bank*(chase?.15:.39),'XYZ')
  rig.frame.position.set(0,-15*dock,0)
  rig.chest.rotation.set(shoulderPitch-.19*dock-.05*display,.073*display-.23*bank+twist*.74,
    -.14*bank+.065*follow)
  rig.head.rotation.set(flight*(view ? .80 : chase ? .52 : .40)+.18*dock-.055*display
    -shoulderPitch+.33*boost+.11*rise-.14*dive,-.15*bank-.136*display-.81*twist,.20*bank)

  for (const p of rig.sides) {
    const s=p.side, lead=s===1
    const inside=Math.max(0,s*bank), outside=Math.max(0,-s*bank)
    const firing=!ninja || lead
    const reach=firing ? release : 0
    const drawBack=firing ? load : 0
    // The leading arm comes into guard as the outside arm streams back.
    // Spiegel cocks one elbow above the shoulder and throws across the
    // chest. God gathers both fists at the ribs and drives the palms in.
    const ready=view ? (lead ? -.50 : .72) : chase ? (lead ? .18 : -.46) : -.16+.22*s
    const guard=flight*ready+.22*dock-.16*display+.54*inside-.53*outside
      -.38*rise-.30*boost+.36*dive+.25*brake+.035*sway
    const cock=ninja ? .83 : -.36
    const point=chase ? 1.74-.45*climb : view ? 1.43 : 2.05
    const aim=point-bodyPitch-shoulderPitch+(chase ? 1.23 : 0)
    const fold=.21+display*(.195+s*.075)+.8*dock+(.58+.19*s+(chase?.21:0))*flight
      +.48*inside-.25*outside-.29*rise-.18*boost+.14*brake
    const counter=firing ? 0 : load-release-follow
    const swing=mix(guard,cock,drawBack)+.52*counter
    const curl=mix(Math.max(.15,fold),ninja?1.99:1.57,drawBack)+.24*counter
    const spread=.18+(.048+.035*s)*display+(chase?.20:.08)*flight
      +.45*outside+.19*dive+.17*brake+.025*sway
    p.shoulder.rotation.set(.24*reach-.15*drawBack,.15*reach,
      .02+.16*reach+.21*outside+(ninja?.25:.42)*drawBack)
    p.arm.rotation.set(mix(swing,aim,reach)-.28*follow*(lead?1:0),
      mix(.12*inside+(ninja?-.65:.25)*drawBack,ninja?-.27:0,reach)+(lead?.52:0)*follow,
      mix(spread+(ninja?.86:.67)*drawBack,ninja?.035:-.33,reach),'YXZ')
    p.elbow.rotation.set(Math.max(.09,mix(curl,.14,reach))+.26*recoil,
      .10*reach,-.14*display-(ninja?.06:.38)*drawBack)
    p.hand.rotation.set(-.11+.16*reach-.24*drawBack+.19*follow,ninja?-.26*reach:.31*reach,0)

    // Swap the loaded knee on reversals, with a longer trailing leg on
    // climbs and a wider, knees-forward stance when checking speed.
    const stance=(view ? -.46 : chase ? .39 : .16)*s*(1-lean)
    const tuck=flight*((view?.39:chase?.28:.16)+stance+.037*sway)
      +.94*inside-.48*outside-.54*rise+.62*dive-.38*boost+.64*brake
      +flight*((lead?.36:-.23)*(load+.55*recoil)-(lead?.20:.06)*release)
    const bend=flight*((view?.80:chase?.68:.47)+stance*.88)
      +.68*inside-.30*outside-.22*rise+.28*dive-.25*boost+.35*brake+(lead?.35:.04)*load
    const split=display*(ninja?.205:.25)
    p.thigh.rotation.set(.055*display+dock*1.22+tuck,-.18*inside-.10*brake,
      split+.065*(1-display)+.11*flight+.16*dock+.22*outside+.21*dive+.10*brake+.17*load+.085*recoil,'ZXY')
    p.knee.rotation.set(-.11*display-2.02*dock-Math.max(.10*flight,bend),0,0)
    p.boot.rotation.set(.055*display+.8*dock-(chase?.30:.14)*flight-.38*rise-.21*boost+.24*dive+.17*inside,
      -(.34-.1*s)*display-.15*brake,-split-.13*dive,'ZXY')
  }
}

// The position curve arrives early and eases back after impact. Use the
// monotonic strike clock for the joints so the arm keeps swinging through
// the hit and the spin finishes in the same direction it started.
function poseStrike(rig:MechRig,strike:NonNullable<LiveHullDraw['strike']>,reduced:boolean) {
  const {move,side}=strike
  const t=reduced ? .58 : strike.progress
  const kick=move==='kick', spin=move==='spin', block=move==='stop'
  const upper=move.startsWith('upper')
  const slash=move.startsWith('katana') || move==='attack' || move==='shadowAttack'
  const throwing=move.startsWith('kunai')
  const high=move==='katana1' || move==='kunaiThrowAbove' || move==='uppercut2'
  const low=move==='katana2' || move==='shadowAttack'
  const wind=ease(0,.24,t)*(1-ease(.24,.51,t))
  const drive=ease(.19,.52,t)*(1-ease(.71,1,t))
  const snap=ease(.31,.57,t)*(1-ease(.69,.97,t))
  const follow=ease(.53,.77,t)*(1-ease(.77,1,t))
  const turn=spin ? Math.PI*2*(ease(.04,.72,t)-1) : 0
  const twist=kick ? -.39*drive : block ? .19 : spin ? .42
    : -.56*wind+(slash?.27:.43)*drive+(slash?.55:.15)*follow
  const lean=kick ? .44*drive : upper ? -.32*wind+.24*drive : block ? .23
    : -.21*drive-(low?.31:0)*snap+.14*wind
  // The effect path ends on the contact marker. Keep the pelvis behind
  // it so the fist or boot lands there instead of burying the whole suit.
  const reach=kick ? 100 : upper ? 56 : block ? 37 : 78
  rig.frame.position.set(0,(upper ? -14 : -7)*wind-(kick ? 20 : 39),reach)
  rig.frame.rotation.set(lean,side*turn,side*(kick?.28:spin?.32:.12)*drive,'YXZ')
  rig.chest.rotation.set(-.12*wind-.10*drive,-side*twist,side*(upper?-.22:.14)*drive)
  rig.head.rotation.set(-lean*.7+(upper?.3:0)*drive,side*twist*.80,-side*.10*drive)

  for (const p of rig.sides) {
    const active=p.side===-side // camera-facing arm on either approach
    const strikeArm=active && !kick && !block
    // Keep the opposite fist up at the chin, then pull it past the hip
    // for counterweight. The elbow trails the rotation of the shoulder.
    let swing=.18+.41*wind-.61*drive, curl=1.68-.78*drive, yaw=.16, spread=.34+.32*drive
    if (block) {
      swing=.67+.22*drive
      curl=1.67
      yaw=.44
      spread=.08
    } else if (spin) {
      swing=.38+1.08*drive
      curl=1.37-1.18*snap
      yaw=-.75*drive
      spread=.31+.66*drive
    } else if (strikeArm) {
      const start=upper ? -.84 : high ? 1.64 : throwing ? .86 : low ? -.71 : -.54
      const end=upper ? (high?1.64:1.35) : move==='kunaiThrowAbove' ? 2.18 : 1.67
      swing=mix(.25,start,wind)+(end-.25)*drive+(low?.45:high?-.56:-.12)*follow
      curl=mix(1.34,throwing?2.04:upper?.83:1.01,wind)-(upper?.47:1.20)*snap+.26*follow
      yaw=(slash?-1.02:-.41)*wind-(slash?.11:.36)*drive+(slash?.63:.19)*follow
      spread=.21+(throwing?.83:slash?.72:.24)*wind+.12*drive
    }
    p.shoulder.rotation.set(.15*drive,0,.025+.33*spread)
    p.arm.rotation.set(swing,yaw,spread,'YXZ')
    p.elbow.rotation.set(Math.max(.10,curl),0,block?-.37:!strikeArm && !spin?-.26:0)
    p.hand.rotation.set(strikeArm ? -.16*wind+.23*follow : -.10,slash?.43*drive:0,0)

    const chamber=active && kick
    const trail=active || kick
    const thigh=chamber ? .58+.89*wind+1.02*drive : trail ? .68+wind*.37-.98*drive : .08+.71*drive
    const fold=chamber ? 1.25+.72*wind-1.16*snap : trail ? 1.12-.77*drive : .47+.72*drive
    p.thigh.rotation.set(thigh,chamber?-.26*drive:0,.22+(spin?.33:.09)*drive,'ZXY')
    p.knee.rotation.set(-fold,0,0)
    p.boot.rotation.set(chamber?.28*snap:-.16-.27*drive,0,0,'ZXY')
  }
}

export function poseMechHull(rig:MechRig,draw:LiveHullDraw,chase:boolean,turn:number,time:number,climb=0,reduced=false) {
  const burn=smooth(draw.burning??(draw.key==='godGundamBurning'?1:0))
  if(draw.strike) poseStrike(rig,draw.strike,reduced)
  else poseFlight(rig,draw,chase,clamp(turn),clamp(climb),time)
  rig.power.value=draw.key==='spiegel'?0:burn
  if(rig.hatch)rig.hatch.rotation.x=-2.53*burn
  if(rig.halo)rig.halo.scale.setScalar(burn<.03?0:burn)
  const view=draw.landscape && !chase
  const flight=draw.inspection || draw.strike ? 0 : 1-smooth(draw.crouch??0)
  // The folded fins follow the shoulders with a short delay. Let the
  // silhouette open at release without overriding the full Burning fan.
  const phase=draw.firePhase
  const flare=phase===undefined ? 0 : 1-ease(.10,.44,phase)+ease(.69,.98,phase)
  for(const p of rig.sides) {
    if(p.hinge && p.upper && p.middle && p.lower) {
      // Sweep back in profile so the forward fins clear the helmet.
      p.hinge.rotation.set(view ? flight*.84*burn : -.16*(1-burn),view ? -flight*.8 : 0,view ? -flight*burn*.6 : 0)
      const sweep=flight*(1-burn)*(.31*flare+.18*Math.max(0,-p.side*turn)+.14*Math.abs(climb))
      p.upper.rotation.z=-1.014+1.734*burn+sweep
      p.middle.rotation.z=-1.138+1.158*burn+.58*sweep
      p.lower.rotation.z=-1.29+.49*burn
    }
  }
  for(const {bone,parent,local} of rig.transforms) {
    bone.updateMatrix()
    local.multiplyMatrices(parent,bone.matrix)
  }
}
