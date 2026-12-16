import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5186','--strictPort'], {stdio:'ignore'})
const exited = once(server,'exit')
let browser
try {
  for (let i=0;i<100;i++) {
    try { if ((await fetch('http://127.0.0.1:5186')).ok) break } catch {}
    await new Promise(resolve=>setTimeout(resolve,200))
  }
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  await mkdir('presentation-review',{recursive:true})
  const errors=[]
  const page=await browser.newPage({viewport:{width:900,height:650}})
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url())})
  page.on('console',message=>{if(message.type()==='error'&&!message.text().includes('net::')) errors.push(message.text())})
  const modelRequests=[]
  page.on('request',request=>{
    const name=new URL(request.url()).pathname.split('/').at(-1)
    if(name.endsWith('.glb'))modelRequests.push(name)
  })
  const atlasRequests=[]
  page.on('request',request=>{if(/banking\/.*-v15\.webp/.test(request.url()))atlasRequests.push(request.url())})
  await page.goto('http://127.0.0.1:5186/scripts/live-ships-fixture.html')
  await page.waitForFunction(()=>window.shipFixture?.ready,{},{timeout:120000})
  const keys=Object.keys(JSON.parse(await readFile('public/assets/ships/models/v1/manifest.json','utf8')))
  assert.equal(keys.length,24)
  for (const key of keys) {
    const stats=await page.evaluate(key=>window.shipFixture.draw(key,.031,true),key)
    assert.equal(stats.drawn,true,key)
    assert.equal(stats.protected,true,key+' has no mesh-derived protection outline')
    assert.ok(stats.triangles>1000,key+' did not submit a real mesh')
  }
  const fighters=keys.filter(key=>!key.startsWith('coreLander'))
  assert.equal(fighters.length,20)
  assert.deepEqual(modelRequests.filter(name=>fighters.includes(name.slice(0,-4))),[],
    'a structural fighter still requested its legacy body')
  const shared=await page.evaluate(async keys=>{
    const {loadHull}=await import('/src/components/games/raid/liveHullAssets.ts')
    // Grace and Rocky are authored scenery. Check the admitted meshes, as
    // comparison of the GLB files alone misses worker-added surface layers.
    for(const [key,vertices,indices] of [['graceFlyby',5532,8928],['rockyFlyby',5480,8244]]){
      const {object,docking}=await loadHull(key)
      const meshes=[]
      object.traverse(node=>{if(node.isMesh)meshes.push(node)})
      if(docking||meshes.length!==1)throw Error(key+' has extra geometry or a docking port')
      const {geometry,material}=meshes[0]
      if(geometry.getAttribute('position').count!==vertices||geometry.index.count!==indices||
          geometry.hasAttribute('raidFinish')||geometry.getAttribute('raidOcclusion').count!==vertices||
          !material.map||material.emissiveMap!==material.map||material.emissiveIntensity!==.18)
        throw Error(key+' no longer uses its original v153 surface')
    }
    const sheets=new Set()
    for(const key of keys){
      const {object,docking}=await loadHull(key)
      const parts=[]
      object.traverse(node=>{if(node.isMesh)parts.push(node)})
      if(parts.length!==1||!docking)throw Error(key+' failed to register one dockable mesh')
      const {geometry,material}=parts[0]
      if(!geometry.index||!geometry.hasAttribute('raidFinish')||!geometry.hasAttribute('raidOcclusion')||
          !material.vertexColors||geometry.userData.hullLampSites?.length!==3)throw Error(key+' missing live detail')
      sheets.add(material.map)
    }
    return {maps:sheets.size,width:[...sheets][0].image.width}
  },fighters)
  assert.deepEqual(shared,{maps:1,width:2048})
  const suitMaps=new Set()
  for(const key of ['godGundam','godGundamBurning','spiegel','wingGundam']) for(const landscape of [false,true]) {
    const label=key+' ('+(landscape?'landscape':'portrait')+')'
    const stats=await page.evaluate(async({key,landscape})=>{
      const {scene}=window.shipFixture
      await scene.prepareHull(key)
      scene.render({width:innerWidth,height:innerHeight,dpr:1})
      const drawn=scene.submitHull({id:'subject',key,bank:.02,x:450,y:325,landscape,alpha:1,size:320,angle:0,
        pilot:true,thrust:.75,pilotProtection:{field:1,shield:.25}})
      scene.present()
      const node=scene.hulls.get('subject')
      const map=node.surfaces[0].material.map
      return {drawn,protected:scene.protectedPilots.includes(node),power:node.rig.power.value,
        uuid:map.uuid,dim:[map.image.width,map.image.height],
        ports:scene.exhaust.mesh.count,...scene.getShipStats()}
    },{key,landscape})
    assert.ok(stats.drawn&&stats.protected&&stats.hulls===1,label)
    assert.ok(stats.triangles>10000,label+' must submit articulated geometry')
    assert.deepEqual(stats.dim,[1536,1536])
    suitMaps.add(stats.uuid)
    assert.equal(stats.ports,4,'two backpack and two airborne boot jets')
    assert.equal(stats.power,key==='godGundamBurning'?1:0)
  }
  assert.equal(suitMaps.size,3,'Burning reuses the base suit material map')
  const hash=buffer=>createHash('sha256').update(buffer).digest('hex')
  await page.evaluate(()=>window.shipFixture.draw('rocket',.001,false))
  const a=hash(await page.screenshot({clip:{x:240,y:130,width:420,height:420}}))
  await page.evaluate(()=>window.shipFixture.draw('rocket',.002,false))
  const b=hash(await page.screenshot({clip:{x:240,y:130,width:420,height:420}}))
  assert.notEqual(a,b,'sub-pose turns must rotate the mesh continuously')
  assert.deepEqual(atlasRequests,[],'live rendering fetched a frame-switching hull atlas')
  await page.screenshot({path:'presentation-review/live-ships-portrait.png'})
  await page.evaluate(()=>window.shipFixture.draw('fast',-.071,true))
  await page.screenshot({path:'presentation-review/live-ships-landscape.png'})
  await page.evaluate(()=>window.shipFixture.draw('xwing',.079,true,true))
  await page.screenshot({path:'presentation-review/live-ships-protection.png'})
  assert.deepEqual(errors,[])
  await page.evaluate(()=>window.shipFixture.scene.destroy())
  await page.close()
  for (const [name,width,height] of [['portrait',393,852],['landscape',844,390]]) {
    const gameplay=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
    await gameplay.addInitScript(value=>localStorage.setItem('raid-flight-view',value),name==='landscape'?'landscape':'vertical')
    const gameErrors=[]
    gameplay.on('pageerror',error=>gameErrors.push(error.message))
    await gameplay.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort())
    await gameplay.goto('http://127.0.0.1:5186/scripts/presentation-fixture.html?model=wingGundam')
    await gameplay.waitForFunction(()=>[...document.querySelectorAll('.raid__ship-preview img')].length>0&&
      [...document.querySelectorAll('.raid__ship-preview img')].every(image=>image.complete&&image.naturalWidth>0),{},{timeout:120000})
    assert.ok((await gameplay.locator('.raid__ship-preview img').first().getAttribute('src')).includes('-'+name+'-'),
      'menu must use the correct pre-rendered camera orientation')
    assert.ok(await gameplay.locator('.raid__ship-preview img[src*="wingGundam-'+name+'-"]').count())
    assert.equal(await gameplay.locator('.raid__ship-preview canvas').count(),0)
    await gameplay.locator('button.raid__start').first().click({timeout:120000})
    await gameplay.locator('.raid__carrier-briefing').waitFor({timeout:120000})
    await gameplay.locator('.raid__carrier-skip').click()
    await gameplay.waitForFunction(()=>document.querySelector('.raid')?.dataset.carrierStage==='flight',{},{timeout:120000})
    assert.equal(await gameplay.locator('.raid').getAttribute('data-renderer'),'pixi')
    assert.equal(await gameplay.locator('.raid').getAttribute('data-ship-renderer'),'three')
    assert.equal(await gameplay.locator('.raid__pixi-background canvas').count(),1)
    assert.equal(await gameplay.locator('.raid__ships-3d canvas').count(),1)
    await gameplay.waitForTimeout(1500)
    await gameplay.screenshot({path:'presentation-review/live-ships-gameplay-'+name+'.png'})
    assert.equal(await gameplay.locator('[role="alert"]').count(),0,'3D renderer reported a launch error')
    assert.deepEqual(gameErrors,[])
    await gameplay.close()
  }
  console.log('20 structural interceptors, four GLB landers, articulated Gundam variants in both views, continuous mesh banking, preserved Pixi scenery/2D FX, portrait/landscape launch and teardown passed')
} finally {
  await browser?.close()
  server.kill()
  await exited
}
