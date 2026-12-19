import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { resolve } from 'node:path'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'squadOrders',
      'enemyTactics',
      'cruiseEncounters',
      'sortie',
      'stageEncounters',
      'flightText',
      'campaignContact',
    ]
      .map((name) => 'export * from "./' + name + '"')
      .join('\n'),
    resolveDir: resolve('src/components/games/raid'),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
})
const {
  SquadOrders,
  EnemyTactics,
  Sortie,
  beginCruiseEliteAttack,
  advanceRaidFighterFire,
  advanceRaidFighterY,
  LEGACY_FIGHTER_COUNT: first,
  FIGHTER_FIRE_WARNING,
  recordMark,
  precisionDodge,
  tickPilotFx,
  damageSource,
  flightBrief,
  flightText,
  campaignContact,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const craft = (id, extra = {}) => ({
  id,
  trainSlot: id % 2,
  x: 32,
  originX: 32,
  y: 22,
  vy: 17,
  phase: 0,
  hp: 100,
  maxHp: 100,
  squadId: 12,
  variant: first + 1,
  fireCooldown: 0.02,
  ...extra,
})
const p1 = { x: 17, y: 86, hp: 8, shield: 4 },
  p2 = { x: 76, y: 82, hp: 4, shield: 7 }
const pilots = [p1, p2]
{
  const orders = new SquadOrders()
  const hurt = craft(2, { hp: 51 })
  const support = craft(3, { variant: first + 4 })
  const step = () => orders.update([hurt, support], [], pilots, 4, 1, 0.1)
  step()
  assert.equal(support.repairTarget, hurt.id)
  const partial = hurt.hp
  support.hp = 0
  step()
  assert.equal(support.repairTarget, undefined)
  assert.equal(hurt.hp, partial)
}
{
  const orders = new SquadOrders(),
    tactics = new EnemyTactics()
  const hurt = craft(2, { hp: 22 }),
    wing = craft(3),
    sensor = craft(8, { variant: first + 4 }),
    dead = craft(4, { hp: 0 })
  const flight = [hurt, wing, sensor, dead]
  const step = (dt) => orders.update(flight, [], pilots, 4, 1, dt)
  assert.equal(step(0.01), hurt)
  assert.equal(hurt.retreating, true)
  assert.notEqual(hurt.wingPilot, wing.wingPilot)
  assert.equal(sensor.repairTarget, hurt.id)
  tactics.update(flight, 0.01, 4, 1, p1)
  assert(advanceRaidFighterY(hurt, p1, 0.1) < hurt.y)
  assert.equal(hurt.tacticX, hurt.orderX)
  for (const e of [sensor, hurt]) {
    advanceRaidFighterFire(e, p1, 0.1, 1, 30, () => assert.fail('fired through hold'))
    assert(e.fireCooldown >= FIGHTER_FIRE_WARNING)
  }
  for (let i = 0; i < 180; i++) assert.equal(step(1 / 60), undefined)
  assert(Math.abs(hurt.hp - 37.2) < 0.0001)
  assert.equal(dead.hp, 0)
  assert(!hurt.retreating && !sensor.repairTarget)
  wing.hp = 15
  assert.equal(step(0.01), undefined)
  assert(wing.retreating)
  orders.update([], [], pilots, 4, 1, 1)
  assert.equal(orders.update([wing], [], pilots, 5, 1, 0.1), wing)
}
{
  const orders = new SquadOrders()
  const rock = { id: 5, x: 36, y: 29, hp: 100, radius: 4 }
  const fighter = craft(1),
    ram = craft(4, { variant: first + 3, hp: 5 }),
    scout = craft(7, { variant: first, hp: 12 })
  const lane = craft(10, { cruiseManeuver: 'crossfire', hp: 8, chargeLane: 28 })
  const step = (dt) => orders.update([fighter, ram, scout, lane], [rock], [p1], 2, 1, dt)
  assert.equal(step(0.01), undefined)
  assert.equal(fighter.orderX, rock.x)
  assert(fighter.orderHold && fighter.ambush > 1)
  for (const fixed of [scout, ram, lane]) assert.equal(fixed.orderX, undefined)
  rock.hp = 0
  step(0.1)
  assert(fighter.ambush <= 0.55 && fighter.orderHold)
  step(0.56)
  step(0.01)
  assert(!fighter.ambush && !fighter.orderHold)
  assert.equal(lane.chargeLane, 28)
}
{
  const orders = new SquadOrders(),
    pilot = { ...p1 }
  const commander = craft(3, { isMiniBoss: true, chargeLane: 52, chargeTimer: 1 }),
    wing = craft(2)
  const step = () => orders.update([commander, wing], [], [pilot], 4, 1, 0.72)
  step()
  pilot.x += 8
  step()
  pilot.x += 8
  step()
  assert(commander.leadBias > 0)
  wing.hp = 0
  step()
  assert.equal(commander.chargeLane, 52)
  assert.equal(commander.orderY, undefined)
  commander.chargeTimer = 0
  step()
  assert.equal(commander.orderY, 16)
  assert.equal(commander.leadBias, -4)
  assert.equal(commander.respondToLoss, true)
  for (const [miniBossKind, attack] of [
    ['stalker', 'flank'],
    ['lancer', 'crossfire'],
    ['brood', 'launch'],
  ]) {
    const changed = { ...commander, miniBossKind, miniBossAttackIndex: 2 }
    beginCruiseEliteAttack(changed, pilot, true)
    assert.equal(changed.miniBossAttack, attack)
    assert.equal(changed.respondToLoss, undefined)
    assert(changed.chargeTimer >= 0.9)
  }
}
{
  const journey = new Sortie()
  for (const stage of [1, 5, 10, 13, 15]) {
    journey.update(stage, 9, 0.1, true, pilots)
    assert.equal(journey.rescue.status, 'waiting')
  }
  journey.update(2, 7, 0.1, true, pilots)
  assert.equal(journey.rescue.status, 'waiting')
  journey.update(2, 8, 1, true, pilots)
  assert.equal(journey.rescue.status, 'sos')
  journey.update(2, 9, 1, false, pilots)
  assert.equal(journey.rescue.status, 'lost')
  journey.update(4, 8, 0.1, true, pilots)
  const rescuer = { ...p2, x: journey.rescue.x, y: journey.rescue.y }
  journey.update(4, 8.1, 0.1, true, [p1, rescuer])
  assert.equal(journey.rescue.status, 'aboard')
  assert.equal(journey.report.rescues, 1)
  assert.equal(p1.shield, 4)
  journey.update(5, 0.5, 0.1, true, pilots)
  assert.equal(journey.rescue.status, 'delivered')
  journey.update(5, 4, 4, true, pilots)
  journey.update(6, 1, 1, true, pilots)
  assert.deepEqual(
    pilots.map((p) => p.shield),
    [6, 8],
  )
  assert.equal(journey.report.assists, 1)
  assert.equal(journey.damage({ hp: 5 }, 18, 'blast', 1), 18)
  assert.equal(journey.report.blast, 4)
  assert.equal(damageSource('homing'), 'missile')
  assert.equal(damageSource('plasma'), 'energy')
  journey.reset()
  assert(Object.values(journey.report).every((v) => v === 0))
}
{
  precisionDodge(p1, { x: p1.x - 2, y: 72 })
  assert.equal(p1.dodgeSide, -1)
  tickPilotFx(p1, 0.6)
  assert.equal(p1.dodge, undefined)
  const enemy = craft(11, { radius: 5 })
  recordMark(enemy, { x: 122, y: 22 })
  assert(enemy.scorch > 0 && enemy.scarX <= 5)
  for (const props of [{ isBoss: true }, { isMiniBoss: true }, { bossKind: 'devil' }, { bossKind: 'orb' }]) {
    const boss = craft(15, { ...props, radius: 15 })
    for (let i = 0; i < 12; ++i) recordMark(boss, { x: 30 + i, y: 33 })
    for (const key of ['scorch', 'scarX', 'scarY']) assert.equal(boss[key], undefined)
  }
}
for (const locale of ['en', 'zh', 'ja', 'ko']) {
  const text = flightText(locale)
  assert(!('vibration' in text))
  assert(Object.values(text).every((value) => value?.length))
  for (let stage = 1; stage <= 15; stage++) {
    assert(flightBrief(locale, stage))
    assert(campaignContact(stage)?.assetPath)
  }
}
console.log(
  'Verified tactical orders, cover, repair, co-op, rescues, flight report, hit cues and 60 localized briefings.',
)
for (const hz of [30,60,120]) {
  for (const route of ['escort','shield','block']) {
    const journey = new Sortie()
    const stage = route === 'escort' ? 7 : 12
    const pilot = { x:24, y:24, hp:10, shield:0 }
    for (let frame=0; frame<3*hz && journey.rescue.status !== 'aboard'; frame++) {
      journey.update(stage,8+frame/hz,1/hz,true,[pilot])
      pilot.x = journey.rescue.relayed && route === 'shield' ? 24 : journey.rescue.x
      pilot.y = journey.rescue.y
    }
    assert.equal(journey.rescue.status,'aboard',route)
    if (route === 'escort') assert.ok(journey.rescue.escort >= 1.19)
    assert.equal(journey.consumeEscortBlock(stage),route==='block')
    assert.equal(journey.consumeEscortBlock(stage),false)
    journey.update(stage+1,.1,.1,true,[pilot])
    assert.equal(pilot.shield,route==='block' ? 0 : 2)
  }
}
