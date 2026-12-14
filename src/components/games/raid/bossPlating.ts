import type { Station, Style } from './hullLoft'

export type HullPalette = [shell:number, rim:number, core:number]
export type Rail = (path:Station[],paint:HullPalette,style:Style,mirror?:boolean,steps?:number)=>void

// All paths use the boss painting's coordinates, in percent. The width
// and rise remain in hull units. Nothing here runs in the animation loop.
const carbon=0x233345, titanium=0x9eb4c7
export function bossPlating(stage:number, paint:HullPalette, rail:Rail) {
  const [shell,rim,core]=paint
  const dark:HullPalette=[carbon,rim,core]
  const silver:HullPalette=[titanium,shell,core]
  const plate=(path:Station[],colors=dark)=>rail(path,colors,'plate',true,3)
  const vane=(path:Station[],colors=paint)=>rail(path,colors,'blade',true,3)
  const crest=(path:Station[])=>rail(path,paint,'crest',true,3)
  // Split the ring into independent raised segments. The breaks expose
  // the original conduits and leave the center of the lens visible.
  function corona(count:number,radius:number,width:number,rise:number,phase:number,style:Style,colors:HullPalette) {
    const pitch=Math.PI*2/count
    for(let n=0;n<count;n++){
      const arc:Station[]=[]
      for(const [t,k] of [[.06,.38],[.25,.94],[.68,1],[.94,.32]]){
        const theta=(n+t+phase)*pitch
        arc.push([50+radius*Math.cos(theta),50+radius*Math.sin(theta),k*width,k*rise])
      }
      rail(arc,colors,style,false,2)
    }
  }

  switch(stage) {
    case 1: // Bastion: castellated shoulders and a split armored prow.
      plate([[64,30,3,6],[74,39,15,22],[80,49,16,25],[81,64,12,15],[77,72,2,4]])
      vane([[50,57,1,4],[56,61,10,12],[65,68,11,16],[68,78,2,5]],silver)
      plate([[52,15,2,5],[57,25,7,17],[58,36,6,15],[54,45,1,3]])
      break
    case 2: // Orrery: two interlocking orbits.
      corona(8,19,7,16,0,'plate',dark)
      corona(4,32,5,11,.25,'blade',paint)
      break
    case 3: // Reaper: articulated scythes and a serrated inner jaw.
      vane([[61,25,2,6],[73,31,11,15],[80,40,12,21],[77,53,1,4]],dark)
      vane([[82,43,3,4],[85,58,9,14],[82,72,7,17],[72,82,.45,4]],silver)
      for(let i=0;i<3;i++)crest([[54,35+i*9,2,4],[60,40+i*9,7,14],[64,50+i*8,1,4]])
      break
    case 4: // Razor: swept fins fan out behind the two cyan lenses.
      for(let i=0;i<3;i++)vane([[54,31+i*11,1,4],[62,41+i*10,9,16],[72,48+i*10,10,18],[82-i*5,57+i*11,1,6]],
        i===1?dark:silver)
      plate([[51,12,1,3],[54,29,5,12],[54,50,7,17],[51,77,1,4]])
      break
    case 5: // Squid mantle: overlapping fins and luminous gill ridges.
      crest([[53,34,1,4],[61,26,5,12],[67,16,6,15],[69,6,.6,4]])
      for(let i=0;i<3;i++)crest([[56,34+i*5,1,3],[63,33+i*5,4,10],[71,27+i*7,6,14],[79,19+i*8,.35,3]])
      crest([[53,42,.5,3],[57,48,5,11],[55,55,4,12],[51,63,.35,2]])
      break
    case 6: // Cinder Gate: heat shields, exhaust stacks and girder braces.
      plate([[62,22,3,4],[68,30,10,17],[69,52,13,20],[67,69,7,13],[62,74,2,5]],paint)
      for(let i=0;i<3;i++)plate([[69,31+i*12,1,3],[79,34+i*12,8,18],[90,38+i*12,6,14],[94,44+i*12,1,4]])
      break
    case 7: // Ark: swept ivory nacelles and folded tail surfaces.
      plate([[62,17,1,3],[60,29,7,13],[60,50,9,22],[56,68,1,4]])
      vane([[69,46,3,5],[75,36,10,20],[81,23,9,26],[82,9,.5,6]])
      vane([[53,46,2,6],[63,54,9,15],[76,60,10,18],[86,72,1,4]],silver)
      break
    case 8: // Sovereign: a crystalline star with eight split facets.
      corona(8,17,6,16,0,'blade',dark)
      for(let n=0;n<8;n++){
        const a=n*Math.PI/4,c=Math.cos(a),s=Math.sin(a)
        const ray:Station[]=[]
        for(const [r,w,h] of [[21,1,6],[29,11,16],[36,8,22],[45,.5,4]])
          ray.push([50+c*r,50+s*r,w,h])
        rail(ray,paint,'blade',false,2)
      }
      break
    case 9: // Regent: swept double talons and a high silver diadem.
      vane([[54,39,1,4],[61,27,9,17],[65,16,9,22],[63,7,.5,6]],silver)
      vane([[72,28,2,5],[80,40,8,13],[80,60,10,21],[70,76,6,17],[61,83,.4,4]],dark)
      vane([[56,44,1,4],[63,53,9,18],[64,66,7,18],[60,81,.4,3]])
      break
    case 10: // Guardian: crown spines and fluted folds along the hood.
      crest([[53,22,1,3],[60,16,6,12],[66,11,5,16],[68,6,.4,4]])
      for(let i=0;i<4;i++)crest([[60,25+i*6,1,4],[69,25+i*7,6,15],[79,29+i*7,7,16],[85-i*3,38+i*6,.5,3]])
      break
    case 11: // Hydra: one collar for each neck, with an exposed central throat.
      plate([[54,15,2,5],[63,23,10,17],[71,39,11,20],[74,61,2,4]])
      for(let i=0;i<3;i++)vane([[69,49+i*9,1,3],[78,53+i*9,7,12],[86,50+i*9,6,11],[89,45+i*9,.4,4]])
      rail([[50,21,2,4],[50,37,12,16],[50,53,12,20],[50,69,2,5]],dark,'plate',false)
      break
    case 12: // Cathedral: flying buttresses and twin gilded spires.
      vane([[55,46,2,4],[62,33,9,15],[65,19,5,21],[65,8,.4,3]])
      for(let i=0;i<3;i++)plate([[55,36+i*11,2,5],[64,40+i*10,5,13],[74,46+i*10,6,18],[79,53+i*10,1,5]],
        i===1?paint:dark)
      break
    case 13: // Eclipse: nested armored crescents around the bridge.
      plate([[65,16,1,4],[75,22,11,13],[80,39,14,20],[79,55,9,13],[73,63,2,4]])
      vane([[53,50,1,4],[65,61,12,20],[79,60,10,19],[90,49,.5,6]])
      vane([[54,25,1,3],[60,18,7,14],[66,11,8,19],[73,6,.6,4]],silver)
      break
    case 14: // Eventide: opposed swept vanes.
      corona(8,17,7,17,.5,'blade',dark)
      for(let n=0;n<8;n++){
        const ray:Station[]=[]
        for(const [t,r,w,h] of [[.14,22,1,3],[.30,29,8,14],[.52,36,9,19],[.9,42,.4,5]]){
          const a=(n+t)*Math.PI/4
          ray.push([50+r*Math.cos(a),50+r*Math.sin(a),w,h])
        }
        rail(ray,silver,'blade',false,2)
      }
      break
    case 15: // Mothership: tiered citadel and ruby heat vanes.
      corona(6,14,8,19,0,'plate',dark)
      corona(8,26,8,19,.5,'blade',[0xaa2437,rim,core])
      break
  }
}

// The five elite silhouettes retain their original eye sockets, limb roots
// and collision centers. Their shells grow in different directions.
export function elitePlating(index:number,paint:HullPalette,rail:Rail){
  const crest=(path:Station[])=>rail(path,paint,'crest',true,4)
  const barb=(path:Station[])=>rail(path,paint,'tine',true,4)
  switch(index){
    case 0: // Lance scarab
      crest([[51,54,1,4],[56,43,8,17],[59,30,9,18],[55,15,5,11],[51,6,.4,3]])
      for(let i=0;i<3;i++)barb([[54,44+i*9,1,4],[60,41+i*9,5,12],[67,33+i*9,4,14],[70,25+i*9,.4,3]])
      crest([[57,56,2,4],[61,68,7,16],[59,81,5,12],[55,90,.5,4]])
      break
    case 1: // Claw crab
      crest([[52,41,.5,3],[59,34,8,16],[68,28,11,21],[76,21,6,14],[77,15,.4,3]])
      crest([[57,51,2,3],[69,43,9,15],[80,45,10,15],[88,59,6,12],[86,72,.5,3]])
      barb([[61,44,1,3],[65,55,7,14],[63,63,5,11],[56,71,.5,2]])
      barb([[51,62,1,4],[55,70,6,14],[55,79,5,11],[51,89,.5,3]])
      break
    case 2: // Siege crab
      for(let i=0;i<3;i++)crest([[55,40+i*7,1,4],[65,33+i*8,8,16],[77,28+i*8,9,19],[88,31+i*8,5,12],[94,39+i*8,.45,3]])
      barb([[75,48,1,3],[84,54,9,21],[86,65,8,16],[78,78,.45,4]])
      break
    case 3: // Thorn spear
      crest([[53,56,1,4],[60,43,10,20],[63,28,6,14],[68,17,.45,5]])
      for(let i=0;i<4;i++)barb([[54,30+i*9,1,3],[61,40+i*9,6,13],[68,45+i*9,4,16],[73,59+i*9,.45,5]])
      rail([[50,8,.5,2],[50,22,7,17],[50,36,8,21],[50,46,1,3]],paint,'crest',false)
      break
    case 4: // Shield beetle
      for(let i=0;i<3;i++)crest([[55,50+i*6,2,4],[66,47+i*7,9,15],[80,40+i*8,10,18],[91,36+i*9,6,11],[96,38+i*9,.5,3]])
      crest([[52,38,.5,2],[58,31,7,13],[68,26,9,16],[78,22,.5,4]])
      break
  }
}
