// Run from the repository root with Node and ImageMagick after editing
// mechBody or mechArmor. Only the scalar maps ship to clients.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import * as THREE from 'three'
import * as utils from 'three/addons/utils/BufferGeometryUtils.js'
import ts from 'typescript'
const modules=new Map([['three',THREE],['three/addons/utils/BufferGeometryUtils.js',utils]])
function load(name){
  if(modules.has(name))return modules.get(name)
  if(!['./fleetFoundry','./mechHelmets','./rebornsArmor','./rebornsRig','./raiserTransAm','./raiserMotion','./raiserKit','./raiserFlight','./raiserArmor','./raiserRig','./archangelPose','./justiceMotion','./stageEncounters','./justiceArmor','./justiceRig','./duel','./devilHull','./freedomArmor','./freedomRig','./dragoons','./epyonMotion','./epyonArmor','./mechBody','./mechArmor','./mechHullRig','./mechStance','./wingArmor','./spiegelArmor'].includes(name))throw Error(name)
  const src=readFileSync('src/components/games/raid/'+name+'.ts','utf8')
  const out=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
  const exports={}
  Function('exports','require',out.outputText)(exports,load)
  modules.set(name,exports)
  return exports
}
const {buildMechHull}=load('./mechBody')
const {rigMechHull,poseMechHull}=load('./mechHullRig')
const {SUIT_ATLAS_SIZE:width}=load('./mechArmor')
const count=width*width
const samples=Number(process.env.SUIT_SAMPLES||110)
const dim=1536

// Orthographic rasterizer used for both the UV atlas and the depth maps.
function raster(x,y,indices,res,plot){
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    const x1=x[a],x2=x[b],x3=x[c],y1=y[a],y2=y[b],y3=y[c]
    const det=(x2-x1)*(y3-y1)-(x3-x1)*(y2-y1)
    if(Math.abs(det)<1e-7)continue
    const left=Math.max(0,Math.ceil(Math.min(x1,x2,x3)))
    const right=Math.min(res-1,Math.floor(Math.max(x1,x2,x3)))
    const top=Math.max(0,Math.ceil(Math.min(y1,y2,y3)))
    const bottom=Math.min(res-1,Math.floor(Math.max(y1,y2,y3)))
    const ux=(y3-y1)/det,uy=(x1-x3)/det,vx=(y1-y2)/det,vy=(x2-x1)/det
    for(let j=top;j<=bottom;j++){
      let u=(left-x1)*ux+(j-y1)*uy,v=(left-x1)*vx+(j-y1)*vy
      for(let k=left;k<=right;k++,u+=ux,v+=vx){
        if(u>=-1e-6 && v>=-1e-6 && u+v<=1.000001)plot(j*res+k,a,b,c,1-u-v,u,v)
      }
    }
  }
}

function bake(ninja,wing=false,epyon=false,devil=false){
  const reborns=wing==='reborns', raiser=wing==='ooRaiser', justice=wing==='infiniteJustice', freedom=wing==='strikeFreedom'
  const model=reborns?load('./rebornsArmor').buildRebornsHull(null):raiser?load('./raiserArmor').buildRaiserHull(null):devil?load('./devilHull').buildDevilHull(null):epyon?load('./epyonArmor').buildEpyon(null):buildMechHull(ninja,null,wing)
  const geom=model.children.find(item=>item.isMesh).geometry
  const {position,normal,uv,mechPivot,devilPart}=geom.attributes
  const pivots=[]
  if(devil){
    // Bake each local mesh once. Serpents and jaws share UVs across
    // all six mounts and the flexible necks have no rigid surfaces.
    model.traverse(bone=>{
      if(bone.userData.index===undefined)return
      const name=bone.name.replace(/^(jaw|serpent|neck).+$/, '$1')
      pivots[bone.userData.index]={local:new THREE.Matrix4(),name}
    })
  }else{
    const rig=rigMechHull(model)
    poseMechHull(rig,{key:reborns?'reborns':raiser?'ooRaiser':justice?'infiniteJustice':freedom?'strikeFreedom':epyon?'epyon':wing?'wingGundam':ninja?'spiegel':'godGundam',inspection:{},burning:1},false,0,0)
    if(justice || reborns){
      // Bake hidden weapon sockets at full scale, including both stored grips.
      for(const {bone} of rig.transforms)if(bone.scale.x===0)bone.scale.setScalar(1)
      load('./mechHullRig').syncMechJoints(rig)
    }
    for(const {bone,local} of rig.transforms)if(bone.userData.pivot!==undefined)pivots[bone.userData.pivot]={local,name:bone.name}
  }
  const joint=devil?Uint8Array.from({length:position.count},(_,i)=>devilPart.getX(i)):mechPivot.array
  const result=Buffer.alloc(count,255),covered=new Uint8Array(count)
  // Trace articulated pieces independently so a moving arm or wing cannot
  // leave a dark silhouette stamped on its neighbor after deployment.
  const used=new Set()
  for(let part=0;part<pivots.length;part++){
    const {local,name}=pivots[part]
    if(name==='halo'||(devil&&name==='neck')||used.has(name))continue
    used.add(name)
    const first=joint.indexOf(part),n=joint.lastIndexOf(part)-first+1
    const vertices=()=>new Float32Array(n)
    const x=vertices(),y=vertices(),z=vertices(),u=vertices(),v=vertices(),d=vertices()
    const nx=vertices(),ny=vertices(),nz=vertices()
    const indices=geom.index.array.filter(i=>i>=first&&i<first+n && (uv.getY(i)<.004 || uv.getY(i)>.058)).map(i=>i-first)
    const box=new THREE.Box3(),p=new THREE.Vector3()
    for(let i=0;i<n;i++){
      p.fromBufferAttribute(position,first+i).applyMatrix4(local)
      box.expandByPoint(p)
      x[i]=p.x;y[i]=p.y;z[i]=p.z
      p.fromBufferAttribute(normal,first+i).transformDirection(local)
      nx[i]=p.x;ny[i]=p.y;nz[i]=p.z
      u[i]=uv.getX(first+i)*width-.5;v[i]=uv.getY(first+i)*width-.5
    }
    const center=box.getCenter(p)
    for(let i=0;i<n;i++){x[i]-=center.x;y[i]-=center.y;z[i]-=center.z}
    const pixels=[],P=[],N=[]
    raster(u,v,indices,width,(idx,a,b,c,fa,fb,fc)=>{
      if(idx<width*92||covered[idx])return
      covered[idx]=1;pixels.push(idx)
      const mix=arr=>arr[a]*fa+arr[b]*fb+arr[c]*fc
      P.push(mix(x),mix(y),mix(z));N.push(mix(nx),mix(ny),mix(nz))
    })
    if(!pixels.length)continue
    // Fibonacci hemisphere integration with a small world-space bias to
    // avoid self-intersections. Range is local to the armor assembly.
    const lit=new Float32Array(pixels.length),weight=new Float32Array(pixels.length)
    const density=Math.min(5,(dim-6)/box.getSize(p).length())
    const size=Math.ceil(box.getSize(p).length()*density)+5
    const depth=new Float32Array(size*size)
    for(let sample=0;sample<samples;sample++){
      const az=sample*2.399963229728653,sy=2*(sample+.5)/samples-1,r=Math.sqrt(1-sy*sy)
      const ax=Math.cos(az),azim=Math.sin(az)
      const sx=azim*r,sz=-ax*r,bx=-sy*azim,by=r,bz=sy*ax
      for(let i=0;i<n;i++){
        u[i]=(x[i]*ax+z[i]*azim)*density+.5*size
        v[i]=(x[i]*bx+y[i]*by+z[i]*bz)*density+.5*size
        d[i]=x[i]*sx+y[i]*sy+z[i]*sz
      }
      depth.fill(-Infinity)
      raster(u,v,indices,size,(idx,a,b,c,fa,fb,fc)=>{
        depth[idx]=Math.max(depth[idx],d[a]*fa+d[b]*fb+d[c]*fc)
      })
      for(let i=0,j=0;i<pixels.length;i++,j+=3){
        const cosine=N[j]*sx+N[j+1]*sy+N[j+2]*sz
        if(cosine<.07)continue
        const px=P[j],py=P[j+1],pz=P[j+2]
        const col=Math.round((px*ax+pz*azim)*density+.5*size)
        const row=Math.round((px*bx+py*by+pz*bz)*density+.5*size)
        const distance=depth[col+row*size]-(px*sx+py*sy+pz*sz)
        weight[i]+=cosine
        if(distance*cosine<.115)lit[i]+=cosine
      }
    }
    for(let i=0;i<pixels.length;i++){
      const visibility=weight[i]?lit[i]/weight[i]:1
      result[pixels[i]]=Math.round(255*(.18+.82*visibility**1.52))
    }
  }
  // Bleed the chart edges into their gutters before mipmap generation.
  for(let pass=0;pass<3;pass++){
    const mask=covered.slice()
    for(let i=width;i<count-width;i++)if(!mask[i]){
      let sum=0,n=0
      for(let y=-width;y<=width;y+=width)for(let x=-1;x<=1;x++){
        const j=i+x+y
        if(mask[j]){sum+=result[j];n++}
      }
      if(n){result[i]=Math.round(sum/n);covered[i]=1}
    }
  }
  // Small industrial water slides, drawn as masks in the header. Keep
  // the unpainted texel at the top left white for sub-pixel hardware.
  const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111']
  function stripe(tile,x,y,w,h){
    for(let j=y;j<y+h;j++)for(let k=x;k<x+w;k++)result[(j+9)*width+13+tile*300+k+Math.floor((70-j)*.21)]=0
  }
  if(justice || reborns){
    // The four strokes fit the existing shoulder transfer, including the
    // narrow slant margin. This tile is mirrored back on the left arm.
    const letters=[
      [[0,0,42,50],[0,50,42,0]],                       // X
      [[0,12,12,0],[12,0,12,50],[1,50,25,50]],        // 1
      [[0,0,31,0],[0,0,0,24],[0,24,31,24],[31,0,31,50],[31,50,1,50]], // 9
      [[0,50,16,0],[16,0,22,0],[22,0,38,50],[7,32,31,32]], // A
    ]
    for(const [i,strokes] of letters.entries()){
      const left=[61,116,157,199][i]
      for(const [x0,y0,x1,y1] of strokes){
        const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))
        for(let j=0;j<=n;j++)stripe(0,left+Math.round(x0+(x1-x0)*j/n),6+Math.round(y0+(y1-y0)*j/n),8,8)
      }
    }
    for(let i=0;i<4;i++)stripe(0,6,8+i*12,38-i*6,6)
  }else{
    for(const [i,digit] of (ninja?[2,1]:[1,7]).entries()){
      const grid=digits[digit]
      for(let k=0;k<15;k++)if(grid[k]==='1')stripe(0,16+i*80+k%3*22,5+Math.floor(k/3)*12,22,12)
    }
    for(let j=0;j<3;j++)stripe(0,186,12+j*20,72-j*15,9)
  }
  for(let i=0;i<6;i++)stripe(1,i*44,13,22,44)
  for(const tile of [2,3,4]){
    stripe(tile,8,7,254,6)
    stripe(tile,8,58,254,5)
    stripe(tile,8,21,46,29)
    for(let i=0;i<3;i++)stripe(tile,68,21+i*12,172-i*33,5)
  }
  const path=reborns?'public/assets/ships/reborns-cavity-v6.webp':raiser?'public/assets/ships/00-raiser-cavity-v1.webp':justice?'public/assets/ships/infinite-justice-cavity-v3.webp':devil?'public/assets/GundamEnemy/colony-cavity-v2.webp':'public/assets/ships/'+(freedom?'strike-freedom':epyon?'epyon':wing?'wing-gundam':ninja?'spiegel':'god-gundam')+(freedom?'-cavity-v6.webp':ninja?'-cavity-v5.webp':epyon||wing?'-cavity-v9.webp':'-cavity-v8.webp')
  execFileSync('magick',['-size',width+'x'+width,'-depth','8','gray:-','-quality','91',path],{input:result})
  console.log(path,readFileSync(path).length+' bytes')
}
if(process.argv.includes('--devil'))bake(false,false,false,true)
else if(process.argv.includes('--reborns'))bake(false,'reborns')
else if(process.argv.includes('--raiser'))bake(false,'ooRaiser')
else if(process.argv.includes('--justice'))bake(false,'infiniteJustice')
else if(process.argv.includes('--freedom'))bake(false,'strikeFreedom')
else if(process.argv.includes('--spiegel'))bake(true)
else if(process.argv.includes('--god'))bake(false)
else if(process.argv.includes('--epyon'))bake(false,false,true)
else {
  if(!process.argv.includes('--wing')){bake(false);bake(true)}
  bake(false,true)
}
