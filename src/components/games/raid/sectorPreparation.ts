import { getRaidShipBaseVisualKey } from './shipArtwork'
import { shouldRecoverAfterStage, shouldRecoverBeforeEndlessBoss } from './carrierRecovery'
import { getCampaignBossKind, getGenericBossArt } from './bossCatalog'
import { ENDLESS_BOSS_POOL, ENDLESS_BOSS_POOL_WITHOUT_FINAL, getNextBossRushStage, MAX_RAID_STAGE } from './constants'
import { ENEMY_HULL_SPECS, normalEnemyHullKey } from './enemyHulls'
import { getRaidStageEncounter, LEGACY_FIGHTER_COUNT } from './stageEncounters'
import { specialBossHullKey } from './specialBossCatalog'
import type { BossKind, RaidMode, Snapshot } from './types'
import type { PixiRaidBackground } from './background'
import type { ThreeShipPresentation } from './threeShipPresentation'

function bossHull(kind: BossKind, stage: number) {
  if (kind === 'devil') return 'devilGundamHull'
  return specialBossHullKey(kind) ?? 'commandHull' + getGenericBossArt(kind, stage)!.stage
}

export function sectorBosses(stage: number, mode: RaidMode, nextRush: number | null = getNextBossRushStage(stage)) {
  if (mode === 'endless') {
    // Enumerate without advancing the gameplay RNG. Carrier interceptions
    // have a separate preparation window once the actual boss is known.
    const pool: BossKind[] = [...(stage >= 9 ? ENDLESS_BOSS_POOL : ENDLESS_BOSS_POOL_WITHOUT_FINAL), 'devil']
    return pool.map(kind => ({ kind, stage }))
  }
  const next = mode === 'bossRush' ? nextRush : stage + 1
  const encounters = [{ stage, kind: stage > MAX_RAID_STAGE ? 'devil' as const : getCampaignBossKind(stage) }]
  if (next && next <= MAX_RAID_STAGE) encounters.push({ stage: next, kind: getCampaignBossKind(next) })
  else if (stage === MAX_RAID_STAGE && mode === 'campaign') encounters.push({ stage: stage + 1, kind: 'devil' })
  return encounters
}

export function crewHulls(crew: Iterable<string>) {
  const keys = new Set(crew)
  for (const pilot of keys) {
    const base = getRaidShipBaseVisualKey(pilot)
    if (base === 'dreadnought') { keys.add('rocket'); keys.add('spaceEt') }
    if (base === 'mesiahBlack' || base === 'mesiahWhite')
      keys.add(base === 'mesiahWhite' ? 'mesiahRaptorWhite' : 'mesiahRaptorBlack')
  }
  return keys
}

export function entryHulls(stage: number, mode: RaidMode, training: boolean) {
  if (training) return [normalEnemyHullKey(0)]
  if (mode === 'bossRush' || (mode === 'campaign' && stage > MAX_RAID_STAGE))
    return [bossHull(sectorBosses(stage, mode)[0].kind, stage)]
  return [normalEnemyHullKey(LEGACY_FIGHTER_COUNT)]
}

export function sectorHulls(stage: number, mode: RaidMode, nextRush?: number | null) {
  const keys = new Set<string>()
  if (mode !== 'bossRush') {
    for (const sector of [stage, stage + 1]) {
      const encounter = getRaidStageEncounter(sector)
      for (const [, ...variants] of encounter.wings)
        for (const variant of variants) keys.add(normalEnemyHullKey(LEGACY_FIGHTER_COUNT + variant))
      keys.add(normalEnemyHullKey(encounter.legacy))
    }
    // Support calls, world stories and randomly indexed ambushes.
    for (const key of ['fighterJade', 'fighterViolet', 'rocket', 'mesiahBlack', 'gatling', 'dreadnought']) keys.add(key)
    for (const [key, spec] of Object.entries(ENEMY_HULL_SPECS))
      if (spec.family === 'elite' || key.startsWith('alienHull')) keys.add(key)
  }
  for (const { kind, stage: target } of sectorBosses(stage, mode, nextRush)) {
    if (mode !== 'endless' || !shouldRecoverBeforeEndlessBoss(kind)) keys.add(bossHull(kind, target))
  }
  return [...keys]
}

// The chase renderer uses separate shader variants for instanced ships,
// damage and ordnance. Upload these while the door is closed. Stop at the
// next carrier, where the next group can be prepared without a live fight.
export function flightHulls(stage: number, mode: RaidMode) {
  if (mode === 'bossRush' || (mode === 'campaign' && stage > MAX_RAID_STAGE)) return []
  const keys = new Set<string>()
  for (const [key, spec] of Object.entries(ENEMY_HULL_SPECS))
    if (spec.family !== 'boss') keys.add(key)
  for (const key of ['rocket', 'mesiahBlack', 'gatling', 'dreadnought']) keys.add(key)
  if (mode === 'campaign') {
    for (let target = stage; target <= MAX_RAID_STAGE; target++) {
      keys.add(bossHull(getCampaignBossKind(target), target))
      if (shouldRecoverAfterStage(mode, target, target + 1)) break
    }
  } else {
    for (const key of sectorHulls(stage, mode)) keys.add(key)
  }
  return [...keys]
}

export async function prepareFlightHulls(ships: ThreeShipPresentation, stage: number, mode: RaidMode,
  active: () => boolean, progress: (percent: number) => void) {
  const pending = flightHulls(stage, mode).filter(key => !ships.hasPreparedHull(key))
  if (!pending.length || !active()) return
  let next = 0, done = 0
  progress(0)
  const load = async () => {
    while (next < pending.length && active() && ships.reusable) {
      const key = pending[next++]
      // An optional actor can retry on approach without blocking the pilot.
      try { await ships.prepareHull(key) }
      catch (error) { console.warn('Flight preparation failed', key, error) }
      if (active()) progress(Math.round(++done * 100 / pending.length))
    }
  }
  await Promise.all([load(), load()])
}

// Start at carrier approach, then join these same cached promises on launch.
// Guests can prepare the host's chosen encounter without making a local roll.
export async function prepareCarrierEncounter(ships: ThreeShipPresentation, background: PixiRaidBackground,
  stage: number, kind: BossKind, assist?: string | null) {
  const tasks = [ships.prepareHull(bossHull(kind, stage))]
  if (kind === 'squid' || kind === 'snake') tasks.push(background.prepareTerrain())
  if (kind === 'final' || kind === 'devil') tasks.push(background.prepareScenery('final'))
  if (kind === 'devil' && assist) tasks.push(ships.prepareHull(assist))
  await Promise.all(tasks)
}

// Boss Rush has no scout window. Its queue can span briefing and launch.
// In Endless the boss timer stays at zero from interception through combat.
export function canStreamSector({ raidMode, phase, stageClear }: Pick<Snapshot, 'raidMode' | 'phase' | 'stageClear'>,
  { launching, recovering, bossTimer }: { launching: boolean; recovering: boolean; bossTimer: number }) {
  if (raidMode === 'bossRush') return phase === 'briefing' || phase === 'playing'
  return phase === 'playing' && !launching && !recovering && stageClear <= 0 &&
    (raidMode !== 'endless' || bossTimer > 0)
}

// Regular stages open with ten seconds of scouts. Keep the first moments of
// control clear and space out completions, even when the idle queue is empty.
export function streamSector(ships: ThreeShipPresentation, background: PixiRaidBackground,
  stage: number, mode: RaidMode, assist?: string | null, nextRush?: number | null, preflight = false) {
  const jobs: Array<() => Promise<void>> = []
  const rush = mode === 'bossRush'
  const encounters = mode === 'endless' ? [] : sectorBosses(stage, mode, nextRush)
    .filter(target => !preflight || !shouldRecoverAfterStage(mode, stage, target.stage))
  if (encounters.some(({kind}) => kind === 'squid' || kind === 'snake')) jobs.push(() => background.prepareTerrain())
  if (encounters.some(({kind}) => kind === 'final' || kind === 'devil')) jobs.push(() => background.prepareScenery('final'))
  if (assist && encounters.some(({kind}) => kind === 'devil')) jobs.push(() => ships.prepareHull(assist))
  const deferred = preflight && shouldRecoverAfterStage(mode, stage, stage + 1)
    ? bossHull(stage === MAX_RAID_STAGE ? 'devil' : getCampaignBossKind(stage + 1), stage + 1) : undefined
  for (const key of sectorHulls(stage, mode, nextRush)) {
    if (key !== deferred && !ships.hasPreparedHull(key)) jobs.push(() => ships.prepareHull(key))
  }
  // The first scripted pass is 38 seconds into Stage 1.
  if (stage === 1 && mode === 'campaign') jobs.push(() => background.prepareScenery('cruise'))

  let cancelled = false
  let timer: number | undefined
  let idle: number | undefined
  function schedule(delay: number) {
    if (cancelled || !jobs.length) return
    timer = window.setTimeout(() => {
      if (cancelled) return
      if (typeof window.requestIdleCallback === 'function')
        idle = window.requestIdleCallback(run, { timeout: rush ? 100 : 300 })
      else run()
    }, delay)
  }
  function run() {
    if (cancelled || !ships.reusable || !background.reusable) return
    void jobs.shift()!().catch(error => console.warn('Sector preload failed:', error))
      .finally(() => schedule(rush ? 16 : 220))
  }
  schedule(rush ? 0 : 1200)
  return () => {
    cancelled = true
    window.clearTimeout(timer)
    if (idle !== undefined) window.cancelIdleCallback(idle)
  }
}
