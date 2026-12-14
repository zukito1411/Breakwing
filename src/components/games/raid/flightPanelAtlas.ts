import { CanvasTexture, SRGBColorSpace } from 'three'
import { Tile } from './flightMetal'

let paint: CanvasTexture | undefined
export function isFlightPaint(texture: unknown) {
  return !!paint && texture === paint
}

// Neutral maintenance markings, etched panel breaks and fasteners. This one
// mipmapped sheet is shared by every livery, including the Pixi scenery pass.
// Tiles are projected on individual panels along the part's local axes.
export function flightPaint() {
  if (paint) return paint
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fff'
  c.fillRect(0, 0, 2048, 2048)
  function box(x: number, y: number, w: number, h: number, fill = '#536071') {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  function cut(coords: number[], width = 4) {
    c.beginPath()
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
    c.lineJoin = 'round'
    c.lineWidth = width + 4
    c.strokeStyle = '#fff'
    c.stroke()
    c.lineWidth = width
    c.strokeStyle = '#515869'
    c.stroke()
  }
  function bolts(x: number, y: number, dx: number, dy: number, count: number) {
    for (let i = 0; i < count; i++, x += dx, y += dy) {
      box(x - 3, y - 3, 8, 8, '#606a72')
      box(x - 2, y - 2, 4, 4, '#c3cbd3')
    }
  }
  function hatch(x: number, y: number, w: number, h: number) {
    box(x + 12, y + 1, w - 24, h - 2, '#dbe0e6')
    cut([
      x + 12,
      y,
      x + w - 12,
      y,
      x + w,
      y + 12,
      x + w,
      y + h - 12,
      x + w - 12,
      y + h,
      x + 12,
      y + h,
      x,
      y + h - 12,
      x,
      y + 12,
      x + 12,
      y,
    ])
    box(x + 14, y + h * 0.35, 9, h * 0.3)
    box(x + w - 22, y + h * 0.35, 9, h * 0.3)
  }
  // A fixed seed gives the same brushed grain after cache eviction and
  // leaves the simulation random stream untouched.
  let seed = 709
  const grain = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  for (let tile = 0; tile < 16; tile++) {
    c.setTransform(1, 0, 0, 1, (tile % 4) * 512, Math.floor(tile / 4) * 512)
    const enamel = c.createLinearGradient(0, 0, 65, 462)
    enamel.addColorStop(0, '#a3afbf')
    enamel.addColorStop(0.21, '#f4f8fa')
    enamel.addColorStop(0.41, '#fff')
    enamel.addColorStop(0.8, '#c3cbd2')
    enamel.addColorStop(1, '#e6e9ec')
    c.fillStyle = enamel
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 360; i++) {
      const x = grain() * 400,
        y = grain() * 512
      box(x, y, grain() * 100 + 5, grain() * 1.5, grain() > 0.5 ? '#ffffff44' : '#1827351a')
    }
    for (const vertical of [true, false]) {
      const edge = c.createLinearGradient(0, 0, vertical ? 0 : 512, vertical ? 512 : 0)
      for (const [t, color] of [
        [0, '#122537cc'],
        [0.029, '#122537bb'],
        [0.035, '#ffffffed'],
        [0.042, '#ffffff66'],
        [0.093, '#18243000'],
        [0.9, '#19273300'],
        [0.958, '#19273354'],
        [0.966, '#ffffffa1'],
        [0.971, '#122537aa'],
        [1, '#122537aa'],
      ] as const)
        edge.addColorStop(t, color)
      c.fillStyle = edge
      c.fillRect(0, 0, 512, 512)
    }
    if (tile === Tile.Bare) continue
    if (tile !== Tile.Thin && tile !== Tile.Band) {
      cut([0, 36, 512, 36], 3)
      cut([0, 476, 512, 476], 3)
      bolts(56, 50, 80, 0, 6)
      bolts(56, 461, 80, 0, 6)
    }
    switch (tile) {
      case Tile.Armor:
        cut([138, 0, 138, 103, 196, 166, 196, 346, 138, 409, 138, 512])
        cut([386, 0, 386, 178, 362, 202, 362, 310, 386, 334, 386, 512])
        hatch(258, 62, 92, 54)
        hatch(258, 396, 92, 54)
        break
      case Tile.Door:
        hatch(66, 78, 378, 356)
        cut([193, 79, 193, 433])
        box(348, 215, 65, 83)
        box(359, 223, 42, 65, '#a2acb8')
        bolts(177, 120, 0, 54, 6)
        break
      case Tile.Grille:
      case Tile.Slats:
        box(49, 69, 414, 374, '#202533')
        for (let i = 0; i < 9; i++) {
          const x = 60 + 44 * i
          box(x, 82, 22, 348, '#515966')
          box(x, 82, 10, 348, '#c5d0d8')
          box(x, 82, 4, 348, '#fff')
        }
        if (tile === Tile.Grille) {
          box(48, 229, 416, 51, '#3d4754')
          box(48, 239, 416, 28, '#9faab5')
          bolts(65, 251, 47, 0, 9)
        }
        break
      case Tile.Spar:
      case Tile.Flap:
        cut([0, 332, 331, 332, 406, 260, 512, 260])
        cut([0, 346, 337, 346, 412, 274, 512, 274], 2)
        cut([112, 0, 112, 332, 112, 512])
        if (tile === Tile.Spar) {
          hatch(155, 85, 118, 112)
          for (let x = 434; x < 480; x += 14) box(x, 54, 7, 92)
        } else {
          box(122, 363, 306, 60, '#ced3d7')
          bolts(157, 396, 36, 0, 7)
        }
        break
      case Tile.Fin:
        cut([0, 326, 218, 326, 270, 268, 512, 268])
        cut([88, 0, 88, 512])
        box(267, 307, 118, 19)
        box(267, 345, 81, 9)
        break
      case Tile.Console:
        hatch(77, 70, 338, 372)
        for (let i = 0; i < 4; i++) box(146 + i * 47, 118, 20, 276)
        bolts(364, 131, 0, 50, 6)
        break
      case Tile.Engine:
        cut([0, 126, 512, 126])
        cut([0, 386, 512, 386])
        box(54, 166, 404, 182, '#48505b')
        for (let i = 0; i < 7; i++) box(76 + i * 52, 180, 22, 153, '#a9b4c0')
        break
      case Tile.Walkway:
        for (let x = 62; x < 485; x += 54) cut([x, 42, x, 466], 8)
        break
      case Tile.Band:
        box(0, 0, 512, 71, '#505864')
        box(0, 435, 512, 77, '#505864')
        box(55, 0, 18, 512)
        box(112, 0, 9, 512)
        break
      case Tile.Recess:
        cut([0, 120, 284, 120, 364, 184, 512, 184], 7)
        cut([0, 392, 284, 392, 364, 328, 512, 328], 7)
        box(60, 212, 185, 88)
        box(60, 218, 161, 52, '#b4bec7')
        break
      case Tile.Chevron:
        for (let x = -40; x < 500; x += 106) cut([x, 34, x + 70, 256, x, 478], 46)
        break
      case Tile.Thin:
        cut([130, 0, 130, 512], 6)
        cut([390, 0, 390, 512], 6)
        break
      case Tile.Shield:
        cut([0, 92, 331, 92, 410, 165, 512, 165])
        cut([0, 420, 331, 420, 410, 347, 512, 347])
        cut([250, 92, 250, 420])
        bolts(268, 125, 0, 52, 6)
        break
    }
  }
  paint = new CanvasTexture(canvas)
  paint.flipY = false
  paint.colorSpace = SRGBColorSpace
  return paint
}
