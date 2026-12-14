import {
  BufferGeometry, Float32BufferAttribute, Color, Group, Mesh, MeshStandardMaterial,
  MeshBasicMaterial, LineSegments, ShaderMaterial, AdditiveBlending, DoubleSide,
} from 'three'
import type { ChaseView } from './chaseView'

// Build the deck in metres. Panels share two draw calls, including the
// beveled shoulders, island bridges, inset hangars, catwalks and runway lights.
class Plating {
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private paint = new Color()
  plate(x: number, y: number, z: number, w: number, h: number, d: number, paint: number,
    bevel = 0, slope = 0) {
    const start = this.positions.length / 3
    const b = Math.min(bevel, w * 0.23, h * 0.5, d * 0.23)
    this.paint.setHex(paint)
    const c = Math.cos(slope), s = Math.sin(slope)
    const ring = (top: number, inset: number) => {
      for (let i=0; i<4; i++) {
        const dx = (i === 0 || i === 3 ? -1 : 1) * (w * 0.5 - inset)
        const dz = (i < 2 ? 1 : -1) * (d * 0.5 - inset)
        this.positions.push(x + dx*c - top*s, y + dx*s + top*c, z + dz)
        this.colors.push(this.paint.r, this.paint.g, this.paint.b)
      }
    }
    const face = (a: number, p: number, q: number, r: number) =>
      this.indices.push(start+a,start+p,start+q,start+a,start+q,start+r)
    ring(-h * 0.5, 0)
    if (b) ring(h * 0.5 - b, 0)
    ring(h * 0.5, b)
    const top = b ? 8 : 4
    face(3,2,1,0)
    face(top,top+1,top+2,top+3)
    for (let i = 0; i < top; i++) {
      const next = i % 4 === 3 ? i-3 : i+1
      face(i,next,next+4,i+4)
    }
  }
  geometry() {
    const buffer = new BufferGeometry()
    buffer.setAttribute('position', new Float32BufferAttribute(this.positions,3))
    buffer.setAttribute('color', new Float32BufferAttribute(this.colors,3))
    buffer.setIndex(this.indices)
    // Hard normals preserve the break between a plate and its chamfer.
    const flat = buffer.toNonIndexed()
    flat.computeVertexNormals()
    buffer.dispose()
    return flat
  }
}

function buildCarrier() {
  const steel = new Plating(), lights = new Plating()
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
  const body = new Mesh(steel.geometry(),new MeshStandardMaterial({vertexColors:true, roughness:.54,metalness:.42,side:DoubleSide}))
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
      diffuseColor.rgb *= tint * mix(ambient,1.-rail*.68,floorMix);
      diffuseColor.rgb += floorMix * lamp * runner * vec3(.01,.105,.15);
    `)
  }
  const signals = new Mesh(lights.geometry(), new MeshBasicMaterial({vertexColors:true,toneMapped:false}))
  const root = new Group()
  root.add(body,signals)
  return {root,dispose() {
    body.geometry.dispose()
    body.material.dispose()
    signals.geometry.dispose()
    signals.material.dispose()
  }}
}

/** Nearby dust has finite depth. Distant suns, galaxies and planets stay on
 * the orbital renderer, so they never accelerate through the windshield. */
function buildDrift() {
  const data = new Float32Array(240 * 2 * 3)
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
    uniforms:{ travel:{value:0}, speed:{value:0} },
    vertexShader:`
      uniform float travel, speed;
      varying float alpha;
      void main() {
        float nearEnd = step(1.5,position.z);
        float q = fract(position.z-travel);
        float z = q*5.4 - 1.12;
        float intensity = smoothstep(0.,.12,q) * (1.-smoothstep(.48,1.,q));
        alpha = intensity * mix(.4,.06,nearEnd);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy,-z-nearEnd*(.013+.078*speed),1.);
      }`,
    fragmentShader:`varying float alpha;
      void main() { gl_FragColor=vec4(.57,.82,1.,alpha); }`,
  })
  const dust = new LineSegments(geometry, material)
  dust.frustumCulled=false
  return dust
}

export class ChaseScenery {
  private readonly carrier = buildCarrier()
  private readonly dust = buildDrift()
  readonly root = new Group()
  constructor() {
    this.root.add(this.carrier.root,this.dust)
  }
  update(view: ChaseView, w: number, h: number) {
    const deck = this.carrier.root
    deck.visible = view.deck !== undefined
    if (deck.visible) {
      const travel = view.deck ?? 0
      deck.scale.setScalar(h/100)
      deck.rotation.x = .065
      deck.position.set(w/2,h*(.252 - travel*.065 - .68*view.launch**2),travel*h)
    }
    const dust = this.dust
    dust.visible = !view.reduced && !deck.visible
    dust.position.set(w/2,h*.62,0)
    dust.scale.setScalar(h)
    dust.material.uniforms.travel.value = view.distance
    dust.material.uniforms.speed.value = view.speed
  }
  dispose() {
    this.root.removeFromParent()
    this.carrier.dispose()
    this.dust.geometry.dispose()
    this.dust.material.dispose()
  }
}
