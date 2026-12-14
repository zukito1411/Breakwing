import assert from 'node:assert/strict'
import { build } from 'esbuild'

const {outputFiles} = await build({
  stdin: {resolveDir: process.cwd() + '/src/components/games/raid',
    contents: `export * from './shipLighting'
      export * from './hullRadiance'
      export * from './planetFlightCamera'
      export * from './sectorAtmosphere'
      export * from './hullLampBatch'`},
  bundle:true, write:false, format:'esm', platform:'node'
})
const { createShipLightingFrame, sampleShipLighting, adaptExposure, HullRadiance, PLANET_FLIGHT_VIEW,
  getRaidSectorLight, HullLampBatch, reflectionLighting } = await import('data:text/javascript;base64,'+
  Buffer.from(outputFiles[0].text).toString('base64'))

assert.match(reflectionLighting, /raidEnvironment\( envMapRotation \* reflectVec/, 'glossy crossfade missing')
assert.match(reflectionLighting, /raidEnvironment\( envMapRotation \* worldNormal/, 'diffuse crossfade missing')
const frame = createShipLightingFrame()
const probes = Array.from({length:7},(_,id)=>({texture:{id}}))
const light = new HullRadiance()
const tick = (dt,reset=false) => light.update(frame,frame,0,true,dt,reset,false,0,probes)
for (const stage of [5,10]) {
  const sun = Float32Array.from(getRaidSectorLight(stage).sun)
  const [c,s] = PLANET_FLIGHT_VIEW
  const sample = (t,landscape=true) =>
    sampleShipLighting(frame,sun,stage===5?0:2,stage===5?1:2,t,t,landscape)
  sample(1)
  assert.ok(c*frame.sun[2]-s*frame.sun[0]>.18, 'sun occluded even on an open slope at stage '+stage)
  assert.ok(Math.abs(Math.hypot(...frame.sun)-1)<1e-6)
  sample(1,false)
  assert.ok(Math.abs(frame.sun[0]-sun[0]/Math.hypot(...sun))<1e-6, 'portrait bearing changed')
  sample(.499)
  const first=tick(0,true)
  sample(.501)
  assert.equal(tick(1/60),first)
  assert.ok(light.blend.value>0 && light.blend.value<.01)
  assert.equal(light.incoming.value.id,stage===5?4:5)
  const paused = light.blend.value
  tick(0)
  assert.equal(light.blend.value,paused)
  sample(.45)
  assert.equal(tick(1/60),first)
  assert.equal(light.blend.value,0)
  sample(1)
  for(let i=0;i<32;i++) tick(1/60)
  assert.equal(tick(0).id,stage===5?4:5)
}
const field=frame.field
field.add(90,60,60,24,-.4)
field.add(90,60,20,20,.9)
assert.ok(field.sample(90,60)>.39 && field.sample(90,60,true)>.89)
assert.ok(field.sample(110,60)>field.sample(130,60))
assert.equal(field.sample(150,60),0)
field.reset()
assert.equal(field.sample(90,60),0)
assert.equal(field.sample(90,60,true),0)
const dark = adaptExposure(1,frame,1,1/60,false)
assert.ok(dark>1 && dark<1.015)
assert.equal(adaptExposure(dark,frame,0,0,false),dark)
assert.ok(adaptExposure(1.29,frame,0,.05,false)<1.29)
const batch=new HullLampBatch()
const points=new Float32Array([10,20,30,50])
batch.addFlashes(points,new Float32Array([.3,.5,.7,1]))
assert.equal(batch.count,0,'dim shots should not bloom')
batch.addFlashes(points,new Float32Array([1,.5,.3,2.4]))
assert.equal(batch.count,1)
assert.ok(batch.geometry.getAttribute('lampEnergy').getX(0)<-2)
batch.destroy()
light.clear()
assert.equal(light.incoming.value,null)
console.log('Verified both atmospheric bearings, reflection handoffs and reversals, penumbra, heat, adaptation and HDR thresholds')
