import { getRaidShipBaseVisualKey } from './shipArtwork'
import { getCampaignBossKind, getGenericBossArt } from './bossCatalog'
import { ENDLESS_BOSS_POOL, ENDLESS_BOSS_POOL_WITHOUT_FINAL, getNextBossRushStage, MAX_RAID_STAGE } from './constants'
import { ENEMY_HULL_SPECS, normalEnemyHullKey } from './enemyHulls'
import { getRaidStageEncounter, LEGACY_FIGHTER_COUNT } from './stageEncounters'
import { specialBossHullKey } from './specialBossCatalog'
import type { BossKind, RaidMode } from './types'
import type { PixiRaidBackground } from './background'
import type { ThreeShipPresentation } from './threeShipPresentation'

function bossHull(kind: BossKind, stage: number) {
  if (kind === 'devil') return 'devilGundamHull'
  return specialBossHullKey(kind) ?? 'commandHull' + getGenericBossArt(kind, stage)!.stage
}

export function sectorBosses(stage: number, mode: RaidMode, nextRush: number | null = getNextBossRushStage(stage)) {
  if (mode === 'endless') {
    // Never roll the gameplay RNG from the loader. Warm the eligible designs,
    // including the local Devil encounter and the next wave's expanded pool.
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
  sectorBosses(stage, mode, nextRush).forEach(({kind, stage: target}) => {
    keys.add(bossHull(kind, target))
  })
  return [...keys]
}

// One admission per idle slice. A new stage, pause or exit cancels the tail,
// and an urgent prepareHull can join the current job without waiting in line.
export function streamSector(ships: ThreeShipPresentation, background: PixiRaidBackground,
  stage: number, mode: RaidMode, assist?: string | null, nextRush?: number | null) {
  const jobs: Array<() => Promise<void>> = []
  const encounters = sectorBosses(stage, mode, nextRush)
  if (encounters.some(({kind}) => kind === 'squid' || kind === 'snake')) jobs.push(() => background.prepareTerrain())
  if (stage === 1 && mode === 'campaign') jobs.push(() => background.prepareScenery('cruise'))
  if (mode === 'endless' || encounters.some(({kind}) => kind === 'final' || kind === 'devil'))
    jobs.push(() => background.prepareScenery('final'))
  if (assist && (stage >= MAX_RAID_STAGE || mode === 'endless')) jobs.push(() => ships.prepareHull(assist))
  for (const key of sectorHulls(stage, mode, nextRush)) jobs.push(() => ships.prepareHull(key))

  let cancelled = false
  let id = 0
  const idle = typeof window.requestIdleCallback === 'function'
  function schedule() {
    if (cancelled || !jobs.length) return
    id = idle ? window.requestIdleCallback(run, { timeout: 100 }) : window.setTimeout(run, 16)
  }
  function run() {
    if (cancelled || !ships.reusable || !background.reusable) return
    void jobs.shift()!().catch(error => console.warn('Sector preload failed:', error)).finally(schedule)
  }
  schedule()
  return () => {
    cancelled = true
    if (idle) window.cancelIdleCallback(id)
    else window.clearTimeout(id)
  }
}
