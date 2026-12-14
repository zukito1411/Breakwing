import { HullLoft, type ArmorProfile, type Station, type Style } from './hullLoft'
import { MOB_HULL_DESIGNS } from './mobHullDesigns'
import { BOSS_FOCI } from './bossHullDesigns'

// Coordinates in hundredths of each painting. The section widths are in
// flight units, so a narrow insect can have a taller crest than a wide crab.
type Palette=[shell:number, rim:number, core:number]
const steel=0xabc2da, pearl=0xdbeafb, gold=0xf4b441
const swarm:Palette[]=[
  [0xb11b49,0xff7b69,0xff1c68],[0x205e99,0x92cfff,0x26dfff],
  [0x8034a2,0xf593ff,0xef2dff],[0x138266,0xc0e779,0x3cffb4],
  [0x915025,0xffc66b,0xff8616],[0x19859b,0x78f8fa,0x29edff],
  [0x8b2884,0xee89fa,0xe632ff],[0x682954,0xff6946,0xff312e],
]
export const hunters:Palette[]=[
  [0x98203b,0xffac60,0xff0866],[0xa32b48,0xff8d48,0xff235a],[0x7f1434,0xff8978,0xff1978],
  [0x82213b,0xff8450,0xff3269],[0x991335,0xf6975c,0xff126e],
]
// Cheek and hinge armor below the crest. Each follows that hunter's own
// shoulder sockets, leaving the central eye and the tips of its limbs clear.
const hunterBraces:Station[][]=[
  [[60,22,2,3],[62,36,5,10],[61,49,6,11],[60,60,5,10],[56,69,2,3]],
  [[61,38,2,5],[69,47,9,14],[78,52,11,16],[85,56,8,9],[89,63,3,3]],
  [[58,47,2,4],[66,49,8,13],[77,54,9,16],[85,59,5,9],[90,66,2,3]],
  [[62,31,2,3],[63,44,5,11],[59,55,7,14],[58,66,5,9],[54,74,1,4]],
  [[59,43,2,3],[73,44,8,13],[80,51,10,13],[84,58,6,7],[85,65,2,3]],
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

type Capital = {
  paint:Palette; wing:Station[]; bow?:Station[]; radial?:number
  shoulder:ArmorProfile; spine?:ArmorProfile; outrigger?:Station[]
}
export const capitals:Record<number,Capital>={
  1:{paint:[0xbc2438,gold,0xff731a],shoulder:'slab',spine:'duct',
    wing:[[62,17,5,4],[71,28,15,19],[86,35,16,19],[91,47,10,11],[90,62,3,4]],
    outrigger:[[91,43,5,8],[93,50,8,15],[92,62,8,15],[88,70,4,4]],
    bow:[[51,66,1,3],[58,59,10,14],[62,43,12,17],[60,23,7,12],[56,13,.4,2]]},
  2:{paint:[0x8254b8,gold,0xbe3fff],radial:8,shoulder:'slab',
    wing:[[55,18,4,4],[63,10,11,17],[76,12,13,17],[88,28,4,5]]},
  3:{paint:[0x308148,0xc0ef70,0x83ff09],shoulder:'blade',spine:'duct',
    wing:[[72,15,.6,3],[84,27,14,18],[92,47,13,18],[90,69,9,14],[81,87,.4,6]],
    bow:[[53,12,.5,3],[59,28,8,13],[57,48,10,12],[50,60,.3,2]]},
  4:{paint:[0x2887a5,pearl,0x14faff],shoulder:'blade',spine:'slab',
    outrigger:[[68,51,2,3],[72,57,6,11],[73,67,7,10],[73,74,3,2]],
    wing:[[63,37,2,3],[77,42,10,14],[89,49,12,19],[94,61,8,10],[94,74,.3,1]],
    bow:[[50,10,.4,2],[59,21,10,16],[61,37,13,16],[54,48,7,11],[50,64,.4,1]]},
  5:{paint:[0x952e96,0xff8bda,0xe435ff],shoulder:'duct',spine:'blade',
    outrigger:[[63,15,1,2],[68,23,5,10],[69,31,6,11],[61,39,4,7],[57,44,1,2]],
    wing:[[58,17,.3,1],[68,25,7,10],[74,34,10,11],[67,41,6,8],[59,44,.3,1]],
    bow:[[50,9,.5,2],[56,19,7,10],[58,28,7,16],[53,35,.6,2]]},
  6:{paint:[0xbd582b,0xe6bea0,0xff3b12],shoulder:'duct',spine:'slab',
    wing:[[78,12,10,12],[83,20,16,22],[87,38,17,22],[88,58,15,12],[83,72,6,5]],
    outrigger:[[94,34,4,6],[95,41,7,16],[95,60,7,16],[93,66,4,9]],
    bow:[[54,23,1,2],[59,34,9,15],[63,45,12,18],[60,59,2,4]]},
  7:{paint:[0xc8cdd6,gold,0xffaf33],shoulder:'duct',spine:'blade',
    outrigger:[[75,26,4,5],[78,35,8,12],[78,45,9,13],[74,59,6,5]],
    wing:[[67,23,2,3],[77,35,11,17],[91,42,14,14],[95,51,7,11],[90,56,1,2]],
    bow:[[51,80,.6,3],[61,64,11,14],[65,46,14,19],[63,29,8,11],[57,23,.4,3]]},
  8:{paint:[0x96bbdb,gold,0x00dfff],radial:8,shoulder:'blade',
    wing:[[54,29,1,3],[59,26,7,12],[68,23,9,13],[77,18,1,5]]},
  9:{paint:[0x807c99,0xf42f81,0xff057c],shoulder:'duct',spine:'blade',
    wing:[[70,18,1,4],[84,31,13,18],[91,47,14,20],[87,65,7,17],[78,84,.4,3]],
    bow:[[52,14,.5,3],[61,25,11,16],[59,38,7,11],[51,55,.5,6]]},
  10:{paint:[0xbc1837,0xff9848,0xff6614],shoulder:'blade',spine:'slab',
    outrigger:[[85,34,2,3],[82,40,6,11],[73,47,7,14],[62,54,5,11],[55,58,2,3]],
    wing:[[58,21,1,2],[74,22,10,17],[87,30,9,17],[89,40,6,13],[85,50,.5,2]],
    bow:[[50,8,.7,2],[57,15,7,11],[60,21,6,13],[53,27,.4,3]]},
  11:{paint:[0x8037a2,gold,0xf835ef],shoulder:'slab',spine:'blade',
    outrigger:[[74,42,3,4],[78,48,8,16],[78,59,8,15],[78,69,4,4]],
    wing:[[57,29,1,4],[69,26,14,19],[83,33,16,21],[92,46,8,16],[97,64,.4,2]],
    bow:[[50,11,.4,1],[59,27,6,13],[61,44,7,17],[57,60,1,3]]},
  12:{paint:[0xbecde1,gold,0xfe1dcd],shoulder:'blade',spine:'duct',
    wing:[[74,11,4,4],[79,20,12,26],[80,42,11,22],[78,60,10,13],[72,73,2,3]],
    outrigger:[[86,16,3,4],[87,29,6,18],[87,53,7,16],[84,65,3,3]],
    bow:[[50,8,1,3],[59,22,8,14],[58,46,6,14],[57,68,1,4]]},
  13:{paint:[0x443860,gold,0xff1042],shoulder:'slab',spine:'duct',
    outrigger:[[72,38,3,2],[76,44,10,15],[77,52,10,15],[78,59,5,4]],
    wing:[[87,26,.4,2],[94,40,10,17],[93,60,13,17],[82,76,10,13],[73,86,.5,1]],
    bow:[[52,15,.5,3],[58,31,10,16],[60,50,9,17],[55,64,.4,2]]},
  14:{paint:[0xaba2cc,gold,0xff16cd],radial:8,shoulder:'blade',
    wing:[[56,34,1,4],[70,33,14,17],[85,25,11,15],[90,17,.5,2]]},
  15:{paint:[0xc8721d,0xffce55,0xff2852],radial:12,shoulder:'duct',
    wing:[[51,13,6,6],[57,12,11,16],[64,14,11,16],[69,18,6,6]]},
}

const special:Record<string,number>={abyssSquidHull:5,serpentGuardianHull:10,mirageMothershipHull:15}

export function sculptHostile(key:string,[ax,ay]:[number,number],deck:(x:number,y:number)=>number) {
  const loft=new HullLoft(deck)
  const x=(u:number)=>(u-50)*2.88*ax, y=(v:number)=>(50-v)*2.88*ay
  function rail(path:Station[],paint:Palette,style:Style,mirror=true,steps=4) {
    loft.sweep(path.map(([u,v,w,h,z])=>[x(u),y(v),w,h,z]),paint[0],paint[1],style,mirror,steps)
  }
  function armor(path:Station[],paint:Palette,style:ArmorProfile,mirror=true) {
    loft.armor(path.map(([u,v,w,h])=>[x(u),y(v),w,h]),paint,style,mirror)
  }
  const mob=MOB_HULL_DESIGNS[key]
  const fighter=fighters[key]
  if(mob?.shell) {
    const elite=key.startsWith('elite')
    const i=Number(key.slice(-1)), palette=(elite?hunters:swarm)[i]
    const [body,,glow]=palette
    const {eye:[cy,rx,ry],plates,sweep}=mob.shell
    const [back]=mob.forms
    const v=cy*100, span=back.rx*100, wide=elite&&(i===2||i===4)
    // Paired chitin scales wrap the shoulder and overlap like folded wings.
    // Height is sampled along each rib so that it grows out of that species.
    for(let j=0;j<plates;j++){
      const t=(j+.45)/plates
      const half=span*(.61+.37*Math.sin(t*Math.PI))
      const row=v-ry*100-(1-t)*(wide?14:22)
      const breadth=wide?12:plates===3?8:10
      const segment:Station[]=[[51,row+5,1,3],[50+half*.31,row+1,breadth*.81,10],
        [50+half*.68,row-sweep*10,breadth,12],[50+half*.91,row-10*sweep-6,breadth*.64,9],
        [50+half,row-17*sweep-8,.45,3]]
      if(elite)armor(segment,palette,j===0 && i!==3 ? 'duct' : i===2||i===0 ? 'slab' : 'blade')
      else rail(segment,palette,'scale',true,3)
    }
    const width=wide?33:i===7?21:17
    const claws:Station[]=[[55,v+5,.7,3],[52+width*.6,v+9,7,11],[51+width,v+19,6,12],
      [50+width*.88,v+29,4,9],[50+width*.58,v+(wide?35:40),.4,2]]
    if(elite)armor(claws,palette,i===4?'slab':'blade')
    else rail(claws,palette,'tine')
    if(wide)armor([[67,35,3,3],[74,39,8,12],[79,49,9,16],[80,58,8,11],[84,65,2,3]],
      palette,i===2?'duct':'slab')
    if(elite)armor(hunterBraces[i],palette,i===0||i===2 ? 'slab' : 'duct')
    loft.lens(0,y(v),rx*ax*342,ry*ay*308,11,glow,body,'eye')
    if(wide||elite&&i===1) {
      const [u,row]=wide ? [82,43] : [74,51]
      loft.lens(x(u),y(row),9,10,6,glow,palette[1],'port',true,loft.level(x(u),y(row))+(wide ? 6 : 13))
    }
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
    const stage=special[key]??Number(key.slice('commandHull'.length))
    const capital=capitals[stage]
    if(!capital)return
    const {paint,wing,bow,radial,shoulder,spine,outrigger}=capital
    if(radial) {
      // Stagger the turbine teeth while keeping each gap aligned with its bay.
      for(let n=0;n<radial;n++){
        const theta=2*Math.PI*n/radial
        const c=Math.cos(theta),s=Math.sin(theta)
        const lift=n%2 ? .74 : 1.13
        armor(wing.map(([u,v,w,h])=>[50+(u-50)*c-(v-50)*s,50+(u-50)*s+(v-50)*c,w,h*lift]),paint,
          stage===2 && n%2 ? 'duct' : shoulder,false)
        if(stage===8||stage===14) {
          const r=stage===8 ? 40 : 32
          armor([[50+15*s,50-15*c,4,4],[50+21*s,50-21*c,8,12],[50+r*s,50-r*c,3,3]],paint,
            stage===8 ? 'slab' : 'duct',false)
        }
      }
    } else {
      armor(wing,paint,shoulder)
      if(bow && spine)armor(bow,paint,spine)
      if(outrigger)armor(outrigger,paint,stage===5||stage===7?'slab':'duct')
      if(stage===6||stage===12||stage===13) {
        const [u,v,w,h]=wing[2]
        loft.lens(x(u),y(v),w*.55,w*.75,5,paint[2],paint[1],'port',true,loft.level(x(u),y(v))+h)
      }
    }
    const [offset,v,rx,ry]=BOSS_FOCI[stage]
    const kind=stage===5||stage===10?'eye':stage===8||stage===9?'prism':'reactor'
    const grow=stage===10 ? .91:stage===15?1.71:1.18
    loft.lens(x(50+100*offset),y(v*100),288*rx*ax*grow,288*ry*ay*grow,
      stage===10?3:radial?14:10,paint[2],stage===10?0x8c1425:paint[1],kind,offset>0)
  }
  return loft.build()
}
