// node scripts/test-00-raiser.mjs [destination.glb]
// Exercise the game's packed hull and export the very same joint tree for inspection.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {build} from 'esbuild'

const bundle=await build({stdin:{resolveDir:process.cwd()+'/src/components/games/raid',contents:`
  export * from './raiserArmor'
  export {rigMechHull} from './mechHullRig'
  export {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
  export * as T from 'three'
`},bundle:true,write:false,format:'esm',platform:'browser'})
const {T,buildRaiser,raiserFrame,poseRaiser,GLTFExporter,rigMechHull}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const model=buildRaiser(new T.MeshStandardMaterial({vertexColors:true}))
const rig=rigMechHull(model)
const g=model.children[1].geometry
const frame=raiserFrame()
const panels=[]
frame.traverse(node=>{if(node.userData.panel)panels.push(node)})
const count=panels.reduce((n,b)=>n+b.userData.panel.index.count,0)
assert.equal(count,g.index.count)
assert.equal(model.children.length,2)
assert.equal(rig.sides.length,2)
assert.ok(rig.engines && rig.head && rig.chest && rig.waist)
assert.equal(rig.frame.getObjectByName('swordIII').parent,rig.frame.getObjectByName('side1').getObjectByName('hand'))
assert.ok(!rig.frame.getObjectByName('side-1').getObjectByName('swordIII'))
for(const {array} of Object.values(g.attributes))assert.ok(array.every(Number.isFinite))
assert.ok(g.attributes.uv.array.every(v=>v>=0 && v<=1))
assert.equal(new Set(g.attributes.mechPivot.array).size,panels.length)
for(const p of panels)assert.ok(p.userData.panel.index.array.every(i=>i<p.userData.panel.attributes.position.count))
const tip=()=>frame.getObjectByName('swordIII').localToWorld(new T.Vector3(-1,-8.56,-161))
const binder=()=>frame.getObjectByName('binder').localToWorld(new T.Vector3(0,-109,0))
poseRaiser(frame)
assert.ok(tip().y<-50 && binder().y<0)
for(const s of [-1,1]){
  const boot=frame.getObjectByName('hip'+s).getObjectByName('boot')
  const foot=boot.localToWorld(new T.Vector3(0,0,-21)).sub(boot.getWorldPosition(new T.Vector3()))
  assert.ok(Math.abs(foot.y)<.001 && foot.x*s>0)
}
poseRaiser(frame,1)
assert.ok(tip().z<-140 && frame.getObjectByName('chest').worldToLocal(binder()).z>100)
poseRaiser(frame,1,1)
assert.ok(tip().x>145)
console.log('00 Raiser |',count/3,'triangles |',panels.length,'rigid panels | packed hull, stance, drives and sword OK')

if(process.argv[2]){
  // Convert the game's vertex paint into portable glTF PBR finishes.
  const material=(name,roughness,metalness,emissive=0)=>new T.MeshStandardMaterial({
    name,roughness,metalness,emissive,vertexColors:true,
  })
  const finishes=[
    material('Ceramic white',.34,.13),material('Cobalt lacquer',.285,.23),
    material('Joint alloy',.33,.52),material('Vermilion',.275,.21),material('Solar gold',.25,.36),
    material('GN condenser',.14,.28,0x0a2616),material('Optical slit',.18,.24,0x05c79e),
    material('Particle edge',.19,.25,0x005837),
  ]
  for(const p of panels){
    const geometry=p.userData.panel
    delete p.userData.panel
    geometry.userData={}
    const {color,raidOcclusion:ao}=geometry.attributes
    const batches=finishes.map(()=>[])
    for(let i=0;i<geometry.index.count;i+=3){
      const tri=geometry.index.array.subarray(i,i+3),j=tri[0]
      const r=color.getX(j),g=color.getY(j),b=color.getZ(j)
      const finish=g>.65 && r<.12 && b>.28 ? 6 : g>.07 && g>r*1.26 && g>b*1.08 ? (p.name==='swordIII'?7:5)
        : r>.21 && r>b*2 ? (g>.115 ? 4:3) : b>.1 && b>g*2.14 ? 1 : b<.37 ? 2 : 0
      batches[finish].push(...tri)
    }
    for(let i=0;i<color.count;i++){
      const shade=Math.min(1,ao.getX(i)/.96)
      color.setXYZ(i,shade*color.getX(i),shade*color.getY(i),shade*color.getZ(i))
    }
    geometry.deleteAttribute('raidOcclusion')
    geometry.deleteAttribute('uv')
    geometry.setIndex(batches.flat())
    let cursor=0
    batches.forEach((b,i)=>{
      if(b.length)geometry.addGroup(cursor,b.length,i)
      cursor+=b.length
    })
    const mesh=new T.Mesh(geometry,finishes)
    mesh.name=p.name+'Surface'
    p.add(mesh)
  }
  // Keep the in-game names during sampling. Give each track a unique path
  // after both mirrored limbs have been sampled.
  const times=[0,.65,1,1.36,1.84,2.22,2.55,2.95,3.15,3.4,3.92,4.35,4.8,5.38,5.86,6.25]
  const flight=[0,0,.21,.75,1,1,1,1,1,1,1,1,.9,.34,0,0]
  const sweep=[0,0,0,.12,.45,.91,1,.96,.65,.18,0,0,0,0,0,0]
  const samples=panels.map(()=>[])
  times.forEach((_,i)=>{
    poseRaiser(frame,flight[i],sweep[i])
    panels.forEach((p,j)=>samples[j].push(...p.quaternion.toArray()))
  })
  const tracks=[]
  panels.forEach((p,i)=>{
    p.name=p.name+'_'+i
    if(samples[i].some((v,j)=>Math.abs(v-samples[i][j%4])>1e-6))
      tracks.push(new T.QuaternionKeyframeTrack(p.name+'.quaternion',times,samples[i]))
  })
  const root=new T.Group()
  root.name='00 Raiser'
  root.rotation.y=Math.PI
  root.scale.setScalar(.085)
  root.add(frame)
  const box=new T.Box3().setFromObject(frame,true)
  frame.position.y=-box.min.y
  const clip=new T.AnimationClip('GN Sword III | Deploy and sweep',-1,tracks)
  globalThis.FileReader=class {
    async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
  }
  const data=await new GLTFExporter().parseAsync(root,{binary:true,trs:true,animations:[clip]})
  assert.equal(new DataView(data).getUint32(0,true),0x46546c67)
  await writeFile(process.argv[2],new Uint8Array(data))
  console.log(process.argv[2],data.byteLength,'bytes |',tracks.length,'animated joints')
}
