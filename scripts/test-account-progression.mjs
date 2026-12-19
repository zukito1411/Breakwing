import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const moduleUrl = source => 'data:text/javascript;base64,' + Buffer.from(ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText).toString('base64')

const storage = new Map()
const window = Object.assign(new EventTarget(), {
  location: { hostname: 'localhost' },
  crypto: globalThis.crypto,
  localStorage: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key),
  },
})
globalThis.window = window
const navigator = { onLine: false }
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: navigator })
const accounts = moduleUrl(read('src/leaderboards.ts').replaceAll('import.meta.env', '({})'))
const progress = dev => import(moduleUrl(read('src/progression.ts')
  .replaceAll('import.meta.env.DEV', String(dev))
  .replace("'./leaderboards'", JSON.stringify(accounts))
  .replace("'./components/games/raid/progressStorage'", JSON.stringify(moduleUrl(read('src/components/games/raid/progressStorage.ts'))))
  .replace(/^import \{ ENDLESS_UNLOCK_STORAGE_KEY \}.*$/m, "const ENDLESS_UNLOCK_STORAGE_KEY = 'spaceImpactDefenseEndlessUnlocked'")))

const account = await import(accounts)
const released = await progress(false)
const development = await progress(true)
const allOff = { trail: false, aura: false, frame: false }

const wingProgress = { ...released.createEmptyProgress(), coreLanderModel: 'wingGundam' }
for (const [totalScore, expected] of [[0,'godGundam'],[4999999,'godGundam'],[5000000,'wingGundam']]) {
  wingProgress.shipMastery.coreLander = { totalScore }
  assert.equal(released.getCoreLanderModel(wingProgress), expected)
  assert.equal(released.getCoreLanderModel({...wingProgress, coreLanderModel:'epyon'}), expected==='wingGundam'?'epyon':'godGundam')
}
account.saveStoredPlayerName('  Zukito  ')
assert.equal(released.isCoreLanderUnlocked(released.createEmptyProgress()), true)
assert.equal(released.setCoreLanderModel('wingGundam').coreLanderModel, 'wingGundam')
assert.equal(released.loadProgress().coreLanderModel, 'wingGundam')
assert.equal(released.setCoreLanderModel('epyon').coreLanderModel, 'epyon')
assert.equal(released.loadProgress().coreLanderModel, 'epyon')
account.saveStoredPlayerName('Previous Pilot')
assert.equal(released.loadProgress().coreLanderModel, 'godGundam')
assert.equal(released.isLocalProgressionTestHost(), false, 'Packaged Android uses localhost in a production build')
assert.equal(released.isCoreLanderUnlocked(released.loadProgress()), false)
assert.equal(released.isGradiusRaidEndlessUnlocked(released.loadProgress()), false)
assert.deepEqual(released.getEquippedShipCosmetics(released.loadProgress(), 'rocket'), allOff)
assert.equal(development.isCoreLanderUnlocked(development.loadProgress()), true)

for (const choice of Object.keys(allOff)) development.setShipCosmeticEquipped('rocket', choice, false)
assert.deepEqual(development.getEquippedShipCosmetics(development.loadProgress(), 'rocket'), allOff)

const earned = released.createEmptyProgress()
earned.shipMastery.rocket = {
  runs: 1, xp: 5000, level: 3, victories: 1,
  bestScore: released.SHIP_COSMETIC_SINGLE_RUN_SCORE,
  totalScore: released.SHIP_COSMETIC_TOTAL_SCORE,
}
released.saveProgress(earned, false)
for (const choice of Object.keys(allOff)) released.setShipCosmeticEquipped('rocket', choice, false)
const local = released.loadProgress()
assert.deepEqual(released.getEquippedShipCosmetics(local, 'rocket'), allOff)
assert.deepEqual(released.getEquippedShipCosmetics(released.mergeProgressForSync(local, earned), 'rocket'), allOff)

const previousId = account.getOrCreateStoredPlayerId()
account.saveStoredRecoveryCode('PREVIOUS-CODE')
const pendingBefore = released.getPendingProgressSyncToken()
const registration = await account.registerPlayerName('New Pilot', true)
assert.equal(registration.offline, true)
assert.notEqual(registration.playerId, previousId)
assert.equal(registration.recoveryCode, '')
assert.equal(account.getOrCreateStoredPlayerId(), previousId, 'Pending registration must not swap the active ID')
assert.equal(released.getPendingProgressSyncToken(), pendingBefore)

navigator.onLine = true
globalThis.fetch = async (_url, options) => {
  const { playerName, playerId } = JSON.parse(options.body)
  assert.equal(playerName, 'New Pilot')
  assert.notEqual(playerId, previousId)
  return Response.json({ registered: true, playerId, playerName, recoveryCode: 'NEW-CODE' })
}
const online = await account.registerPlayerName('New Pilot', true)
assert.equal(online.offline, undefined)
assert.equal(online.recoveryCode, 'NEW-CODE')
assert.equal(account.getStoredRecoveryCode(), 'PREVIOUS-CODE')
assert.equal(account.getOrCreateStoredPlayerId(), previousId)

for (const key of ['gradiusRaidUnlockedStage', 'gradiusRaidCheckpointStage', 'spaceImpactDefenseEndlessUnlocked']) {
  window.localStorage.setItem(key, 'true')
}
released.resetProgressForNewAccount(false)
assert.deepEqual(released.loadProgress(), released.createEmptyProgress())
assert.equal(released.getPendingProgressSyncToken(), null)
assert.equal(window.localStorage.getItem('gradiusRaidCheckpointStage'), null)
assert.equal(window.localStorage.getItem('gradiusRaidUnlockedStage'), null)
console.log('Release-mode progression, independent cosmetic choices, and new account isolation passed')

// Two installations start from the same pre-ledger account. Retrying either
// upload must neither lose the other run nor credit the common baseline twice.
storage.clear()
window.location.hostname = 'localhost'
const baseline = { ...released.createEmptyProgress(), totalRuns: 10, totalScore: 11000 }
function flight(installation, score, status, stage, mode = 'gradius_solo', start = baseline) {
  storage.set('breakwing-counter-installation', installation)
  released.saveProgress(start, false)
  released.recordRunResult({mode, score, status, stage, playerName:'Pilot', raidMode:'campaign',
    shipKey:'coreLander', visualShipKey:'epyon', durationMs:12000, enemiesDestroyed:7})
  return released.loadProgress()
}
const first = flight('pilot-A-1234', 1000, 'gameover', 15)
const second = flight('pilot-B-1234', 2000, 'gameover', 14)
for (const p of [first, second]) assert.equal(released.isGradiusRaidEndlessUnlocked(p), false)
assert.equal(released.isGradiusRaidEndlessUnlocked(flight('pilot-B-1234', 2000, 'victory', 15)), true)
assert.equal(released.isGradiusRaidEndlessUnlocked(flight('pilot-A-1234', 1000, 'victory', 15, 'gradius_multiplayer')), true)
const old = structuredClone(first)
delete old.campaignGate
storage.set(released.PROGRESS_STORAGE_KEY, JSON.stringify(old))
assert.equal(released.isGradiusRaidEndlessUnlocked(released.loadProgress()), true)
const merged = released.mergeProgressForSync(first,second)
for (const result of [merged, released.mergeProgressForSync(second,first),
  released.mergeProgressForSync(first,merged),released.mergeProgressForSync(merged,merged)]) {
  assert.equal(result.totalRuns,12)
  assert.equal(result.totalScore,14000)
  assert.equal(result.shipMastery.coreLander.runs,2)
  assert.equal(result.shipMastery['model.epyon'].totalScore,3000)
  assert.equal(result.shipMastery['model.epyon'].bestScore,2000)
  assert.equal(result.enemiesDestroyed,14)
}
const third = flight('pilot-A-1234', 300, 'gameover', 1, 'gradius_solo', merged)
assert.equal(released.mergeProgressForSync(third,first).totalScore,14300)
for (let date = 1; date <= 31; date++) {
  const slots = released.getActiveMissionDefinitions(new Date(2026, 11, date), baseline)
  assert.equal(slots.length,8)
  assert.ok(slots.every(m => !/endless|boss_rush/.test(m.id)))
}
console.log('Campaign gate, returning saves, starter missions and concurrent offline devices passed')

const untouched = JSON.stringify([...storage.entries()])
released.recordRunResult({mode:'gradius_boss_rush',practice:true,status:'victory',stage:15,score:500000,shipKey:'rocket'})
assert.equal(JSON.stringify([...storage.entries()]),untouched)
const backdated = storage.get('space-impact-release-progress')
const beforeToken = released.getPendingProgressSyncToken()
released.markProgressSyncPending()
assert.equal(released.clearPendingProgressSyncToken(beforeToken), false)
assert.ok(released.getPendingProgressSyncToken())
assert.equal(storage.get('space-impact-release-progress'),backdated)
