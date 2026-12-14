import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {BufferGeometry,BufferAttribute} from 'three'
const bundled=await build({stdin:{contents:"export * from './src/components/games/raid/volumeGeometry.worker';export * from './src/components/games/raid/bossKeelDesigns';export * from './src/components/games/raid/hullOcclusionBake';export * from './src/components/games/raid/bossUnderbody';export * from './src/components/games/raid/hullFairing'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false})
globalThis.self={}
const {buildVolumeGeometry,BOSS_KEEL_DESIGNS,sampleBossKeel,bakeHullOcclusion,projectHull,fitUnderbody,fairHull,roundHullRim}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'))
// A panel on the right must shift the open sky to the left. It must not
// shadow the opposite side of the ship through the deck.
const panel=(left,right,z)=>new Float32Array([left,-1,z,right,-1,z,right,1,z,left,1,z])
const faces=new Uint32Array([0,1,2,0,2,3])
const hull=projectHull(panel(-1,1,.1),faces,true)
hull.stamp(panel(-1,1,-.1),faces)
const samples=new Float32Array([0,0,.1,0,0,-.1])
const clear=hull.exposure(samples)
assert.deepEqual([...clear],[255,128,128,255,255,128,128,1])
assert.equal(clear.byteLength,2*Float32Array.BYTES_PER_ELEMENT)
hull.stamp(panel(.022,.4,.32),faces)
const blocked=hull.exposure(samples)
assert.ok(blocked[0]<255 && blocked[1]<115 && blocked[3]>128)
assert.deepEqual(blocked.slice(4),clear.slice(4))
hull.stamp(panel(-.4,-.022,-.32),faces)
const below=hull.exposure(samples)
assert.deepEqual(below.slice(0,4),blocked.slice(0,4))
assert.equal(below[4],blocked[0])
assert.equal(below[5],256-blocked[1])
assert.equal(below[7],256-blocked[3])
const baseline=JSON.parse(readFileSync('docs/boss-upper-baseline-v1.json','utf8'))
const relief=JSON.parse(readFileSync('docs/boss-deck-relief-v2.json','utf8'))
const resolution=baseline.resolution,pixels=new Uint8ClampedArray(resolution*resolution*4)
for(let y=1;y<63;y++)for(let x=1;x<63;x++){
 const dx=(x-31.5)/29,dy=(y-31.5)/29,r=Math.hypot(dx,dy)
 let a=Math.max(0,Math.min(1,(1-r)*8))
 if(Math.hypot(x-23,y-32)<4||Math.hypot(x-40,y-32)<4)a=0
 pixels.set([137,186,219,Math.round(a*255)],(y*resolution+x)*4)
}
const hash=array=>createHash('sha256').update(Buffer.from(array.buffer,array.byteOffset,array.byteLength)).digest('hex')
assert.deepEqual(Object.keys(BOSS_KEEL_DESIGNS).map(Number),[1,2,3,4,6,7,8,9,11,12,13,14])
for(let stage=1;stage<=15;stage++){
 const m=buildVolumeGeometry({pixels,resolution,aspectX:1,aspectY:1,profile:'capital',bossStage:stage})
 const expected=baseline.stages[stage],n=m.deckVertexCount
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(m.position,3));g.setIndex(new BufferAttribute(m.index,1));g.computeVertexNormals()
 const actual={vertices:n,indices:m.deckIndexCount,position:hash(m.position.subarray(0,n*3)),uv:hash(m.uv.subarray(0,n*2)),normal:hash(g.getAttribute('normal').array.subarray(0,n*3)),topology:hash(new Uint32Array(m.index.subarray(0,m.deckIndexCount))),occlusion:hash(bakeHullOcclusion(m.position,new Uint32Array(m.index)).subarray(0,n))}
 // Continue checking the v1 topology and paint against the original models.
 // Only elevation, surface normals and baked visibility changed in this pass.
 for(const field of ['vertices','indices','uv','topology'])
  assert.equal(actual[field],expected[field],'Changed '+field+' at stage '+stage)
 const sample={position:actual.position,normal:actual.normal,occlusion:actual.occlusion}
 if(expected.complete){
  sample.shell=hash(m.position)
  assert.equal(hash(m.uv),expected.complete.uv,'Changed special boss UVs')
  assert.equal(hash(new Uint32Array(m.index)),expected.complete.index,'Changed special boss topology')
 }
 assert.deepEqual(sample,relief[stage],'Changed sculpted deck at stage '+stage)
 if(BOSS_KEEL_DESIGNS[stage]){
  const depths=m.position.subarray(n*3,n*6).filter((_,i)=>i%3===2)
  assert.ok(Math.min(...depths)<-.09,'Lower hull retained a shallow slab')
  assert.ok(Math.max(...depths)-Math.min(...depths)>.065,'Underside lost structural relief')
  assert.ok(depths.every(z=>z<0&&z>-.17),'Lower hull left its reserved depth')
  assert.ok(m.index.every(i=>i<m.position.length/3))
  // Recesses must sit inside their supporting armor, not protrude through it.
  for(const bay of BOSS_KEEL_DESIGNS[stage].bays)assert.ok(sampleBossKeel(BOSS_KEEL_DESIGNS[stage],bay.x/512,bay.y/512,1)>-.012-bay.depth-.001)
 }
 g.dispose()
}
// Exercise the post-fairing step independently of the original geometry hashes.
// Contour duplicates must still meet across the upper, wall and lower UV islands.
for(let model=1;model<=20;model++) {
 const stage=model<=15?model:undefined,elite=stage===undefined?model-16:undefined
 const organic=stage===5||stage===10
 const aspect=organic?[.69,1]:elite!==undefined?[1,.81]:[1,1]
 const {position,index,deckVertexCount:n}=buildVolumeGeometry({
  pixels,resolution,aspectX:aspect[0],aspectY:aspect[1],profile:stage?'capital':'organic',
  bossStage:stage,hullDesign:elite===undefined?undefined:'eliteHull'+elite,
 })
 // The in-game elite assembly draws the lower shell and all its merged
 // fittings in by 26% before post-processing.
 if(elite!==undefined)for(let i=2;i<position.length;i+=3)if(position[i]<0)position[i]*=.74
 for(let i=0;i<position.length;i++)position[i]*=288
 fairHull(position,new Uint32Array(index),false)
 for(let i=0;i<position.length;i++)position[i]/=288
 const source=position.slice(),count=source.length/3
 const lining=fitUnderbody(position,aspect,{stage:stage??0,elite,deckVertexCount:n,shellVertexCount:count})
 assert.deepEqual(position.subarray(0,n*3),source.subarray(0,n*3),'Deck changed on '+model)
 assert.equal(lining.length,stage===15?0:4*(count-n))
 const normals=new Float32Array(position.length)
 const belt=elite!==undefined||!!BOSS_KEEL_DESIGNS[stage]
 roundHullRim(position,normals,n,count,belt)
 assert.ok(normals.subarray(0,n*6).every(x=>x===0),'Deck or underside re-shaded')
 const stride=belt?12:4
 let curved=0
 for(let i=2*n;i<count;i+=stride) {
  const top=normals[i*3+2],bottom=normals[(i+stride)*3-1]
  if(top>0&&bottom<0)curved++
  for(let j=i*3;j<(i+stride)*3;j+=3) {
   const length=Math.hypot(normals[j],normals[j+1],normals[j+2])
   assert.ok(length===0||Math.abs(length-1)<1e-5,'Invalid contour normal')
  }
 }
 assert.ok(curved>.95*(count-2*n)/stride,'Flat contour on '+model)
 const depths=position.subarray(n*3,n*6).filter((_,i)=>i%3===2)
 const maxDepth=-Math.min(...depths)
 // Preserve the neck attachment on the articulated snake. Everything else
 // stays below an eighth of the span, with relief to distinguish it from a plane.
 assert.ok(maxDepth < (stage===10 ? .245 : .125),'Deep lower shell on '+model)
 assert.ok(maxDepth + Math.max(...depths)>.05,'Lost lower relief on '+model)
 if(stage===10)assert.ok(maxDepth>.22,'Disconnected neck')
 if(stage===6||stage===12) {
  for(let i=n;i<2*n;i++) {
   const y=.5-position[3*i+1]
   if(y>.73||y<.13)assert.ok(-position[3*i+2]<maxDepth*.74,'Untapered end on '+model)
  }
 }
 const welded=new Map()
 let moved=0
 for(let i=n;i<count;i++) {
  const j=3*i,z=position[j+2]
  assert.ok(Number.isFinite(z)&&z>-.32)
  assert.equal(position[j],source[j])
  assert.equal(position[j+1],source[j+1])
  if(source[j+2]>=0)assert.equal(z,source[j+2])
  if(i<2*n) {
   assert.ok(z<0)
   if(Math.abs(z-source[j+2])>.002)moved++
  }
  const key=source.subarray(j,j+3).join(',')
  if(welded.has(key))assert.equal(z,welded.get(key),'Open seam on '+model)
  welded.set(key,z)
  if(lining.length)assert.ok(lining[(i-n)*4+3]<=24)
 }
 assert.ok(moved>n*.018,'No reverse relief on '+model)
}
console.log('Verified original boss paint, topology and relief, plus slim lower hulls, rolled rims and closed seams on 15 bosses and 5 elites')
