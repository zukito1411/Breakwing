import { Vector4, type MeshStandardMaterial } from 'three'
import type { LiveHullDraw } from './liveHullBridge'
import { FRACTURE_SECONDS } from './structuralDamage'

type Program = Parameters<MeshStandardMaterial['onBeforeCompile']>[0]
export type SurfaceWear = { loss: Vector4; gear: Vector4 }
export const makeSurfaceWear = (): SurfaceWear => ({loss:new Vector4(0,0,0,0),gear:new Vector4(0,0,0,0)})

export function sampleSurfaceWear(state: SurfaceWear, draw: LiveHullDraw, reduced: boolean) {
  // Always overwrite all channels. Reused hulls, options, mirages and
  // identical co-op craft must never inherit a previous occupant's scars.
  const wear = draw.wear
  state.loss.set(wear?.portLoss ?? 0, wear?.starboardLoss ?? 0, wear?.keelLoss ?? 0,
    draw.exposed ? 1 : draw.service ?? 0)
  state.gear.set(reduced ? 0 : draw.steer ?? 0, reduced ? 0 : draw.bay ?? draw.recoil ?? 0,
    wear?.fractureSide ?? 0, reduced ? 0 : (wear?.fractureTime ?? 0) / FRACTURE_SECONDS)
}

// Local positions keep damage glued to the armor across banking, rotation,
// perspective, deck inspection and the protection contour pass.
const joints = `
  float side = sign(position.x);
  float broken = side < 0. ? wearLoss.x : wearLoss.y;
  if (raidJoint.x == 1.) {
    // Gimbal just the nozzle lip. Its first ring stays welded to the pod.
    transformed.x -= wearGear.x * raidJoint.y * .15;
    transformed.y -= abs(wearGear.x) * raidJoint.y * .075;
  } else if (abs(raidJoint.x) == 3.) {
    float openBay = max(wearGear.y, min(.78,broken*.92));
    transformed.x += side * sign(raidJoint.x) * raidJoint.y * .31 * openBay;
    transformed.z += sign(position.z) * min(1.,openBay*4.) * .87;
  } else if (raidJoint.x == 2.) {
    transformed.z += wearGear.x * side * raidJoint.y * .24;
    // The replaceable trailing panel lifts out of its recess, leaving
    // the continuous underlying wing skin and the silhouette intact.
    if (broken >= 1. && wearLoss.w < .36) {
      float t = 1.-(side == wearGear.z ? wearGear.w : 0.);
      transformed.x += side*24.*t;
      transformed.y -= 38.*t*t;
      transformed.z += 34.*t;
      if (t >= .97) transformed = vec3(0.);
    }
  }
`

const sockets = `
  float side = raidMount.w;
  float broken = side == 0. ? wearLoss.z : side < 0. ? wearLoss.x : wearLoss.y;
  if (side < 1.5) {
    vec3 p = position-raidMount.xyz;
    if (broken >= 1.) {
      float t = 1.-(side == wearGear.z ? wearGear.w : 0.);
      float drift = (side == 0. ? .38 : side);
      float angle = drift * t * (5.6+abs(raidMount.x)*6.);
      float c = cos(angle), s = sin(angle);
      mat2 spin = mat2(c,s,-s,c);
      p.xy = spin*p.xy;
      transformed = raidMount.xyz + p*(1.-smoothstep(.48,.97,t))
        + vec3(drift*.35*t, (.13-raidMount.x*.28)*t, .27*t-.16*t*t);
      if (t >= .999) transformed = vec3(0.);
    } else {
      // Slide into the stationary mounting collar along the local bore.
      transformed.xy -= normalize(p.xy+vec2(.0001)) * .015 * wearGear.y * smoothstep(.012,.04,length(p));
    }
  }
`

const damage = `
  vec3 loss = wearLoss.xyz;
  if (dot(loss,vec3(1.)) > 0. || wearLoss.w > 0.) {
    vec2 p = wearPoint.xy;
    float side = sign(p.x);
    float bank = side < 0. ? loss.x : loss.y;
    #ifdef FLIGHT_JOINTS
      vec2 q = vec2(abs(p.x)-.126, p.y+.082);
      vec2 k = vec2(p.x,p.y+.16);
      // A sweep of pale arc light closes each seam as the deck crew services it.
      float front = mix(-.68,.68,wearLoss.w);
      float repair = smoothstep(front-.045,front+.025,p.y);
      float arc = (1.-smoothstep(.0,.03,abs(front-p.y))) * step(.001,wearLoss.w);
      float exposed = 0.;
    #else
      vec2 q = vec2(abs(p.x)-.227,p.y+.105);
      vec2 k = vec2(p.x,p.y+.045);
      #ifdef RAID_FOCAL_ART
        // Follow the painted lens on each deck, including the two eyes
        // of the serpent. Paired outer lenses leave the core on center.
        if (bossFocus.x < .05) k = vec2(abs(p.x)-bossFocus.x,p.y+bossFocus.y-.5);
      #endif
      #ifdef TRIARCH
        q = vec2(abs(p.x)-.274,p.y+.258);
        k.y = p.y+.26;
      #endif
      float repair = 1., arc = 0.;
      float exposed = wearLoss.w;
      #if defined(BIOLOGICAL_HULL) && !defined(RAID_FOCAL_ART)
        // The arm rig has its own local origin, separate from the head.
        exposed = 0.;
      #endif
    #endif
    // Fold three frequencies into angular chips. Coordinates come from
    // the original metal, independent of screen pixels and camera motion.
    vec2 chip = vec2(q.x*1.3+q.y*.46,q.y-q.x*.35)+side*.015;
    vec3 saw = abs(fract(vec3(chip.x+chip.y,chip.y-.4*chip.x,chip.x-.8*chip.y)
        * vec3(13.,26.,57.) + wearPoint.z*vec3(2.,5.,7.))-.5)-.25;
    float grit = dot(saw,vec3(.104,.062,.033));
    vec2 cell = chip * vec2(30.,21.);
    float seam = cell.x + floor(cell.y)*.47;
    float edge = abs(fract(seam)-.5);
    float tear = abs(chip.y+.054*abs(fract(5.*chip.x)-.5) + grit*.61);
    float scorched = length(chip*vec2(.89,1.28)) + grit;
    float charred = bank * (1.-smoothstep(.014,.081+bank*.103,scorched));
    float keel = (1.-smoothstep(.007,.10,length(k*vec2(1.4,.82))+grit*.55));
    float localLoss = max(charred, loss.z*keel)*repair;
    #ifdef TRIARCH
      if (abs(p.x)<.128) localLoss = loss.z * keel;
    #endif
    float metalBand = smoothstep(.12,.59,localLoss)*(1.-smoothstep(.58,.86,localLoss));
    // Heat bluing, a bright stripped edge, then a recessed carbonized well.
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.048,.066,.108),metalBand*.78);
    float cut = smoothstep(.27,.78,localLoss);
    float ribs = smoothstep(.29,.48,edge) * (.56+.44*saw.z);
    vec3 interior = vec3(.006,.007,.011) + vec3(.087,.093,.098)*ribs;
    #ifdef CAPITAL_ARMOR_ATLAS
      // Reveal pipes and cabling from the existing metal atlas underneath
      // shattered plating. The sampling branch is constant across a hull.
      vec2 wiring = vec2(abs(p.x),p.y+.48)*vec2(.92,.47)+vec2(.51,.01);
      interior += texture2D(bossArmorArt,clamp(wiring,vec2(.51,.01),vec2(.99,.49))).rgb*.86;
    #endif
    diffuseColor.rgb = mix(diffuseColor.rgb,interior,cut*.93);
    float rim = 1.-smoothstep(.005,.056,abs(localLoss-.54));
    diffuseColor.rgb += vec3(.24,.17,.132)*rim;
    roughnessFactor = mix(roughnessFactor,.84,cut);
    metalnessFactor = mix(metalnessFactor,.14,cut);
    float heat = wearGear.w * (1.-step(.51,abs(wearGear.z-side)));
    float fissure = (1.-smoothstep(.001,.009,tear)) * smoothstep(.11,.65,localLoss);
    float sparks = smoothstep(.055,.23,saw.z+saw.y*.83);
    float molten = (.3+2.5*heat)*fissure*(.18+sparks)
        + cut*(.009+heat*.059) + cut*(.27+1.29*heat)*ribs*sparks;
    #ifdef BIOLOGICAL_HULL
      totalEmissiveRadiance += vec3(.72,.025,.134)*molten;
    #else
      totalEmissiveRadiance += vec3(1.,.21,.027)*molten;
    #endif
    totalEmissiveRadiance += vec3(.14,.92,1.45)*arc;
    #ifndef FLIGHT_JOINTS
      // A white-hot center and an amber spill read even at combat scale.
      float hot = exposed*keel;
      totalEmissiveRadiance += hot*vec3(1.88,.39,.026)*(.65+.5*sparks)
          + hot*hot*hot*vec3(2.4,1.42,.38);
    #endif
  }
`

export function installWear(shader: Program, wear: SurfaceWear, flight: boolean, mounts: boolean, organic: boolean, hydra: boolean) {
  shader.uniforms.raidLoss = {value:wear.loss}
  shader.uniforms.raidGear = {value:wear.gear}
  const defines = (hydra ? '#define TRIARCH\n' : '') + (flight ? '#define FLIGHT_JOINTS\n' : '') + (organic ? '#define BIOLOGICAL_HULL\n' : '')
  const common = defines + `
    varying vec3 wearPoint;
    #ifdef USE_INSTANCING
      varying vec4 wearLoss, wearGear;
    #else
      uniform vec4 raidLoss, raidGear;
      #define wearLoss raidLoss
      #define wearGear raidGear
    #endif
  `
  shader.vertexShader = common + `
    #ifdef USE_INSTANCING
      attribute vec4 instanceLoss, instanceGear;
    #endif
    ${flight ? 'attribute vec2 raidJoint;' : mounts ? 'attribute vec4 raidMount;' : ''}
  ` + shader.vertexShader
  shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    #ifdef USE_INSTANCING
      wearLoss = instanceLoss;
      wearGear = instanceGear;
    #endif
    #ifdef TRIARCH
      // Each armored neck retracts to its collar when its fire control
      // goes dark. Keep the closed mesh, including the underside, intact.
      float neck = abs(position.x)<.13 ? 0. : sign(position.x);
      float fault = neck==0. ? wearLoss.z : neck<0. ? wearLoss.x : wearLoss.y;
      if (fault>=1.) {
        float t = neck==wearGear.z ? 1.-wearGear.w : 1.;
        float collapse = smoothstep(0.,.65,t)*smoothstep(.016,.23,-position.y);
        transformed.y = mix(position.y,position.y*.29-.028,collapse);
        transformed.z *= 1.-collapse*.52;
      }
    #endif
    wearPoint = position${flight ? '/288.' : ''};
    ${flight ? joints : mounts ? sockets : ''}
  `)
  const focus = shader.uniforms.bossFocus ? '#define RAID_FOCAL_ART\n' : ''
  shader.fragmentShader = focus + common + shader.fragmentShader.replace('#include <lights_physical_fragment>',
    damage + '\n#include <lights_physical_fragment>')
}
