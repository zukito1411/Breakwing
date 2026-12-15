import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import vm from 'node:vm'
import ts from 'typescript'
const compile = file => ts.transpileModule(readFileSync(`src/components/games/raid/${file}`, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const art = {}
vm.runInNewContext(compile('planetAtmosphereArt.ts'), { exports: art })
const view = {}, camera = {}, terrain = {}
vm.runInNewContext(compile('raidView.ts'), { exports: view })
vm.runInNewContext(compile('planetFlightCamera.ts'), { exports: camera, require: () => view })
vm.runInNewContext(compile('planetTerrainGeometry.ts'), { exports: terrain,
  require: name => name === './planetCloudMotion' ? cloudMotion : name === './planetFlightCamera' ? camera : art })
for (const kind of ['pelagic','cinder']) {
  const peaks=terrain.createPlanetTerrainPeaks(kind), buffers=terrain.buildPlanetTerrain(kind,peaks)
  assert.ok(buffers.positions.every(Number.isFinite))
  assert.ok(buffers.indices.every(index=>index<buffers.positions.length/3),'terrain index exceeds the admitted vertices')
  for(let i=0;i<buffers.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...buffers.normals.subarray(i,i+3))-1)<1e-6)
  assert.ok(buffers.positions.some((value,i)=>i%3===1&&value>.1),'terrain flattened into a billboard')
  assert.equal(buffers.details.length,buffers.positions.length,'missing signed shoreline coordinates')
  assert.equal(buffers.horizons.byteLength,buffers.positions.length/3*4)
  assert.ok(buffers.horizons.some(value=>value>64),'terrain lost its directional shadows')
  const perPeak=buffers.positions.length/(3*peaks.length)
  const footprints=new Set()
  for(let i=0;i<peaks.length;i++){
    const peak=peaks[i]
    let occupied=0
    for(let j=i*perPeak*3;j<(i+1)*perPeak*3;j+=3) {
      const [x,z,coast]=buffers.details.subarray(j,j+3)
      const h=j/3*4
      if(x===1)assert.equal(buffers.horizons[h],0)
      if(x===-1)assert.equal(buffers.horizons[h+1],0)
      if(z===1)assert.equal(buffers.horizons[h+2],0)
      if(z===-1)assert.equal(buffers.horizons[h+3],0)
      if(Math.abs(x)===1||Math.abs(z)===1)assert.ok(coast<-.29,'visible tile seam')
      if(coast>0)occupied++
      if(x===0&&z===0)assert.ok(Math.abs(buffers.positions[j+1]-
        terrain.samplePlanetMountain(0,0,peak,kind==='pelagic'))<1e-6,'detached vent')
    }
    footprints.add(occupied)
  }
  assert.ok(footprints.size>peaks.length/2,'islands repeat a single footprint')
}
assert.ok(Math.abs(camera.PLANET_FLIGHT_PERIOD*camera.PLANET_FLIGHT_TEXTURE_SCALE-7)<1e-12,'travel wrap shifts the ground material')
const cloudMotion={}
vm.runInNewContext(compile('planetCloudMotion.ts'),{exports:cloudMotion})
for(const mist of [false,true])for(let i=0;i<(mist?2:8);i++){
 const width=844,size=width*(mist?1.2:.5+i%3*.1)
 const x=cloudMotion.planetCloudX(i,10,width,size,mist),next=cloudMotion.planetCloudX(i,11,width,size,mist)
 assert.ok(Math.abs(next-x)>width*.009,'cloud layer appears fixed')
 for(const hz of [30,60,120]){
  let value;for(let frame=0;frame<=hz;frame++)value=cloudMotion.planetCloudX(i,10+frame/hz,width,size,mist)
  assert.equal(value,next,'cloud travel depends on refresh rate')
 }
}
const particles = {}
const weather = JSON.parse(readFileSync('docs/planet-weather-art-manifest.json','utf8'))
const image = readFileSync(weather.file)
assert.equal(image.length,weather.bytes)
assert.equal(createHash('sha256').update(image).digest('hex'),weather.sha256)
assert.equal(image.subarray(0,4).toString(),'RIFF')
assert.deepEqual(weather.dimensions,[1536,1024])
assert.equal(weather.layout.cells.length,4)
vm.runInNewContext(compile('planetFlightParticles.ts'), { exports: particles })
for (const wet of [true,false]) for (const streak of [true,false]) {
  for (let index=0;index<72;index++) {
    const sample = (seconds,speed=0) => particles.samplePlanetFlightParticle(index,seconds,844,390,wet,speed,streak,{})
    const before=sample(10),after=sample(10.016),boost=sample(10,1)
    assert.ok(Object.values(before).filter(value=>typeof value==='number').every(Number.isFinite))
    assert.ok(before.alpha>=0&&before.alpha<=1)
    if (streak) { assert.ok(boost.width>before.width); assert.ok(before.width>before.height*10,'speed streak became a soft dot') }
    assert.equal(boost.x,before.x,'throttle teleported a scene particle')
    assert.notEqual(after.x,before.x,'time did not move scene particle')
    for (const hz of [30,60,144]) {
      let frame
      for (let n=0;n<=hz;n++) frame=sample(10+n/hz)
      assert.deepEqual(frame,sample(11),'particle transport depends on display rate')
    }
  }
}
for (const kind of ['pelagic', 'cinder']) for (let layer = 0; layer < 3; layer++) {
  for (const u of [0, .13, .61, .99]) assert.ok(Math.abs(art.planetTerrainHeight(u, layer, kind) - art.planetTerrainHeight(u + 1, layer, kind)) < 1e-10,
    'terrain profile must join continuously when a panoramic tile wraps')
  const material = art.bakePlanetTerrain(kind, layer, 256, 64)
  assert.deepEqual(material, art.bakePlanetTerrain(kind, layer, 256, 64), 'terrain changed between identical bakes')
  assert.ok(material.some((value, i) => i % 4 === 3 && value === 0), 'terrain lost transparent sky coverage')
  assert.ok(material.some((value, i) => i % 4 === 3 && value > 200), 'terrain lost solid surface coverage')
  assert.ok(Array.from({ length: 256 }, (_, x) => material[x * 4 + 3]).every(alpha => alpha === 0), 'terrain top edge can bleed a horizontal line into the sky')
}
assert.notDeepEqual(art.bakePlanetTerrain('pelagic', 1, 256, 64), art.bakePlanetTerrain('cinder', 1, 256, 64))
const cloud = art.bakeAtmosphereCloud(128, 48)
assert.ok(cloud.some((value, i) => i % 4 === 3 && value > 20))
assert.ok(cloud.some((value, i) => i % 4 === 3 && value === 0))
for (const [width, height] of [[390,844],[850,1600],[320,640],[1080,1920]]) {
  const frame = art.sampleLandscapeAtmosphere(width, height, 35000, false, 'high', {})
  assert.equal(frame.width, height); assert.equal(frame.height, width)
  assert.ok(frame.horizon > width * .65 && frame.horizon < width * .72)
  assert.equal(art.sampleLandscapeAtmosphere(width,height,100000,true,'low',{}).seconds,0)
}
// Repeat boundaries must join in value and slope on both water axes.
for (const u of [-2.37, -.001, 0, .17, .5, .999, 1.41]) for (const v of [-.2, 0, .43, .999, 1.7]) {
  const height=art.samplePlanetWater(u,v),epsilon=1e-5
  assert.ok(Math.abs(height-art.samplePlanetWater(u+1,v))<1e-10)
  assert.ok(Math.abs(height-art.samplePlanetWater(u,v+1))<1e-10)
  for(const axis of [0,1]) {
    const slope=(x,y)=>(art.samplePlanetWater(x+(axis?0:epsilon),y+(axis?epsilon:0))
      -art.samplePlanetWater(x-(axis?0:epsilon),y-(axis?epsilon:0)))/(2*epsilon)
    assert.ok(Math.abs(slope(u,v)-slope(u+(axis?0:1),v+(axis?1:0)))<1e-6,'water slope breaks at a tile boundary')
  }
}
const waterTile=art.bakePlanetWater()
const seamError=(axis)=>{
  let boundary=0,neighbor=0
  const width=1024,height=512,count=axis?width:height
  for(let i=0;i<count;i++) {
    const a=axis?i:(i*width),b=axis?(height-1)*width+i:i*width+width-1
    const near=axis?width+i:i*width+1
    for(let channel=0;channel<3;channel++) {
      boundary+=Math.abs(waterTile[a*4+channel]-waterTile[b*4+channel])
      neighbor+=Math.abs(waterTile[a*4+channel]-waterTile[near*4+channel])
    }
  }
  return {boundary:boundary/count,neighbor:neighbor/count}
}
for(const axis of [0,1]) {
  const seam=seamError(axis)
  assert.ok(seam.boundary<seam.neighbor*1.5+.2,'water tile has a visible wrap edge: '+JSON.stringify(seam))
}
console.log('Water tile: continuous values/slopes and filtered repeat edges on both axes passed')
let allocations = 0
class Point { x = 0; y = 0; set(x, y = x) { this.x = x; this.y = y } }
class Container {
  children = []; position = new Point(); rotation = 0; visible = true
  constructor() { allocations++ }
  addChild(...children) {
    for(const child of children) {
      if(child.parent) child.parent.children=child.parent.children.filter(item=>item!==child)
      child.parent=this;this.children.push(child)
    }
  }
  destroy() { this.destroyed = true }
}
class Sprite extends Container { anchor = new Point(); tileScale = new Point(); tilePosition = new Point(); constructor(texture) { super(); this.texture = texture } }
class Graphics extends Container { clear() { return this } moveTo() { return this } lineTo() { return this } stroke() { return this } }
// Run the pooled volume path with the production bank and lens calculations.
const vapour={}
const admittedBuffers=new Map()
class Geometry {
  constructor({attributes,indexBuffer}){
    assert.equal(indexBuffer.length,8*10*6)
    for(const key in attributes)admittedBuffers.set(key,{data:attributes[key].buffer,update(){this.dirty=true}})
  }
  getBuffer(key){return admittedBuffers.get(key)}
  destroy(){this.destroyed=true}
}
class UniformGroup {
  constructor(spec){this.uniforms=Object.fromEntries(Object.entries(spec).map(([k,v])=>[k,v.value]))}
}
class Mesh extends Container {constructor(data){super(); Object.assign(this,data)}}
class Shader {destroy(){this.destroyed=true}}
vm.runInNewContext(compile('planetCloudVolume.ts'),{exports:vapour,require:name=>
  name==='./planetFlightCamera'?camera:{Geometry,UniformGroup,Mesh,Shader,GlProgram:{from:()=>({})}}})
const renderer = {}
vm.runInNewContext(compile('landscapeAtmosphere.ts'), { exports: renderer, Math, Set,
  document: { createElement() { throw new Error('rendering allocated a new canvas') } },
  require: name => name === './planetCloudVolume' ? vapour : name === './planetCloudMotion' ? cloudMotion : name === './planetFlightCamera' ? camera : name === './planetTerrainGeometry' ? terrain : name === './planetAtmosphereArt' ? art : name === './planetFlightParticles' ? particles : name === './celestialScenery' ? { CelestialScenery: class {root=new Container();update(){}destroy(){}} } : name === './surfaceArt' ? { getSurfaceTerrain: () => null, getPlanetWeatherArt: () => null }
    : { Container, Sprite, Graphics, TilingSprite: Sprite, Texture: { WHITE: {} } },
})
const scene = new renderer.LandscapePlanetAtmosphere()
const owned = []
const makeTexture = () => { const texture = { destroy() { this.destroyed = true } }; owned.push(texture); return texture }
const water = makeTexture()
for (const kind of ['pelagic', 'cinder']) scene.art.set(kind, { sky: makeTexture(), terrain: [makeTexture(),makeTexture(),makeTexture()], water })
scene.cloud = makeTexture(); scene.glow = makeTexture()
scene.streakTexture = makeTexture(); scene.flakeTexture = makeTexture()
for (const kind of ['pelagic','cinder']) scene.terrain.set(kind, {
  peaks: terrain.createPlanetTerrainPeaks(kind), mesh: new Container(), update() {}, destroy() { this.destroyed = true },
})
const atmosphere=scene.volume=new vapour.PlanetCloudVolume(makeTexture())
const admittedTerrain = [...scene.terrain.values()]
const initialAllocations = allocations
scene.update(850,1600,35000,'cinder','high',false)
assert.equal(scene.root.rotation, -Math.PI/2)
assert.equal(scene.root.position.y,1600)
assert.equal(scene.ashLayer.children.length,54)
assert.equal(scene.emberLayer.children.length,18)
assert.ok(scene.ashLayer.children.every(sprite=>sprite.blendMode==='normal'))
assert.ok(scene.emberLayer.children.every(sprite=>sprite.blendMode==='add'))
const positions = () => {
  const {width:w,height:h}=scene.frame, lens=vapour.cloudLens(w,h)
  return atmosphere.layers.map(bank=>[w*.5+bank.x*lens/bank.z,h*.5+bank.y*lens/bank.z])
}
const beforePause = positions()
for (const side of [1,-1]) {
  scene.update(850,1600,35000,'cinder','high',false,true,0,{sun:[-.4,side*.6,.7]})
  assert.deepEqual(positions(),beforePause,'light moved the cloud layer')
  assert.ok(scene.shadows.every((shadow,i)=>!shadow.visible ||
    (shadow.position.x-positions()[i][0])*side>0),'cloud shadows did not follow the rotated sun')
}
scene.update(850,1600,45000,'cinder','high',false,true)
assert.deepEqual(positions(),beforePause,'pause advanced the atmospheric layers')
scene.update(850,1600,45016,'cinder','high',false)
assert.notDeepEqual(positions(),beforePause,'resuming did not advance the atmospheric layers')
for (let i=0;i<240;i++) scene.update(390,844,45032+i*16,i%2?'pelagic':'cinder','low',false)
assert.equal(allocations,initialAllocations,'flight allocated more display objects')
assert.equal(atmosphere.layers.filter(bank=>bank.opacity>0).length,4)
assert.equal(scene.shadows.filter(sprite=>sprite.visible).length,4)
assert.ok(positions().some((xy,i)=>atmosphere.layers[i].opacity>0&&xy[1]>195),'empty lower sky')
assert.ok(scene.shadows.every((sprite,i)=>!sprite.visible||sprite.position.y>positions()[i][1]),
  'cloud shadow detached from wind layer')
assert.equal(scene.motes.filter(sprite=>sprite.visible).length,18)
assert.equal(scene.speedLines.filter(sprite=>sprite.visible).length,5)
scene.update(390,844,50000,'pelagic','high',true)
assert.equal(scene.ashLayer.children.length,0,'planet switching left ash behind')
assert.equal(scene.emberLayer.children.length,72,'planet switching duplicated or lost pooled motes')
const reduced=positions()
scene.update(390,844,60000,'pelagic','high',true)
assert.deepEqual(positions(),reduced,'reduced motion animated cloud travel')
assert.equal(scene.motes.filter(sprite=>sprite.visible).length,0)
assert.equal(scene.speedLines.filter(sprite=>sprite.visible).length,0)
assert.ok(scene.vents.every(sprite=>!sprite.visible),'Pelagic retained Cinder eruption glows')
const pilot={distance:0,cameraX:0,cameraY:.4,eyeX:w=>w*.5,eyeY:h=>h*.34,focal:h=>h*1.1}
const moving=atmosphere.layers[1]
moving.approach(pilot,10)
const initialDepth=moving.z, lane=moving.x, altitude=moving.y
pilot.distance=2;pilot.cameraX=1;pilot.cameraY=.9
moving.approach(pilot,10)
assert(Math.abs(initialDepth-moving.z-2*1.42)<1e-6)
assert(Math.abs(moving.x-lane+.49)<1e-6)
assert(Math.abs(moving.y-altitude-.18)<1e-6)
const initial=allocations
const points=admittedBuffers.get('aCenter'),sizes=admittedBuffers.get('aExtent')
for(let i=0;i<360;i++){
  pilot.distance=i*.1
  scene.update(844,390,60000+i*17,i%2?'cinder':'pelagic','high',false,false,0,undefined,pilot)
  assert(atmosphere.mesh.visible)
  assert(!scene.mist.some(s=>s.visible))
  assert(points.data.every(Number.isFinite)&&sizes.data.every(Number.isFinite))
  assert(points.dirty && sizes.dirty)
  for(let j=0;j<points.data.length;j+=16)if(sizes.data[j+3]>0)
    assert(points.data[j+2]>sizes.data[j+2],'cloud cell crossed the near plane')
  for(const layer of atmosphere.layers)if(layer.z<1.9 || layer.z>31.99)
    assert(layer.opacity<.001,'cloud visible during a wrap')
}
assert.equal(allocations,initial)
const frozenCloud=points.data.slice()
scene.update(844,390,99000,'cinder','high',false,true,0,undefined,pilot)
assert.deepEqual(points.data,frozenCloud)
scene.update(390,844,99100,'pelagic','low',false)
assert(atmosphere.layers.slice(4).every(bank=>bank.opacity===0))
assert(scene.mist.every(s=>s.visible))
assert.equal(atmosphere.mesh.geometry.getBuffer('aCenter'),points)
const detail=art.bakeCloudDensity(64)
assert.equal(detail.length,64*64*4)
assert(detail.every((v,i)=>i%4!==3||v===255))
assert(new Set(detail).size>140)
scene.hide();assert.equal(scene.root.visible,false)
scene.destroy();assert(atmosphere.mesh.geometry.destroyed && atmosphere.mesh.shader.destroyed && atmosphere.mesh.destroyed)
assert.ok(admittedTerrain.every(terrain=>terrain.destroyed),'3D terrain leaked on teardown');assert.ok(owned.every(texture=>texture.destroyed),'planet material teardown leaked textures')
console.log('Planet atmosphere: periodic terrain, distinct materials, upright horizon, pooled cloud volumes and sprites, pause/resume, low quality, reduced motion, planet switching and texture teardown passed')

// Verify that the overhead terrain, sampling plane and vent anchors share
// the exact same lens, including after changing to or from a pursuit camera.
{
  const u={uChase:new Float32Array(4),uView:new Float32Array(2),uViewport:new Float32Array(2)}
  const chase={distance:2,cameraX:.7,cameraY:.42,eyeX:w=>w*.49,eyeY:h=>h*.36,focal:h=>h}
  camera.setPlanetCamera(u,852,393,9,chase)
  for (const climb of [0,.17,.47,.89,1]) {
    camera.setPlanetCamera(u,852,393,9,chase,false,climb)
    const point=camera.projectChasePeak(6,.3,2.39,852,393,chase,{},climb)
    assert(Math.abs(point.y-(chase.eyeY(393)+(u.uAltitude-.3)*point.scale))<.001)
    assert(Math.abs(u.uAltitude-camera.groundHeight(chase)-3.25*climb)<.001)
    moving.approach(chase,9,climb)
    assert(Math.abs(u.uAltitude-moving.y-2.47)<.001,'cloud changed altitude relative to terrain')
  }
  for (const top of [true,false,true]) for(const climb of [0,.25,.5,.75,1]) {
    camera.setPlanetCamera(u,852,393,9,undefined,top,climb)
    assert.equal(u.uChase[3],0)
    const [c,s]=u.uView
    for (const peak of terrain.createPlanetTerrainPeaks('cinder')) {
      const {x,distance,height}=peak
      const point=camera.projectPlanetFlightPoint(x,height,distance,852,393,u.uTravel,{},top,climb)
      const cross=distance-u.uChase[2], down=u.uAltitude-height
      const scale=u.uFocal/(s*cross+c*down)
      assert(Math.abs(point.x-(426+camera.planetFlightX(x,u.uTravel)*scale))<.001)
      assert(Math.abs(point.y-(196.5-(c*cross-s*down)*scale))<.001)
    }
  }
}
console.log('Overhead terrain and volcanic attachments share one camera after a view switch')
