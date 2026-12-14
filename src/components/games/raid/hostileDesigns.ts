import { HullLoft, type Station, type Style } from './hullLoft'
import { MOB_HULL_DESIGNS } from './mobHullDesigns'

type Palette = [shell:number, rim:number, core:number]

// Coordinates in hundredths of each painting. The section widths are in
// flight units, so a narrow insect can have a taller crest than a wide crab.
const steel=0xabc2da, pearl=0xdbeafb, gold=0xf4b441
const swarm:Palette[]=[
  [0xb11b49,0xff7b69,0xff1c68],[0x205e99,0x92cfff,0x26dfff],
  [0x8034a2,0xf593ff,0xef2dff],[0x138266,0xc0e779,0x3cffb4],
  [0x915025,0xffc66b,0xff8616],[0x19859b,0x78f8fa,0x29edff],
  [0x8b2884,0xee89fa,0xe632ff],[0x682954,0xff6946,0xff312e],
]
type Fighter = { paint:Palette; wing:Station[]; spine:Station[] }
const fighters:Record<string,Fighter>={
  fighterNeedle:{paint:[0x829aaf,pearl,0x18e7ff],
    wing:[[55,51,2,5],[59,39,7,12],[63,25,9,13],[62,14,6,8],[57,2,.3,2]],
    spine:[[50,9,1,1],[50,23,10,16],[50,39,8,11],[50,47,1,2]]},
  fighterCinder:{paint:[0xdf5d15,0xffbd47,0xff8d09],
    wing:[[56,31,1,2],[68,33,12,16],[82,42,14,12],[93,58,9,9],[99,78,.3,2]],
    spine:[[50,26,1,3],[50,34,10,12],[50,49,9,14],[50,55,2,2]]},
  fighterViolet:{paint:[0x8a47b0,0xe6a6ff,0xed42ff],
    wing:[[62,36,1,3],[72,29,12,14],[88,34,16,17],[97,47,8,11],[95,59,1,2]],
    spine:[[50,19,2,2],[50,30,13,14],[50,43,11,12],[50,55,2,3]]},
  fighterCrimson:{paint:[0xc6203d,0xff9456,0xff4122],
    wing:[[61,28,1,3],[72,20,14,17],[88,28,12,14],[94,45,9,12],[92,58,.5,3]],
    spine:[[50,43,6,4],[50,54,21,22],[50,73,15,18],[50,93,1,2]]},
  fighterJade:{paint:[0x579f82,0xdff7ad,0x27ffbe],
    wing:[[70,21,.6,2],[84,35,13,13],[92,55,16,17],[90,74,10,13],[82,92,.4,3]],
    spine:[[50,48,2,4],[50,55,13,13],[50,65,8,10],[50,78,.5,1]]},
  fighterAuric:{paint:[0xdde0d9,gold,0xffa521],
    wing:[[66,21,.4,4],[78,25,11,13],[90,41,15,19],[88,58,10,11],[82,66,2,5]],
    spine:[[50,30,3,4],[50,41,14,15],[50,55,12,16],[50,66,1,2]]},
}

export function sculptHostile(key:string,[ax,ay]:[number,number],deck:(x:number,y:number)=>number) {
  const loft=new HullLoft(deck)
  const x=(u:number)=>(u-50)*2.88*ax, y=(v:number)=>(50-v)*2.88*ay
  function rail(path:Station[],paint:Palette,style:Style,mirror=true,steps=4) {
    loft.sweep(path.map(([u,v,w,h,z])=>[x(u),y(v),w,h,z]),paint[0],paint[1],style,mirror,steps,paint[2])
  }
  const mob=MOB_HULL_DESIGNS[key]
  const fighter=fighters[key]
  if (key.startsWith('eliteHull')) return
  if(mob?.shell) {
    const i=Number(key.slice(-1)), palette=swarm[i]
    const [body,,glow]=palette
    const {eye:[cy,rx,ry],plates,sweep}=mob.shell
    const [back]=mob.forms
    const v=cy*100, span=back.rx*100
    // Paired chitin scales wrap the shoulder and overlap like folded wings.
    // Height is sampled along each rib so that it grows out of that species.
    for(let j=0;j<plates;j++){
      const t=(j+.45)/plates
      const half=span*(.61+.37*Math.sin(t*Math.PI))
      const row=v-ry*100-(1-t)*22
      const breadth=plates===3?8:10
      rail([[51,row+5,1,3],[50+half*.31,row+1,breadth*.81,10],
        [50+half*.68,row-sweep*10,breadth,12],[50+half*.91,row-10*sweep-6,breadth*.64,9],
        [50+half,row-17*sweep-8,.45,3]],palette,'scale',true,3)
    }
    const width=i===7?21:17
    rail([[55,v+5,.7,3],[52+width*.6,v+9,7,11],[51+width,v+19,6,12],
      [50+width*.88,v+29,4,9],[50+width*.58,v+40,.4,2]],palette,'tine')
    loft.lens(0,y(v),rx*ax*342,ry*ay*308,11,glow,body,'eye')
  } else if(fighter&&mob?.canopy) {
    const {paint,wing,spine}=fighter
    const [u,v,rx,ry]=mob.canopy
    rail(wing,paint,'foil')
    rail(spine,paint,key==='fighterJade'?'scale':'cowl',false)
    loft.lens(x(u*100),y(v*100),Math.max(6,rx*ax*284),ry*ay*290,8,paint[2],paint[1],'core')
    if(key!=='fighterNeedle') {
      const [u,v,w]=wing[2]
      loft.lens(x(u),y(v),w*.42,w*.54,4,paint[2],steel,'port',true,loft.level(x(u),y(v))+wing[2][3]*.77)
    }
  } else return
  return loft.build()
}
