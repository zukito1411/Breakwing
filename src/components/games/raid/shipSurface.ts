import { installWear, makeSurfaceWear, type SurfaceWear } from './hullDamageSurface'
import { planetLighting, reflectionLighting, type HullRadiance } from './hullRadiance'
import { isFlightPaint } from './flightPanelAtlas'
import { bindCombatLighting, type CombatLightField } from './combatLighting'
import { ShaderChunk, Material, Mesh, MeshStandardMaterial, Vector4, Vector3, type Object3D, type Texture, type WebGLRenderer } from 'three'
import { prepareVolumeSurface } from './volumeSurface'
import { prepareBossArmor } from './bossHullMaterials'
import { bindDevilHull } from './devilHull'
import { rigMechHull } from './mechHullRig'
import { prepareOrganicRig } from './specialBossGeometry'
import { prepareMobHullSurface } from './mobHullDetail'
import { ENEMY_HULL_SPECS } from './enemyHulls'

import { isRaidMech } from './mechArtwork'
export type HullSurfaceBinding = { wear?: SurfaceWear; local: Vector4; material: MeshStandardMaterial; opacity: number; emissiveIntensity: number; sunVisibility: { value: number }; damageBlink?: { value: boolean } }

/** Own material instances, sharing the original mesh buffers and paint. */
export function prepareHullSurfaces(object: Object3D, key: string, renderer: WebGLRenderer,
  preparedTextures: WeakSet<Texture>, maskOnly: { value: boolean }, sunRay: Vector3, radiance: HullRadiance, combatLights?: CombatLightField) {
  const owned: Material[] = [], bindings: HullSurfaceBinding[] = []
  object.traverse(child => {
    if (!(child instanceof Mesh)) return
    const copies = (Array.isArray(child.material) ? child.material : [child.material]).map(material => {
      const copy = material.clone()
      // Translucent melee trails need continuous coverage, including at phone resolution.
      copy.alphaHash = !isRaidMech(key)
      if (isRaidMech(key)) copy.transparent = true
      copy.userData.flightFittings = child.geometry.hasAttribute('raidFinish')
      copy.userData.flightJoints = child.geometry.hasAttribute('raidJoint')
      copy.userData.mounts = child.geometry.hasAttribute('raidMount')
      copy.userData.spill = child.geometry.hasAttribute('raidSpill')
      copy.userData.coreTint = child.geometry.userData.coreTint
      owned.push(copy)
      return copy
    })
    child.material = Array.isArray(child.material) ? copies : copies[0]
  })
  // Install the pose callback before wrapping it with the lighting callback.
  const devil = key === 'devilGundamHull' ? bindDevilHull(object) : undefined
  const rig = isRaidMech(key) ? rigMechHull(object) : undefined
  // The mantle/hood and its limbs share one skin texture for their reverse faces.
  const skin = owned.find((m): m is MeshStandardMaterial =>
    m instanceof MeshStandardMaterial && m.userData.bossOrganicLimb && !m.userData.bossHullStage)?.map
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  for (const material of owned) {
    if (!(material instanceof MeshStandardMaterial)) continue
    prepareOrganicRig(material)
    prepareMobHullSurface(material)
    material.roughness = Math.max(.46, Math.min(.64, material.roughness))
    material.metalness = Math.max(.14, Math.min(.32, material.metalness))
    material.envMapIntensity = .8
    // A low paint floor preserves the authored details on the night side.
    // Direct light and reflections still describe the hull's shape.
    if (material.map && material.emissiveMap === material.map) material.emissiveIntensity = material.userData.bossHullStage ? .065 : material.userData.bossOrganicLimb ? .025 : .035
    prepareVolumeSurface(material)
    const bossArmor = prepareBossArmor(material, skin)
    for (const texture of [material.map, material.emissiveMap, ...(bossArmor??[])]) {
      if (!texture || preparedTextures.has(texture)) continue
      if (texture.anisotropy !== anisotropy) { texture.anisotropy = anisotropy; texture.needsUpdate = true }
      renderer.initTexture(texture)
      preparedTextures.add(texture)
    }
    const spec = ENEMY_HULL_SPECS[key]
    const fittings = material.userData.flightFittings
    const lined = fittings && (spec?.family === 'elite' || (spec?.family === 'boss'
      && material.userData.bossHullStage && spec.bossStage !== 15))
    const damageBlink = spec ? undefined : { value: false }
    const plated = spec?.profile !== 'organic' && spec?.special !== 'squid' && spec?.special !== 'snake'
    const structural = isFlightPaint(material.map)
    const sharedPaint = material.map && material.emissiveMap === material.map
    const sunVisibility = { value: 1 }, previousCompile = material.onBeforeCompile
    const local = new Vector4(0,0,0,0)
    const spill = material.userData.spill
    const core = material.userData.coreTint
    const joints = Boolean(material.userData.flightJoints), mounts = Boolean(material.userData.mounts)
    const wear = joints || spec?.family === 'boss' ? makeSurfaceWear() : undefined
    const baseKey = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, context) => {
      previousCompile.call(material, shader, context)
      shader.uniforms.raidSunVisibility = sunVisibility
      shader.uniforms.raidMaskOnly = maskOnly
      shader.uniforms.raidSunRay = {value:sunRay}
      shader.uniforms.raidIncoming = radiance.incoming
      shader.uniforms.raidBlend = radiance.blend
      shader.uniforms.raidGround = radiance.ground
      shader.uniforms.raidBounce = radiance.bounce
      shader.uniforms.raidPlanet = radiance.planet
      shader.uniforms.raidLocal = {value:local}
      if (core) {
        shader.uniforms.raidReactor = {value:new Vector3().fromArray(core)}
        shader.uniforms.raidPulse = radiance.pulse
      }
      shader.fragmentShader = shader.fragmentShader.replace('#include <envmap_physical_pars_fragment>',reflectionLighting)
      shader.vertexShader = `attribute vec4 raidOcclusion;
uniform vec3 raidSunRay;
uniform vec4 raidLocal;
varying vec3 raidLocalLight;
${spill ? 'attribute float raidSpill; varying float raidLeak;' : ''}
varying float raidCavity, raidDirect;
#ifdef USE_INSTANCING
attribute vec4 raidHullState;
varying vec3 raidCondition;
#endif
` + shader.vertexShader
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        // The open-sky direction is baked into each vertex at admission.
        // Rotate it with the actual ship or batch instance, including banks.
        ${spill ? 'raidLeak = raidSpill;' : ''}
        vec3 skyAxis = raidOcclusion.yzw - vec3(128./255.);
        ${rig || devil ? 'skyAxis = mat3(rigid) * skyAxis;' : ''}
        #ifdef USE_INSTANCING
          skyAxis = mat3(instanceMatrix)*skyAxis;
        #endif
        skyAxis = normalize(mat3(modelMatrix)*skyAxis);
        float cover = 1.-raidOcclusion.x;
        float penumbra = smoothstep(-.16,.45+cover,dot(raidSunRay,skyAxis));
        raidDirect = 1.-min(.83,cover*3.8)*(1.-penumbra);
        raidCavity = raidOcclusion.x*raidOcclusion.x;
        #ifdef USE_INSTANCING
        raidCondition = raidHullState.xyz;
        raidLocalLight = vec3(floor(raidHullState.w/256.), mod(raidHullState.w,256.),0.)/255.;
        #else
        raidLocalLight = vec3(raidLocal.xy, dot((mat3(modelMatrix)*transformed).xy,raidLocal.zw));
        #endif
      `)
      shader.fragmentShader = `uniform float raidSunVisibility;
uniform bool raidMaskOnly;
uniform vec4 raidGround, raidPlanet;
uniform vec3 raidBounce;
varying vec3 raidLocalLight;
${spill ? 'varying float raidLeak;' : ''}
${core ? 'uniform vec3 raidReactor; uniform float raidPulse;' : ''}
varying float raidCavity, raidDirect;
#ifdef USE_INSTANCING
varying vec3 raidCondition;
#endif
` + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphahash_pars_fragment>',
        ShaderChunk.alphahash_pars_fragment.replace('getAlphaHashThreshold( vec3 position )', 'getAlphaHashThreshold( vec3 position, float maxDeriv )')
          .replace(/float maxDeriv = max\([\s\S]*?\);/, ''))
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>', `
        #include <alphamap_fragment>
        #ifdef USE_INSTANCING
        diffuseColor.a *= raidCondition.x;
        #endif
      `).replace('vec3 totalEmissiveRadiance = emissive;', `
        vec3 totalEmissiveRadiance = emissive;
        #ifdef USE_INSTANCING
        totalEmissiveRadiance += vec3(max(0., raidCondition.z) * .38);
        #endif
      `).replace('#include <alphahash_fragment>', `
        #ifdef USE_ALPHAHASH
        // Opaque pixels keep the exact same result without evaluating the
        // derivative/noise hash. Genuine fades and alpha edges still hash.
        float raidDeriv = max(length(dFdx(vPosition)),length(dFdy(vPosition)));
        if (diffuseColor.a < 1. && diffuseColor.a < getAlphaHashThreshold(vPosition,raidDeriv)) discard;
        #endif
        // The protection pass samples only coverage. Use the same geometry,
        // alpha test and dither, then skip reflections and all light loops.
        if (raidMaskOnly) {
          #ifdef OPAQUE
            gl_FragColor = vec4(1.);
          #else
            gl_FragColor = vec4(1.,1.,1.,diffuseColor.a);
          #endif
          return;
        }
      `)
      // The models use the same texture, transform and color space for both
      // layers. Keep the original texel, before panel paint, tints and damage.
      if (sharedPaint) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
          'totalEmissiveRadiance *= sampledDiffuseColor.rgb;')
      }
      if (fittings) {
        shader.vertexShader = 'attribute vec4 raidFinish; varying vec4 fitting;\n' + shader.vertexShader
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          fitting = vec4(raidFinish.rgb * raidFinish.rgb, raidFinish.a);
        `)
        shader.fragmentShader = 'varying vec4 fitting;\n' + shader.fragmentShader
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <map_fragment>', ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;', structural ? `
            // Faceted cockpit glazing. The tint darkens into the seat and
            // gasket. Specular reflections still come from the world's probe.
            if (fitting.a > .5 && fitting.a < .9) {
              vec2 pane = vMapUv * 4.;
              float shade = smoothstep(.03,.35,pane.y) * (1.-smoothstep(.55,.98,pane.y));
              sampledDiffuseColor = vec4(fitting.rgb * (.14+.65*shade) * (.57+.43*pane.x),1.);
            } else if (fitting.a > .9) sampledDiffuseColor = vec4(fitting.rgb,1.);
            diffuseColor *= sampledDiffuseColor;
          ` : `
            // Local coordinates follow the curve of each panel. A filtered
            // reveal and a bevel keep joints readable without shimmering.
            vec2 panelWidth = fwidth(vMapUv);
            if (fitting.a > .1) {
              sampledDiffuseColor = vec4(fitting.rgb, 1.);
              if (vMapUv.x >= 8.) {
                // Each straight span gets a framed grille. Fade the blades
                // into the recess when they become smaller than a pixel.
                float s = fract(vMapUv.x);
                float rib = abs(vMapUv.y - .5);
                float aa = clamp(panelWidth.x, .002, .2);
                float side = 1.-smoothstep(.011,.027,abs(rib-.411));
                float duct = step(16.,vMapUv.x)*(1.-smoothstep(.042,.071,rib));
                float bay = smoothstep(.27,.32,s)*(1.-smoothstep(.68,.72,s));
                float slat = fract(s*11.);
                float blade = smoothstep(.05,.26,slat)*(1.-smoothstep(.35,.83,slat));
                vec3 grille = mix(vec3(.006,.009,.018),vec3(.16,.19,.22),
                  mix(.21,blade,1.-smoothstep(.015,.08,aa)));
                #ifdef CAPITAL_ARMOR_ATLAS
                  // Carry the hull's painted metal, access hatches and
                  // pipework onto the walls and roofs of the new fittings.
                  vec2 tile = vec2(.54,.53)+vec2(s*.29+.055*mod(floor(vMapUv.x),3.),rib*.86);
                  float fascia = smoothstep(.335,.39,rib);
                  tile = mix(tile,vec2(.04+s*.39,.04+(rib-.32)*2.1),step(.365,rib));
                  vec3 alloy = texture2D(bossArmorArt,tile).rgb;
                  sampledDiffuseColor.rgb *= .48+alloy*1.82;
                  sampledDiffuseColor.rgb += alloy*(.07+fascia*.46);
                #endif
                float groove = abs(s-.72+.19*rib);
                float joint = 1.-smoothstep(.009,.018+aa,groove);
                float trim = 1.-smoothstep(.004,.01+aa,abs(groove-.033));
                sampledDiffuseColor.rgb *= 1.+(.45*trim-.88*joint)*(1.-smoothstep(.024,.13,aa));
                sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb,grille,bay*(side+.83*duct));
              } else if (vMapUv.x >= 2. && vMapUv.x <= 5.) {
                bool cowl = vMapUv.x >= 4.;
                float span = vMapUv.x - (cowl ? 4. : 2.);
                float rib = abs(vMapUv.y - .5);
                float joint = span + .19 * rib;
                float seam = min(abs(joint-.33),abs(joint-.81));
                float aa = clamp(panelWidth.x + .19*panelWidth.y,.002,.08);
                float groove = 1.-smoothstep(.003,.007+aa,seam);
                float lip = 1.-smoothstep(.002,.005+aa,abs(seam-.014));
                float contrast = 1.-smoothstep(.008,.065,aa);
                sampledDiffuseColor.rgb *= 1.+(.38*lip-.86*groove)*contrast;
                if (cowl && rib < .143 && span > .57 && span < .94) {
                  float blade=fract((span-.57)*16.);
                  float bladeMask=smoothstep(.12,.32,blade)*(1.-smoothstep(.4,.94,blade));
                  sampledDiffuseColor.rgb+=vec3(.21,.27,.32)*bladeMask*contrast;
                }
              }
            }
            diffuseColor *= sampledDiffuseColor;
          `))
          .replace('#include <metalnessmap_fragment>', `
            #include <metalnessmap_fragment>
            if (fitting.a > .1) {
              bool glazing = fitting.a > .5 && fitting.a < .9;
              roughnessFactor = glazing ? .115 : .36;
              metalnessFactor = glazing ? .13 : .43;
              if (glazing) totalEmissiveRadiance += ${structural ? '.052' : '.17'} * fitting.rgb;
              if (fitting.a > .9) totalEmissiveRadiance += 1.38 * fitting.rgb;
            }${structural ? ` else {
              // Separate dielectric paint from bare alloy using the panel's
              // original tint. Mip-filtered seams expose a rough, dark primer.
              float finish = dot(sampledDiffuseColor.rgb, vec3(.25,.6,.15));
              float tint = max(fitting.r,max(fitting.g,fitting.b))-min(fitting.r,min(fitting.g,fitting.b));
              float bare = (1.-smoothstep(.055,.21,tint))*(1.-smoothstep(.42,.81,fitting.g));
              roughnessFactor = mix(.66,.34-.11*bare,finish);
              metalnessFactor = mix(.12,.78,bare)*smoothstep(.04,.43,finish);
            }` : ''}
          `)
      }
      if (lined) {
        // The reverse side uses the lower finish range only. Reuse its filtered
        // metal/scale texel for surface relief and keep the face out of emission.
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          if (fitting.a > 0. && fitting.a < .1) {
            float grain = dot(diffuseColor.rgb, vec3(.28,.52,.20));
            diffuseColor.rgb = fitting.rgb * (${spec?.family==='elite' ? '.58+min(.95,grain*3.)'
              : plated ? '.28+min(1.5,grain*6.)' : '.25+min(1.45,grain*7.)'});
            sampledDiffuseColor.rgb = diffuseColor.rgb;
          }
        `).replace('#include <metalnessmap_fragment>', `
          #include <metalnessmap_fragment>
          if (fitting.a > 0. && fitting.a < .1) {
            roughnessFactor = .41;
            metalnessFactor = ${plated ? '.43' : '.21'};
          }
        `).replace('#include <lights_fragment_begin>', `
          if (fitting.a > 0. && fitting.a < .1) {
            float intensity = max(0., (fitting.a * 255. - 1.) / 23.);
            totalEmissiveRadiance += intensity * fitting.rgb * 1.32;
          }
          #include <lights_fragment_begin>
        `)
      }
      if (plated) {
        // Brushed alloy follows each panel's UVs. Resolve fine scratches only
        // where the footprint is wide enough. Leave glazing and lenses clean.
        if (material.map) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `
          vec2 grainUV = vMapUv * ${structural ? 'vec2(15.,68.)' : 'vec2(7.,28.)'};
          float grainPhase = grainUV.y+.11*sin(grainUV.x);
          float resolved = 1.-smoothstep(.13,.48,fwidth(grainPhase));
          float wear = sin(6.283185*grainPhase)*.65+sin(grainPhase*3.731+grainUV.x)*.35;
          float metal = smoothstep(.16,.55,metalnessFactor);
          ${fittings ? 'if (fitting.a > .5) resolved = 0.;' : ''}
          roughnessFactor = clamp(roughnessFactor+wear*resolved*mix(.025,.094,metal),.098,.92);
          #include <lights_physical_fragment>
        `)
        shader.fragmentShader = shader.fragmentShader.replace('#include <metalnessmap_fragment>', `
          #include <metalnessmap_fragment>
          // Exposed, bright plates take a tighter highlight. Recesses keep a
          // broader response. Preserve glass and authored roughness changes.
          float plate = smoothstep(.06,.64,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))) * raidCavity;
          roughnessFactor *= 1.-.18*plate;
          ${structural?'':'metalnessFactor = mix(metalnessFactor,.56,plate*.65);'}
        `)
      }
      // Pick up fine embossed paint at close range using the already filtered
      // texel. Screen-space slopes fade with the mip chain on distant ships.
      if (sharedPaint) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `
          #include <normal_fragment_maps>
          float pigment = dot(sampledDiffuseColor.rgb, vec3(.25,.6,.15));
          vec2 slope = clamp(vec2(dFdx(pigment),dFdy(pigment)),vec2(-.18),vec2(.18));
          // Project the height gradient onto the actual tangent plane. This
          // keeps bevels stable on near-vertical sides as a hull banks.
          vec3 relief = vec3(slope,0.);
          normal = normalize(normal - (relief-normal*dot(normal,relief)) * ${plated ? '1.18' : '.85'});
          ${structural ? `
          // A slight crown to each pane spreads the environment reflection
          // over the glass as the ship rolls. Keep opaque panels planar.
          vec2 pane = vMapUv*4.-.5;
          vec2 du = vec2(dFdx(pane.x),dFdy(pane.x));
          vec2 dv = vec2(dFdx(pane.y),dFdy(pane.y));
          if (fitting.a > .5 && fitting.a < .9) {
            vec2 curve = du*pane.x*inversesqrt(max(.000001,dot(du,du)))
                       + dv*pane.y*inversesqrt(max(.000001,dot(dv,dv)));
            normal = normalize(normal+.24*vec3(curve,0.));
          }
          ` : ''}
        `)
      }
      // Eclipse occludes the sun, while sky and planetary bounce remain.
      // The key is first in the directional-light list, including warmup.
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>',
        ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `
          getDirectionalLightInfo( directionalLight, directLight );
          #if UNROLLED_LOOP_INDEX == 0
            directLight.color *= raidDirect;
            #ifdef USE_INSTANCING
            directLight.color *= raidCondition.y;
            #else
            directLight.color *= clamp(raidSunVisibility+raidLocalLight.z,.08,1.);
            #endif
          #else
            directLight.color *= mix(.53,1.,raidCavity);
          #endif
        `))
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= raidCavity;
        reflectedLight.indirectSpecular *= mix(.48, 1., raidCavity);
        ${structural ? 'if (fitting.a > .5 && fitting.a < .9) reflectedLight.indirectSpecular *= 2.7;' : ''}
        // Directional grazing reflections follow the bank and the scene's
        // existing lights. The unlit flank retains only faint sky reflection.
        #if NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
          float edge = 1.-saturate(dot(normal,geometryViewDir));
          float grazing = edge*edge*raidCavity*(1.-.65*material.roughness);
          float facingSun = smoothstep(-.12,.86,dot(normal,directionalLights[0].direction));
          #ifdef USE_INSTANCING
            float sunVisible = raidCondition.y;
          #else
            float sunVisible = clamp(raidSunVisibility+raidLocalLight.z,.08,1.);
          #endif
          reflectedLight.directSpecular += directionalLights[0].color*(.205*facingSun*sunVisible*raidDirect*grazing);
          reflectedLight.indirectSpecular += hemisphereLights[0].skyColor*(.48*grazing);
          ${planetLighting}
          ${spill ? `
          vec3 spill = ${core ? 'raidReactor*raidPulse*1.42' :
            'mix(vec3(1.,.34,.068),vec3(.16,.64,1.),raidLocalLight.y)*(.56+1.57*raidLocalLight.y)'};
          reflectedLight.indirectDiffuse += spill*raidLeak*(.08+material.diffuseColor)*raidCavity;
          reflectedLight.indirectSpecular += spill*raidLeak*(.18+.46*edge)*polish;` : ''}
        #endif
      `)
      if (damageBlink) {
        shader.uniforms.raidDamageBlink = damageBlink
        shader.fragmentShader = 'uniform bool raidDamageBlink;\n' + shader.fragmentShader
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
          #ifdef USE_INSTANCING
          bool raidFlash = raidCondition.z < 0.;
          #else
          bool raidFlash = raidDamageBlink;
          #endif
          if (raidFlash) outgoingLight = mix(outgoingLight * vec3(1., .06, .04), vec3(.82, .009, .006), .42);
          #include <opaque_fragment>
        `)
      }
      // Three supplies USE_INSTANCING to the vertex shader only. Use
      // the matching fragment path for the per-ship values as well.
      if (wear) installWear(shader, wear, joints, mounts, spec?.special === 'squid' || spec?.special === 'snake', spec?.bossStage === 11)
      if (shader.instancing) shader.fragmentShader = '#define USE_INSTANCING\n' + shader.fragmentShader
    }
    material.customProgramCacheKey = () => 'sid-hull-light-v8:' + (spec?.bossStage === 11 ? 'triarch:' : '') + (joints ? 'joint:' : mounts ? 'mount:' : wear ? 'boss:' : '') + (core ? 'reactor:' : spill ? 'turbine:' : '') + (fittings ? 'fitted:' : '') + (damageBlink ? 'pilot:' : '')
      + (lined ? 'lined:' : '') + (structural ? 'airframe:' : '') + (plated ? 'plate:' : '') + (sharedPaint ? 'shared:' : '') + baseKey
    if (combatLights) bindCombatLighting(material,combatLights,true)
    bindings.push({ wear, local, material, opacity: material.opacity, emissiveIntensity: material.emissiveIntensity, sunVisibility, damageBlink })
  }
  return { owned, bindings, rig, devil }
}
