import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const base = process.env.RAID_TEST_URL ?? 'http://127.0.0.1:5197'
const server = process.env.RAID_TEST_URL ? null : spawn(process.execPath,
  ['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5197','--strictPort'], {stdio:'ignore'})
const exited = server ? once(server,'exit') : Promise.resolve()
let browser
try {
  for (let attempt=0; attempt<100; attempt++) {
    try { if ((await fetch(base)).ok) break } catch {}
    await new Promise(resolve=>setTimeout(resolve,200))
  }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  await mkdir('presentation-review', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type()==='error' && /THREE\.|WebGL|shader|program/i.test(message.text())) errors.push(message.text())
  })
  await page.goto(base + '/scripts/presentation-fixture.html?briefing=1')
  await page.evaluate(async () => {
    const { PixiRaidBackground } = await import('/src/components/games/raid/background.ts')
    const { DEFAULT_RAID_PALETTE } = await import('/src/components/games/raid/raidPalette.ts')
    const host = document.createElement('div')
    document.body.replaceChildren(host)
    const bg = new PixiRaidBackground()
    if (!await bg.init(host)) throw new Error('Background initialization failed')
    // Reproduce a long flight before the distant fleet enters the camera.
    // A discarded texture stalls the first visible frame during re-upload.
    const renderer = bg.app.renderer
    const paint = [...bg.sceneryHulls.paintTextures.values()]
    const uploads = paint.map(texture => texture.source._gpuData[renderer.uid])
    if (!paint.length || uploads.some(handle=>!handle)) throw Error('Fleet paint was not prepared')
    for (const texture of paint) texture.source._gcLastUsed = performance.now()-3600000
    renderer.gc.run()
    const checkPaint = () => {
      if (paint.some((texture,i)=>texture.source._gpuData[renderer.uid]!==uploads[i]))
        throw Error('Fleet paint was evicted or re-uploaded during flight')
    }
    checkPaint()
    const sample = document.createElement('canvas')
    const context = sample.getContext('2d', { willReadFrequently: true })
    window.backgroundCheck = { bg, paint, checkPaint, draw(stage, time, age, landscape, cruiseAge) {
      const theme = stage === 5 ? 9101 : stage === 10 ? 9102 : stage
      if (!bg.render({ width: landscape ? 844 : 393, height: landscape ? 390 : 852, dpr: 1, time, quality: 'high',
        palette: DEFAULT_RAID_PALETTE, stageTheme: theme, stageNumber: stage, stageAge: age, cruiseAge,
        raidMode: 'campaign', landscape, runToken: 1, stageRush: 0, bossIntensity: 0, devilCorruption: 0 })) {
        throw new Error('Background frame failed at stage ' + stage)
      }
      bg.app.render()
      // Preserve the viewport shape and enough sparse stars to distinguish
      // the dark space routes from a blank frame in both orientations.
      const w = landscape ? 168 : 78, h = landscape ? 78 : 168
      if (sample.width !== w || sample.height !== h) { sample.width = w; sample.height = h }
      context.clearRect(0, 0, w, h)
      context.drawImage(bg.app.canvas, 0, 0, w, h)
      const pixels = context.getImageData(0, 0, w, h).data
      let orange = 0
      const colors = new Set()
      for (let i = 0; i < pixels.length; i += 4) {
        const [r,g,b] = pixels.slice(i,i+3)
        if (r > 95 && r < 170 && g > 45 && g < 100 && b < 30) orange++
        colors.add((r>>3)*1024+(g>>3)*32+(b>>3))
      }
      return { orange: orange/(pixels.length/4), colors: colors.size }
    } }
  })
  let time = 0
  for (const landscape of [false, true]) {
    await page.setViewportSize(landscape ? {width:844,height:390} : {width:393,height:852})
    // Verify the actual Pixi flyby meshes, including the period when both
    // ships cross the screen, followed by the return to empty space.
    const flybys = await page.evaluate(async landscape => {
      const {CRUISE_FLYBY_START: rocky, GRACE_FLYBY_START: grace, ASTROPHAGE_START: after} =
        await import('/src/components/games/raid/cruiseTiming.ts')
      const {bg,draw} = window.backgroundCheck
      const slots = bg.sceneryHulls.slots.filter(slot => bg.cruiseFlybys.includes(slot.anchor))
      return [rocky-1, rocky+3.5, grace+2.6, grace+6.7, after].map((age,i) => {
        draw(1,1000*i,age,landscape,age)
        return slots.flatMap(slot => slot.parts.filter(p => p.mesh.visible)
          .map(p => [slot.key,p.mesh.geometry.indexBuffer.data.length]))
      })
    },landscape)
    const rocky = ['rockyFlyby',8244], grace = ['graceFlyby',8928]
    assert.deepEqual(flybys,[[],[rocky],[rocky,grace],[grace],[]])
    console.log('Verified v153 cruise meshes and flyby sequence',landscape?'landscape':'portrait')
    for (const stage of [1,2,3,4,5,6,9,10,11,15,1]) {
      for (const age of [0,3,25]) {
        time += 1000
        const stats = await page.evaluate(({stage,time,age,landscape}) =>
          window.backgroundCheck.draw(stage,time,age,landscape), {stage,time,age,landscape})
        assert.ok(stats.colors > 45, `Stage ${stage} became a flat field (${JSON.stringify(stats)})`)
        if (stage !== 5 && stage !== 10) assert.ok(stats.orange < .25, `Stage ${stage} lost the sky`)
        if (age===25 && [4,9].includes(stage)) {
          const disc = await page.evaluate(() => Array.from(window.backgroundCheck.bg.getShipLighting().planet))
          assert.ok(disc.every(Number.isFinite) && disc[2]>0,'Approaching planet missing at stage '+stage)
          assert.equal(disc[3],stage===9?1:0,'Wrong planet reflected at stage '+stage)
        }
        if (age===25 && [5,6,10,11].includes(stage)) {
          const field = await page.evaluate(() => {
            const {bg}=window.backgroundCheck
            const {width,height}=bg.app.screen
            const {field}=bg.getShipLighting()
            let cloud=0, heat=0
            for (let i=0;i<24;i++) for (let j=0;j<24;j++) {
              const x=width*(i+.5)/24, y=height*(j+.5)/24
              const shade=field.sample(x,y)
              if (bg.getEclipseAt(x,y)+.0001<shade) throw Error('Cloud shadow did not reach ships')
              cloud=Math.max(cloud,shade)
              heat=Math.max(heat,field.sample(x,y,true))
            }
            return {cloud,heat}
          })
          console.log('Surface light',stage,landscape?'landscape':'portrait',field)
          assert.equal(field.cloud>.01,stage===5||stage===10,'Cloud coverage at stage '+stage)
          assert.equal(field.heat>.01,stage===10,'Vent coverage at stage '+stage)
        }
        if (landscape && stage===2 && age===25) {
          await page.screenshot({path:'presentation-review/stage-transition-fixed.png'})
        }
      }
    }
  }
  const paintCount = await page.evaluate(() => {
    const {bg,paint,checkPaint} = window.backgroundCheck
    checkPaint()
    if (paint.length!==bg.sceneryHulls.paintTextures.size) throw Error('Fleet texture pool grew')
    bg.destroy()
    if (bg.sceneryHulls.paintTextures.size || paint.some(texture=>!texture.destroyed))
      throw Error('Fleet textures were not released with the background')
    delete window.backgroundCheck
    document.body.replaceChildren()
    return paint.length
  })
  console.log('Fleet textures retained and released',paintCount)
  await page.evaluate(async () => {
    const { ThreeShipPresentation } = await import('/src/components/games/raid/threeShipPresentation.ts')
    const { createShipLightingFrame, sampleShipLighting } = await import('/src/components/games/raid/shipLighting.ts')
    const host = document.createElement('div')
    document.body.replaceChildren(host)
    const scene = new ThreeShipPresentation()
    if (!await scene.init(host)) throw new Error('Ship initialization failed')
    // Even previously hidden projectile materials must have their shader
    // tables populated before the first volley can reach a visible frame.
    const gl = scene.renderer.getContext()
    const getParameter = gl.getProgramParameter
    let deferred = 0
    gl.getProgramParameter = function(program, name) {
      if (name === gl.ACTIVE_UNIFORMS || name === gl.ACTIVE_ATTRIBUTES) deferred++
      return getParameter.call(this, program, name)
    }
    try {
      for (const program of scene.renderer.info.programs) program.getUniforms()
    } finally {
      gl.getProgramParameter = getParameter
    }
    if (deferred) throw Error('First draw still requires shader reflection queries')

    const keys = ['dreadnought','fighterCinder','alienHull0','eliteHull0','commandHull1']
    await Promise.all(keys.map(key => scene.prepareHull(key)))
    const lighting = createShipLightingFrame()
    // A sun behind the ship reproduces the unreadable night-side case.
    sampleShipLighting(lighting, new Float32Array([0,0,-1]), 2, 0, 0, 0)
    const { getHullRegistration } = await import('/src/components/games/raid/liveHullAssets.ts')
    const { sampleLiveHullPoints } = await import('/src/components/games/raid/liveHullBridge.ts')
    scene.render({ width:844, height:390, dpr:1, lighting })
    keys.forEach((key,i) => {
      if (!scene.submitHull({id:key,key,x:90+i*165,y:195,size:155,bank:.02,
        angle:-Math.PI/2,alpha:1,landscape:true})) throw new Error('Missing hull '+key)
    })
    scene.present()
    const data = getHullRegistration('dreadnought')
    const [x,y,z] = data.nozzles[0]
    const node = scene.hulls.get('dreadnought')
    const actual = node.object.localToWorld(node.object.position.clone().set(x,y,z))
    const [px,py] = sampleLiveHullPoints('dreadnought',.02,true).nozzles[0]
    const angle=-Math.PI/2
    const expectedX=90+155*(Math.cos(angle)*px+Math.sin(angle)*py)
    const expectedY=390-195+155*(Math.sin(angle)*px-Math.cos(angle)*py)
    if(Math.hypot(actual.x-expectedX,actual.y-expectedY)>.001) throw new Error('Hull heading detached the exhaust hardpoint')
    const sample = document.createElement('canvas'); sample.width=844; sample.height=390
    const context = sample.getContext('2d', {willReadFrequently:true})
    context.drawImage(host.querySelector('canvas'),0,0)
    const pixels=context.getImageData(0,0,844,390).data
    const scores = keys.map((key,i) => {
      let sum=0,count=0
      for(let y=90;y<300;y++) for(let x=i*165;x<Math.min(844,(i+1)*165);x++) {
        const p=(y*844+x)*4
        if(pixels[p+3]<240)continue
        sum+=pixels[p]*.2126+pixels[p+1]*.7152+pixels[p+2]*.0722;count++
      }
      return {key,count,luma:sum/Math.max(1,count)}
    })
    window.shipCheck={scene,scores}
  })
  const scores = await page.evaluate(() => window.shipCheck.scores)
  console.log('Backlit hull samples', scores)
  await page.screenshot({path:'presentation-review/enemy-hulls-backlit.png'})
  for (const score of scores) {
    assert.ok(score.count > 300, score.key + ' did not render')
    assert.ok(score.luma > 25, score.key + ' became unreadably dark')
  }
  // Inspect the admitted geometry, including the merged mantle and arm groups.
  // Only split side vertices and the reverse may carry the lower paint tag.
  await page.evaluate(async () => {
    const { loadHull } = await import('/src/components/games/raid/liveHullAssets.ts')
    const { ENEMY_HULL_SPECS } = await import('/src/components/games/raid/enemyHulls.ts')
    const hulls = Object.entries(ENEMY_HULL_SPECS).filter(([,s])=>s.family==='elite'||s.family==='boss')
    if (hulls.length !== 21) throw Error('Incomplete boss catalog')
    for (const [key,spec] of hulls) {
      const { object } = await loadHull(key)
      // The bonus boss has its own model instead of a volume paint map.
      if (key === 'devilGundamHull') {
        let triangles = 0
        object.traverse(part => {
          if (part.isMesh) triangles += (part.geometry.index?.count ?? part.geometry.attributes.position.count) / 3
        })
        if (!(triangles > 0)) throw Error('Missing bonus boss geometry')
        continue
      }
      let upper = 0, lower = 0
      object.traverse(part => {
        if (!part.isMesh) return
        const material = Array.isArray(part.material) ? part.material[0] : part.material
        if (!material.userData.raidVolumeSurface) return
        if (!material.map?.image?.width) throw Error('Missing original paint on '+key)
        const {position,raidFinish,hullWall} = part.geometry.attributes
        const n = part.userData.mantleVertices ?? position.count
        for (let i=0;i<n;i++) {
          if (hullWall.getX(i)) continue
          const tag = raidFinish.array[i*4+3]
          if (tag>0 && tag<=24) {
            if (position.getZ(i)>=0) throw Error('Lower paint crossed the deck on '+key)
            lower++
          } else if (!tag && position.getZ(i)>0) upper++
        }
      })
      if (!upper || (spec.special==='final' ? lower!==0 : !lower)) throw Error('Incorrect hull surfaces on '+key)
    }
  })
  // All regular capital hulls must remain live meshes with bounded draws;
  // this catches missing armor textures, shader failures and mesh-splitting regressions.
  await page.setViewportSize({width:1440,height:960})
  for (const landscape of [false,true]) {
    const stats=await page.evaluate(async landscape => {
      const scene=window.shipCheck.scene
      const { CAMPAIGN_BOSS_ART }=await import('/src/components/games/raid/bossCatalog.ts')
      const { BOSS_HULL_DESIGNS }=await import('/src/components/games/raid/bossHullDesigns.ts')
      scene.render({width:1440,height:960,dpr:1})
      for (let i=0;i<CAMPAIGN_BOSS_ART.length;i++) {
        const stage=CAMPAIGN_BOSS_ART[i].stage,key='commandHull'+stage
        if (!scene.submitHull({id:'review-'+stage,key,x:180+i%4*360,y:160+Math.floor(i/4)*320,
          size:246,bank:0,angle:landscape?-Math.PI/2:0,alpha:1,landscape})) throw new Error('Missing boss '+stage)
        const node=scene.hulls.get('review-'+stage)
        if (BOSS_HULL_DESIGNS[stage].barrels.length && !node.object.getObjectByName('boss-armament-v1')) {
          throw new Error('Missing physical cannon geometry at stage '+stage)
        }
      }
      scene.present()
      return scene.getShipStats()
    },landscape)
    assert.equal(stats.hulls,12,'regular boss catalog lost a 3D hull')
    assert.ok(stats.drawCalls<=23+(stats.lampDraws??0),'boss details split into excessive draws')
    assert.ok(stats.triangles>735872,'boss reconstruction lost the original mesh detail')
    await page.screenshot({path:'presentation-review/boss-hulls-v1-'+(landscape?'landscape':'portrait')+'.png'})
  }
  // Compare coverage on the real render target, including alpha-hashed panels.
  // Also verify that masks, lamps and repeated fighters share one transform pass.
  const coverage = await page.evaluate(() => {
    const {scene} = window.shipCheck
    const {renderer, world, bossForceField: field} = scene
    const draw = renderer.render, update = world.updateMatrixWorld
    let optimized, updates, masks
    world.updateMatrixWorld = function (...args) { updates++; return update.apply(this, args) }
    renderer.render = function (...args) {
      if (renderer.getRenderTarget() !== field.mask) return draw.apply(this, args)
      if (!field.maskOnly.value) throw Error('Mask draw did not request the coverage shader')
      field.maskOnly.value = optimized
      draw.apply(this,args)
      const {width,height} = field.mask
      const bytes = new Uint8Array(width*height*4)
      renderer.readRenderTargetPixels(field.mask,0,0,width,height,bytes)
      masks.push(bytes)
    }
    function render(landscape,fast) {
      optimized = fast
      updates = 0
      masks = []
      const [width,height] = landscape ? [844,390] : [393,852]
      const pilot = {x:25,y:40,hp:3}
      scene.render({width,height,dpr:1,landscape,eclipseAt:x=>x<width/2 ? 1 : 0,
        combat:{time:100,paused:false,ripples:[],shots:[],
          muzzles:[{owner:pilot,x:0,y:0,kind:'laser',at:98}]}})
      const light = scene.combatLights.positions.value
      const eye = scene.camera.position
      if (Math.hypot(light[0]+eye.x-width*.25,light[1]+eye.y-height*.6,light[2]+eye.z-20)>.001)
        throw Error('Muzzle light detached from pilot after resize')
      const submit = (id,key,x,y,props) => {
        if (!scene.submitHull({id,key,x:x*width,y:y*height,size:142,bank:.26,
          angle:landscape?-Math.PI/2:0,alpha:1,landscape,...props})) throw Error('Missing '+key)
      }
      submit('pilot','dreadnought',.25,.4,{pilotProtection:{field:1,shield:.8}})
      submit('boss','commandHull1',.75,.4,{bossForceField:.9})
      submit('left','fighterCinder',.2,.8,{alpha:.65})
      submit('right','fighterCinder',.8,.8,{hit:.4})
      scene.present()
      if (updates!==1 || masks.length!==2 || field.maskOnly.value)
        throw Error('Unexpected transform or shield passes '+[updates,masks.length,field.maskOnly.value])
      const mesh = scene.batches.get('fighterCinder').instances.mesh
      if (mesh.count!==2) throw Error('Fighter instancing failed')
      const states = mesh.geometry.getAttribute('raidHullState')
      for (const [i,id] of ['left','right'].entries()) {
        const body = scene.hulls.get(id).body
        if (body.matrixWorld.elements.some((value,k)=>Math.abs(value-mesh.instanceMatrix.array[i*16+k])>.001))
          throw Error('Batched hull transform diverged from the source pose')
        if (Math.abs(states.getY(i)-(i===0?.08:1))>.001) throw Error('Per-hull eclipse lost')
      }
      const firstPass = masks
      masks = []
      scene.present()
      if (mesh.count!==2 || scene.getShipStats().instanceBatches!==1)
        throw Error('Repeating a presentation duplicated the submitted hulls')
      return firstPass
    }
    try {
      return [true,false].map(landscape=>{
        const reference=render(landscape,false), fast=render(landscape,true)
        return fast.map((bytes,index)=>{
          let pixels=0, changes=0
          for (let i=3;i<bytes.length;i+=4) {
            if (bytes[i]) pixels++
            if (bytes[i]!==reference[index][i]) changes++
          }
          return {pixels,changes}
        })
      })
    } finally {
      renderer.render = draw
      world.updateMatrixWorld = update
    }
  })
  console.log('Shield coverage per view',coverage)
  for (const {pixels,changes} of coverage.flat()) {
    assert.ok(pixels>100,'shield mask empty')
    assert.equal(changes,0,'coverage shader changed the shield silhouette')
  }
  // Lock the cameras, poses and bank. Isolate the atmospheric crossing
  // from particles and gameplay motion at the actual campaign handoff.
  const continuity = await page.evaluate(async () => {
    const {scene}=window.shipCheck
    const {createShipLightingFrame,sampleShipLighting}=await import('/src/components/games/raid/shipLighting.ts')
    const {getRaidSectorLight}=await import('/src/components/games/raid/sectorAtmosphere.ts')
    const {sampleRaidJourney,createRaidJourneyView}=await import('/src/components/games/raid/journey.ts')
    const {cosmicRegionIndex}=await import('/src/components/games/raid/cosmos.ts')
    const light=createShipLightingFrame(), route=createRaidJourneyView(), results=[]
    const keys=['rocket','mesiahBlack','dreadnought']
    await Promise.all(keys.map(key=>scene.prepareHull(key)))
    const canvas=document.createElement('canvas'),width=canvas.width=720,height=canvas.height=370
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    function draw(landscape,engineBoost=.18) {
      scene.render({width,height,dpr:1,landscape,lighting:light})
      keys.forEach((key,i)=>{
        if(!scene.submitHull({id:'light'+key,key,x:120+i*240,y:176,size:166,bank:.041,
          angle:landscape?-Math.PI/2:0,alpha:1,engineBoost,landscape}))throw Error('Missing '+key)
      })
      scene.present()
      ctx.clearRect(0,0,width,height)
      ctx.drawImage(scene.renderer.domElement,0,0)
      return ctx.getImageData(0,0,width,height).data
    }
    function difference(a,b) {
      let common=0,jump=0
      for(let i=0;i<a.length;i+=4){
        if(a[i+3]<240 || b[i+3]<240)continue
        common++
        if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>=15)jump++
      }
      return {common,jump}
    }
    for(const landscape of [false,true])for(const stage of [4,9]){
      // The previous case used a different sun and camera. Start on its own timeline.
      scene.previousLightSeconds=null
      const before=[]
      for(const offset of [-.5,.5]){
        const seconds=3.15*(.475/.6)+offset/60
        sampleRaidJourney({stageTheme:stage,stageNumber:stage,stageAge:65,raidMode:'campaign',
          clearRemaining:3.15-seconds},route,stage-1)
        sampleShipLighting(light,Float32Array.from(getRaidSectorLight(stage).sun),
          cosmicRegionIndex(route.skyTheme),stage===4?1:2,route.worldAlpha,seconds,landscape)
        before.push(draw(landscape))
      }
      const d=difference(...before)
      results.push({stage,landscape,...d})
    }
    const engines=difference(draw(true,0),draw(true,1.35))
    light.field.add(360,176,120,120,1)
    const hot=draw(true,0)
    light.field.reset()
    const heat=difference(draw(true,0),hot)
    return {results,engines,heat}
  })
  for (const result of continuity.results) {
    assert.ok(result.common>12000 && result.jump<result.common*.01,'Reflection discontinuity '+JSON.stringify(result))
  }
  assert.ok(continuity.engines.jump>15,'Throttle no longer illuminates the rear plating')
  assert.ok(continuity.heat.jump>15,'Crater light did not reach the hull')
  console.log('Atmospheric change, engine spill and vent reflection',JSON.stringify(continuity))
  await page.evaluate(() => window.shipCheck.scene.destroy())
  assert.deepEqual(errors, [])
  console.log('Stage transitions retained detailed sky in both views. Backlit player and enemy hulls stayed readable.', scores)
} finally { await browser?.close(); server?.kill(); await exited }
