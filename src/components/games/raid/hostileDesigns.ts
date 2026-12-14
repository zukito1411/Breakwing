import { HullLoft, type Station, type Style } from './hullLoft'
import { MOB_HULL_DESIGNS } from './mobHullDesigns'
import { bossPlating, elitePlating, type HullPalette as Palette } from './bossPlating'
import { BOSS_FOCI } from './bossHullDesigns'

// Coordinates in hundredths of each painting. The section widths are in
// flight units, so a narrow insect can have a taller crest than a wide crab.
const steel=0xabc2da, pearl=0xdbeafb, gold=0xf4b441
const swarm:Palette[]=[
  [0xb11b49,0xff7b69,0xff1c68],[0x205e99,0x92cfff,0x26dfff],
  [0x8034a2,0xf593ff,0xef2dff],[0x138266,0xc0e779,0x3cffb4],
  [0x915025,0xffc66b,0xff8616],[0x19859b,0x78f8fa,0x29edff],
  [0x8b2884,0xee89fa,0xe632ff],[0x682954,0xff6946,0xff312e],
]
const hunters:Palette[]=[
  [0xa21940,0xffb453,0xff2068],[0x863043,0xff9352,0xff5425],[0x43225a,0xed966c,0xe539fb],
  [0x5e173d,0xf481af,0xff3269],[0xa03522,0xffc059,0xff7d28],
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

type Capital = { paint:Palette; wing:Station[]; bow?:Station[]; radial?:number }
const capitals:Record<number,Capital>={
  1:{paint:[0xbc2438,gold,0xff731a],
    wing:[[62,17,2,3],[71,28,14,16],[86,35,15,17],[91,47,9,9],[90,62,1,4]],
    bow:[[51,66,1,3],[58,59,10,14],[62,43,12,17],[60,23,7,12],[56,13,.4,2]]},
  2:{paint:[0x8254b8,gold,0xbe3fff],radial:8,
    wing:[[55,18,1,1],[63,10,10,14],[76,12,12,13],[88,28,1,3]]},
  3:{paint:[0x308148,0xc0ef70,0x83ff09],
    wing:[[72,15,.6,3],[84,27,14,18],[92,47,13,18],[90,69,9,14],[81,87,.4,6]],
    bow:[[53,12,.5,3],[59,28,8,13],[57,48,10,12],[50,60,.3,2]]},
  4:{paint:[0x2887a5,pearl,0x14faff],
    wing:[[63,37,2,3],[77,42,10,14],[89,49,12,19],[94,61,8,10],[94,74,.3,1]],
    bow:[[50,10,.4,2],[59,21,10,16],[61,37,13,16],[54,48,7,11],[50,64,.4,1]]},
  5:{paint:[0x952e96,0xff8bda,0xe435ff],
    wing:[[58,17,.3,1],[68,25,7,10],[74,34,10,11],[67,41,6,8],[59,44,.3,1]],
    bow:[[50,9,.5,2],[56,19,7,10],[58,28,7,16],[53,35,.6,2]]},
  6:{paint:[0xbd582b,0xe6bea0,0xff3b12],
    wing:[[75,12,5,6],[84,20,14,13],[88,38,16,18],[89,58,14,16],[83,72,3,4]],
    bow:[[54,23,1,2],[59,34,9,15],[63,45,12,18],[60,59,2,4]]},
  7:{paint:[0xc8cdd6,gold,0xffaf33],
    wing:[[67,23,2,3],[77,35,11,17],[91,42,14,14],[95,51,7,11],[90,56,1,2]],
    bow:[[51,80,.6,3],[61,64,11,14],[65,46,14,19],[63,29,8,11],[57,23,.4,3]]},
  8:{paint:[0x96bbdb,gold,0x00dfff],radial:8,
    wing:[[54,29,1,3],[59,26,7,12],[68,23,9,13],[77,18,1,5]]},
  9:{paint:[0x807c99,0xf42f81,0xff057c],
    wing:[[70,18,1,4],[84,31,13,18],[91,47,14,20],[87,65,7,17],[78,84,.4,3]],
    bow:[[52,14,.5,3],[61,25,11,16],[59,38,7,11],[51,55,.5,6]]},
  10:{paint:[0xbc1837,0xff9848,0xff6614],
    wing:[[58,21,1,2],[74,22,10,17],[87,30,9,17],[89,40,6,13],[85,50,.5,2]],
    bow:[[50,8,.7,2],[57,15,7,11],[60,21,6,13],[53,27,.4,3]]},
  11:{paint:[0x8037a2,gold,0xf835ef],
    wing:[[57,29,1,4],[69,26,14,19],[83,33,16,21],[92,46,8,16],[97,64,.4,2]],
    bow:[[50,11,.4,1],[59,27,6,13],[61,44,7,17],[57,60,1,3]]},
  12:{paint:[0xbecde1,gold,0xfe1dcd],
    wing:[[74,11,4,4],[79,20,12,16],[80,42,11,14],[78,60,10,13],[72,73,2,3]],
    bow:[[50,8,1,3],[59,22,8,14],[58,46,6,14],[57,68,1,4]]},
  13:{paint:[0x443860,gold,0xff1042],
    wing:[[87,26,.4,2],[94,40,10,17],[93,60,13,17],[82,76,10,13],[73,86,.5,1]],
    bow:[[52,15,.5,3],[58,31,10,16],[60,50,9,17],[55,64,.4,2]]},
  14:{paint:[0xaba2cc,gold,0xff16cd],radial:8,
    wing:[[56,34,1,4],[70,33,14,17],[85,25,11,15],[90,17,.5,2]]},
  15:{paint:[0xc8721d,0xffce55,0xff2852],radial:8,
    wing:[[55,30,2,5],[62,22,12,17],[64,18,15,23],[66,14,15,24],[68,10,10,19],[71,4,.7,6]]},
}

const special:Record<string,number>={abyssSquidHull:5,serpentGuardianHull:10,mirageMothershipHull:15}

export function sculptHostile(key:string,[ax,ay]:[number,number],deck:(x:number,y:number)=>number) {
  const loft=new HullLoft(deck)
  const x=(u:number)=>(u-50)*2.88*ax, y=(v:number)=>(50-v)*2.88*ay
  function rail(path:Station[],paint:Palette,style:Style,mirror=true,steps=4) {
    loft.sweep(path.map(([u,v,w,h,z])=>[x(u),y(v),w,h,z]),paint[0],paint[1],style,mirror,steps,paint[2])
  }
  const mob=MOB_HULL_DESIGNS[key]
  const fighter=fighters[key]
  if(mob?.shell && key.startsWith('eliteHull')) {
    const i=Number(key.slice(-1)), paint=hunters[i]
    const [v,rx,ry]=mob.shell.eye
    elitePlating(i,paint,rail)
    loft.lens(0,y(v*100),rx*ax*342,ry*ay*308,12,paint[2],paint[1],'iris')
    if(i===2||i===4)loft.lens(x(82),y(43),9,10,7,paint[2],paint[1],'port',true)
  } else if(mob?.shell) {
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
  } else {
    if (!special[key] && !key.startsWith('commandHull')) return
    const stage=special[key]??Number(key.slice('commandHull'.length))
    const capital=capitals[stage]
    if(!capital)return
    const {paint,wing,bow,radial}=capital
    if(radial) {
      // One curved turbine blade between each pair of bays. Rotate a
      // complete section, including the local deck sample, around the core.
      for(let n=0;n<radial;n++){
        const theta=2*Math.PI*n/radial
        const c=Math.cos(theta),s=Math.sin(theta)
        rail(wing.map(([u,v,w,h])=>[50+(u-50)*c-(v-50)*s,50+(u-50)*s+(v-50)*c,w,h]),paint,
          stage===15?'plate':'blade',false,stage===15?2:3)
      }
    } else {
      const organic=stage===5||stage===10
      rail(wing,paint,organic?'crest':[1,6,7,12].includes(stage)?'plate':'blade')
      if(bow)rail(bow,paint,organic?'tine':stage===3||stage===9?'crest':'blade')
      if(stage===6||stage===12||stage===13) {
        const [u,v,w,h]=wing[2]
        loft.lens(x(u),y(v),w*.55,w*.75,5,paint[2],paint[1],'port',true,loft.level(x(u),y(v))+h*.76)
      }
    }
    bossPlating(stage,paint,rail)
    const [offset,v,rx,ry]=BOSS_FOCI[stage]
    const kind=stage===5||stage===10?'iris':stage===8||stage===9?'crystal':'reactor'
    const grow=stage===10 ? .91:stage===15?1.71:1.18
    loft.lens(x(50+100*offset),y(v*100),288*rx*ax*grow,288*ry*ay*grow,
      stage===10?3:radial?14:10,paint[2],stage===10?0x8c1425:paint[1],kind,offset>0)
  }
  return loft.build()
}
