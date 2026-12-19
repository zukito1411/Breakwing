import { isInterceptor } from './flightKeys'
import { warmShipProtection } from './shipProtection'
import { isRaidMech, DRAGOON_ICON_PATH, TRANS_AM_ICON_PATH, LIFTER_ICON_PATH, ASSAULT_ICON_PATH, FULL_BURST_ICON_PATH, MECH_SPECIALS_PATH, MECH_PORTRAIT_PATHS, MECH_LANDSCAPE_PATHS, MECH_REAR_PATHS, MECH_SIDE_PATHS } from './mechArtwork'
import { MECH_ACTION_PATHS } from './mechAttack'
import { MECH_DOCK_PATHS } from './mechDock'
import { RAID_CORE_LANDER_BARRAGE_ASSET_PATHS, getShipCanvasSprite, getRaidSideShipCanvasSprite } from './assets'
import { PLAYER_HULL_KEYS, getRaidPicker3DPreviewUrl } from './bankingArt'
import { IMMERSION_AUDIO_URLS } from '../presentationAssets'
import { CELESTIAL_ART_URLS, preloadCelestialArt } from './celestialArt'
import { BOSS_ARMOR_ASSET_PATH, CAMPAIGN_BOSS_ART } from './bossCatalog'
import { SPECIAL_BOSS_ART, SERPENT_SKIN_ART, MOTHERSHIP_KEEL_ART, SQUID_SKIN_ART } from './specialBossCatalog'
import { WRECK_ART_URLS, preloadWreckArt } from './wreckArt'
import { SURFACE_ART_URLS, preloadSurfaceArt } from './surfaceArt'
import { COSMOS_ART_URLS, COSMOS_FALLBACK_ART_URLS, preloadCosmosArt } from './cosmosArt'
import { COSMOS_AMBIENCE_URL } from './CosmosPresentation'
import { getRaidAlienSpriteUrl, getRaidEliteSpriteUrl, RAID_ALIEN_SPRITE_COUNT, RAID_ELITE_SPRITE_COUNT } from '../RaidShipSprite'
import { getPublicAssetUrl } from '../sound'
import { Assets } from 'pixi.js'
import { RAID_COMBAT_ART_URLS, preloadRaidCombatArt } from './combatArt'
import { SPACE_JET_FORCE_FIELD_ASSET_PATH, getSpaceJetForceFieldSprite, RAID_COBRA_BOSS_ASSET_PATH, RAID_DERELICT_WRECK_ASSET_PATH, RAID_DERELICT_WRECK_VARIANTS, RAID_DEVIL_BOSS_ASSET_PATHS, RAID_DEVIL_BOSS_POSES, RAID_FINAL_BOSS_ASSET_PATH, RAID_HAZARD_ASSET_PATHS, RAID_OTHER_ASSET_PATHS, RAID_SQUID_BOSS_ASSET_PATH, getCobraBossCanvasSprite, getGenericBossCanvasSprite, getDerelictWreckCanvasSprite, getDevilBossCanvasSprite, getEliteAlienCanvasSprite, getFinalBossCanvasSprite, getNormalAlienCanvasSprite, getRaidHazardCanvasSprite, getRaidOtherCanvasSprite, getSquidBossCanvasSprite, warmRaidCanvasFilterVariants } from './assets'
import type { CanvasSpriteEntry, RaidOtherAssetKey } from './assets'
import { DEFAULT_PICKUP_VOICE_SAMPLE_URL, PICKUP_VOICE_SAMPLE_URLS } from './audio'
import { RAID_SOUNDTRACK_URLS } from './raidSoundtrack'
import { BOSS_AUDIO_URLS } from './bossAudio'
import { COMMANDER_HOLOGRAM_URL, GENERAL_HOLOGRAM_URL, HOSTILE_HOLOGRAM_URL, PILOT_HOLOGRAM_URL } from './hostileBriefing'
import { getHomingMissileSprite, warmPowerPickupSpriteCache } from './effectsRender'
import { getCoreBlastSprite, warmRaidEngineExhaust } from './playerRender'
import type { RaidAssetPreloadState } from './types'
import { getCachedProjectileOrbSprite, getCachedProjectileTrailSprite } from './utils'

export const RAID_IMAGE_CACHE_NAME = 'space-defender-raid-images-v1'

export const RAID_AUDIO_CACHE_NAME = 'space-defender-audio-v1'

export const RAID_PERSISTENT_CACHE_VERSION = 'gradius-raid-assets-v35'

export const RAID_PERSISTENT_CACHE_STORAGE_KEY = 'gradiusRaidPersistentAssetCache'

export let raidPersistentAssetCachePromise: Promise<void> | null = null

export let raidPersistentAssetCacheComplete = false

export let raidCanvasAssetWarmPromise: Promise<void> | null = null

export let raidCanvasAssetWarmComplete = false

export let raidPixiAssetWarmPromise: Promise<void> | null = null

export let raidPixiAssetWarmComplete = false

// Shared combat sheets are prepared once. Encounter-specific sprites share the
// renderer's existing cache and can be requested before the boss spawns.
export function prepareSectorBosses(stage: number, mode: string) {
  const stages = mode === 'bossRush' ? [5,10,15,stage] : [stage,stage+1]
  for (const art of CAMPAIGN_BOSS_ART) if (stages.includes(art.stage) || mode === 'endless')
    getGenericBossCanvasSprite(art.kind, art.stage)
  if (stages.includes(5) || mode === 'endless') getSquidBossCanvasSprite()
  if (stages.includes(10) || mode === 'endless') getCobraBossCanvasSprite()
  if (stages.includes(15) || mode === 'endless') getFinalBossCanvasSprite()
  if (stage >= 14 || mode === 'endless') for (const pose of RAID_DEVIL_BOSS_POSES) {
    const sprite = getDevilBossCanvasSprite(pose)
    void sprite.ready.then(() => warmShipProtection({ sprite, contain: true }))
  }
}

export function warmRaidCanvasAssets() {
  const entries: CanvasSpriteEntry[] = []
  for (const key of Object.keys(MECH_REAR_PATHS)) {
    entries.push(getShipCanvasSprite(key))
    const side = getRaidSideShipCanvasSprite(key)
    if (side) entries.push(side)
  }
  // The animated body, launch and combo poses share geometry. Leave
  // the fallback sheets encoded until a Canvas-only view requests them.
  entries.push(getSpaceJetForceFieldSprite())
  for (let variant = 0; variant < RAID_ALIEN_SPRITE_COUNT; variant += 1) entries.push(getNormalAlienCanvasSprite(variant))
  for (let variant = 0; variant < RAID_ELITE_SPRITE_COUNT; variant += 1) entries.push(getEliteAlienCanvasSprite(variant))
  for (const key of Object.keys(RAID_OTHER_ASSET_PATHS) as RaidOtherAssetKey[]) entries.push(getRaidOtherCanvasSprite(key))
  for (const key of Object.keys(RAID_HAZARD_ASSET_PATHS) as (keyof typeof RAID_HAZARD_ASSET_PATHS)[]) entries.push(getRaidHazardCanvasSprite(key))
  for (let variant = 0; variant < RAID_DERELICT_WRECK_VARIANTS.length; variant += 1) entries.push(getDerelictWreckCanvasSprite(variant))
  return entries
}

export function getRaidPersistentImageUrls() {
  const urls = new Set<string>()
  for (const path of [...Object.values(MECH_PORTRAIT_PATHS), ...Object.values(MECH_LANDSCAPE_PATHS),
    ...Object.values(MECH_REAR_PATHS), ...Object.values(MECH_SIDE_PATHS),
    ...Object.values(MECH_ACTION_PATHS), ...Object.values(MECH_DOCK_PATHS),
    ...Object.values(RAID_CORE_LANDER_BARRAGE_ASSET_PATHS).flatMap(paths => Object.values(paths))]) urls.add(getPublicAssetUrl(path))
  urls.add(getPublicAssetUrl('assets/GundamEnemy/colony-cavity-v2.webp'))
  urls.add(getPublicAssetUrl('assets/ships/wing-gundam-cavity-v9.webp'))
  urls.add(getPublicAssetUrl('assets/ships/strike-freedom-cavity-v6.webp'))
  urls.add(getPublicAssetUrl('assets/ships/00-raiser-cavity-v1.webp'))
  urls.add(getPublicAssetUrl('assets/ships/infinite-justice-cavity-v3.webp'))
  urls.add(getPublicAssetUrl('assets/ships/epyon-cavity-v9.webp'))
  urls.add(getPublicAssetUrl('assets/ships/god-gundam-cavity-v8.webp'))
  urls.add(getPublicAssetUrl('assets/ships/spiegel-cavity-v5.webp'))
  urls.add(getPublicAssetUrl(MECH_SPECIALS_PATH))
  urls.add(getPublicAssetUrl(TRANS_AM_ICON_PATH))
  urls.add(getPublicAssetUrl(LIFTER_ICON_PATH))
  urls.add(getPublicAssetUrl(ASSAULT_ICON_PATH))
  urls.add(getPublicAssetUrl(DRAGOON_ICON_PATH))
  urls.add(getPublicAssetUrl(FULL_BURST_ICON_PATH))
  urls.add(HOSTILE_HOLOGRAM_URL)
  urls.add(COMMANDER_HOLOGRAM_URL)
  urls.add(GENERAL_HOLOGRAM_URL)
  urls.add(PILOT_HOLOGRAM_URL)
  for (const url of COSMOS_FALLBACK_ART_URLS) urls.add(url)
  urls.add(getPublicAssetUrl(SPACE_JET_FORCE_FIELD_ASSET_PATH))
  for (const url of [...RAID_COMBAT_ART_URLS, ...COSMOS_ART_URLS, ...SURFACE_ART_URLS, ...WRECK_ART_URLS, ...CELESTIAL_ART_URLS]) urls.add(url)
  urls.add(getPublicAssetUrl(BOSS_ARMOR_ASSET_PATH))
  for(const path of Object.values(SPECIAL_BOSS_ART))urls.add(getPublicAssetUrl(path))
  urls.add(getPublicAssetUrl(SERPENT_SKIN_ART))
  urls.add(getPublicAssetUrl(MOTHERSHIP_KEEL_ART))
  urls.add(getPublicAssetUrl(SQUID_SKIN_ART))
  for (const art of CAMPAIGN_BOSS_ART) urls.add(getPublicAssetUrl(art.assetPath))
  urls.add(getPublicAssetUrl(RAID_FINAL_BOSS_ASSET_PATH))
  urls.add(getPublicAssetUrl(RAID_SQUID_BOSS_ASSET_PATH))
  urls.add(getPublicAssetUrl(RAID_COBRA_BOSS_ASSET_PATH))
  RAID_DEVIL_BOSS_POSES.forEach((pose) => urls.add(getPublicAssetUrl(RAID_DEVIL_BOSS_ASSET_PATHS[pose])))
  for (let variant = 0; variant < RAID_ALIEN_SPRITE_COUNT; variant += 1) urls.add(getRaidAlienSpriteUrl(variant))
  for (let variant = 0; variant < RAID_ELITE_SPRITE_COUNT; variant += 1) urls.add(getRaidEliteSpriteUrl(variant))
  for (const path of [...Object.values(RAID_OTHER_ASSET_PATHS), ...Object.values(RAID_HAZARD_ASSET_PATHS)]) urls.add(getPublicAssetUrl(path))
  urls.add(getPublicAssetUrl(RAID_DERELICT_WRECK_ASSET_PATH))
  for(const key of PLAYER_HULL_KEYS)for(const landscape of [false,true]){
    if (isRaidMech(key)) continue
    const url=getRaidPicker3DPreviewUrl(key,landscape);if(url)urls.add(url)
  }
  return [...urls]
}

export function getRaidPersistentModelUrls(){
  const urls=new Set<string>()
  urls.add(getPublicAssetUrl('assets/ships/models/v1/manifest.json'))
  for(const key of PLAYER_HULL_KEYS){
    if(isInterceptor(key)||isRaidMech(key))continue
    urls.add(getPublicAssetUrl('assets/ships/models/v1/'+key+'.glb'))
  }
  return [...urls]
}

export function getRaidPersistentAudioUrls() {
  return [
    ...IMMERSION_AUDIO_URLS,
    COSMOS_AMBIENCE_URL,
    ...RAID_SOUNDTRACK_URLS,
    ...BOSS_AUDIO_URLS,
    DEFAULT_PICKUP_VOICE_SAMPLE_URL,
    ...Object.values(PICKUP_VOICE_SAMPLE_URLS),
    getPublicAssetUrl('audio/sfx_laser.wav'),
    getPublicAssetUrl('audio/sfx_rocket.wav'),
    getPublicAssetUrl('audio/sfx_cannon.wav'),
    getPublicAssetUrl('audio/sfx_explosion_small.wav'),
    getPublicAssetUrl('audio/sfx_explosion_big.wav'),
    getPublicAssetUrl('audio/sfx_nuke.mp3'),
    getPublicAssetUrl('audio/sfx_destroyed_explosion.mp3'),
    getPublicAssetUrl('audio/sfx_shoot.wav'),
    getPublicAssetUrl('audio/sfx_hit.wav'),
    getPublicAssetUrl('audio/sfx_combo.wav'),
    getPublicAssetUrl('audio/sfx_levelup.wav'),
    getPublicAssetUrl('audio/sfx_gameover.wav'),
    getPublicAssetUrl('audio/sfx_damage.wav'),
    getPublicAssetUrl('audio/sfx_ui_select.wav'),
    getPublicAssetUrl('audio/sfx_ui_tower_select.wav'),
    getPublicAssetUrl('audio/sfx_ui_swap.wav'),
    getPublicAssetUrl('audio/sfx_ui_clear.wav'),
    getPublicAssetUrl('audio/sfx_countdown.wav'),
    getPublicAssetUrl('audio/sfx_stinger.mp3'),
    getPublicAssetUrl('audio/sfx_stinger_2.mp3'),
    getPublicAssetUrl('audio/sfx_score.wav'),
    getPublicAssetUrl('audio/G-Atk/punch-1.mp3'),
    getPublicAssetUrl('audio/G-Atk/punch-2.mp3'),
    getPublicAssetUrl('audio/G-Atk/kick.mp3'),
  ]
}

export function warmRaidGeneratedEffectSprites() {
  if (typeof document === 'undefined') return

  for (const radius of [8, 10.5, 13.5, 17.5, 22]) {
    for (const burning of [false, true]) {
      for (const frameBucket of [0, 0.25, 0.5, 0.75]) {
        getCoreBlastSprite(radius, burning, frameBucket)
      }
    }
  }
  for (const visualScale of [0.85, 1, 1.18, 1.36]) {
    getHomingMissileSprite(visualScale)
    for (const [color, length, width] of [
      ['rgba(125,249,255,0.86)', 36, 3],
      ['rgba(125,249,255,0.9)', 42, 3.2],
      ['rgba(56,189,248,0.88)', 82, 9],
      ['rgba(56,189,248,0.96)', 112, 14],
      ['rgba(34,211,238,0.9)', 46, 7],
      ['rgba(190,242,100,0.92)', 42, 5],
      ['rgba(251,146,60,0.88)', 36, 3],
      ['rgba(251,146,60,0.9)', 34, 5],
    ] as const) {
      getCachedProjectileTrailSprite(color, length * visualScale, width * visualScale)
    }
    for (const [color, radius] of [
      ['rgba(34,197,94,0.86)', 6],
      ['rgba(251,113,133,0.9)', 10],
      ['rgba(168,85,247,0.92)', 12],
      ['rgba(251,191,36,0.95)', 14],
      ['rgba(192,132,252,0.95)', 15],
      ['rgba(244,114,182,0.78)', 12],
      ['rgba(132,204,22,0.68)', 8],
    ] as const) {
      getCachedProjectileOrbSprite(color, radius * visualScale)
    }
  }
  warmPowerPickupSpriteCache()
}

export async function cacheRaidPersistentUrl(cache: Cache | null, url: string) {
  try {
    const request = new Request(url, { cache: 'force-cache' })
    if (cache && await cache.match(request)) return
    const response = await fetch(request)
    if (cache && response.ok) await cache.put(request, response.clone())
  } catch {
    // Missing optional assets should never block the game boot.
  }
}

export async function cacheRaidPersistentGroup(cacheName: string, urls: string[], onProgress?: () => void) {
  const cache = typeof caches === 'undefined' ? null : await caches.open(cacheName)
  const queue = [...new Set(urls)]
  const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
    while (queue.length > 0) {
      const url = queue.shift()
      if (url) {
        await cacheRaidPersistentUrl(cache, url)
        onProgress?.()
      }
    }
  })
  await Promise.all(workers)
}

export function getRaidPersistentAssetGroups() {
  return [
    { cacheName: RAID_IMAGE_CACHE_NAME, urls: getRaidPersistentImageUrls() },
    { cacheName: 'space-defender-raid-models-v1',urls:getRaidPersistentModelUrls() },
    { cacheName: RAID_AUDIO_CACHE_NAME, urls: getRaidPersistentAudioUrls() },
  ]
}

export function getRaidPersistentAssetCount() {
  return getRaidPersistentAssetGroups().reduce((total, group) => total + new Set(group.urls).size, 0)
}

export function warmRaidPersistentAssetCache(onProgress?: (loaded: number, total: number) => void) {
  const groups = getRaidPersistentAssetGroups()
  const total = getRaidPersistentAssetCount()

  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    onProgress?.(total, total)
    return Promise.resolve()
  }

  if (raidPersistentAssetCacheComplete) {
    onProgress?.(total, total)
    return Promise.resolve()
  }

  if (!onProgress && raidPersistentAssetCachePromise) return raidPersistentAssetCachePromise

  let loaded = 0
  onProgress?.(loaded, total)
  const warmPromise = Promise.all(groups.map((group) => cacheRaidPersistentGroup(group.cacheName, group.urls, () => {
    loaded += 1
    onProgress?.(Math.min(loaded, total), total)
  }))).then(() => {
    raidPersistentAssetCacheComplete = true
    try {
      window.localStorage.setItem(RAID_PERSISTENT_CACHE_STORAGE_KEY, RAID_PERSISTENT_CACHE_VERSION)
    } catch {
      // Cache API and HTTP cache are the source of truth; localStorage is just a warm marker.
    }
  }).catch(() => undefined)

  if (!raidPersistentAssetCachePromise) raidPersistentAssetCachePromise = warmPromise
  return warmPromise
}

export function preloadRaidCanvasAssets(onProgress?: (loaded: number, total: number) => void) {
  const entries = warmRaidCanvasAssets()
  const total = entries.length

  if (raidCanvasAssetWarmComplete) {
    onProgress?.(total, total)
    return Promise.resolve()
  }

  if (!onProgress && raidCanvasAssetWarmPromise) return raidCanvasAssetWarmPromise

  let loaded = 0
  onProgress?.(loaded, total)
  const warmPromise = Promise.all(entries.map((entry) => entry.ready.then(() => {
    loaded += 1
    onProgress?.(Math.min(loaded, total), total)
  }))).then(() => {
    if (!raidCanvasAssetWarmComplete) {
      warmRaidCanvasFilterVariants()
      warmRaidGeneratedEffectSprites()
      raidCanvasAssetWarmComplete = true
    }
  })

  if (!raidCanvasAssetWarmPromise) raidCanvasAssetWarmPromise = warmPromise
  return warmPromise
}

export function getRaidPixiBackgroundAssetCount() {
  return getRaidPixiBackgroundAssetUrls().length
}

export function getRaidPixiBackgroundAssetUrls() {
  return [...new Set([
    ...RAID_COMBAT_ART_URLS,
    ...COSMOS_ART_URLS,
    ...SURFACE_ART_URLS,
    ...CELESTIAL_ART_URLS,
    ...WRECK_ART_URLS,
    ...Object.values(RAID_OTHER_ASSET_PATHS).map((path) => getPublicAssetUrl(path)),
    getRaidAlienSpriteUrl(0),
    getRaidAlienSpriteUrl(2),
    getRaidEliteSpriteUrl(1),
    getRaidEliteSpriteUrl(4),
  ])]
}

export function preloadRaidPixiBackgroundAssets(onProgress?: (loaded: number, total: number) => void) {
  const entries = getRaidPixiBackgroundAssetUrls()
  const total = entries.length

  if (typeof window === 'undefined') {
    onProgress?.(total, total)
    return Promise.resolve()
  }

  if (raidPixiAssetWarmComplete) {
    onProgress?.(total, total)
    return Promise.resolve()
  }

  if (!onProgress && raidPixiAssetWarmPromise) return raidPixiAssetWarmPromise

  let loaded = 0
  onProgress?.(loaded, total)
  const warmPromise = Promise.all(entries.map(async (url) => {
    try {
      if (RAID_COMBAT_ART_URLS.includes(url)) await preloadRaidCombatArt()
      else if (COSMOS_ART_URLS.includes(url)) await preloadCosmosArt()
      else if (WRECK_ART_URLS.includes(url)) await preloadWreckArt()
      else if (SURFACE_ART_URLS.includes(url)) await preloadSurfaceArt()
      else if (CELESTIAL_ART_URLS.includes(url)) await preloadCelestialArt()
      else await Assets.load(url)
    } catch {
      // Keep preload progress moving; missing Pixi textures simply do not render.
    } finally {
      loaded += 1
      onProgress?.(Math.min(loaded, total), total)
    }
  })).then(() => {
    warmRaidEngineExhaust()
    raidPixiAssetWarmComplete = true
  })

  if (!raidPixiAssetWarmPromise) raidPixiAssetWarmPromise = warmPromise
  return warmPromise
}

let raidPreloadPromise: Promise<void> | null = null
let raidPreloadProgress = { loaded: 0, total: 1 }
const raidPreloadListeners = new Set<(loaded: number, total: number) => void>()

export function preloadGradiusRaidAssets(onProgress?: (loaded: number, total: number) => void) {
  if (onProgress) {
    raidPreloadListeners.add(onProgress)
    onProgress(raidPreloadProgress.loaded, raidPreloadProgress.total)
  }
  if (!raidPreloadPromise) {
    const canvasTotal = warmRaidCanvasAssets().length
    const pixiTotal = getRaidPixiBackgroundAssetCount()
    const total = Math.max(1, canvasTotal + pixiTotal)
    let canvasLoaded = raidCanvasAssetWarmComplete ? canvasTotal : 0
    let pixiLoaded = raidPixiAssetWarmComplete ? pixiTotal : 0
    const report = (loaded: number) => {
      raidPreloadProgress = { loaded: Math.min(loaded, total), total }
      for (const listener of raidPreloadListeners) listener(raidPreloadProgress.loaded, total)
    }
    const reportCurrent = () => report(canvasLoaded + pixiLoaded)

    reportCurrent()
    raidPreloadPromise = Promise.all([
      preloadRaidCanvasAssets(loaded => { canvasLoaded = loaded; reportCurrent() }),
      preloadRaidPixiBackgroundAssets(loaded => { pixiLoaded = loaded; reportCurrent() }),
    ]).then(() => report(total)).catch(error => {
      raidPreloadPromise = null
      throw error
    })
  }
  return onProgress ? raidPreloadPromise.finally(() => raidPreloadListeners.delete(onProgress)) : raidPreloadPromise
}

export function getRaidAssetPreloadInitialState(): RaidAssetPreloadState {
  const total = Math.max(1, warmRaidCanvasAssets().length + getRaidPixiBackgroundAssetCount())
  const ready = raidCanvasAssetWarmComplete && raidPixiAssetWarmComplete
  return { status: ready ? 'ready' : 'idle', loaded: ready ? total : 0, total }
}
