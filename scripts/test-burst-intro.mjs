// Run with node scripts/test-burst-intro.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({stdin:{resolveDir:process.cwd()+'/src/components/games/raid',contents:`
  export { DirectionalLight, HemisphereLight, PerspectiveCamera, Vector3 } from 'three'
  export { cannonTip } from './justiceArmor'
  export * from './burstIntro'
  export * from './burstCamera'
  export { buildMechHull } from './mechBody'
  export { buildRebornsHull } from './rebornsArmor'
  export { buildRaiserHull } from './raiserArmor'
  export { buildEpyon } from './epyonArmor'
  export { rigMechHull, poseMechHull } from './mechHullRig'
  export { orientSideMech } from './mechStance'
  export { startFreedom, advanceDragoons, HUNT_START } from './dragoons'
  export { ChaseFlight } from './chaseFlight'
`},bundle:true,write:false,format:'esm',platform:'browser'})
const {cannonTip,DirectionalLight,HemisphereLight,PerspectiveCamera,Vector3,burstModel,burstSeconds,advanceBurstIntro,
  burstFocus,BurstCamera,buildRebornsHull,buildMechHull,buildRaiserHull,buildEpyon,rigMechHull,poseMechHull,orientSideMech,startFreedom,
  advanceDragoons,HUNT_START,ChaseFlight}=await import('data:text/javascript;base64,'+
  Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

assert.equal(burstModel(null,false),null)
assert.equal(burstModel(null,true),null)
assert.equal(burstFocus(0),0)
assert.equal(burstFocus(1),0)
const orbit=new BurstCamera(),key=new DirectionalLight(),fill=new DirectionalLight(),sky=new HemisphereLight()
const expected={reborns:13,ooRaiser:2,infiniteJustice:6,wingGundam:2,strikeFreedom:12,godGundam:2,spiegel:2,epyon:1}
for(const [model,ports] of Object.entries(expected)){
  const hold=['reborns','strikeFreedom','epyon','infiniteJustice'].includes(model)
  assert.equal(burstModel(model,hold),model)
  assert.equal(burstModel(model,!hold),null)
  for(const fps of [30,60,120]){
    const intro={model,second:false,age:0}
    for(let n=1;n<=Math.ceil(burstSeconds[model]*fps);n++){
      assert.equal(advanceBurstIntro(intro,1/fps),n===Math.ceil(burstSeconds[model]*fps))
    }
  }
  const suit=model==='reborns'?buildRebornsHull(null):model==='ooRaiser'?buildRaiserHull(null):model==='epyon'?buildEpyon(null):buildMechHull(model==='spiegel',null,
    model==='strikeFreedom'||model==='infiniteJustice'?model:model==='wingGundam')
  const rig=rigMechHull(suit)
  for(const view of ['portrait','side','chase']){
    const side=view==='side', chase=view==='chase'
    const w=chase?844:390,h=chase?390:844
    const camera=new PerspectiveCamera(chase?49:35,w/h,1,20000)
    if(chase)camera.setViewOffset(w,h,12,-42,w,h)
    camera.position.set(w/2,h/2,h*camera.projectionMatrix.elements[5]/2)
    camera.updateMatrixWorld()
    const eye=camera.position.clone(), lens=camera.projectionMatrix.clone(), initial=camera.quaternion.clone()
    const owner={x:50,y:82,hp:5,invuln:0,specialCooldown:0},flight=new ChaseFlight()
    if(model==='strikeFreedom')startFreedom(owner,25,true,23)
    suit.position.set(.53*w,.18*h,0)
    suit.scale.setScalar(.25)
    let prev
    for(let i=0;i<=60;i++){
      const t=i/60,intro={model,second:true,age:t*burstSeconds[model]}
      const draw={key:model,landscape:side,dragoons:owner.dragoons,bank:0}
      if(draw.dragoons){
        draw.dragoons.age=Math.min(HUNT_START-1e-4,intro.age)
        advanceDragoons(draw.dragoons,0,owner,flight,[],()=>assert.fail('premature damage'))
        assert.equal(draw.dragoons.burst.ticks,0)
      }
      orbit.prepare(draw,intro)
      if(side)orientSideMech(suit.rotation,0,0,draw.wingBrace)
      else suit.rotation.set(chase?-1.45:0,0,0)
      poseMechHull(rig,draw,chase,0,0,0,false,0,undefined,{width:w,height:h,eye})
      orbit.pose(rig,intro)
      suit.updateMatrixWorld()
      orbit.enter(camera,rig,intro,side,false,key,fill,sky)
      if(prev)assert.ok(camera.quaternion.angleTo(prev)<.48,model+' '+view+' abrupt camera rotation')
      if(i===0 || i===60){
        assert.ok(camera.position.distanceTo(eye)<1e-5)
        assert.ok(camera.quaternion.equals(initial))
      }
      prev=camera.quaternion.clone()
      const head=new Vector3().setFromMatrixPosition(rig.head.matrixWorld).project(camera)
      assert.ok(Math.max(Math.abs(head.x),Math.abs(head.y))<1,model+' '+view+' head outside lens at '+i)
      // At the tightest part of the draw, measure separation in screen
      // space. A clearance in model coordinates can still hide an eye.
      if(model==='infiniteJustice' && i>=15 && i<=22){
        const pixels=new Vector3(w/2,h/2,0)
        const screen=(v,bone)=>v.applyMatrix4(bone.matrixWorld).project(camera).multiply(pixels)
        for(const side of [-1,1]){
          const eye=screen(new Vector3(4*side,10.9,-14.2),rig.head)
          const [x,y,z]=cannonTip
          const at=(dy,dz)=>screen(new Vector3(side*x,y-dy,z+dz),rig.justice.jet)
          for(const dy of [0,6,12,18]){
            const axis=at(dy,0), radius=axis.distanceTo(at(dy,3.25))
            assert.ok(eye.distanceTo(axis)>1.4*radius,'lifter obscures visor in '+view+' frame '+i)
          }
        }
      }
      if(model==='ooRaiser' && i>=34 && i<=45){
        // The shoulder binders, sword tip and both feet should fit together.
        const project=(joint,y,z=0)=>new Vector3(0,y,z).applyMatrix4(joint.matrixWorld).project(camera)
        const tip=project(rig.raiser.blade,-325,-7.8), base=project(rig.raiser.blade,0,-7.8)
        const across=v=>side?v.y:v.x, up=v=>side?-v.x:v.y
        assert.ok(Math.abs(across(tip)-across(base))<.08 && up(tip)>up(base)+.54,view+' sword upright')
        for(const v of [tip,...rig.sides.map(p=>project(p.boot,-16,-18)),...rig.raiser.drives.map(p=>project(p.binder,-109))])
          assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<1,view+' burst outside lens at '+i)
      }
      if(i===42){
        const geo=orbit.charge.mesh.geometry
        assert.equal(geo.drawRange.count,ports*23*6)
        assert.ok(orbit.charge.mesh.visible)
        const portsOnScreen=[]
        for(let j=0;j<ports;j++){
          const v=new Vector3().fromBufferAttribute(geo.attributes.position,j*23*4).project(camera)
          assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1,model+' '+view+' port outside lens')
          assert.ok(portsOnScreen.every(point=>point.distanceTo(v)>.015),'coincident charging points')
          portsOnScreen.push(v)
        }
        const forward=new Vector3(0,0,-1).transformDirection(rig.frame.matrixWorld)
        const face=new Vector3().setFromMatrixPosition(rig.head.matrixWorld)
        assert.ok(camera.position.clone().sub(face).normalize().dot(forward)>.42,model+' should face the lens')
      }
      orbit.restore(camera,key,fill,sky)
      assert.ok(camera.position.equals(eye)&&camera.quaternion.equals(initial)&&camera.projectionMatrix.equals(lens))
      assert.equal(key.intensity,1)
      assert.equal(fill.intensity,1)
      assert.equal(sky.intensity,1)
    }
    // Reduced motion keeps the gameplay heading for the whole sequence.
    const intro={model,age:burstSeconds[model]*.6,second:false}
    orbit.enter(camera,rig,intro,side,true,key,fill,sky)
    assert.ok(camera.quaternion.equals(initial))
    orbit.restore(camera,key,fill,sky)
    if(owner.dragoons){
      const target={x:50,y:20,hp:1e6,maxHp:1e6,isBoss:true,radius:5,id:4}
      let hits=0
      advanceDragoons(owner.dragoons,1/60,owner,flight,[target],()=>hits++)
      assert.equal(hits,12)
    }
  }
}
orbit.charge.dispose()
console.log('Verified eight specials, timing, in-world charge sockets and camera restoration in three views.')
