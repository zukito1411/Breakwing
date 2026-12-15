import { Mesh, OrthographicCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderTarget } from 'three'
import type { Camera, WebGLRenderer } from 'three'
import type { PilotHullProtection } from './liveHullBridge'

export const BOSS_FORCE_FIELD_LAYER = 6
export const PILOT_FORCE_FIELD_LAYER = 7

export type PilotFieldFrame = PilotHullProtection & {
  x: number; y: number; size: number; extent: number; angle: number
}

const shellVertex = `
      uniform vec4 region;
      varying vec2 screenUv;
      varying vec2 localUv;
      void main() {
        screenUv = region.xy + uv * region.zw;
        localUv = (uv - .5) * region.zw;
        gl_Position = vec4(screenUv * 2. - 1., 0., 1.);
      }
    `

/** Trace the rendered hull alpha, including animated appendages and camera banking. */
export class BossForceField {
  readonly maskOnly = { value: false }
  private readonly mask = new WebGLRenderTarget(1, 1)
  // Integrate the silhouette in two axes. The horizontal pass only needs
  // one channel at half resolution. The final pass keeps the sharp, full
  // resolution hull edge and uses the filtered coverage for the outer rim.
  private readonly coverage = new WebGLRenderTarget(1, 1, { depthBuffer: false, format: RedFormat })
  private readonly filterScene = new Scene()
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera()
  private readonly geometry = new PlaneGeometry(2, 2)
  private readonly material = new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      hullMask: { value: this.mask.texture },
      filtered: { value: this.coverage.texture },
      span: { value: new Vector2() },
      pixel: { value: new Vector2(1, 1) },
      strength: { value: 0 },
      time: { value: 0 },
      region: { value: new Vector4(0, 0, 1, 1) },
      pilot: { value: new Vector4() },
      contact: { value: new Vector4() },
      heading: { value: new Vector2(1, 0) },
    },
    vertexShader: shellVertex,
    fragmentShader: `
      uniform sampler2D hullMask;
      uniform sampler2D filtered;
      uniform vec2 span;
      uniform vec2 pixel;
      uniform float strength;
      uniform float time;
      uniform vec4 pilot;
      uniform vec2 heading;
      uniform vec4 contact;
      varying vec2 screenUv;
      varying vec2 localUv;
      float hull(vec2 at) {
        if (at.x < 0. || at.x > 1. || at.y < 0. || at.y > 1.) return 0.;
        return texture2D(hullMask, at).a;
      }
      float rowPair(vec2 uv, float y) {
        vec2 offset = vec2(0., span.y*y);
        return texture2D(filtered,uv+offset).r + texture2D(filtered,uv-offset).r;
      }
      void main() {
        vec2 footprint = fwidth(screenUv) / pixel;
        float center = hull(screenUv);
        if (center > .96) discard;
        bool isPilot = pilot.z > 0.;
        bool hasField = pilot.x > 0.;
        bool hasShield = pilot.y > 0.;
        bool linked = hasField && hasShield;
        float shell = isPilot ? pilot.z : 1.;
        vec2 refraction = screenUv;
        float wave = 0.;
        if(isPilot && contact.z>0.){
          // Refract the same projected silhouette used for the shield edge.
          // The travelling compression starts on the struck side and decays.
          vec2 pt = localUv/pixel;
          vec2 delta = pt - contact.xy*contact.w*.39;
          float phase = length(delta)/contact.w - (1.-contact.z)*.88;
          wave = contact.z*(1.-smoothstep(.015,.2,abs(phase)));
          refraction += pixel*delta/max(1.,length(delta))*wave*3.2;
        }
        float coverage = 0.;
        float weight = 0.;
        for (int i=0; i<6; ++i) {
          float t = (float(i)+.5)/6.;
          coverage += rowPair(refraction,t)*(1.-t*t);
          weight += 2.*(1.-t*t);
        }
        coverage /= weight;
        if (coverage < .004) discard;
        float veil = smoothstep(.004,.068,coverage);
        float glass = smoothstep(.068,.176,coverage);
        float rim = veil * (1.-glass);
        vec2 p = screenUv / pixel;
        if (isPilot) {
          p = (localUv + refraction-screenUv) / pixel;
          p = vec2(dot(p, heading), dot(p, vec2(-heading.y, heading.x)));
        }
        vec2 scale = vec2(1., 1.73205);
        float pitch = 12. * clamp(shell,.85,1.25);
        vec2 a = mod(p / pitch, scale) - scale * .5;
        vec2 b = mod(p / pitch - scale * .5, scale) - scale * .5;
        vec2 cell = abs(dot(a,a) < dot(b,b) ? a : b);
        float edgeDistance = (.5-max(cell.x,dot(cell,vec2(.5,.8660254)))) * pitch;
        float aa = .55 * max(footprint.x,footprint.y);
        float hex = 1.-smoothstep(.4-aa,.4+aa,edgeDistance);
        float sweep = pow(max(0., sin(p.y * .022 + p.x * .012 - time * .004)), 10.);
        float alpha = (veil * .12 + glass * (.10 + hex * .22) + rim * (.59 + .26 * sweep))
          * (1. - center) * strength;
        float edge = clamp(rim + hex * .26 + sweep * .23, 0., 1.);
        vec3 base = vec3(.20, .78, .77);
        vec3 light = vec3(.70, 1., .99);
        if (linked) {
          base = vec3(.55, .34, .94);
          light = vec3(.90, .79, 1.);
        } else if (hasShield) {
          base = vec3(.92, .54, .13);
          light = vec3(1., .93, .67);
        }
        vec3 color = mix(base, light, min(1.,edge+wave));
        alpha += (1.-alpha)*wave*.7;
        if (linked) {
          float inner = glass * (1.-smoothstep(.185,.315,coverage));
          float gold = inner * (.36 + .15 * sweep) * (1. - center) * strength;
          color = mix(color, vec3(1., .87, .48), gold / max(.001, alpha + gold));
          alpha += gold * (1. - alpha);
        }
        gl_FragColor = vec4(color, alpha);
      }
    `,
  })

  private readonly filter = new ShaderMaterial({
    depthTest:false, depthWrite:false, toneMapped:false,
    uniforms:{
      hullMask:this.material.uniforms.hullMask,
      region:this.material.uniforms.region,
      span:this.material.uniforms.span,
    },
    vertexShader:shellVertex,
    fragmentShader:`
      uniform sampler2D hullMask;
      uniform vec2 span;
      varying vec2 screenUv;
      float columns(float x) {
        vec2 offset = vec2(span.x*x,0.);
        return texture2D(hullMask,screenUv+offset).a + texture2D(hullMask,screenUv-offset).a;
      }
      void main() {
        float sum = 0.;
        float weight = 0.;
        for (int i=0; i<8; ++i) {
          float t = (float(i)+.5)/8.;
          sum += columns(t)*(1.-t*t);
          weight += 2.*(1.-t*t);
        }
        gl_FragColor = vec4(sum/weight,0.,0.,1.);
      }
    `,
  })

  constructor() {
    const blur = new Mesh(this.geometry, this.filter)
    blur.frustumCulled = false
    this.filterScene.add(blur)
    const quad = new Mesh(this.geometry, this.material)
    quad.frustumCulled = false
    this.scene.add(quad)
  }

  prepare(renderer: WebGLRenderer) {
    return Promise.all([
      renderer.compileAsync(this.filterScene, this.camera),
      renderer.compileAsync(this.scene, this.camera),
    ])
  }

  resize(renderer: WebGLRenderer, width: number, height: number) {
    // One reusable silhouette for all modes. Match the canvas on phones,
    // bounded to 1280 on the long side, independent of the main render size.
    const scale = Math.min(renderer.domElement.width / width, 1280 / Math.max(width, height))
    this.mask.setSize(Math.max(1, Math.ceil(width * scale)), Math.max(1, Math.ceil(height * scale)))
    this.material.uniforms.pixel.value.set(1 / width, 1 / height)
    const sampling = Math.min(.5, scale * .5)
    this.coverage.setSize(Math.ceil(width * sampling), Math.ceil(height * sampling))
    renderer.initRenderTarget(this.mask)
    renderer.initRenderTarget(this.coverage)
  }

  private readonly enemyRegion = new Vector4()
  resetBounds() { this.enemyRegion.set(1,1,0,0) }
  include(x: number, y: number, extent: number) {
    const box=this.enemyRegion, pixel=this.material.uniforms.pixel.value
    box.x=Math.min(box.x,Math.max(0,(x-extent)*pixel.x))
    box.y=Math.min(box.y,Math.max(0,1-(y+extent)*pixel.y))
    box.z=Math.max(box.z,Math.min(1,(x+extent)*pixel.x))
    box.w=Math.max(box.w,Math.min(1,1-(y-extent)*pixel.y))
  }

  draw(renderer: WebGLRenderer, world: Scene, camera: Camera, strength: number, time: number, pilot?: PilotFieldFrame) {
    const layers = camera.layers.mask
    const autoClear = renderer.autoClear
    const autoReset = renderer.info.autoReset
    const uniforms = this.material.uniforms
    let layer = BOSS_FORCE_FIELD_LAYER
    if (pilot) {
      layer = PILOT_FORCE_FIELD_LAYER
      const { field, shield, size, extent, x, y, angle } = pilot
      const px = uniforms.pixel.value.x, py = uniforms.pixel.value.y
      uniforms.region.value.set((x - extent) * px, 1 - (y + extent) * py, extent * 2 * px, extent * 2 * py)
      uniforms.pilot.value.set(field, shield, Math.max(.55, Math.min(1.4, size / 145)), 0)
      const c=Math.cos(angle),s=Math.sin(angle),dx=pilot.dx??0,dy=pilot.dy??0
      uniforms.heading.value.set(c,s)
      uniforms.contact.value.set(c*dx+s*dy,s*dx-c*dy,(pilot.wave??0)/.38,Math.max(1,size))
    } else {
      // Only shade the union of protected hulls. Mask coordinates stay
      // registered to the full camera even when the ship crosses an edge.
      const box=this.enemyRegion
      if (box.z<=box.x || box.w<=box.y) return
      uniforms.region.value.set(box.x,box.y,box.z-box.x,box.w-box.y)
      uniforms.pilot.value.set(0, 0, 0, 0)
    }
    try {
      renderer.info.autoReset = false
      camera.layers.set(layer)
      renderer.setRenderTarget(this.mask)
      renderer.autoClear = true
      this.maskOnly.value = true
      try { renderer.render(world, camera) }
      finally { this.maskOnly.value = false }
      const reach = pilot ? uniforms.pilot.value.z * (pilot.shield > 0 ? 13.1 : 10.4) : 10.4
      uniforms.span.value.copy(uniforms.pixel.value).multiplyScalar(reach)
      renderer.setRenderTarget(this.coverage)
      renderer.render(this.filterScene, this.camera)
      renderer.setRenderTarget(null)
      renderer.autoClear = false
      uniforms.strength.value = strength
      uniforms.time.value = time
      renderer.render(this.scene, this.camera)
    } finally {
      camera.layers.mask = layers
      renderer.setRenderTarget(null)
      renderer.autoClear = autoClear
      renderer.info.autoReset = autoReset
    }
  }

  dispose() {
    this.mask.dispose()
    this.coverage.dispose()
    this.filter.dispose()
    this.geometry.dispose()
    this.material.dispose()
  }
}
