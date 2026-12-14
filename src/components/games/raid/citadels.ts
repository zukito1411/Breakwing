import { Yard } from './capitalYard'
import { Tile, alloy, gunmetal } from './flightMetal'

// Cinder Gate has wide-set armored piers. Null Cathedral draws its
// piers inboard and raises a flying buttress outside each spire.
export function fortress(cathedral:boolean){
  const m=cathedral? new Yard(0xc7c0ce,0xeabc68,0xf035ce,0x363755)
    : new Yard(0xd65925,0xf6a962,0xff4815,0x402b2c)
  const pier=cathedral?75:99,inner=cathedral?27:46
  m.shell([[76,0,30,-17,31],[48,0,64,-32,37],[-4,0,80,-31,29],
    [-56,0,55,-22,23],[-82,0,19,-11,23]],m.dark,gunmetal,Tile.Walkway)
  m.shell([[cathedral?135:87,0,5,5,24],[69,0,19,9,47],[30,0,25,13,58],
    [-17,0,23,13,48],[-54,0,16,9,27],[-86,0,8,10,19]])
  m.drive(0,87,-2,17)
  if(cathedral){
    m.lens(0,24,59,14,1.91,8)
    m.shell([[89,0,2,11,63],[65,0,9,28,77],[44,0,7,26,49]],m.dark,m.trim,Tile.Spar)
  }else{
    m.bay(0,27,58,16,21,Tile.Recess)
    m.lens(0,-20,46,13)
    m.lens(0,-80,22,10)
  }
  m.pair(()=>{
    m.shell([[60,pier-19,14,-12,16],[27,pier-23,34,-22,21],
      [-38,pier-29,42,-19,16],[-68,pier-19,11,-7,6]],gunmetal,m.dark)
    m.shell([[90,pier,19,-13,24],[59,pier,25,-32,33],[-42,pier,23,-28,33],
      [-79,pier,17,-15,29],[-99,pier,12,-10,13]])
    m.drive(pier,114,0,22)
    m.shell([[90,pier,8,10,31],[57,pier,16,21,46],[-21,pier,16,20,46],
      [-48,pier,9,15,29]],m.dark,alloy,Tile.Grille)
    m.lens(pier,54,47,10,1.45)
    m.bay(pier,2,46,10,20,Tile.Slats)
    m.shell([[39,inner,9,6,23],[8,inner,15,-7,38],
      [-70,inner,14,-11,30],[-94,inner,9,-7,15]],cathedral?alloy:m.hull,m.trim)
    m.bay(inner,-29,34,10,16)
    if(cathedral){
      m.shell([[123,pier,2,6,29],[80,pier,12,9,41],[44,pier,5,9,29]],m.hull,m.trim)
      m.shell([[52,pier,12,-4,9],[16,101,10,-13,18],[-33,114,13,-14,22],
        [-68,111,10,-7,20],[-108,96,1,9,15]],m.hull,alloy,Tile.Spar)
      m.lens(114,-32,22,8)
    }else{
      m.shell([[62,111,9,-2,21],[24,123,13,-9,27],[-22,123,12,-9,26],
        [-47,114,6,4,22]],alloy,m.dark,Tile.Slats)
      m.drive(48,69,-6,16)
    }
    m.level=-1
    m.shell([[87,pier,11,6,24],[43,pier,18,6,42],
      [-52,pier,16,3,39],[-86,pier,9,3,21]],m.dark,alloy,Tile.Door)
    m.bay(pier,-19,41,11,22,Tile.Engine)
    m.level=1
  })
  m.level=-1
  m.shell([[80,0,12,0,22],[31,0,28,5,49],[-26,0,22,12,42],[-79,0,8,3,15]])
  m.bay(0,18,49,15,22)
  return m
}

// Triarch Hydra. The three bows have independent bridges, inclined necks,
// and drive bells. The outer bows sit above the long center prong.
export function hydra(){
  const m=new Yard(0x703694,0xf7bc62,0xf164ff,0x2d2047)
  m.shell([[98,0,24,-18,15],[56,0,74,-28,27],[16,0,96,-25,21],
    [-15,0,61,-15,17],[-36,0,32,-12,15]],m.dark,gunmetal,Tile.Slats)
  function prow(x:number,y:number,z:number){
    m.shell([[y+191,x,9,z-6,z+26],[y+139,x,29,z-24,z+44],
      [y+82,x,23,z-29,z+31],[y+41,x,31,z-24,z+37],
      [y+7,x,20,z-10,z+28],[y-24,x,8,z-5,z+12]])
    m.shell([[y+171,x,2,z+5,z+36],[y+134,x,17,z+17,z+57],
      [y+99,x,13,z+10,z+48],[y+82,x,4,z+7,z+20]],m.dark,m.trim,Tile.Spar)
    m.bay(x,y+131,z+56,10,13)
    m.lens(x,y+43,z+37,15,1.36,8)
    m.drive(x,y+184,z,17)
    m.level=-1
    m.shell([[y+140,x,12,0-z,23-z],[y+85,x,16,6-z,38-z],
      [y+29,x,19,4-z,29-z],[y-9,x,7,1-z,14-z]],m.dark,alloy,Tile.Recess)
    m.level=1
  }
  prow(0,-91,0)
  m.pair(()=>{
    prow(80,-80,10)
    m.shell([[112,46,3,13,27],[75,75,15,6,40],[37,111,17,2,28],
      [-13,132,3,10,16]],m.hull,m.trim)
    m.shell([[84,36,7,8,18],[36,51,17,12,33],[-14,49,10,0,21],
      [-50,54,3,-6,6]],alloy,m.dark)
  })
  m.lens(0,47,58,10)
  return m
}
