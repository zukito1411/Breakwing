import assert from 'node:assert/strict'
import { build } from 'esbuild'

const bundle = await build({
  stdin: { resolveDir: process.cwd() + '/src/components/games/raid', contents: `
    export * from './flightSchool'
    export { creditPilot, teamScore } from './teamScore'
    export { weeklyBosses } from './sortieGoals'
    export { modelGuide } from './flightGuide'
    export { getInitialPlayer } from './state'
    export { BRIEFING_PICKUP_TYPES } from './constants'
    export { getRaidText } from '../../../i18n'
    export { createEmptyProgress, normalizeProgress, saveProgress, loadProgress,
      mergeProgressForSync, resetProgressForNewAccount } from '../../../progression'
  ` },
  bundle: true, write: false, format: 'esm', platform: 'browser',
  define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' },
})
const { weeklyBosses, creditPilot, teamScore, modelGuide, FlightSchool, needsFlightSchool, getInitialPlayer, BRIEFING_PICKUP_TYPES, getRaidText,
  createEmptyProgress, normalizeProgress, saveProgress, loadProgress, mergeProgressForSync, resetProgressForNewAccount,
} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const store = new Map()
globalThis.window = { localStorage: {
  getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key),
} }
const first = createEmptyProgress()
assert.ok(needsFlightSchool(first, 1))
assert.ok(!needsFlightSchool(first, 2))
assert.ok(!needsFlightSchool(normalizeProgress({ bestStageByMode: { gradius_multiplayer: 1 } }), 1))
assert.ok(!needsFlightSchool(normalizeProgress({ bestScoreByMode: { gradius_solo: 15 } }), 1))
assert.ok(needsFlightSchool(normalizeProgress({ raidTutorial: 'invalid' }), 1))
for (const raidTutorial of ['skipped', 'completed']) {
  saveProgress({ ...first, raidTutorial }, false)
  const saved = loadProgress()
  assert.equal(saved.raidTutorial, raidTutorial)
  assert.ok(!needsFlightSchool(saved, 1))
  assert.equal(mergeProgressForSync(saved, first).raidTutorial, raidTutorial)
  assert.equal(mergeProgressForSync(first, saved).raidTutorial, raidTutorial)
  assert.ok(needsFlightSchool(resetProgressForNewAccount(false), 1))
}
delete globalThis.window

for (const language of ['en', 'zh', 'ja', 'ko']) {
  const panels = getRaidText(language).briefingPanels
  const labels = [...panels[1].items, ...panels[2].items]
  for (const name of Object.keys(BRIEFING_PICKUP_TYPES)) {
    assert.ok(labels.find(label => label.startsWith(name))?.split(':')[1]?.trim(), language + ' ' + name)
  }
}

for (const hz of [30, 60, 120]) {
  for (const model of [null, 'epyon', 'strikeFreedom', 'infiniteJustice', 'ooRaiser', 'godGundam', 'spiegel', 'wingGundam']) {
    const course = new FlightSchool(model)
    const pilot = getInitialPlayer()
    const targets = [], shots = [], drops = [], collected = []
    const spawn = (x, y) => {
      const drone = { x, y, hp: 1 }
      targets.push(drone)
      return drone
    }
    let id = 0
    const quick = new FlightSchool(model,'quick')
    const hold = ['epyon','strikeFreedom','infiniteJustice'].includes(model)
    assert.equal(quick.lessons.length, hold ? 6 : 5)
    assert.equal(quick.lessons.includes('hold'),hold)
    if (model) for (const lang of ['en','zh','ja','ko']) {
      const guide = modelGuide(model,lang)
      assert.equal(guide.keys.includes('3s'),hold)
      assert.ok(guide.attack && guide.details && guide.tap)
    }
    const trial = new FlightSchool(model,'trial')
    const dummy = getInitialPlayer()
    const trainingDrones = [], trainingRounds = []
    for (let i = 0; i < hz * 45 - 1; i++) {
      trial.tick(1 / hz, dummy, trainingDrones, trainingRounds, [], (x,y) => {
        const drone = {x,y,hp:1}
        trainingDrones.push(drone)
        return drone
      }, () => ++id, false)
    }
    assert.ok(!trial.complete && trial.canUseSpecial && trainingDrones.length && trainingRounds.length)
    trial.tick(2 / hz,dummy,trainingDrones,trainingRounds,[],spawn,()=>++id,false)
    assert.ok(trial.complete && !trial.canUseSpecial && trial.remaining === 0)
    const frame = (casting = false) => course.tick(1 / hz, pilot, targets, shots, drops, spawn, () => ++id, casting)
    const advance = () => {
      const step = course.lesson
      for (let i = 0; i < 6 * hz && course.lesson === step; i++) frame()
      assert.notEqual(course.lesson, step, 'stuck on ' + step)
    }
    assert.equal(course.accepts(false), false)
    for (let i = 0; i < 4 * hz; i++) frame()
    assert.equal(course.lesson, 'move')
    assert.equal(targets.length, 0)
    pilot.x -= 14
    advance()
    assert.equal(course.lesson, 'aim')
    assert.equal(targets.length, 1)
    targets[0].hp = 0
    advance()
    assert.equal(course.lesson, 'dodge')
    assert.equal(shots.length, 3)
    pilot.x += 14
    advance()
    assert.equal(shots.length, 0)
    while (course.pickup) {
      assert.equal(drops.length, 1)
      assert.equal(drops[0].type, course.pickup)
      assert.equal(course.accepts(false), false)
      // A missed sample eventually comes back into range for collection.
      for (let i = 0; i < 6 * hz; i++) frame()
      assert.ok(Math.hypot(drops[0].x - pilot.x, drops[0].y - pilot.y) < 1)
      assert.equal(course.passed, false)
      collected.push(drops.pop().type)
      advance()
    }
    assert.deepEqual(collected.sort(), model ? ['forcefield', 'levelup', 'repair', 'shield'] : Object.values(BRIEFING_PICKUP_TYPES).sort())
    const charged = ['epyon', 'strikeFreedom', 'infiniteJustice'].includes(model)
    for (const held of charged ? [false, true] : [false]) {
      assert.equal(course.lesson, held ? 'hold' : 'tap')
      assert.equal(course.accepts(!held), false)
      assert.ok(course.retry)
      assert.ok(course.accepts(held))
      frame()
      assert.equal(course.passed, false, 'raw input alone must not complete the drill')
      pilot.specialCooldown = 2
      for (let i = 0; i < 3 * hz; i++) frame(true)
      assert.ok(course.passed && !course.canUseSpecial && !course.complete)
      pilot.specialCooldown = 0
      advance()
    }
    assert.ok(course.complete)
    assert.equal(targets.length + shots.length + drops.length, 0)
  }
}
console.log('Flight school profiles, localized pickups, safe encounters and special gates passed at 30/60/120 Hz')
const one = {score:200}, two = {score:200}
assert.equal(teamScore(one,two),200)
creditPilot(one,30,one,two)
creditPilot(two,80,one,two)
assert.equal(teamScore(one,two),310)
assert.equal(teamScore(one,null),310)
for (let i = 0; i < 52; i++) {
  const monday = Date.UTC(2026,0,5) + i * 604800000
  const route = weeklyBosses(monday)
  assert.deepEqual(weeklyBosses(monday + 604799999),route)
  assert.notDeepEqual(weeklyBosses(monday - 1),route)
  assert.ok(route.every((stage,index) => Math.floor((stage-1)/5) === index))
}
