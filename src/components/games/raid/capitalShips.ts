import { Yard } from './capitalYard'
import { Tile, alloy, gunmetal, rim } from './flightMetal'

// Crimson Bastion, Ashen Ark, Eclipse Dreadnought. A broad forward gun
// deck and split engines are the shared architecture of the carriers.
export function carrier(stage:1|7|13) {
  const bastion=stage===1,ark=stage===7
  const m=bastion ? new Yard(0xd01e36,0xf9aa33,0xff741b,0x482334)
    : ark ? new Yard(0xe1e3dc,0xd6a345,0xffbc43,0x384455)
    : new Yard(0x46436c,0xefa949,0xff1f59,0x22203c)
  m.shell([[112,0,18,-12,22],[83,0,41,-27,33],[29,0,62,-39,36],
    [-37,0,67,-31,29],[-78,0,50,-23,22],[-96,0,32,-12,12]],m.dark,gunmetal,Tile.Door)
  m.shell([[125,0,6,12,28],[93,0,19,11,47],[50,0,34,14,54],
    [-8,0,38,13,46],[-45,0,22,14,36],[-72,0,6,9,23]])
  m.drive(0,127,-4,20)
  m.lens(0,43,55,ark?15:18,ark?1.42:1.19,ark?8:bastion?24:6)
  m.bay(0,83,50,9,12,Tile.Console)
  m.bay(0,-12,46,16,16,Tile.Avionics)
  m.pair(()=>{
    m.shell([[83,38,9,5,28],[31,48,16,4,38],[-18,47,19,0,37],
      [-54,36,12,0,27],[-75,19,6,6,20]],m.hull,alloy,Tile.Spar)
    m.shell([[77,48,18,-15,11],[41,71,36,-23,15],[-24,71,30,-19,13],[-58,51,14,-11,10]],gunmetal,m.dark)
    m.bay(43,4,37,11,16)
    if(bastion){
      // Split red pauldrons over two exposed inset hangars.
      m.shell([[90,44,7,0,16],[60,68,20,-6,24],[29,99,26,-14,30],
        [-11,112,20,-16,26],[-51,103,16,-14,19],[-88,79,2,-7,4]])
      m.shell([[58,58,6,-17,11],[31,73,17,-29,15],
        [-27,75,13,-27,14],[-69,60,5,-15,6]],m.dark,gunmetal,Tile.Walkway)
      m.lens(74,-23,15,10)
      m.drive(69,80,-7,17)
      m.shell([[56,66,7,0,26],[21,85,9,5,32],[-12,93,7,2,24],
        [-38,94,1,0,11]],gunmetal,alloy,Tile.Spar)
      m.bay(106,12,29,12,12)
    }else if(ark){
      // Twin white nacelles with high outer stabilizers and hooked tips.
      m.shell([[110,66,18,-15,23],[74,63,32,-28,40],[22,72,34,-27,37],
        [-14,92,23,-19,22],[-49,101,10,-6,9],[-76,89,2,5,8]])
      m.drive(66,131,0,23)
      m.shell([[119,84,4,9,55],[92,84,8,6,63],[53,89,8,7,42],[10,96,2,9,22]],
        alloy,m.trim,Tile.Fin)
      m.lens(65,67,43,12,1.67)
      m.bay(73,21,38,12,16,Tile.Grille)
      m.shell([[57,89,9,-15,3],[24,110,18,-9,9],[-8,125,10,-1,13],[-24,133,2,6,9]])
    }else{
      // Twin cylindrical hangars inside a bronze crescent.
      m.shell([[91,70,11,-14,22],[58,75,27,-30,33],[3,78,31,-34,34],
        [-48,77,24,-27,25],[-80,68,11,-11,9]],m.dark,alloy,Tile.Walkway)
      m.drive(71,112,1,23)
      m.shell([[124,57,1,23,31],[82,58,10,7,48],[48,49,8,8,42],
        [12,52,4,11,28]],m.hull,m.trim,Tile.Fin)
      m.lens(74,54,35,19)
      m.bay(79,-7,34,22,32,Tile.Slats)
      m.lens(116,-24,25,9,1.21)
      m.shell([[110,89,2,12,22],[76,107,11,-3,30],[23,121,16,-13,28],
        [-32,116,16,-20,24],[-71,96,11,-13,20],[-100,60,1,-3,8]],m.trim,alloy)
      m.shell([[54,91,8,-14,7],[20,108,17,-24,11],[-37,98,18,-23,7],[-64,80,7,-12,5]])
    }
  })
  m.level=-1
  m.shell([[95,0,12,2,26],[40,0,31,16,47],[-29,0,33,13,46],
    [-71,0,16,6,34],[-93,0,7,3,15]],m.hull,alloy,Tile.Door)
  m.bay(0,8,47,16,24,Tile.Recess)
  m.pair(()=>m.shell([[72,36,10,4,18],[19,54,18,9,39],[-38,50,16,9,34],[-78,32,7,6,20]],
    m.dark,m.trim,Tile.Grille))
  return m
}

// Verdant Reaper and Scythe Regent. Crescents swept forward in X/Y
// twist from high shoulders down past the ventral plane.
export function reaper(regent:boolean){
  const m=regent ? new Yard(0x882058,0xf1b8d8,0xfc1767,0x302036)
    : new Yard(0x31893c,0xadd454,0x9aff25,0x1d3d39)
  m.shell([[126,0,9,-6,14],[79,0,32,-20,41],[33,0,49,-28,38],
    [-12,0,40,-25,31],[-49,0,21,-12,19],[-70,0,3,-5,9]])
  m.drive(0,126,2,17)
  m.shell([[101,0,6,11,33],[60,0,24,18,52],[26,0,22,14,51],
    [-6,0,13,12,38],[-30,0,2,5,30]],regent?alloy:m.hull,m.trim)
  m.lens(0,regent?52:41,53,15,1.35,regent?4:16)
  m.pair(()=>{
    m.shell([[100,38,7,-6,21],[72,56,23,-14,29],[38,71,38,-23,24],
      [0,76,21,-9,17],[-15,64,9,-6,8]],m.dark,gunmetal,Tile.Slats)
    m.shell([[78,36,9,5,18],[32,44,16,-6,33],[-38,42,15,-14,29],
      [-69,39,8,-8,12],[regent?-123:-95,33,1,-1,7]],regent?m.hull:gunmetal,alloy)
    m.bay(43,1,32,11,17)
    m.shell([[66,51,6,2,25],[33,70,13,5,30],[1,84,5,1,21]],gunmetal,alloy,Tile.Slats)
    m.shell([[119,regent?70:37,1,4,11],[84,79,13,1,28],
      [45,101,22,-7,39],[3,112,21,-19,28],[-51,103,18,-28,24],
      [-85,89,11,-24,6],[-132,regent?49:73,1,-21,-15]])
    m.shell([[76,88,4,4,14],[42,119,12,-7,21],[0,130,11,-14,15],
      [-58,117,7,-23,2],[-97,regent?87:90,1,-19,-11]],regent?rim:alloy,m.dark,Tile.Spar)
    if(regent){
      m.shell([[78,79,7,9,22],[36,84,17,1,40],[-20,77,11,-16,23],[-66,59,1,-25,-19]])
      m.lens(84,34,41,10,1.5)
    }else{
      m.lens(101,41,40,11)
      m.drive(59,93,1,18)
    }
    m.level=-1
    m.shell([[72,45,7,4,12],[32,69,19,4,30],[5,87,15,1,32],
      [-43,97,12,9,36],[-94,86,1,7,19]],m.dark,m.trim)
    m.level=1
  })
  m.level=-1
  m.shell([[85,0,9,0,22],[27,0,24,11,41],[-24,0,19,4,36],[-60,0,3,6,14]])
  m.bay(0,22,41,12,16)
  return m
}

// Tidal Razor. A manta with a raised prow, overlapping hydrofoils and
// paired observation blisters over the leading edge of the wing root.
export function razor(){
  const m=new Yard(0x277588,0x9cdbe4,0x27edff,0x1b334b)
  m.shell([[123,0,4,1,17],[83,0,24,-9,34],[25,0,38,-28,43],
    [-48,0,23,-22,35],[-107,0,5,-11,8],[-133,0,1,-5,0]])
  m.shell([[112,0,2,5,25],[67,0,13,17,51],[21,0,18,26,53],[-27,0,4,17,31]],alloy,m.dark)
  m.bay(0,39,53,10,22,Tile.Slats)
  m.pair(()=>{
    m.shell([[97,45,2,-4,9],[62,61,33,-17,28],[19,71,43,-24,31],
      [-25,62,28,-21,28],[-61,48,9,-11,20],[-117,39,1,-16,-10]])
    m.drive(51,92,-1,16)
    m.shell([[57,80,12,3,15],[23,104,21,0,25],[-13,116,17,-6,20],
      [-50,122,9,-12,8],[-84,116,1,-7,1]],m.hull,rim)
    m.shell([[97,55,1,3,7],[75,79,13,-9,17],[42,110,16,-1,16],
      [6,136,2,4,11]],alloy,m.dark)
    m.shell([[57,40,13,4,22],[11,49,17,7,37],[-46,60,14,4,29],[-68,66,4,5,16]],alloy,m.trim)
    m.lens(69,47,33,19)
    m.level=-1
    m.shell([[70,43,10,3,15],[27,62,29,6,35],[-25,53,16,5,29],[-77,45,4,2,16]],
      m.dark,alloy,Tile.Door)
    m.bay(61,23,35,13,17)
    m.level=1
  })
  return m
}
