import { BufferAttribute, Mesh, ShaderChunk, Vector3, Vector4, type Object3D, type Texture, type WebGLRenderTarget } from 'three'
import { PLANET_FLIGHT_VIEW } from './planetFlightCamera'
import type { HullLampSite } from './hullLampAnchors'
import { adaptExposure, type ShipLightingFrame } from './shipLighting'

/** Light transport from a fixed emitter to its own hull is invariant under
 * banking. Store the falloff once with the shared geometry, one byte per
 * vertex. The pilot throttle and reactor pulse are evaluated at draw time. */
export function prepareLocalBounce(object: Object3D, nozzles: number[][]) {
  object.updateMatrixWorld(true)
  const p = new Vector3(), center = new Vector3()
  object.traverse(mesh => {
    if (!(mesh instanceof Mesh)) return
    const g = mesh.geometry
    const core = (g.userData.hullLampSites as HullLampSite[] | undefined)?.find(site => site.spec.channel === 2)
    if ((!core && !nozzles.length) || g.hasAttribute('raidSpill')) return
    const position = g.getAttribute('position')
    const amount = new Uint8Array(position.count)
    if (core) {
      center.fromArray(core.point).applyMatrix4(mesh.matrixWorld)
      g.userData.coreTint = core.rgb
    }
    const radius = core ? 288*(.14+core.spec.size*1.2) : 1
    for (let i=0; i<amount.length; i++) {
      p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)
      let power = core ? Math.max(0,1-p.distanceToSquared(center)/(radius*radius)) : 0
      for (const nozzle of nozzles) {
        const dx=p.x-nozzle[0], dy=p.y-nozzle[1], dz=p.z-nozzle[2]
        const reach = 17+nozzle[3]*1.42
        power = Math.max(power,1-(dx*dx+dy*dy*.76+dz*dz)/(reach*reach))
      }
      amount[i] = Math.round(255*power*power)
    }
    g.setAttribute('raidSpill', new BufferAttribute(amount,1,true))
  })
}

/** The same uniform objects are bound to every warmed, pooled and instanced
 * material. An extra filtered environment sample is only needed in transit. */
export class HullRadiance {
  readonly incoming = { value: null as Texture | null }
  readonly blend = { value: 0 }
  readonly ground = { value: new Vector4() }
  readonly planet = { value: new Vector4() }
  readonly bounce = { value: new Vector3() }
  readonly pulse = { value: 1 }
  exposure = 1
  private current = -1
  private next = -1
  private progress = 0

  update(target: ShipLightingFrame, state: ShipLightingFrame, indoor: number, landscape: boolean,
    dt: number, reset: boolean, reduced: boolean, coverage: number, probes: WebGLRenderTarget[]) {
    const index = indoor > .5 ? 6 : target.probe
    if (reset || this.current === -1) {
      this.next = this.current = index
      this.progress = 0
    }
    // Finish the current blend before accepting a third environment. Reversing
    // direction retraces the exact same curve, including at dock departures.
    if (this.current === this.next) this.next = index
    if (this.current !== this.next) {
      this.progress += (index === this.current ? -1 : 1)*dt/.48
      if (this.progress >= 1 || this.progress <= 0) {
        if (this.progress >= 1) this.current = this.next
        this.next = this.current
        this.progress = 0
      }
    }
    this.blend.value = this.progress*this.progress*(3-2*this.progress)
    this.incoming.value = probes[this.next]?.texture ?? null
    const t = (1-state.spaceWeight)*(1-indoor)
    const [c,s] = PLANET_FLIGHT_VIEW
    this.ground.value.set(landscape ? -s : 0,0,landscape ? c : 1,t)
    this.bounce.value.fromArray(state.groundColor)
    const disc = target.planet
    const k = reset ? 1 : 1-Math.exp(-dt*6)
    const globe = this.planet.value
    globe.x += (disc[0]-globe.x)*k
    globe.y += (disc[1]-globe.y)*k
    globe.z += (disc[2]*(1-indoor)-globe.z)*k
    globe.w += (disc[3]-globe.w)*k
    this.pulse.value = reduced ? .85 : .78+.22*Math.cos(target.seconds*Math.PI*2/4.8)

    this.exposure = adaptExposure(this.exposure,state,coverage,dt,reset)
    return probes[this.current]?.texture ?? null
  }

  clear() { this.incoming.value = null; this.current = this.next = -1 }
}

// Reuse Three's roughness-filtered cube sampling for both radiance and
// irradiance. The final mix remains linear, ahead of neutral tone mapping.
export const reflectionLighting = `
uniform sampler2D raidIncoming;
uniform float raidBlend;
#ifdef ENVMAP_TYPE_CUBE_UV
vec4 raidEnvironment(vec3 ray, float roughness) {
  vec4 color = textureCubeUV(envMap,ray,roughness);
  if (raidBlend > 0.) color = mix(color,textureCubeUV(raidIncoming,ray,roughness),raidBlend);
  return color;
}
#endif
` + ShaderChunk.envmap_physical_pars_fragment.split('textureCubeUV( envMap, ').join('raidEnvironment( ')

export const planetLighting = `
  // Space and surface use the same camera frame as the incoming sun.
  vec3 ray = reflect(-geometryViewDir,normal);
  float polish = 1.-material.roughness;
  float skyOpen = raidCavity*polish;
  vec3 reflectance = material.specularColor + vec3(.07+.38*edge*edge);
  if (raidPlanet.z > .001) {
    vec3 bearing = normalize(vec3(raidPlanet.xy,-1.));
    float limb = dot(ray,bearing) - (1.-.38*raidPlanet.z*raidPlanet.z);
    float blur = .014+.19*material.roughness;
    float disk = smoothstep(-blur,blur,limb);
    vec3 ocean = mix(vec3(.085,.49,.84),vec3(1.,.28,.06),raidPlanet.w);
    float daylight = .28+.72*max(0.,dot(normal,directionalLights[0].direction));
    vec3 planetLight = ocean*raidPlanet.z*skyOpen;
    reflectedLight.indirectSpecular += planetLight*reflectance*
      (.74*disk*daylight + .95*(1.-smoothstep(0.,blur,abs(limb))));
    reflectedLight.indirectDiffuse += planetLight*material.diffuseColor*.27*max(0.,dot(normal,bearing));
  }
  if (raidGround.w > .001) {
    float bottom = max(0.,dot(-normal,raidGround.xyz));
    float horizon = dot(ray,raidGround.xyz);
    float band = 1.-smoothstep(.02,.12+.42*material.roughness,abs(horizon));
    vec3 reflected = raidBounce + vec3(1.28,.16,.012)*raidLocalLight.x;
    vec3 energy = reflected*raidGround.w*raidCavity;
    reflectedLight.indirectDiffuse += energy*material.diffuseColor*(.16+.86*bottom);
    reflectedLight.indirectSpecular += energy*reflectance*polish*
      (.94*band + 1.35*smoothstep(-.18,.7,-horizon));
  }
  // The narrow solar image belongs to the real sun, never a second fixed
  // light painted into the probe. The planet-facing rim survives totality.
  float sunImage = max(0.,dot(ray,directionalLights[0].direction));
  sunImage *= sunImage; sunImage *= sunImage; sunImage *= sunImage;
  sunImage *= sunImage; sunImage *= sunImage;
  float corona = (1.-sunVisible)*grazing*(.14+.56*facingSun);
  reflectedLight.directSpecular += directionalLights[0].color*reflectance*
    (skyOpen*sunImage*facingSun*raidDirect*sunVisible*.85);
  reflectedLight.indirectSpecular += hemisphereLights[0].skyColor*corona*1.65;
`
