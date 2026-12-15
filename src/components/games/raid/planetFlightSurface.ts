import { Container, RenderTexture, Geometry, GlProgram, Mesh, Shader, UniformGroup, type Texture, type Renderer } from 'pixi.js'
import { raidCameraFocal } from './raidView'
import { groundHeight, groundTravel, PLANET_FLIGHT_ALTITUDE, PLANET_FLIGHT_VIEW, planetFlightTravel } from './planetFlightCamera'
import type { ShipLightingFrame } from './shipLighting'

const vertex = `#version 300 es
precision highp float;
in vec2 aPosition;
uniform mat3 uProjectionMatrix, uWorldTransformMatrix, uTransformMatrix;
uniform vec2 uViewport;
out vec2 screen;
void main() {
  screen = aPosition;
  gl_Position = vec4((uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(aPosition*uViewport,1.)).xy,0.,1.);
}`
const fragment = `#version 300 es
precision highp float;
uniform sampler2D uGround;
uniform float uExposure;
uniform vec4 uChase;
uniform vec2 uViewport, uView, uTexel;
uniform vec3 uSun, uKey, uSky, uBounce;
uniform float uFocal, uTravel, uWet, uAltitude;
in vec2 screen;
out vec4 finalColor;
// Let the repeat sampler filter across tile boundaries, including mip levels.
vec3 ground(vec2 uv) { return textureGrad(uGround,uv,dFdx(uv),dFdy(uv)).rgb; }
void main() {
  vec2 ray = (vec2(screen.x-.5,.5-screen.y)*uViewport)/uFocal;
  // View pitch is the same flight-plane basis used by the live hulls. The
  // ground recedes in depth; it is not a horizontal strip facing the camera.
  if (uChase.w > .5) ray = (screen-uChase.xy)*vec2(1.,-1.)*uViewport/uFocal;
  float down = uView.x-ray.y*uView.y;
  if (uChase.w > .5 && down <= 0.) discard;
  float depth = uAltitude/max(.025,down);
  vec2 uv = vec2(ray.x*depth+uTravel,(uView.y+ray.y*uView.x)*depth)*.42;
  if (uChase.w > .5) uv = vec2(ray.x*depth+uChase.z,depth+uTravel)*.42;
  vec3 paint = ground(uv);
  float h = dot(paint,vec3(.2126,.7152,.0722));
  float dx = dot(ground(uv+vec2(uTexel.x,0.)),vec3(.2126,.7152,.0722))-h;
  float dz = dot(ground(uv+vec2(0.,uTexel.y)),vec3(.2126,.7152,.0722))-h;
  // A second, crossing swell drifts at a different rate. Both frequencies
  // are whole repeats over one camera circuit, including the sideways drift.
  if (uWet>.5) {
    vec2 waveUV = uv*vec2(3.,4.) + uTravel*.42*vec2(-1.,1.);
    vec3 swell = ground(waveUV);
    float slope = (swell.b-.255)*.37;
    dx += .48*slope;
    dz -= slope;
  }
  float relief = mix(2.6,7.8,uWet);
  vec3 n = normalize(vec3(-dx*relief,uView.y-dz*uView.x*relief,uView.x+dz*uView.y*relief));
  vec3 eye = normalize(vec3(-ray,1.));
  float daylight = max(0.,dot(n,uSun));
  vec3 linearPaint = pow(paint,vec3(2.2));
  vec3 lit = linearPaint*(uSky*.38+uBounce*.24+uKey*daylight*.72);
  float glint = pow(max(0.,dot(n,normalize(uSun+eye))),mix(12.,42.,uWet));
  lit += uKey*glint*mix(.018,.074+.37*glint*glint,uWet);
  // A short, bright reflection path breaks across the two existing wave
  // trains. Fade sub-pixel sparkles as their projected footprint shrinks.
  float detail = 1.-smoothstep(.0015,.013,max(fwidth(uv.x),fwidth(uv.y)));
  if (uWet > .5) {
    float sparkle = glint*glint*glint*glint;
    // Sub-texel facets broaden the narrow glint into a path along the
    // sun's bearing. High waves catch light while the troughs stay blue.
    float offset = screen.x-(.5+.51*uSun.x)+.22*n.x;
    float path = exp2(-offset*offset*11.);
    float crest = smoothstep(.015,.095,abs(dx)*2.+abs(dz));
    lit += uKey*detail*(sparkle*sparkle*.83+path*crest*crest*.29);
    lit += vec3(.003,.044,.062)*daylight*(.3+crest);
  }
  float edge = 1.-clamp(dot(n,eye),0.,1.);
  float fresnel = .02+.98*edge*edge*edge*edge*edge;
  lit += (uSky*vec3(.38,.3,.63))*fresnel*uWet;
  // Preserve emissive lava in the authored terrain without lighting basalt.
  float lava = max(0.,paint.r-max(paint.g,paint.b)*1.65)*(1.-uWet);
  lit += vec3(1.,.14,.025)*lava*.6;
  float towardLight = max(0.,dot(-eye,uSun));
  vec3 fog = uSky*.22+uBounce*.13 + uKey*(.018+.21*pow(towardLight,4.));
  float air = max(0.,depth-1.9);
  lit = mix(lit,fog,1.-exp(-.012*depth-air*air*.046));
  float alpha = uChase.w > .5 ? smoothstep(0.,.056,down) : 1.;
  finalColor = vec4(pow(max(lit*uExposure,vec3(0.)),vec3(1./2.2))*alpha,alpha);
}`

/** One native-resolution perspective material. No render target or reflection
 * capture; authored water/basalt textures retain their mipmaps and detail. */
export class PlanetFlightSurface {
  private readonly parameters = new UniformGroup({
    uChase: { value: new Float32Array(4), type: 'vec4<f32>' },
    uViewport: { value: new Float32Array([1,1]), type: 'vec2<f32>' },
    uView: { value: new Float32Array(PLANET_FLIGHT_VIEW), type: 'vec2<f32>' },
    uTexel: { value: new Float32Array([1/1024,1/512]), type: 'vec2<f32>' },
    uSun: { value: new Float32Array([.48,.65,.72]), type: 'vec3<f32>' },
    uKey: { value: new Float32Array([1,.8,.65]), type: 'vec3<f32>' },
    uSky: { value: new Float32Array([.35,.5,.65]), type: 'vec3<f32>' },
    uBounce: { value: new Float32Array([.1,.2,.3]), type: 'vec3<f32>' },
    uAltitude: { value: PLANET_FLIGHT_ALTITUDE, type: 'f32' },
    uExposure: { value: 1, type: 'f32' },
    uFocal: { value: 1, type: 'f32' }, uTravel: { value: 0, type: 'f32' }, uWet: { value: 1, type: 'f32' },
  })
  readonly mesh: Mesh<Geometry,Shader>
  constructor(water: Texture) {
    const geometry = new Geometry({ attributes: { aPosition: { buffer: new Float32Array([0,0,1,0,1,1,0,1]), format: 'float32x2' } }, indexBuffer: new Uint16Array([0,1,2,0,2,3]) })
    const shader = new Shader({ glProgram: GlProgram.from({ vertex,fragment }), resources: { surface: this.parameters, uGround: water.source } })
    this.mesh = new Mesh({ geometry, shader, texture: water }); this.mesh.eventMode = 'none'
  }
  async prepare(renderer: Renderer) {
    const mesh = this.mesh, parent = mesh.parent!, index = parent.getChildIndex(mesh)
    const scene = new Container(), target = RenderTexture.create({ width: 8, height: 8 })
    try {
      await renderer.prepare.upload([mesh.texture])
      scene.addChild(mesh)
      renderer.render({ container: scene, target, clear: true })
    } finally { parent.addChildAt(mesh,index); scene.destroy(); target.destroy(true) }
  }
  update(width: number, height: number, seconds: number, wet: boolean, paint: Texture, lighting?: ShipLightingFrame, chase?: import('./chaseView').ChaseView) {
    const u = this.parameters.uniforms
    u.uViewport[0] = width; u.uViewport[1] = height
    u.uFocal = raidCameraFocal(width); u.uWet = wet ? 1 : 0
    u.uTexel[0] = 1/paint.width; u.uTexel[1] = 1/paint.height
    u.uTravel = planetFlightTravel(seconds)
    if (this.mesh.texture !== paint) { this.mesh.texture = paint; this.mesh.shader!.resources.uGround = paint.source }
    u.uChase[3] = chase ? 1 : 0
    u.uView.set(PLANET_FLIGHT_VIEW)
    u.uAltitude = PLANET_FLIGHT_ALTITUDE
    if (chase) {
      u.uFocal = chase.focal(height)
      u.uAltitude = groundHeight(chase)
      u.uView[0] = 0; u.uView[1] = 1
      u.uChase[0] = chase.eyeX(width)/width
      u.uChase[1] = chase.eyeY(height)/height
      u.uChase[2] = chase.cameraX*.49
      u.uTravel = groundTravel(chase)
    }
    if (lighting) {
      u.uExposure = lighting.exposure ?? 1
      u.uSun[0] = chase ? lighting.sun[0] : -lighting.sun[1]; u.uSun[1] = chase ? lighting.sun[1] : -lighting.sun[0]; u.uSun[2] = lighting.sun[2]
      u.uKey.set(lighting.keyColor); u.uSky.set(lighting.skyColor); u.uBounce.set(lighting.groundColor)
    }
  }
  destroy() { this.mesh.shader!.destroy(); this.mesh.geometry.destroy(true); this.mesh.destroy() }
}
