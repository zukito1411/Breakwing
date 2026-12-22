// Run after bake-suit-cavities.mjs with Playwright Chromium available.
// All menu images use the gameplay geometry, articulated shader and baked maps.
import { readFileSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const root='public/assets/ships/'
const script=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    import * as T from 'three'
    import {hullViewYaw} from './src/components/games/raid/raidView'
    import {buildRebornsHull} from './src/components/games/raid/rebornsArmor'
    import {buildRaiserHull} from './src/components/games/raid/raiserArmor'
    import {buildEpyon} from './src/components/games/raid/epyonArmor'
    import {buildMechHull} from './src/components/games/raid/mechBody'
    import {rigMechHull,syncMechJoints,poseMechHull} from './src/components/games/raid/mechHullRig'
    window.suit={T,hullViewYaw,buildMechHull,buildRebornsHull,buildRaiserHull,buildEpyon,rigMechHull,syncMechJoints,poseMechHull}
  `},
  bundle:true, write:false, format:'iife',
})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.addScriptTag({content:script.outputFiles[0].text})
  for(const key of ['godGundam','godGundamBurning','spiegel','wingGundam','epyon','strikeFreedom','infiniteJustice','ooRaiser','reborns']){
    if(process.argv.includes('--reborns') && key!=='reborns')continue
    if(process.argv.includes('--raiser') && key!=='ooRaiser')continue
    if(process.argv.includes('--justice') && key!=='infiniteJustice')continue
    if(process.argv.includes('--freedom') && key!=='strikeFreedom')continue
    if(process.argv.includes('--spiegel') && key!=='spiegel')continue
    if(process.argv.includes('--god') && !key.startsWith('godGundam'))continue
    if(process.argv.includes('--epyon') && key!=='epyon')continue
    if(process.argv.includes('--wing') && key!=='wingGundam')continue
    const file=key==='reborns'?'reborns':key==='ooRaiser'?'00-raiser':key==='infiniteJustice'?'infinite-justice':key==='strikeFreedom'?'strike-freedom':key==='epyon'?'epyon':key==='wingGundam'?'wing-gundam':key==='spiegel'?'spiegel':'god-gundam'
    const map='data:image/webp;base64,'+readFileSync(root+file+(key==='reborns'?'-cavity-v6.webp':key==='ooRaiser'?'-cavity-v1.webp':key==='infiniteJustice'?'-cavity-v3.webp':key==='epyon'||key==='wingGundam'?'-cavity-v9.webp':key.startsWith('godGundam')?'-cavity-v8.webp':key==='strikeFreedom'?'-cavity-v6.webp':'-cavity-v5.webp')).toString('base64')
    const images=await page.evaluate(async({key,map})=>{
      const {T,hullViewYaw,buildMechHull,buildRebornsHull,buildRaiserHull,buildEpyon,rigMechHull,syncMechJoints,poseMechHull}=window.suit
      const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
      const scene=new T.Scene(), camera=new T.PerspectiveCamera(26,1,1,3000)
      const texture=await new T.TextureLoader().loadAsync(map)
      texture.flipY=false
      const reborns=key==='reborns', raiser=key==='ooRaiser', justice=key==='infiniteJustice', freedom=key==='strikeFreedom', wing=key==='wingGundam', burning=key==='godGundamBurning'?1:0
      const model=reborns?buildRebornsHull(texture):raiser?buildRaiserHull(texture):key==='epyon'?buildEpyon(texture):buildMechHull(key==='spiegel',texture,justice?'infiniteJustice':freedom?'strikeFreedom':wing)
      const rig=rigMechHull(model)
      scene.add(model,new T.HemisphereLight(0xeaf6ff,0x92adf4,1.15))
      for(const [x,y,z,color,intensity] of [[-4,7,5,0xffefd9,3.05],[4,2,-4,0x83caff,4.1],[5,2,3,0xadcfff,1.12]]){
        const light=new T.DirectionalLight(color,intensity)
        light.position.set(x,y,z)
        scene.add(light)
      }
      const images={}
      function render(landscape,inspection,crouch=0,deckContact){
        // Favor a shallow three-quarter angle so the far wing and both
        // shoulder assemblies clear the helmet in the selection card.
        const displayYaw=raiser ? -2.71 : justice ? 2.84 : key==='epyon' ? -3.04 : key==='godGundam' ? 2.86 : -2.93
        const flightYaw=raiser ? -2.32 : justice ? -2.48 : wing ? -2.5+.18*crouch : -2.22
        model.rotation.set(inspection ? .10 : wing ? -.25 : .08,inspection ? displayYaw : landscape ? flightYaw : 0,0,'YXZ')
        const pose=inspection ? {pitch:0,focus:0,fold:freedom?.075:justice?.79:1} : undefined
        poseMechHull(rig,{key,landscape,inspection:pose,crouch,deckContact,burning},false,0,0)
        renderer.render(scene,camera)
      }
      // Fit both the tips and boots without stretching the model in either orientation.
      const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true})
      const source=renderer.domElement, n=1536
      renderer.setSize(n,n)
      camera.position.z=freedom?1260:key==='epyon'?1570:wing?1340:1160
      for(const side of [false,true]){
        render(side,!side)
        canvas.width=canvas.height=n
        ctx.drawImage(source,0,0)
        const data=ctx.getImageData(0,0,n,n).data
        let l=n,r=0,t=n,b=0
        for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(data[(y*n+x)*4+3]>10){
          l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
        }
        if(l<=0||t<=0||r>=n-1||b>=n-1||r<=l)throw Error('Invalid suit bounds '+key)
        const dim=Math.ceil(Math.max(r-l,b-t)*1.055)
        canvas.width=canvas.height=640
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(source,(l+r-dim)/2,(t+b-dim)/2,dim,dim,0,0,640,640)
        images['previews/'+key+'-'+(side?'landscape':'portrait')+(reborns?'-v6.webp':raiser?'-v2.webp':justice?'-v3.webp':key==='wingGundam'?'-v11.webp':key==='epyon'?'-v10.webp':key.startsWith('godGundam')?'-v9.webp':key==='spiegel'?'-v7.webp':'-v6.webp')]=canvas.toDataURL('image/webp',.965)
      }
      if(reborns||raiser||justice||freedom||wing||key==='epyon'){
        renderer.setSize(512,512)
        canvas.width=canvas.height=1024
        camera.position.z=raiser?990:justice?930:freedom?1080:wing?1090:1280
        if(freedom)camera.position.y=28
        for(const [i,dock] of [1,1,.56,0].entries()){
          render(true,false,dock,freedom ? Number(i===1) : undefined)
          ctx.drawImage(source,(i%2)*512,Math.floor(i/2)*512)
        }
        images['sideview/'+(reborns?'reborns-launch-v6.webp':raiser?'00-raiser-launch-v2.webp':justice?'infinite-justice-launch-v3.webp':freedom?'strike-freedom-launch-v6.webp':wing?'wing-gundam-launch-v10.webp':'epyon-launch-v10.webp')]=canvas.toDataURL('image/webp',.94)
        render(false,false)
        images['sideview/'+(reborns?'reborns-rear-v6.webp':raiser?'00-raiser-rear-v2.webp':justice?'infinite-justice-rear-v4.webp':freedom?'strike-freedom-rear-v6.webp':wing?'wing-gundam-rear-v10.webp':'epyon-rear-v10.webp')]=source.toDataURL('image/webp',.94)
        if(key==='epyon')for(const side of [false,true]){
          camera.position.z=side?1040:1000
          if(side)model.rotation.set(0,hullViewYaw(true),-Math.PI/2,'ZYX')
          else model.rotation.set(-.14,0,0,'YXZ')
          poseMechHull(rig,{key,landscape:side,epyon:{fold:1,move:-1,phase:0}},false,0,0)
          renderer.render(scene,camera)
          images['sideview/epyon-dragon-'+(side?'side':'rear')+'-v9.webp']=source.toDataURL('image/webp',.94)
        }
      }
      // Legacy keys still drive co-op and the Canvas fallback. Bake their
      // entire animation sets from the same pivots and maps as the live rig.
      if(key==='spiegel'||key.startsWith('godGundam')){
        const mantis=key==='spiegel', base=mantis?'spiegel':burning?'god-gundam-burning':'god-gundam'
        renderer.setSize(512,512)
        // The Canvas engine measures nozzles and impacts in hull widths.
        // Register every pose on the same 3:2 cell, with no per-frame zoom.
        camera.position.z=burning?750:mantis?680:605
        render(false,false)
        images[base+'.png']=source.toDataURL()
        camera.aspect=1.5
        camera.position.z=burning?738:mantis?680:546
        camera.updateProjectionMatrix()
        renderer.setSize(1536,1024)
        render(true,false)
        images['sideview/'+base+'-flight-v'+(mantis?2:burning?5:4)+'.webp']=source.toDataURL('image/webp',.96)
        if(!burning){
          renderer.setSize(768,512)
          canvas.width=1536
          canvas.height=1024
          for(const [i,dock] of [1,1,.56,0].entries()){
            render(true,false,dock)
            ctx.drawImage(source,i%2*768,Math.floor(i/2)*512)
          }
          images['sideview/'+base+'-launch-v'+(mantis?1:3)+'.webp']=canvas.toDataURL('image/webp',.96)
          camera.position.z=mantis?830:715
          camera.aspect=1
          camera.updateProjectionMatrix()
          renderer.setSize(512,512)
          const poses=mantis?['attack','kick','kunaiThrow','kunaiThrowAbove','punch','shadowAttack','spin','stop','upperAttack']
            :['punch','kick','uppercut1','uppercut2','katana1','katana2']
          for(const move of poses){
            model.rotation.set(.05,mantis?2.19:-2.37,0,'YXZ')
            poseMechHull(rig,{key,landscape:true,strike:{move,side:mantis?-1:1,progress:move.endsWith('1')?.37:move.endsWith('2')?.73:.55}},false,0,0)
            renderer.render(scene,camera)
            const pose=move.replace(/[A-Z0-9]/g,m=>'-'+m.toLowerCase())
            images['../G-gundam-attacks/'+(mantis?'spiegel-':'')+pose+'.png']=source.toDataURL()
          }
        }
        const cols=mantis?2:3
        camera.aspect=1.5
        camera.position.z=burning?738:mantis?680:546
        camera.updateProjectionMatrix()
        renderer.setSize(768,512)
        canvas.width=cols*768
        canvas.height=1024
        model.rotation.set(.08,-2.22,0,'YXZ')
        for(const [i,phase] of (mantis?[.38,.60,.96,.20]:[0,.25,.46,.57,.74,.94]).entries()){
          poseMechHull(rig,{key,landscape:true,burning,firePhase:phase},false,0,0)
          if(!mantis){
            const drive=[0,-.1,.68,1,.7,.25][i]
            for(const {arm,elbow,hand} of rig.sides){
              arm.rotation.set(-.18+.99*drive,-.12*drive,.38-.29*drive,'YXZ')
              elbow.rotation.set(1.6-1.36*drive,0,0)
              hand.rotation.set(.23*drive,-.16*drive,0)
            }
            syncMechJoints(rig)
          }
          renderer.render(scene,camera)
          ctx.drawImage(source,i%cols*768,Math.floor(i/cols)*512)
        }
        images['sideview/'+base+(mantis?'-actions':'-two-palm')+'-v1.webp']=canvas.toDataURL('image/webp',.96)
      }
      model.traverse(obj=>{if(obj.isMesh){obj.geometry.dispose();obj.material.dispose()}})
      texture.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      return images
    },{key,map})
    if(errors.length)throw Error(errors.join('\n'))
    for(const [name,uri] of Object.entries(images))writeFileSync(root+name,Buffer.from(uri.split(',')[1],'base64'))
  }
} finally { await browser.close() }
