import { TilingSprite as RealTilingSprite, Texture as RealTexture, TextureSource } from 'pixi.js'
const { setUvs: realTilingUvs } = await import(new URL('./scene/sprite-tiling/utils/setUvs.mjs', import.meta.resolve('pixi.js')))
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import ts from 'typescript'
const read = (file) => readFileSync(new URL('../'+file,import.meta.url),'utf8')
const remaster = JSON.parse(read('docs/cosmos-remaster-manifest.json'))
assert.equal(createHash('sha256').update(readFileSync(remaster.file)).digest('hex'),remaster.sha256)
assert.equal(createHash('sha256').update(readFileSync(remaster.source)).digest('hex'),remaster.sourceSha256,'original art changed during remastering')
assert.deepEqual(remaster.dimensions,[2048,2048])
assert.equal(remaster.outputContentPerRegion,1008)
assert.ok(remaster.comparison.every(region=>region.meanAbsRgbErrorAtSourceSize.every(error=>error<2)), 'remaster changed the established scene colors/composition')
const load = (source, jsx=false) => import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:jsx?ts.JsxEmit.React:undefined}}).outputText).toString('base64'))
const surface = await load(read('src/components/games/raid/surfaceMotion.ts'))
const { DEFAULT_RAID_PALETTE } = await load(read('src/components/games/raid/raidPalette.ts'))
const material = await load(read('src/components/games/raid/sceneryMaterial.ts'))
const journey = await load(read('src/components/games/raid/journey.ts'))
const regions = await load(read('src/components/games/raid/cosmos.ts'))
const {cosmicRegionIndex,edgeFlyby,cosmicArrival}=regions
for (const [stage,index] of [[1,0],[4,0],[5,1],[8,1],[9,2],[12,2],[13,3],[15,3],[999,3],[9101,1],[9102,2],[9103,3],[NaN,0]]) assert.equal(cosmicRegionIndex(stage),index)
assert.match(cosmicArrival(5,true).name,/Pelagic/)
assert.match(cosmicArrival(10,true).name,/Cinder/)
assert.equal(cosmicArrival(5,false).name,'Amber Ringway')
for(let t=0;t<260;t+=.02) {
 const passes=[edgeFlyby(t,0),edgeFlyby(t,1)]
 assert.ok(passes.every(v=>v===-1||(v>=0&&v<1)))
 assert.ok(passes.filter(v=>v>=0).length<=1,'edge passes should be rare and staggered')
}
// Exercise the production atlas loader with texture stand-ins. Assert pooling and gutters.
let art=read('src/components/games/raid/cosmosArt.ts').replace(/^import .*\n/gm,'')
art=`
export let loads=0, made=0;
class Rectangle { constructor(x,y,width,height){Object.assign(this,{x,y,width,height})} }
class Texture {constructor(options){made++;Object.assign(this,options)}}
const Assets={load:async(url)=>{loads++;if((globalThis.__failCosmosRemaster&&url.includes('cosmos-regions-remaster'))||(globalThis.__failAllRemasters&&url.includes('remaster')))throw new Error('missing remaster');const size=url.includes('remaster')?2048:1024;return {width:size,height:size,source:{}}}};
const getPublicAssetUrl=p=>p;
const bakeSceneryLighting=()=>null;
`+art
const atlas=await load(art)
await Promise.all([atlas.preloadCosmosArt(),atlas.preloadCosmosArt()])
assert.equal(atlas.loads,3);assert.equal(atlas.made,12)
assert.equal(atlas.getJourneyPlanet(0).source,atlas.getJourneyPlanet(1).source)
assert.equal(atlas.getJourneyPlanet(0).source,atlas.getJourneySurface(0).source)
assert.equal(atlas.getJourneyPlanet(0).frame.width,928)
assert.equal(atlas.getJourneySurface(1).frame.width,1008)
for(let i=0;i<4;i++) {
 const tile=atlas.getCosmosBackdrop(i),landmark=atlas.getCosmosLandmark(i)
 assert.equal(tile.frame.width,1008);assert.equal(landmark.frame.width,928)
 assert.equal(tile.frame.x%1024,8,'remastered background lost its sampling gutter')
 assert.equal(tile.source.autoGenerateMipmaps,false)
 assert.equal(tile.source,atlas.getCosmosBackdrop(0).source)
 assert.equal(landmark.source,atlas.getCosmosLandmark(0).source)
}
globalThis.__failCosmosRemaster=true
try {
 const fallback=await load(art+'\n// original nebula fallback scenario')
 await fallback.preloadCosmosArt()
 assert.equal(fallback.loads,4,'failed remaster did not load the original nebula')
 for(let i=0;i<4;i++)assert.equal(fallback.getCosmosBackdrop(i).frame.width,504,'region nebula vanished after HD load failure')
} finally {delete globalThis.__failCosmosRemaster}
globalThis.__failAllRemasters=true
try {
 const fallback=await load(art+'\n// all original scenery fallback scenario')
 await fallback.preloadCosmosArt()
 assert.equal(fallback.loads,6)
 assert.equal(fallback.getCosmosLandmark(0).frame.width,464)
 assert.equal(fallback.getJourneyPlanet(0).frame.width,464)
 assert.equal(fallback.getJourneySurface(0).frame.width,504)
} finally {delete globalThis.__failAllRemasters}
// Use real scene methods, stubbing Pixi objects only: no browser/device FPS claim.
let source=read('src/components/games/raid/background.ts').replace(/^import .*\n/gm,'')
const sceneHelpers=['raidView','sceneryHulls','depthProjection','starVariability','sectorAtmosphere','stage13At5','cruiseTiming','wreckVariety','flightEffects','chaseSun']
source=sceneHelpers.map(name=>read('src/components/games/raid/'+name+'.ts').replace(/^import .*\n/gm,'')).join('\n')+`
const sceneryTint=${material.sceneryTint.toString()};
const createRaidJourneyView=${journey.createRaidJourneyView.toString()};
const ease=n=>{const t=unit(n);return t*t*(3-2*t)};
const JOURNEY_CLEAR_SECONDS=3.15;
const getRaidStageEntrySeconds=${journey.getRaidStageEntrySeconds.toString()};
const sampleRaidJourney=${journey.sampleRaidJourney.toString()};
const createSurfaceCameraFrame=${surface.createSurfaceCameraFrame.toString()};
const positiveSurfaceModulo=${surface.positiveSurfaceModulo.toString()};
const sampleSurfaceCamera=${surface.sampleSurfaceCamera.toString()};
const getSurfaceIslandY=${surface.getSurfaceIslandY.toString()};
const PLANET_DEPTH=[30,20,10],PLANET_PARALLAX=[.018,.009,.004];
const COSMIC_REGIONS=${JSON.stringify(regions.COSMIC_REGIONS)};
const cosmicRegionIndex=${cosmicRegionIndex.toString()},edgeFlyby=${edgeFlyby.toString()};
const frame={width:512,height:512};
const COMBAT_TILE={fragment:0}, getRaidCombatFrame=()=>frame;
const wreckFrames=Array.from({length:8},(_,id)=>({width:464,height:464,id}));
const getWreckTexture=i=>wreckFrames[i];
const getCosmosBackdrop=i=>i>=0&&i<4?frame:undefined,getCosmosLandmark=getCosmosBackdrop,getCosmosBloom=getCosmosBackdrop,getJourneyPlanet=getCosmosBackdrop,getJourneySurface=getCosmosBackdrop,getJourneyBloom=getCosmosBackdrop,getSurfaceTerrain=()=>globalThis.__surfaceTestTexture??frame;
const DEG=Math.PI/180,COMET_ASSET_HEAD_ANGLE=0;
const seededNoise=(i,s)=>((i*37+s*19)%100)/100;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export let sprites=0;
class Sprite {
 constructor(){sprites++;this.visible=false;this.texture=frame;this.zIndex=0;this.scaleX=this.scaleY=1;this.anchor={set(){}};this.scale={x:1,set:(x,y=x)=>{this.scale.x=x;this.scaleX=x;this.scaleY=y}};this.position={set:(x,y)=>{this.x=x;this.y=y}}}
 get width(){return this.texture.width*this.scaleX} set width(v){this.scaleX=v/this.texture.width}
 get height(){return this.texture.height*this.scaleY} set height(v){this.scaleY=v/this.texture.height}
}
class TilingSprite extends Sprite {
 constructor(){super();this._width=this._height=1;this.tileScale={set:(x,y=x)=>{this.tileScale.x=x;this.tileScale.y=y}};this.tilePosition={set:(x,y)=>{this.tilePosition.x=x;this.tilePosition.y=y}}}
 get width(){return this._width} set width(v){this._width=v}
 get height(){return this._height} set height(v){this._height=v}
}
class Texture {static WHITE=frame}
class Container {constructor(){this.position={set(){}};this.pivot={set(){}};this.scale={set(){}}} }
class Graphics {constructor(){this.position={set(){}}} clear(){} }
class WebGLRenderer {}
class RaidGpuForeground {}
class AsteroidBelt {}
class AstrophageField {update(){}}
class OrbitalCombatRocks {}
const hullKey = key => key
class SpaceBackdrop {mesh={visible:false}}
const CRUISE_HULL_KEYS=['rockyFlyby','graceFlyby']
const createShipLightingFrame=()=>({planet:new Float32Array(4),field:{sample:()=>0,add(){}},sun:[0,0,1]})
class LandscapePlanetAtmosphere {root=new Container();seconds=0;warm(){} update(w,h,time){this.seconds=time/1000} hide(){} destroy(){}}
class CelestialScenery {root=new Container();nebulaRoot=new Container();update(){}hide(){}destroy(){}}
class CelestialClock {advance(time){return time/1000}}
class RaidTravelMotion {x=0;y=0;drift=0;}
`+source
const background=await load(source)
// Camera pitch and bank must move the solar bearing with the sky.
const sun={},turned={}
background.sunBearing(sun,{skyX:0,skyY:0},844,390,1,-1,-.4)
background.sunBearing(turned,{skyX:.1,skyY:-.08},844,390,1,-1,-.4)
assert.ok(sun.x>0 && sun.x<422 && sun.y>0 && sun.y<195)
assert.ok(Math.abs(turned.x-sun.x-84.4)<1e-6)
assert.ok(Math.abs(turned.y-sun.y+31.2)<1e-6)
const scene=new background.PixiRaidBackground()
scene.planetSprites.forEach((sprite,i)=>sprite.zIndex=material.PLANET_DEPTH[i])
for(const key of ['galaxy','galaxy2','galaxy3','galaxy4','asteroid','planet1','planet2','planet3','planet4','planet5','planetNebula','spaceStation','sun'])scene.assetTextures.set(key,{width:400,height:400})
const count=background.sprites
// The soft glow catalogue is static. Its brightness must continue to change
// without rewriting positions, even after rotation or a surface transition.
const stars=[...scene.farStarSprites,...scene.depthStarSprites]
let writes=0
for (const sprite of stars) {
 const set=sprite.position.set
 sprite.position.set=(x,y)=>{writes++;set(x,y)}
}
const updateStars=(width,height,quality,theme,time)=>{
 scene.starClock.seconds=time
 scene.updateStarfield(width,height,quality,1,'#bde5ff','#ffffff',theme)
 return stars.filter(s=>s.visible)
}
for (const [width,height] of [[844,390],[393,852]]) {
 for (const quality of ['max','high','medium','low']) {
  writes=0
  const visible=updateStars(width,height,quality,1,0)
  assert.ok(writes>0 && visible.length>10)
  const initial=visible.map(s=>s.alpha)
  writes=0
  assert.equal(updateStars(width,height,quality,1,1).length,visible.length)
  assert.equal(writes,0,'unchanged stars rewrote their screen transforms')
  assert.ok(visible.every(s=>Number.isFinite(s.alpha) && s.alpha>=0 && s.alpha<=1))
  assert.ok(visible.some((s,i)=>s.alpha!==initial[i]),'cached stars stopped twinkling')
  assert.equal(updateStars(width,height,quality,9101,2).length,0)
  assert.equal(updateStars(width,height,quality,9102,3).length,0)
  assert.equal(updateStars(width,height,quality,1,4).length,visible.length)
 }
}
for(const [stage,region] of [[1,0],[5,1],[9,2],[13,3],[9101,1],[9102,2],[9103,3]]) for(const quality of ['low','medium','high']) {
 scene.cosmosRegion=region;scene.cosmosPrevious=(region+3)%4;scene.cosmosEntered=0
 for(const seconds of [0,.5,2,3,8,25,91,1e6]) {
  scene.updateGalaxies(1000,500,seconds,stage,quality==='low',quality==='medium')
  scene.updatePlanets(1000,500,seconds,DEFAULT_RAID_PALETTE,stage,quality==='low',quality==='medium')
  scene.updateWrecks(1000,500,seconds,stage,quality==='low',quality==='medium')
  scene.updateScenic(1000,500,seconds,stage,quality==='low',quality==='medium')
  scene.updateBackgroundObjects(1000,500,seconds,stage,quality==='low',quality==='medium')
  scene.updateSceneryBloom(stage,quality==='low',quality==='medium')
  for(const sprite of [...scene.planetSprites,...scene.wreckSprites,...scene.scenicSprites,...scene.asteroidSprites,...scene.debrisSprites].filter(s=>s.visible)) assert.equal(sprite.alpha,1,'solid scenery became transparent')
  assert.ok(scene.sceneryBloomSprites.filter(s=>s.visible).length <= (quality==='low'?0:quality==='medium'?1:2))
  const galaxies=scene.galaxySprites.filter(s=>s.visible)
  const nebulae=scene.nebulaSprites.filter(s=>s.visible)
  if(stage!==9101&&stage!==9102) {
   assert.equal(nebulae.length,quality==='low'||seconds===0||seconds>=2.4?1:2)
   const opacity=nebulae.reduce((below,plate)=>below+(1-below)*plate.alpha*scene.nebulaOpacity,0)
   assert.ok(Math.abs(opacity-.30)<1e-6,'regional transition changed nebula opacity')
   assert.equal(galaxies.length,quality==='low'?0:quality==='medium'?1:2,'nebula replaced the original distant galaxies')
   const authored=background.getRaidBackgroundScene(stage).galaxies
   for(let i=0;i<galaxies.length;i++) {
    assert.equal(galaxies[i].texture,scene.assetTextures.get(authored[i].asset),'galaxy was assigned a nebula plate')
    assert.equal(galaxies[i].alpha,authored[i].alpha*(quality==='medium'?.78:1),'nebula opacity leaked into the original galaxy material')
   }
   assert.equal(scene.backdrop.mesh!==undefined,true)
  } else {
   assert.equal(galaxies.length,0,'space art must not overwrite surface arenas')
   assert.equal(nebulae.length,0,'nebula must not overwrite surface arenas')
  }
  const all=[...scene.nebulaSprites,...scene.galaxySprites,...scene.planetSprites,...scene.scenicSprites,...scene.asteroidSprites,...scene.debrisSprites]
  for(const sprite of all.filter(s=>s.visible)) {
   assert.ok(Number.isFinite(sprite.x)&&Number.isFinite(sprite.y)&&Number.isFinite(sprite.scaleX))
   assert.ok(sprite.alpha>=0&&sprite.alpha<=1)
  }
 }
}
assert.equal(background.sprites,count,'scene updates allocated new sprites')
assert.ok(scene.planetSprites[0].zIndex>scene.planetSprites[1].zIndex && scene.planetSprites[1].zIndex>scene.planetSprites[2].zIndex,'near planets must occlude far planets')
scene.cosmosRegion=0;scene.travel.near=300;scene.travel.rush=0
scene.updateSpeedLines(1000,500,false,false,1)
assert.ok(scene.speedLineSprites.some(s=>s.visible&&s.alpha>0),'cruise speed lines are missing')
const line=scene.speedLineSprites.find(s=>s.visible&&s.alpha>0),beforeY=line.y,beforeAlpha=line.alpha
scene.travel.near+=1;scene.updateSpeedLines(1000,500,false,false,1)
assert.ok(line.y>beforeY,'speed lines must follow forward travel, not radiate sideways')
const cruiseY=line.y
scene.travel.rush=1;scene.updateSpeedLines(1000,500,false,false,1)
assert.equal(line.y,cruiseY,'changing rush strength teleported the line phase')
assert.ok(line.alpha>beforeAlpha,'rush lines must be stronger than cruise')
assert.equal(line.rotation,0)
scene.updateSpeedLines(390,844,false,false,1)
const fixedX = line.x, streakWidth = line.width, streakTexture = line.texture
for (const drift of [.8,-.8]) {
 scene.travel.drift=drift
 scene.updateSpeedLines(390,844,false,false,1)
 assert.equal(line.rotation,0,'banking should keep the streak vertical')
 assert.equal(line.x,fixedX,'banking should keep the streak on its lane')
 assert.equal(line.width,streakWidth,'banking should preserve the streak width')
 assert.equal(line.texture,streakTexture,'banking should preserve the PR 21 streak art')
}
// Project the local deck normal (+Z) and bow (+Y) using the production
// shader uniforms. Landscape rotates the entire playfield 90 degrees.
function checkFlyby(anchor, incoming, view, chase) {
  const hulls = new background.SceneryHulls()
  hulls.add(anchor,'visitor',false,view)
  const uniforms = {uPitch:[],uYaw:[],uRoll:[],uSlope:[]}
  const mesh = {position:{copyFrom(){}},scale:{set(){}}}
  hulls.slots[0].parts.push({mesh,params:{uniforms}})
  for (const landscape of chase ? [false] : [false,true]) {
    hulls.update(390,844,800,landscape,()=>20,()=>undefined,undefined,undefined,chase)
    const {uPitch:[cp,sp],uYaw:[cy,sy],uRoll:[cr,sr]} = uniforms
    const up = landscape ? -sy*cr+cy*sp*sr : chase ? -sy*sr-cy*sp*cr : cy*cp
    assert.ok(up > .25,'inverted deck in ' + (landscape ? 'landscape' : chase ? 'chase' : 'portrait'))
    assert.ok((incoming ? 1 : -1)*(chase ? sp : -cp*cr) > .25,'bow points against traffic')
  }
  hulls.restoreAnchors()
}
scene.cosmosEntered=0
scene.updateBackgroundObjects(390,844,9,1,false,false)
const flyby = scene.asteroidSprites.find(s=>s.visible&&s.zIndex===80)
assert.equal(scene.sceneryShipKeys.get(flyby),'dreadnought','the near slot should reuse a live cruiser hull')
assert.equal(flyby.alpha,1,'the wreck must occlude the starfield')
checkFlyby(flyby,false)
checkFlyby(flyby,false,undefined,{})
scene.updateBackgroundObjects(390,844,9,1,false,true)
const rock=scene.asteroidSprites.find(s=>s.visible&&s.zIndex===80)
assert.equal(rock.texture,scene.assetTextures.get('asteroid'),'medium keeps the smaller asteroid flyby')
assert.ok(!scene.sceneryShipKeys.has(rock),'asteroid retained a stale cruiser key')
assert.equal(background.sprites,count,'steering and wreck passes should reuse the sprite pool')
scene.reducedMotion=true;scene.updateSpeedLines(1000,500,false,false,1)
assert.ok(scene.speedLineSprites.every(s=>!s.visible))
scene.reducedMotion=false
// Eight distinct atlas frames plus legacy station: offscreen changes, fixed pools and stable fleet.
const wreckScene = new background.PixiRaidBackground()
const legacy = {width:400,height:400,id:8}
wreckScene.assetTextures.set('spaceStation',legacy)
const wreckSpriteCount = background.sprites
const seen = new Set()
for (const [w,h] of [[390,844],[1280,720],[2400,600]]) {
 wreckScene.cosmosRegion=2;wreckScene.cosmosEntered=0
 for(let t=0;t<1200;t+=.37) {
  wreckScene.updateWrecks(w,h,t,4,false,false)
  wreckScene.updateScenic(w,h,t,9,false,false)
  for(const sprite of [...wreckScene.wreckSprites,...wreckScene.scenicSprites].filter(s=>s.visible)) {
   if(sprite.texture.id!==undefined)seen.add(sprite.texture.id)
   assert.equal(sprite.alpha,1)
  }
 }
 const data=background.getRaidBackgroundScene(4).wrecks
 data.forEach((layer,i)=>{
  const wrap=(1-layer.yOffset)*layer.speed
  wreckScene.updateWrecks(w,h,wrap-1e-6,4,false,false)
  const before=wreckScene.wreckSprites[i],oldTexture=before.texture
  assert.ok(before.y-Math.hypot(before.width,before.height)/2>h,'design changed before leaving viewport')
  wreckScene.updateWrecks(w,h,wrap+1e-6,4,false,false)
  const after=wreckScene.wreckSprites[i]
  assert.notEqual(oldTexture,after.texture,'pass failed to select another design')
  assert.ok(after.y+Math.hypot(after.width,after.height)/2<0,'design changed inside viewport')
 })
 wreckScene.updateScenic(w,h,129.999999,9,false,false)
 const primary=wreckScene.scenicSprites[0],old=primary.texture
 assert.ok(primary.y-Math.hypot(primary.width,primary.height)/2>h)
 wreckScene.updateScenic(w,h,130.000001,9,false,false)
 assert.notEqual(primary.texture,old)
 assert.ok(primary.y+Math.hypot(primary.width,primary.height)/2<0)
}
assert.equal(seen.size,9,'background never used all designs')
wreckScene.journey.enabled=true;wreckScene.journey.fleetSize=.4
wreckScene.wreckSeed=123
wreckScene.updateJourneyScenery(390,844,false,false)
const fleetDesign=wreckScene.scenicSprites[0].texture
for(const approach of [0,.1,.3,.7,1]) {
 wreckScene.journey.approach=approach
 wreckScene.updateJourneyScenery(390,844,false,false)
 assert.equal(wreckScene.scenicSprites[0].texture,fleetDesign,'approaching fleet morphed')
}
wreckScene.updateSceneryBloom(13,false,false)
assert.equal(wreckScene.sceneryBloomSprites[1].visible,false,'old bloom silhouette overlaid a new wreck')
wreckScene.updateJourneyScenery(390,844,true,false)
assert.equal(wreckScene.scenicSprites.filter(s=>s.visible).length,1,'low quality fleet grew')
assert.equal(background.sprites,wreckSpriteCount,'wreck pass allocated sprites')
// The two scheduled visitors share the combat lens and retain one
// physical span as they approach, cross the pilot plane and leave.
{
  const w=844,h=390
  const view={focal:h=>h,eyeX:width=>width*.48,eyeY:height=>height*.34,cameraX:0,cameraY:.407}
  const actors=scene.cruiseFlybys
  for(const [i,start,duration] of [[0,38,9.2],[1,42.2,9.7]]) {
    const side=i===0?-1:1
    let lastRange=Infinity,lastWidth=0
    let physicalSpan
    const actor=actors[i],pose=scene.cruiseViews[i]
    for(let j=0;j<120;j++) {
      scene.updateCruiseFlybys(start+duration*j/120,w,h,view)
      assert(actor.visible)
      assert(pose.distanceKm<lastRange && pose.size>lastWidth)
      assert(side*(actor.x-view.eyeX(w))>0)
      assert(Math.abs(pose.pitch-Math.PI*.5)<.1,'visitor is flat against the screen')
      physicalSpan??=pose.size*pose.distanceKm
      assert(Math.abs(physicalSpan-pose.size*pose.distanceKm)<1e-6)
      if(j===0)assert(Math.abs(actor.y-view.eyeY(h))<h*.04 && actor.alpha===0)
      if(j===60)checkFlyby(actor,true,pose,view)
      if(j===100)assert(Math.abs(actor.x-view.eyeX(w))>w*.28 && actor.alpha>.99)
      lastRange=pose.distanceKm;lastWidth=pose.size
    }
    assert(actor.x<0||actor.x>w)
    assert(lastRange<18)
    scene.updateCruiseFlybys(start+duration+.001,w,h,view)
    assert(!actor.visible)
    scene.updateCruiseFlybys(start+duration*.5,w,h)
    checkFlyby(actor,true,pose)
    assert.equal(pose.pitch,0)
    assert.equal(pose.distanceKm,180)
    assert.equal(actor.alpha,1)
    assert(Math.abs(actor.y-h*.5)<.001 && actor.x<w*.25)
  }
  scene.updateCruiseFlybys(44.7,w,h,view)
  assert(actors.every(actor=>actor.visible))
  const second=actors[1].x,first=actors[0].x
  view.cameraX=.9
  scene.updateCruiseFlybys(44.7,w,h,view)
  assert(first-actors[0].x>second-actors[1].x && actors[1].x<second,'closer vessel must show more parallax')
  scene.updateCruiseFlybys(-1,w,h,view)
  assert(actors.every(actor=>!actor.visible),'stale visitor at boss entry')
}
// Full render orchestration: region clocks remain continuous between neighboring stages.
scene.app={renderer:{resize(){}},canvas:{style:{}}};scene.travel.update=()=>{}
for(const method of ['updateBaseGraphics','updateNebula','updateBossTint','updateAmbientGlows','updateSurface','updateFinalBattleBackdrop','updateFinalBattleLayer','updateAmbientExplosions','updateStarfield','updateSpeedLines','updateWrecks','updateRareCometFlyby','updateWateryWorldAssetSprites','updateVolcanicWorldAssetSprites']) scene[method]=()=>{}
const renderFrame=(stage,time,runToken=1)=>scene.render({width:1000,height:500,dpr:1,palette:DEFAULT_RAID_PALETTE,quality:'high',stageTheme:stage,time,runToken,stageRush:0,bossIntensity:0,devilCorruption:0})
assert.equal(renderFrame(1,1000),true)
assert.equal(scene.cosmosEntered,1)
assert.equal(renderFrame(2,2000),true)
assert.equal(scene.cosmosEntered,1,'same-region stage transition teleported the orbital reveal')
assert.equal(renderFrame(2,3000,2),true)
assert.equal(scene.cosmosEntered,3,'new run failed to reset the orbital reveal')
assert.equal(renderFrame(9101,4000,2),true)
assert.equal(renderFrame(6,5000,2),true)
assert.equal(scene.cosmosEntered,5,'leaving a surface arena failed to reveal its region')
// Real render orchestration for a linked campaign journey; one world plane, no new per-frame sprites.
const travelFrame=(stage,theme,age,clear=0,entry=0)=>scene.render({width:1000,height:500,dpr:1,palette:DEFAULT_RAID_PALETTE,quality:'high',stageTheme:theme,time:age*1000+10000,runToken:10,stageNumber:stage,raidMode:'campaign',stageAge:age,clearRemaining:clear,entryRemaining:entry,stageRush:clear>0?1:0,bossIntensity:0,devilCorruption:0})
assert.equal(travelFrame(2,2,0),true);const distant=scene.planetSprites[0].width
assert.equal(travelFrame(4,4,30),true);assert.ok(scene.planetSprites[0].width>distant)
assert.equal(travelFrame(4,4,33,1e-8),true)
assert.ok(scene.worldScene.visible && scene.worldScene.alpha>0 && scene.worldScene.alpha<1)
assert.ok(Math.abs(scene.getOrbitalSunlight())>0,'the approaching planet did not light the hull')
const approachWidth=scene.planetSprites[0].width
assert.equal(travelFrame(5,9101,0,0,2.4),true)
assert.ok(Math.abs(scene.planetSprites[0].width-approachWidth)<.001,'orbital/surface handoff jumped in render dimensions')
assert.equal(travelFrame(5,9101,3),true)
assert.equal(scene.skyScene.visible,false);assert.equal(scene.solidScenery.visible,false);assert.equal(scene.worldScene.alpha,1)
assert.equal(Math.abs(scene.getOrbitalSunlight()),0,'orbital lighting persisted on the surface')
assert.ok(scene.dustFlybys.every(sprite=>!sprite.visible),'space dust appeared on the surface')
assert.equal(travelFrame(5,9101,40,1e-8),true)
const departureX=scene.planetSprites[1].x,departureSize=scene.planetSprites[1].width
assert.equal(travelFrame(6,6,0,0,1.18),true)
assert.ok(Math.abs(scene.planetSprites[1].x-departureX)<.001 && Math.abs(scene.planetSprites[1].width-departureSize)<.001)
const frozen=JSON.stringify(scene.journey)
assert.equal(travelFrame(6,6,0,0,1.18),true);assert.equal(JSON.stringify(scene.journey),frozen,'frozen game time advanced the journey')
assert.equal(background.sprites,wreckSpriteCount,'journey render allocated additional sprites')
scene.fillRadial=()=>{};scene.drawFinalBattleWeaponProfile=()=>{};scene.drawFinalBattleCruiserTrail=()=>{}
delete scene.updateFinalBattleLayer
// The final fleet uses 3D hulls. Sprite anchors share the same world
// heading in both orientations. Redrawing FX must not rotate them again.
scene.updateFinalBattleLayer(1000,500,1,9103,'high',.68,false)
scene.updateFinalBattleLayer(1000,500,10,9103,'high',.68,false)
const poses=()=>[...scene.finalBattleSprites,...scene.finalBattleCruiserSprites].map(s=>[s.x,s.y,s.rotation,s.alpha])
const beforeRedraw=poses()
scene.updateFinalBattleLayer(1000,500,10,9103,'high',.68,true)
assert.deepEqual(poses(),beforeRedraw)
assert.ok(beforeRedraw.length>=10 && beforeRedraw.every(p=>p.every(Number.isFinite)))
assert.ok(beforeRedraw.some(([,y,,a])=>a>0 && y>0 && y<500),'fleet failed to enter the arena')
scene.updateOrbitalEffects(390,844,3,11,0,0,false,false,false)
assert.ok(scene.capitalFlyby.visible)
assert.equal(scene.sceneryShipKeys.get(scene.capitalFlyby),'mesiah')
checkFlyby(scene.capitalFlyby,true)
checkFlyby(scene.capitalFlyby,true,undefined,{})
const flybyPosition=[scene.capitalFlyby.x,scene.capitalFlyby.y,scene.capitalFlyby.rotation]
scene.updateOrbitalEffects(390,844,3,11,0,0,false,false,false)
assert.deepEqual([scene.capitalFlyby.x,scene.capitalFlyby.y,scene.capitalFlyby.rotation],flybyPosition)
scene.updateOrbitalEffects(390,844,4,11,0,0,false,false,false)
assert.equal(scene.sceneryShipKeys.get(scene.capitalFlyby),'dreadnought')
checkFlyby(scene.capitalFlyby,true)
checkFlyby(scene.capitalFlyby,true,undefined,{})
scene.updateOrbitalEffects(390,844,3,11,0,1,false,false,false)
assert.equal(scene.capitalFlyby.visible,false,'flyby remained visible over the boss')
// Exercise the actual ground render methods and UV assignments in both orientations.
const ground=new background.PixiRaidBackground()
globalThis.__surfaceTestTexture=new RealTexture({source:new TextureSource({width:512,height:512})})
ground.journeySurfaceSprite=new RealTilingSprite({texture:globalThis.__surfaceTestTexture,width:1,height:1})
const uvAtLandmark=(plane,landmark)=>{
 const uv=new Float32Array(8);realTilingUvs(plane,uv)
 const x=(landmark.x-plane.x)/plane.width,y=(landmark.y-plane.y)/plane.height
 return [uv[0]+x*(uv[2]-uv[0]),uv[1]+y*(uv[7]-uv[1])]
}
const assertSameUv=(a,b)=>{for(let i=0;i<2;i++){const d=surface.positiveSurfaceModulo(a[i]-b[i],1);assert.ok(Math.min(d,1-d)<2e-6,'real Pixi texture slid under its island')}}
for(const key of ['octiIsland','island','island2','island3','snakeVolcano','volcano','volcano2','volcano3','clouds','clouds2','volcanicClouds','volcanicClouds2'])ground.assetTextures.set(key,{width:256,height:256})
const groundCount=background.sprites
for(const [w,h] of [[390,844],[1280,720]])for(const watery of [true,false]) {
 const step=(t,x=0,y=0)=>{
  surface.sampleSurfaceCamera(t,w,h,1.5,x,y,512,ground.surfaceCamera)
  if(watery)ground.updateWateryWorldAssetSprites(w,h,t,'high')
  else ground.updateVolcanicWorldAssetSprites(w,h,t,'high')
  ground.updateJourneyWorld(w,h,watery?9101:9102)
 }
 step(10)
 const islands=watery?ground.wateryIslandSprites:ground.volcanicIslandSprites
 const landmark=islands[1],beforeY=landmark.y,beforeX=landmark.x
 const plane=ground.journeySurfaceSprite,uv0=plane.tilePosition.y,period=ground.surfaceCamera.tileSize
 const anchoredUv=uvAtLandmark(plane,landmark)
 step(11)
 assertSameUv(anchoredUv,uvAtLandmark(plane,landmark))
 const delta=landmark.y-beforeY
 const uvDelta=surface.positiveSurfaceModulo(plane.tilePosition.y-uv0,period)
 assert.ok(Math.abs(uvDelta-surface.positiveSurfaceModulo(delta,period))<1e-8,'production terrain/island scroll diverged')
 assert.equal(plane.tileScale.x,plane.tileScale.y,'portrait texture was stretched anisotropically')
 assert.ok(plane.tileScale.x*1.5*1.45<=1+1e-9,'production portrait terrain was upscaled')
 assert.equal(landmark.alpha,1,'water/rock showed through a ground landmark')
 const oldX=plane.tilePosition.x,oldY=plane.tilePosition.y,islandY=landmark.y
 step(11,.6,-.4)
 assertSameUv(anchoredUv,uvAtLandmark(plane,landmark))
 assert.ok(Math.abs(surface.positiveSurfaceModulo(plane.tilePosition.x-oldX,period)-surface.positiveSurfaceModulo(landmark.x-beforeX,period))<1e-8,'ground horizontal steering slipped')
 assert.ok(Math.abs(surface.positiveSurfaceModulo(plane.tilePosition.y-oldY,period)-surface.positiveSurfaceModulo(landmark.y-islandY,period))<1e-8,'ground vertical steering slipped')
}
assert.equal(background.sprites,groundCount,'surface rendering grew the sprite pool')
ground.journeySurfaceSprite.destroy();globalThis.__surfaceTestTexture.destroy(true);delete globalThis.__surfaceTestTexture
console.log('Cosmos: all regions and special arenas, three pooled atlas sources, transition bounds, rare passes and fixed sprite counts passed')
// Hook harness checks actual component lifecycle without a browser/audio device.
const hooks=[],effects=[];let cursor=0,changed=false,tick,hidden=false,enabled=true,disposed=0,plays=0;
const audioObjects=[]
globalThis.__cosmosHarness={
 useRef(value){const i=cursor++;return hooks[i]??(hooks[i]={current:value})},
 useState(value){const i=cursor++;if(!(i in hooks)) hooks[i]=value;return [hooks[i],v=>{hooks[i]=typeof v==='function'?v(hooks[i]):v;changed=true}]},
 useEffect(fn,deps){const i=cursor++,old=hooks[i];if(!old||deps.some((v,j)=>v!==old[j])){hooks[i]=deps;effects.push(fn)}},
 createElement(type,props,...children){return {type,props,children}},
 getMix:()=>({master:1,bgm:.8}),getEnabled:()=>enabled,
}
const documentBefore=globalThis.document,windowBefore=globalThis.window,audioBefore=globalThis.Audio
const listeners=new Map()
globalThis.document={get hidden(){return hidden},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)}
globalThis.window={setInterval:fn=>{tick=fn;return 1},clearInterval:()=>{tick=undefined}}
globalThis.Audio=class {
 paused=true;volume=0;
 constructor(){audioObjects.push(this)}
 play(){this.paused=false;plays++;return Promise.resolve()}
 pause(){this.paused=true}
 removeAttribute(){disposed++}
 load(){}
}
let component=read('src/components/games/raid/CosmosPresentation.tsx').replace(/^import .*\n/gm,'')
component=`const {useEffect,useRef,useState,createElement,getMix:getGameAudioMixSettings,getEnabled:getGameSoundEnabled}=globalThis.__cosmosHarness;
const React={createElement},getPublicAssetUrl=p=>p;
const COSMIC_REGIONS=${JSON.stringify(regions.COSMIC_REGIONS)};
const cosmicRegionIndex=${cosmicRegionIndex.toString()},cosmicArrival=${cosmicArrival.toString()};
`+component
const {CosmosPresentation}=await load(component,true)
const cleanups=[]
function render(stage,phase='playing') {
 let node
 do {
  cursor=0;changed=false
  node=CosmosPresentation({stage,phase,surfaceArenas:true,bossActive:false})
  for(const fn of effects.splice(0)){const cleanup=fn();if(cleanup)cleanups.push(cleanup)}
 }while(changed)
 return node
}
try {
 const initial=render(1,'select').props.key
 const start=render(1).props.key
 assert.notEqual(initial,start,'arrival must play when starting stage 1 after sitting in menus')
 tick();await Promise.resolve();await Promise.resolve()
 assert.equal(audioObjects.length,1)
 assert.equal(audioObjects[0].paused,false)
 assert.ok(audioObjects[0].volume>0&&audioObjects[0].volume<.1)
 render(1,'paused');tick();assert.equal(audioObjects[0].paused,true)
 assert.equal(render(1).props.key,start,'arrival restarted after pause')
 assert.notEqual(render(6).props.key,start)
 hidden=true;listeners.get('visibilitychange')();assert.equal(audioObjects[0].volume,0)
 hidden=false;enabled=false;tick();assert.equal(audioObjects[0].paused,true)
 assert.equal(audioObjects.length,1,'stage changes allocated additional audio decoders')
 cleanups.forEach(fn=>fn());assert.equal(disposed,1);assert.equal(tick,undefined);assert.equal(listeners.size,0)
 console.log('Cosmos UI/audio: first arrival, pause/resume, one decoder, mute/visibility and teardown passed')
}finally {
 globalThis.document=documentBefore;globalThis.window=windowBefore;globalThis.Audio=audioBefore;delete globalThis.__cosmosHarness
}
