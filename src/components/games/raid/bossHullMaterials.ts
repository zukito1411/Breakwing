import { BOSS_FOCI } from './bossHullDesigns'
import { BOSS_KEEL_DESIGNS } from './bossKeelDesigns'
import { LinearMipmapLinearFilter, SRGBColorSpace, Texture, type MeshStandardMaterial } from 'three'
import { getPublicAssetUrl } from '../sound'
import { BOSS_ARMOR_ASSET_PATH } from './bossCatalog'
import { MOTHERSHIP_KEEL_ART } from './specialBossCatalog'

let armor: Texture | null = null
let pending: Promise<Texture> | null = null
let keel:Texture|null=null
let pendingKeel:Promise<Texture>|null=null
export function getBossArmorTexture() { return armor }
/** One shared generated atlas. Decode, mipmaps and GPU upload happen during
 * the existing enemy-admission warmup, never when a boss enters combat. */
export function loadBossArmorTexture(): Promise<Texture> {
  if (armor) return Promise.resolve(armor)
  if (pending) return pending
  pending=(async()=>{
    const image=new Image()
    image.src=getPublicAssetUrl(BOSS_ARMOR_ASSET_PATH)
    await image.decode()
    const texture=new Texture(image)
    texture.name='capital-armor-atlas-v1'
    texture.colorSpace=SRGBColorSpace
    texture.minFilter=LinearMipmapLinearFilter
    texture.generateMipmaps=true
    texture.needsUpdate=true
    armor=texture
    return texture
  })().finally(()=>{pending=null})
  return pending
}

/** One shared underbelly painting, decoded in hull admission and uploaded
 * alongside the deck. No texture conversion or fetch occurs during combat. */
export function loadMothershipKeelTexture():Promise<Texture> {
  if(keel)return Promise.resolve(keel)
  if(pendingKeel)return pendingKeel
  pendingKeel=(async()=>{
    const image=new Image();image.src=getPublicAssetUrl(MOTHERSHIP_KEEL_ART)
    await image.decode()
    const texture=new Texture(image);texture.name='mothership-keel-v1'
    texture.colorSpace=SRGBColorSpace;texture.minFilter=LinearMipmapLinearFilter
    texture.generateMipmaps=true;texture.needsUpdate=true
    keel=texture
    return texture
  })().finally(()=>{pendingKeel=null})
  return pendingKeel
}

export function prepareBossArmor(material: MeshStandardMaterial, limbSkin?: Texture | null) {
  const stage=Number(material.userData.bossHullStage)
  if (!stage || !armor) return null
  const lower=BOSS_KEEL_DESIGNS[stage]
  const organic=stage===5||stage===10
  const paint=organic ? limbSkin ?? material.map : armor
  const rounded=stage===15&&keel!==null
  // Capital bulkheads share the armor atlas. The final hull keeps its bronze sides.
  const panel=[7,8,12,14,15].includes(stage) ? [.51,.51,.48,.48] : [.01,.51,.48,.48]
  const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>previousKey+(rounded?':rounded-saucer-v1':lower?':ventral-armor-v2:'+(lower.warm?'warm':'cool'):':capital-paint-v1')
  material.onBeforeCompile=(shader,renderer)=>{
    previous.call(material,shader,renderer)
    shader.uniforms.bossFocus={value:BOSS_FOCI[stage]}
    shader.uniforms.bossArmorPanel={value:panel}
    shader.uniforms.bossArmorArt={value:paint}
    shader.uniforms.bossArmorTint={value:stage===15?[1,.72,.31]:[1,1,1]}
    if(rounded)shader.uniforms.bossKeelArt={value:keel}
    shader.vertexShader='varying vec3 bossSurface, bossNormal;\n'+shader.vertexShader
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bossSurface=position;
      bossNormal=normal;
    `)
    shader.fragmentShader=(rounded?'uniform sampler2D bossKeelArt;\n':'')+'uniform vec4 bossFocus, bossArmorPanel;\nuniform vec3 bossArmorTint;\nuniform sampler2D bossArmorArt;\nvarying vec3 bossSurface, bossNormal;\n'+shader.fragmentShader
    if(!organic)shader.fragmentShader='#define CAPITAL_ARMOR_ATLAS\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 armorNormal=normalize(bossNormal);
      // The lofted deck keeps its registered artwork even on steep plates.
      // A normal-based mask replaced eyes, scale patterns and golden decks
      // with repeated bulkhead paint. Only actual contour walls need it.
      float bossFlank=volumeWall;
      float bossUnderside=${lower||organic?'1.-smoothstep(-.003,0.,bossSurface.z)':rounded?'1.-smoothstep(-.15,.05,armorNormal.z)':'0.'};
      ${organic?`
      if(max(bossUnderside,bossFlank)>0.) {
        // Wrap the existing scales across the back and the return of each fin.
        float arc=atan(bossSurface.x,max(.004,-bossSurface.z));
        vec2 skinUv=vec2(bossSurface.x*.62+arc*.081,bossSurface.y-.07*bossSurface.z)*3.2;
        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(bossArmorArt,skinUv).rgb,max(bossUnderside,bossFlank));
      }`:`
      if(bossFlank>0.) {
        float along=abs(armorNormal.x)>abs(armorNormal.y)?bossSurface.y:bossSurface.x;
        vec2 panelUv=bossArmorPanel.xy+fract(vec2(along*1.9+.5,bossSurface.z*3.5))*bossArmorPanel.zw;
        vec3 panelPaint=texture2D(bossArmorArt,panelUv).rgb;
        panelPaint*=bossArmorTint;
        ${rounded?'panelPaint=texture2D(bossKeelArt,bossSurface.xy+vec2(.5)).rgb;':''}
        diffuseColor.rgb=mix(diffuseColor.rgb,panelPaint,bossFlank);
      }
      // Steep risers beneath the deck fittings otherwise stretch a few
      // pixels of top paint down an entire storey. Retain the livery and
      // emboss it with the local machinery tile on those risers only.
      if(bossSurface.z>.006 && bossFlank==0. && abs(armorNormal.z)<.52 && vMapUv.x>0. && vMapUv.x<1.) {
        float along=abs(armorNormal.x)>abs(armorNormal.y)?bossSurface.y:bossSurface.x;
        vec2 tile=vec2(.012,.012)+fract(vec2(along*2.6+.5,bossSurface.z*3.8))*.476;
        vec3 steel=texture2D(bossArmorArt,tile).rgb;
        float relief=1.-smoothstep(.07,.52,abs(armorNormal.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(.42+steel*1.5)+steel*.37,relief);
      }
      `}
      ${rounded?'if(bossUnderside>0.)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(bossKeelArt,bossSurface.xy+vec2(.5)).rgb,bossUnderside);':''}
      ${lower?`
      if(bossUnderside>0.) {
        // The full-resolution shared atlas has separate machinery and armor
        // quadrants. World-space mapping gives the keel its own surface paint.
        vec3 weights=pow(abs(armorNormal),vec3(4.));weights/=max(.001,weights.x+weights.y+weights.z);
        // Machinery stays inside the shallow recesses. The exposed plates
        // get continuous brushed plating rather than a pipe across every rib.
        bool recess=bossSurface.z>-.029;
        vec2 lowerTile=recess?vec2(.51,.01):vec2(.51,.51);
        vec2 lowerUv=vec2(abs(bossSurface.x)*1.84+.03,bossSurface.y+.5);
        vec3 skin=texture2D(bossArmorArt,lowerTile+clamp(lowerUv,0.,1.)*.48).rgb*weights.z;
        skin*=recess?.52:.39;
        skin+=texture2D(bossArmorArt,vec2(.01,.51)+fract(vec2(bossSurface.y*1.8+.5,-bossSurface.z*6.))*.48).rgb*weights.x;
        skin+=texture2D(bossArmorArt,vec2(.01,.51)+fract(vec2(bossSurface.x*1.8+.5,-bossSurface.z*6.))*.48).rgb*weights.y;
        skin*=vec3(${lower.warm?'1.10,.97,.84':'.91,1.,1.08'});
        #ifdef USE_COLOR
        skin*=vColor.rgb;
        #endif
        diffuseColor.rgb=mix(diffuseColor.rgb,skin,bossUnderside);
      }`:''}

      // The geometry already clips every opaque contour and interior opening.
      // Don't stretch a partially transparent edge texel over a solid bulkhead.
      diffuseColor.a=opacity;
      vec2 focusUV=(vec2(abs(vMapUv.x-.5),1.-vMapUv.y)-bossFocus.xy)/bossFocus.zw;
      float lens=(1.-smoothstep(.42,1.1,dot(focusUV,focusUV)))*(1.-bossFlank)
        *step(.001,bossSurface.z);
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.2,lens);
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance*=1.-max(bossFlank,bossUnderside)*.95;
      totalEmissiveRadiance+=diffuseColor.rgb*lens*.85;
    `)
  }
  return rounded?[paint,keel]:[paint]
}
