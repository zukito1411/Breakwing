// Run with Playwright Chromium available, as for render-mech-previews.
// Bake the Canvas and Pixi fallback poses with the live rig and shader.
import { readFileSync,writeFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
const script=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    import * as T from 'three'
    import {buildDevilHull} from './src/components/games/raid/devilHull'
    import {prepareHullSurfaces} from './src/components/games/raid/shipSurface'
    import {HullRadiance} from './src/components/games/raid/hullRadiance'
    window.dev={T,buildDevilHull,prepareHullSurfaces,HullRadiance}
  `},
  define:{'import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false','import.meta.env.PROD':'true'},
  bundle:true, write:false, format:'iife', logLevel:'silent',
})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try {
 const page=await browser.newPage()
 const errors=[]
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 page.on('pageerror',error=>errors.push(error.message))
 await page.addScriptTag({content:script.outputFiles[0].text})
 const map='data:image/webp;base64,'+readFileSync('public/assets/GundamEnemy/colony-cavity-v2.webp').toString('base64')
 const {images,ports}=await page.evaluate(async(map)=>{
   const {T,buildDevilHull,prepareHullSurfaces,HullRadiance}=window.dev
   const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
   renderer.toneMapping=T.NeutralToneMapping
   const scene=new T.Scene(), camera=new T.PerspectiveCamera(35,1,1,10000)
   const texture=await new T.TextureLoader().loadAsync(map)
   texture.flipY=false
   const model=buildDevilHull(texture).clone(true)
   const prepared=prepareHullSurfaces(model,'devilGundamHull',renderer,new WeakSet(),{value:false},new T.Vector3(-.5,.7,.7).normalize(),new HullRadiance())
   scene.add(model,new T.HemisphereLight(0xeaf6ff,0x92adf4,1.22))
   for(const [x,y,z,color,intensity] of [[-4,7,5,0xffefd9,3.25],[4,2,-4,0x83caff,4.1]]){
     const light=new T.DirectionalLight(color,intensity)
     light.position.set(x,y,z)
     scene.add(light)
   }
   const size=896
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=size
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   ctx.imageSmoothingQuality='high'
   renderer.setSize(size*2,size*2)
   renderer.setClearColor(0,0)
   const poses=[
     ['idle',0,1110],['idle2',.17,1520],['attack',-.14,2800],
     ['attack2',-.22,2090],['rage',.12,1520],
   ]
   // Frame the whole set together so alternating the idle images never
   // zooms the boss. Retry if any wing or hose enters the safety margin.
   for(let distance=471;distance<=636;distance+=15){
     camera.position.z=distance
     camera.updateMatrixWorld()
     const images={},ports={}
     const mouths=Array.from({length:6},()=>new T.Vector3())
     for(const [pose,yaw,time] of poses){
       model.rotation.set(-.06,yaw,0,'YXZ')
       prepared.devil(pose,{pose,time,mouths,phase:.2,defeat:0,rage:pose==='rage'?.28:0,paused:false},false)
       renderer.render(scene,camera)
       ctx.clearRect(0,0,size,size)
       ctx.drawImage(renderer.domElement,0,0,size,size)
       const pixels=ctx.getImageData(0,0,size,size).data
       let margin=size
       for(let i=3;i<pixels.length;i+=4){
         if(pixels[i]<=8)continue
         const x=(i>>2)%size,y=Math.floor((i>>2)/size)
         margin=Math.min(margin,x,y,size-1-x,size-1-y)
       }
       if(margin===size)throw Error('Empty render for '+pose)
       if(margin<14)break
       // Store the six jaw centers in the same frame as the fallback art.
       // Their origins must change with the camera fit and each new pose.
       ports[pose]=mouths.map(point=>{
         const {x,y}=point.project(camera)
         return [Math.round(x*50000)/100000,Math.round(-y*50000)/100000]
       })
       images[pose]=canvas.toDataURL('image/webp',.95)
     }
     if(Object.keys(images).length===poses.length)return {images,ports}
   }
   throw Error('Devil Colony exceeds the safe frame')
 },map)
 if(errors.length)throw Error(errors.join('\n'))
 const lines=Object.entries(ports).map(([key,points])=>'  "'+key+'": '+JSON.stringify(points))
 writeFileSync('src/components/games/raid/devilMouths.json','{\n'+lines.join(',\n')+'\n}\n')
 for(const [pose,uri] of Object.entries(images)){
   if(!uri.startsWith('data:image/webp;base64,'))throw Error('WebP encoder unavailable')
   writeFileSync('public/assets/GundamEnemy/colony-'+pose+'-v4.webp',Buffer.from(uri.split(',')[1],'base64'))
 }
}finally{await browser.close()}
