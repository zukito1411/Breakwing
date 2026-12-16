import { Vector3, Euler, Matrix4, Mesh, MeshStandardMaterial, Quaternion, type Object3D } from 'three'
import type { LiveHullDraw } from './liveHullBridge'
import { stance } from './mechStance'

// The mirrored hips supply the V. Point each boot relative to its shin
// so the toe keeps the outward sweep and the heel stays behind the ankle.
const busterThigh = new Quaternion().setFromEuler(new Euler(.82,0,.64,'XZY'))
const busterBoot = new Quaternion().setFromEuler(new Euler(-.86,-.09,0,'XZY'))
const busterLean = .40

const smooth = (x:number) => x*x*(3-2*x)
const limb = (root:Object3D,side:number) => {
  const arm=root.getObjectByName('side'+side)!, leg=root.getObjectByName('hip'+side)!
  const hinge=root.getObjectByName('hinge'+side)
  return {
    side, shoulder:arm.getObjectByName('shoulder')!, arm:arm.getObjectByName('arm')!,
    elbow:arm.getObjectByName('elbow')!, hand:arm.getObjectByName('hand')!,
    thigh:leg.getObjectByName('thigh')!, knee:leg.getObjectByName('knee')!, boot:leg.getObjectByName('boot')!,
    talons:arm.getObjectByName('talons'),
    rail:arm.getObjectByName('rail'), arch:hinge?.getObjectByName('arch'),
    fan:hinge?.getObjectByName('fan'), mantle:hinge?.getObjectByName('mantle'),
    sail:hinge?.getObjectByName('sail'), vane:hinge?.getObjectByName('vane'),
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
    material.customProgramCacheKey=()=>'raid-rigid-v4-'+palette.length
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
  const shield=frame.getObjectByName('shield')
  const dragon=shield && frame.getObjectByName('saber') ? {
    shield,links:shield.children,sheath:frame.getObjectByName('beamGlow')!,saber:frame.getObjectByName('saber')!,edge:frame.getObjectByName('edge')!,
    pelvis:frame.getObjectByName('waist')!,socket:frame.getObjectByName('whipSocket')!,
    relative:new Matrix4(),dockRotation:new Quaternion().setFromEuler(new Euler(-.08,0,0)),
    cable:frame.getObjectByName('chest')!.children.filter(c=>c.name==='lead'),
    pack:frame.getObjectByName('pack')!,wrist:new Quaternion(),guide:new Quaternion(),forward:new Vector3(0,0,-1),
    target:new Vector3(),last:new Vector3(),next:new Vector3(),axis:new Vector3(0,-1,0),
  } : undefined
  return {frame,transforms,dragon,power,lift:0,airborne:0,climbing:false,shedFeathers:false,flapStart:-Infinity,engines:frame.getObjectByName('engines')!,
    head:frame.getObjectByName('head')!,chest:frame.getObjectByName('chest')!,
    hatch:frame.getObjectByName('hatch'),halo:frame.getObjectByName('halo'),sides:[limb(frame,-1),limb(frame,1)]}
}

export type MechRig = ReturnType<typeof rigMechHull>

// Measured in ankle-local units. The recessed sole socket ends at -18.8.
export const bootPorts = [[0,-stance.sole-.1,0,9.6]]

const clamp = (x:number) => Math.min(1,Math.max(-1,x))
const ease = (start:number,end:number,t:number) => smooth(Math.max(0,Math.min(1,(t-start)/(end-start))))
const mix = (a:number,b:number,t:number) => a+(b-a)*t

// The pelvis drives the lower body. The mirrored pivots let either knee
// take the lead without rotating the pilot away from the flight path.
function poseFlight(rig:MechRig,draw:LiveHullDraw,chase:boolean,turn:number,climb:number,time:number,deckPitch:number) {
  const ninja=draw.key==='spiegel', view=draw.landscape && !chase
  const display=draw.inspection ? 1 : 0, dock=smooth(draw.crouch??0)
  const flight=(1-display)*(1-dock)
  // The landscape playfield is rotated clockwise. Resolve physical screen
  // directions before choosing a leg or throttling the engines.
  const lateral=clamp((view ? climb : turn)*1.55)*flight
  const lift=clamp((view ? -turn : climb)*1.45)*flight
  const bank=view ? 0 : lateral
  const rise=Math.max(0,lift), dive=Math.max(0,-lift)
  const advance=view ? Math.max(0,lateral) : 0
  const brake=view ? Math.max(0,-lateral) : 0
  const sway=Math.sin(time*.003)*flight
  // The chase arm already pitches up on a climb. Leave the torso leading
  // the hips and let the trailing boots and head counter the pitch.
  const pitch=chase ? .89 : view ? -.79 : -.08
  const travelPitch=flight*pitch+deckPitch*dock+.016*sway-.075*Math.abs(bank)
    +(view ? .21*rise-.18*dive-.20*advance+.19*brake : chase ? .16*dive : -.15*dive)
  // Wing straightens into a glide. Lateral steering takes precedence
  // so a diagonal dive still lifts the knee on the inside of a turn.
  const wing=draw.key==='wingGundam'
  const glide=wing ? smooth(dive)*(1-Math.abs(lateral)) : 0
  const brace=wing ? smooth(draw.wingBrace??0) : 0
  const bodyPitch=mix(mix(travelPitch,chase ? 1.83 : view ? -.29 : .04,glide),
    (chase ? Math.PI/2-.45*climb : 0)+.12,brace)
  const phase=ninja ? draw.firePhase : undefined
  // Only Spiegel throws. Both ends of the cooldown put the throwing
  // hand at the release point used by the projectile renderer.
  const release=phase===undefined ? (ninja ? draw.attack??0 : 0)
    : 1-ease(.075,.36,phase)+ease(.64,.90,phase)
  const load=phase===undefined ? 0 : ease(.30,.64,phase)*(1-ease(.64,.88,phase))
  const follow=phase===undefined ? 0 : ease(.02,.23,phase)*(1-ease(.23,.49,phase))
  const twist=-.52*load+.36*release+.47*follow
  const shoulderPitch=-.12*flight-.31*dock-.05*display-.10*advance-.09*Math.abs(bank)
    +.16*load-.15*release
  rig.frame.rotation.set(bodyPitch,flight*twist*.26,-bank*(chase ? .10 : .24),'XYZ')
  rig.frame.position.set(0,-stance.drop*dock,0)
  rig.chest.rotation.set(shoulderPitch,.073*display-.22*bank+twist*.74,-.12*bank+.065*follow)
  rig.head.rotation.set(flight*(view ? .65 : chase ? .64 : .28)+.32*dock-.055*display
    +.14*advance-.34*glide+(view || chase ? -.15*rise+.11*dive : .12*rise-.12*dive),-.15*bank-.136*display-.81*twist,.18*bank)

  if(brace) {
    rig.frame.rotation.z*=1-brace
    rig.chest.rotation.set(mix(shoulderPitch,busterLean,brace),rig.chest.rotation.y*(1-brace),rig.chest.rotation.z*(1-brace))
    rig.head.rotation.set(mix(rig.head.rotation.x,-busterLean-.20,brace),rig.head.rotation.y*(1-brace),rig.head.rotation.z*(1-brace))
  }
  rig.engines.rotation.x=mix((view ? -.37 : chase ? -.39 : -.71)+.31*rise-.08*dive,-1.45-busterLean,brace)
  for (const p of rig.sides) {
    const s=p.side, lead=s===1
    const inside=Math.max(0,s*lateral), outside=Math.max(0,-s*lateral)
    // Keep the fists in guard through every round. Only Spiegel throws.
    const guard=flight*(-.16+.32*inside-.54*outside-.28*rise+.21*dive+.035*sway)
      -.27*dock-.16*display
    const fold=flight*(1.72+.13*inside-.86*outside-.66*rise+.12*dive)
      +1.89*dock+display*(.405+s*.075)
    const spread=.18+(.048+.035*s)*display+.28*flight+.30*outside+.11*dive+.31*dock
    const reach=lead ? release : 0
    const cock=lead ? load : 0
    const counter=lead ? 0 : load-release-follow
    const point=(chase ? 3.0-.45*climb : view ? 1.43 : 2.05)-bodyPitch-shoulderPitch
    p.shoulder.rotation.set(.24*reach-.15*cock,.15*reach,.02+.16*reach+.21*outside+.25*cock)
    p.arm.rotation.set(mix(mix(guard,.83,cock)+.52*counter,point,reach)-(lead ? .28*follow : 0),
      mix(.12*inside-.65*cock,-.27,reach)+(lead ? .52*follow : 0),
      mix(spread+.86*cock,.035,reach),'YXZ')
    p.elbow.rotation.set(Math.max(.09,mix(mix(fold,1.99,cock)+.24*counter,.14,reach)),
      .10*reach,-.14*display-.06*cock)
    p.hand.rotation.set(-.11+.16*reach-.24*cock+.19*follow,-.26*reach,0)

    if(p.rail) {
      // Forward aim is relative to the current camera and torso pitch.
      // At rest the rifles hang below the fists, angled clear of the deck.
      const aim=view ? 1.57 : chase ? Math.PI-.45*climb : 2.60
      const relax=draw.firePhase===undefined ? glide : 0
      const pitch=flight*mix(aim-bodyPitch-shoulderPitch,.31,relax)+dock*1.27+display*.36
      const elbow=.30+.31*dock+.12*flight
      p.arm.rotation.set(pitch-elbow,.15*s*bank,.11+.15*dock+.05*display+.16*glide+.33*relax,'YXZ')
      p.elbow.rotation.set(elbow,0,0)
      p.hand.rotation.set(0,0,mix(-.11-.16*glide,.11,relax))
      if(brace) {
        // Each mirrored forearm brings its grip 22 units inboard. Undo
        // the elbow roll at the wrist so the joined barrels stay parallel.
        const axis=(chase ? Math.PI-.45*climb : view ? Math.PI/2 : 2.19)-bodyPitch-rig.chest.rotation.x
        const roll=.756*brace
        p.shoulder.rotation.set(-.13*brace,0,mix(p.shoulder.rotation.z,.27,brace))
        p.arm.rotation.set(mix(p.arm.rotation.x,axis-.27,brace),p.arm.rotation.y*(1-brace),p.arm.rotation.z*(1-brace),'YXZ')
        p.elbow.rotation.set(mix(elbow,.41,brace),0,-roll,'XYZ')
        p.hand.rotation.set(-.14*brace,0,mix(p.hand.rotation.z,.756,brace),'ZYX')
      }
      p.rail.position.z=0
      p.rail.position.y=brace ? 2*brace : draw.firePhase===undefined ? 0 : 4*(1-ease(0,.26,draw.firePhase))
    }

    // Raise the thigh as well as folding the shin. In rear projection a
    // knee bend alone leaves both soles at almost the same screen height.
    // Spiegel leads with the left knee at cruise. Yield that offset to
    // the steering pose so the opposite leg can fully extend into a turn.
    const leadKnee=ninja && !lead ? 1-Math.abs(lift) : 0
    const neutral=(view ? .37 : chase ? .23 : .16)+.032*sway-.46*rise+.96*dive+.54*leadKnee
    const flex=(view ? .52 : chase ? .32 : .22)-.24*rise+.88*dive+.58*leadKnee
    const tuck=mix(mix(neutral,-.10-.24*rise,outside),(chase ? 2.22 : 2.03)+.10*dive,inside)
    const bend=mix(mix(flex,.045,outside),chase ? 2.50 : 1.86,inside)
    const split=display*(wing ? .09 : ninja ? .205 : .25)
    const cruiseSpread=wing ? .185 : view || chase ? .235 : .19
    const splay=flight*(mix(cruiseSpread,.4,inside)-.04*outside+.13*dive)+stance.spread*dock
    // Stagger the boots in depth so the pointed toes can draw together
    // in silhouette without the ankles intersecting.
    if(wing)p.thigh.position.x=11+3*dock
    p.thigh.rotation.set(.055*display+stance.thigh*dock+flight*mix(tuck,lead ? .27 : .12,glide),-.11*inside,
      split+.065*display+mix(splay,.015,glide),'ZXY')
    p.knee.rotation.set(-.11*display-stance.knee*dock-flight*mix(bend,lead ? .14 : .77,glide),0,0)
    // Invert the entire thigh/knee chain at touchdown, including splay.
    // The final local yaw toes the boots out without tilting either sole.
    const ankle=(view ? -.16 : chase ? -.10 : -.22)-.38*rise+.20*dive+.18*inside+.10*brake
    p.boot.rotation.set(.055*display+(stance.knee-stance.thigh)*dock+flight*mix(ankle,lead ? -1.38 : -.74,glide),
      -(.34-.1*s)*display-.24*dock-.22*flight*(1-glide),-split-stance.spread*dock+.07*glide,'XZY')
    if(brace) {
      p.thigh.quaternion.slerp(busterThigh,brace)
      p.knee.rotation.x*=1-brace
      p.boot.quaternion.slerp(busterBoot,brace)
    }
  }
  rig.lift=lift
  // The boots lift before the folded launch stance opens outside the bay.
  rig.airborne=(1-display)*(1-(draw.deckContact ?? dock))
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
    if(p.rail)p.rail.position.y=0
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
    if(p.rail)p.thigh.position.x=11
    p.thigh.rotation.set(thigh,chamber?-.26*drive:0,.22+(spin?.33:.09)*drive,'ZXY')
    p.knee.rotation.set(-fold,0,0)
    p.boot.rotation.set(chamber?.28*snap:-.16-.27*drive,0,0,'ZXY')
  }
}

export function poseMechHull(rig:MechRig,draw:LiveHullDraw,chase:boolean,turn:number,time:number,climb=0,reduced=false,deckPitch=chase ? 1.43 : 0, lashTarget?:Vector3) {
  const burn=smooth(draw.burning??(draw.key==='godGundamBurning'?1:0))
  rig.lift=rig.airborne=0
  rig.engines.rotation.x=-.71
  if(draw.strike) poseStrike(rig,draw.strike,reduced)
  else poseFlight(rig,draw,chase,clamp(turn),clamp(climb),time,deckPitch)
  rig.power.value=draw.key==='spiegel'?0:burn
  if(rig.hatch)rig.hatch.rotation.x=-2.53*burn
  if(rig.halo)rig.halo.scale.setScalar(burn<.03?0:burn)
  const view=draw.landscape && !chase
  const crouch=smooth(draw.crouch??0)
  const flight=draw.inspection || draw.strike ? 0 : 1-crouch
  // One downstroke per climb. A lower release threshold prevents tiny
  // stick fluctuations from triggering repeated strokes at cruising speed.
  const wings=draw.key==='wingGundam'
  const brace=wings ? smooth(draw.wingBrace??0) : 0
  const lift=wings && !reduced && !brace && flight>.95 ? rig.lift : 0
  if(wings && draw.wingDrive)rig.lift=1 // peak backpack and both sole jets, even during a dive
  if(!flight || reduced || time<rig.flapStart)rig.flapStart=-Infinity
  if(lift<.08)rig.climbing=false
  if(lift>.25 && !rig.climbing){
    rig.climbing=true
    rig.flapStart=time
    rig.shedFeathers=false
  }
  const age=time-rig.flapStart
  const stroke=wings ? (1-brace)*(.36*ease(0,105,age)-.84*ease(105,275,age)+.48*ease(275,540,age)) : 0
  const spread=wings ? mix(Math.max(-lift,0,draw.inspection ? burn : 0),.79,brace) : 0
  // The binders are bolted to the pack. Only launch and Burning change
  // their local deployment. Steering moves the complete assembly.
  for(const p of rig.sides) {
    if(p.hinge && p.arch && p.fan && p.mantle){
      // Keep the shoulder arch behind the helmet. The long flight feathers
      // open above the shoulders while the inner pair fans down.
      p.hinge.rotation.set(-.1-.24*flight+.27*spread-(.22+busterLean)*brace, p.side*mix(-.48-.12*crouch-.16*flight+(view ? .14 : .54)*spread,-.20,brace), p.side*(.06+.25*stroke+.04*brace))
      p.arch.rotation.z=.08+.14*spread+.21*stroke
      p.fan.rotation.set((-.15+(chase ? .57 : -.22)*flight)*(1-spread), .11-.30*stroke, -.24+.43*flight+1.02*spread+stroke-.13*brace)
      p.mantle.rotation.set(-.15-.49*crouch+.38*flight*(1-spread),-.10,-.03+.36*crouch+.32*flight+.41*spread+.25*stroke+.47*brace)
    }
    if(p.hinge && p.upper && p.middle && p.lower) {
      // Sweep back in profile so the forward fins clear the helmet.
      p.hinge.rotation.set(view ? flight*.84*burn : -.16*(1-burn),view ? -flight*.8 : 0,view ? -flight*burn*.6 : 0)
      const sweep=flight*.34+.57*crouch
      p.upper.rotation.z=-1.014+1.734*burn+(1-burn)*sweep
      p.middle.rotation.z=-1.138+1.158*burn+(1-burn)*sweep*.87
      p.lower.rotation.z=-1.29+.49*burn+(1-burn)*sweep*.79
    }
  }
  if(rig.dragon)poseDragon(rig,draw,chase,time,reduced,lashTarget)
  for(const {bone,parent,local} of rig.transforms) {
    bone.updateMatrix()
    local.multiplyMatrices(parent,bone.matrix)
  }
}

// Epyon's legs pivot over the back as the upper body folds under the hips.
// The backpack counter-rotates so each wing keeps its leading edge forward.
function poseDragon(rig:MechRig,draw:LiveHullDraw,chase:boolean,time:number,reduced:boolean,tip?:Vector3){
  const d=rig.dragon!, state=draw.epyon
  const fold=state?.fold??0
  const f=reduced ? Number(fold>=.5) : fold
  const tuck=ease(0,.44,f), arch=ease(.1,.81,f), hips=ease(.14,.9,f), feet=ease(.37,.93,f)
  const span=ease(.25,1,f), flat=ease(0,1,f)
  const side=draw.landscape&&!chase
  const action=state?.move??-1, phase=state?.phase??0
  const sword=action>=0 && action<3, whip=action>=3
  const power=(reduced?.36:1)*(1-tuck)
  const ready=power*ease(0,.22,phase)*(1-ease(.22,.4,phase))
  const swing=power*ease(.21,.42,phase)*(1-ease(.5,.97,phase))
  const drive=power*ease(.20,.50,phase)*(1-ease(.63,.95,phase))
  const cycle=action%3
  const high=cycle===0, reverse=cycle===1
  const cut=high?1:reverse?-1:0
  const twist=sword ? (high?.76:reverse?-.75:1.09)*(ready-swing) :
    whip ? (high?-.51:reverse?.54:-.92)*(ready-drive) : 0
  const deck=draw.crouch??0
  const show=!!draw.inspection
  // Present the two heads above the folded torso in the rear camera.
  const pitch=side?-Math.PI/2:chase?.43:0
  const wave=reduced?0:Math.sin(time*.004)
  const chest=rig.chest,head=rig.head
  rig.airborne*=1-hips
  rig.frame.rotation.x=mix(rig.frame.rotation.x,pitch,flat)
  rig.frame.rotation.y=side ? .51*flat : rig.frame.rotation.y*(1-flat)
  rig.frame.rotation.z+=cut*.13*(ready-swing)
  rig.frame.position.y-=15*flat
  chest.rotation.x=mix(chest.rotation.x,-2.87,arch)+.28*ready-.21*swing
  chest.rotation.y=chest.rotation.y*(1-arch)+twist
  chest.rotation.z=chest.rotation.z*(1-arch)-.14*cut*drive
  head.rotation.x=mix(head.rotation.x,.94,tuck)
  head.rotation.y-=twist*.72
  head.position.y=66-20*tuck
  d.pack.rotation.x=-chest.rotation.x*arch
  d.pack.position.set(0,42-18*arch,22-38*arch)
  rig.engines.rotation.x=mix(rig.engines.rotation.x,0,arch)
  d.saber.scale.setScalar(Math.max(.0001,1-tuck))
  d.edge.scale.setScalar(Math.max(.0001,(1-ease(0,.26,f))*(1-deck)*(.96+.085*swing+.012*wave)))
  d.sheath.visible=d.edge.scale.x>.025
  const dock=ease(.16,.68,f), perch=ease(.33,.93,f), claws=ease(.56,.97,f)
  for(const a of rig.sides){
    const s=a.side, right=s===1
    const knee=right?ready:drive
    const sail=a.sail!,vane=a.vane!
    a.hinge!.rotation.set(0,s*mix(-.4,chase?-.23:-.09,span),0)
    sail.scale.set(1.09,1.1,1)
    sail.rotation.set((chase?.09:-.26)*span,0,mix(show?.09:side?-.34:-.06,.04,span)+.25*tuck*(1-span))
    vane.rotation.set(.08-.18*span,.12,-.45+.77*span)
    // Raise the knee caps above the hips, then angle the shins and
    // snouts back down. The gold insteps face up in the dragon frame.
    a.thigh.position.set(15+14*hips,13,5*hips)
    a.thigh.rotation.x=mix(a.thigh.rotation.x+.59*knee-.25*drive,-2.52,hips)
    a.thigh.rotation.z=mix(a.thigh.rotation.z+.21*knee,-.08,hips)
    a.thigh.rotation.y*=1-hips
    a.knee.rotation.x=mix(a.knee.rotation.x-.46*knee-.61*Math.sin(Math.PI*hips),-.94,hips)
    a.boot.rotation.set(mix(a.boot.rotation.x,-1.49,feet),a.boot.rotation.y*(1-hips),a.boot.rotation.z*(1-hips))
    a.boot.scale.set(1+.16*feet,1+.12*feet,1)
    a.shoulder.rotation.set(-.15*tuck,0,.04+.27*ready+.08*drive-.26*tuck)
    const attack=right?sword:whip
    const reach=right?swing:drive
    const aim=(chase ? Math.PI : side ? Math.PI/2 : 2.57)-rig.frame.rotation.x-chest.rotation.x
    const rest=show?.23:deck>.5?.51:.49
    let arm=rest+.23*deck, yaw=0, roll=show?.30:.38, elbow=show?.24:.73+.51*deck
    if(attack){
      // Descending cut, rising backhand, then a full horizontal sweep.
      // The left arm casts overhand, sidearm and finally across the body.
      arm+=ready*(high?1.65:reverse?-.69:1.0)
      roll+=ready*(high?.45:reverse?.86:1.15)
      yaw+=(high?-.42:reverse?.86:-1.12)*ready
      arm=mix(arm,aim-(high?.55:reverse?-.10:.24),reach)
      yaw+=reach*(high?.58:reverse?-.54:.19)
      roll=mix(roll,high?.11:reverse?.61:.24,reach)
      elbow=mix(elbow+.64*ready,.16,reach)
    }else{
      arm-=.41*drive
      roll+=.4*drive
    }
    // Fold the upper arms with the rotating torso. A second hinge
    // brings the wrists forward underneath the wings, clear of the tail.
    const shoulderPitch=mix(arm,1.13,tuck)-chest.rotation.x*arch-.24*perch
    a.arm.rotation.set(shoulderPitch,yaw*(1-tuck),mix(roll,.33,tuck),'YXZ')
    a.elbow.rotation.set(mix(elbow,.46,tuck)+1.27*perch,0,0)
    a.hand.rotation.set(-.08*(1-tuck)-.94*perch,0,0)
    a.hand.scale.setScalar(1-.48*claws)
    const claw=a.talons!
    claw.position.set(13*(1-claws),-15-18*claws,-3*claws)
    claw.rotation.set(-.98*claws,-Math.PI*.5*(1-claws),.12*(1-claws),'YXZ')
    claw.scale.setScalar(.72+.38*claws)
    if(right){
      d.saber.rotation.x=mix((show?-1.38:-.9)-arm*.37-.62*deck,-1.35,tuck)+(sword?(.71*cut*ready-.30*cut*swing):0)
      d.saber.rotation.y=mix(show?-.8:-.46,-.09,tuck)+(sword?(.54*ready+.96*swing)*cut:0)
      d.saber.rotation.z=(sword?.96*(swing-ready):0)+.43
      if(!show && deck<1 && tuck<1){
        // Solve the grip after the shoulder twist. Keeping the cutting
        // plane in the flight frame prevents a backhand pointing directly
        // into the camera and collapsing to the width of the guard.
        const wind=sword?ready:0, hit=sword?swing:0
        const {wrist,guide,next,forward}=d
        wrist.copy(rig.frame.quaternion).multiply(chest.quaternion)
          .multiply(a.arm.quaternion).multiply(a.elbow.quaternion).multiply(a.hand.quaternion)
        if(side){
          const tilt=-.83+(high?2.21:reverse?-.49:1.49)*wind+(high?.34:reverse?1.77:.86)*hit
          next.set(.18+(high?.15:reverse?.38:.74)*wind-(high?.25:reverse?.1:.65)*hit,
            Math.sin(tilt),-Math.cos(tilt))
        }else{
          const tilt=chase ? -.74 : -.39
          const angle=tilt+(high?1.91:reverse?-.95:.42)*wind+(high?-.36:reverse?1.42:2.96)*hit
          next.set(Math.cos(angle),Math.sin(angle),chase?-.56-.42*hit:-.29-.43*hit)
        }
        guide.setFromUnitVectors(forward,next.normalize()).premultiply(wrist.invert())
        d.saber.quaternion.slerp(guide,(1-deck)*(1-tuck))
      }
    }
  }
  // Run the flexible lead from the right waist socket to the pommel in
  // chest space. Slack hangs beneath the wrist and reels in with the saber.
  const {next,last,axis}=d
  if(tuck<1){
    d.saber.localToWorld(d.target.set(0,0,19))
    chest.worldToLocal(d.target)
    last.set(15,3,10)
    const slack=Math.max(9,54-.32*last.distanceTo(d.target))*(1-tuck)
    for(let i=0;i<d.cable.length;i++){
      const u=(i+1)/d.cable.length, bend=4*u*(1-u), part=d.cable[i]
      next.set(mix(15,d.target.x,u)+bend*21,mix(3,d.target.y,u)-slack*bend,
        mix(10,d.target.z,u)+bend*(8+4*wave))
      part.position.copy(last)
      const length=last.subVectors(next,last).length()
      if(length>.0001)part.quaternion.setFromUnitVectors(axis,last.normalize())
      part.scale.set(1-tuck,length/10,1-tuck)
      last.copy(next)
    }
  }else for(const part of d.cable)part.scale.setScalar(.0001)
  // Resolve the cuff in pelvis space, then slide the shield around the
  // left flank. Rotation and translation are reversible at every fold.
  const shield=d.shield
  if(dock<1){
    d.socket.updateWorldMatrix(true,false)
    d.pelvis.updateWorldMatrix(true,false)
    d.relative.copy(d.pelvis.matrixWorld).invert().multiply(d.socket.matrixWorld)
    d.relative.decompose(shield.position,shield.quaternion,shield.scale)
    shield.position.lerp(next.set(0,-3,20),dock)
    shield.position.z+=Math.sin(dock*Math.PI)*23
    shield.quaternion.slerp(d.dockRotation,dock)
  }else{
    shield.position.set(0,-3,20)
    shield.quaternion.copy(d.dockRotation)
    shield.scale.set(-1,1,1)
  }
  // One continuous shield-to-tip curve. Stretch each beveled link along
  // its own axis, keeping the scales interlocked during long-range casts.
  const cast=whip && tip ? (1-tuck)*ease(.17,.54,phase)*(1-ease(.59,.98,phase)) : 0
  if(tip && cast)d.shield.worldToLocal(d.target.copy(tip))
  else d.target.set(0,0,0)
  last.set(0,-45,0)
  for(let i=0;i<d.links.length;i++){
    const u=(i+1)/d.links.length, link=d.links[i]
    const bend=Math.sin(Math.PI*u)
    const ripple=reduced?0:Math.sin(u*6-time*.004)
    const swingBack=Math.sin(1.7*u)
    const along=mix(.82*u+.18*u*u,u,flat)
    next.set(mix((21+17*wave)*u+36*bend, -8*u+7*ripple*u,flat),
      -45-mix(79*swingBack-52*u*u,160*u,flat),
      mix(106*u*u+14*ripple*u,-10*u-22*bend+10*ripple*u,flat))
    const arc=cast*bend*(1.1-.58*cast)
    next.x=mix(next.x,d.target.x*along,cast)+(high?42:reverse?-111:98)*arc
    next.y=mix(next.y,-45+(d.target.y+45)*along,cast)+(high?-125:reverse?97:-27)*arc
    next.z=mix(next.z,d.target.z*along,cast)+(high?15:reverse?52:-73)*arc
    link.position.copy(last)
    const length=last.subVectors(next,last).length()
    if(length>.0001)link.quaternion.setFromUnitVectors(axis,last.normalize())
    const width=(1-u*.39)*(1+.32*cast+.37*flat)
    link.scale.set(width,Math.max(.1,length/9.45),width)
    last.copy(next)
  }
}
