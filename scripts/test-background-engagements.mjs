import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Exercise the production paths with a virtual Canvas, recording the same
// transform sent through the live hull bridge and the atlas streak endpoints.
const read = (name) => readFileSync('src/components/games/raid/' + name + '.ts', 'utf8')
const source = read('flightEffects') + '\n' + read('fleetAction').replace(/^import [\s\S]*? from '.*?'\n/gm, '')
const js = ts.transpileModule(
  source +
    `
  const COMBAT_TILE={ionNeedle:1,hotBolt:2,fireImpact:3,spark:4}, BOSS_FX={aim:7}
  const getRaidCombatFrame=tile=>tile, getRaidExplosionFrame=()=>null
  const drawBossFx=ctx=>ctx.decals++
  const drawRaidCombatTexture=(ctx,tile,x,y,w,h,angle)=>ctx.traces.push({tile,x,y,angle})
  const drawLiveHull=(ctx,key,x,y,size,bank,alpha,side,id)=>{
    ctx.ships.set(id,{x:ctx.x+x,y:ctx.y+y,angle:ctx.angle,size})
  }
`,
  { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } },
).outputText
const { drawSectorAction, drawDistantBattle, drawResponse } = await import(
  'data:text/javascript;base64,' + Buffer.from(js).toString('base64')
)
const ctx = {
  x: 0,
  y: 0,
  angle: 0,
  globalAlpha: 1,
  stack: [],
  ships: new Map(),
  traces: [],
  decals: 0,
  save() {
    this.stack.push([this.x, this.y, this.angle, this.globalAlpha])
  },
  restore() {
    ;[this.x, this.y, this.angle, this.globalAlpha] = this.stack.pop()
  },
  translate(x, y) {
    this.x += x
    this.y += y
  },
  rotate(a) {
    this.angle += a
  },
  scale() {},
  beginPath() {},
  moveTo() {},
  lineTo() {},
  arc() {},
  stroke() {},
}
function check(duel, station) {
  assert.equal(ctx.stack.length, 0)
  const ships = [...ctx.ships].filter(([id]) => id.startsWith(duel ? 'fx:distant-battle-' : 'story:screen'))
  assert.equal(ships.length, duel ? 2 : 12)
  for (const [id, ship] of ships) {
    const i = Number(id.slice('story:screen'.length))
    const target = duel
      ? ships.find(([, s]) => s !== ship)[1]
      : ctx.ships.get(station && i >= 6 ? 'story:spire' : 'story:screen' + ((i + 6) % 12))
    const dx = target.x - ship.x,
      dy = target.y - ship.y
    const dot = (duel ? -1 : 1) * (Math.sin(ship.angle) * dx - Math.cos(ship.angle) * dy)
    assert(dot / Math.hypot(dx, dy) > 0.999999, id + ' faces away from its target')
  }
  for (const bolt of ctx.traces) {
    assert(
      ships.some(([, ship]) => {
        const dx = bolt.x - ship.x,
          dy = bolt.y - ship.y
        const c = Math.cos(bolt.angle),
          s = Math.sin(bolt.angle)
        return (
          Math.abs(dx * s - dy * c) < 1e-5 &&
          dx * c + dy * s >= ship.size * 0.449 &&
          (duel ? -1 : 1) * (Math.sin(ship.angle) * c - Math.cos(ship.angle) * s) > 0.999999
        )
      }),
      'A tracer left the wrong side of a ship',
    )
  }
  ctx.ships.clear()
  ctx.traces.length = 0
}
for (const [w, h, side] of [
  [393, 852, false],
  [390, 844, true],
  [720, 960, false],
  [768, 1024, true],
]) {
  for (const stage of [1, 2, 3, 4, 6, 7, 8, 9, 14, 15]) {
    for (const elapsed of [3.6, 9, 15, 20.9]) {
      drawSectorAction(ctx, w, h, side, stage, (stage === 1 ? 26 : stage % 2 ? 22 : 27) + elapsed, false)
      check(false, stage % 3 === 0)
    }
  }
  for (const phase of [0.1, 0.27, 0.48, 0.69, 0.81]) {
    drawDistantBattle(ctx, w, h, side, phase)
    check(true, false)
  }
  // An older co-op host may still supply scorch data.
  for (const props of [{ isBoss: true }, { isMiniBoss: true }, { bossKind: 'orb' }]) {
    drawResponse(ctx, [{ ...props, hp: 100, x: 55, y: 27, scorch: 0.69, scarX: 3, scarY: -4 }], w, h, false)
    assert.equal(ctx.decals, 0)
    assert.equal(ctx.traces.length, 0)
  }
}
console.log('Background engagements: headings, fire origins and legacy boss marks passed on phone and tablet layouts.')
