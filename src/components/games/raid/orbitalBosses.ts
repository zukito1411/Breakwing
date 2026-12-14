import { Yard } from './capitalYard'
import { Tile, alloy, gap, graphite, gunmetal, rim } from './flightMetal'

// The hubs, segmented rim and inward wall are separate from the eight
// rotating bays. The space between spokes is genuinely open in both views.
export function orrery(stage:2|8|14|15){
  const prism=stage===8, petals=stage===14, mirage=stage===15
  const m=prism ? new Yard(0xd3e7ef,0xf5b536,0x26efff,0x254761)
    : petals ? new Yard(0xafa5db,0xe4ba77,0xff2fc5,0x35234b)
    : mirage ? new Yard(0xd57c1a,0xffc950,0xff2069,0x622838)
    : new Yard(0x782cb2,0xc5aeef,0xd858ff,0x36264b)
  // Raised bridge with an annular recess round the power core.
  m.dial(0,0,[[28,46],[46,29],[52,18],[52,-11],[45,-26],[22,-43]],
    [m.hull,m.trim,[m.dark,Tile.Slats],gunmetal,m.dark],32)
  m.dial(0,0,[[25,51],[33,51],[38,45],[38,32],[33,27],[24,33]],
    [m.trim,alloy,[m.dark,Tile.Grille],graphite,gap],32,1,true)
  m.lens(0,0,55,prism?34:25,prism?1.25:1,prism?4:mirage?8:32)
  if(!prism){
    m.radial(mirage?12:8,()=>{
      m.shell([[53,0,3,15,21],[43,0,6,16,38],[32,0,4,24,45]],
        petals?m.hull:m.dark,m.trim,Tile.Spar)
    })
  }
  m.level=-1
  m.dial(0,0,[[22,44],[28,41],[31,33],[42,22],[33,13]],
    [gunmetal,m.trim,m.hull,m.dark],24)
  m.lens(0,0,45,14)
  m.level=1
  if(mirage){
    // Golden double saucer, with a stepped underside, central moat and
    // raised hangar blocks wrapping the outer wall.
    m.dial(0,0,[[45,19],[71,30],[86,27],[100,24],[129,12],[132,3],
      [129,-13],[103,-20],[69,-31],[44,-29]],
      [m.dark,m.hull,m.trim,[m.hull,Tile.Armor],m.trim,[graphite,Tile.Slats],
        m.dark,[m.hull,Tile.Door],gunmetal,gap],48,1,true)
    m.level=-1
    m.dial(0,0,[[76,29],[83,34],[96,29],[99,19],[75,16]],
      [m.trim,m.hull,graphite,m.dark,gap],48,1,true)
    m.level=1
    m.radial(8,()=>{
      m.shell([[139,0,8,-6,12],[123,0,17,-14,22],[102,0,20,-19,41],
        [83,0,16,-21,43],[56,0,11,-15,32]],m.dark,m.trim,Tile.Door)
      m.lens(0,75,40,9)
      m.bay(0,55,33,10,11,Tile.Slats)
      m.level=-1
      m.shell([[123,0,7,5,19],[95,0,15,10,34],[48,0,8,7,30]],m.dark,m.hull)
      m.level=1
    })
    m.radial(8,()=>{
      m.shell([[130,3,7,-2,23],[105,0,12,1,37],[83,-8,7,6,34],[69,-14,2,9,27]])
      m.bay(0,105,37,8,9)
    },Math.PI/8)
  }else{
    if(!petals){
      const r=prism ? 80:108
      m.dial(0,0,[[r-6,9],[r+6,9],[r+10,5],[r+10,-8],[r+6,-12],[r-6,-12],[r-10,-6],[r-10,5]],
        [m.trim,alloy,[m.dark,Tile.Spar],gunmetal,m.hull,m.dark,graphite,alloy],48,1,true)
    }
    m.radial(8,i=>{
      m.shell([[98,0,18,-12,15],[77,0,19,-20,21],[54,0,14,-18,27],
        [26,0,13,-12,27]],m.dark,m.trim,Tile.Grille)
      if(prism){
        // Alternating facets tilt above and below the octagonal scaffold.
        const z=i%2?12:-8
        m.shell([[i%2?140:127,0,1,z,z+5],[98,0,28,z-22,z+23],
          [78,0,25,z-22,z+27],[53,0,2,z-6,z+10]],m.hull,alloy)
        m.lens(0,92,z+25,12,1.83,4)
        m.level=-1
        m.shell([[121,0,3,-z,-z+5],[84,0,17,4-z,32-z],
          [55,0,8,2-z,17-z]],m.dark,m.trim,Tile.Spar)
      }else if(petals){
        m.shell([[137,-17,1,16,22],[117,-11,14,3,26],[95,0,22,-13,25],
          [71,18,18,-14,24],[45,18,3,-6,17]],m.hull,rim)
        m.shell([[127,8,1,19,24],[100,17,9,8,38],[75,24,10,5,29],
          [62,22,2,9,24]],m.dark,m.trim,Tile.Spar)
        m.lens(15,92,36,7,1.48)
        m.level=-1
        m.shell([[122,-25,2,2,9],[109,-15,15,6,30],[84,4,24,3,35],
          [56,16,13,5,22],[44,9,1,5,11]],m.dark,m.hull,Tile.Door)
      }else{
        m.shell([[126,0,15,-12,14],[103,0,27,-25,25],[73,0,23,-23,26],
          [56,0,10,-10,15]])
        m.lens(0,76,27,12)
        m.level=-1
        m.shell([[122,0,10,5,18],[92,0,21,10,31],[58,0,7,7,24]],gunmetal,m.hull)
        m.bay(0,92,31,12,13,Tile.Engine)
      }
      m.level=1
    })
  }
  return m
}
