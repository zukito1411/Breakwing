import { Container, Geometry, GlProgram, Mesh, RenderTexture, Shader, UniformGroup, type Renderer, type Texture } from 'pixi.js'
import { raidCameraFocal } from './raidView'
import { groundHeight, groundTravel, peakDepth, PLANET_FLIGHT_ALTITUDE, PLANET_FLIGHT_PERIOD, PLANET_FLIGHT_VIEW, planetFlightTravel } from './planetFlightCamera'
import { buildPlanetTerrain, createPlanetTerrainPeaks } from './planetTerrainGeometry'
import type { PlanetAtmosphereKind } from './planetAtmosphereArt'
import type { ShipLightingFrame } from './shipLighting'

const vertex = `#version 300 es
precision highp float;
in vec3 aPosition, aNormal, aDetail;
in vec4 aHorizon;
uniform vec3 uSun;
in vec2 aCenter;
uniform mat3 uProjectionMatrix, uWorldTransformMatrix, uTransformMatrix;
uniform vec4 uChase;
uniform vec2 uViewport, uView;
uniform float uFocal, uTravel, uAltitude, uPeriod;
out vec3 normal, scatterRay;
out vec2 paint, local;
out float coast, up, distanceToCamera, geology, sunlit, exposure;
void main() {
  float x = mod(aCenter.x-uTravel+uPeriod*.5,uPeriod)-uPeriod*.5+aPosition.x;
  float d = aCenter.y+aPosition.z, down = uAltitude-aPosition.y;
  if (uChase.w > .5) {
    float lane = (aCenter.y-2.39)*2.55 + .58*sin(aCenter.x*2.4+aCenter.y*3.1);
    x = lane - uChase.z + aPosition.x;
    d = max(.08,mod(aCenter.x-uTravel+.75,uPeriod)-.75+aPosition.z);
  }
  float y = uView.x*d-uView.y*down, z = uView.y*d+uView.x*down;
  vec2 screen = uViewport*mix(vec2(.5),uChase.xy,uChase.w)+vec2(x,-y)*uFocal/z;
  vec2 projected = (uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(screen,1.)).xy;
  gl_Position = vec4(projected*z,0.,z);
  scatterRay = vec3(x,y,-z);
  normal = vec3(aNormal.x,uView.y*aNormal.y+uView.x*aNormal.z,uView.x*aNormal.y-uView.y*aNormal.z);
  vec3 source = vec3(uSun.x,uView.y*uSun.y+uView.x*uSun.z,uView.x*uSun.y-uView.y*uSun.z);
  vec4 bearing = max(vec4(source.x,-source.x,source.z,-source.z),vec4(0.));
  float obstruction = dot(bearing,aHorizon)*3.;
  sunlit = smoothstep(-.12,.18,source.y-obstruction);
  exposure = max(.44,1.-dot(aHorizon,vec4(.47)));
  // Texture coordinates at the foot match the plane under it exactly.
  paint = vec2(aCenter.x+aPosition.x,d)*.42;
  if (uChase.w > .5) paint = vec2(x+uChase.z,d+uTravel)*.42;
  local = aDetail.xy; coast = aDetail.z; up = aNormal.y;
  geology = sin(aCenter.x*3.91+aCenter.y*17.3); distanceToCamera = z;
}`
const fragment = `#version 300 es
precision highp float;
uniform sampler2D uGround;
uniform float uExposure;
uniform float uMotion;
uniform vec3 uSun, uKey, uSky, uBounce;
uniform float uWet, uTravel, uPeriod;
uniform vec4 uWorldColorAlpha;
in vec3 normal, scatterRay;
in vec2 paint, local;
in float coast, up, distanceToCamera, geology, sunlit, exposure;
out vec4 finalColor;
void main() {
  if (coast < -.29) discard;
  // Refract the registered rock paint over a hot vent without warping
  // the silhouette, projectiles or HUD. Phase wraps with the camera circuit.
  float phase = 6.2831853*67.*uTravel/uPeriod;
  vec2 refraction = vec2(0.);
  if (uWet < .5) {
    float rising = sin(local.y*46.+phase);
    float cone = 1.-smoothstep(.025,.42,dot(local,local));
    refraction = vec2(rising,sin(local.x*17.+phase+rising))*cone*.0036*uMotion;
  }
  vec3 texel = texture(uGround,paint+refraction).rgb;
  vec3 detail = texture(uGround,paint*3.7+vec2(0.,.09*max(0.,coast))).rgb;
  float grain = clamp(dot(detail,vec3(1.3,2.5,1.2)),.12,1.);
  float rock = clamp(dot(texel,vec3(1.3,2.5,1.2)),.12,1.);
  float margin = coast+.086*(grain-.55)+.08*(rock-.55);
  vec3 n = normalize(normal);
  float incidence = max(0.,dot(n,uSun));
  vec3 light = (uSky*.25+uBounce*.19+vec3(.08,.09,.13)*max(0.,n.z))*exposure
    + uKey*incidence*1.33*sunlit;
  float strata = (.33+.76*rock)*(.32+1.1*grain);
  vec3 lit;
  float alpha;
  if (uWet>.5) {
    // Steep rock faces stay exposed between patches of vegetation. The
    // shallow reef and moving foam use the same field as the coastline.
    vec3 stone = mix(vec3(.048,.042,.056),vec3(.24,.17,.13),rock);
    vec3 leaf = mix(vec3(.012,.073,.059),vec3(.12,.27,.065),smoothstep(.29,.96,rock+.14*geology));
    float trees = smoothstep(.52,.83,up+.33*(grain-.5))*smoothstep(.03,.17,margin);
    vec3 land = mix(stone,leaf,trees);
    land = mix(land,vec3(.45,.32,.19),.68*smoothstep(.66,.99,up)*(1.-smoothstep(.025,.11,margin)));
    vec3 reef = mix(vec3(.022,.041,.11),vec3(.038,.31,.33),smoothstep(-.23,.04,margin));
    float surf = -.05+.026*sin(phase+local.x*10.+geology);
    float foam = 1.-smoothstep(.006,.041,abs(margin-surf));
    reef += vec3(.27,.34,.39)*foam*(.28+grain);
    lit = mix(reef*(.52+.42*rock)*(.54+.46*sunlit)*exposure,land*light*strata,smoothstep(-.015,.025,margin));
    alpha = smoothstep(-.27,-.045,margin);
  } else {
    // Incandescent fissures branch off the summit and dim into a basalt
    // apron. Warp with the registered rock tile to break up radial symmetry.
    vec2 summit = local+refraction*3.6;
    float r = length(summit), a = atan(summit.y,summit.x);
    float bend = sin(r*15.+a*3.+geology)*.29+sin(r*29.-a*7.)*.14+(rock-.55)*.56;
    float path = abs(sin(a*3.+bend+geology*2.));
    float split = abs(sin(a*5.+r*2.6-bend+geology));
    float width = min(path,split*2.2+.025);
    float flow = (1.-smoothstep(.022,.091,width))*smoothstep(.01,.41,margin);
    float glow = (1.-smoothstep(.015,.32,width))*smoothstep(.01,.54,margin);
    float crater = 1.-smoothstep(.115,.205,r+(.55-rock)*.05);
    float heat = max(flow*(.46+.58*grain),crater);
    vec3 basalt = mix(vec3(.024,.021,.036),vec3(.164,.095,.076),rock);
    lit = basalt*strata*light*smoothstep(-.14,.27,margin);
    lit += vec3(.34,.026,.004)*glow+vec3(1.,.153,.009)*heat*(.94+.06*sin(phase-r*19.));
    lit += vec3(.19,.032,.003)*(1.-smoothstep(.14,.46,r))*(1.25-.55*sunlit);
    lit += vec3(.5,.31,.05)*heat*heat*heat*grain;
    alpha = smoothstep(-.18,.15,margin);
  }
  // The thin forward-scatter lobe tints haze along the bearing of the key.
  float towardLight = max(0.,dot(normalize(scatterRay),uSun));
  vec3 fog = uSky*.22+uBounce*.13 + uKey*(.018+.21*pow(towardLight,4.));
  float air = max(0.,distanceToCamera-1.9);
  lit = mix(lit,fog,1.-exp(-.012*distanceToCamera-air*air*.046));
  alpha *= uWorldColorAlpha.a;
  finalColor = vec4(pow(max(lit*uExposure,vec3(0.)),vec3(1./2.2))*alpha,alpha);
}`

/** Native Pixi geometry uses the surface's perspective basis and lighting.
 * Buffers and materials are prepared during loading; flight changes uniforms. */
export class PlanetFlightTerrain {
  readonly peaks
  readonly mesh: Mesh<Geometry, Shader>
  private readonly islandIndices: Uint16Array
  private readonly sideIndices: Uint16Array
  private readonly forwardIndices: Uint16Array
  private readonly order: number[]
  private nearest = -1
  private readonly parameters = new UniformGroup({
    uChase: { value: new Float32Array(4), type: 'vec4<f32>' },
    uViewport: { value: new Float32Array([1,1]), type: 'vec2<f32>' },
    uView: { value: new Float32Array(PLANET_FLIGHT_VIEW), type: 'vec2<f32>' },
    uFocal: { value: 1, type: 'f32' }, uTravel: { value: 0, type: 'f32' },
    uAltitude: { value: PLANET_FLIGHT_ALTITUDE, type: 'f32' }, uPeriod: { value: PLANET_FLIGHT_PERIOD, type: 'f32' },
    uMotion: { value: 1, type: 'f32' },
    uExposure: { value: 1, type: 'f32' },
    uWet: { value: 0, type: 'f32' },
    uSun: { value: new Float32Array([.48,.65,.72]), type: 'vec3<f32>' },
    uKey: { value: new Float32Array([1,.8,.65]), type: 'vec3<f32>' },
    uSky: { value: new Float32Array([.35,.5,.65]), type: 'vec3<f32>' },
    uBounce: { value: new Float32Array([.1,.2,.3]), type: 'vec3<f32>' },
  })
  constructor(kind: PlanetAtmosphereKind, paint: Texture) {
    this.peaks = createPlanetTerrainPeaks(kind)
    const buffers = buildPlanetTerrain(kind,this.peaks)
    this.sideIndices = buffers.indices
    this.forwardIndices = new Uint16Array(buffers.indices.length)
    this.islandIndices = buffers.forward
    this.order = this.peaks.map((_,i) => i)
    const geometry = new Geometry({ attributes: {
      aPosition: { buffer: buffers.positions, format: 'float32x3' },
      aNormal: { buffer: buffers.normals, format: 'float32x3' },
      aCenter: { buffer: buffers.centers, format: 'float32x2' },
      aDetail: { buffer: buffers.details, format: 'float32x3' },
      aHorizon: { buffer: buffers.horizons, format: 'unorm8x4' },
    }, indexBuffer: buffers.indices })
    this.parameters.uniforms.uWet = kind === 'pelagic' ? 1 : 0
    this.mesh = new Mesh({ geometry, shader: new Shader({ glProgram: GlProgram.from({ vertex, fragment }),
      resources: { terrain: this.parameters, uGround: paint.source } }), texture: paint })
    this.mesh.eventMode = 'none'
    // Native bounds are world coordinates; vertices project in the shader.
    this.mesh.cullable = false
  }
  async prepare(renderer: Renderer) {
    const mesh = this.mesh, parent = mesh.parent!, index = parent.getChildIndex(mesh)
    const scene = new Container(), target = RenderTexture.create({ width: 8, height: 8 })
    const visible = mesh.visible
    try {
      await renderer.prepare.upload([mesh.texture])
      mesh.visible = true; scene.addChild(mesh)
      renderer.render({ container: scene, target, clear: true })
    } finally { mesh.visible = visible; parent.addChildAt(mesh,index); scene.destroy(); target.destroy(true) }
  }
  update(width: number, height: number, seconds: number, lighting?: ShipLightingFrame, reduced = false, chase?: import('./chaseView').ChaseView) {
    const u = this.parameters.uniforms
    u.uMotion = reduced ? 0 : 1
    u.uViewport[0] = width; u.uViewport[1] = height
    u.uFocal = raidCameraFocal(width); u.uTravel = planetFlightTravel(seconds)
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
    // Painter order only changes when a whole island passes the camera.
    // Reuse the triangle rows and the same GPU buffer, including on view changes.
    if (chase) {
      let first = 0
      for (let i=1;i<this.peaks.length;i++)
        if (peakDepth(this.peaks[i].x,u.uTravel) < peakDepth(this.peaks[first].x,u.uTravel)) first=i
      if (this.nearest !== first) {
        this.nearest = first
        this.order.sort((a,b)=>peakDepth(this.peaks[b].x,u.uTravel)-peakDepth(this.peaks[a].x,u.uTravel))
        const n = this.forwardIndices.length / this.peaks.length
        let dst = 0
        for (const i of this.order) {
          this.forwardIndices.set(this.islandIndices.subarray(i*n,(i+1)*n),dst)
          dst+=n
        }
        this.mesh.geometry.indexBuffer.data = this.forwardIndices
      }
    } else if (this.nearest !== -1) {
      this.nearest = -1
      this.mesh.geometry.indexBuffer.data = this.sideIndices
    }
    if (lighting) {
      u.uExposure = lighting.exposure ?? 1
      u.uSun[0] = chase ? lighting.sun[0] : -lighting.sun[1]; u.uSun[1] = chase ? lighting.sun[1] : -lighting.sun[0]; u.uSun[2] = lighting.sun[2]
      u.uKey.set(lighting.keyColor); u.uSky.set(lighting.skyColor); u.uBounce.set(lighting.groundColor)
    }
  }
  destroy() { this.mesh.shader!.destroy(); this.mesh.geometry.destroy(true); this.mesh.destroy() }
}
