import { ChaseStrike, type StrikeFrame } from './chaseStrike'
import { ChaseDebris, type DebrisFrame } from './chaseDebris'
import { ChasePhenomena, type PhenomenaFrame } from './chasePhenomena'
import { cutMesiahBay } from './mesiahBay'
import { Plating } from './chasePlating'
import { createDeckCrew } from './chaseCrew'
import { flightPaint } from './flightPanelAtlas'
import {
  BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  MeshBasicMaterial, PlaneGeometry, LineSegments, ShaderMaterial, AdditiveBlending, DoubleSide,
} from 'three'
import type { ChaseView } from './chaseView'
import type { Shot } from './types'
import { createChaseTracers, type ProjectileFrame } from './chaseTracers'

// Build the deck in metres. Panels share two draw calls, including the
// beveled shoulders, island bridges, inset hangars, catwalks and runway lights.
function buildCarrier(root: Group) {
  const hull = root.children[0]
  if (!(hull instanceof Mesh)) throw new Error('Missing Mesiah hull')
  // Flight-frame +Y points toward the bow and +Z is deck elevation.
  hull.geometry = cutMesiahBay(hull.geometry)
  hull.rotation.x = -Math.PI/2
  hull.scale.set(5.4,3.54,5.5)
  hull.position.set(0,22,-302)
  hull.material = hull.material.clone()
  hull.material.roughness = .48
  hull.material.metalness = .36
  hull.material.emissiveIntensity = .09
  const steel = new Plating(true), lights = new Plating()
  const ink = 0x101923, iron = 0x354558, pewter = 0x728294, alloy = 0x9da9b4
  const ember = 0xffb13d, blue = 0x92ebff, stripe = 0xeba842
  steel.plate(0,-39,-340,208,72,860,iron,13)
  steel.plate(0,-7,-340,103,13,874,ink,2)
  // Aft approach. Deep-set drive housings, hangar doors and a lit guide
  // slope make the size of the ship readable before the runway comes into view.
  steel.plate(0,-38,91,203,60,6,ink,1)
  steel.plate(0,-37,96,66,51,7,iron,1)
  steel.plate(0,-30,100,54,28,4,pewter,.8)
  steel.plate(0,-30,103,49,24,4,ink,.75)
  for(let i=-4;i<=4;i++) {
    steel.plate(i*5.3,-34,105,4.9,15,1.1,iron,.15)
    lights.plate(i*5.3,-20,105,4,.68,1.3,blue)
    lights.plate(i*9.8,-4.6,98,4.5,.82,2,ember)
  }
  for(const sign of [-1,1]) {
    for(let i=0;i<2;i++) {
      const x = (49+33*i)*sign
      steel.plate(x,-37,96,31,54,13,pewter,2.4)
      steel.plate(x,-37,103,28,47,6,iron,1)
      for (const h of [-25,-48]) {
        steel.plate(x,h,107,26,22,8,ink,1.5)
        steel.plate(x,h,111,23,19,3,0x215882,.5)
        lights.plate(x,h,113,20,16,1,0x1580c8)
        lights.plate(x,h,114,14,10,1,blue)
        for(let j=-2;j<=2;j++) steel.plate(x+j*4.3,h,115,.7,16,2,iron)
      }
      lights.plate(x,-11,103,14,.8,1,0xfa5025)
    }
    steel.plate(70*sign,-65,97,56,4,9,pewter,.9)
    lights.plate(70*sign,-63,102,38,.65,.8,blue)
  }
  // Segmented launch track, recessed rails and two landing strips.
  for (let i=0; i<34; i++) {
    const z = 79 - 25*i
    steel.plate(0,-1.5,z,15,3,24.6,i%3 ? iron : 0x44596b,0.36)
    if (!(i%2)) steel.plate(0,0.06,z,0.55,0.09,14,alloy)
    for (const side of [-1,1]) {
      steel.plate(26*side,-1.6,z,34.8,3.2,24.8,i%4 ? 0x556679 : 0x677786,0.42)
      steel.plate(8*side,0,z,0.32,0.2,24.8,pewter)
      steel.plate(17*side,0.1,z,0.75,0.12,24.7,alloy)
      steel.plate(36*side,0.12,z,1.2,0.12,24.8,stripe)
      steel.plate(39*side,0.12,z,0.28,0.12,24.8,stripe)
      steel.plate(27*side,0.06,z,9,0.16,0.55,iron)
      lights.plate(13*side,0.22,z,0.45,0.25,4.2,blue)
      lights.plate(41*side,0.22,z,1,0.23,5.6,ember)
      if (i%3===0) {
        steel.plate(20*side,0.12,z,2.2,0.18,8,alloy)
        steel.plate(24*side,0.12,z,2.2,0.18,8,alloy)
      }
    }
  }
  for (const side of [-1,1]) {
    steel.plate(58*side,1,-330,29,8,842,ink,2)
    steel.plate(84*side,9,-330,33,32,830,iron,7)
    steel.plate(126*side,-27,-292,61,31,564,iron,12)
    for (let i=0; i<16; i++) {
      const z = 52-i*50
      steel.plate(55*side,5,z,21,7,48,pewter,1.5)
      steel.plate(63*side,12,z,11,15,42,iron,1.5)
      steel.plate(80*side,24,z,34,13,47,i%3 ? pewter : alloy,3)
      steel.plate(47*side,6,z,1,6,45,0xb6c5d0,0.3)
      steel.plate(56*side,14,z,6,13,31,ink,1)
      lights.plate(52.9*side,17,z,0.38,0.75,23,blue)
      for (let j=0;j<4;j++) {
        steel.plate(52*side,12,z+12-j*8,8,8,1.5,iron,0.25,side*0.52)
        steel.plate(76*side,31,z+14-j*8,11,1,4,ink,0.3)
      }
      if (i%2===0) {
        // Angled launch gantries with a suspended service rail.
        steel.plate(56*side,24,z,8,41,8,pewter,1,side*0.24)
        steel.plate(46*side,47,z,26,7,9,iron,1.3,-side*0.47)
        steel.plate(37*side,52,z,8,6,9,alloy,0.8)
        steel.plate(46*side,47,z+4.5,20,3.3,1.1,ink,.2,-side*.47)
        lights.plate(46*side,47,z+5.1,17,.42,.42,blue,0,-side*.47)
        steel.plate(56*side,24,z+4,4,34,1.3,iron,.2,side*.24)
        for(let j=0;j<4;j++){
          const dy = 5*j-7.5
          steel.plate((56-dy*.24)*side,24+dy,z+4.65,5,1.3,1,alloy,.19,side*.24)
        }
        for(let j=0;j<3;j++) lights.plate((34.5+j*2.4)*side,51,z+4.6,1.55,.89,.52,ember)
        lights.plate(37*side,48.85,z,6,0.35,5,blue)
        lights.plate(37*side,55.6,z,1,1.6,1,0xff4831)
      }
      if (i%4===1) {
        const tall = i===5 || i===9
        const top = tall ? 108 : 70
        steel.plate(91*side,30,z,36,26,65,iron,5)
        steel.plate(87*side,top/2,z,17,top,29,pewter,3,side*0.105)
        steel.plate(80*side,top-10,z,34,14,43,iron,2.5)
        steel.plate(79*side,top-1,z,33,6,40,ink,1)
        for(let j=0;j<10;j++) lights.plate((66+j*2.9)*side,top,z+20.1,2.1,0.74,0.45,j%3 ? blue : ember)
        steel.plate(80*side,top+3,z,37,3,46,alloy,0.8)
        for(let j=0;j<3;j++) {
          steel.plate((80+j*4)*side,top+12,z,0.84,21+j*5,0.84,alloy)
          lights.plate((80+j*4)*side,top+23+j*2.5,z,1,1.8,1,0xff4c34)
        }
      }
    }
    for (let k=0;k<5;k++) {
      steel.plate(110*side,-6,-92-k*109,54,18,101,pewter,5)
      steel.plate(120*side,4,-92-k*109,22,5,80,iron,2)
    }
  }
  // Mesiah's internal launch bay extends through the middle of the
  // carrier. Leave the forward deck exposed beyond the pressure collar.
  steel.plate(0,69,-147,145,19,516,iron,4)
  for (const side of [-1,1]) {
    steel.plate(side*67,34,-147,17,68,516,ink,3)
    steel.plate(side*51,52,-147,26,15,516,iron,2,side*.71)
    steel.plate(side*34,59,-147,5,6,516,ink,1)
    lights.plate(side*34,55.85,-147,1.25,.3,515,blue)
    steel.plate(side*7,59,-147,3,4,515,0x182539,1)
    for (let i=0;i<13;i++) {
      const z=86-i*40
      steel.plate(18*side,60,z,26,2.6,39,pewter,.9)
      steel.plate(12.5*side,58.5,z,6,1.3,32,ink,.4)
      lights.plate(12.5*side,57.73,z,2.2,.26,24,0xd3f5ff)
      steel.plate(26*side,57,z,9,4,39,iron,.8)
      steel.plate(52*side,29,z,13,22,38,iron,1.3)
      steel.plate(45*side,30,z,1.2,16,31,ink,.2)
      steel.plate(44*side,26,z,2,6,33,0x3a566d,.5)
      for (let k=0;k<6;k++) {
        const line=z-12.5+k*5
        steel.plate(44*side,33,line,1,8,4.45,0x1a3449,.17)
        lights.plate(43.42*side,34,line,.21,1.3,3.55,(i+k)%5===0?ember:blue)
        steel.plate(25*side,54.8,line,6,.8,2,ink)
      }
      // Service galleries, recessed access panels and cable bundles.
      steel.plate(side*43.8,18,z,3,1.5,36,alloy,.28)
      steel.plate(side*42.5,21,z,.42,.43,36,pewter)
      for (let k=-2;k<=2;k++) {
        steel.plate(side*42.5,19.7,z+7*k,.4,3,.44,alloy)
        steel.plate(side*43,11+k*1.05,z,1.42,.91,37,k===1?0xac5b2e:pewter,.19)
        steel.plate(side*42.1,10.8,z+6*k,.72,6.3,.66,iron)
      }
      steel.plate(side*26,54.6,z,1.8,2.8,34,pewter,.5)
      steel.plate(side*23,54.47,z,.94,1.1,37,0xb37039,.19)
      if (i<7) {
        // Tow carts and power cabinets along the outer yellow line.
        const x=side*36, dock=z-7
        steel.plate(x,.22,dock,9.5,.11,14,ink)
        steel.plate(x,2.1,dock,7,2.35,12,iron,.43)
        steel.plate(x,3.72,dock-1,6.6,2.16,9.6,i%2?stripe:alloy,.46)
        steel.plate(x,4.92,dock-3,6.7,.62,4.7,ink,.18)
        for (const s of [-1,1]) {
          steel.plate(x+3*s,1.38,dock+3.8,1.48,2.46,2.36,ink,.36)
          steel.plate(x+3*s,1.38,dock-3.8,1.48,2.46,2.36,ink,.36)
          lights.plate(x+2.3*s,2.31,dock+6.08,1.27,.47,.21,ember)
        }
        steel.plate(x,5.91,dock+.62,4.5,2.6,1.37,ink,.23)
        lights.plate(x,6,dock+1.32,3.6,1.3,.13,blue)
        steel.plate(x+side*4.8,6.3,dock,.46,12,.55,alloy)
        lights.plate(x+side*4.8,12.36,dock,.89,.92,.86,ember)
      }
      // Armoured transverse frames, alternating work lamps and hazard paint.
      steel.plate(19.5*side,57,z-19,39,7,3,iron,.65)
      steel.plate(19.5*side,56.4,z-17.5,39,2,.6,0x8093a5)
      steel.plate(39.7*side,46,z-19,8,27,4,pewter,1,side*.56)
      steel.plate(39.7*side,46,z-16.7,4,21,.7,ink,.16,side*.56)
      lights.plate(39.7*side,46,z-16.25,1.1,16,.24,i%3?blue:ember,0,side*.56)
      steel.plate(45*side,21,z-19,8,32,5,iron,1)
      lights.plate(40.85*side,22,z-19,.36,11,2.6,ember)
      for(let k=0;k<4;k++)steel.plate(44*side,12+k*1.75,z-16.36,5,.84,.46,k%2?stripe:ink,0,side*.32)
    }
    // Tie the recovery aperture into the swept shoulders of Mesiah.
    for (let k=0;k<3;k++) {
      const xc=side*(111+k*9)
      steel.plate(xc,32-k*6,85-k*5,18,69-k*9,31,pewter,3.1,-side*.27)
      steel.plate(xc,31-k*6,102-k*5,13,65-k*9,4,iron,1.1,-side*.27)
      steel.plate(xc,31-k*6,105-k*5,3,58-k*9,2,k===1?stripe:alloy,.3,-side*.27)
    }
    steel.plate(46*side,60,114,14,32,7,pewter,1.4,side*.72)
    steel.plate(46*side,60,118,3.8,27,1.2,stripe,.3,side*.72)
    // Exterior armor and navigation bars around the recovery aperture.
    steel.plate(side*78,44,94,60,65,27,pewter,6)
    steel.plate(side*77,44,109,50,54,4,ink,.8)
    for(let k=0;k<6;k++) {
      steel.plate(side*78,23+k*8,112,45,6,3,pewter,.65)
      lights.plate(side*77,23+k*8,114,37,1,.9,k===5?ember:blue)
      steel.plate(side*56,22+k*8,114,4.5,4,2,k%2?iron:stripe,.5)
    }
    lights.plate(side*46,25,109,.92,48,2,blue)
  }
  steel.plate(0,66,104,131,20,16,iron,3)
  lights.plate(0,57,113,80,1,1.2,blue)
  steel.plate(0,55,-402,109,10,8,iron,2)
  lights.plate(0,50,-397,74,1,1.3,blue)
  const doors = [-1,1].map(side=>{
    const slab = new Plating()
    slab.plate(0,30,0,50.4,62,5,0x283c50,1.2)
    for (let i=0;i<5;i++) {
      const y = 6+i*11.6
      slab.plate(0,y,3,45,11.2,2,0x465664,.6)
      slab.plate(0,y,4.2,38,6.2,.7,0x253547,.18)
      slab.plate(0,y,4.7,24,1.2,.35,0x6d8797)
      slab.plate(-side*19,y,4.85,4.3,1,.46,ember,0,side*.72)
    }
    slab.plate(-side*24,29,4.1,2,57,2,ink)
    slab.plate(-side*24,29,5.4,.71,56,.7,blue)
    return new Mesh(slab.geometry(),new MeshBasicMaterial({vertexColors:true}))
  })
  const shadow = new Mesh(new PlaneGeometry(54,62),new ShaderMaterial({
    transparent:true, depthWrite:false, side:DoubleSide,
    uniforms:{ opacity:{value:1}, bootSpan:{value:0} },
    vertexShader:`varying vec2 plane;
      void main(){plane=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 plane; uniform float opacity,bootSpan;
      void main(){
        vec2 q=plane*vec2(1.,1.1);
        float wing=length(vec2(q.x*1.6,(q.y+abs(q.x)*.46)*4.2));
        float hull=length(q*vec2(3.35,1.68));
        float occlusion=1.-smoothstep(.14,.67,min(wing,hull));
        if(bootSpan>0.) {
          vec2 offset=vec2(abs(plane.x)-bootSpan,plane.y+.045);
          float soles=1.-smoothstep(.22,1.,length(offset*vec2(15.,7.)));
          gl_FragColor=vec4(.004,.009,.016,opacity*(.72*soles+.21*occlusion));
          return;
        }
        float exhaust=1.-smoothstep(0.,.13,length(vec2(abs(q.x)-.084,(q.y+.25)*.48)));
        gl_FragColor=vec4(mix(vec3(.006,.009,.018),vec3(.09,.64,1.),exhaust),opacity*(occlusion*.78+.37*exhaust));
      }`,
  }))
  shadow.rotation.x=-Math.PI/2
  const body = new Mesh(steel.geometry(),new MeshStandardMaterial({map:flightPaint(),vertexColors:true, roughness:.54,metalness:.42,side:DoubleSide}))
  // World-scale brushing, contact falloff beside the walls and reflected
  // light from the landing guides. No texture load or additional pass.
  body.material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vDeck;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvDeck = position;')
    shader.fragmentShader = 'varying vec3 vDeck;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 point = abs(vDeck);
      float rail = smoothstep(32.,44.,point.x);
      float floorMix = 1. - smoothstep(0.4,9.,point.y);
      float grain = fract(dot(floor(point*vec3(7.,5.,.54)),vec3(.732,.493,.368)));
      float detail = 1.-smoothstep(.08,.28,length(fwidth(vDeck)));
      float tint = .84 + .16*grain*detail;
      float ambient = mix(.66,1.,smoothstep(7.,54.,point.y));
      float lamp = 1./(1.+.11*pow(abs(point.x-13.),2.));
      float runner = 1.-smoothstep(.6,8.,abs(mod(vDeck.z+8.5,25.)-12.5));
      float inside = smoothstep(-412.,-389.,vDeck.z);
      float frame = 1.-smoothstep(1.3,6.,abs(mod(vDeck.z-7.,40.)-20.));
      float spill = smoothstep(31.,45.,point.x) * (1.-smoothstep(45.,59.,point.x));
      diffuseColor.rgb *= tint * mix(ambient,1.-rail*.68,floorMix) * (1.-inside*(.19+.44*frame));
      diffuseColor.rgb += vec3(.025,.092,.135) * spill * inside * (1.-frame) * (1.-smoothstep(0.,16.,abs(vDeck.y-32.)));
      // Soft pools beneath the overhead work lights and amber edge markers.
      float apron = 1. / (1.+.052*(point.x-40.)*(point.x-40.));
      float panel = 1. / (1.+.009*(point.x-13.)*(point.x-13.));
      diffuseColor.rgb += floorMix * (lamp * runner * vec3(.018,.16,.24)
        + panel * inside * (1.-frame) * vec3(.045,.065,.084)
        + apron * runner * vec3(.16,.064,.012));
    `)
  }
  const signals = new Mesh(lights.geometry(), new MeshBasicMaterial({vertexColors:true,toneMapped:false}))
  const crew=createDeckCrew()
  // Both co-op pilots share the plane geometry and have separate footprints.
  const wingman=shadow.clone()
  wingman.material=shadow.material.clone()
  const shadows=[shadow,wingman]
  root.add(body,signals,...shadows,crew.mesh,...doors)
  return {root,doors,shadows,crew,dispose() {
    hull.geometry.dispose()
    hull.material.dispose()
    crew.dispose()
    for(const door of doors){door.geometry.dispose();door.material.dispose()}
    shadow.geometry.dispose()
    for (const contact of shadows) contact.material.dispose()
    body.geometry.dispose()
    body.material.dispose()
    signals.geometry.dispose()
    signals.material.dispose()
  }}
}

/** Nearby dust has finite depth. Distant suns, galaxies and planets stay on
 * the orbital renderer, so they never accelerate through the windshield. */
function buildDrift() {
  const data = new Float32Array(336 * 2 * 3)
  let seed = 3
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i<data.length; i+=6) {
    const x = (random() - .5) * 6.8, y = (random() - .5) * 3.9, z = random()
    data.set([x,y,z,x,y,z+2],i)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(data,3))
  const material = new ShaderMaterial({
    transparent:true, depthWrite:false, blending:AdditiveBlending,
    uniforms:{ travel:{value:0}, speed:{value:0}, visibility:{value:1}, sunX:{value:0} },
    vertexShader:`
      uniform float travel, speed, visibility, sunX;
      varying float alpha, warm;
      void main() {
        float nearEnd = step(1.5,position.z);
        float seed = fract(dot(position.xy,vec2(17.29,23.57)));
        float q = fract(position.z-travel*(.66+.56*seed));
        float z = q*6.8 - 1.10;
        float intensity = smoothstep(.015,.115,q) * (1.-smoothstep(.43,.99,q));
        warm = smoothstep(-.2,1.2,position.x*sunX)*(.43+.57*seed);
        alpha = intensity*visibility*mix(.27+.46*seed,.016,nearEnd);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy,-z-nearEnd*(.012+(.06+.21*seed)*speed),1.);
      }`,
    fragmentShader:`varying float alpha, warm;
      void main() { gl_FragColor=vec4(mix(vec3(.51,.76,1.),vec3(1.,.79,.48),warm),alpha); }`,
  })
  const dust = new LineSegments(geometry, material)
  dust.frustumCulled=false
  return dust
}

export type FlightEnvironment = DebrisFrame & PhenomenaFrame & ProjectileFrame & StrikeFrame

/** World effects share one camera and depth buffer with the live hulls.
 * The launch deck and nearby dust are allocated only for the chase view. */
export class FlightEffects {
  private readonly debris = new ChaseDebris()
  private readonly phenomena = new ChasePhenomena()
  readonly special = new ChaseStrike()
  private readonly tracers = createChaseTracers()
  readonly preparePaint = this.tracers.preparePaint
  readonly root = new Group()
  readonly submitted = new Set<Shot>()
  constructor() {
    this.root.add(this.debris.root,this.phenomena.root,this.tracers.root,this.special.root)
  }
  update(view:ChaseView|undefined,w:number,h:number,frame?:FlightEnvironment) {
    this.submitted.clear()
    this.root.visible=false
    if (!frame) return
    this.special.update(view,w,h,frame)
    this.debris.update(view,frame,w,h)
    this.phenomena.update(view,frame,w,h,this.submitted)
    this.tracers.update(view,frame,w,h,this.submitted)
    this.root.visible=this.special.root.visible || this.debris.root.visible || this.phenomena.root.visible || this.tracers.root.visible
  }
  dispose() {
    this.root.removeFromParent()
    this.submitted.clear()
    this.debris.dispose()
    this.special.dispose()
    this.phenomena.dispose()
    this.tracers.dispose()
  }
}

export class ChaseScenery {
  private carrier?: ReturnType<typeof buildCarrier>
  mesiah?: Group
  private shadowCount=0
  private readonly dust = buildDrift()
  readonly root = new Group()
  constructor() { this.root.add(this.dust) }
  mountCarrier(mesiah: Group) {
    this.carrier = buildCarrier(mesiah)
    this.mesiah = mesiah
    this.carrier.root.visible = false
    this.root.add(this.carrier.root)
  }
  placePilotShadow(x:number, bootSpan:number, contact:number) {
    const shadow=this.carrier?.shadows[this.shadowCount++]
    if(!shadow || contact<=0)return
    shadow.visible=true
    shadow.position.x=x
    shadow.material.uniforms.bootSpan.value=bootSpan/54
    shadow.material.uniforms.opacity.value*=contact
  }
  update(view: ChaseView, w: number, h: number) {
    const deck = this.carrier?.root
    const cx=view.eyeX(w), cy=h-view.eyeY(h)
    if (deck) deck.visible = view.deck !== undefined
    if (deck?.visible && this.carrier) {
      const travel = view.deck ?? 0
      deck.scale.setScalar(h/100)
      const rise=Math.max(0,(view.launch-.65)/.35)
      // Pitch the whole ship into alignment, including the hatch and lights.
      deck.rotation.x = .018 + .31*view.exterior
      deck.position.set(w/2,h*(.238-travel*.018-.86*rise*rise),travel*h)
      const {doors,shadows,crew}=this.carrier
      crew.mesh.visible=travel<2.72 && travel>-3.5
      if (crew.mesh.visible) crew.update(view.clock)
      doors[0].position.set(-25-54*view.opening,0,-191)
      doors[1].position.set(25+54*view.opening,0,-191)
      this.shadowCount=travel>-.76 && travel<7.52 ? 0 : shadows.length
      for(const shadow of shadows) {
        shadow.visible=false
        shadow.position.set(0,.48,-travel*100)
        shadow.material.uniforms.opacity.value=1-rise
      }
    }
    const dust = this.dust
    dust.visible = !view.reduced && view.deckLight<1
    dust.position.set(cx-view.cameraX*h,cy+(view.cameraY-.407)*h,0)
    dust.scale.setScalar(h)
    dust.material.uniforms.travel.value = view.distance
    dust.material.uniforms.sunX.value = view.sunSide
    dust.material.uniforms.speed.value = view.speed+.16*Math.abs(view.climb)
    dust.material.uniforms.visibility.value = 1-view.deckLight
  }
  dispose() {
    this.root.removeFromParent()
    this.carrier?.dispose()
    this.dust.geometry.dispose()
    this.dust.material.dispose()
  }
}
