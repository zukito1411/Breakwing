import { ComfortControls, comfort, useComfort } from './ComfortControls'
import { goalText } from './sortieGoals'
import { resumeGuest } from './rejoin'
import { guideText } from './flightGuide'
import { creditPilot, teamScore } from './teamScore'
import { GundamPicker } from './GundamPicker'
import { FlightSchool, needsFlightSchool } from './flightSchool'
import { FlightLesson, FlightSchoolDialog } from './FlightSchoolHud'
import { flightSchoolText } from './flightSchoolText'
import { devilFrame } from './devilFraming'
import { advanceReborns, fireReborns, rebornsReady, switchReborns, rivalReborns } from './reborns'
import { drawRebornsFx } from './rebornsFx'
import { advanceDuel, beginDuel, clearStageDuel, duelReady, fireDuel, isDuelBurst } from './duel'
import { drawJusticeFx } from './justiceFx'
import { advanceBurstIntro, burstModel, burstSeconds, burstFocus, type BurstIntro } from './burstIntro'
import { beginChaseStrike, sampleChaseStrike, trackChaseStrike } from './chaseStrikePath'
import { startFreedom, freedomReady, advanceDragoons, fireFreedomRifles, HUNT_START } from './dragoons'
import { EXCALIBUR_HOLD_MS, SpecialPress, startExcalibur, advanceExcalibur, excaliburDamage, epyonCooldown, fireEpyon, switchEpyon } from './epyon'
import { drawChaseWave, drawEpyonWave, drawExcalibur } from './epyonFx'
import { epyonWave, waveSpan } from './epyonWave'
import { advanceWingBeam, fireWingRifles, startWingBeam, wingFiring, wingContact, wingExplosionHits, wingPoint, wingRay, WING_BLAST_RADIUS, WING_BURST_SECONDS } from './wingBeam'
import { drawWingBeam } from './wingBeamRender'
import { bubbleHitDamage, throwKunai, nextCoreRound, startCoreVolley } from './coreVolley'
import { ChaseTouchStick } from './chaseTouchStick'
import { ChaseFlight, inChaseFiringArc } from './chaseFlight'
import { BARRAGE_RETURN_END, BarrageMotion, castingBarrage } from './barrageMotion'
import { ChaseView, chasePilotScale, drawFlightSight } from './chaseView'
import { drawChaseAlerts, drawChaseAttacks, drawChaseBoss } from './chaseWarnings'
import { CoopLink, readCoopInput } from './coopLink'
import { isOrganicBoss } from './destructionProfile'
import { drawDestructionEffects, sparkLength } from './destructionEffects'
import { drawDistantBattle, drawSectorAction, drawRescue, drawResponse, drawDodge } from './fleetAction'
import { flightBrief, flightText } from './flightText'
import { campaignContact } from './campaignContact'
import './flightHud.css'
import { Sortie, damageSource, precisionDodge, recordMark, tickPilotFx, type DamageSource } from './sortie'
import { SquadOrders } from './squadOrders'
import { EnemyTactics } from './enemyTactics'
import { WorldStories } from './worldStories'
import { CRUISE_FLYBY_START, STAGE_ONE_CRUISE_SEQUENCE_END } from './cruiseTiming'
import { HOSTILE_PROJECTILE_COLOR } from './hostileProjectileArt'
import { enemyHullKey } from './enemyHulls'
import { canStreamSector, crewHulls, entryHulls, prepareCarrierEncounter, prepareFlightHulls, streamSector } from './sectorPreparation'
import { mountRaid } from './raidRenderers'
import type { ThreeShipPresentation } from './threeShipPresentation'
import { drawDragoonFallback } from './dragoonFallback'
import { drawLiveHull, liveHullsEnabled, sampleLiveHullDock } from './liveHullBridge'
import { loadHull } from './liveHullAssets'
import { RaidScenePresentation } from './scenePresentation'
import { Capacitor } from '@capacitor/core'
import { commandBossReleaseCue, markBossAttack, playGuestBossAttack, stopBossAttackAudio } from './bossAudio'
import { CarrierAudio } from './carrierAudio'
import { activeRival, advanceRival, advanceRivalExit, beginRivalExit, equipRival, isRivalHull, RIVAL_EXIT_SECONDS, RivalRoute, strikeHits } from './rivals'
import { drawRivalAim, drawRivalMark } from './rivalRender'
import { getRaidBgmTrack, RAID_BGM_LEVEL } from './raidSoundtrack'
import { CARRIER_RECOVERY_SECONDS, sampleCarrierRecovery, shouldRecoverAfterStage, shouldRecoverBeforeEndlessBoss, type CarrierStop } from './carrierRecovery'
import { plantedReach } from './mechStance'
import { carrierStandingY, drawCarrierBoardingForeground, drawCarrierDeck, type CarrierDeckFrame } from './carrierDeck'
import { sampleCarrierBoarding } from './carrierBoarding'
import { ARCHANGEL_LANE_OFFSET, archangelCue, archangelLane } from './archangelFlight'
import { sortieCarrier, sampleCarrierDockBlend, CARRIER_DEPARTURE_START, CARRIER_IGNITION_START, CARRIER_EXIT_SECONDS, CARRIER_LAUNCH_SECONDS, MESIAH_ENTRY_SECONDS, sampleCarrierLaunch } from './carrierLaunch'
import { useCarrierLaunchRequest } from './useCarrierLaunchRequest'
import { preloadCarrierAssets } from './carrierAssets'
import { RaidCarrierBriefing } from './RaidCarrierBriefing'
import { CAMPAIGN_COMMS_UI } from './campaignComms'
import { getCarrierMission } from './carrierMission'
import { getRaidPlayerHullSize } from './playerMuzzle'
import { sampleLaunchFlight } from './raidLaunch'
import { drawRaidMuzzleBloom, recordRaidMuzzleFlash, sampleRaidMuzzleFlash, type RaidMuzzleFlash } from './weaponPresentation'
import { RaidLaunchSequence } from './RaidLaunchSequence'
import { raidAudioPosition, getHullImpactDirection, raidStereoPan, sampleDistantBattle } from './flightEffects'
import { registerSquidBubbleHit } from './bubbleRecoil'
import { createRaidMainShotEmitter } from './playerMuzzle'
import { clampRaidShipSize, getRaidPlayerHitRadius, useRaidShipSize } from './shipSize'
import { ShipSizeControls } from '../../ui/ShipSizeControls'
import { getRaidShipBaseVisualKey } from './shipArtwork'
import { absorbRaidFighterShield, advanceRaidFighterDefense, advanceRaidFighterFire, advanceRaidFighterY, commitRaidFighterManeuver, createRaidScoutCruise, FIGHTER_FIRE_FLASH, FIGHTER_FIRE_WARNING, fireRaidFighter, getRaidFighter, getRaidCruiseHullHp, getRaidFighterDurability, getRaidFighterPathX, getRaidFighterPhaseShift, getRaidFighterVolleyScale, getRaidRamAttackLane, getRaidReserveVariant, getRaidScoutHp, getRaidScoutWingSlot, getRaidStageEncounter, getRaidWingSize, getRaidWingSlot, isRaidFighterPhased, isRaidScout, LEGACY_FIGHTER_COUNT, RAID_MINI_BOSS_HP_SCALE, RAID_SCOUT_OPENING_SECONDS, RAID_SCOUT_WING_SIZE, RAID_STAGE_ENEMY_LIMIT } from './stageEncounters'
import { compromisedPattern, scarPilot, servicePilot, strikeBoss, updateFracture } from './structuralDamage'
import { drawBossImpact, isRaidBossShielded, recordBossImpact } from './bossDamageFx'
import { prefersRaidReducedMotion } from './commandBossRender'
import { drawIncomingHazard, drawRecoveryCue, findIncomingHazard, needsRepair, passesNearPilot } from './flightCues'
import devilMouths from './devilMouths.json'
import { DEVIL_BITE, commitSpecial, forEachVenomCloud, mirageLane, miragePattern, serpentPattern, serpentRecovery, specialRoll, squidPressure, squidRecovery, watchBossTarget } from './bossTactics'
import { advanceCommandBoss, sampleCommandBossCloak, getCommandBossProfile, getCommandBossHpScale, interruptCommandBoss, isCommandBeam, COMMAND_SHOT_LIMIT, COMMAND_WARNING, COMMAND_FIRED } from './commandBoss'
import { getCampaignBossKind, getGenericBossArt } from './bossCatalog'
import { pickGameplayWreckVariant } from './wreckVariety'
import { ascentPitch, getRaidStageEntrySeconds, isPlanetDeparture } from './journey'
import { COSMIC_REGIONS, cosmicRegionIndex } from './cosmos'
import { raidRevealGain } from './sectorAtmosphere'
import { CosmosPresentation } from './CosmosPresentation'
import { missileLaunchScale, homingCruiseSpeed, missileVisualScale } from './missilePresentation'
import { MissileSmokeTrails } from './missileSmoke'
import { impactFrameProgress, explosionDiameter, impactAlpha, rippleLifetime, rippleReplacement } from './combatFeel'
import { useDoorCallback, useDoorState, useSpaceDoor } from '../../ui/SpaceDoor'
import { getLanguageText, getRaidText } from '../../../i18n'
import { getCommandText } from '../../../commandText'
import { FleetAudio } from '../fleetAudio'
import { FleetRadio } from '../FleetRadio'
import type { LanguageCode } from '../../../i18n'
import { isCreatorPlayerName, submitLeaderboardScore } from '../../../leaderboards'
import { getEquippedShipCosmetics, hasProgressionUnlockOverride, isCoreLanderUnlocked, isCoreLanderModelUnlocked, loadProgress, saveProgress, setCoreLanderModel, type CoreLanderModel } from '../../../progression'
import type { RunResult, RunStatus, ShipCosmeticEquipState } from '../../../progression'
import { RAID_ELITE_SPRITE_COUNT, getRaidAlienSpriteUrl, getRaidEliteSpriteUrl, RaidShipPickerPreview, RaidShipSprite } from '../RaidShipSprite'
import { getGameAudioMixSettings, getGameSoundBgmDuckProfile, getGameSoundEnabled, getGraphicsQuality, getPublicAssetUrl, playGameSound, playRaidCue, registerGameSoundDucker, setGameAudioMixSettings, setGraphicsQuality, stopBGM, stopGameSounds } from '../sound'
import type { AudioMixSettings, GraphicsQuality } from '../sound'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supportsChase, useRaidFlightView } from './flightView'
import { FlightViewControls } from '../../ui/FlightViewControls'
import { GameDialog } from '../../ui/GameDialog'
import { GameButton } from '../../ui/GameButton'
import { ExitConfirmationDialog } from '../../ui/ExitConfirmationDialog'
import { ControllerFlightHints } from '../../ui/GameMenuHints'
import { vibratePilot, ControllerButton, RaidControllerInput, controllerDirection, isControllerActive, useControllerActive, type RaidController } from '../../../controllers'
import { ControllerMenuNavigation, confirmControllerControl, dismissControllerDialog, foregroundDialog, getMenuControls, markControllerMenuInput } from '../../ui/controllerMenu'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { RAID_OTHER_ASSET_PATHS, RAID_PLAYER_LASER_HEAD_STOPS, RAID_SNAKE_FANG_GLOW_STOPS, RAID_SQUID_BUBBLE_STOPS, RAID_SQUID_INK_STOPS, RAID_VENOM_SPIT_STOPS, getEnemyCanvasSize, getDerelictWreckVariantData } from './assets'
import { playCoreLanderPhysicalAttackSound, playPickupVoiceLine, warmPickupVoiceSamples } from './audio'
import { PixiRaidBackground, RAID_BOSS_BACKGROUND_THEME_FINAL, RAID_BOSS_BACKGROUND_THEME_SNAKE, RAID_BOSS_BACKGROUND_THEME_SQUID, drawVolcanicWorldForegroundClouds, drawWateryWorldForegroundClouds, getRaidCameraShakeOffset, isVolcanicWorldTheme, isWateryWorldTheme } from './background'
import { DEFAULT_RAID_PALETTE, type RaidPalette } from './raidPalette'
import { forEachDevilBossBeamLane, forEachFinalBossBeamLane, getDevilBossBeamRadius, getDevilBossChargeDuration, getFinalBossBeamLaneCount, getFinalBossBeamRadius } from './bossAttacks'
import { clearNormalEnemyRasters, drawRaidEliteFighterBar, drawRaidEnemy, getNormalEnemyFilter, pruneNormalEnemyRasters } from './bossRender'
import { ALLY_PLAYER_COLOR, ASTEROID_CLUSTER_SPAWN_DELAY_SECONDS, ASTEROID_CLUSTER_WARNING_SECONDS, BOSS_COLORS, BOSS_ENTRANCE_SLAM_SECONDS, BOSS_ENTRANCE_SLOWMO_SCALE, BOSS_RESPAWN_SECONDS, BOSS_RUSH_ATTACK_COOLDOWN_SCALE, BOSS_RUSH_ENTRY_SPEED_SCALE, BOSS_RUSH_MOTION_SCALE, BOSS_RUSH_SPECIAL_RECHARGE_SCALE, BOSS_RUSH_STAGES, CORE_LANDER_AOE_RADIUS, DARK_ENEMY_COLORS, DEG, DEVIL_BOSS_MAX_STAGE_GAP, DEVIL_BOSS_MIN_STAGE_GAP, DIFFICULTY_CONFIGS, ELITE_POWER_DROP_CHANCE, EMPTY_WEAPON_FLAGS, EMPTY_WEAPON_TIMERS, FINAL_BOSS_BEAM_CHARGE_SECONDS, FINAL_BOSS_BEAM_LIFE_SECONDS, FORCE_FIELD_ARMOR, GAMEPLAY_ALERT_SNAPSHOT_INTERVAL_MS, GAMEPLAY_SNAPSHOT_INTERVAL_MS, BARRAGE_RECOVERY_SECONDS, GOD_GUNDAM_BARRAGE_DURATION_SECONDS, GOD_GUNDAM_BARRAGE_HIT_INTERVAL_SECONDS, GOD_GUNDAM_DEFEAT_HOLD_SECONDS, GOD_GUNDAM_MELEE_DAMAGE_PER_SECOND, GOD_GUNDAM_MELEE_EXHAUST_COOLDOWN_SECONDS, GOD_GUNDAM_MELEE_EXHAUST_LIMIT_SECONDS, GOD_GUNDAM_MELEE_HEAT_RECOVERY_PER_SECOND, GOD_GUNDAM_MELEE_VISUAL_DURATION_SECONDS, GOD_GUNDAM_MELEE_VISUAL_INTERVAL_SECONDS, HEIGHT, HOMING_RETARGET_SECONDS, HOMING_RETARGET_STAGGER_SECONDS, IDLE_SNAPSHOT_INTERVAL_MS, MAX_ASTEROIDS, MAX_ION_STRIKES, MAX_METEORS, MAX_RAID_STAGE, MAX_WRECKS, MESIAH_DRONE_FIRE_INTERVAL_SECONDS, MESIAH_ROCKET_FIRE_INTERVAL_SECONDS, MINI_BOSS_COLORS, MULTIPLAYER_BOSS_HP_MULTIPLIER, MULTIPLAYER_CONNECTION_CHECK_MS, MULTIPLAYER_CORRECTION_DRAIN_RATE, MULTIPLAYER_ENTITY_MARGIN, MULTIPLAYER_GUEST_SNAP_DISTANCE_SQ, MULTIPLAYER_GUEST_STALE_MS, MULTIPLAYER_HEARTBEAT_INTERVAL_MS, MULTIPLAYER_HEARTBEAT_TIMEOUT_MS, MULTIPLAYER_MAX_ASTEROIDS, MULTIPLAYER_MAX_BUFFERED_BYTES, MULTIPLAYER_MAX_ENEMIES, MULTIPLAYER_MAX_ENEMY_SHOTS, MULTIPLAYER_MAX_GUEST_CORRECTION, MULTIPLAYER_MAX_ION_STRIKES, MULTIPLAYER_MAX_METEORS, MULTIPLAYER_MAX_POWERUPS, MULTIPLAYER_MAX_RIPPLES, MULTIPLAYER_MAX_SHOTS, MULTIPLAYER_MAX_SPARKS, MULTIPLAYER_MAX_WRECKS, MULTIPLAYER_REMOTE_BUFFER_MAX, MULTIPLAYER_REMOTE_CORRECTION_BLEND, MULTIPLAYER_REMOTE_INPUT_BLEND, MULTIPLAYER_REMOTE_INPUT_SNAP_DISTANCE_SQ, MULTIPLAYER_STATE_LOST_MS, MULTIPLAYER_STATE_STALE_MS, NORMAL_POWER_DROP_COOLDOWN, NUKE_FLASH_SECONDS, NUKE_MISSILE_SECONDS, PLAYER_COLOR, PLAYER_MAX_RANK, POWER_PITY_KILLS, RAID_BACKGROUND_THEME_COUNT, RAID_CHECKPOINTS, RANDOM_EVENT_WARNING_SECONDS, SHIP_OPTIONS, SIDE_VALUES, SPACE_ET_PASSIVE_FORCE_FIELD_CHARGES, SPIEGEL_KUNAI_DAMAGE_MULTIPLIER, SPIEGEL_KUNAI_SPLASH_DAMAGE_MULTIPLIER, SPIEGEL_SHADOW_CLONE_OFFSET, STAGE_CLEAR_SECONDS, STAGE_ENTRY_SECONDS, VICTORY_BLACKOUT_SECONDS, WEAPON_FIRE_INTERVALS, WEAPON_KEYS, WEAPON_STACK_CAPS, WIDTH, getBossRushStage, getNextBossRushStage, getShipSpriteSize, pickEndlessBossKind, shouldForceLocalDerelictWreckTest, shouldForceLocalDevilBossTest } from './constants'
import { drawBossAttackZones, drawAsteroidHazard, drawAsteroidWarning, drawDerelictWreck, drawDevilChargeWarnings, drawFinalChargeLines, drawGodGundamPassiveStrikes, drawMeteorHazard, drawNukeBlast, drawNukeMissile, drawNukeTarget, drawHomingTargetLock, drawPowerUpCanvas, drawRandomEventWarning, getHomingMissileSprite, getNukeMissilePoint, godBarrageDamageTargetsScratch } from './effectsRender'
import { BLACK_HOLE_CAPTURE_SECONDS, beginCanvasGravityWarp, endCanvasGravityWarp, gravityWarp, recordBlackHoleCapture, resetCanvasGravityWarp, sampleBlackHoleCapture, type GravityField } from './blackHoleDistortion'
import { beginCruiseEliteAttack, CRUISE_BOSS_APPROACH_SECONDS, cruiseEliteShouldWithdraw, fireCruiseCrossfire, fireCruiseEliteAttack, getCampaignCruiseSeconds, getCruiseEncounter, getCruiseOpeningLayout, getCruiseWingSize, placeCruiseWing } from './cruiseEncounters'
import { drawCruiseAttackWarnings, drawCruiseCrossfireStatus, drawRaidFighterDefense, drawRaidFighterShield } from './cruiseEncounterRender'
import { drawBlackHole, drawIonStrike, drawIonStorm, drawSolarFlare } from './eventRender'
import {
  advanceRaidEventShot, createAsteroidHazard, crossesEventHorizon, getAsteroidClusterInterval, getAsteroidHp,
  FIRST_BLACK_HOLE_CRUISE_SECONDS, FIRST_BLACK_HOLE_STAGE, MAX_CONCURRENT_RAID_EVENTS,
  getBlackHole, getRaidAmbushLane, getRaidAmbushWaveSize, getRandomEventDuration, getRandomEventInterval,
  getSolarWave, ION_STRIKE_DURATION, ION_STRIKE_WARMUP, ION_VOLLEY_SPACING, ionStrikeHalfWidth, ionStrikeIsLive,
  pickNextRandomRaidEventKind, pullIntoBlackHole, RAID_AMBUSH_WAVE_SPACING, SOLAR_WAVE_COUNT, solarWaveHits, splitAsteroidHazard,
} from './events'
import { RAID_FX_CANVAS_CONTEXT_SETTINGS, getRaidGraphicsProfile, makeRaidViewportMetrics } from './graphics'
import { createRaidVisibilityBounds, raidObjectInView } from './visibility'
import { isGpuEnemyShot, isRivalWeapon, isGpuPlayerShot } from './gpuForeground'
import { getGpuBossProjectileSpec } from './gpuBossProjectiles'
import type { GpuBossProjectileSpec } from './gpuBossProjectiles'
import { applyRaidBossArtwork, isRaidBossArtSolid, COMBAT_TILE, drawRaidCombatTexture, getRaidCombatFrame, getRaidExplosionFrame, getRaidProjectileMaterial, getRaidProjectileTexture, isWarmRaidEffectColor, sharesPlayerProjectileArt } from './combatArt'
import { clearRaidSpatialHash, createRaidSpatialHash, insertRaidSpatialHash, queryRaidSpatialHash } from './spatialHash'
import type { RaidViewportMetrics } from './graphics'
import { clearPickupLoadout, extendLoadoutForSuperBoss, getPowerScore, resetStageLoadout } from './loadout'
import { acquireHomingTarget, animateStageClearPlayer, orbitStation, applyStartingStageLevel, fullyBuffRaidPlayer, getCoreLanderFireInterval, getGodGundamBarrageBossDamage, getGodGundamBarrageDamageMultiplier, getGodGundamMeleeDamagePerSecond, getGodGundamMeleeRange, getGodGundamPassivePose, getGodGundamStageAttackBonus, getNukeBossDamage, getNukeCooldownSeconds, getPlayerBaseAttack, getSpiegelShadowCloneDamageMultiplier, hasSpiegelShadowClones, isCoreLanderBurning, levelUpPlayer, movePlayerWithInput, revivePlayerForBossClear, updatePlayerTimers } from './mechanics'
import { clampNetworkVelocity, cloneAsteroid, cloneDerelictWreck, cloneEnemy, cloneIonStrike, cloneMeteor, cloneRaidRandomEvent, cloneVec, compactMotion, compactPlayer, compactVec, getBufferedAsteroidVisuals, getBufferedEnemyVisuals, getBufferedPlayerVisual, getConnectionLabel, getGuestShotTtlMs, getOwnCorrectionBlend, getPlayerPickupAudioKind, hasClearedRaidInProgress, isNetworkVisible, keepNetworkVisibleInPlace, reconcilePlayerVisual, roundNetworkNumber, updateDerelictWreckMotion } from './network'
import { getRaidBankingFrame } from './bankingArt'
import { drawRaidOptions, drawRaidPlayer, getCoreBlastSprite, getMesiahEscortAim, getRaidPlayerFlightBank, updateMesiahDrones, updateMesiahScoutDrones, warmRaidBankingArt } from './playerRender'
import { prepareSectorBosses, getRaidAssetPreloadInitialState, preloadGradiusRaidAssets, warmRaidGeneratedEffectSprites } from './preload'
import { activateScoutSupportPickup, refitDockedGundam, clonePlayer, getCheckpointStage, getDefaultPlayerVisualShipKey, getGodGundamGameplayRenderSize, getHighScore, getInitialPlayer, getOptionSupportStacks, getPlayerCoreLanderCombatModel, getRaidGundamName, getRaidPlayerVisualShipKey, getShipByKey, getUnlockedStage, isCoreLanderAoeShot, isGodGundamBarragePilot, normalizeMesiahDrones, normalizeMesiahScoutDrones, powerColor, sanitizePlayerVisualShipKey, saveCheckpointStage, saveHighScore, saveUnlockedStage } from './state'
import type { AsteroidHazard, BossKind, BossMessage, CameraShakeState, CoreLanderCombatModel, DerelictWreck, Enemy, EnemySpawnProfile, GamePhase, GodGundamBarrage, GodGundamPassiveStrike, IonStrike, MeteorHazard, MiniBossKind, MirageBossKind, MultiplayerAsteroidSnapshot, MultiplayerConnectionQuality, MultiplayerEnemySnapshot, MultiplayerHostState, MultiplayerInput, MultiplayerPlayerSnapshot, NukeImpact, NukeStrike, Player, PowerKind, PowerUp, RaidAssetPreloadState, RaidBgmMode, RaidDifficulty, RaidMode, RaidMultiplayerSession, RaidRandomEvent, RaidRandomEventKind, RelayGameMessage, Ripple, ShipOption, Shot, Snapshot, Spark, Vec, WeaponKey } from './types'
import { acquireRipple, acquireSpark, buildEnemyCollisionBuckets, clamp, collectShotCollisionCandidates, compactInPlace, createEnemyCollisionBuckets, distSq, drawRadialEllipse, getCachedProjectileOrbSprite, getCachedProjectileTrailSprite, getEliteEnemyChance, getMaxActiveEliteEnemies, pickEliteEnemyKind, readRaidPalette, recycleRipple, recycleRippleList, recycleSpark, recycleSparkList, takeLastFilteredMapped, updateRipplesInPlace, updateSparksInPlace } from './utils'
import type { EnemyCollisionBuckets } from './utils'
import { RaidFrameTimings } from './frameTimings'
import { startRaidFrameLoop } from './frameLoop'

const canvasBossArtSpec: GpuBossProjectileSpec = { kind: 'squidBubble', width: 0, height: 0, rotation: 0, alpha: 1, x: 0, y: 0 }

let shotId = 1

let enemyId = 1

let meteorId = 1

let ionStrikeId = 1

let wreckId = 1

let powerId = 1

let godMeleeStrikeId = 1

const NORMAL_RAID_DEVIL_BONUS_STAGE = MAX_RAID_STAGE + 1

const NORMAL_RAID_DEVIL_BONUS_CHANCE = 0.35

const BOSS_RUSH_NEXT_BOSS_DELAY_SECONDS = 0.35

const DEVIL_ASSIST_DAMAGE_SCALE = 0.28

const DEVIL_ASSIST_KEYS = new Set<string>()

// Convert stick strength to target distance for the existing pointer movement rate.
const GAMEPAD_POINTER_LEAD = 48 / 10.5
// Cut back to the crew as the recovery clamps engage.
const CHASE_APPROACH_SECONDS = 4.9

// The normal timer loop is suspended during clears and entries. Keep
// formation motion running without firing or depleting the loadout.
function followPlanetExit(pilot: Player, enemies: Enemy[], dt: number, small: boolean, landscape: boolean, chase: boolean) {
  if (pilot.ship.key === 'mesiah') updateMesiahDrones(pilot,enemies,dt,small,chase)
  if (pilot.optionStacks || pilot.mesiahScoutDrones?.some(scout => scout.active))
    updateMesiahScoutDrones(pilot,enemies,dt,small,landscape,chase)
}

function planetClearProgress(remaining: number, stage: number, mode: RaidMode, enemies: Enemy[]) {
  if (remaining <= 0) return undefined
  const boss = mode === 'endless' ? enemies.find(e => e.isBoss)?.bossKind : undefined
  return isPlanetDeparture(stage,mode,boss) ? clamp(1 - remaining / STAGE_CLEAR_SECONDS,0,1) : undefined
}

function getRaidEnemyScoreValue(enemy: Enemy, wave: number) {
  if (enemy.bossKind === 'devil') return 150000
  if (enemy.bossKind === 'final') return 100000
  if (enemy.bossKind === 'snake') return 65000
  if (enemy.bossKind === 'squid') return 25000
  if (enemy.isBoss) return 2800 + wave * 220
  if (enemy.isMiniBoss || enemy.eliteFighter) return 260 + wave * 32
  return 95 + wave * 14
}

function isCoreLanderRaidPlayer(player: Player | null | undefined) {
  return player?.ship.key === 'coreLander'
}

function getNormalRaidDevilAssistModel(player: Player, progress: ReturnType<typeof loadProgress>): CoreLanderCombatModel | null {
  if (player.ship.key !== 'coreLander') return null
  const model = getPlayerCoreLanderCombatModel(player, progress)
  if (model === 'godGundam') return 'spiegel'
  if (model === 'spiegel') return 'godGundam'
  return 'godGundam'
}

function strikePoint(strike:NukeStrike) {
  return strike.startLift===undefined ? getNukeMissilePoint(strike)
    : sampleChaseStrike(strike,strike.age/strike.duration,{x:0,y:0,lift:0})
}

// Sample the same press as the activation check. Only this small readout
// changes while charging, regardless of the main HUD's snapshot cadence.
function SpecialHoldMeter({press, pilot, side}: {press:SpecialPress; pilot:Player; side:'P1'|'P2'}) {
  const [tenths,setTenths]=useState(0)
  useEffect(()=>{
    press.onProgress=fraction=>setTenths(Math.floor((fraction ?? 0)*EXCALIBUR_HOLD_MS/100))
    return ()=>{press.onProgress=undefined}
  },[press])
  if(!tenths || pilot.hp<=0 || pilot.specialCooldown>0)return null
  const model=pilot.visualShipKey
  const skill=model==='reborns'?'REDLINE':model==='infiniteJustice'?'Talon Dive':model==='strikeFreedom'?'Full Burst'
    :model==='epyon' && !pilot.epyon?.excaliburCooldown?'Excalibur':null
  if(!skill)return null
  const seconds=tenths/10, duration=EXCALIBUR_HOLD_MS/1000
  return (
    <div className="raid__hold-meter" data-pilot={side} role="progressbar"
      data-skill={model} aria-label={side+' '+skill}
      aria-valuemin={0} aria-valuemax={duration} aria-valuenow={seconds}>
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" />
        <circle cx="22" cy="22" r="19" pathLength="1" strokeDasharray="1"
          strokeDashoffset={1-seconds/duration} transform="rotate(-90 22 22)" />
      </svg>
      <strong>{seconds.toFixed(1)}</strong><small>/ {duration}s</small>
    </div>
  )
}

export function GradiusRaid({
  onClose,
  initialMode = 'campaign',
  testFlight,
  multiplayerSession,
  sameScreenCoop = false,
  sameScreenGuestShipKey = 'fast',
  sameScreenGuestModel,
  initialShipKey,
  playerName,
  language = 'en',
  onRunComplete,
}: {
  onClose: (destination?: 'title') => void
  testFlight?: { shipKey: string; visualKey: string }
  initialMode?: RaidMode
  multiplayerSession?: RaidMultiplayerSession | null
  sameScreenCoop?: boolean
  sameScreenGuestShipKey?: string
  sameScreenGuestModel?: CoreLanderModel
  initialShipKey?: string
  playerName: string
  language?: LanguageCode
  onRunComplete?: (result: RunResult, retry?: (onStarted: () => void) => void) => void
}) {
  const initialRaidMode: RaidMode = multiplayerSession || sameScreenCoop ? 'campaign' : initialMode
  const hangarTrial = !sameScreenCoop && !multiplayerSession ? testFlight : undefined
  const initialShip = getShipByKey(hangarTrial?.shipKey ?? initialShipKey)
  const trialArtwork = hangarTrial && sanitizePlayerVisualShipKey(initialShip.key, hangarTrial.visualKey)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [selectedShipKey, setSelectedShipKey] = useState(initialShip.key)
  const chaseAllowed = supportsChase(selectedShipKey) &&
    (!sameScreenCoop || supportsChase(sameScreenGuestShipKey)) &&
    !multiplayerSession?.players.some(p => !supportsChase(p.shipKey))
  const [flightView, setFlightView] = useRaidFlightView(chaseAllowed)
  const landscape = flightView !== 'vertical'
  const flightViewRef = useRef(flightView)
  flightViewRef.current = flightView
  const controllerActive = useControllerActive()
  const options = useComfort()
  const [touchStick] = useState(() => new ChaseTouchStick())
  const stickRingRef = useRef<HTMLDivElement | null>(null)
  const [flight] = useState(() => new ChaseFlight())
  const [wingFlight] = useState(() => new ChaseFlight())
  const guestChaseRef = useRef<boolean | undefined>(undefined)
  const networkChaseRef = useRef<boolean | undefined>(undefined)
  const networkLevelFieldRef = useRef(false)
  const [chaseCamera] = useState(() => new ChaseView(flight))
  const [barrageMotion] = useState(() => [new BarrageMotion(), new BarrageMotion()])
  const shipSize = useRaidShipSize()
  const shipSizeRef = useRef(shipSize)
  shipSizeRef.current = shipSize
  // Only the side camera uses a quarter-turned playfield. The chase lens
  // shares portrait input axes while the HUD and device stay landscape.
  const landscapeRef = useRef(flightView === 'landscape')
  const [shipRendererError, setShipRendererError] = useState<string | null>(null)
  const shipHostRef = useRef<HTMLDivElement | null>(null)
  const shipsRef = useRef<ThreeShipPresentation | null>(null)
  const pixiBackgroundHostRef = useRef<HTMLDivElement | null>(null)
  const pixiBackgroundRef = useRef<PixiRaidBackground | null>(null)
  const rendererPreparationRef = useRef<Promise<boolean> | null>(null)
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const exhaustCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const carrierDeckCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const carrierDeckAgeRef = useRef(0)
  const fxCanvasContextRef = useRef<CanvasRenderingContext2D | null>(null)
  const perfHudRef = useRef<HTMLDivElement | null>(null)
  const [showPerfHud, setShowPerfHud] = useState(() => {
    try { return typeof window !== 'undefined' && window.localStorage.getItem('raid-show-fps') === '1' }
    catch { return false }
  })
  const showPerfHudRef = useRef(showPerfHud)
  showPerfHudRef.current = showPerfHud
  const frameTimingsRef = useRef<RaidFrameTimings | null>(null)
  if (!frameTimingsRef.current) frameTimingsRef.current = new RaidFrameTimings()
  // Present at the display's native rAF cadence. Graphics quality and render
  // resolution remain the player's selection, never an automatic FPS fallback.
  const perfBudgetRef = useRef({
    windowStart: 0, ticks: 0, frames: 0, simMs: 0, drawMs: 0, maxFrameMs: 0,
    backgroundMs: 0, gpuSubmitMs: 0, canvasMs: 0, bossMs: 0,
  })
  const drawCostsRef = useRef({ backgroundMs: 0, gpuSubmitMs: 0, canvasMs: 0, bossMs: 0 })
  const lastTimeRef = useRef(0)
  const lastRenderTimeRef = useRef(0)
  const lastVisualRetirementRef = useRef(0)
  const graphicsQualityRef = useRef<GraphicsQuality>(getGraphicsQuality())
  const viewportMetricsRef = useRef<RaidViewportMetrics | null>(null)
  const fxCanvasSmoothingQualityRef = useRef<ImageSmoothingQuality | null>(null)
  const snapshotKeyRef = useRef('')
  const paletteRef = useRef<RaidPalette>(DEFAULT_RAID_PALETTE)
  const paletteClassRef = useRef('')
  const cameraShakeRef = useRef<CameraShakeState>({ until: 0, duration: 0, strength: 0, seed: 0 })
  const cameraShakeAppliedRef = useRef(false)
  const keysRef = useRef(new Set<string>())
  const pointerTargetRef = useRef<Vec | null>(null)
  const pointerVisualRef = useRef<Vec | null>(null)
  const steeringPointerIdRef = useRef<number | null>(null)
  const controllerInputRef = useRef(new RaidControllerInput())
  const controllerNavigationRef = useRef(new ControllerMenuNavigation())
  const controllerTargetsRef = useRef<{ p1: Vec | null; p2: Vec | null }>({ p1: null, p2: null })
  const selectedShipRef = useRef<ShipOption>(initialShip)
  // useRef arguments are evaluated on every HUD render. Read saves once
  // here and keep the explicit refreshes at launch and loadout changes.
  const [initialProgress] = useState(loadProgress)
  const progressRef = useRef(initialProgress)
  const practiceStageRef = useRef<number | null>(null)
  const lastHitRef = useRef<RunResult['lastHit']>(undefined)
  const [drillStage,setDrillStage] = useState(1)
  const practiceStart = (stage: number) => practiceStageRef.current ?? getBossRushStage(stage)
  const nextBoss = (stage: number) => practiceStageRef.current === null ? getNextBossRushStage(stage) : null
  const rememberTutorial = useCallback((choice: 'skipped' | 'completed') => {
    const progress = loadProgress()
    if (progress.raidTutorial === 'completed' || progress.raidTutorial === choice) return
    progress.raidTutorial = choice
    progressRef.current = progress
    try { saveProgress(progress) } catch { /* Keep playing if storage is unavailable. */ }
  }, [])
  const shipCosmeticsCacheRef = useRef(new Map<string, { progress: ReturnType<typeof loadProgress>, cosmetics: Required<ShipCosmeticEquipState> }>())
  const [rejoinSeconds, setRejoinSeconds] = useState(0)
  const [coopLink] = useState(() => new CoopLink())
  const pendingCoopStateRef = useRef<MultiplayerHostState|null>(null)
  const guestInputAckRef = useRef<{seq:number;x:number;y:number}|undefined>(undefined)
  const multiplayerSessionRef = useRef<RaidMultiplayerSession | null>(multiplayerSession ?? null)
  const sameScreenCoopRef = useRef(sameScreenCoop)
  const sameScreenGuestShipKeyRef = useRef(sameScreenGuestShipKey)
  const multiplayerStartedRef = useRef(false)
  const multiplayerStateSeqRef = useRef(0)
  const multiplayerLastAppliedSeqRef = useRef(0)
  const multiplayerLastSendRef = useRef(0)
  const multiplayerLastSnapshotApplyRef = useRef(0)
  const multiplayerLastHostStateRef = useRef<Player | null>(null)
  const multiplayerLastHostPacketTimeRef = useRef(0)
  const multiplayerHostVisualVelocityRef = useRef<Vec>({ x: 0, y: 0 })
  const multiplayerHostSnapshotBufferRef = useRef<MultiplayerPlayerSnapshot[]>([])
  const multiplayerEnemySnapshotBufferRef = useRef<MultiplayerEnemySnapshot[]>([])
  const multiplayerAsteroidSnapshotBufferRef = useRef<MultiplayerAsteroidSnapshot[]>([])
  const multiplayerLastHeartbeatRef = useRef(0)
  const multiplayerHeartbeatSentAtRef = useRef(0)
  const multiplayerLastConnectionCheckRef = useRef(0)
  const multiplayerRttRef = useRef<number | null>(null)
  const multiplayerLastGuestInputAtRef = useRef(0)
  const multiplayerConnectionQualityRef = useRef<MultiplayerConnectionQuality>('good')
  const [specialPress] = useState(() => [new SpecialPress(),new SpecialPress()])
  const localHeldSpecialRef = useRef(false)
  const remoteHeldSpecialRef = useRef(false)
  const remoteChargeRef = useRef(0)
  const multiplayerLocalNukeRef = useRef(0)
  const multiplayerRemoteNukeRef = useRef(0)
  const multiplayerHandledRemoteNukeRef = useRef(0)
  const coOpRunRef = useRef(Boolean(multiplayerSession || sameScreenCoop))
  const remoteKeysRef = useRef(new Set<string>())
  const remotePointerTargetRef = useRef<Vec | null>(null)
  const remotePointerVisualRef = useRef<Vec | null>(null)
  const remotePlayerRef = useRef<Player | null>(null)
  const isCoOpActive = () => Boolean(multiplayerSessionRef.current || sameScreenCoopRef.current)
  // Accumulated position error between local prediction and host state � drained gradually each frame
  const guestPositionCorrectionRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  // Locally predicted shots for the guest (shown immediately, cleared when host confirms them)
  const guestLocalShotsRef = useRef<Array<Shot & { spawnedAt: number }>>([])
  // When non-null, pushShot writes to this array instead of shotsRef (used for local prediction capture)
  const fireCaptureRef = useRef<Shot[] | null>(null)
  const victoryPendingRef = useRef(false)
  const victoryBlackoutRef = useRef(0)
  // Local fire cooldowns for guest prediction � independent from network-synced player cooldowns
  const guestLocalFireCooldownRef = useRef(0)
  const guestLocalWeaponCooldownsRef = useRef<Record<WeaponKey, number>>({ ...EMPTY_WEAPON_TIMERS })
  // Stable ref to firePlayer so predictGuestPlayer can call it without a forward-declaration issue
  const firePlayerRef = useRef<(player: Player) => void>((_p: Player) => {})
  const [initialPlayer] = useState(() => getInitialPlayer())
  const playerRef = useRef<Player>(initialPlayer)
  const devilAssistPlayerRef = useRef<Player | null>(null)
  const devilAssistMoveTargetRef = useRef<Vec | null>(null)
  const devilAssistEntryRef = useRef(0)
  const leaderboardSubmittedRef = useRef(false)
  const runStartTimeRef = useRef(performance.now())
  const sceneryRunTokenRef = useRef(runStartTimeRef.current)
  const runReportedRef = useRef(false)
  const enemiesDestroyedRef = useRef(0)
  const bossesDefeatedRef = useRef(0)
  const devilBossEncounteredRef = useRef(false)
  const devilBossDefeatedRef = useRef(false)
  const devilBossNextEligibleStageRef = useRef(1)
  const devilPreBuffRankRef = useRef(1)
  const normalRaidDevilBonusEligibleRef = useRef(false)
  const normalRaidDevilBonusTriggeredRef = useRef(false)
  const [selectedDifficulty, setSelectedDifficulty] = useState<RaidDifficulty>('normal')
  const raidDifficultyRef = useRef<RaidDifficulty>('normal')
  const scoreMultRef = useRef(1)
  const enemyHpMultRef = useRef(1)
  const enemyDamageMultRef = useRef(1)
  const pickupsCollectedRef = useRef(0)
  const nukesUsedRef = useRef(0)
  const shotsRef = useRef<Shot[]>([])
  const missileSmokeRef = useRef<MissileSmokeTrails | null>(null)
  const muzzleFlashesRef = useRef<RaidMuzzleFlash[]>([])
  const enemyShotsRef = useRef<Shot[]>([])
  const expiredSquidBubblesRef = useRef<Shot[]>([])
  const spawnedSquidBubblesRef = useRef<Shot[]>([])
  const spawnedAsteroidsRef = useRef<AsteroidHazard[]>([])
  const enemiesRef = useRef<Enemy[]>([])
  const enemyCollisionBucketsRef = useRef<EnemyCollisionBuckets>(createEnemyCollisionBuckets())
  const largeEnemyCollisionRef = useRef<Enemy[]>([])
  const shotCollisionCandidatesRef = useRef<Enemy[]>([])
  const bubbleCollisionHashRef = useRef(createRaidSpatialHash<Shot>())
  const asteroidCollisionHashRef = useRef(createRaidSpatialHash<AsteroidHazard>())
  const wreckCollisionHashRef = useRef(createRaidSpatialHash<DerelictWreck>())
  const asteroidsRef = useRef<AsteroidHazard[]>([])
  const meteorsRef = useRef<MeteorHazard[]>([])
  const ionStrikesRef = useRef<IonStrike[]>([])
  const wrecksRef = useRef<DerelictWreck[]>([])
  const lastWreckVariantRef = useRef(-1)
  const powerUpsRef = useRef<PowerUp[]>([])
  const sparksRef = useRef<Spark[]>([])
  const ripplesRef = useRef<Ripple[]>([])
  const homingTargetsRef = useRef<Map<number, Enemy>>(new Map())
  const phaseRef = useRef<GamePhase>('select')
  const raidModeRef = useRef<RaidMode>(initialRaidMode)
  const stageRef = useRef(1)
  const journeyStageAgeRef = useRef(0)
  const cruiseLanguageRef = useRef(language)
  cruiseLanguageRef.current = language
  const waveRef = useRef(1)
  const spawnTimerRef = useRef(0.5)
  const formationTimerRef = useRef(1.8)
  const scoutCruiseRef = useRef(createRaidScoutCruise())
  const wingSerialRef = useRef(0)
  const reserveSerialRef = useRef(0)
  const bossTimerRef = useRef(28)
  const rivalRouteRef = useRef<RivalRoute | null>(null)
  const guestRivalRef = useRef<string | undefined>(undefined)
  const spawnLockRef = useRef(0)
  const powerDropCooldownRef = useRef(0)
  const finalBossSupportDropTimerRef = useRef(18 + Math.random() * 12)
  const killsSincePowerRef = useRef(0)
  const bossAlertRef = useRef(0)
  const bossMessageRef = useRef<BossMessage>(null)
  const bossEntranceSlamRef = useRef(0)
  const stageClearRef = useRef(0)
  const stageEntryRef = useRef(0)
  const orbitEntryRef = useRef(false)
  const initialLaunchRef = useRef(false)
  const carrierStopRef = useRef<CarrierStop | null>(null)
  const hostileContactSeenRef = useRef(false)
  const markHostileContactSeen = useCallback(() => { hostileContactSeenRef.current = true }, [])
  const queuedBossRef = useRef<BossKind | null>(null)
  const guestRecoveryPendingRef = useRef(false)
  const pendingNextStageRef = useRef<number | null>(null)
  const nearMissCooldownRef = useRef(0)
  const specialWasCoolingRef = useRef(false)
  const nukeFlashRef = useRef(0)
  const nukeStrikeRef = useRef<NukeStrike | null>(null)
  const nukeBlastOriginRef = useRef<NukeImpact>({ x: 50, y: 46 })
  const burstIntroRef = useRef<BurstIntro|null>(null)
  const burstCueRef = useRef(-1)
  const godBarrageRef = useRef<GodGundamBarrage | null>(null)
  const godMeleeStrikesRef = useRef<GodGundamPassiveStrike[]>([])
  const asteroidClusterTimerRef = useRef(34 + Math.random() * 18)
  const asteroidApproachRef = useRef<AsteroidHazard[]>([])
  const asteroidSpawnDelayRef = useRef(0)
  const asteroidWarningRef = useRef(0)
  const randomEventsRef = useRef<RaidRandomEvent[]>([])
  const randomEventTimerRef = useRef(24 + Math.random() * 18)
  const lastRandomEventKindRef = useRef<RaidRandomEventKind | null>(null)
  const blackHoleSeenRef = useRef(false)
  const localDerelictWreckTestTriggeredRef = useRef(false)
  const [initialHighScore] = useState(getHighScore)
  const [initialUnlock] = useState(getUnlockedStage)
  const highScoreRef = useRef(initialHighScore)
  const unlockedStageRef = useRef(initialUnlock)
  const preparingFlightRef = useRef(false)
  const [flightLoad, setFlightLoad] = useState<number | null>(null)
  const [carrierAudio] = useState(() => new CarrierAudio())
  const [fleetAudio] = useState(() => new FleetAudio())
  const [openingCue, setOpeningCue] = useState<'departure' | 'charge' | 'recovery' | null>(null)
  const schoolRef = useRef<FlightSchool | null>(null)
  const coachOpeningRef = useRef(false)
  const firstCounterattackRef = useRef(false)
  const command = getCommandText(language)

  useEffect(() => () => fleetAudio.stop(), [fleetAudio])

  const [scenePresentation] = useState(() => new RaidScenePresentation())
  const [sortie] = useState(() => new Sortie())
  const [orders] = useState(() => new SquadOrders())
  const [enemyTactics] = useState(() => new EnemyTactics())
  const [worldStories] = useState(() => new WorldStories())
  const raidBgmElementRef = useRef<HTMLAudioElement | null>(null)
  const raidBgmLoadRef = useRef<AbortController | null>(null)
  const raidBgmObjectUrlRef = useRef<string | null>(null)
  const raidBgmPlayRef = useRef<Promise<void> | null>(null)
  const bgmFadeRef = useRef(0)
  const raidBgmTargetVolumeRef = useRef(0)
  const raidBgmQuietGainRef = useRef(1)
  const raidBgmDuckAnimationRef = useRef(0)
  const raidBgmDuckRestoreTimerRef = useRef(0)
  const raidBgmDuckRestoreAtRef = useRef(0)
  const raidBgmModeRef = useRef<RaidBgmMode | null>(null)
  const raidBgmStageRef = useRef(0)
  const raidBgmTrackRef = useRef<string | null>(null)
  const raidBgmBossKindRef = useRef<BossKind | null>(null)
  const startRaidBgmRef = useRef<(stage: number, mode?: RaidBgmMode, bossKind?: BossKind | null) => void>(() => {})
  const stopRaidBgmRef = useRef<() => void>(() => {})
  const selectedGundam = progressRef.current.coreLanderModel
  useEffect(() => {
    const visualKey = trialArtwork ?? getDefaultPlayerVisualShipKey(selectedShipKey, progressRef.current)
    const keys = crewHulls([visualKey])
    for(const key of keys)warmRaidBankingArt(key,landscape)
    if (hangarTrial) return
    const timer = window.setTimeout(() => {
      const ships = shipsRef.current
      void rendererPreparationRef.current?.then(async ready => {
        if (!ready || !ships || ships !== shipsRef.current || selectedShipKey !== selectedShipRef.current.key) return
        await Promise.all([...keys].map(key => ships.prepareHull(key)))
      }).catch(error => console.warn('Selected flight preview failed:', error))
    }, 100)
    return () => window.clearTimeout(timer)
  }, [landscape, selectedShipKey, selectedGundam, hangarTrial])
  const pendingCarrierLaunchRef = useRef<{ startStage: number; fullyBuffed: boolean; mode: RaidMode }>({ startStage: 1, fullyBuffed: false, mode: initialRaidMode })
  const [stagePickerOpen, setStagePickerOpen] = useDoorState(false)
  const [launchMenu, setLaunchMenu] = useState<'setup' | 'ships' | 'tutorial' | null>(null)
  const [pickingGundam, setPickingGundam] = useState(false)
  const { sequence: doorSequence, run: changeAtDock } = useSpaceDoor()
  const [settingsOpen, setSettingsOpen] = useDoorState(false)
  const [difficultyOpen, setDifficultyOpen] = useDoorState(false)
  const [audioMix, setAudioMix] = useState<AudioMixSettings>(() => getGameAudioMixSettings())
  const [assetPreload, setAssetPreload] = useState<RaidAssetPreloadState>(() =>
    isCoOpActive() ? getRaidAssetPreloadInitialState() : {status: 'idle', loaded: 0, total: 1})
  const [snapshot, setSnapshot] = useState<Snapshot>(() => ({
    phase: 'select',
    player: getInitialPlayer(),
    allyPlayer: null,
    shots: [],
    enemyShots: [],
    enemies: [],
    powerUps: [],
    sparks: [],
    ripples: [],
    wave: 1,
    stageTheme: 1,
    bossAlert: 0,
    bossMessage: null,
    bossEntranceSlam: 0,
    highScore: highScoreRef.current,
    selectedShipKey: SHIP_OPTIONS[0].key,
    pointer: null,
    stageClear: 0,
    unlockedStage: unlockedStageRef.current,
    nukeCooldown: 0,
    nukeFlash: 0,
    asteroidWarning: 0,
    randomEvent: null,
    raidMode: initialRaidMode,
  }))
  // A launch already awaits its pilots, escorts and first opponent. Do not
  // compete with the carrier animation or restart the queue on undocking.
  const activeSector = canStreamSector(snapshot, {
    launching: initialLaunchRef.current || stageEntryRef.current > 0,
    recovering: Boolean(carrierStopRef.current?.remaining),
    bossTimer: bossTimerRef.current,
  })
  const recoveryBoss = carrierStopRef.current?.boss
  const recoveryStage = carrierStopRef.current?.targetStage
  useEffect(() => {
    if (hangarTrial || schoolRef.current || (!activeSector && !recoveryBoss)) return
    const ships = shipsRef.current, sky = pixiBackgroundRef.current
    if (!ships || !sky) return
    let cancelled = false
    let stop: (() => void) | undefined
    void rendererPreparationRef.current?.then(ready => {
      if (!ready || cancelled) return
      const assist = isCoOpActive() ? null : getNormalRaidDevilAssistModel(playerRef.current, progressRef.current)
      if (recoveryBoss && recoveryStage) {
        void prepareCarrierEncounter(ships, sky, recoveryStage, recoveryBoss, assist)
          .catch(error => console.warn('Carrier encounter preload failed:', error))
        return
      }
      const next = snapshot.raidMode === 'bossRush' ? nextBoss(snapshot.stageTheme) : undefined
      if (!liveHullsEnabled()) prepareSectorBosses(snapshot.stageTheme, snapshot.raidMode, next)
      stop = streamSector(ships, sky, snapshot.stageTheme, snapshot.raidMode, assist, next,
        flightViewRef.current === 'chase' && !multiplayerSessionRef.current)
    })
    return () => { cancelled = true; stop?.() }
  }, [snapshot.stageTheme, snapshot.raidMode, activeSector, recoveryStage, recoveryBoss, hangarTrial])
  const [multiplayerConnection, setMultiplayerConnection] = useState<{
    quality: MultiplayerConnectionQuality
    label: string
    rtt: number | null
  }>({ quality: 'good', label: 'Link good', rtt: null })

  useEffect(() => {
    multiplayerSessionRef.current = multiplayerSession ?? null
    sameScreenCoopRef.current = sameScreenCoop
    sameScreenGuestShipKeyRef.current = sameScreenGuestShipKey
    if (multiplayerSession || sameScreenCoop) coOpRunRef.current = true
  }, [multiplayerSession, sameScreenCoop, sameScreenGuestShipKey])

  const preloadRaidAssetsForMenu = useCallback(async (showLoading = false) => {
    if (showLoading) setAssetPreload((state) => state.status === 'ready' ? state : { status: 'loading', loaded: state.loaded, total: Math.max(1, state.total) })
    await Promise.all([preloadCarrierAssets(), preloadGradiusRaidAssets((loaded, total) => {
      setAssetPreload({ status: loaded >= total ? 'ready' : 'loading', loaded, total: Math.max(1, total) })
    })])
    setAssetPreload((state) => ({ ...state, status: 'ready', loaded: state.total, total: Math.max(1, state.total) }))
  }, [])

  useEffect(() => {
    // Co-op shares the same combat atlases, even on a guest without a local Start action.
    if (!isCoOpActive()) return
    void preloadRaidAssetsForMenu(true).catch(error => {
      console.warn('Raid background preparation failed:', error)
      setAssetPreload(state => ({ ...state, status: 'error' }))
    })
  }, [preloadRaidAssetsForMenu])

  const resetGuestPredictionState = useCallback(() => {
    guestPositionCorrectionRef.current = { x: 0, y: 0 }
    guestLocalShotsRef.current = []
    fireCaptureRef.current = null
    guestLocalFireCooldownRef.current = 0
    guestLocalWeaponCooldownsRef.current = { ...EMPTY_WEAPON_TIMERS }
    multiplayerHostSnapshotBufferRef.current = []
    multiplayerEnemySnapshotBufferRef.current = []
    multiplayerAsteroidSnapshotBufferRef.current = []
  }, [])

  const syncSnapshot = useCallback(() => {
    const player = playerRef.current
    const remotePlayer = remotePlayerRef.current
    const bossAlertBucket = bossAlertRef.current > 0 ? Math.ceil(bossAlertRef.current * 4) : 0
    const bossEntranceSlamBucket = bossEntranceSlamRef.current > 0 ? Math.ceil(bossEntranceSlamRef.current * 20) : 0
    const stageClearBucket = stageClearRef.current > 0 ? Math.ceil(stageClearRef.current * 30) : 0
    const playerSpecialCooldownBucket = player.specialCooldown > 0 ? Math.ceil(player.specialCooldown) : 0
    const remoteSpecialCooldownBucket = remotePlayer && remotePlayer.specialCooldown > 0 ? Math.ceil(remotePlayer.specialCooldown) : 0
    const nukeFlashBucket = nukeFlashRef.current > 0 ? Math.ceil(nukeFlashRef.current * 10) : 0
    const asteroidWarningBucket = asteroidWarningRef.current > 0 ? Math.ceil(asteroidWarningRef.current * 4) : 0
    const randomEvent = randomEventsRef.current[0]
    const randomEventBucket = randomEvent ? `${randomEvent.kind}:${Math.ceil(randomEvent.warning * 4)}:${Math.ceil(randomEvent.age * 2)}` : ''
    const school = schoolRef.current
    const snapshotKey = [
      school?.trial ? school.remaining : null, school?.index, school?.passed, school?.retry,
      phaseRef.current,
      Boolean(carrierStopRef.current?.remaining),
      initialLaunchRef.current,
      stageEntryRef.current > 0,
      raidModeRef.current,
      stageRef.current,
      waveRef.current,
      bossAlertBucket,
      bossMessageRef.current ?? '',
      bossEntranceSlamBucket,
      highScoreRef.current,
      selectedShipRef.current.key,
      stageClearBucket,
      specialPress[0].icon(player.epyon),
      specialPress[1].icon(remotePlayer?.epyon),
      Math.ceil(player.epyon?.excaliburCooldown ?? 0),
      Math.ceil(remotePlayer?.epyon?.excaliburCooldown ?? 0),
      player.reborns?.cannon, remotePlayer?.reborns?.cannon, Math.ceil(player.reborns?.cooldown??0), Math.ceil(remotePlayer?.reborns?.cooldown??0),
      Boolean(player.reborns?.burst), Boolean(remotePlayer?.reborns?.burst), player.reborns?.fold===Number(player.reborns?.cannon),remotePlayer?.reborns?.fold===Number(remotePlayer?.reborns?.cannon),
      Math.ceil(player.duel?.cooldown??0),Boolean(player.duel?.flight || player.duel?.cut?.burst),
      Math.ceil(remotePlayer?.duel?.cooldown??0),Boolean(remotePlayer?.duel?.flight || remotePlayer?.duel?.cut?.burst),
      Math.ceil(player.dragoonCooldown ?? 0), Boolean(player.dragoons),
      Math.ceil(remotePlayer?.dragoonCooldown ?? 0), Boolean(remotePlayer?.dragoons),
      playerSpecialCooldownBucket,
      remoteSpecialCooldownBucket,
      nukeFlashBucket,
      asteroidWarningBucket,
      randomEventBucket,
      unlockedStageRef.current,
      player.hp,
      player.maxHp,
      player.visualShipKey,
      player.sizeScale ?? 1,
      remotePlayer?.sizeScale ?? 1,
      Math.ceil(player.shield * 10),
      player.forceField,
      player.score,
      player.rank,
      remotePlayer?.ship.key ?? '',
      remotePlayer?.visualShipKey ?? '',
      remotePlayer?.score ?? 0,
      remotePlayer?.hp ?? 0,
      remotePlayer?.maxHp ?? 0,
      remotePlayer?.rank ?? 0,
      remotePlayer?.forceField ?? 0,
      ...WEAPON_KEYS.map((key) => remotePlayer?.weapons[key] ?? 0),
      ...WEAPON_KEYS.map((key) => player.weapons[key]),
    ].join('|')

    if (snapshotKeyRef.current === snapshotKey) return
    snapshotKeyRef.current = snapshotKey

    setSnapshot({
      phase: phaseRef.current,
      player: {
        ...player,
        weapons: { ...player.weapons },
        weaponTimers: { ...player.weaponTimers },
        weaponCooldowns: { ...player.weaponCooldowns },
      },
      allyPlayer: remotePlayer ? clonePlayer(remotePlayer) : null,
      shots: [],
      enemyShots: [],
      enemies: [],
      powerUps: [],
      sparks: [],
      ripples: [],
      wave: waveRef.current,
      stageTheme: stageRef.current,
      bossAlert: bossAlertRef.current,
      bossMessage: bossMessageRef.current,
      bossEntranceSlam: bossEntranceSlamRef.current,
      highScore: highScoreRef.current,
      selectedShipKey: selectedShipRef.current.key,
      pointer: null,
      stageClear: stageClearRef.current,
      unlockedStage: unlockedStageRef.current,
      nukeCooldown: player.specialCooldown,
      nukeFlash: nukeFlashRef.current,
      asteroidWarning: asteroidWarningRef.current,
      randomEvent: cloneRaidRandomEvent(randomEventsRef.current[0] ?? null),
      raidMode: raidModeRef.current,
    })
  }, [specialPress])

  useEffect(() => {
    const session = multiplayerSessionRef.current
    const own = session && !session.isHost ? remotePlayerRef.current : playerRef.current
    if (own) own.sizeScale = shipSize
    if (sameScreenCoopRef.current && remotePlayerRef.current) remotePlayerRef.current.sizeScale = shipSize
    syncSnapshot()
  }, [shipSize, syncSnapshot])

  const getLivingPlayers = useCallback(() => {
    const players = [playerRef.current]
    const remotePlayer = remotePlayerRef.current
    if (remotePlayer) players.push(remotePlayer)
    return players.filter((player) => player.hp > 0)
  }, [])

  const getNearestLivingPlayer = useCallback((origin: Vec) => {
    const livingPlayers = getLivingPlayers()
    if (livingPlayers.length === 0) return playerRef.current

    let nearest = livingPlayers[0]
    let nearestDistance = distSq(origin, nearest)
    for (const player of livingPlayers.slice(1)) {
      const distance = distSq(origin, player)
      if (distance < nearestDistance) {
        nearest = player
        nearestDistance = distance
      }
    }

    return nearest
  }, [getLivingPlayers])

  const syncBossRushStageLevel = useCallback((stage: number) => {
    if (raidModeRef.current !== 'bossRush') return
    // Boss Rush skips campaign stages; preserve earned levels, but never enter
    // the stage-10 or stage-15 encounter at the previous boss's level.
    applyStartingStageLevel(playerRef.current, Math.max(playerRef.current.rank, stage))
    const guest = remotePlayerRef.current
    if (guest) applyStartingStageLevel(guest, Math.max(guest.rank, stage))
  }, [])

  const sendGamePayload = useCallback((payload: Record<string, unknown>) => {
    const session = multiplayerSessionRef.current
    if (!session || session.socket.readyState !== WebSocket.OPEN) return

    try {
      const encoded=JSON.stringify({ type: 'game-message', payload })
      if(payload.type==='state')coopLink.recordPacket(encoded.length)
      session.socket.send(encoded)
    } catch {
      session.socket.close()
    }
  }, [])

  const compactCombatShot = (shot: Shot): Shot => {
    const path=guestChaseRef.current ? flight.shotPath(shot) : undefined
    const compact=compactMotion(shot)
    if(compact.gnHits)delete compact.gnHits
    if (path) {
      compact.chasePath=[roundNetworkNumber(path.lift-path.start*path.slope),Math.round(path.slope*10000)/10000]
    } else {
      compact.chasePath=undefined
    }
    const beam=guestChaseRef.current && flight.beamRay(shot)
    if (beam) compact.chaseBeam=[beam.owner.id,roundNetworkNumber(beam.port),roundNetworkNumber(beam.target.x),roundNetworkNumber(beam.target.lift)]
    return compact
  }
  const buildMultiplayerState = useCallback((): MultiplayerHostState => ({
    seq: ++multiplayerStateSeqRef.current,
    sentAt: performance.now(),
    chase: flight.enabled,
    levelField: flight.levelField || undefined,
    guestInputAck: guestInputAckRef.current ? {...guestInputAckRef.current} : undefined,
    presentationEvents: scenePresentation.snapshot(),
    sortie:{report:sortie.report,rescue:sortie.rescue},
    phase: phaseRef.current,
    hostPlayer: compactPlayer(playerRef.current),
    guestPlayer: remotePlayerRef.current ? compactPlayer(remotePlayerRef.current) : null,
    shots: takeLastFilteredMapped(shotsRef.current, MULTIPLAYER_MAX_SHOTS, isNetworkVisible, compactCombatShot),
    enemyShots: takeLastFilteredMapped(enemyShotsRef.current, MULTIPLAYER_MAX_ENEMY_SHOTS, isNetworkVisible, compactCombatShot),
    enemies: takeLastFilteredMapped(enemiesRef.current, MULTIPLAYER_MAX_ENEMIES, (enemy) => enemy.isBoss || isNetworkVisible(enemy), compactMotion),
    asteroids: takeLastFilteredMapped(asteroidsRef.current, MULTIPLAYER_MAX_ASTEROIDS, isNetworkVisible, compactMotion),
    incomingAsteroids: asteroidApproachRef.current.slice(0, MULTIPLAYER_MAX_ASTEROIDS).map(compactVec),
    asteroidApproachRemaining: asteroidSpawnDelayRef.current,
    meteors: takeLastFilteredMapped(meteorsRef.current, MULTIPLAYER_MAX_METEORS, isNetworkVisible, compactMotion),
    ionStrikes: ionStrikesRef.current
      .slice(-MULTIPLAYER_MAX_ION_STRIKES)
      .map(cloneIonStrike),
    wrecks: takeLastFilteredMapped(wrecksRef.current, MULTIPLAYER_MAX_WRECKS, wreck => Boolean(wreck.entering) || isNetworkVisible(wreck), compactMotion),
    powerUps: takeLastFilteredMapped(powerUpsRef.current, MULTIPLAYER_MAX_POWERUPS, isNetworkVisible, compactVec),
    sparks: takeLastFilteredMapped(sparksRef.current, MULTIPLAYER_MAX_SPARKS, isNetworkVisible, compactMotion),
    ripples: takeLastFilteredMapped(ripplesRef.current, MULTIPLAYER_MAX_RIPPLES, isNetworkVisible, compactVec),
    wave: waveRef.current,
    stageTheme: stageRef.current,
    bossAlert: bossAlertRef.current,
    bossMessage: bossMessageRef.current,
    bossEntranceSlam: bossEntranceSlamRef.current,
    highScore: highScoreRef.current,
    selectedShipKey: selectedShipRef.current.key,
    hostPointer: cloneVec(pointerVisualRef.current),
    guestPointer: cloneVec(remotePointerVisualRef.current),
    stageClear: stageClearRef.current,
    journeyAge: journeyStageAgeRef.current,
    bossApproachRemaining: bossTimerRef.current,
    rivalHull: rivalRouteRef.current?.model,
    stageEntry: stageEntryRef.current,
    carrierLaunch: initialLaunchRef.current,
    carrierStop: carrierStopRef.current,
    recoveryPending: pendingNextStageRef.current !== null && shouldRecoverAfterStage(raidModeRef.current, stageRef.current, pendingNextStageRef.current),
    raidMode: raidModeRef.current,
    unlockedStage: unlockedStageRef.current,
    nukeCooldown: playerRef.current.specialCooldown,
    nukeFlash: nukeFlashRef.current,
    nukeStrike: nukeStrikeRef.current ? { ...nukeStrikeRef.current } : null,
    nukeBlastOrigin: { ...nukeBlastOriginRef.current },
    burstIntro: burstIntroRef.current ?? undefined,
    godBarrage: godBarrageRef.current ? { ...godBarrageRef.current } : null,
    asteroidWarning: asteroidWarningRef.current,
    randomEvent: cloneRaidRandomEvent(randomEventsRef.current[0] ?? null),
    secondaryRandomEvent: randomEventsRef.current[1] && cloneRaidRandomEvent(randomEventsRef.current[1]),
  }), [])

  const applyMultiplayerState = useCallback((state: MultiplayerHostState) => {
    if (!Number.isSafeInteger(state.seq) || state.seq <= multiplayerLastAppliedSeqRef.current) return
    multiplayerLastAppliedSeqRef.current = state.seq

    const session = multiplayerSessionRef.current
    const now = performance.now()
    if (session && !session.isHost) {
      const packetAt=coopLink.observeState(state.sentAt,now)
      const hostBuffer = multiplayerHostSnapshotBufferRef.current
      hostBuffer.push({ at: packetAt, player: clonePlayer(state.hostPlayer) })
      if (hostBuffer.length > MULTIPLAYER_REMOTE_BUFFER_MAX) {
        hostBuffer.splice(0, hostBuffer.length - MULTIPLAYER_REMOTE_BUFFER_MAX)
      }

      const enemyBuffer = multiplayerEnemySnapshotBufferRef.current
      enemyBuffer.push({ at: packetAt, enemies: state.enemies.map(cloneEnemy) })
      if (enemyBuffer.length > MULTIPLAYER_REMOTE_BUFFER_MAX) {
        enemyBuffer.splice(0, enemyBuffer.length - MULTIPLAYER_REMOTE_BUFFER_MAX)
      }

      const asteroidBuffer = multiplayerAsteroidSnapshotBufferRef.current
      asteroidBuffer.push({ at: packetAt, asteroids: (state.asteroids ?? []).map(cloneAsteroid) })
      if (asteroidBuffer.length > MULTIPLAYER_REMOTE_BUFFER_MAX) {
        asteroidBuffer.splice(0, asteroidBuffer.length - MULTIPLAYER_REMOTE_BUFFER_MAX)
      }

      const previousHost = multiplayerLastHostStateRef.current
      const previousTime = multiplayerLastHostPacketTimeRef.current
      if (previousHost && previousTime > 0) {
        const packetDt = clamp(coopLink.sourceStepMs / 1000, 0.016, 0.5)
        multiplayerHostVisualVelocityRef.current = {
          x: clampNetworkVelocity((state.hostPlayer.x - previousHost.x) / packetDt),
          y: clampNetworkVelocity((state.hostPlayer.y - previousHost.y) / packetDt),
        }
      } else {
        multiplayerHostVisualVelocityRef.current = { x: 0, y: 0 }
      }
      multiplayerLastHostStateRef.current = clonePlayer(state.hostPlayer)
      multiplayerLastHostPacketTimeRef.current = now
    }

    const prevHostPlayerForAudio = session && !session.isHost ? playerRef.current : null
    const prevGuestPlayerForAudio = session && !session.isHost && remotePlayerRef.current ? { ...remotePlayerRef.current } : null
    const prevEnemiesForAudio = session && !session.isHost ? enemiesRef.current : []

    playerRef.current = session && !session.isHost
      ? reconcilePlayerVisual(playerRef.current, state.hostPlayer, MULTIPLAYER_REMOTE_CORRECTION_BLEND) ?? clonePlayer(state.hostPlayer)
      : clonePlayer(state.hostPlayer)
    networkChaseRef.current = state.chase
    networkLevelFieldRef.current = state.levelField === true
    const nextGuestPlayer = state.guestPlayer
    if (session && !session.isHost) {
      const current = remotePlayerRef.current
      if (!nextGuestPlayer) {
        remotePlayerRef.current = null
        resetGuestPredictionState()
      } else if (!current || current.hp <= 0 || nextGuestPlayer.hp <= 0 ||
          (current.chaseY === undefined) !== (nextGuestPlayer.chaseY === undefined)) {
        // Death / respawn: accept the authoritative position immediately
        remotePlayerRef.current = clonePlayer(nextGuestPlayer)
        resetGuestPredictionState()
      } else {
        // -- Client-side prediction reconciliation ----------------------------------
        // Do NOT pull position toward the host's stale value every packet �
        // that would create a constant backward drag proportional to ping.
        // Instead, measure the error and drain it invisibly over ~125 ms.
        const chaseAxis = nextGuestPlayer.chaseY !== undefined
        if (chaseAxis) current.y = nextGuestPlayer.y
        const correction=state.guestInputAck
          ?coopLink.correction(state.guestInputAck)
          :{x:nextGuestPlayer.x-current.x,y:(nextGuestPlayer.chaseY ?? nextGuestPlayer.y)-(current.chaseY ?? current.y)}
        const errX = correction?.x ?? 0
        const errY = correction?.y ?? 0
        const errSq = errX * errX + errY * errY
        const ownCorrectionBlend = getOwnCorrectionBlend(multiplayerRttRef.current)
        if (errSq > MULTIPLAYER_GUEST_SNAP_DISTANCE_SQ) {
          // Extreme divergence only: snap immediately
          current.x = clamp(current.x+errX,4,96)
          if (chaseAxis) wingFlight.correctControlY(current,(current.chaseY ?? 53)+errY)
          else current.y = clamp(current.y+errY,13,93)
          guestPositionCorrectionRef.current = { x: 0, y: 0 }
        } else {
          // Accumulate a small fraction of the error; predictGuestPlayer drains it
          guestPositionCorrectionRef.current.x = clamp(
            guestPositionCorrectionRef.current.x + errX * ownCorrectionBlend,
            -MULTIPLAYER_MAX_GUEST_CORRECTION,
            MULTIPLAYER_MAX_GUEST_CORRECTION,
          )
          guestPositionCorrectionRef.current.y = clamp(
            guestPositionCorrectionRef.current.y + errY * ownCorrectionBlend,
            -MULTIPLAYER_MAX_GUEST_CORRECTION,
            MULTIPLAYER_MAX_GUEST_CORRECTION,
          )
        }
        // Apply all non-positional attributes authoritatively and immediately
        current.hp = nextGuestPlayer.hp
        current.maxHp = nextGuestPlayer.maxHp
        current.invuln = Math.max(current.invuln, nextGuestPlayer.invuln)
        current.shield = nextGuestPlayer.shield
        current.forceField = nextGuestPlayer.forceField
        current.passiveForceFieldRegen = nextGuestPlayer.passiveForceFieldRegen
        current.optionTimer = nextGuestPlayer.optionTimer
        current.optionStacks = nextGuestPlayer.optionStacks ?? (nextGuestPlayer.optionTimer > 0 ? 1 : 0)
        current.score = nextGuestPlayer.score
        current.partnerPoints = nextGuestPlayer.partnerPoints
        current.rank = nextGuestPlayer.rank
        current.ship = nextGuestPlayer.ship
        current.visualShipKey = nextGuestPlayer.visualShipKey
        current.weapons = { ...nextGuestPlayer.weapons }
        current.weaponTimers = { ...nextGuestPlayer.weaponTimers }
        current.specialCooldown = nextGuestPlayer.specialCooldown
        current.dragoonCooldown = nextGuestPlayer.dragoonCooldown
        current.dragoons = nextGuestPlayer.dragoons
        current.reborns = nextGuestPlayer.reborns
        current.duel = nextGuestPlayer.duel
        current.epyon = nextGuestPlayer.epyon
        if (current.epyon) current.fireCooldown = nextGuestPlayer.fireCooldown
        current.wingBeam = nextGuestPlayer.wingBeam
        if (current.wingBeam) current.fireCooldown = nextGuestPlayer.fireCooldown
        current.engineBoost = Math.max(current.engineBoost ?? 0, nextGuestPlayer.engineBoost ?? 0)
        current.spiegelAfterimageStrength = nextGuestPlayer.spiegelAfterimageStrength ?? current.spiegelAfterimageStrength ?? 0
        current.spiegelAfterimages = (nextGuestPlayer.spiegelAfterimages ?? []).map((afterimage) => ({ ...afterimage }))
        current.mesiahDroneTimer = nextGuestPlayer.mesiahDroneTimer ?? current.mesiahDroneTimer ?? 0
        current.mesiahDroneCooldown = nextGuestPlayer.mesiahDroneCooldown ?? 0
        current.mesiahDroneFireCooldown = nextGuestPlayer.mesiahDroneFireCooldown ?? current.mesiahDroneFireCooldown ?? 0
        current.mesiahRocketCooldown = nextGuestPlayer.mesiahRocketCooldown ?? current.mesiahRocketCooldown ?? 0
        current.mesiahDrones = normalizeMesiahDrones(nextGuestPlayer).map((drone) => ({ ...drone }))
        current.mesiahScoutDrones = normalizeMesiahScoutDrones(nextGuestPlayer).map((scout) => ({ ...scout }))
        current.burningBlend = nextGuestPlayer.burningBlend ?? current.burningBlend ?? 0
        current.godMeleeHeat = nextGuestPlayer.godMeleeHeat ?? current.godMeleeHeat ?? 0
        current.godMeleeExhaust = nextGuestPlayer.godMeleeExhaust ?? current.godMeleeExhaust ?? 0
        current.godMeleeVisualTimer = nextGuestPlayer.godMeleeVisualTimer ?? current.godMeleeVisualTimer ?? 0
        current.barrageRecovery = nextGuestPlayer.barrageRecovery
        current.godMeleeCloak = nextGuestPlayer.godMeleeCloak ?? current.godMeleeCloak ?? 0
        current.godMeleeChainX = nextGuestPlayer.godMeleeChainX ?? current.godMeleeChainX ?? current.x
        current.godMeleeChainY = nextGuestPlayer.godMeleeChainY ?? current.godMeleeChainY ?? current.y
        current.godMeleeLastTargetKey = nextGuestPlayer.godMeleeLastTargetKey ?? current.godMeleeLastTargetKey ?? ''
        // fireCooldown and weaponCooldowns are kept local so prediction timing is unaffected
      }
      // Expire locally predicted shots � confirmed shots from host have arrived
      if (guestLocalShotsRef.current.length > 0) {
        const expiry = now - getGuestShotTtlMs(multiplayerRttRef.current)
    compactInPlace(guestLocalShotsRef.current, (shot) => shot.spawnedAt > expiry)
      }
    } else {
      remotePlayerRef.current = nextGuestPlayer ? clonePlayer(nextGuestPlayer) : null
    }
    if (state.sortie?.report && state.sortie.rescue) {
      sortie.report={...state.sortie.report}
      sortie.rescue={...state.sortie.rescue}
    }
    if (Array.isArray(state.presentationEvents)) scenePresentation.ingest(state.presentationEvents)
    scenePresentation.observePlayer(state.hostPlayer)
    if (state.guestPlayer) {
      // Only a fresh local hit should pulse. Snapshots repeat feedback, and
      // a shield timer ticking down by itself is not a collision.
      const hit = scenePresentation.observePlayer(state.guestPlayer)
      if (comfort().hitPulse && phaseRef.current === 'playing' && prevGuestPlayerForAudio && prevGuestPlayerForAudio.hp > 0) {
        if (state.guestPlayer.hp < prevGuestPlayerForAudio.hp) vibratePilot('hull')
        else if (hit && hit !== 'repair' && hit !== 'hull-hit') vibratePilot('shield')
      }
    }
    shotsRef.current = state.shots.map((shot) => ({ ...shot }))
    enemyShotsRef.current = state.enemyShots.map((shot) => ({ ...shot }))
    enemiesRef.current = state.enemies.map((enemy) => ({ ...enemy }))
    asteroidsRef.current = (state.asteroids ?? []).map(cloneAsteroid)
    asteroidApproachRef.current = (state.incomingAsteroids ?? []).map(cloneAsteroid)
    asteroidSpawnDelayRef.current = state.asteroidApproachRemaining ?? 0
    meteorsRef.current = (state.meteors ?? []).map(cloneMeteor)
    ionStrikesRef.current = (state.ionStrikes ?? []).map(cloneIonStrike)
    wrecksRef.current = (state.wrecks ?? []).map(cloneDerelictWreck)
    powerUpsRef.current = state.powerUps.map((powerUp) => ({ ...powerUp }))
    sparksRef.current = state.sparks.map((spark) => ({ ...spark }))
    ripplesRef.current = state.ripples.map((ripple) => ({ ...ripple }))
    const prevPhase = phaseRef.current
    carrierStopRef.current = state.carrierStop ? { ...state.carrierStop } : null
    guestRecoveryPendingRef.current = state.recoveryPending ?? false
    if (state.phase === 'briefing' && prevPhase !== 'briefing') {
      if (!carrierStopRef.current) sceneryRunTokenRef.current = performance.now()
      carrierDeckAgeRef.current = 0
    }
    if (typeof state.carrierLaunch === 'boolean') initialLaunchRef.current = state.carrierLaunch
    if (state.raidMode) raidModeRef.current = state.raidMode
    const prevStageTheme = stageRef.current
    const prevBossMessage = bossMessageRef.current
    const prevStageClear = stageClearRef.current
    const prevNukeFlash = nukeFlashRef.current
    phaseRef.current = state.phase
    // Guest: when host transitions to victory, trigger the local blackout fade so the
    // cutscene fades in smoothly rather than appearing instantly.
    if (!multiplayerSessionRef.current?.isHost && prevPhase !== 'victory' && state.phase === 'victory') {
      victoryBlackoutRef.current = VICTORY_BLACKOUT_SECONDS
    }
    waveRef.current = state.wave
    stageRef.current = state.stageTheme
    bossAlertRef.current = state.bossAlert
    bossMessageRef.current = state.bossMessage
    bossEntranceSlamRef.current = state.bossEntranceSlam ?? 0
    highScoreRef.current = state.highScore
    const nextShip = SHIP_OPTIONS.find((ship) => ship.key === state.selectedShipKey) ?? selectedShipRef.current
    if (selectedShipRef.current.key !== nextShip.key) {
      selectedShipRef.current = nextShip
      setSelectedShipKey(nextShip.key)
    } else {
      selectedShipRef.current = nextShip
    }
    stageClearRef.current = state.stageClear
    if (state.stageClear > 0) {
      orbitEntryRef.current = planetClearProgress(state.stageClear, state.stageTheme, raidModeRef.current, enemiesRef.current) !== undefined
      stageEntryRef.current = 0
    } else if (!session?.isHost && prevPhase === 'playing' && state.phase === 'playing' && prevStageTheme !== state.stageTheme) {
      stageEntryRef.current = getRaidStageEntrySeconds(state.stageTheme, raidModeRef.current)
      journeyStageAgeRef.current = 0
      resetGuestPredictionState()
    }
    if (Number.isFinite(state.journeyAge)) journeyStageAgeRef.current = Math.max(0, state.journeyAge!)
    bossTimerRef.current = Number.isFinite(state.bossApproachRemaining) ? Math.max(0, state.bossApproachRemaining!) : Infinity
    if (Number.isFinite(state.stageEntry)) stageEntryRef.current = Math.max(0, state.stageEntry!)
    unlockedStageRef.current = state.unlockedStage
    nukeFlashRef.current = state.nukeFlash
    nukeStrikeRef.current = state.nukeStrike ? { ...state.nukeStrike } : null
    nukeBlastOriginRef.current = { ...state.nukeBlastOrigin }
    // Interpolate the guest's lens between snapshots. Only the host can
    // release the skill, even if the last packet arrives a little late.
    const nextIntro=state.burstIntro, prior=burstIntroRef.current
    const sameIntro=prior && nextIntro && prior.model===nextIntro.model && prior.second===nextIntro.second
    burstIntroRef.current=nextIntro ? {...nextIntro,age:sameIntro
      ? Math.max(nextIntro.age,Math.min(prior.age,nextIntro.age+.1)) : nextIntro.age} : null
    godBarrageRef.current = state.godBarrage ? { ...state.godBarrage } : null
    asteroidWarningRef.current = state.asteroidWarning ?? 0
    const primaryEvent = cloneRaidRandomEvent(state.randomEvent ?? null)
    const secondaryEvent = cloneRaidRandomEvent(state.secondaryRandomEvent ?? null)
    const events = randomEventsRef.current
    events.length = 0
    if (primaryEvent) events.push(primaryEvent)
    if (secondaryEvent && secondaryEvent.kind !== primaryEvent?.kind) events.push(secondaryEvent)
    remotePointerVisualRef.current = cloneVec(state.guestPointer)

    if (session && !session.isHost) {
      // Announce the model before the encounter. Guests never roll a rival.
      const model = state.rivalHull
      if (isRivalHull(model) && guestRivalRef.current !== model && shipsRef.current) {
        guestRivalRef.current = model
        const ships = shipsRef.current
        void rendererPreparationRef.current?.then(ready => {
          if (ready && ships === shipsRef.current) return ships.prepareHull(model)
        }).catch(error => console.warn('Rival preparation failed:', error))
      }
      const bossEnemy = state.enemies.find((enemy) => enemy.isBoss) ?? null
      const carrierScene = state.phase === 'briefing' || state.phase === 'playing' && (state.carrierStop?.remaining || state.carrierLaunch)
      const nextBgmMode: RaidBgmMode | null = state.phase === 'victory'
        ? 'ending'
        : carrierScene
          ? 'hangar'
          : state.phase !== 'playing'
            ? null
            : bossEnemy
              ? 'boss'
              : activeRival(state.enemies) || (raidBgmModeRef.current === 'rival' &&
                  bossTimerRef.current > 0 && bossTimerRef.current <= RIVAL_EXIT_SECONDS) ? 'rival'
                : state.stageClear > 0 || state.enemies.length > 0 ? 'combat' : 'cruise'

      if (nextBgmMode) {
        startRaidBgmRef.current(state.stageTheme, nextBgmMode, bossEnemy?.bossKind ?? null)
      } else {
        stopRaidBgmRef.current()
      }

      if (state.bossMessage === 'incoming' && prevBossMessage !== 'incoming') {
        playGameSound('stinger')
      }
      const criticalBoss = state.enemies.find((enemy) => {
        if (!enemy.isBoss || enemy.hp <= 0 || enemy.maxHp <= 0 || enemy.hp / enemy.maxHp > 0.25) return false
        const previous = prevEnemiesForAudio.find((prevEnemy) => prevEnemy.id === enemy.id)
        return !previous || previous.hp / Math.max(1, previous.maxHp) > 0.25
      })
      if (criticalBoss) playGameSound('stinger_2')
      if (state.phase === 'playing') {
        for (const enemy of state.enemies) {
          if (enemy.attackAudio || enemy.fractureTime) {
            const previous = prevEnemiesForAudio.find(entry => entry.id === enemy.id)
            if (enemy.attackAudio) playGuestBossAttack(enemy, previous)
            if (enemy.fractureTime && previous && enemy.fractureSide !== previous.fractureSide) {
              playRaidCue('heavy',raidStereoPan(enemy.x+(enemy.fractureSide ?? 0)*enemy.radius*.62,enemy.y,landscapeRef.current))
            }
          }
        }
      } else if (prevPhase === 'playing') stopBossAttackAudio()
      const command = state.enemies.find((enemy) => enemy.hp > 0 && enemy.bossAttackSerial !== undefined)
      if (command && state.phase === 'playing') {
        const previous = prevEnemiesForAudio.find((enemy) => enemy.id === command.id)
        if (!command.attackAudio && command.bossLastVolleyAge !== undefined && command.bossLastVolleyAge !== previous?.bossLastVolleyAge) {
          playGameSound(isCommandBeam(command.bossAttackPattern) ? 'laser' : 'rocket')
        }
        const impact = command.bossImpact
        if (impact && (command.bossImpactTime ?? 0) > 0 && impact.kind !== 'armor' && impact.shotId !== previous?.bossImpact?.shotId) {
          playRaidCue(impact.kind, raidStereoPan(command.x + impact.x, command.y + impact.y, landscapeRef.current))
        }
      }
      if (state.bossMessage === 'clear' && prevBossMessage !== 'clear') {
        player.godMeleeCloak = 0
        if (remotePlayerRef.current) remotePlayerRef.current.godMeleeCloak = 0
        playGameSound('levelup')
        playGameSound('combo')
      }
      if (prevStageClear <= 0 && state.stageClear > 0 && state.phase === 'playing') {
        playGameSound('score')
      }
      if (prevNukeFlash <= 0.05 && state.nukeFlash > 0.4) {
        playGameSound('nuke_explosion')
      }
      if (prevPhase !== 'gameover' && state.phase === 'gameover') {
        playGameSound('gameover')
      }
      const hostPickupKind = getPlayerPickupAudioKind(prevHostPlayerForAudio, state.hostPlayer)
      const guestPickupKind = getPlayerPickupAudioKind(prevGuestPlayerForAudio, state.guestPlayer)
      const pickupKind = guestPickupKind ?? hostPickupKind
      if (pickupKind) {
        playPickupVoiceLine(pickupKind)
        playGameSound('levelup')
      }
      if (prevHostPlayerForAudio && state.hostPlayer.hp < prevHostPlayerForAudio.hp && state.hostPlayer.hp > 0) {
        playGameSound('hit')
      }
      if (prevGuestPlayerForAudio && state.guestPlayer && state.guestPlayer.hp < prevGuestPlayerForAudio.hp && state.guestPlayer.hp > 0) {
        playGameSound('hit')
      }
      const nextEnemyIds = new Set(state.enemies.map((enemy) => enemy.id))
      const destroyedEnemy = prevEnemiesForAudio.find((enemy) => enemy.hp > 0 && enemy.y > -10 && enemy.y < HEIGHT + 10 && !nextEnemyIds.has(enemy.id))
      if (destroyedEnemy && !isOrganicBoss(destroyedEnemy) && state.phase === 'playing') {
        playGameSound(destroyedEnemy.isBoss ? 'destroyed_explosion' : destroyedEnemy.isMiniBoss ? 'explosion_big' : 'explosion',raidAudioPosition(destroyedEnemy.x,destroyedEnemy.y,landscapeRef.current,playerRef.current))
      }
    }

    const ownPlayer = session?.isHost ? state.hostPlayer : state.guestPlayer ?? state.hostPlayer
    const allyPlayer = session?.isHost ? state.guestPlayer : state.hostPlayer
    if (now - multiplayerLastSnapshotApplyRef.current < GAMEPLAY_SNAPSHOT_INTERVAL_MS && state.phase === 'playing') return
    multiplayerLastSnapshotApplyRef.current = now

    setSnapshot({
      phase: state.phase,
      player: clonePlayer(ownPlayer),
      allyPlayer: allyPlayer ? clonePlayer(allyPlayer) : null,
      shots: [],
      enemyShots: [],
      enemies: [],
      powerUps: [],
      sparks: [],
      ripples: [],
      wave: state.wave,
      stageTheme: state.stageTheme,
      bossAlert: state.bossAlert,
      bossMessage: state.bossMessage,
      bossEntranceSlam: state.bossEntranceSlam ?? 0,
      highScore: state.highScore,
      selectedShipKey: ownPlayer.ship.key,
      pointer: null,
      stageClear: state.stageClear,
      unlockedStage: state.unlockedStage,
      nukeCooldown: ownPlayer.specialCooldown ?? state.nukeCooldown,
      nukeFlash: state.nukeFlash,
      asteroidWarning: state.asteroidWarning ?? 0,
      randomEvent: cloneRaidRandomEvent(state.randomEvent ?? null),
      raidMode: 'campaign',
    })
  }, [resetGuestPredictionState])

  const sendMultiplayerInput = useCallback((time: number) => {
    const session = multiplayerSessionRef.current
    if (!session || session.isHost || time - multiplayerLastSendRef.current < coopLink.inputInterval) return
    if (session.socket.bufferedAmount > coopLink.canQueueBytes) return
    multiplayerLastSendRef.current = time

    const pilot = remotePlayerRef.current
    const position = pilot ? {x:pilot.x,y:pilot.chaseY ?? pilot.y} : null
    sendGamePayload({
      type: 'input',
      input: {
        seq: coopLink.remember(position),
        chase: flightViewRef.current === 'chase',
        positionChase: pilot?.chaseY !== undefined || undefined,
        target: cloneVec(pointerTargetRef.current),
        pointer: cloneVec(pointerVisualRef.current),
        position: position ? compactVec(position) : null,
        keys: [...keysRef.current],
        nuke: multiplayerLocalNukeRef.current,
        // Preserve the original co-op hold bit. The host selects the move by suit.
        excalibur: localHeldSpecialRef.current || undefined,
        excaliburCharge: specialPress[0].fraction(time) || undefined,
        shipSizeScale: shipSizeRef.current,
        at: time,
      },
    })
  }, [sendGamePayload,specialPress])

  const sendMultiplayerState = useCallback((time: number) => {
    const session = multiplayerSessionRef.current
    if (!session || !session.isHost || time - multiplayerLastSendRef.current < coopLink.stateInterval) return
    if (session.socket.bufferedAmount > coopLink.canQueueBytes) return
    multiplayerLastSendRef.current = time
    sendGamePayload({ type: 'state', state: buildMultiplayerState() })
  }, [buildMultiplayerState, sendGamePayload])

  const predictGuestPlayer = useCallback((dt: number) => {
    const session = multiplayerSessionRef.current
    if (!session || session.isHost || phaseRef.current !== 'playing') return

    const guestPlayer = remotePlayerRef.current
    if (!guestPlayer || guestPlayer.hp <= 0) return
    guestPlayer.sizeScale = shipSizeRef.current
    const barrage = castingBarrage(godBarrageRef.current, true)
    if (barrage) {
      guestPlayer.x = barrage.startX
      guestPlayer.y = barrage.startY
      pointerTargetRef.current = null
      pointerVisualRef.current = null
      return
    }

    if (stageEntryRef.current > 0 || carrierStopRef.current?.remaining) {
      pointerTargetRef.current = null
      pointerVisualRef.current = null
      return
    }
    // Move own ship locally � never wait for the network
    if (stageClearRef.current > 0) {
      animateStageClearPlayer(guestPlayer, dt, 58, pointerTargetRef.current, keysRef.current,
        planetClearProgress(stageClearRef.current, stageRef.current, raidModeRef.current, enemiesRef.current))
      if (guestRecoveryPendingRef.current) guestPlayer.y = Math.max(64, guestPlayer.y)
      return
    }

    const event = randomEventsRef.current.find(event => event.kind === 'rift')
    const chaseSteering=guestPlayer.chaseY !== undefined
    const x=guestPlayer.x, y=guestPlayer.y, lift=wingFlight.lift
    if (chaseSteering) guestPlayer.y=wingFlight.controlY
    if (touchStick.active) pointerTargetRef.current = touchStick.targetFor(guestPlayer, GAMEPAD_POINTER_LEAD)
    movePlayerWithInput(guestPlayer, dt, pointerTargetRef.current, keysRef.current, getPlayerCoreLanderCombatModel(guestPlayer, progressRef.current))
    if (chaseSteering) {
      wingFlight.finishMove(guestPlayer,y,dt,x,Boolean(event && event.warning <= 0))
      wingFlight.sight(guestPlayer,enemiesRef.current,(guestPlayer.x-x)/Math.max(.001,dt),
        (wingFlight.lift-lift)/Math.max(.001,dt*.32),sampleCommandBossCloak)
    }
    if (event && event.warning <= 0) pullIntoBlackHole(guestPlayer, getBlackHole(event), dt, 34)
    const isSmallViewport = Boolean(viewportMetricsRef.current && viewportMetricsRef.current.cssWidth < 640)
    updatePlayerTimers(guestPlayer, dt, enemiesRef.current, isSmallViewport, landscapeRef.current, chaseSteering)

    // Drain accumulated position correction gradually so the fix is invisible
    const corr = guestPositionCorrectionRef.current
    if (corr.x !== 0 || corr.y !== 0) {
      const rate = Math.min(1, dt * MULTIPLAYER_CORRECTION_DRAIN_RATE)
      const applyX = corr.x * rate
      const applyY = corr.y * rate
      guestPlayer.x = clamp(guestPlayer.x + applyX, 4, 96)
      if (chaseSteering) wingFlight.correctControlY(guestPlayer,wingFlight.controlY + applyY)
      else guestPlayer.y = clamp(guestPlayer.y + applyY, 13, 93)
      corr.x -= applyX
      corr.y -= applyY
      if (Math.abs(corr.x) < 0.001) corr.x = 0
      if (Math.abs(corr.y) < 0.001) corr.y = 0
    }

    // Local bullet prediction: fire using local cooldowns so P2 sees bullets immediately
    // This also plays the correct fire sound locally.
    guestLocalFireCooldownRef.current = Math.max(0, guestLocalFireCooldownRef.current - dt)
    const localWepCooldowns = guestLocalWeaponCooldownsRef.current
    for (const key of WEAPON_KEYS) {
      localWepCooldowns[key] = Math.max(0, localWepCooldowns[key] - dt)
    }
    // Temporarily swap player cooldowns so firePlayer uses local timing
    const savedFireCooldown = guestPlayer.fireCooldown
    const savedWeaponCooldowns = guestPlayer.weaponCooldowns
    guestPlayer.fireCooldown = guestLocalFireCooldownRef.current
    guestPlayer.weaponCooldowns = localWepCooldowns
    const capturedShots: Shot[] = []
    fireCaptureRef.current = capturedShots
    try {
      firePlayerRef.current(guestPlayer)
    } finally {
      fireCaptureRef.current = null
    }
    // Read back updated cooldowns, then restore the network-authoritative values
    guestLocalFireCooldownRef.current = guestPlayer.fireCooldown
    guestPlayer.fireCooldown = savedFireCooldown
    guestPlayer.weaponCooldowns = savedWeaponCooldowns
    if (capturedShots.length > 0) {
      const now = performance.now()
      for (const shot of capturedShots) {
        guestLocalShotsRef.current.push({ ...shot, spawnedAt: now })
      }
    }

    remotePointerVisualRef.current = cloneVec(pointerVisualRef.current)
  }, [])

  const advanceGuestVisuals = useCallback((dt: number) => {
    const session = multiplayerSessionRef.current
    if (!session || session.isHost || phaseRef.current !== 'playing') return
    const stop = carrierStopRef.current
    if (stop?.remaining) {
      stop.remaining = Math.max(.001, stop.remaining - dt)
      return
    }
    journeyStageAgeRef.current += dt
    // Keep the camera moving between network snapshots. Only the host
    // can end the clear and advance the campaign.
    if (orbitEntryRef.current && stageClearRef.current > 0)
      stageClearRef.current = Math.max(.001,stageClearRef.current - dt)
    const enteringOrbit = orbitEntryRef.current && stageEntryRef.current > 0 && !initialLaunchRef.current
    stageEntryRef.current = Math.max(0, stageEntryRef.current - dt)
    if (enteringOrbit && remotePlayerRef.current) {
      const progress = 1 - stageEntryRef.current / getRaidStageEntrySeconds(stageRef.current, raidModeRef.current)
      remotePlayerRef.current.y = orbitStation(true,progress)
    }
    if (stageEntryRef.current <= 0) initialLaunchRef.current = false

    const hostPlayer = playerRef.current
    const bufferedHost = getBufferedPlayerVisual(
      multiplayerHostSnapshotBufferRef.current,
      coopLink.renderAt(performance.now()),
    )
    if (bufferedHost) {
      playerRef.current = bufferedHost
    } else if (hostPlayer.hp > 0) {
      const velocity = multiplayerHostVisualVelocityRef.current
      hostPlayer.x = clamp(hostPlayer.x + velocity.x * dt, 0, WIDTH)
      hostPlayer.y = clamp(hostPlayer.y + velocity.y * dt, 0, HEIGHT)
    }

    const event = randomEventsRef.current.find(event => event.kind === 'rift')
    const hole = event && event.warning <= 0 ? getBlackHole(event) : null
    compactInPlace(shotsRef.current, shot => {
      if (shot.kind === 'beam' && shot.angle !== undefined && shot.spin) shot.angle += shot.spin * dt
      return advanceRaidEventShot(shot, dt, hole)
    })
    keepNetworkVisibleInPlace(shotsRef.current)

    const ownPilot = remotePlayerRef.current
    if(ownPilot)tickPilotFx(ownPilot,dt)
    nearMissCooldownRef.current = Math.max(0, nearMissCooldownRef.current - dt)
    compactInPlace(enemyShotsRef.current, shot => {
      if (shot.kind === 'beam' && shot.angle !== undefined && shot.spin) {
        shot.angle += shot.spin * dt
      }
      if (!advanceRaidEventShot(shot, dt, hole)) return false
      if (ownPilot && ownPilot.hp > 0 && ownPilot.invuln <= .1 && nearMissCooldownRef.current <= 0 && passesNearPilot(shot, ownPilot, dt)) {
        nearMissCooldownRef.current = .65
        precisionDodge(ownPilot,shot)
        playRaidCue('flyby', (landscapeRef.current ? ownPilot.y - shot.y : shot.x - ownPilot.x) / 8)
      }
      return true
    })
    keepNetworkVisibleInPlace(enemyShotsRef.current)

    const bufferedEnemies = getBufferedEnemyVisuals(
      multiplayerEnemySnapshotBufferRef.current,
      coopLink.renderAt(performance.now()),
    )
    if (bufferedEnemies) {
      enemiesRef.current = bufferedEnemies
    } else {
      for (const enemy of enemiesRef.current) {
        enemy.phase += dt
        enemy.shieldTime = Math.max(0, enemy.shieldTime - dt)
        enemy.hitFlash = Math.max(0, (enemy.hitFlash ?? 0) - dt)
        if (enemy.scorch)enemy.scorch=Math.max(0,enemy.scorch-dt)||undefined
      if (enemy.fractureTime) updateFracture(enemy,dt)
        if (enemy.bossImpactTime) enemy.bossImpactTime = Math.max(0, enemy.bossImpactTime - dt)
        enemy.chargeTimer = Math.max(0, enemy.chargeTimer - dt)
        if (enemy.isBoss) {
          enemy.y = Math.min(enemy.y + Math.max(0, enemy.vy) * dt, 42)
        } else {
          enemy.x = clamp(enemy.x + enemy.vx * dt, -MULTIPLAYER_ENTITY_MARGIN, WIDTH + MULTIPLAYER_ENTITY_MARGIN)
          enemy.y += enemy.vy * dt
        }
      }
    }
    keepNetworkVisibleInPlace(enemiesRef.current, (enemy) => enemy.isBoss)

    const bufferedAsteroids = getBufferedAsteroidVisuals(
      multiplayerAsteroidSnapshotBufferRef.current,
      coopLink.renderAt(performance.now()),
    )
    if (bufferedAsteroids) {
      asteroidsRef.current = bufferedAsteroids
    } else {
      for (const asteroid of asteroidsRef.current) {
        asteroid.x += asteroid.vx * dt
        asteroid.y += asteroid.vy * dt
        asteroid.spin += asteroid.spinSpeed * dt
      }
    }
    keepNetworkVisibleInPlace(asteroidsRef.current)

    for (const meteor of meteorsRef.current) {
      meteor.x += meteor.vx * dt
      meteor.y += meteor.vy * dt
      meteor.life -= dt
    }
    keepNetworkVisibleInPlace(meteorsRef.current)

    for (const wreck of wrecksRef.current) {
      updateDerelictWreckMotion(wreck, dt, performance.now() / 1000)
    }
    keepNetworkVisibleInPlace(wrecksRef.current)

    let ionWrite = 0
    for (const strike of ionStrikesRef.current) {
      if (strike.warmup > 0) strike.warmup = Math.max(0, strike.warmup - dt)
      else strike.life -= dt
      if (strike.life > 0) {
        ionStrikesRef.current[ionWrite] = strike
        ionWrite += 1
      }
    }
    ionStrikesRef.current.length = ionWrite

    for (const powerUp of powerUpsRef.current) {
      powerUp.y += powerUp.vy * dt
      powerUp.spin += dt * 180
    }
    keepNetworkVisibleInPlace(powerUpsRef.current)

    updateSparksInPlace(sparksRef.current, dt)
    updateRipplesInPlace(ripplesRef.current, dt)

    if (nukeStrikeRef.current) {
      nukeStrikeRef.current.age += dt
      if (nukeStrikeRef.current.age >= nukeStrikeRef.current.duration) nukeStrikeRef.current = null
    }
    if (godBarrageRef.current) {
      godBarrageRef.current.age += dt
      if (godBarrageRef.current.age >= godBarrageRef.current.duration) godBarrageRef.current = null
    }
    nukeFlashRef.current = Math.max(0, nukeFlashRef.current - dt)
    bossAlertRef.current = Math.max(0, bossAlertRef.current - dt)
    asteroidWarningRef.current = Math.max(0, asteroidWarningRef.current - dt)
    asteroidSpawnDelayRef.current = Math.max(0, asteroidSpawnDelayRef.current - dt)
    for (const event of randomEventsRef.current) {
      event.warning = Math.max(0, event.warning - dt)
      if (event.warning <= 0) event.age = Math.min(event.duration, event.age + dt)
    }

    // Advance locally predicted shots and expire stale ones
    const nowMs = performance.now()
    const expiry = nowMs - getGuestShotTtlMs(multiplayerRttRef.current)
    let localWrite = 0
    for (const shot of guestLocalShotsRef.current) {
      if (shot.spawnedAt > expiry && advanceRaidEventShot(shot, dt, hole)) {
        guestLocalShotsRef.current[localWrite] = shot
        localWrite++
      }
    }
    guestLocalShotsRef.current.length = localWrite
  }, [])

  const updateMultiplayerConnection = useCallback((time: number) => {
    const session = multiplayerSessionRef.current
    if (!session) return
    if (time - multiplayerLastConnectionCheckRef.current < MULTIPLAYER_CONNECTION_CHECK_MS) return
    multiplayerLastConnectionCheckRef.current = time

    const socket = session.socket
    let quality: MultiplayerConnectionQuality = 'good'

    if (socket.readyState !== WebSocket.OPEN) {
      quality = 'offline'
    } else {
      const ping=coopLink.ping(time)
      if(ping)sendGamePayload(ping)
      if (
        time - multiplayerLastHeartbeatRef.current >= MULTIPLAYER_HEARTBEAT_INTERVAL_MS &&
        multiplayerHeartbeatSentAtRef.current === 0
      ) {
        multiplayerLastHeartbeatRef.current = time
        multiplayerHeartbeatSentAtRef.current = time
        try {
          socket.send(JSON.stringify({ type: 'ping' }))
        } catch {
          quality = 'offline'
        }
      }

      const heartbeatAge = multiplayerHeartbeatSentAtRef.current > 0
        ? time - multiplayerHeartbeatSentAtRef.current
        : 0
      if (heartbeatAge > MULTIPLAYER_HEARTBEAT_TIMEOUT_MS) {
        quality = 'offline'
        multiplayerHeartbeatSentAtRef.current = 0
      }

      const rtt = multiplayerRttRef.current
      if (quality !== 'offline' && rtt !== null) {
        if (rtt > 520) quality = 'poor'
        else if (rtt > 240) quality = 'ok'
      }

      if (quality !== 'offline' && socket.bufferedAmount > MULTIPLAYER_MAX_BUFFERED_BYTES * 0.65) {
        quality = 'poor'
      }

      if (!session.isHost) {
        const hostPacketAge = multiplayerLastHostPacketTimeRef.current > 0
          ? time - multiplayerLastHostPacketTimeRef.current
          : 0
        if (hostPacketAge > MULTIPLAYER_STATE_LOST_MS) quality = 'offline'
        else if (hostPacketAge > MULTIPLAYER_STATE_STALE_MS && quality === 'good') quality = 'poor'
      } else if (remotePlayerRef.current && multiplayerLastGuestInputAtRef.current > 0) {
        const guestInputAge = time - multiplayerLastGuestInputAtRef.current
        if (guestInputAge > MULTIPLAYER_GUEST_STALE_MS) {
          if(quality==='good')quality='poor'
          remotePointerTargetRef.current=null;remoteKeysRef.current.clear()
          remoteChargeRef.current=0
        }
      }
    }

    multiplayerConnectionQualityRef.current = quality
    const rtt = multiplayerRttRef.current
    const label = getConnectionLabel(quality, rtt)
    setMultiplayerConnection((current) => {
      const currentBucket = current.rtt === null ? null : Math.round(current.rtt / 50)
      const nextBucket = rtt === null ? null : Math.round(rtt / 50)
      if (current.quality === quality && current.label === label && currentBucket === nextBucket) return current
      return { quality, label, rtt }
    })
  }, [sendGamePayload])

  useEffect(() => {
    const session = multiplayerSession
    if (!session) return

    multiplayerSessionRef.current = session
    if(coopLink.configure(session.connectionMode==='local',session.peerId+':'+session.roomCode)){
      guestInputAckRef.current=undefined;pendingCoopStateRef.current=null
      guestChaseRef.current=networkChaseRef.current=undefined
      multiplayerLastAppliedSeqRef.current=0;multiplayerLastSendRef.current=0
      resetGuestPredictionState()
    }
    let socket = session.socket
    let cancelReconnect: (() => void) | undefined
    let clock = 0
    const finishWait = () => {
      clearInterval(clock)
      session.rejoinUntil = undefined
      setRejoinSeconds(0)
      multiplayerHeartbeatSentAtRef.current = 0
      multiplayerLastSendRef.current = 0
      multiplayerLastHostPacketTimeRef.current = performance.now()
      resetGuestPredictionState()
    }
    const waitForSeat = () => {
      session.rejoinUntil ??= Date.now() + 20000
      clearInterval(clock)
      const tick = () => setRejoinSeconds(Math.max(1, Math.ceil(((session.rejoinUntil ?? 0) - Date.now()) / 1000)))
      tick()
      clock = window.setInterval(tick, 500)
      remotePointerTargetRef.current = null
      remotePointerVisualRef.current = null
      remoteKeysRef.current.clear()
      remoteChargeRef.current = 0
    }
    socket.onmessage = null

    const handleSocketMessage = (event: MessageEvent) => {
      if (multiplayerSessionRef.current !== session) return
      let message: RelayGameMessage
      try {
        message = JSON.parse(event.data) as RelayGameMessage
      } catch {
        return
      }

      if (message.type === 'peer-reconnecting' && session.isHost) {
        waitForSeat()
        return
      }
      if (message.type === 'room-update') {
        if (session.rejoinUntil) finishWait()
        const room = 'room' in message
          ? message.room as { players?: RaidMultiplayerSession['players'] } | null
          : null
        const players = room?.players ?? []
        const otherPlayerStillConnected = players.some((player) => player.id !== session.peerId)
        if (!otherPlayerStillConnected) {
          if (session.isHost) {
            remotePlayerRef.current = null
            remotePointerTargetRef.current = null
            remotePointerVisualRef.current = null
            remoteKeysRef.current = new Set()
            multiplayerSessionRef.current = null
            socket.close()
            syncSnapshot()
          } else {
            multiplayerSessionRef.current = null
            socket.close()
            stopRaidBgmRef.current()
            stopBGM()
            onClose()
          }
        } else {
          session.players = players
        }
        return
      }

      if (message.type === 'pong') {
        const sentAt = multiplayerHeartbeatSentAtRef.current
        if (sentAt > 0) {
          const rtt = performance.now() - sentAt
          if(coopLink.rtt===null)multiplayerRttRef.current = multiplayerRttRef.current === null
            ? rtt
            : (multiplayerRttRef.current * 0.7) + (rtt * 0.3)
          multiplayerHeartbeatSentAtRef.current = 0
        }
        return
      }

      if (message.type !== 'game-message') return
      if (message.from === session.peerId || !session.players.some(player=>player.id===message.from)) return
      if('roomCode' in message && typeof message.roomCode==='string' && message.roomCode!==session.roomCode)return

      const payload = 'payload' in message
        ? message.payload as { type?: unknown; id?: unknown; input?: MultiplayerInput; state?: MultiplayerHostState }
        : null
      if (!payload || typeof payload !== 'object') return

      if(payload.type==='link-ping' && Number.isSafeInteger(payload.id)){
        sendGamePayload({type:'link-pong',id:payload.id});return
      }
      if(payload.type==='link-pong'){
        coopLink.pong(payload.id,performance.now())
        if(coopLink.rtt!==null)multiplayerRttRef.current=coopLink.rtt
        return
      }
      if (session.isHost && payload.type === 'input' && payload.input) {
        const input = readCoopInput(payload.input)
        if(!input || !coopLink.acceptInput(input.seq))return
        multiplayerLastGuestInputAtRef.current = performance.now()
        const previousView = guestChaseRef.current
        guestChaseRef.current = input.chase
        const chaseSteering = input.chase === true && !session.players.some(p => !supportsChase(p.shipKey))
        const hasChangedView = previousView !== input.chase
        remotePointerTargetRef.current = cloneVec(input.target)
        remotePointerVisualRef.current = cloneVec(input.pointer)
        remoteKeysRef.current.clear()
        for (const key of input.keys as string[]) remoteKeysRef.current.add(key.toLowerCase())
        multiplayerRemoteNukeRef.current = input.nuke
        remoteHeldSpecialRef.current = input.excalibur === true
        remoteChargeRef.current = input.excaliburCharge ?? 0
        const remotePlayer = remotePlayerRef.current
        if (remotePlayer) remotePlayer.sizeScale = clampRaidShipSize(input.shipSizeScale)
        if (hasChangedView) guestInputAckRef.current=undefined
        if (remotePlayer && remotePlayer.hp > 0 && input.position && !hasChangedView &&
            Boolean(input.positionChase) === chaseSteering && (remotePlayer.chaseY !== undefined) === chaseSteering &&
            phaseRef.current === 'playing' && stageEntryRef.current <= 0 && stageClearRef.current <= 0 &&
            !carrierStopRef.current?.remaining && (remotePlayer.barrageRecovery ?? 0) <= 0 && remotePlayer.y <= HEIGHT) {
          const targetX = clamp(input.position.x, 4, 96)
          const targetY = clamp(input.position.y, 13, 93)
          const dx = targetX - remotePlayer.x
          const currentY = remotePlayer.chaseY ?? remotePlayer.y
          const dy = targetY - currentY
          if (dx * dx + dy * dy > MULTIPLAYER_REMOTE_INPUT_SNAP_DISTANCE_SQ) {
            remotePlayer.x = targetX
            if (chaseSteering) wingFlight.correctControlY(remotePlayer,targetY)
            else remotePlayer.y = targetY
          } else {
            remotePlayer.x += dx * MULTIPLAYER_REMOTE_INPUT_BLEND
            if (chaseSteering) wingFlight.correctControlY(remotePlayer,currentY + dy * MULTIPLAYER_REMOTE_INPUT_BLEND)
            else remotePlayer.y += dy * MULTIPLAYER_REMOTE_INPUT_BLEND
          }
          if(input.seq!==undefined)guestInputAckRef.current={seq:input.seq,x:remotePlayer.x,y:remotePlayer.chaseY ?? remotePlayer.y}
        }
      } else if (!session.isHost && payload.type === 'state' && payload.state) {
        const incoming=payload.state
        if(Number.isSafeInteger(incoming.seq) && incoming.seq>multiplayerLastAppliedSeqRef.current && incoming.seq>(pendingCoopStateRef.current?.seq ?? 0))pendingCoopStateRef.current=incoming
      }
    }

    const disconnect = () => {
      if(multiplayerSessionRef.current!==session)return
      finishWait()
      multiplayerSessionRef.current = null
      pendingCoopStateRef.current=null
      remotePointerTargetRef.current=null;remotePointerVisualRef.current=null;remoteKeysRef.current.clear()
      remoteChargeRef.current=0
      multiplayerConnectionQualityRef.current = 'offline'
      setMultiplayerConnection({ quality: 'offline', label: 'Disconnected', rtt: multiplayerRttRef.current })
      if(session.isHost){remotePlayerRef.current=null;syncSnapshot()}
      else {stopRaidBgmRef.current();stopBGM();onClose()}
    }
    const bind = () => {
      socket.onclose = handleSocketClose
      socket.addEventListener('message', handleSocketMessage)
    }
    const handleSocketClose = () => {
      if (multiplayerSessionRef.current !== session) return
      if (session.isHost || !session.ticket) { disconnect(); return }
      waitForSeat()
      pendingCoopStateRef.current = null
      socket.removeEventListener('message', handleSocketMessage)
      cancelReconnect = resumeGuest(session, () => {
        socket = session.socket
        finishWait()
        bind()
      }, disconnect)
    }
    bind()
    if (socket.readyState === WebSocket.CLOSED) handleSocketClose()
    else if (session.rejoinUntil) waitForSeat()

    return () => {
      clearInterval(clock)
      cancelReconnect?.()
      socket.removeEventListener('message', handleSocketMessage)
      if(socket.onclose===handleSocketClose)socket.onclose=null
      pendingCoopStateRef.current=null
    }
  }, [applyMultiplayerState, multiplayerSession, onClose, resetGuestPredictionState, sendGamePayload, syncSnapshot])

  const addRipple = useCallback((x: number, y: number, color: string, size: number, lift?: number) => {
    const quality = graphicsQualityRef.current
    if (quality === 'low') return
    const profile = getRaidGraphicsProfile(quality, false, isCoOpActive())
    if (ripplesRef.current.length >= profile.maxRipples) {
      const candidate = rippleReplacement(ripplesRef.current, size * 0.72)
      if (candidate < 0) return
      recycleRipple(ripplesRef.current[candidate])
      ripplesRef.current.splice(candidate, 1)
      // A graphics-setting reduction may lower the live effect cap.
      while (ripplesRef.current.length >= profile.maxRipples) recycleRipple(ripplesRef.current.shift()!)
    }
    const rippleLife = rippleLifetime(size, isWarmRaidEffectColor(color))
    const ripple = acquireRipple(x, y, color, size * 0.72, rippleLife)
    ripple.lift = lift ?? flight.effectLift(x,y,enemiesRef.current,asteroidsRef.current)
    ripplesRef.current.push(ripple)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const getNow = () => (
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now()
    )
    const setRaidBgmVolumeSmooth = (audio: HTMLAudioElement, target: number, durationMs: number) => {
      const startVolume = audio.volume
      const startedAt = getNow()
      if (raidBgmDuckAnimationRef.current) window.cancelAnimationFrame(raidBgmDuckAnimationRef.current)

      const step = () => {
        if (raidBgmElementRef.current !== audio) return
        const progress = durationMs <= 0 ? 1 : Math.max(0, Math.min(1, (getNow() - startedAt) / durationMs))
        const eased = 1 - Math.pow(1 - progress, 3)
        audio.volume = Math.max(0, Math.min(1, startVolume + (target - startVolume) * eased))
        if (progress < 1) {
          raidBgmDuckAnimationRef.current = window.requestAnimationFrame(step)
        } else {
          raidBgmDuckAnimationRef.current = 0
        }
      }
      step()
    }
    const releaseDucker = registerGameSoundDucker((kind) => {
      const profile = getGameSoundBgmDuckProfile(kind)
      const audio = raidBgmElementRef.current
      const targetVolume = raidBgmTargetVolumeRef.current * raidBgmQuietGainRef.current
      if (!profile || !audio || audio.paused || targetVolume <= 0) return
      if (raidBgmDuckRestoreTimerRef.current) window.clearTimeout(raidBgmDuckRestoreTimerRef.current)
      const now = getNow()
      const duckedVolume = Math.min(audio.volume, targetVolume * profile.volumeScale)
      raidBgmDuckRestoreAtRef.current = Math.max(raidBgmDuckRestoreAtRef.current, now + profile.holdMs)
      setRaidBgmVolumeSmooth(audio, duckedVolume, profile.attackMs)
      raidBgmDuckRestoreTimerRef.current = window.setTimeout(() => {
        raidBgmDuckRestoreTimerRef.current = 0
        raidBgmDuckRestoreAtRef.current = 0
        if (raidBgmElementRef.current === audio) {
          setRaidBgmVolumeSmooth(audio, raidBgmTargetVolumeRef.current * raidBgmQuietGainRef.current, profile.releaseMs)
        }
      }, Math.max(0, raidBgmDuckRestoreAtRef.current - now))
    })

    return () => {
      releaseDucker()
      if (raidBgmDuckAnimationRef.current) window.cancelAnimationFrame(raidBgmDuckAnimationRef.current)
      if (raidBgmDuckRestoreTimerRef.current) window.clearTimeout(raidBgmDuckRestoreTimerRef.current)
      raidBgmDuckAnimationRef.current = 0
      raidBgmDuckRestoreTimerRef.current = 0
      raidBgmDuckRestoreAtRef.current = 0
    }
  }, [])

  const stopRaidBgm = useCallback(() => {
    if (bgmFadeRef.current) cancelAnimationFrame(bgmFadeRef.current)
    bgmFadeRef.current = 0
    raidBgmPlayRef.current = null
    if (raidBgmLoadRef.current) {
      raidBgmLoadRef.current.abort()
      raidBgmLoadRef.current = null
      raidBgmTrackRef.current = null
    }
    if (typeof window !== 'undefined') {
      if (raidBgmDuckAnimationRef.current) window.cancelAnimationFrame(raidBgmDuckAnimationRef.current)
      if (raidBgmDuckRestoreTimerRef.current) window.clearTimeout(raidBgmDuckRestoreTimerRef.current)
    }
    raidBgmDuckAnimationRef.current = 0
    raidBgmDuckRestoreTimerRef.current = 0
    raidBgmDuckRestoreAtRef.current = 0
    raidBgmTargetVolumeRef.current = 0
    raidBgmQuietGainRef.current = 1
    if (raidBgmElementRef.current) {
      raidBgmElementRef.current.pause()
      raidBgmElementRef.current.currentTime = 0
    }
    raidBgmModeRef.current = null
    raidBgmStageRef.current = 0
    raidBgmBossKindRef.current = null
  }, [])

  const resumeRaidBgm = useCallback(() => {
    const audio = raidBgmElementRef.current
    if (!raidBgmModeRef.current || !audio?.paused || !audio.getAttribute('src') ||
      audio.error || raidBgmLoadRef.current || raidBgmPlayRef.current || !getGameSoundEnabled()) return
    const attempt = audio.play()
    raidBgmPlayRef.current = attempt
    void attempt.catch(() => {
      // A blocked play can be retried on the next tap, click, or key press.
    }).finally(() => {
      if (raidBgmPlayRef.current === attempt) raidBgmPlayRef.current = null
    })
  }, [])

  const startRaidBgm = useCallback((stage: number, mode: RaidBgmMode = 'cruise', bossKind: BossKind | null = null) => {
    if (typeof window === 'undefined') return
    if (!getGameSoundEnabled()) {
      stopRaidBgm()
      return
    }

    const track = getRaidBgmTrack(stage, mode, bossKind)
    // Mobile browsers can grant playback permission to an individual element.
    // Keep the same element from the briefing through every track change.
    const audio = raidBgmElementRef.current ??= new Audio()
    const sameTrack = raidBgmTrackRef.current === track && !audio.error
    const previousMode = raidBgmModeRef.current
    raidBgmModeRef.current = mode
    raidBgmStageRef.current = stage
    raidBgmTrackRef.current = track
    raidBgmBossKindRef.current = bossKind
    if (mode !== 'cruise' && mode !== 'combat') raidBgmQuietGainRef.current = 1

    const mix = getGameAudioMixSettings()
    raidBgmTargetVolumeRef.current = RAID_BGM_LEVEL[mode] * mix.master * mix.bgm
    if (sameTrack) {
      if (mode !== previousMode && !bgmFadeRef.current && !raidBgmDuckRestoreTimerRef.current) {
        audio.volume = raidBgmTargetVolumeRef.current * raidBgmQuietGainRef.current
      }
      resumeRaidBgm()
      return
    }

    if (bgmFadeRef.current) cancelAnimationFrame(bgmFadeRef.current)
    if (raidBgmDuckAnimationRef.current) cancelAnimationFrame(raidBgmDuckAnimationRef.current)
    if (raidBgmDuckRestoreTimerRef.current) window.clearTimeout(raidBgmDuckRestoreTimerRef.current)
    bgmFadeRef.current = 0
    raidBgmDuckRestoreAtRef.current = 0
    raidBgmDuckRestoreTimerRef.current = 0
    raidBgmDuckAnimationRef.current = 0
    raidBgmPlayRef.current = null
    raidBgmLoadRef.current?.abort()
    raidBgmLoadRef.current = null
    audio.pause()
    audio.removeAttribute('src')
    if (raidBgmObjectUrlRef.current) {
      URL.revokeObjectURL(raidBgmObjectUrlRef.current)
      raidBgmObjectUrlRef.current = null
    }
    audio.loop = true
    audio.preload = 'auto'
    audio.volume = 0
    const started = performance.now()
    const fade = (time: number) => {
      const progress = Math.max(0, Math.min(1, (time - started) / 360))
      if (!raidBgmDuckRestoreTimerRef.current && !raidBgmDuckAnimationRef.current) {
        audio.volume = raidBgmTargetVolumeRef.current * raidBgmQuietGainRef.current * progress
      }
      bgmFadeRef.current = progress < 1 ? requestAnimationFrame(fade) : 0
    }
    bgmFadeRef.current = requestAnimationFrame(fade)
    if (Capacitor.getPlatform() !== 'android') {
      audio.src = track
      resumeRaidBgm()
      return
    }

    // Read Android's verified local file with a normal GET. The media player
    // can seek and loop the resulting Blob without WebView Range requests.
    audio.load()
    const load = new AbortController()
    raidBgmLoadRef.current = load
    void fetch(track, { signal: load.signal }).then(response => {
      if (!response.ok) throw new Error(`Soundtrack HTTP ${response.status}`)
      return response.blob()
    }).then(blob => {
      if (load.signal.aborted) return
      if (!blob.size || !/^(audio\/|application\/ogg$)/i.test(blob.type)) throw new Error('Invalid soundtrack response')
      const localUrl = URL.createObjectURL(blob)
      raidBgmObjectUrlRef.current = localUrl
      raidBgmLoadRef.current = null
      audio.src = localUrl
      resumeRaidBgm()
    }).catch(error => {
      if (load.signal.aborted) return
      console.warn('Could not read the local raid soundtrack', track, error)
      raidBgmLoadRef.current = null
      audio.src = track
      resumeRaidBgm()
    })
  }, [resumeRaidBgm, stopRaidBgm])

  stopRaidBgmRef.current = stopRaidBgm
  startRaidBgmRef.current = startRaidBgm

  useEffect(() => {
    const retryVisibleAudio = () => {
      if (!document.hidden) resumeRaidBgm()
    }
    window.addEventListener('click', resumeRaidBgm)
    window.addEventListener('pointerup', resumeRaidBgm)
    window.addEventListener('keydown', resumeRaidBgm)
    document.addEventListener('visibilitychange', retryVisibleAudio)

    return () => {
      window.removeEventListener('click', resumeRaidBgm)
      window.removeEventListener('pointerup', resumeRaidBgm)
      window.removeEventListener('keydown', resumeRaidBgm)
      document.removeEventListener('visibilitychange', retryVisibleAudio)
    }
  }, [resumeRaidBgm])

  const getCachedEquippedCosmetics = (shipKey: string) => {
    const progress = progressRef.current
    const cached = shipCosmeticsCacheRef.current.get(shipKey)
    if (cached?.progress === progress) return cached.cosmetics
    const cosmetics = getEquippedShipCosmetics(progress, shipKey)
    shipCosmeticsCacheRef.current.set(shipKey, { progress, cosmetics })
    return cosmetics
  }

  useEffect(() => {
    if (typeof window === 'undefined') return

    const refreshViewportMetrics = () => {
      const root = rootRef.current
      if (!root) return
      root.style.setProperty('--raid-field-width', `${root.clientHeight}px`)
      root.style.setProperty('--raid-field-height', `${root.clientWidth}px`)
      viewportMetricsRef.current = makeRaidViewportMetrics(root, graphicsQualityRef.current, isCoOpActive(), landscapeRef.current)
    }

    landscapeRef.current = flightView === 'landscape'
    refreshViewportMetrics()
    const root = rootRef.current
    const resizeObserver = typeof ResizeObserver !== 'undefined' && root ? new ResizeObserver(refreshViewportMetrics) : null
    if (root && resizeObserver) resizeObserver.observe(root)
    window.addEventListener('resize', refreshViewportMetrics, { passive: true })

    return () => {
      resizeObserver?.disconnect()
      window.removeEventListener('resize', refreshViewportMetrics)
    }
  }, [flightView])

  useEffect(() => {
    const host = pixiBackgroundHostRef.current
    const shipHost = shipHostRef.current
    if (!host || !shipHost) return
    let cancelled = false
    const lease = mountRaid(shipHost, host, setShipRendererError)
    const { ships, background } = lease
    pixiBackgroundRef.current = background
    shipsRef.current = ships
    const preparation = lease.ready.then(async ready => {
      if (!ready || cancelled) return false
      // The moving capital ships at the edges are absent from reduced-motion
      // flight. Keep them when a high-detail view can show them immediately.
      const quality = graphicsQualityRef.current
      const session = multiplayerSessionRef.current
      const pending: Promise<unknown>[] = []
      if (!hangarTrial || quality === 'high' || quality === 'max') pending.push(background.prepareScenery('passing'))
      if (session) {
        const crew = session.players.map(member => {
          const ship = getShipByKey(member.shipKey)
          return sanitizePlayerVisualShipKey(ship.key, member.visualShipKey ?? getDefaultPlayerVisualShipKey(ship.key, progressRef.current))
        })
        pending.push(preloadCarrierAssets(crew), ships.prepareCarrier())
        if (session.players.some(p => p.shipKey === 'coreLander')) ships.prepareArchangel()
        const keys = crewHulls(crew)
        for (const key of entryHulls(1, 'campaign', false)) keys.add(key)
        for (const key of keys) pending.push(ships.prepareHull(key))
      }
      await Promise.all(pending)
      if (cancelled) return false
      // Exercise the real screen path while Start is still waiting for renderer
      // preparation. Tiny offscreen shader warmups miss first-use screen batches,
      // gradients and textures that otherwise hitch the first docked frame.
      if (!hangarTrial) {
        drawFxCanvas(performance.now())
      }
      if (rootRef.current) {
        rootRef.current.dataset.renderer = 'pixi'
        rootRef.current.dataset.shipRenderer = 'three'
      }
      return true
    }).catch(error => {
      if (!cancelled) setShipRendererError('The 3D scenery could not load. Reload to try again.')
      console.warn('Raid renderer preparation failed:', error)
      return false
    })
    rendererPreparationRef.current = preparation
    return () => {
      cancelled = true
      if (pixiBackgroundRef.current === background) pixiBackgroundRef.current = null
      if (shipsRef.current === ships) shipsRef.current = null
      if (rendererPreparationRef.current === preparation) rendererPreparationRef.current = null
      worldStories.stop()
      lease.release()
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (hangarTrial) return
    const warmupTimer = window.setTimeout(() => {
      warmRaidGeneratedEffectSprites()
      warmPickupVoiceSamples()
    }, 250)
    return () => window.clearTimeout(warmupTimer)
  }, [])

  const drawFxCanvas = useCallback((time = performance.now()) => {
    const canvas = fxCanvasRef.current
    const root = rootRef.current
    if (!canvas || !root) return

    // Keep the same camera through approach, servicing, and deck clearance.
    const mode = flightViewRef.current
    const chase = mode === 'chase' ? chaseCamera : undefined
    // Drop any lingering flash on a camera switch before either the hull
    // lighting or the Canvas overlay can paint it over the pilot's back.
    if (chase && muzzleFlashesRef.current.length) muzzleFlashesRef.current.length = 0
    const sideView = mode === 'landscape'
    if (sideView !== landscapeRef.current) {
      landscapeRef.current = sideView
      viewportMetricsRef.current = null
    }
    if (root.dataset.camera !== (chase ? 'chase' : mode === 'vertical' ? 'vertical' : 'side'))
      root.dataset.camera = chase ? 'chase' : mode === 'vertical' ? 'vertical' : 'side'
    const gfxQuality = graphicsQualityRef.current
    const multiplayerActive = isCoOpActive()
    let viewport = viewportMetricsRef.current
    if (!viewport || viewport.quality !== gfxQuality || viewport.multiplayer !== multiplayerActive) {
      viewport = makeRaidViewportMetrics(root, gfxQuality, multiplayerActive, landscapeRef.current)
      viewportMetricsRef.current = viewport
    }
    const { cssWidth, cssHeight, dpr, profile: gfxProfile, visualScale } = viewport
    const width = viewport.canvasWidth
    const height = viewport.canvasHeight

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      fxCanvasContextRef.current = null
      fxCanvasSmoothingQualityRef.current = null
    }

    const ctx = fxCanvasContextRef.current ?? canvas.getContext('2d', RAID_FX_CANVAS_CONTEXT_SETTINGS)
    if (!ctx) return
    fxCanvasContextRef.current = ctx
    const nextSmoothingQuality: ImageSmoothingQuality = gfxQuality === 'low' || gfxQuality === 'medium' ? 'medium' : 'high'
    if (fxCanvasSmoothingQualityRef.current !== nextSmoothingQuality) {
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = nextSmoothingQuality
      fxCanvasSmoothingQualityRef.current = nextSmoothingQuality
    }
    if (ctx.canvas.dataset.raidDpr !== String(dpr)) ctx.canvas.dataset.raidDpr = String(dpr)
    resetCanvasGravityWarp(ctx)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cssWidth, cssHeight)

    // Keep the exhaust under the hulls, including the glowing roots of the plumes.
    const exhaustCanvas = exhaustCanvasRef.current
    if (exhaustCanvas && (exhaustCanvas.width !== width || exhaustCanvas.height !== height)) {
      exhaustCanvas.width = width
      exhaustCanvas.height = height
    }
    const exhaustCtx = exhaustCanvas?.getContext('2d') ?? ctx
    if (exhaustCtx !== ctx) {
      if (exhaustCtx.imageSmoothingQuality !== nextSmoothingQuality) exhaustCtx.imageSmoothingQuality = nextSmoothingQuality
      resetCanvasGravityWarp(exhaustCtx)
      exhaustCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
      exhaustCtx.clearRect(0, 0, cssWidth, cssHeight)
    }

    const isGuestView = Boolean(multiplayerSessionRef.current && !multiplayerSessionRef.current.isHost)
    const ownShipRef = isGuestView ? remotePlayerRef.current : playerRef.current
    const playing = phaseRef.current === 'playing'
    const events = randomEventsRef.current
    const event = events.find(event => event.kind === 'rift')
    const ionEvent = events.find(event => event.kind === 'ion')
    const solarEvent = events.find(event => event.kind === 'solar')
    const reducedMotion = prefersRaidReducedMotion()
    const shotIntro=playing || phaseRef.current==='paused' ? burstIntroRef.current : null
    const focusOwnPilot=shotIntro?.second===isGuestView
    if (shotIntro) {
      const t=shotIntro.age/burstSeconds[shotIntro.model]
      const previous=burstCueRef.current
      if (playing) {
        if (previous<0) playRaidCue('flyby',-.32)
        if (previous<.38 && t>=.38) playRaidCue(shotIntro.model==='spiegel' ? 'shield' : 'beamCharge')
        if (previous<.83 && t>=.83) playRaidCue('core',.18)
      }
      burstCueRef.current=t
      if (root.dataset.burst!==shotIntro.model) root.dataset.burst=shotIntro.model
      const focus=burstFocus(t)
      const pan=reducedMotion ? 0 : (shotIntro.model==='strikeFreedom' ? -1 : 1)*focus*(.54-t)*20
      root.style.setProperty('--burst-focus',String(focus))
      root.style.setProperty('--burst-pan',pan+'%')
    } else {
      if (root.dataset.burst) {
        delete root.dataset.burst
        root.style.removeProperty('--burst-focus')
        root.style.removeProperty('--burst-pan')
      }
      burstCueRef.current=-1
    }
    const startWarp = (body: Vec, target = ctx) => {
      if (!gravityField) return false
      return beginCanvasGravityWarp(target, gravityWarp(gravityField, body),
        body.x * gravityField.scaleX, body.y * gravityField.scaleY)
    }
    const briefing = phaseRef.current === 'briefing'
    const stop = carrierStopRef.current
    const approaching = Boolean(stop?.remaining)
    const recoveryPending = isGuestView ? guestRecoveryPendingRef.current : pendingNextStageRef.current !== null
      && shouldRecoverAfterStage(raidModeRef.current, stageRef.current, pendingNextStageRef.current)
    const carrierActive = briefing || approaching || initialLaunchRef.current
    const ascent = carrierActive ? undefined : planetClearProgress(stageClearRef.current, stageRef.current, raidModeRef.current, enemiesRef.current)
    const pitch = ascent === undefined || reducedMotion ? 0 : ascentPitch(ascent)
    const carrierKind = sortieCarrier(playerRef.current.ship.key,remotePlayerRef.current?.ship.key)
    const underway = carrierKind === 'underway'
    const launchDuration = underway ? MESIAH_ENTRY_SECONDS : CARRIER_LAUNCH_SECONDS
    const carrierAge = briefing ? 0 : launchDuration - stageEntryRef.current
    const recovery = approaching && stop
      ? sampleCarrierRecovery(CARRIER_RECOVERY_SECONDS - stop.remaining, landscapeRef.current, reducedMotion, cssHeight < 700, underway)
      : null
    const carrier = carrierActive
      ? recovery ?? sampleCarrierLaunch(carrierAge, landscapeRef.current, reducedMotion, cssHeight < 700, underway)
      : null
    const pairedDeck = !!remotePlayerRef.current
    const archangel = carrier && carrierKind==='archangel'
      ? archangelCue(carrierAge,stop?.remaining ?? 0,pairedDeck,reducedMotion) : undefined
    if (carrier) {
      const stage = briefing ? (underway ? 'underway' : 'docked') : carrier.phase
      if (root.dataset.carrierStage !== stage) root.dataset.carrierStage = stage
      const setStyle = (name: string, value: string) => {
        if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value)
      }
      setStyle('--raid-launch-opacity', archangel ? '0' : String(carrier.backdrop))
      setStyle('--carrier-shift-x', `${landscapeRef.current ? -carrier.shift * cssHeight : 0}px`)
      setStyle('--carrier-shift-y', `${landscapeRef.current ? 0 : carrier.shift * cssHeight}px`)
    } else if (root.dataset.carrierStage !== 'flight') {
      root.dataset.carrierStage = 'flight'
      root.style.setProperty('--raid-launch-opacity', '0')
      root.style.setProperty('--carrier-shift-x', '0px')
      root.style.setProperty('--carrier-shift-y', '0px')
    }
    if (chase) {
      const launch = (initialLaunchRef.current || briefing) && !underway ? (carrierAge - CARRIER_DEPARTURE_START) /
        (CARRIER_LAUNCH_SECONDS - CARRIER_DEPARTURE_START) : undefined
      const approach = recovery && stop && !underway ? (CARRIER_RECOVERY_SECONDS - stop.remaining) / CHASE_APPROACH_SECONDS : undefined
      const cameraPilot=ownShipRef ?? playerRef.current
      chase.update(time, sceneryRunTokenRef.current, cameraPilot, phaseRef.current === 'paused',
        reducedMotion, sameScreenCoopRef.current, ownShipRef?.engineBoost ?? 0, launch, approach, cssWidth/cssHeight,
        (carrierAge-CARRIER_IGNITION_START)/(CARRIER_DEPARTURE_START-CARRIER_IGNITION_START), pitch)
    } else chaseCamera.reset()
    const hole = event && getBlackHole(event)
    const horizon = chase && hole ? {...hole,x:chase.xAt(hole.x,hole.y),y:chase.yAt(hole.y),
      radius:Math.abs(chase.xAt(hole.x+hole.radius,hole.y)-chase.xAt(hole.x,hole.y))} : hole
    const gravityField: GravityField | null = event && horizon && event.warning <= 0
      ? { hole:horizon, scaleX:cssWidth/WIDTH, scaleY:cssHeight/HEIGHT, reducedMotion, age:event.age,
          depth:chase && hole ? chase.range(hole.y) : undefined,
          captures:chase ? event.captures?.map(capture=>chase.capture(capture)) : event.captures } : null
    const toX = (value: number) => (value / WIDTH) * cssWidth
    const toY = (value: number) => (value / HEIGHT) * cssHeight
    // Actual viewport dimensions decide which sprites reach the renderer.
    const drawBounds = createRaidVisibilityBounds(cssWidth, cssHeight, WIDTH, HEIGHT)

    if (paletteClassRef.current !== root.className) {
      paletteClassRef.current = root.className
      paletteRef.current = readRaidPalette(root)
    }

    const shake = comfort().steady ? {x:0,y:0} : getRaidCameraShakeOffset(cameraShakeRef.current, time, cssWidth, cssHeight)
    const isShaking = shake.x !== 0 || shake.y !== 0
    if (isShaking) {
      root.style.setProperty('--raid-camera-x', `${shake.x.toFixed(2)}px`)
      root.style.setProperty('--raid-camera-y', `${shake.y.toFixed(2)}px`)
      cameraShakeAppliedRef.current = true
    } else if (cameraShakeAppliedRef.current) {
      root.style.setProperty('--raid-camera-x', '0px')
      root.style.setProperty('--raid-camera-y', '0px')
      cameraShakeAppliedRef.current = false
    }
    const activeBoss = carrierActive ? undefined : enemiesRef.current.find((enemy) => enemy.isBoss && enemy.hp > 0)
    const stageOneCruise = stageRef.current === 1 && raidModeRef.current === 'campaign'
    const cruiseAge = stageOneCruise && !carrierActive && !activeBoss && stageEntryRef.current <= 0 &&
      stageClearRef.current <= 0 && (playing || phaseRef.current === 'paused') ? journeyStageAgeRef.current : -1
    const departingFromDock = Boolean(stop && initialLaunchRef.current && stageRef.current !== stop.sourceStage)
    const sceneryStage = departingFromDock && stop && carrierAge < (underway ? 0 : CARRIER_DEPARTURE_START)
      ? stop.sourceStage : stageRef.current
    const campaignBackgroundStageTheme =
      raidModeRef.current !== 'endless'
        ? sceneryStage === 5
          ? RAID_BOSS_BACKGROUND_THEME_SQUID
          : sceneryStage === 10
            ? RAID_BOSS_BACKGROUND_THEME_SNAKE
            : sceneryStage >= MAX_RAID_STAGE ? RAID_BOSS_BACKGROUND_THEME_FINAL : sceneryStage
        : sceneryStage
    const backgroundStageTheme =
      activeBoss?.bossKind === 'squid' ? RAID_BOSS_BACKGROUND_THEME_SQUID :
        activeBoss?.bossKind === 'snake' ? RAID_BOSS_BACKGROUND_THEME_SNAKE :
          activeBoss?.bossKind === 'final' || activeBoss?.bossKind === 'devil' ? RAID_BOSS_BACKGROUND_THEME_FINAL :
            campaignBackgroundStageTheme
    const projectileGlow = !isWateryWorldTheme(backgroundStageTheme) && !isVolcanicWorldTheme(backgroundStageTheme)

    const measured = showPerfHudRef.current
    const costs = drawCostsRef.current
    const backgroundStart = measured ? performance.now() : 0
    // Animation cadence follows the actual render frame; only expensive
    // background geometry is throttled independently by PixiRaidBackground.
    const pixiBackground = pixiBackgroundRef.current
    // Bake expensive composite boss artwork during the stage approach rather
    // than during the boss's first live combat frames.
    if (pixiBackground && !activeBoss) {
      const queuedBoss = stop?.boss
      const nextBossArt = queuedBoss === 'squid' || queuedBoss === 'snake' || queuedBoss === 'devil' || queuedBoss === 'final' ? queuedBoss
        : stageRef.current === NORMAL_RAID_DEVIL_BONUS_STAGE ? 'devil'
        : stageRef.current === 5 ? 'squid'
        : stageRef.current === 10 ? 'snake'
        : stageRef.current >= MAX_RAID_STAGE ? 'final' : null
      pixiBackground.prewarmGpuBoss(nextBossArt, cssWidth, cssHeight, time)
    }

    // Update GPU scenery transforms on EVERY presented frame. The 31 ms mobile
    // throttle caused stars, clouds and islands to jump in visibly delayed steps.
    // PixiRaidBackground.render keeps expensive vector tessellation cached.
    if (pixiBackground) {
      const stageRush = ascent !== undefined ? pitch : stageClearRef.current > 0 ? clamp(stageClearRef.current / STAGE_CLEAR_SECONDS, 0, 1) : 0
      const thrust = carrier ? (briefing && stop ? 0 : carrier.engine) : ownShipRef?.engineBoost ?? 0
      const thrustRush = playing && (ownShipRef?.hp ?? 0) > 0 ? clamp((thrust - .35) * .46, 0, .46) : 0
      const bossIntensity = activeBoss ? 1 : bossAlertRef.current > 0 ? clamp(bossAlertRef.current / 2.4, 0, 1) : 0
      const devilCorruption = activeBoss?.bossKind === 'devil' ? clamp(0.45 + (1 - activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 0.75, 0, 1) : 0
      const finalBattleIntensity = activeBoss?.bossKind === 'final'
        ? clamp(0.78 + (1 - activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 0.22, 0, 1)
        : raidModeRef.current !== 'endless' && stageRef.current >= MAX_RAID_STAGE
          ? 0.68
          : 0

      pixiBackground.render({
        chase, lens:gravityField?.hole, sectorAge:journeyStageAgeRef.current,
        palette: paletteRef.current,
        width: cssWidth,
        height: cssHeight,
        time,
        quality: gfxQuality,
        stageTheme: backgroundStageTheme,
        landscape: landscapeRef.current,
        paused: phaseRef.current === 'paused',
        runToken: sceneryRunTokenRef.current,
        stageNumber: sceneryStage,
        cruiseAge,
        raidMode: raidModeRef.current,
        stageAge: briefing && !stop ? 0 : journeyStageAgeRef.current,
        clearRemaining: carrierActive || recoveryPending ? 0 : stageClearRef.current,
        entryRemaining: departingFromDock
          ? getRaidStageEntrySeconds(sceneryStage, raidModeRef.current) * Math.min(1, stageEntryRef.current / (underway ? MESIAH_ENTRY_SECONDS : 3.2))
          : briefing && !stop ? launchDuration : stop ? 0 : stageEntryRef.current,
        dockDeparture: departingFromDock,
        dpr,
        stageRush: Math.max(stageRush, thrustRush),
        playerX: ownShipRef?.x ?? 50,
        playerY: ownShipRef?.y ?? 65,
        bossIntensity,
        devilCorruption,
        finalBattleIntensity,
        hideSunDisc: Boolean(solarEvent),
      })
    }

    const visibleEnemies = chase && !carrier ? chase.list(enemiesRef.current,'enemy') : enemiesRef.current
    // Reserve tracer slots for threats before the player's spread and escorts.
    const visibleEnemyShots = chase && !carrier ? chase.list(enemyShotsRef.current,'incoming') : enemyShotsRef.current
    const visibleShots = chase && !carrier ? chase.list(shotsRef.current,'bolt') : shotsRef.current
    const visibleGuestLocalShots = chase && !carrier ? chase.list(guestLocalShotsRef.current,'bolt') : guestLocalShotsRef.current
    const visibleAsteroids = chase && !carrier ? chase.list(asteroidsRef.current,'rock') : asteroidsRef.current
    const visibleAsteroidApproach = chase && !carrier ? chase.list(asteroidApproachRef.current,'rock',
      1 - asteroidSpawnDelayRef.current / ASTEROID_CLUSTER_SPAWN_DELAY_SECONDS) : asteroidApproachRef.current
    const visibleRipples = chase && !carrier ? chase.list(ripplesRef.current,'effect') : ripplesRef.current
    const visibleSparks = chase && !carrier ? chase.list(sparksRef.current,'effect') : sparksRef.current
    const visibleMeteors = chase && !carrier ? chase.list(meteorsRef.current,'debris') : meteorsRef.current
    const visiblePowerUps = chase && !carrier ? chase.list(powerUpsRef.current,'pickup') : powerUpsRef.current
    const visibleWrecks = chase && !carrier ? chase.list(wrecksRef.current,'debris') : wrecksRef.current
    const destructionEffects=scenePresentation.prepareDestructionEffects(time,phaseRef.current,cssWidth,cssHeight,reducedMotion,carrierActive,chase)
    const spatialHazards = shipsRef.current?.render({ chase, archangel,
      burst:shotIntro, burstPilot:focusOwnPilot ? PLAYER_COLOR : ALLY_PLAYER_COLOR,
      environment:!carrierActive ? {
        reduced:reducedMotion, landscape:landscapeRef.current,
        landmarks:chase ? undefined : pixiBackground?.getSpatialWrecks(),
        shots:visibleShots, guestShots:visibleGuestLocalShots, enemyShots:visibleEnemyShots,
        stage:sceneryStage, age:journeyStageAgeRef.current, fleet:pixiBackground?.fleetSize ?? 0,
        flyby:projectileGlow && !activeBoss && raidModeRef.current==='campaign' && stageClearRef.current<=0 && stageEntryRef.current<=0,
        wrecks:visibleWrecks, meteors:visibleMeteors, field:gravityField,
        rift:event, hole, solar:solarEvent, strikes:ionStrikesRef.current,
        strike:nukeStrikeRef.current,impact:nukeBlastOriginRef.current,flash:comfort().dim ? 0 : nukeFlashRef.current,
      } : undefined,
      width: cssWidth,height: cssHeight,dpr,landscape:landscapeRef.current,measureGpu: measured,
      lighting: pixiBackground?.getShipLighting(), dock: chase ? chase.deckLight : carrier?.backdrop ?? 0,
      combat:carrierActive?undefined:{chase,time,paused:!playing,ripples:visibleRipples,shots:visibleShots,muzzles:muzzleFlashesRef.current,destructionEffects,deepSpace:projectileGlow},
      eclipseAt: (x,y) => pixiBackground?.getEclipseAt(x,y) ?? 0 }) && !carrierActive
    const spatialShots = spatialHazards ? shipsRef.current?.spatialShots : undefined
    pixiBackground?.useSpatialWrecks(!!spatialHazards)
    costs.backgroundMs = measured ? performance.now() - backgroundStart : 0
    // One WebGL pass now presents animated scenery and pooled foreground
    // sprites together. The complex Canvas overlay still draws every frame.
    const gpuStart = measured ? performance.now() : 0
    const missileSmoke=missileSmokeRef.current ?? (missileSmokeRef.current=new MissileSmokeTrails())
    if (carrierActive || phaseRef.current!=='playing' && phaseRef.current!=='paused') missileSmoke.clear()
    else missileSmoke.update(time,phaseRef.current==='paused',sceneryRunTokenRef.current,
      visibleShots,visibleGuestLocalShots,cssWidth,cssHeight,visualScale)
    const gpuForegroundDrawn = pixiBackground?.renderForeground({
      width: cssWidth,
      height: cssHeight,
      dpr,
      visualScale,
      chase, spatialShots,
      shipSize: shipSizeRef.current,
      landscape: landscapeRef.current,
      reducedMotion,
      time,
      guestView: Boolean(multiplayerSessionRef.current && !multiplayerSessionRef.current.isHost),
      measureGpu: measured,
      bounds: drawBounds,
      gravityField,
      drawAdvancedShotFx: gfxProfile.drawAdvancedShotFx,
      projectileGlow,
      drawRipples: gfxProfile.drawRipples,
      maxRipples: gfxProfile.maxRipples,
      maxSparks: gfxProfile.maxSparks,
      asteroids: carrierActive ? [] : visibleAsteroids,
      incomingAsteroids: carrierActive ? [] : visibleAsteroidApproach,
      asteroidApproachProgress: 1 - asteroidSpawnDelayRef.current / ASTEROID_CLUSTER_SPAWN_DELAY_SECONDS,
      enemies: carrierActive ? [] : visibleEnemies,
      shots: carrierActive ? [] : visibleShots,
      guestShots: carrierActive ? [] : visibleGuestLocalShots,
      missileSmoke: missileSmoke.puffs,
      destructionEffects,
      enemyShots: carrierActive ? [] : visibleEnemyShots,
      sparks: carrierActive ? [] : visibleSparks,
      ripples: carrierActive ? [] : visibleRipples,
    }) ?? false
    costs.gpuSubmitMs = measured ? performance.now() - gpuStart : 0
    const canvasStart = measured ? performance.now() : 0
    if (!gpuForegroundDrawn) {
      const smokeTexture=getRaidCombatFrame(COMBAT_TILE.smoke)
      if (smokeTexture) for (const puff of missileSmoke.puffs) {
        if (puff.alpha<=.002) continue
        const size=puff.size*visualScale
        if (!raidObjectInView(drawBounds,puff.x,puff.y,size*50/cssWidth,size*50/cssHeight)) continue
        drawRaidCombatTexture(ctx,smokeTexture,toX(puff.x),toY(puff.y),size,size*.8,puff.rotation,false,puff.alpha)
      }
    }
    if (carrier) {
      worldStories.stop();scenePresentation.clearDestruction()
      // Use one dock clock in all three cameras. On return settle onto the
      // deck during the approach, before the boarding animation takes over.
      const mechAge = archangel || underway ? undefined : !recovery ? carrierAge :
        recovery.backdrop >= 1 ? 0 : CARRIER_EXIT_SECONDS + .8*(1-recovery.backdrop)
      // Keep soles at the floor through ignition. Clear the platform before
      // extending the legs, and reverse that motion on recovery.
      const liftTime=clamp((carrierAge-CARRIER_DEPARTURE_START)/1.65,0,1)
      const planted=underway ? 0 : recovery ? 1 : reducedMotion ? Number(liftTime===0)
        : 1-liftTime*liftTime*(3-2*liftTime)
      // The guest renders its own ship first. Assign the rail by pilot
      // identity so both clients see the same two catapults on return.
      const laneOf = (pilot: Player) => archangelLane(pairedDeck,pilot===remotePlayerRef.current)
      const deckContact=archangel?.contact ?? (underway ? 0 : recovery?.closing ?? planted)
      if (chase) {
        const second = isGuestView ? playerRef.current : remotePlayerRef.current
        // The bay is measured in screen heights. The normal 18% formation
        // pushes a pilot into each wall on wide phones. Use the two inner
        // lanes until the camera clears the bay, including the return trip.
        const paired=second && (ownShipRef?.ship.key==='coreLander' || second.ship.key==='coreLander')
        const bay=paired ? chase.deckLight : 0
        const spacing=18+(19*cssHeight/cssWidth-18)*bay
        const flyOut = (pilot: Player | null, color: string, slot: number) => {
          if (!pilot) return
          let desired = underway ? carrier.y : chase.launchY()
          const mech=getPlayerCoreLanderCombatModel(pilot,progressRef.current)
          const size=mech ? getGodGundamGameplayRenderSize(cssWidth,false,pilot.sizeScale)
            : getRaidPlayerHullSize(pilot.ship.key,cssWidth,false,pilot.sizeScale)
          const projected=size*chasePilotScale(cssWidth,cssHeight)*(mech ? .81 : 1)
          const scale=1-bay*(1-Math.min(1,cssHeight*.285/projected))
          if (planted>0 && mech) {
            // The raised landing strip is 24 metres above the scene origin.
            const ground=76-100*plantedReach(projected*scale,chase.pitch())/cssHeight
            desired+=(ground-desired)*planted
          }
          // End on exactly the same projected pose and throttle as live flight.
          const u = recovery ? recovery.closing : briefing ? 1 : Math.min(1,stageEntryRef.current/1.15)
          const blend = u*u*(3-2*u)
          const py = chase.deckOriginY(pilot,sameScreenCoopRef.current)
          const px = chase.deckOriginX(pilot,sameScreenCoopRef.current)
          const launchY = py + (desired-py)*blend
          const lane = archangel && pairedDeck ? laneOf(pilot) : slot
          const x = px + (50 + lane*spacing-px)*blend
          const cruise = .56+clamp(pilot.engineBoost ?? 0,0,1.35)*.34
          const engine = briefing && !underway ? 0 : cruise+(carrier.engine-cruise)*blend
          drawRaidPlayer(ctx, pilot, phaseRef.current, () => toX(x), () => toY(launchY),
            cssWidth, time, color, getCachedEquippedCosmetics(pilot.ship.key),
            getRaidPlayerVisualShipKey(pilot, progressRef.current), null, null, 0, 0, reducedMotion, false,
            { scale, engine, hideCombatFx: true, carrierAge: mechAge, carrierLane: archangel ? laneOf(pilot) : undefined, deckContact }, false, exhaustCtx, cssHeight)
        }
        flyOut(ownShipRef, PLAYER_COLOR, second ? -1 : 0)
        flyOut(second, ALLY_PLAYER_COLOR, 1)
        shipsRef.current?.present()
        costs.bossMs = 0
        costs.canvasMs = measured ? performance.now() - canvasStart : 0
        return
      }
      if (!archangel && recovery && recovery.exteriorAlpha > 0) {
        drawLiveHull(ctx,'mesiahBlack',toX(50+recovery.exteriorLead*6),
          toY(22+recovery.exteriorLead*14),
          Math.min(cssWidth*.94,cssHeight*.72)*recovery.exteriorSize,0,recovery.exteriorAlpha,
          landscapeRef.current,'recovery-carrier')

      }
      const enginesCold = briefing && (!underway || Boolean(stop))
      const dockBlend = underway ? 0 : recovery ? recovery.closing : sampleCarrierDockBlend(carrierAge,reducedMotion)
      const renderCarrierPilot = (pilot: Player | null, slot: number, color: string) => {
        if (!pilot) return
        const wingSpacing = briefing || approaching ? 1 : stageEntryRef.current / launchDuration
        const visualKey=getRaidPlayerVisualShipKey(pilot,progressRef.current)
        const mech=Boolean(getPlayerCoreLanderCombatModel(pilot, progressRef.current))
        const sideMech=mech && landscapeRef.current
        const baseHull = getRaidPlayerHullSize(pilot.ship.key, cssWidth, landscapeRef.current, pilot.sizeScale)
        const deckSize = pilot.ship.key === 'dreadnought' && carrier.backdrop > 0
          ? 1 + .32 * (recovery?.closing ?? Math.max(0, 1 - carrier.shift / 1.3))
          : 1
        const displayScale = Math.min(carrier.scale, Math.max(1, cssWidth * .34 / baseHull)) * deckSize
        const hull = baseHull * displayScale
        const renderHull = hull*(mech ? 1.08 : 1)
        let targetX = carrier.x + slot * 12 * wingSpacing
        if(sideMech && planted>0){
          // The rotated playfield maps logical X to physical screen height.
          const ground=100*(carrierStandingY(cssHeight,cssWidth)-plantedReach(renderHull))/cssWidth
          targetX+=(ground-targetX)*planted
        }
        if (archangel && pairedDeck) targetX=carrier.x+laneOf(pilot)*ARCHANGEL_LANE_OFFSET
        const targetY = archangel && pairedDeck ? carrier.y :
          carrier.y + Math.abs(slot) * (2 + wingSpacing + (sideMech ? 14*planted : 0))
        const isHostPilot = isGuestView ? slot !== 0 : slot === 0
        const origin = isHostPilot ? stop?.hostStart : stop?.guestStart
        const cx = recovery && origin ? origin.x + (targetX - origin.x) * recovery.closing : targetX
        const cy = recovery && origin ? origin.y + (targetY - origin.y) * recovery.closing : targetY
        const projectX = (value: number) => toX(value - pilot.x + cx)
        const projectY = (value: number) => toY(value - pilot.y + cy)
        const service = recovery && !underway && (pilot.portLoss || pilot.starboardLoss)
          ? clamp(1-(stop?.remaining ?? 0)/1.28,0,1) : 0
        const boardingFrame: CarrierDeckFrame | null = slot === 0 && !archangel && !underway && carrier.backdrop > 0 ? {
            width: landscapeRef.current ? cssHeight : cssWidth,
            height: landscapeRef.current ? cssWidth : cssHeight, dpr,
            landscape: landscapeRef.current, ambientAge: carrierDeckAgeRef.current, service,
            deckShiftX:landscapeRef.current?-carrier.shift*cssHeight:0,
            deckShiftY:landscapeRef.current?0:carrier.shift*cssHeight,deckOpacity:carrier.backdrop,
            mountX:landscapeRef.current?cssHeight-toY(targetY):toX(targetX),
            mountY:landscapeRef.current?toX(targetX):toY(targetY),
            mountHull:recovery?baseHull*Math.min(1.65,Math.max(1,cssWidth*.34/baseHull))*(pilot.ship.key==='dreadnought'?1.32:1):undefined,
            launchAge: recovery ? 0 : carrierAge, briefing: briefing || approaching, landingRelease: recovery?.release, reducedMotion, decorative: gfxProfile.drawDecorativeOverlays,
            shipX: landscapeRef.current ? cssHeight - toY(cy) : toX(cx),
            shipY: landscapeRef.current ? toX(cx) : toY(cy), hullSize:renderHull, visualKey,
            groundedMech: mech && (recovery ? recovery.release < .5 : carrier.backdrop > 0),
          } : null
        if(boardingFrame?.groundedMech && !sideMech)boardingFrame.shipY-=boardingFrame.hullSize*.025
        if(boardingFrame&&!boardingFrame.groundedMech)boardingFrame.liveDock=sampleLiveHullDock(boardingFrame.visualKey,
          boardingFrame.shipX,boardingFrame.shipY,boardingFrame.hullSize,boardingFrame.width,boardingFrame.height,boardingFrame.landscape,
          sampleCarrierBoarding(boardingFrame.launchAge,boardingFrame.briefing,reducedMotion,
            boardingFrame.ambientAge-(boardingFrame.briefing?0:boardingFrame.launchAge)).canopy,dockBlend)
        if (boardingFrame && carrierDeckCanvasRef.current) drawCarrierDeck(carrierDeckCanvasRef.current, boardingFrame)
        drawRaidPlayer(ctx, pilot, phaseRef.current, projectX, projectY, cssWidth, time, color,
          getCachedEquippedCosmetics(pilot.ship.key), visualKey,
          null, null, 0, 0, reducedMotion, landscapeRef.current,
          { scale: displayScale, engine: enginesCold ? 0 : carrier.engine, hideCombatFx: true, dock:dockBlend,
            service, carrierAge: mechAge, carrierLane: archangel ? laneOf(pilot) : undefined, deckContact }, false, exhaustCtx)
        if (boardingFrame) {
          ctx.save()
          if (landscapeRef.current) { ctx.translate(0, cssHeight); ctx.rotate(-Math.PI / 2) }
          drawCarrierBoardingForeground(ctx, boardingFrame, !recovery)
          ctx.restore()
        }
      }
      renderCarrierPilot(ownShipRef, 0, PLAYER_COLOR)
      renderCarrierPilot(isGuestView ? playerRef.current : remotePlayerRef.current, 1, ALLY_PLAYER_COLOR)
      shipsRef.current?.present()
      costs.canvasMs = measured ? Math.max(0, performance.now() - canvasStart - (shipsRef.current?.getCpuSubmissionMs() ?? 0)) : 0
      costs.bossMs = 0
      return
    }


    const drawTrail = (shot: Shot, color: string, length: number, widthPx: number) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const scaledLength = length * visualScale
      const scaledWidth = widthPx * visualScale
      const mag = Math.sqrt((shot.vx) * (shot.vx) + (shot.vy) * (shot.vy)) || 1
      const ux = shot.vx / mag
      const uy = shot.vy / mag
      const sprite = getCachedProjectileTrailSprite(color, scaledLength, scaledWidth)
      if (sprite) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(Math.atan2(uy, ux))
        ctx.drawImage(sprite.canvas, -sprite.originX, -sprite.originY, sprite.width, sprite.height)
        ctx.restore()
        return
      }
      const headX = x + ux * scaledLength * 0.32
      const headY = y + uy * scaledLength * 0.32
      const tailX = x - ux * scaledLength * 0.5
      const tailY = y - uy * scaledLength * 0.5
      const gradient = ctx.createLinearGradient(headX, headY, tailX, tailY)
      gradient.addColorStop(0, 'rgba(255,255,255,0.95)')
      gradient.addColorStop(0.35, color)
      gradient.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.strokeStyle = gradient
      ctx.lineWidth = scaledWidth
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(headX, headY)
      ctx.lineTo(tailX, tailY)
      ctx.stroke()
    }

    const drawOrb = (shot: Shot, color: string, radius: number) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const scaledRadius = radius * visualScale
      const sprite = getCachedProjectileOrbSprite(color, scaledRadius)
      if (sprite) {
        ctx.drawImage(sprite.canvas, x - sprite.originX, y - sprite.originY, sprite.width, sprite.height)
        return
      }
      const gradient = ctx.createRadialGradient(x, y, 1, x, y, scaledRadius)
      gradient.addColorStop(0, 'rgba(255,255,255,0.95)')
      gradient.addColorStop(0.35, color)
      gradient.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(x, y, scaledRadius, 0, Math.PI * 2)
      ctx.fill()
    }

    const drawPlayerLaserBeam = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const mag = Math.sqrt((shot.vx) * (shot.vx) + (shot.vy) * (shot.vy)) || 1
      const ux = shot.vx / mag
      const uy = shot.vy / mag
      const length = 76 * visualScale
      const width = Math.max(5, (shot.radius * 2.8) * visualScale)
      const coreWidth = Math.max(1.3, width * 0.24)
      const headX = x + ux * length * 0.48
      const headY = y + uy * length * 0.48
      const tailX = x - ux * length * 0.62
      const tailY = y - uy * length * 0.62
      const normalX = -uy
      const normalY = ux
      const beam = ctx.createLinearGradient(headX, headY, tailX, tailY)
      beam.addColorStop(0, 'rgba(255,255,255,0.98)')
      beam.addColorStop(0.22, 'rgba(224,242,254,0.96)')
      beam.addColorStop(0.5, 'rgba(34,211,238,0.88)')
      beam.addColorStop(1, 'rgba(34,211,238,0)')
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.strokeStyle = 'rgba(14,165,233,0.24)'
      ctx.lineWidth = width * 1.28
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(headX, headY)
      ctx.lineTo(tailX, tailY)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(56,189,248,0.42)'
      ctx.lineWidth = width * 0.68
      ctx.beginPath()
      ctx.moveTo(headX, headY)
      ctx.lineTo(tailX, tailY)
      ctx.stroke()
      ctx.strokeStyle = beam
      ctx.lineWidth = coreWidth * 1.65
      ctx.beginPath()
      ctx.moveTo(headX, headY)
      ctx.lineTo(tailX, tailY)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(236,254,255,0.92)'
      ctx.lineWidth = coreWidth
      ctx.beginPath()
      ctx.moveTo(headX, headY)
      ctx.lineTo(tailX, tailY)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(125,249,255,0.5)'
      ctx.lineWidth = Math.max(1, visualScale * 1.4)
      for (const side of SIDE_VALUES) {
        ctx.beginPath()
        ctx.moveTo(headX + normalX * side * width * 0.52, headY + normalY * side * width * 0.52)
        ctx.lineTo(tailX + normalX * side * width * 0.52, tailY + normalY * side * width * 0.52)
        ctx.stroke()
      }
      drawRadialEllipse(ctx, headX, headY, width * 0.38, width * 0.38, RAID_PLAYER_LASER_HEAD_STOPS)
      ctx.restore()
    }

    const drawSpreadBolt = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const mag = Math.sqrt((shot.vx) * (shot.vx) + (shot.vy) * (shot.vy)) || 1
      const ux = shot.vx / mag
      const uy = shot.vy / mag
      const nx = -uy
      const ny = ux
      const length = 30 * visualScale
      const width = 5.4 * visualScale
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      const tail = ctx.createLinearGradient(x + ux * length * 0.2, y + uy * length * 0.2, x - ux * length * 0.76, y - uy * length * 0.76)
      tail.addColorStop(0, 'rgba(255,255,255,0.9)')
      tail.addColorStop(0.36, 'rgba(251,191,36,0.84)')
      tail.addColorStop(1, 'rgba(251,191,36,0)')
      ctx.strokeStyle = tail
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(x + ux * length * 0.16, y + uy * length * 0.16)
      ctx.lineTo(x - ux * length * 0.78, y - uy * length * 0.78)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.96)'
      ctx.strokeStyle = 'rgba(251,191,36,0.9)'
      ctx.lineWidth = Math.max(0.8, visualScale)
      ctx.beginPath()
      ctx.moveTo(x + ux * length * 0.44, y + uy * length * 0.44)
      ctx.lineTo(x - ux * length * 0.08 + nx * width, y - uy * length * 0.08 + ny * width)
      ctx.lineTo(x - ux * length * 0.02, y - uy * length * 0.02)
      ctx.lineTo(x - ux * length * 0.08 - nx * width, y - uy * length * 0.08 - ny * width)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.strokeStyle = 'rgba(253,230,138,0.64)'
      ctx.lineWidth = Math.max(0.9, visualScale * 1.1)
      for (const side of SIDE_VALUES) {
        ctx.beginPath()
        ctx.moveTo(x - ux * length * 0.28 + nx * side * width * 1.2, y - uy * length * 0.28 + ny * side * width * 1.2)
        ctx.lineTo(x - ux * length * 0.54 + nx * side * width * 2.0, y - uy * length * 0.54 + ny * side * width * 2.0)
        ctx.stroke()
      }
      ctx.restore()
    }

    const drawScatterShard = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const mag = Math.sqrt((shot.vx) * (shot.vx) + (shot.vy) * (shot.vy)) || 1
      const ux = shot.vx / mag
      const uy = shot.vy / mag
      const nx = -uy
      const ny = ux
      const length = 20 * visualScale
      const width = 6 * visualScale
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.strokeStyle = 'rgba(45,212,191,0.68)'
      ctx.lineWidth = Math.max(1, visualScale * 1.2)
      for (const side of SIDE_VALUES) {
        ctx.beginPath()
        ctx.moveTo(x - ux * length * 0.15, y - uy * length * 0.15)
        ctx.lineTo(x - ux * length * 0.62 + nx * side * width * 1.25, y - uy * length * 0.62 + ny * side * width * 1.25)
        ctx.stroke()
      }
      const glow = ctx.createRadialGradient(x, y, 1, x, y, width * 2.2)
      glow.addColorStop(0, 'rgba(255,255,255,0.92)')
      glow.addColorStop(0.34, 'rgba(45,212,191,0.72)')
      glow.addColorStop(1, 'rgba(20,184,166,0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(x, y, width * 2.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(204,251,241,0.95)'
      ctx.strokeStyle = 'rgba(20,184,166,0.9)'
      ctx.lineWidth = Math.max(0.8, visualScale)
      ctx.beginPath()
      ctx.moveTo(x + ux * length * 0.48, y + uy * length * 0.48)
      ctx.lineTo(x + nx * width * 0.86, y + ny * width * 0.86)
      ctx.lineTo(x - ux * length * 0.42, y - uy * length * 0.42)
      ctx.lineTo(x - nx * width * 0.86, y - ny * width * 0.86)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }

    const drawRocketWarhead = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const angle = Math.atan2(shot.vy*cssHeight, shot.vx*cssWidth) + Math.PI / 2
      const length = 24 * visualScale * missileVisualScale(shot.kind)
      const width = 8.5 * visualScale * missileVisualScale(shot.kind)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.globalCompositeOperation = 'lighter'
      const flame = ctx.createLinearGradient(0, length * 0.12, 0, length * 0.8)
      flame.addColorStop(0, 'rgba(255,255,255,0.9)')
      flame.addColorStop(0.3, 'rgba(251,146,60,0.82)')
      flame.addColorStop(1, 'rgba(239,68,68,0)')
      ctx.fillStyle = flame
      ctx.beginPath()
      ctx.moveTo(-width * 0.28, length * 0.18)
      ctx.quadraticCurveTo(0, length * (0.7 + Math.sin(time / 90 + shot.id) * 0.08), width * 0.28, length * 0.18)
      ctx.closePath()
      ctx.fill()
      const body = ctx.createLinearGradient(-width, 0, width, 0)
      body.addColorStop(0, '#7f1d1d')
      body.addColorStop(0.32, '#fed7aa')
      body.addColorStop(0.56, '#f97316')
      body.addColorStop(1, '#111827')
      ctx.fillStyle = body
      ctx.strokeStyle = 'rgba(255,237,213,0.86)'
      ctx.lineWidth = Math.max(0.9, visualScale)
      ctx.beginPath()
      ctx.moveTo(0, -length * 0.55)
      ctx.lineTo(width * 0.62, length * 0.1)
      ctx.lineTo(width * 0.32, length * 0.42)
      ctx.lineTo(0, length * 0.24)
      ctx.lineTo(-width * 0.32, length * 0.42)
      ctx.lineTo(-width * 0.62, length * 0.1)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.strokeStyle = 'rgba(239,68,68,0.8)'
      ctx.lineWidth = Math.max(0.8, visualScale * 0.9)
      ctx.beginPath()
      ctx.moveTo(0, -length * 0.36)
      ctx.lineTo(0, length * 0.16)
      ctx.stroke()
      ctx.restore()
    }

    const drawPulseBolt = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const radius = 6.2 * visualScale
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const glow = ctx.createRadialGradient(x, y, 1, x, y, radius * 2.2)
      glow.addColorStop(0, 'rgba(255,255,255,0.92)')
      glow.addColorStop(0.38, 'rgba(34,197,94,0.76)')
      glow.addColorStop(1, 'rgba(34,197,94,0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(187,247,208,0.74)'
      ctx.lineWidth = Math.max(1, visualScale)
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
    const drawCoreBlast = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const burning = shot.burning === true
      const radius = shot.coreRound === undefined
        ? Math.max(7.2, shot.radius * visualScale * (burning ? 3.8 : 3.35))
        : Math.max(2.6, shot.radius * visualScale * (burning ? 1.2 : 1.4))
      const frameBucket = Math.abs(Math.trunc((time / 120 + shot.id) % 4))
      const sprite = getCoreBlastSprite(radius, burning, frameBucket / 4)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.atan2(shot.vy, shot.vx) + Math.PI / 2)
      ctx.globalCompositeOperation = 'lighter'
      ctx.drawImage(sprite, -sprite.width / 2, -radius * 2.2, sprite.width, sprite.height)
      ctx.restore()
    }
    const drawSpiegelKunai = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const radius = Math.max(5.4, shot.radius * visualScale * 2.55)
      const angle = Math.atan2(shot.vy, shot.vx) + Math.PI / 2
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.globalCompositeOperation = 'lighter'
      const trail = ctx.createLinearGradient(0, radius * 1.9, 0, -radius * 0.2)
      trail.addColorStop(0, 'rgba(15,23,42,0)')
      trail.addColorStop(0.38, projectileGlow ? 'rgba(248,113,113,0.43)' : 'rgba(148,163,184,0.2)')
      trail.addColorStop(1, 'rgba(248,250,252,0.62)')
      ctx.strokeStyle = trail
      ctx.lineWidth = Math.max(1.1, radius * 0.22)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(0, radius * 1.55)
      ctx.lineTo(0, -radius * 0.2)
      ctx.stroke()

      const halo = getRaidCombatFrame(COMBAT_TILE.fireImpact)
      if (halo) drawRaidCombatTexture(ctx, halo, 0, -radius * .42,
        radius * 2.2, radius * 3.9, 0, true, projectileGlow ? .62 : .32)
      ctx.fillStyle = 'rgba(226,232,240,0.92)'
      ctx.strokeStyle = 'rgba(239,68,68,0.78)'
      ctx.lineWidth = Math.max(1, radius * 0.12)
      ctx.beginPath()
      ctx.moveTo(0, -radius * 1.55)
      ctx.lineTo(radius * 0.38, -radius * 0.18)
      ctx.lineTo(0, radius * 0.22)
      ctx.lineTo(-radius * 0.38, -radius * 0.18)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = 'rgba(15,23,42,0.86)'
      ctx.fillRect(-radius * 0.13, radius * 0.08, radius * 0.26, radius * 0.74)
      ctx.strokeStyle = 'rgba(250,204,21,0.58)'
      ctx.beginPath()
      ctx.arc(0, radius * 1.02, radius * 0.24, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
    const drawPoisonCloud = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const life = shot.life ?? 1
      const maxLife = shot.maxLife ?? 1
      const age = 1 - clamp(life / Math.max(0.01, maxLife), 0, 1)
      const alpha = Math.sin(clamp(life / Math.max(0.01, maxLife), 0, 1) * Math.PI)
      const radius = Math.max(18, shot.radius * 7.8 * visualScale) * (0.86 + age * 0.34)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 0.42 * alpha
      const core = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius)
      core.addColorStop(0, 'rgba(236,252,203,0.86)')
      core.addColorStop(0.26, 'rgba(132,204,22,0.56)')
      core.addColorStop(0.62, 'rgba(22,101,52,0.32)')
      core.addColorStop(1, 'rgba(22,101,52,0)')
      ctx.fillStyle = core
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 0.38 * alpha
      for (let puff = 0; puff < 7; puff += 1) {
        const angle = puff * 2.399 + shot.id * 0.17 + age * 1.8
        const dist = radius * (0.18 + (puff % 3) * 0.13)
        const px = x + Math.cos(angle) * dist
        const py = y + Math.sin(angle) * dist * 0.72
        const puffRadius = radius * (0.22 + (puff % 2) * 0.08)
        const g = ctx.createRadialGradient(px, py, 1, px, py, puffRadius)
        g.addColorStop(0, 'rgba(217,249,157,0.54)')
        g.addColorStop(0.48, 'rgba(74,222,128,0.28)')
        g.addColorStop(1, 'rgba(22,101,52,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(px, py, puffRadius, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 0.42 * alpha
      ctx.strokeStyle = 'rgba(190,242,100,0.42)'
      ctx.lineWidth = Math.max(1, visualScale * 1.5)
      ctx.beginPath()
      ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
    const drawEnemyBeamColumn = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const life = shot.life ?? FINAL_BOSS_BEAM_LIFE_SECONDS
      const maxLife = shot.maxLife ?? FINAL_BOSS_BEAM_LIFE_SECONDS
      const lifeRatio = clamp(life / Math.max(0.01, maxLife), 0, 1)
      const alpha = Math.min(1, Math.sin(lifeRatio * Math.PI) * 1.25)
      const width = Math.max(42, (shot.radius / WIDTH) * cssWidth * 2.2)
      const coreWidth = Math.max(8, width * 0.22)
      const diagonal = Math.hypot(cssWidth,cssHeight)
      const length = diagonal*1.45

      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      if (shot.angle === undefined) {
        ctx.globalAlpha = 0.24 * alpha
        ctx.fillStyle = 'rgba(14,165,233,1)'
        ctx.fillRect(x - width * 0.72, 0, width * 1.44, cssHeight)
        ctx.globalAlpha = 0.48 * alpha
        ctx.fillStyle = 'rgba(56,189,248,1)'
        ctx.fillRect(x - width * 0.5, 0, width, cssHeight)
        ctx.globalAlpha = 0.86 * alpha
        ctx.fillStyle = 'rgba(224,242,254,1)'
        ctx.fillRect(x - coreWidth * 0.5, 0, coreWidth, cssHeight)
        ctx.globalAlpha = 0.55 * alpha
        ctx.strokeStyle = 'rgba(125,249,255,1)'
        ctx.lineWidth = Math.max(2, visualScale * 2.4)
        ctx.beginPath()
        ctx.moveTo(x - width * 0.47, 0)
        ctx.lineTo(x - width * 0.47, cssHeight)
        ctx.moveTo(x + width * 0.47, 0)
        ctx.lineTo(x + width * 0.47, cssHeight)
        ctx.stroke()
      } else {
        ctx.translate(x, y)
        ctx.rotate(shot.angle)
        ctx.globalAlpha = 0.24 * alpha
        ctx.fillStyle = 'rgba(14,165,233,1)'
        ctx.fillRect(-length / 2, -width * 0.72, length, width * 1.44)
        ctx.globalAlpha = 0.48 * alpha
        ctx.fillStyle = 'rgba(56,189,248,1)'
        ctx.fillRect(-length / 2, -width * 0.5, length, width)
        ctx.globalAlpha = 0.86 * alpha
        ctx.fillStyle = 'rgba(224,242,254,1)'
        ctx.fillRect(-length / 2, -coreWidth * 0.5, length, coreWidth)
        ctx.globalAlpha = 0.55 * alpha
        ctx.strokeStyle = 'rgba(125,249,255,1)'
        ctx.lineWidth = Math.max(2, visualScale * 2.4)
        ctx.beginPath()
        ctx.moveTo(-length / 2, -width * 0.47)
        ctx.lineTo(length / 2, -width * 0.47)
        ctx.moveTo(-length / 2, width * 0.47)
        ctx.lineTo(length / 2, width * 0.47)
        ctx.stroke()
      }
      ctx.restore()
    }
    const drawSquidBubble = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const splitLevel = shot.splitLevel ?? 0
      const minRadius = Math.max(8, 26 - splitLevel * 5)
      const radius = Math.max(minRadius, shot.radius * visualScale * 7)
      const pulse = 0.85 + Math.sin(time / 160 + shot.id) * 0.12
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      drawRadialEllipse(ctx, x, y, radius * pulse, radius * pulse, RAID_SQUID_BUBBLE_STOPS)
      ctx.strokeStyle = 'rgba(250,232,255,0.76)'
      ctx.lineWidth = Math.max(1.5, visualScale * 1.4)
      ctx.beginPath()
      ctx.arc(x, y, radius * 0.82, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(244,114,182,0.52)'
      ctx.beginPath()
      ctx.arc(x, y, radius * 0.48, time / 420, time / 420 + Math.PI * 1.35)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.8)'
      ctx.beginPath()
      ctx.arc(x - radius * 0.25, y - radius * 0.28, radius * 0.16, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    const drawSquidInkShot = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const radius = Math.max(9, shot.radius * visualScale * 5.2)
      const pulse = 0.82 + Math.sin(time / 115 + shot.id) * 0.12
      const angle = Math.atan2(shot.vy, shot.vx)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.globalCompositeOperation = 'lighter'
      drawRadialEllipse(ctx, 0, 0, radius * 1.08 * pulse, radius * 0.82, RAID_SQUID_INK_STOPS)
      ctx.strokeStyle = 'rgba(250,232,255,0.68)'
      ctx.lineWidth = Math.max(1.2, visualScale * 1.2)
      ctx.beginPath()
      ctx.ellipse(0, 0, radius * 0.78, radius * 0.55, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(244,114,182,0.44)'
      ctx.beginPath()
      ctx.moveTo(-radius * 1.9, -radius * 0.22)
      ctx.bezierCurveTo(-radius * 1.1, -radius * 0.75, -radius * 0.42, radius * 0.18, -radius * 0.05, 0)
      ctx.moveTo(-radius * 1.65, radius * 0.22)
      ctx.bezierCurveTo(-radius * 0.9, radius * 0.55, -radius * 0.36, -radius * 0.18, 0, 0)
      ctx.stroke()
      ctx.restore()
    }
    const drawSquidSpineShot = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const length = Math.max(22, visualScale * 24)
      const width = Math.max(7, visualScale * 7)
      const angle = Math.atan2(shot.vy, shot.vx) + Math.PI / 2
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.globalCompositeOperation = 'lighter'
      const spine = ctx.createLinearGradient(0, -length * 0.56, 0, length * 0.56)
      spine.addColorStop(0, 'rgba(255,255,255,0.96)')
      spine.addColorStop(0.22, 'rgba(251,113,133,0.9)')
      spine.addColorStop(0.72, 'rgba(88,28,135,0.82)')
      spine.addColorStop(1, 'rgba(24,3,36,0.2)')
      ctx.fillStyle = spine
      ctx.strokeStyle = 'rgba(250,232,255,0.72)'
      ctx.lineWidth = Math.max(1, visualScale * 1.2)
      ctx.beginPath()
      ctx.moveTo(0, -length * 0.62)
      ctx.quadraticCurveTo(width * 0.85, -length * 0.18, width * 0.35, length * 0.42)
      ctx.quadraticCurveTo(0, length * 0.62, -width * 0.35, length * 0.42)
      ctx.quadraticCurveTo(-width * 0.85, -length * 0.18, 0, -length * 0.62)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.strokeStyle = 'rgba(244,114,182,0.55)'
      ctx.beginPath()
      ctx.moveTo(0, -length * 0.3)
      ctx.lineTo(0, length * 0.38)
      ctx.stroke()
      ctx.restore()
    }
    const drawSnakeFangShot = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const length = Math.max(24, visualScale * 26)
      const width = Math.max(8, visualScale * 8)
      const angle = Math.atan2(shot.vy, shot.vx) + Math.PI / 2
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = '#fef3c7'
      ctx.strokeStyle = 'rgba(190,242,100,0.82)'
      ctx.lineWidth = Math.max(1, visualScale * 1.3)
      ctx.beginPath()
      ctx.moveTo(0, -length * 0.64)
      ctx.quadraticCurveTo(width * 0.9, -length * 0.2, width * 0.16, length * 0.54)
      ctx.quadraticCurveTo(0, length * 0.35, -width * 0.16, length * 0.54)
      ctx.quadraticCurveTo(-width * 0.9, -length * 0.2, 0, -length * 0.64)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      drawRadialEllipse(ctx, 0, length * 0.18, width * 0.65, width * 0.42, RAID_SNAKE_FANG_GLOW_STOPS)
      ctx.restore()
    }
    const drawVenomSpitShot = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const radius = Math.max(8, shot.radius * visualScale * 4.6)
      const pulse = 0.86 + Math.sin(time / 130 + shot.id * 1.7) * 0.13
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      drawRadialEllipse(ctx, x, y, radius * pulse, radius * 0.78, RAID_VENOM_SPIT_STOPS)
      ctx.strokeStyle = 'rgba(253,230,138,0.68)'
      ctx.lineWidth = Math.max(1.1, visualScale * 1.1)
      ctx.beginPath()
      ctx.arc(x, y, radius * 0.7, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.72)'
      ctx.beginPath()
      ctx.arc(x - radius * 0.22, y - radius * 0.24, radius * 0.16, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    const drawMissile = (shot: Shot) => {
      const x = toX(shot.x)
      const y = toY(shot.y)
      const angle = Math.atan2(shot.vy*cssHeight, shot.vx*cssWidth) + Math.PI / 2
      const sprite = getHomingMissileSprite(visualScale)
      const scale = missileVisualScale(shot.kind)*(shot.epyonMini?.62:1)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.drawImage(sprite, -sprite.width*scale/2, -sprite.height*scale/2,sprite.width*scale,sprite.height*scale)
      ctx.restore()
    }

    ctx.globalCompositeOperation = 'lighter'

    if (!gpuForegroundDrawn && gfxProfile.drawRipples) {
      const ripples = visibleRipples
      const rippleStart = Math.max(0, ripples.length - gfxProfile.maxRipples)
      let lastRippleColor = ''
      ctx.lineWidth = 1.25
      for (let i = rippleStart; i < ripples.length; i += 1) {
        const ripple = ripples[i]
        const progress = 1 - ripple.life / ripple.maxLife
        const scale = chase?.effectScale(ripple) ?? 1
        const diameter = explosionDiameter(ripple.size, visualScale, progress) * scale
        if (!raidObjectInView(drawBounds, ripple.x, ripple.y,
          Math.max(ripple.size * 3, diameter * 50 / cssWidth),
          Math.max(ripple.size * 3, diameter * 50 / cssHeight))) continue
        const radius = (ripple.size * 2.7 * scale) * (0.35 + progress * 1.05)
        const explosion = ripple.size >= 5 && isWarmRaidEffectColor(ripple.color) ? getRaidExplosionFrame(impactFrameProgress(progress)) : undefined
        if (explosion) {
          ctx.globalAlpha = impactAlpha(progress)
          drawRaidCombatTexture(ctx, explosion, toX(ripple.x), toY(ripple.y), diameter, diameter, ripple.id * 2.399, false)
        } else {
          ctx.globalAlpha = Math.max(0, ripple.life / ripple.maxLife) * 0.42
          if (ripple.color !== lastRippleColor) { ctx.strokeStyle = ripple.color; lastRippleColor = ripple.color }
          ctx.beginPath()
          ctx.arc(toX(ripple.x), toY(ripple.y), radius, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
    }
    ctx.globalAlpha = 1

    const drawAtlasShot = (shot: Shot, enemy = false) => {
      const material = getRaidProjectileMaterial(shot.kind, enemy)
      if (!material) return false
      const heading = Math.atan2(shot.vy * cssHeight, shot.vx * cssWidth)
      const scale = visualScale * (chase?.scale(shot) ?? 1)
      return drawRaidCombatTexture(ctx, getRaidProjectileTexture(material.texture, projectileGlow), toX(shot.x), toY(shot.y),
        material.width * scale, material.height * scale,
        material.directional ? heading : time * 0.0003 + shot.id, !material.solid)
    }

    const drawPlayerShot = (shot: Shot) => {
      if (shot.kind === 'epyonLash') return
      if (shot.kind === 'epyonSlash') {
        if (chase) drawChaseWave(ctx,chase,shot,cssWidth,cssHeight,reducedMotion)
        else drawEpyonWave(ctx,shot,toX(shot.x),toY(shot.y),waveSpan(shot,cssWidth,cssHeight),reducedMotion,landscapeRef.current)
        return
      }
      if(shot.gnPort!==undefined){
        drawTrail(shot,'rgba(255,30,121,.83)',shot.gnPort?59:46,shot.gnPort?7:4.5)
        drawTrail(shot,'#ffedff',42,2)
        return
      }
      if (shot.kind === 'epyonRay' || shot.kind === 'freedomRay') {
        drawTrail(shot,'rgba(74,255,60,.78)',44,4.2)
        drawTrail(shot,'#dbffd5',38,1.6)
        return
      }
      if (shot.kind === 'wingRail') {
        drawTrail(shot, 'rgba(40,255,207,.84)', 54, 3.6)
        drawTrail(shot, 'rgba(228,255,252,.97)', 37, 1.5)
        return
      }
      if (drawAtlasShot(shot)) return
      if (!gfxProfile.drawAdvancedShotFx) {
        if (shot.kind === 'coreBlast' || shot.kind === 'spiegelKunai') {
          if (shot.kind === 'spiegelKunai') {
            drawTrail(shot, 'rgba(226,232,240,0.48)', 28, 1.8)
            drawOrb(shot, 'rgba(248,113,113,0.54)', 4.4)
          } else {
            drawTrail(shot, shot.burning ? 'rgba(251,191,36,0.56)' : 'rgba(249,115,22,0.52)', 34, 2.8)
            drawOrb(shot, shot.burning ? 'rgba(254,240,138,0.62)' : 'rgba(251,146,60,0.58)', 5.6)
          }
        } else if (shot.kind === 'laser' || shot.kind === 'rocket' || shot.kind === 'needle' || shot.kind === 'homing') drawTrail(shot, shot.kind === 'rocket' ? 'rgba(251,146,60,0.88)' : 'rgba(125,249,255,0.86)', 36*missileVisualScale(shot.kind), 3*missileVisualScale(shot.kind))
        else drawOrb(shot, 'rgba(34,197,94,0.86)', 6)
      }
      else if (shot.kind === 'laser') drawPlayerLaserBeam(shot)
      else if (shot.kind === 'spread') drawSpreadBolt(shot)
      else if (shot.kind === 'scatter') drawScatterShard(shot)
      else if (shot.kind === 'rocket') drawRocketWarhead(shot)
      else if (shot.kind === 'coreBlast') drawCoreBlast(shot)
      else if (shot.kind === 'spiegelKunai') drawSpiegelKunai(shot)
      else if (shot.kind === 'homing') drawMissile(shot)
      else if (shot.kind === 'needle') drawTrail(shot, 'rgba(125,249,255,0.9)', 42, 3.2)
      else drawPulseBolt(shot)
    }
    const sparks = gpuForegroundDrawn ? [] : visibleSparks
    const sparkStart = Math.max(0, sparks.length - gfxProfile.maxSparks)
    let lastSparkColor = ''
    const fragmentTexture = getRaidCombatFrame(COMBAT_TILE.fragment)
    for (let i = sparkStart; i < sparks.length; i += 1) {
      const spark = sparks[i]
      if (!raidObjectInView(drawBounds, spark.x, spark.y, 3)) continue
      ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife)
      if (spark.fragment && fragmentTexture &&
        drawRaidCombatTexture(ctx, fragmentTexture, toX(spark.x), toY(spark.y),
          spark.size * 1.7, spark.size * 1.3, spark.id + (1 - ctx.globalAlpha) * 4, false)) continue
      if (spark.color !== lastSparkColor) { ctx.fillStyle = spark.color; lastSparkColor = spark.color }
      const x=toX(spark.x), y=toY(spark.y), vx=toX(spark.vx), vy=toY(spark.vy)
      const floor=Math.min(1,chase?.effectScale(spark) ?? 1)
      const length=sparkLength(vx,vy,spark.size,ctx.globalAlpha,reducedMotion,floor)
      const inverse=1/Math.max(.001,Math.sqrt(vx*vx+vy*vy))
      const dx=vx*inverse, dy=vy*inverse, radius=Math.max(.85*floor,spark.size*.22)
      ctx.beginPath()
      ctx.moveTo(x-dx*length*.7,y-dy*length*.7)
      ctx.lineTo(x+dy*radius,y-dx*radius)
      ctx.lineTo(x+dx*radius,y+dy*radius)
      ctx.lineTo(x-dy*radius,y+dx*radius)
      ctx.fill()
    }

    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    ctx.filter = 'none'

    if (ionEvent) drawIonStorm(ctx, ionEvent, cssWidth, cssHeight, reducedMotion)

    for (const asteroid of visibleAsteroids) {
      if (!raidObjectInView(drawBounds, asteroid.x, asteroid.y, asteroid.radius + 5)) continue
      if (!pixiBackground?.isAsteroidGpuRendered(asteroid.id)) {
        const warped = startWarp(asteroid)
        drawAsteroidHazard(ctx, asteroid, toX, toY, cssWidth, time, chase?.scale(asteroid))
        endCanvasGravityWarp(ctx, warped)
      }
    }

    if (!spatialHazards) for (const wreck of visibleWrecks) {
      if (!raidObjectInView(drawBounds, wreck.x, wreck.y, wreck.width * 0.65, wreck.height * 0.65)) continue
      const warped = startWarp(wreck)
      drawDerelictWreck(ctx, wreck, toX, toY, cssWidth, time)
      endCanvasGravityWarp(ctx, warped)
    }

    if ((playing || phaseRef.current==='paused') && !activeBoss && stageClearRef.current<=0 &&
      raidModeRef.current==='campaign') {
      if (!chase && !isWateryWorldTheme(backgroundStageTheme) && !isVolcanicWorldTheme(backgroundStageTheme)) {
        drawSectorAction(ctx,cssWidth,cssHeight,landscapeRef.current,stageRef.current,journeyStageAgeRef.current,reducedMotion)
      }
      if (sortie.rescue.stage === stageRef.current) drawRescue(ctx,chase ? {...sortie.rescue, supplyX:sortie.rescue.supplyX === undefined ? undefined : chase.xAt(sortie.rescue.supplyX,sortie.rescue.y), x:chase.xAt(sortie.rescue.x,sortie.rescue.y),y:chase.yAt(sortie.rescue.y,flight.lift)} : sortie.rescue,flightText(language),cssWidth,cssHeight,landscapeRef.current,reducedMotion)
    }
    worldStories.draw(ctx,time,journeyStageAgeRef.current,stageRef.current,sceneryRunTokenRef.current,
      landscapeRef.current,phaseRef.current==='paused',playing && !activeBoss && stageClearRef.current<=0 && raidModeRef.current!=='bossRush'
        && !isWateryWorldTheme(backgroundStageTheme) && !isVolcanicWorldTheme(backgroundStageTheme),
      cssWidth,cssHeight,reducedMotion,raidModeRef.current==='campaign',chase)
    const battle = playing && !activeBoss && gfxProfile.drawDecorativeOverlays && !reducedMotion
      && !(cruiseAge >= CRUISE_FLYBY_START && cruiseAge < STAGE_ONE_CRUISE_SEQUENCE_END)
      && !isWateryWorldTheme(backgroundStageTheme) && !isVolcanicWorldTheme(backgroundStageTheme)
      ? sampleDistantBattle(journeyStageAgeRef.current, stageRef.current) : -1
    if (battle >= 0) drawDistantBattle(ctx, cssWidth, cssHeight, landscapeRef.current, battle)

    const bossCanvasStart = measured ? performance.now() : 0
    const normalEnemyFilter = getNormalEnemyFilter(time)
    const damageSmoke = gfxProfile.drawDecorativeOverlays && !reducedMotion ? getRaidCombatFrame(COMBAT_TILE.smoke) : undefined
    let damagedShipsDrawn = 0
    for (const enemy of visibleEnemies) {
      if (enemy.hp<=0 && !enemy.rivalExit && enemyHullKey(enemy)) continue
      const spriteMargin = enemy.isBoss ? 26 : enemy.isMiniBoss || enemy.eliteFighter ? 12 : landscapeRef.current ? 8 : 5
      if (!raidObjectInView(drawBounds, enemy.x, enemy.y, enemy.radius + spriteMargin)) continue
      if (damageSmoke && damagedShipsDrawn < 4 && !enemy.isBoss && enemy.hp > 0 && enemy.maxHp > 0 && enemy.hp / enemy.maxHp <= .4) {
        const size = getEnemyCanvasSize(enemy, cssWidth, landscapeRef.current) * (chase?.scale(enemy) ?? 1)
        const drift = (time / 800 + enemy.id * .31) % 1
        drawRaidCombatTexture(ctx, damageSmoke, toX(enemy.x), toY(enemy.y) - size * (.28 + drift * .26),
          size * (.24 + drift * .14), size * (.27 + drift * .14), enemy.id, false, (1 - drift) * .32)
        damagedShipsDrawn += 1
      }
      if (!spatialHazards && enemy.cruiseManeuver === 'sweep' && enemy.hp > 0 && Math.abs(enemy.fighterBankVx ?? 0) > 8 && !reducedMotion) {
        const size = getEnemyCanvasSize(enemy, cssWidth, landscapeRef.current) * (chase?.scale(enemy) ?? 1)
        const heading = Math.atan2(toX(enemy.fighterBankVx ?? 0), toY(enemy.vy))
        const throttle = Math.min(1, Math.abs(enemy.fighterBankVx ?? 0) / 44)
        const plume = getRaidCombatFrame(COMBAT_TILE.exhaust)
        if (plume) drawRaidCombatTexture(ctx, plume, toX(enemy.x) - Math.sin(heading) * size * .42,
          toY(enemy.y) - Math.cos(heading) * size * .42, size * .32, size * (.6 + throttle * .45), -heading, true, throttle * .86)
      }
      if (enemy.hp > 0 && enemy.fighterDefenseAge !== undefined) {
        drawRaidFighterDefense(ctx, enemy, toX(enemy.x), toY(enemy.y), getEnemyCanvasSize(enemy, cssWidth, landscapeRef.current) * (chase?.scale(enemy) ?? 1), reducedMotion)
      }
      if (!chase && enemy.hp > 0 && (enemy.fighterShield || enemy.fighterShieldFlash)) {
        const warped = startWarp(enemy)
        drawRaidFighterShield(ctx, enemy, toX(enemy.x), toY(enemy.y), cssWidth, cssHeight, time, landscapeRef.current, reducedMotion)
        endCanvasGravityWarp(ctx, warped)
      }
      if (gpuForegroundDrawn && !enemy.isBoss && !enemy.isMiniBoss) {
        if (enemy.eliteFighter) {
          const size = getEnemyCanvasSize(enemy, cssWidth, landscapeRef.current) * (cssWidth > 1100 ? .96 : 1)
          drawRaidEliteFighterBar(ctx, enemy, toX(enemy.x), toY(enemy.y), size * (chase?.scale(enemy) ?? 1), cssWidth, cssHeight, landscapeRef.current)
        }
        continue
      }
      const warped = enemy.isBoss ? false : startWarp(enemy)
      drawRaidEnemy(ctx, enemy, toX, toY, cssWidth, time, normalEnemyFilter, dpr,
        gpuForegroundDrawn && Boolean(enemy.isBoss && pixiBackground?.isBossGpuRendered(enemy.id)), landscapeRef.current, !playing, false, chase, shipSizeRef.current)
      endCanvasGravityWarp(ctx, warped)
      if (enemy.bossImpactTime && enemy.hp > 0) {
        const base = getEnemyCanvasSize(enemy, cssWidth, landscapeRef.current)
        const size = chase ? chase.hullSize(enemy,base*(cssWidth > 1100 ? .96 : 1),cssHeight) : base
        const pixel = chase ? cssHeight/chase.depthOf(enemy) : 0
        drawBossImpact(ctx, enemy, toX(enemy.x), toY(enemy.y),
          chase ? pixel*chase.laneWidth : cssWidth/WIDTH, chase ? pixel*.043 : cssHeight/HEIGHT,
          size, reducedMotion, !!chase)
      }
    }
    costs.bossMs = measured ? performance.now() - bossCanvasStart : 0

    if (godMeleeStrikesRef.current.length > 0) {
      const strikes=godMeleeStrikesRef.current
      const visible=shotIntro ? strikes.filter(strike=>strike.model!==shotIntro.model) : strikes
      drawGodGundamPassiveStrikes(ctx, visible, toX, toY, cssWidth, landscapeRef.current, shipSizeRef.current, chase)
    }

    let homingLockId: number | undefined
    for (const shot of visibleShots) {
      if (!isGuestView && homingLockId === undefined && shot.kind === 'homing') homingLockId = shot.homingTargetId
      if (spatialShots?.has(shot)) continue
      if (gpuForegroundDrawn && isGpuPlayerShot(shot, gfxProfile.drawAdvancedShotFx)) continue
      if (!raidObjectInView(drawBounds, shot.x, shot.y, shot.radius + 12)) continue
      const warped = startWarp(shot)
      drawPlayerShot(shot)
      endCanvasGravityWarp(ctx, warped)
    }
    // Preserve immediate visual feedback for locally predicted guest shots.
    for (const shot of visibleGuestLocalShots) {
      if (isGuestView && homingLockId === undefined && shot.kind === 'homing') homingLockId = shot.homingTargetId
      if (spatialShots?.has(shot)) continue
      if (gpuForegroundDrawn && isGpuPlayerShot(shot, gfxProfile.drawAdvancedShotFx)) continue
      if (!raidObjectInView(drawBounds, shot.x, shot.y, shot.radius + 12)) continue
      const warped = startWarp(shot)
      drawPlayerShot(shot)
      endCanvasGravityWarp(ctx, warped)
    }



    // On the guest's screen playerRef = interpolated host, remotePlayerRef = own (guest) ship.
    // Always draw the player's OWN ship in PLAYER_COLOR (red) and the ally in ALLY_PLAYER_COLOR (cyan).
    if (phaseRef.current === 'playing' && homingLockId !== undefined) {
      const locked = visibleEnemies.find(enemy => enemy.id === homingLockId && enemy.hp > 0)
      if (locked) drawHomingTargetLock(ctx, toX(locked.x), toY(locked.y), clamp(cssWidth * 0.025, 16, 30), time)
    }
    const allyShipRef = isGuestView ? playerRef.current : remotePlayerRef.current
    const devilAssistShipRef = devilAssistPlayerRef.current
    const stageClearActive = stageClearRef.current > 0
    // Keep the escorts, hull, shields and engine attachments in the same
    // frame when the classic cameras track a climbing formation.
    const pilotX = pitch && landscapeRef.current ? (x: number) => toX(x-12*pitch) : toX
    const pilotY = pitch && !landscapeRef.current && !chase ? (y: number) => toY(y-12*pitch) : toY
    const showEscorts = stageEntryRef.current <= 0 || (orbitEntryRef.current && !carrierActive)
    const hiddenByPassive = (pilot: Player | null, guest: boolean) => Boolean(
      pilot && !stageClearActive && (pilot.godMeleeCloak ?? 0) > 0 && isGodGundamBarragePilot(pilot, progressRef.current) &&
      !castingBarrage(godBarrageRef.current, guest) && (pilot.barrageRecovery ?? 0) <= BARRAGE_RETURN_END)
    const hideOwnShipForBarrage = !focusOwnPilot && hiddenByPassive(ownShipRef, isGuestView)
    const hideAllyShipForBarrage = (!shotIntro || focusOwnPilot) && hiddenByPassive(allyShipRef, !isGuestView)
    const hideDevilAssistForBarrage = Boolean(devilAssistShipRef && !stageClearActive && isGodGundamBarragePilot(devilAssistShipRef, progressRef.current) && (devilAssistShipRef.godMeleeCloak ?? 0) > 0)
    if (showEscorts && gfxProfile.drawOptionShips && ownShipRef && !hideOwnShipForBarrage) drawRaidOptions(ctx, chase ? chase.pilot(ownShipRef) : ownShipRef, pilotX, pilotY, cssWidth, time, PLAYER_COLOR, getRaidPlayerVisualShipKey(ownShipRef, progressRef.current), landscapeRef.current, exhaustCtx, spatialHazards, chase, ownShipRef)
    if (showEscorts && gfxProfile.drawOptionShips && allyShipRef && !hideAllyShipForBarrage) drawRaidOptions(ctx, chase ? chase.pilot(allyShipRef) : allyShipRef, pilotX, pilotY, cssWidth, time, ALLY_PLAYER_COLOR, getRaidPlayerVisualShipKey(allyShipRef, progressRef.current), landscapeRef.current, exhaustCtx, spatialHazards, chase, allyShipRef)
    if (showEscorts && gfxProfile.drawOptionShips && devilAssistShipRef && !hideDevilAssistForBarrage) drawRaidOptions(ctx, chase ? chase.pilot(devilAssistShipRef) : devilAssistShipRef, pilotX, pilotY, cssWidth, time, '#facc15', getRaidPlayerVisualShipKey(devilAssistShipRef, progressRef.current), landscapeRef.current, exhaustCtx, spatialHazards, chase, devilAssistShipRef)
    const journeyRim = COSMIC_REGIONS[
      backgroundStageTheme === RAID_BOSS_BACKGROUND_THEME_SQUID || stageRef.current === 4 ? 3
        : backgroundStageTheme === RAID_BOSS_BACKGROUND_THEME_SNAKE || stageRef.current === 9 ? 1
          : cosmicRegionIndex(backgroundStageTheme)
    ].rim
    const sameScreenIdentityAura = sameScreenCoopRef.current
    const sunlight = pixiBackground?.getOrbitalSunlight() ?? 0
    drawResponse(ctx,visibleEnemies,cssWidth,cssHeight,reducedMotion,chase)
    drawDodge(ctx,chase ? chase.pilot(playerRef.current) : playerRef.current,cssWidth,cssHeight,landscapeRef.current,flightText(language),reducedMotion)
    if(remotePlayerRef.current)drawDodge(ctx,chase ? chase.pilot(remotePlayerRef.current) : remotePlayerRef.current,cssWidth,cssHeight,landscapeRef.current,flightText(language),reducedMotion)
    scenePresentation.draw(ctx, time, phaseRef.current, toX, toY, cssWidth, reducedMotion, gfxQuality === 'low', chase)
    if(!gpuForegroundDrawn)drawDestructionEffects(ctx,destructionEffects,cssWidth,cssHeight)
    const drawPilot = (source: Player, color: string, captured = false) => {
      const pilot = chase && !captured ? chase.pilot(source) : source
      const visual = getRaidPlayerVisualShipKey(pilot, progressRef.current)
      const guest = source === remotePlayerRef.current
      const motion = barrageMotion[guest ? 1 : 0]
      const rush = !captured && source !== devilAssistShipRef && !shotIntro && (visual === 'godGundam' || visual === 'spiegel')
        ? motion.sample(castingBarrage(godBarrageRef.current, guest), pilot, visibleEnemies, visibleAsteroids,
            visibleEnemyShots, cssWidth, cssHeight, landscapeRef.current, chase, reducedMotion)
        : undefined
      if (rush) motion.drawWake(ctx, rush, visual === 'spiegel')
      drawRaidPlayer(ctx, pilot, captured ? 'playing' : phaseRef.current, pilotX, pilotY, cssWidth, time, color,
        getCachedEquippedCosmetics(pilot.ship.key), visual,
        sameScreenIdentityAura && !captured && color !== '#facc15' ? color : null, journeyRim,
        pixiBackground?.getEclipseAt(pilotX(pilot.x), pilotY(pilot.y)), sunlight, reducedMotion, landscapeRef.current,
        captured ? { scale: 1, engine: .28, hideCombatFx: true } : undefined, projectileGlow, exhaustCtx,
        chase ? cssHeight : 0, spatialHazards, captured ? 0 : pitch, rush)
      if (comfort().marker && !shotIntro && !captured && !stageClearActive && pilot.hp > 0 && playing &&
          (source === ownShipRef || sameScreenIdentityAura && source === allyShipRef)) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(rush?.x ?? pilotX(pilot.x),rush?.y ?? pilotY(pilot.y),3.5,0,2*Math.PI)
        ctx.fillStyle = source === ownShipRef ? '#f9fbff' : '#54e3ff'
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = '#031420'
        ctx.stroke()
        ctx.restore()
      }
      if (!shotIntro && source.epyon && pilot.hp>0 && !captured && !stageClearActive) {
        drawExcalibur(ctx,source.epyon,pilotX(pilot.x),pilotY(pilot.y),cssWidth,cssHeight,reducedMotion,
          source.epyon.excaliburAge===undefined ? undefined : shipsRef.current?.epyonBlade(color))
      }
      if(!shotIntro && source.reborns && pilot.hp>0 && !captured && !stageClearActive)
        drawRebornsFx(ctx,source.reborns,chase,cssWidth,cssHeight,liveHullsEnabled(),reducedMotion)
      if (!shotIntro && source.duel && pilot.hp>0 && !captured && !stageClearActive) {
        drawJusticeFx(ctx,source.duel,chase,cssWidth,cssHeight,pilotX(pilot.x),pilotY(pilot.y),!liveHullsEnabled(),reducedMotion)
      }
      if (source.dragoons && pilot.hp > 0 && !captured && !stageClearActive && !liveHullsEnabled()) {
        drawDragoonFallback(ctx,source.dragoons,chase,cssWidth,cssHeight,pilotX(pilot.x),pilotY(pilot.y),reducedMotion)
      }
      if (source.wingBeam && pilot.hp > 0 && !captured && !stageClearActive) {
        const ray = wingRay(source, flight)
        if (!shipsRef.current?.submitWingBeam(color, source.wingBeam, ray)) {
          drawWingBeam(ctx, source.wingBeam, ray, chase, cssWidth, cssHeight,
            pilotX(pilot.x), pilotY(pilot.y), side => shipsRef.current?.mechReleaseOffset(color,'wingGundam',side), reducedMotion)
        }
      }
      if (chase && pilot.hp > 0 && !captured && !rush) {
        if (!stageClearActive && stageEntryRef.current <= 0 && (source === ownShipRef || sameScreenCoopRef.current))
          drawFlightSight(ctx, chase, source, cssWidth, cssHeight, source === ownShipRef ? '#84f4fe' : '#ffd480')
      }
    }
    const capturedBodies = gravityField?.captures
    const drawLivePilot = (pilot: Player | null, color: string, hidden: boolean, remote: boolean) => {
      if (!pilot || hidden || (pilot.hp <= 0 && capturedBodies?.some(capture => capture.kind === 'pilot' && capture.remote === remote))) return
      const point = chase && gravityField ? chase.pilot(pilot) : pilot
      const warped = pilot.hp > 0 && startWarp(point)
      const exhaustWarped = warped && exhaustCtx !== ctx && startWarp(point, exhaustCtx)
      drawPilot(pilot, color)
      endCanvasGravityWarp(exhaustCtx, exhaustWarped)
      endCanvasGravityWarp(ctx, warped)
    }
    drawLivePilot(ownShipRef, PLAYER_COLOR, hideOwnShipForBarrage, isGuestView)
    drawLivePilot(allyShipRef, ALLY_PLAYER_COLOR, hideAllyShipForBarrage, !isGuestView)
    drawLivePilot(devilAssistShipRef, '#facc15', hideDevilAssistForBarrage, false)
    const flashes = muzzleFlashesRef.current
    for (let i = flashes.length - 1; i >= 0; i--) {
      const flash = flashes[i]
      const progress = sampleRaidMuzzleFlash(time, flash)
      if (progress >= 1 || flash.owner.hp <= 0) {
        flashes.splice(i, 1)
        continue
      }
      if (!playing || (flash.owner === ownShipRef ? hideOwnShipForBarrage
        : flash.owner === allyShipRef ? hideAllyShipForBarrage
          : flash.owner !== devilAssistShipRef || hideDevilAssistForBarrage)) continue
      drawRaidMuzzleBloom(ctx, flash, toX(flash.owner.x + flash.x), toY(flash.owner.y + flash.y),
        visualScale, progress, projectileGlow, reducedMotion)
    }

    if (gfxProfile.drawDecorativeOverlays && !chase && !landscapeRef.current && !pixiBackground?.hasPlanetAtmosphere) {
      if (isWateryWorldTheme(backgroundStageTheme)) {
        drawWateryWorldForegroundClouds(ctx, cssWidth, cssHeight, time, gfxQuality)
      } else if (isVolcanicWorldTheme(backgroundStageTheme)) {
        drawVolcanicWorldForegroundClouds(ctx, cssWidth, cssHeight, time, gfxQuality)
      }
    }

    for (const powerUp of visiblePowerUps) {
      if (!raidObjectInView(drawBounds, powerUp.x, powerUp.y, powerUp.radius + 6)) continue
      const warped = startWarp(powerUp)
      if (chase) {
        // Transform the cached sprite, preserving its fixed atlas key.
        const x=toX(powerUp.x), y=toY(powerUp.y), scale=Math.min(1.25,1.55*chase.scale(powerUp))
        ctx.save()
        ctx.translate(x,y)
        ctx.scale(scale,scale)
        ctx.translate(-x,-y)
      }
      drawPowerUpCanvas(ctx, powerUp, toX, toY, cssWidth, time)
      if (chase) ctx.restore()
      endCanvasGravityWarp(ctx, warped)
      if (playing && ownShipRef && powerUp.type === 'repair') {
        drawRecoveryCue(ctx, powerUp, chase ? chase.pilot(ownShipRef) : ownShipRef, toX(powerUp.x), toY(powerUp.y), cssWidth)
      }
    }

    if (chase && !carrierActive) {
      drawChaseAttacks(ctx,chase,enemiesRef.current,cssWidth,cssHeight,enemyShotsRef.current,ownShipRef ?? playerRef.current)
    } else {
      drawFinalChargeLines(ctx, visibleEnemies, toX, cssWidth, cssHeight, time)
      drawDevilChargeWarnings(ctx, visibleEnemies, toX, toY, cssWidth, cssHeight, time)
      drawBossAttackZones(ctx,visibleEnemies,cssWidth,cssHeight)
      drawCruiseAttackWarnings(ctx, visibleEnemies, toX, toY, cssHeight, reducedMotion)
    }

    const rival = !carrierActive && activeRival(enemiesRef.current)
    if (rival) {
      if(rival.rival==='reborns' && rival.rivalStrike)drawRebornsFx(ctx,rivalReborns(rival),chase,cssWidth,cssHeight,true,reducedMotion)
      if (rival.rivalStrike) drawRivalMark(ctx, rival.rivalStrike, cssWidth, cssHeight, chase)
      else if (rival.rivalVolley) drawRivalAim(ctx, rival, cssWidth, cssHeight, chase)
    }

    if (!spatialHazards) for (const meteor of visibleMeteors) {
      if (!raidObjectInView(drawBounds, meteor.x, meteor.y, meteor.radius + 9)) continue
      const warped = startWarp(meteor)
      drawMeteorHazard(ctx, meteor, toX, toY, cssWidth)
      endCanvasGravityWarp(ctx, warped)
    }

    if (solarEvent && !spatialHazards) drawSolarFlare(ctx, solarEvent, cssWidth, cssHeight, reducedMotion)
    if (!spatialHazards) for (const strike of ionStrikesRef.current) {
      drawIonStrike(ctx, chase ? chase.ion(strike) : strike, cssWidth, cssHeight, reducedMotion)
    }

    if (nukeStrikeRef.current && spatialHazards && !chase) {
      drawNukeTarget(ctx,nukeStrikeRef.current,toX,toY,time)
    }
    if (nukeStrikeRef.current && !spatialHazards) {
      const strike = chase ? chase.nuke(nukeStrikeRef.current) : nukeStrikeRef.current
      const warped = gravityField ? startWarp(getNukeMissilePoint(strike)) : false
      drawNukeMissile(ctx, strike, toX, toY, cssWidth, time, false, warped)
      endCanvasGravityWarp(ctx, warped)
      if (warped) drawNukeTarget(ctx, strike, toX, toY, time)
    }

    if (nukeFlashRef.current > 0 && !spatialHazards && !comfort().dim) {
      const origin = chase ? chase.impact(nukeBlastOriginRef.current) : nukeBlastOriginRef.current
      drawNukeBlast(
        ctx,
        cssWidth,
        cssHeight,
        nukeFlashRef.current,
        time,
        toX(origin.x),
        toY(origin.y),
      )
    }

    const drawHostileShot = (shot: Shot, capture = false) => {
      if (chase && shot.kind==='beam' && shot.life!==undefined) {
        // A rift consumes the remaining light at the horizon. A captured
        // shot no longer has a source or a damaging path.
        if (capture) {
          ctx.save()
          ctx.fillStyle='#9aeaff'
          ctx.beginPath()
          ctx.arc(toX(shot.x),toY(shot.y),Math.max(1,shot.radius),0,Math.PI*2)
          ctx.fill()
          ctx.restore()
          return
        }
        const ray=shot as import('./chaseView').FlightBolt
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(chase.eyeX(cssWidth)+ray.tailX*cssHeight/ray.tailDistance,
          chase.eyeY(cssHeight)+ray.tailY*cssHeight/ray.tailDistance)
        ctx.lineTo(toX(shot.x),toY(shot.y))
        ctx.strokeStyle='rgba(31,165,255,.54)'
        ctx.lineWidth=shot.radius*cssHeight*.025
        ctx.stroke()
        ctx.strokeStyle='#ecfcff'
        ctx.lineWidth=Math.max(1,ctx.lineWidth*.24)
        ctx.stroke()
        ctx.restore()
        return
      }
      if (!gpuForegroundDrawn || capture) {
        const spec = getGpuBossProjectileSpec(shot, visualScale, cssWidth, cssHeight, time, canvasBossArtSpec)
        const texture = spec ? applyRaidBossArtwork(spec) : undefined
        if (texture && spec) {
          ctx.save()
          ctx.globalAlpha = spec.alpha
          const drawn = drawRaidCombatTexture(ctx, getRaidProjectileTexture(texture, projectileGlow), spec.x, spec.y, spec.width, spec.height,
            spec.rotation, !isRaidBossArtSolid(spec.kind))
          ctx.restore()
          if (drawn) return
        }
        if (drawAtlasShot(shot, true)) return
      }
      if (shot.kind === 'beam' && shot.life !== undefined) {
        drawEnemyBeamColumn(shot)
        return
      }
      if (!gfxProfile.drawAdvancedShotFx) {
        if (shot.kind === 'beam') drawTrail(shot, 'rgba(56,189,248,0.88)', 82, 9)
        else {
          const green = shot.kind === 'poisonCloud' || shot.kind === 'venomSpit' || shot.kind === 'snakeFang'
          const pink = shot.kind === 'squidInk' || shot.kind === 'squidSpine'
          const color = sharesPlayerProjectileArt(shot.kind) ? HOSTILE_PROJECTILE_COLOR
            : green ? 'rgba(132,204,22,0.68)' : pink ? 'rgba(244,114,182,0.78)' : 'rgba(251,113,133,0.78)'
          drawOrb(shot, color, shot.kind === 'squidBubble' ? 12 : 8)
        }
      }
      else if (shot.kind === 'squidBubble') drawSquidBubble(shot)
      else if (shot.kind === 'squidInk') drawSquidInkShot(shot)
      else if (shot.kind === 'squidSpine') drawSquidSpineShot(shot)
      else if (shot.kind === 'snakeFang') drawSnakeFangShot(shot)
      else if (shot.kind === 'venomSpit') drawVenomSpitShot(shot)
      else if (shot.kind === 'poisonCloud') drawPoisonCloud(shot)
      else if (shot.kind === 'orbShot') drawOrb(shot, 'rgba(168,85,247,0.92)', 12)
      else if (shot.kind === 'blade') drawTrail(shot, HOSTILE_PROJECTILE_COLOR, 46, 7)
      else if (shot.kind === 'needle') drawTrail(shot, HOSTILE_PROJECTILE_COLOR, 42, 5)
      else if (shot.kind === 'voidShot') drawOrb(shot, 'rgba(192,132,252,0.95)', 15)
      else if (shot.kind === 'beam') drawTrail(shot, 'rgba(56,189,248,0.96)', 112, 14)
      else if (shot.kind === 'scatterBoss') drawTrail(shot, HOSTILE_PROJECTILE_COLOR, 34, 5)
      else if (shot.kind === 'superShot') drawOrb(shot, 'rgba(251,191,36,0.95)', 14)
      else drawOrb(shot, 'rgba(251,113,133,0.9)', 10)
    }

    for (const shot of visibleEnemyShots) {
      if (spatialShots?.has(shot)) continue
      // Beam columns may cross the screen even when their origin is outside.
      if (shot.kind !== 'beam' && !raidObjectInView(drawBounds, shot.x, shot.y, shot.radius + 16)) continue
      const suitWeapon = isRivalWeapon(shot)
      if (!suitWeapon && gpuForegroundDrawn && !(chase && shot.kind==='beam' && shot.life!==undefined) && isGpuEnemyShot(shot, gfxProfile.drawAdvancedShotFx)) continue
      const warped = startWarp(shot)
      if (suitWeapon) drawPlayerShot(shot)
      else drawHostileShot(shot)
      endCanvasGravityWarp(ctx, warped)
    }
    if (comfort().contrast) {
      // Keep the outline above both Canvas and GPU shots, including inside a gravity field.
      ctx.save()
      ctx.beginPath()
      for (const shot of visibleEnemyShots) {
        if (shot.kind === 'beam' && shot.life !== undefined) continue
        if (!raidObjectInView(drawBounds, shot.x, shot.y, shot.radius + 4)) continue
        const warped = startWarp(shot)
        const radius = Math.max(4, Math.min(15, Math.min(cssWidth,cssHeight) * shot.radius / 100 + 2))
        const x = toX(shot.x), y = toY(shot.y)
        ctx.moveTo(x + radius,y)
        ctx.arc(x,y,radius,0,Math.PI * 2)
        endCanvasGravityWarp(ctx, warped)
      }
      ctx.lineWidth = 3
      ctx.strokeStyle = '#240817'
      ctx.stroke()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = '#ffcb79'
      ctx.stroke()
      ctx.restore()
    }

    if (gravityField && capturedBodies && event) {
      for (const capture of capturedBodies) {
        if (spatialHazards && capture.kind==='nuke') continue
        const sample = sampleBlackHoleCapture(capture, event.age, gravityField)
        if (!sample) continue
        const position = capture.kind === 'nuke' ? getNukeMissilePoint(capture.body) : capture.body
        const warped = beginCanvasGravityWarp(ctx, sample.warp, toX(position.x), toY(position.y), sample.x, sample.y, sample.alpha)
        switch (capture.kind) {
          case 'pilot': {
            const exhaustWarped = exhaustCtx !== ctx && beginCanvasGravityWarp(exhaustCtx, sample.warp,
              toX(position.x), toY(position.y), sample.x, sample.y, sample.alpha)
            drawPilot(capture.body, capture.remote === isGuestView ? PLAYER_COLOR : ALLY_PLAYER_COLOR, true)
            endCanvasGravityWarp(exhaustCtx, exhaustWarped)
            break
          }
          case 'enemy':
            if (!chase) drawRaidFighterShield(ctx, capture.body, toX(capture.body.x), toY(capture.body.y), cssWidth, cssHeight, time, landscapeRef.current, reducedMotion)
            drawRaidEnemy(ctx, capture.body, toX, toY, cssWidth, time, normalEnemyFilter, dpr, false, landscapeRef.current, true, true, chase, shipSizeRef.current)
            break
          case 'shot': capture.hostile ? drawHostileShot(capture.body, true) : drawPlayerShot(capture.body); break
          case 'asteroid':
            if (!pixiBackground?.isAsteroidGpuRendered(capture.body.id)) drawAsteroidHazard(ctx, capture.body, toX, toY, cssWidth, time, chase?.scale(capture.body))
            break
          case 'meteor': if (!spatialHazards) drawMeteorHazard(ctx, capture.body, toX, toY, cssWidth); break
          case 'wreck': if (!spatialHazards) drawDerelictWreck(ctx, capture.body, toX, toY, cssWidth, time); break
          case 'pickup': drawPowerUpCanvas(ctx, capture.body, toX, toY, cssWidth, time); break
          case 'nuke': drawNukeMissile(ctx, capture.body, toX, toY, cssWidth, time, true); break
        }
        endCanvasGravityWarp(ctx, warped)
      }
    }
    shipsRef.current?.present()
    if (event && !spatialHazards) drawBlackHole(ctx, event, cssWidth, cssHeight, landscapeRef.current, reducedMotion, horizon)

    const crossfire = playing && enemiesRef.current.some(enemy =>
      enemy.cruiseManeuver === 'crossfire' && enemy.trainSlot === 0 && enemy.hp > 0 && enemy.chargeTimer > 0 &&
      (!chase || !ownShipRef || inChaseFiringArc(enemy,ownShipRef)))
    if (chase && !carrierActive && ownShipRef) {
      if (activeBoss && !(bossAlertRef.current > 0 && bossMessageRef.current === 'incoming'))
        drawChaseBoss(ctx,chase,activeBoss,cssWidth,cssHeight)
      if (ownShipRef.hp > 0 && !stageClearActive) {
        drawChaseAlerts(ctx,chase,cssWidth,cssHeight,ownShipRef,events,asteroidWarningRef.current,
          asteroidsRef.current,meteorsRef.current,wrecksRef.current,ionStrikesRef.current)
        if (crossfire) drawCruiseCrossfireStatus(ctx,cssWidth,Math.max(51,cssHeight*.13),cruiseLanguageRef.current)
      }
    } else {
      if (playing && ownShipRef && ownShipRef.hp > 0 && !stageClearActive && asteroidWarningRef.current <= 0 && !events.some(event => event.warning > 0)) {
        const incoming = findIncomingHazard(visibleAsteroids, visibleMeteors, ownShipRef)
        if (incoming) drawIncomingHazard(ctx, incoming, cssWidth, cssHeight)
      }
      const landscapeAlerts = landscapeRef.current
      const alertWidth = landscapeAlerts ? cssHeight : cssWidth
      const alertHeight = landscapeAlerts ? cssWidth : cssHeight
      if (landscapeAlerts) {
        // Alerts are screen UI even though they share the effects canvas.
        ctx.save()
        ctx.translate(0, cssHeight)
        ctx.rotate(-Math.PI / 2)
      }
      const asteroidWarning = asteroidWarningRef.current
      drawAsteroidWarning(ctx, alertWidth, alertHeight, asteroidWarning, time)
      let alertY = Math.max(104, alertHeight * .21)
      if (asteroidWarning > 0) alertY = Math.max(alertY, Math.max(76, alertHeight * .14) + 62)
      for (const hazard of events) {
        if (hazard.warning <= 0) continue
        alertY += drawRandomEventWarning(ctx, alertWidth, hazard, time, alertY) + 8
      }
      if (crossfire && alertY <= alertHeight - 46) drawCruiseCrossfireStatus(ctx, alertWidth, alertY, cruiseLanguageRef.current)
      if (landscapeAlerts) ctx.restore()
    }

    // Victory blackout: black full-screen fade-out after the fly-forward, before/during cutscene
    if (victoryBlackoutRef.current > 0) {
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = victoryBlackoutRef.current / VICTORY_BLACKOUT_SECONDS
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, cssWidth, cssHeight)
      ctx.globalAlpha = 1
    }
    costs.canvasMs = measured ? Math.max(0, performance.now() - canvasStart - (shipsRef.current?.getCpuSubmissionMs() ?? 0)) : 0
  }, [])

  const spawnSparks = useCallback((x: number, y: number, color: string, count: number, size = 5, direction?: number, lift?: number) => {
    const profile = getRaidGraphicsProfile(graphicsQualityRef.current, false, isCoOpActive())
    const budget = Math.max(0, profile.maxSparks - sparksRef.current.length)
    const spawnCount = Math.min(Math.ceil(count * profile.sparkScale), budget)
    if (spawnCount > 0) lift ??= flight.effectLift(x,y,enemiesRef.current,asteroidsRef.current)
    for (let i = 0; i < spawnCount; i += 1) {
      const fragment = direction !== undefined
      const angle = fragment ? direction + (Math.random() - .5) * 1.5 : Math.random() * Math.PI * 2
      const speed = 10 + Math.random() * 32
      const spark = acquireSpark(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        fragment ? .14 + Math.random() * .2 : .3 + Math.random() * .6,
        color,
        size * (0.55 + Math.random() * 0.8),
        fragment,
      )
      spark.lift = lift
      sparksRef.current.push(spark)
    }
    if (sparksRef.current.length > profile.maxSparks) {
      const trimCount = sparksRef.current.length - profile.maxSparks
      for (let index = 0; index < trimCount; index += 1) recycleSpark(sparksRef.current[index])
      sparksRef.current.splice(0, trimCount)
    }
  }, [])

  const planAsteroidCluster = useCallback(() => {
    if (asteroidsRef.current.length >= MAX_ASTEROIDS) return []

    const planned: AsteroidHazard[] = []
    const stage = stageRef.current
    const remotePlayer = remotePlayerRef.current
    const powerPressure = getPowerScore(playerRef.current) + (remotePlayer ? getPowerScore(remotePlayer) * 0.7 : 0)
    const availableSlots = Math.max(0, MAX_ASTEROIDS - asteroidsRef.current.length)
    const centerLane = clamp(50 + (Math.random() - 0.5) * 54, 20, 80)
    const clusterPlan = [2]
    const companionCount = Math.min(availableSlots - 1, stage >= 9 ? 4 : 3)
    for (let index = 0; index < companionCount; index += 1) {
      clusterPlan.push(index === 0 || (stage >= 7 && Math.random() < 0.56) ? 1 : 0)
    }

    clusterPlan.slice(0, availableSlots).forEach((tier, index) => {
      const side = index % 2 === 0 ? 1 : -1
      const spread = index === 0 ? 0 : 9 + index * 5 + Math.random() * 7
      const lane = centerLane + side * spread + (Math.random() - 0.5) * 5
      const entryY = tier === 2 ? -18 : -10 - index * 3
      const driftSpeed = tier === 2 ? 7 : tier === 1 ? 14 : 20
      planned.push(createAsteroidHazard(
        tier,
        clamp(lane, 12, 88),
        entryY,
        side * (3 + Math.random() * driftSpeed) + (Math.random() - 0.5) * 5,
        11 + Math.random() * 7 + stage * 0.16 + index * 0.8,
        stage,
        powerPressure,
      ))
    })
    return planned
  }, [])

  const spawnAsteroidCluster = useCallback(() => {
    const planned = asteroidApproachRef.current.length ? asteroidApproachRef.current : planAsteroidCluster()
    const remote = remotePlayerRef.current
    const pressure = getPowerScore(playerRef.current) + (remote ? getPowerScore(remote) * .7 : 0)
    for (const asteroid of planned) asteroid.hp = asteroid.maxHp = getAsteroidHp(asteroid.tier, stageRef.current, pressure)
    asteroidsRef.current.push(...planned.slice(0, Math.max(0, MAX_ASTEROIDS - asteroidsRef.current.length)))
    asteroidApproachRef.current.length = 0
    if (flightViewRef.current !== 'chase') {
      spawnSparks(50, -4, '#fbbf24', 24, 7)
      addRipple(50, 7, '#fb923c', 13)
    }
    playGameSound('countdown')
  }, [addRipple, spawnSparks, planAsteroidCluster])

  const startRandomRaidEvent = useCallback((kind: RaidRandomEventKind) => {
    randomEventsRef.current.push({
      kind,
      age: 0,
      duration: getRandomEventDuration(kind),
      warning: RANDOM_EVENT_WARNING_SECONDS,
      seed: Math.random() * 1000,
    })
    lastRandomEventKindRef.current = kind
    if (kind === 'rift') blackHoleSeenRef.current = true
    playGameSound('countdown')
    if (kind === 'meteor' || kind === 'wreck' || kind === 'ambush') {
      addRipple(kind === 'wreck' ? 16 : 50, kind === 'wreck' ? 24 : 38, '#fb7185', kind === 'wreck' ? 18 : 14)
    }
  }, [addRipple])

  const triggerScreenShake = useCallback((strength: number, durationMs: number) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const now = performance.now()
    const current = cameraShakeRef.current
    if (current.until > now && current.strength > strength) return
    cameraShakeRef.current = {
      until: now + durationMs,
      duration: durationMs,
      strength: Math.max(strength, current.until > now ? current.strength * 0.72 : 0),
      seed: Math.random() * Math.PI * 2,
    }
  }, [])

  const playBossCriticalStinger = (enemy: Enemy, force = false) => {
    if (!enemy.isBoss || enemy.bossHpStingerPlayed) return
    if (!force && enemy.hp / Math.max(1, enemy.maxHp) > 0.25) return
    enemy.bossHpStingerPlayed = true
    playGameSound('stinger_2')
  }

  const detonateNuke = useCallback((targetX = 50, targetY = 46, lift?:number) => {
    if (phaseRef.current !== 'playing') return
    const player = playerRef.current
    player.sizeScale = shipSizeRef.current
    if (sameScreenCoopRef.current && remotePlayerRef.current) remotePlayerRef.current.sizeScale = shipSizeRef.current
    const scoreMult = scoreMultRef.current
    nukeBlastOriginRef.current = { x: targetX, y: targetY, lift }
    nukeFlashRef.current = NUKE_FLASH_SECONDS
    player.invuln = Math.max(player.invuln, 0.75)
    enemyShotsRef.current = []

    let destroyed = 0
    const survivors: Enemy[] = []
    for (const enemy of enemiesRef.current) {
      if (enemy.rivalExit) {
        survivors.push(enemy)
        continue
      }
      if (enemy.hp <= 0) continue

      const inBlast = enemy.y > -18 && enemy.y < HEIGHT + 16
      if (!inBlast) {
        survivors.push(enemy)
        continue
      }

      if (enemy.isBoss) {
        const damage = getNukeBossDamage(enemy, stageRef.current)
        enemy.shieldTime = 0
        if (enemy.bossKind !== 'final' && enemy.bossKind !== 'devil') {
          // Interrupted organic attacks must release the in-charge cooldown.
          if (enemy.chargeTimer>0) enemy.chargeCooldown = 1.45
          enemy.chargeTimer = 0
        }
        interruptCommandBoss(enemy)
        sortie.damage(enemy,damage,'blast',1)
        enemy.hp = Math.max(1, enemy.hp - damage)
        survivors.push(enemy)
        addRipple(enemy.x, enemy.y, '#fbbf24', enemy.bossKind === 'final' ? 26 : 20)
        spawnSparks(enemy.x, enemy.y, '#fbbf24', 48, 9)
        continue
      }
      if (enemy.isMiniBoss || enemy.eliteFighter) {
        const damage = getNukeBossDamage(enemy, stageRef.current)
        enemy.shieldTime = 0
        sortie.damage(enemy,damage,'blast',1)
        enemy.hp = Math.max(1, enemy.hp - damage)
        survivors.push(enemy)
        if (enemy.fighterShield) {
          enemy.fighterShield = 0
          enemy.fighterShieldFlash = .34
        }
        addRipple(enemy.x, enemy.y, enemy.eliteFighter ? '#fbbf24' : '#a855f7', 16)
        spawnSparks(enemy.x, enemy.y, '#c084fc', 34, 7)
        continue
      }

      destroyed += 1
      sortie.damage(enemy,enemy.hp,'blast')
      enemy.hp = 0
      enemiesDestroyedRef.current += 1
      scenePresentation.defeat(enemy)
      const scoreValue = 95 + waveRef.current * 14
      player.score += Math.round(scoreValue * scoreMult)
      if (remotePlayerRef.current) {
        remotePlayerRef.current.score += Math.round(scoreValue * scoreMult)
      }
    }

    enemiesRef.current = survivors
    let markedExplosions = 0
    const asteroidSurvivors: AsteroidHazard[] = []
    let vaporizedAsteroids = 0
    for (const asteroid of asteroidsRef.current) {
      const inBlast = asteroid.y > -18 && asteroid.y < HEIGHT + 16
      if (!inBlast) {
        asteroidSurvivors.push(asteroid)
        continue
      }

      vaporizedAsteroids += 1
      player.score += Math.round((asteroid.tier === 2 ? 140 : asteroid.tier === 1 ? 65 : 24) * scoreMult)
      if (remotePlayerRef.current) {
        remotePlayerRef.current.score += Math.round((asteroid.tier === 2 ? 140 : asteroid.tier === 1 ? 65 : 24) * scoreMult)
      }
      if (markedExplosions < 10) {
        markedExplosions += 1
        addRipple(asteroid.x, asteroid.y, asteroid.tier === 2 ? '#fb923c' : '#fbbf24', asteroid.tier === 2 ? 13 : 8)
        spawnSparks(asteroid.x, asteroid.y, '#fbbf24', asteroid.tier === 2 ? 28 : 14, asteroid.tier === 2 ? 7 : 5)
      }
    }
    asteroidsRef.current = asteroidSurvivors
    const vaporizedMeteors = meteorsRef.current.length
    meteorsRef.current = []
    ionStrikesRef.current = []
    for (const wreck of wrecksRef.current) {
      wreck.hp -= 260 + stageRef.current * 22
      addRipple(wreck.x, wreck.y, '#fbbf24', 16)
      spawnSparks(wreck.x, wreck.y, '#fbbf24', 32, 7)
    }
    wrecksRef.current = wrecksRef.current.filter((wreck) => wreck.hp > 0)
    killsSincePowerRef.current += destroyed
    if (player.score > highScoreRef.current) {
      highScoreRef.current = player.score
    }

    if (lift===undefined) {
      addRipple(targetX, targetY, '#fbbf24', 30)
      addRipple(player.x, player.y, '#fef3c7', 14)
    }
    spawnSparks(targetX, targetY, '#fbbf24', 80, 9, undefined, lift)
    triggerScreenShake(3.4, 430)
    playGameSound('nuke_explosion')
    if (destroyed >= 5) window.setTimeout(() => playGameSound('combo'), 120)
    if (vaporizedAsteroids >= 2 || vaporizedMeteors >= 4) window.setTimeout(() => playGameSound('score'), 180)
    syncSnapshot()
  }, [addRipple, spawnSparks, scenePresentation, syncSnapshot, triggerScreenShake])

  const activateNuke = useCallback((sourcePlayer = playerRef.current, held = false, release = false) => {
    if (burstIntroRef.current) return
    if (schoolRef.current && !schoolRef.current.accepts(held)) return
    const session = multiplayerSessionRef.current
    const guest = session && !session.isHost
    if (phaseRef.current !== 'playing' || carrierStopRef.current?.remaining || initialLaunchRef.current || stageClearRef.current > 0) return
    if (guest) {
      if (!remotePlayerRef.current) return
      sourcePlayer = remotePlayerRef.current
    }
    const model = getPlayerCoreLanderCombatModel(sourcePlayer, progressRef.current)
    if (sourcePlayer.hp <= 0 || (model==='reborns' ? !rebornsReady(sourcePlayer,held) : model==='ooRaiser' ? !duelReady(sourcePlayer,true) : model==='infiniteJustice' ? !duelReady(sourcePlayer,held) : model==='strikeFreedom' ? !freedomReady(sourcePlayer,held) : sourcePlayer.specialCooldown > 0)) return
    if (guest) {
      localHeldSpecialRef.current = held
      multiplayerLocalNukeRef.current += 1
      return
    }
    // Check cooldowns and targets before starting the orbit. Combat stays
    // suspended, so the same pilot and targets are valid on release.
    const windUp = () => {
      const suit = burstModel(model,held)
      if (!suit || release) return false
      burstIntroRef.current = { model:suit, second:sourcePlayer===remotePlayerRef.current, age:0 }
      specialPress[0].cancel()
      specialPress[1].cancel()
      return true
    }
    if (model === 'epyon') {
      if (stageEntryRef.current > 0) return
      if (held) {
        if (sourcePlayer.epyon?.excaliburCooldown || windUp()) return
        if (!startExcalibur(sourcePlayer,getNukeCooldownSeconds(stageRef.current))) return
        playGameSound('laser',raidAudioPosition(sourcePlayer.x,sourcePlayer.y,landscapeRef.current,playerRef.current))
      } else if (!switchEpyon(sourcePlayer)) return
      playRaidCue('heavy',raidStereoPan(sourcePlayer.x,sourcePlayer.y,landscapeRef.current))
      syncSnapshot()
      return
    }
    if(model==='reborns'){
      if(stageEntryRef.current>0 || windUp())return
      if(!switchReborns(sourcePlayer,held,getNukeCooldownSeconds(stageRef.current)))return
      playRaidCue('heavy',raidStereoPan(sourcePlayer.x,sourcePlayer.y,landscapeRef.current))
      syncSnapshot()
      return
    }
    if (model === 'infiniteJustice' || model === 'ooRaiser') {
      if(stageEntryRef.current>0 || windUp())return
      const attack=getPlayerBaseAttack(sourcePlayer)+getGodGundamStageAttackBonus(stageRef.current)
      if(!beginDuel(sourcePlayer,held,attack,getNukeCooldownSeconds(stageRef.current)))return
      playRaidCue('heavy',raidStereoPan(sourcePlayer.x,sourcePlayer.y,landscapeRef.current))
      syncSnapshot()
      return
    }
    if (model === 'strikeFreedom') {
      if (stageEntryRef.current > 0) return
      const attack = getPlayerBaseAttack(sourcePlayer) + getGodGundamStageAttackBonus(stageRef.current)
      if (!startFreedom(sourcePlayer,attack,held,getNukeCooldownSeconds(stageRef.current),sourcePlayer===remotePlayerRef.current)) return
      // Use the actual launch and its eight flight stations during the orbit.
      if (windUp()) return
      playRaidCue('heavy',raidStereoPan(sourcePlayer.x,sourcePlayer.y,landscapeRef.current))
      playGameSound('laser',raidAudioPosition(sourcePlayer.x,sourcePlayer.y,landscapeRef.current,playerRef.current))
      syncSnapshot()
      return
    }
    if (held || nukeStrikeRef.current) return
    if (model === 'wingGundam') {
      if (sourcePlayer.wingBeam?.burst || stageEntryRef.current > 0 || windUp()) return
      const attack = getPlayerBaseAttack(sourcePlayer) + getGodGundamStageAttackBonus(stageRef.current)
      sourcePlayer.wingBeam = startWingBeam(attack)
      sourcePlayer.fireCooldown = WING_BURST_SECONDS
      sourcePlayer.specialCooldown = getNukeCooldownSeconds(stageRef.current)
      sourcePlayer.invuln = Math.max(sourcePlayer.invuln, 1.15)
      const pan = raidStereoPan(sourcePlayer.x, sourcePlayer.y, landscapeRef.current)
      playRaidCue('heavy', pan)
      playGameSound('laser', raidAudioPosition(sourcePlayer.x, sourcePlayer.y, landscapeRef.current, playerRef.current))
      triggerScreenShake(2.6, 240)
      syncSnapshot()
      return
    }

    const visibleEnemies = enemiesRef.current.filter((enemy) => (
      enemy.hp > 0 && enemy.y > -18 && enemy.y < HEIGHT + 16
    ))
    const visibleAsteroids = asteroidsRef.current.filter((asteroid) => (
      asteroid.hp > 0 && asteroid.y > -18 && asteroid.y < HEIGHT + 16
    ))
    const visibleBubbles = enemyShotsRef.current.filter((shot) => (
      shot.kind === 'squidBubble' && (shot.hp ?? 1) > 0 && shot.y > -18 && shot.y < HEIGHT + 16
    ))
    const hasTargets = visibleBubbles.length > 0 || visibleEnemies.length > 0 || visibleAsteroids.length > 0
    if (!hasTargets) return

    const player = sourcePlayer
    const priorityTarget = visibleEnemies.find((enemy) => enemy.isBoss) ?? visibleEnemies.find((enemy) => enemy.isMiniBoss)
    let barrageTarget: (Vec & { id: number; radius: number; isBoss?: boolean }) | null = priorityTarget ?? null
    if (!barrageTarget && visibleEnemies.length > 0) {
      barrageTarget = visibleEnemies[0]
      let nearestDistance = distSq(player, barrageTarget)
      for (let index = 1; index < visibleEnemies.length; index += 1) {
        const enemy = visibleEnemies[index]
        const distance = distSq(player, enemy)
        if (distance < nearestDistance) {
          barrageTarget = enemy
          nearestDistance = distance
        }
      }
    }
    if (!barrageTarget) {
      let nearestDistance = Infinity
      for (const target of visibleAsteroids) {
        const distance = distSq(player, target)
        if (distance < nearestDistance) {
          barrageTarget = target
          nearestDistance = distance
        }
      }
      for (const target of visibleBubbles) {
        const distance = distSq(player, target)
        if (distance < nearestDistance) {
          barrageTarget = target
          nearestDistance = distance
        }
      }
    }
    if (isGodGundamBarragePilot(player, progressRef.current)) {
      if (!barrageTarget) return
      if (godBarrageRef.current || stageEntryRef.current > 0 || windUp()) return
      const barrageModel = getPlayerCoreLanderCombatModel(player, progressRef.current) ?? 'godGundam'
      player.specialCooldown = getNukeCooldownSeconds(stageRef.current)
      player.invuln = Math.max(player.invuln, 0.16)
      godBarrageRef.current = {
        model: barrageModel,
        casterIsGuest: player === remotePlayerRef.current,
        targetId: barrageTarget.id,
        startX: player.x,
        startY: player.y,
        targetX: barrageTarget.x,
        targetY: barrageTarget.y,
        age: 0,
        duration: GOD_GUNDAM_BARRAGE_DURATION_SECONDS,
        hitTimer: 0,
        hitIndex: 0,
        seed: Math.random() * 1000,
        damageMultiplier: getGodGundamBarrageDamageMultiplier(player, barrageModel),
        burning: isCoreLanderBurning(player),
      }
      // Keep the simulation and camera on the launch plane. Timers pause
      // while casting, so the collision guard lasts until finishBarrage.
      player.godMeleeCloak = 0
      player.barrageRecovery = Math.max(player.barrageRecovery ?? 0, 0.16)
      const barrageColor = barrageModel === 'spiegel' ? '#f87171' : '#facc15'
      const launchColor = barrageModel === 'spiegel' ? '#e2e8f0' : '#fef3c7'
      addRipple(barrageTarget.x, barrageTarget.y, barrageColor, barrageTarget.isBoss ? 18 : 13)
      addRipple(player.x, player.y, launchColor, 13)
      spawnSparks(barrageTarget.x, barrageTarget.y, barrageColor, barrageTarget.isBoss ? 42 : 26, 7)
      playCoreLanderPhysicalAttackSound(godMeleeStrikeId + barrageTarget.id)
      playGameSound('combo')
      syncSnapshot()
      return
    }
    player.specialCooldown = getNukeCooldownSeconds(stageRef.current)
    player.invuln = Math.max(player.invuln, 1.15)

    let targetX = 50
    let targetY = 46
    if (priorityTarget) {
      targetX = clamp(priorityTarget.x, 18, 82)
      targetY = clamp(priorityTarget.y + 5, 18, 58)
    } else if (visibleEnemies.length > 0) {
      targetX = clamp(visibleEnemies.reduce((sum, enemy) => sum + enemy.x, 0) / visibleEnemies.length, 18, 82)
      targetY = clamp(visibleEnemies.reduce((sum, enemy) => sum + enemy.y, 0) / visibleEnemies.length, 22, 58)
    } else if (enemyShotsRef.current.length > 0) {
      targetX = clamp(enemyShotsRef.current.reduce((sum, shot) => sum + shot.x, 0) / enemyShotsRef.current.length, 18, 82)
      targetY = clamp(enemyShotsRef.current.reduce((sum, shot) => sum + shot.y, 0) / enemyShotsRef.current.length, 22, 58)
    } else if (visibleAsteroids.length > 0) {
      targetX = clamp(visibleAsteroids.reduce((sum, asteroid) => sum + asteroid.x, 0) / visibleAsteroids.length, 18, 82)
      targetY = clamp(visibleAsteroids.reduce((sum, asteroid) => sum + asteroid.y, 0) / visibleAsteroids.length, 22, 58)
    }

    nukeStrikeRef.current = {
      startX: player.x,
      startY: player.y - 2.4,
      targetX,
      targetY,
      age: 0,
      duration: NUKE_MISSILE_SECONDS,
    }
    const strike=nukeStrikeRef.current
    beginChaseStrike(strike,flight,player,visibleEnemies,visibleAsteroids,visibleBubbles)
    spawnSparks(strike.startX,strike.startY,'#ffb15c',10,4,undefined,strike.startLift)
    playGameSound('rocket')
    nukesUsedRef.current += 1
    syncSnapshot()
  }, [addRipple, spawnSparks, specialPress, syncSnapshot, triggerScreenShake])

  // On a guest the screen's first control belongs to the remote Player.
  const specialPilot = useCallback((slot:number) => {
    const session=multiplayerSessionRef.current
    if(slot===1 && !sameScreenCoopRef.current)return null
    return slot===1 || (session && !session.isHost) ? remotePlayerRef.current : playerRef.current
  },[])

  const canPressSpecial = useCallback((p:Player) => {
    if (schoolRef.current && !schoolRef.current.canUseSpecial) return false
    const model=getPlayerCoreLanderCombatModel(p,progressRef.current)
    return !burstIntroRef.current && phaseRef.current==='playing' && !document.hidden && !carrierStopRef.current?.remaining &&
      !initialLaunchRef.current && stageEntryRef.current<=0 && stageClearRef.current<=0 &&
      (model==='reborns' ? rebornsReady(p) : model==='infiniteJustice' ? duelReady(p) : model==='strikeFreedom' ? freedomReady(p) : model==='epyon' && p.hp>0 && !p.specialCooldown)
  },[])

  const beginSpecial = useCallback((slot:number,source:string) => {
    const pilot=specialPilot(slot)
    if(!pilot)return
    const model=getPlayerCoreLanderCombatModel(pilot,progressRef.current)
    if(model!=='reborns' && model!=='epyon' && model!=='strikeFreedom' && model!=='infiniteJustice') {
      activateNuke(pilot)
      return
    }
    if(canPressSpecial(pilot))specialPress[slot].begin(source,performance.now())
  },[specialPilot,canPressSpecial,specialPress,activateNuke])

  const pollSpecial = useCallback((slot:number,release?:string) => {
    const press=specialPress[slot]
    if(!press.source)return
    const pilot=specialPilot(slot)
    if(!pilot || !canPressSpecial(pilot) || foregroundDialog()){
      press.cancel()
      return
    }
    const action=press.poll(performance.now(),release)
    if (action === 'hold') {
      const model = getPlayerCoreLanderCombatModel(pilot,progressRef.current)
      const charged = model==='reborns' ? rebornsReady(pilot,true) : model === 'infiniteJustice' ? duelReady(pilot,true)
        : model === 'strikeFreedom' ? freedomReady(pilot,true)
        : model === 'epyon' && !pilot.epyon?.excaliburCooldown
      if (charged) {
        playRaidCue('ready')
        if (comfort().pulse) vibratePilot('charge')
      }
    }
    if(action)activateNuke(pilot,action==='hold')
  },[specialPilot,canPressSpecial,specialPress,activateNuke])

  const clearPointer = useCallback(() => {
    const id = steeringPointerIdRef.current
    pointerTargetRef.current = null
    pointerVisualRef.current = null
    steeringPointerIdRef.current = null
    touchStick.reset()
    const root = rootRef.current
    if (id !== null && root?.hasPointerCapture(id)) root.releasePointerCapture(id)
  }, [touchStick])

  const clearTraining = useCallback(() => {
    schoolRef.current = null
    specialPress[0].cancel()
    keysRef.current.clear()
    clearPointer()
    burstIntroRef.current = null
    godBarrageRef.current = null
    nukeStrikeRef.current = null
    nukeFlashRef.current = 0
    enemiesRef.current.length = shotsRef.current.length = enemyShotsRef.current.length = powerUpsRef.current.length = 0
    recycleSparkList(sparksRef.current)
    recycleRippleList(ripplesRef.current)
    godMeleeStrikesRef.current = []
    muzzleFlashesRef.current = []
  }, [clearPointer, specialPress])

  const prepareSortie = async (
    startStage: number = 1, fullyBuffed: boolean = false, mode: RaidMode = raidModeRef.current, launchDirectly = false,
    onStarted?: () => void, training: boolean | 'trial' = false,
  ) => {
    const session = multiplayerSessionRef.current
    const sameScreen = sameScreenCoopRef.current
    // P2 chose a model in the shared-screen briefing. P1 can still change theirs.
    const guestArtwork = (key: string) => key === 'coreLander' && sameScreenGuestModel &&
      isCoreLanderModelUnlocked(progressRef.current, sameScreenGuestModel)
      ? sameScreenGuestModel : getDefaultPlayerVisualShipKey(key, progressRef.current)
    if (session && !session.isHost) return
    stopGameSounds()
    try {
      const visual = trialArtwork ?? getDefaultPlayerVisualShipKey(selectedShipRef.current.key, progressRef.current)
      const ships = shipsRef.current
      const sky = pixiBackgroundRef.current
      if (!ships || !sky) return
      const recovery = phaseRef.current === 'briefing' ? carrierStopRef.current : null
      const destination = phaseRef.current === 'briefing' ? pendingCarrierLaunchRef.current.startStage : startStage
      const stage = recovery?.targetStage ?? (mode === 'bossRush' ? practiceStart(destination) : Math.max(1, destination))
      const crew = new Set([visual])
      if (sameScreen) crew.add(guestArtwork(sameScreenGuestShipKeyRef.current))
      for (const member of session?.players ?? []) {
        const ship = getShipByKey(member.shipKey)
        crew.add(sanitizePlayerVisualShipKey(ship.key, member.visualShipKey ?? getDefaultPlayerVisualShipKey(ship.key, progressRef.current)))
      }
      const keys = crewHulls(crew)
      // The pilot can refit at the carrier. Keep the matchup through a
      // restart, but update it when they actually choose another frame.
      const host = session?.players.find(roomPlayer => roomPlayer.host)
      const pilot = recovery ? getRaidPlayerVisualShipKey(playerRef.current, progressRef.current)
        : host ? sanitizePlayerVisualShipKey(host.shipKey, host.visualShipKey ?? getDefaultPlayerVisualShipKey(host.shipKey, progressRef.current)) : visual
      if (training || mode === 'bossRush' || (mode === 'campaign' && stage > MAX_RAID_STAGE)) {
        rivalRouteRef.current = null
      } else {
        if (phaseRef.current === 'select' || phaseRef.current === 'victory' || rivalRouteRef.current?.pilot !== pilot) {
          rivalRouteRef.current = new RivalRoute(pilot, stage)
        } else if (!recovery && phaseRef.current !== 'briefing') {
          rivalRouteRef.current.retry(stage)
        }
        keys.add(rivalRouteRef.current.model)
      }
      for (const key of entryHulls(stage, mode, !!training)) keys.add(key)
      // Decode alongside context initialization. Never queue late waves ahead
      // of the opening scout, the selected pilots or their visible escorts.
      const [ready] = await Promise.all([
        rendererPreparationRef.current,
        ...[...keys].map(key => loadHull(key)),
        training ? undefined : preloadRaidAssetsForMenu(true),
        training ? undefined : preloadCarrierAssets(crew),
      ])
      if (!ready || !rootRef.current?.isConnected || ships !== shipsRef.current) return
      const tasks = [...keys].map(key => ships.prepareHull(key))
      if (!training) {
        tasks.push(ships.prepareCarrier())
        if (recovery?.boss) {
          const assist = isCoOpActive() ? null : getNormalRaidDevilAssistModel(playerRef.current, progressRef.current)
          tasks.push(prepareCarrierEncounter(ships, sky, stage, recovery.boss, assist))
        } else if (mode !== 'endless') {
          if (stage === 5 || stage === 10) tasks.push(sky.prepareTerrain())
          if (stage >= MAX_RAID_STAGE) tasks.push(sky.prepareScenery('final'))
        }
        if (selectedShipRef.current.key === 'coreLander' || (sameScreen && sameScreenGuestShipKeyRef.current === 'coreLander') ||
            session?.players.some(p => p.shipKey === 'coreLander')) ships.prepareArchangel()
      }
      await Promise.all(tasks)
      if (ships !== shipsRef.current) return
      // Keep model compilation off active flight frames. The second click
      // authorizes an already prepared launch. Online pilots stay in sync
      // with the host and use the paced loader instead.
      if (!training && !session && flightViewRef.current === 'chase' && mode !== 'bossRush' &&
          (phaseRef.current !== 'briefing' || (recovery && recovery.targetStage !== recovery.sourceStage))) {
        const active = () => ships === shipsRef.current && !!rootRef.current?.isConnected
        preparingFlightRef.current = true
        try {
          await prepareFlightHulls(ships, stage, mode, active, setFlightLoad)
          if (!active()) return
          if (mode === 'campaign' && stage === 1) await sky.prepareScenery('cruise')
          if (!active()) return
          // Refresh the selected crew last on devices with a small pool.
          for (const key of keys) await ships.prepareHull(key)
        } finally {
          preparingFlightRef.current = false
          setFlightLoad(null)
        }
      }
    } catch {
      setShipRendererError('The 3D hull could not load. Check the connection and reload.')
      return
    }
    if (!rootRef.current?.isConnected) return
    if (schoolRef.current) clearTraining()
    if (launchDirectly) {
      pendingCarrierLaunchRef.current = { startStage, fullyBuffed, mode }
      carrierStopRef.current = null
      hostileContactSeenRef.current = false
      queuedBossRef.current = null
    } else if (phaseRef.current !== 'briefing') {
      carrierStopRef.current = null
      hostileContactSeenRef.current = false
      queuedBossRef.current = null
      pendingCarrierLaunchRef.current = { startStage, fullyBuffed, mode }
      raidModeRef.current = mode
      stageRef.current = mode === 'bossRush' ? practiceStart(startStage) : Math.max(1, startStage)
      playerRef.current = getInitialPlayer(selectedShipRef.current, getDefaultPlayerVisualShipKey(selectedShipRef.current.key, progressRef.current))
      playerRef.current.sizeScale = shipSizeRef.current
      if (session?.isHost || sameScreen) {
        const wingman = getShipByKey(sameScreen ? sameScreenGuestShipKeyRef.current : session?.players.find(p => !p.host)?.shipKey, SHIP_OPTIONS[1])
        const wingmanArt = !sameScreen && session?.players.find(p => !p.host)?.visualShipKey
        remotePlayerRef.current = getInitialPlayer(wingman, wingmanArt
          ? sanitizePlayerVisualShipKey(wingman.key, wingmanArt)
          : sameScreen ? guestArtwork(wingman.key) : getDefaultPlayerVisualShipKey(wingman.key, progressRef.current))
        remotePlayerRef.current.sizeScale = sameScreen ? shipSizeRef.current : 1
      } else {
        remotePlayerRef.current = null
      }
      sceneryRunTokenRef.current = performance.now()
      carrierDeckAgeRef.current = 0
      phaseRef.current = 'briefing'
      initialLaunchRef.current = false
      stopBGM()
      startRaidBgm(stageRef.current, 'hangar')
      keysRef.current.clear()
      pointerTargetRef.current = null
      pointerVisualRef.current = null
      // The menu transition is still closed here. Rasterize the actual deck,
      // clamp atlas, cockpit and enlarged hull before revealing the hangar.
      drawFxCanvas(performance.now())
      syncSnapshot()
      onStarted?.()
      return
    }
    const stop = carrierStopRef.current
    if (stop) {
      const underway = sortieCarrier(playerRef.current.ship.key,remotePlayerRef.current?.ship.key) === 'underway'
      const stageChanged = stageRef.current !== stop.targetStage
      stageRef.current = stop.targetStage
      syncBossRushStageLevel(stop.targetStage)
      if (stageChanged) {
        waveRef.current = stop.targetStage
        journeyStageAgeRef.current = 0
        scoutCruiseRef.current = createRaidScoutCruise()
        spawnLockRef.current = 1.2
        spawnTimerRef.current = 3.2
        formationTimerRef.current = 1.8
        wingSerialRef.current = 0
        reserveSerialRef.current = 0
      }
      stageEntryRef.current = underway ? MESIAH_ENTRY_SECONDS : CARRIER_LAUNCH_SECONDS
      if (stageChanged && stop.boss !== 'devil') {
        bossTimerRef.current = (raidModeRef.current === 'campaign' ? getCampaignCruiseSeconds(stop.targetStage) : undefined) ?? BOSS_RESPAWN_SECONDS
      }
      phaseRef.current = 'playing'
      initialLaunchRef.current = true
      syncSnapshot()
      return
    }
    ;({ startStage, fullyBuffed, mode } = pendingCarrierLaunchRef.current)
    progressRef.current = loadProgress()
    shipCosmeticsCacheRef.current.clear()

    const isEndless = mode === 'endless'
    const isBossRush = mode === 'bossRush'
    const stage = isEndless ? Math.max(1, Math.floor(startStage)) : isBossRush ? practiceStart(startStage) : clamp(startStage, 1, NORMAL_RAID_DEVIL_BONUS_STAGE)
    const hostRoomPlayer = session?.players.find((roomPlayer) => roomPlayer.host)
    const guestRoomPlayer = session?.players.find((roomPlayer) => !roomPlayer.host)
    const hostShip = getShipByKey(hostRoomPlayer?.shipKey, selectedShipRef.current)
    const guestShip = getShipByKey(sameScreen ? sameScreenGuestShipKeyRef.current : guestRoomPlayer?.shipKey, SHIP_OPTIONS[1])
    const hostVisualShipKey = sanitizePlayerVisualShipKey(hostShip.key, hostRoomPlayer?.visualShipKey ?? getDefaultPlayerVisualShipKey(hostShip.key, progressRef.current))
    const guestVisualShipKey = sanitizePlayerVisualShipKey(
      guestShip.key,
      sameScreen
        ? guestArtwork(guestShip.key)
        : guestRoomPlayer?.visualShipKey ?? getDefaultPlayerVisualShipKey(guestShip.key, progressRef.current),
    )
    const localVisualShipKey = trialArtwork ?? getDefaultPlayerVisualShipKey(selectedShipRef.current.key, progressRef.current)

    if (session?.isHost) {
      selectedShipRef.current = hostShip
      setSelectedShipKey(hostShip.key)
    }

    playerRef.current = getInitialPlayer(session?.isHost ? hostShip : selectedShipRef.current, session?.isHost ? hostVisualShipKey : localVisualShipKey)
    playerRef.current.sizeScale = shipSizeRef.current
    devilAssistPlayerRef.current = null
    devilAssistMoveTargetRef.current = null
    devilAssistEntryRef.current = 0
    applyStartingStageLevel(playerRef.current, stage)
    if (session?.isHost || sameScreen) {
      remotePlayerRef.current = getInitialPlayer(guestShip, guestVisualShipKey)
      remotePlayerRef.current.sizeScale = sameScreen ? shipSizeRef.current : 1
      applyStartingStageLevel(remotePlayerRef.current, stage)
      remotePlayerRef.current.x = 58
      remotePlayerRef.current.y = 84
    }
    const coreLanderDevilBonus = isCoreLanderRaidPlayer(playerRef.current) || isCoreLanderRaidPlayer(remotePlayerRef.current)
    normalRaidDevilBonusEligibleRef.current = mode === 'campaign' && (coreLanderDevilBonus || Math.random() < NORMAL_RAID_DEVIL_BONUS_CHANCE)
    normalRaidDevilBonusTriggeredRef.current = false
    const forceLocalDevilTest = shouldForceLocalDevilBossTest(stage, mode, playerName)
    if (fullyBuffed || forceLocalDevilTest || isBossRush) {
      fullyBuffRaidPlayer(playerRef.current)
      if (remotePlayerRef.current) fullyBuffRaidPlayer(remotePlayerRef.current)
    }
    const diffCfg = DIFFICULTY_CONFIGS[raidDifficultyRef.current]
    lastHitRef.current = undefined
    scoreMultRef.current = training ? 0 : diffCfg.scoreMult
    enemyHpMultRef.current = diffCfg.enemyHpMult
    enemyDamageMultRef.current = diffCfg.damageMult
    if (diffCfg.oneHp) {
      playerRef.current.hp = 1
      playerRef.current.maxHp = 1
      if (remotePlayerRef.current) { remotePlayerRef.current.hp = 1; remotePlayerRef.current.maxHp = 1 }
    } else if (diffCfg.playerHpBonus > 0) {
      playerRef.current.hp = playerRef.current.maxHp + diffCfg.playerHpBonus
      playerRef.current.maxHp = playerRef.current.maxHp + diffCfg.playerHpBonus
      if (remotePlayerRef.current) {
        remotePlayerRef.current.hp = remotePlayerRef.current.maxHp + diffCfg.playerHpBonus
        remotePlayerRef.current.maxHp = remotePlayerRef.current.maxHp + diffCfg.playerHpBonus
      }
    }
    shotsRef.current = []
    enemyShotsRef.current = []
    enemiesRef.current = []
    asteroidsRef.current = []
    meteorsRef.current = []
    ionStrikesRef.current = []
    wrecksRef.current = []
    lastWreckVariantRef.current = -1
    powerUpsRef.current = []
    recycleSparkList(sparksRef.current)
    recycleRippleList(ripplesRef.current)
    phaseRef.current = 'playing'
    raidModeRef.current = mode
    stageRef.current = stage
    journeyStageAgeRef.current = 0
    scoutCruiseRef.current = createRaidScoutCruise()
    waveRef.current = stage
    const guidedOpening = stage === 1 && mode === 'campaign' && !session && !sameScreen
    coachOpeningRef.current = guidedOpening && !training
    firstCounterattackRef.current = false
    fleetAudio.stop()
    spawnTimerRef.current = guidedOpening ? 9 : 3.2
    formationTimerRef.current = guidedOpening ? .85 : 1.8
    wingSerialRef.current = 0
    reserveSerialRef.current = 0
    // The flyby and Astrophage use the same flight clock and end when a boss appears.
    const campaignCruise = mode === 'campaign' ? getCampaignCruiseSeconds(stage) : undefined
    bossTimerRef.current = forceLocalDevilTest ? 3.2 : isBossRush ? 2.4 : guidedOpening ? STAGE_ONE_CRUISE_SEQUENCE_END : campaignCruise ?? BOSS_RESPAWN_SECONDS
    spawnLockRef.current = 0
    powerDropCooldownRef.current = 0
    killsSincePowerRef.current = 0
    bossAlertRef.current = 0
    bossMessageRef.current = null
    bossEntranceSlamRef.current = 0
    stageClearRef.current = 0
    orbitEntryRef.current = false
    const launchCarrier = sortieCarrier(playerRef.current.ship.key,remotePlayerRef.current?.ship.key)
    const underway = launchCarrier === 'underway'
    const launchOffset = guidedOpening && launchDirectly && launchCarrier==='mesiah' ? CARRIER_IGNITION_START : 0
    stageEntryRef.current = underway ? MESIAH_ENTRY_SECONDS : CARRIER_LAUNCH_SECONDS - launchOffset
    initialLaunchRef.current = true
    if (training) {
      schoolRef.current = new FlightSchool(getPlayerCoreLanderCombatModel(playerRef.current, progressRef.current), typeof training === 'string' ? training : 'full')
      sceneryRunTokenRef.current = performance.now()
      stageEntryRef.current = 0
      initialLaunchRef.current = false
      keysRef.current.clear()
      clearPointer()
    }
    if (coachOpeningRef.current) fleetAudio.signal()
    setOpeningCue(coachOpeningRef.current ? 'departure' : null)
    if (stageEntryRef.current > 0) {
      const dock = sampleCarrierLaunch(launchOffset, landscapeRef.current, prefersRaidReducedMotion(), (viewportMetricsRef.current?.cssHeight ?? 800) < 700, underway)
      playerRef.current.x = dock.x
      playerRef.current.y = dock.y
      playerRef.current.invuln = Math.max(playerRef.current.invuln, stageEntryRef.current + 0.35)
      if (remotePlayerRef.current) {
        remotePlayerRef.current.x = dock.x + 12
        remotePlayerRef.current.y = dock.y + 3
        remotePlayerRef.current.invuln = Math.max(remotePlayerRef.current.invuln, stageEntryRef.current + 0.35)
      }
    }
    pendingNextStageRef.current = null
    asteroidClusterTimerRef.current = isBossRush ? 999 : stage >= 2 ? 30 + Math.random() * 24 : getAsteroidClusterInterval()
    asteroidApproachRef.current.length = 0
    asteroidSpawnDelayRef.current = 0
    asteroidWarningRef.current = 0
    randomEventsRef.current.length = 0
    localDerelictWreckTestTriggeredRef.current = false
    randomEventTimerRef.current = isBossRush || guidedOpening ? 999 : shouldForceLocalDerelictWreckTest(stage, mode) ? 0.2 : 20 + Math.random() * 18
    lastRandomEventKindRef.current = null
    blackHoleSeenRef.current = false
    if (!playerRef.current.epyon) playerRef.current.specialCooldown = 0
    if (remotePlayerRef.current && !remotePlayerRef.current.epyon) remotePlayerRef.current.specialCooldown = 0
    nukeFlashRef.current = 0
    burstIntroRef.current = null
    nukeStrikeRef.current = null
    nukeBlastOriginRef.current = { x: 50, y: 46 }
    godBarrageRef.current = null
    godMeleeStrikesRef.current = []
    muzzleFlashesRef.current = []
    nearMissCooldownRef.current = 0
    specialWasCoolingRef.current = false
    leaderboardSubmittedRef.current = false
    runStartTimeRef.current = performance.now()
    runReportedRef.current = false
    sortie.reset()
    enemiesDestroyedRef.current = 0
    bossesDefeatedRef.current = 0
    devilBossEncounteredRef.current = false
    devilBossDefeatedRef.current = false
    devilBossNextEligibleStageRef.current = stage
    pickupsCollectedRef.current = 0
    nukesUsedRef.current = 0
    remotePointerTargetRef.current = null
    remotePointerVisualRef.current = null
    remoteKeysRef.current = new Set()
    resetGuestPredictionState()
    victoryPendingRef.current = false
    victoryBlackoutRef.current = 0
    // Do NOT reset multiplayerStateSeqRef here � the guest rejects packets with seq <= its last seen.
    // Keeping seq monotonically increasing ensures the guest accepts the first post-restart packet.
    multiplayerLastAppliedSeqRef.current = 0
    multiplayerLastSnapshotApplyRef.current = 0
    multiplayerLastHostStateRef.current = null
    multiplayerLastHostPacketTimeRef.current = 0
    multiplayerHostVisualVelocityRef.current = { x: 0, y: 0 }
    multiplayerLastHeartbeatRef.current = 0
    multiplayerHeartbeatSentAtRef.current = 0
    multiplayerLastConnectionCheckRef.current = 0
    multiplayerRttRef.current = null
    remoteChargeRef.current=0
    multiplayerLastGuestInputAtRef.current = 0
    multiplayerConnectionQualityRef.current = 'good'
    setMultiplayerConnection({ quality: 'good', label: 'Link good', rtt: null })
    multiplayerHandledRemoteNukeRef.current = 0
    multiplayerRemoteNukeRef.current = 0
    highScoreRef.current = getHighScore()
    unlockedStageRef.current = getUnlockedStage()
    stopBGM()
    startRaidBgm(stageRef.current, training ? 'cruise' : 'hangar')
    syncSnapshot()
    onStarted?.()
  }
  const resetGame = useCarrierLaunchRequest(phaseRef, prepareSortie)
  useEffect(() => {
    if (!hangarTrial) return
    // A trial already entered through the Hangar doors. A second door
    // request can be ignored while the screen transition is finishing.
    const id = window.setTimeout(() => void prepareSortie(1, false, 'campaign', true, undefined, 'trial'), 0)
    return () => window.clearTimeout(id)
  }, [hangarTrial])

  useEffect(() => {
    const session = multiplayerSessionRef.current
    if (!session || multiplayerStartedRef.current) return

    multiplayerStartedRef.current = true
    if (session.isHost) {
      const hostShip = getShipByKey(session.players.find((roomPlayer) => roomPlayer.host)?.shipKey)
      selectedShipRef.current = hostShip
      setSelectedShipKey(hostShip.key)
      resetGame(1)
    } else {
      multiplayerLastAppliedSeqRef.current = 0
      multiplayerLastSnapshotApplyRef.current = 0
      multiplayerLastHostStateRef.current = null
      multiplayerLastHostPacketTimeRef.current = 0
      multiplayerHostVisualVelocityRef.current = { x: 0, y: 0 }
      multiplayerLastHeartbeatRef.current = 0
      multiplayerHeartbeatSentAtRef.current = 0
      multiplayerLastConnectionCheckRef.current = 0
      multiplayerRttRef.current = null
      multiplayerLastGuestInputAtRef.current = 0
      multiplayerConnectionQualityRef.current = 'good'
      setMultiplayerConnection({ quality: 'good', label: 'Link good', rtt: null })
      resetGuestPredictionState()
      // Asset readiness is local; the host alone advances the match phase.
      stopBGM()
    }
  }, [multiplayerSession, resetGame, resetGuestPredictionState])

  const spawnDevilEncounterAssist = useCallback((entryMode: 'stageEntry' | 'directEntry' = 'stageEntry') => {
    const isNormalBonusDevil = raidModeRef.current === 'campaign' && stageRef.current === NORMAL_RAID_DEVIL_BONUS_STAGE
    const isEndlessDevil = raidModeRef.current === 'endless'
    if (coOpRunRef.current || (!isNormalBonusDevil && !isEndlessDevil)) {
      devilAssistPlayerRef.current = null
      devilAssistMoveTargetRef.current = null
      devilAssistEntryRef.current = 0
      return
    }
    const model = getNormalRaidDevilAssistModel(playerRef.current, progressRef.current)
    if (!model) {
      devilAssistPlayerRef.current = null
      devilAssistMoveTargetRef.current = null
      devilAssistEntryRef.current = 0
      return
    }
    const assist = getInitialPlayer(getShipByKey('coreLander', selectedShipRef.current), model)
    assist.x = model === 'spiegel' ? 62 : 38
    assist.y = HEIGHT + 14
    assist.rank = Math.max(3, Math.round(playerRef.current.rank * 0.34))
    assist.invuln = STAGE_ENTRY_SECONDS + 1.25
    assist.specialCooldown = 999
    assist.fireCooldown = 0.35
    assist.engineBoost = 1.15
    assist.godMeleeChainX = assist.x
    assist.godMeleeChainY = assist.y
    devilAssistPlayerRef.current = assist
    devilAssistMoveTargetRef.current = { x: assist.x, y: 84 }
    devilAssistEntryRef.current = entryMode === 'directEntry' ? STAGE_ENTRY_SECONDS : 0
  }, [])

  const openBriefing = () => resetGame(1, false, 'campaign')
  const startTraining = () => {
    setLaunchMenu(null)
    resetGame(1, false, 'campaign', true, undefined, true)
  }
  const startTestFlight = () => {
    if (isCoOpActive()) return
    resetGame(1, false, 'campaign', true, undefined, 'trial')
  }
  const skipTraining = () => {
    rememberTutorial('skipped')
    setLaunchMenu(null)
    openBriefing()
  }

  const chooseShip = useCallback((ship: ShipOption) => {
    const session = multiplayerSessionRef.current
    if (session && !session.isHost) return
    if (ship.key === 'mesiah' && !hasProgressionUnlockOverride() && !hasClearedRaidInProgress(progressRef.current)) return
    if (ship.key === 'coreLander' && !isCoreLanderUnlocked(progressRef.current)) return
    selectedShipRef.current = ship
    setSelectedShipKey(ship.key)
    playerRef.current = getInitialPlayer(ship, getDefaultPlayerVisualShipKey(ship.key, progressRef.current))
    playerRef.current.sizeScale = shipSizeRef.current
    playGameSound('select')
    syncSnapshot()
  }, [syncSnapshot])

  const chooseGundam = (model: CoreLanderModel) => {
    const progress = loadProgress()
    if (!isCoreLanderUnlocked(progress) || !isCoreLanderModelUnlocked(progress, model) || multiplayerSessionRef.current) return
    if (phaseRef.current === 'select') {
      progressRef.current = setCoreLanderModel(model)
      chooseShip(getShipByKey('coreLander'))
      setPickingGundam(false)
      setLaunchMenu(null)
      return
    }
    const pilot = playerRef.current
    if (phaseRef.current !== 'briefing' || pilot.ship.key !== 'coreLander' || !carrierStopRef.current || carrierStopRef.current.debrief) return
    if (pilot.visualShipKey === model) { setPickingGundam(false); return }
    changeAtDock(async () => {
      try {
        await loadHull(model)
        await shipsRef.current?.prepareHull(model)
      } catch {
        setShipRendererError('The 3D hull could not load. Check the connection and reload.')
        setPickingGundam(false)
        return
      }
      if (!rootRef.current?.isConnected || phaseRef.current !== 'briefing' || playerRef.current !== pilot) return
      progressRef.current = setCoreLanderModel(model)
      refitDockedGundam(pilot, model)
      specialPress[0].cancel()
      setPickingGundam(false)
      playGameSound('select')
      syncSnapshot()
    })
  }

  const pauseFlight = useCallback(() => {
    const session = multiplayerSessionRef.current
    if (session && !session.isHost) return
    if (phaseRef.current !== 'playing') return
    phaseRef.current = 'paused'
    specialPress[0].cancel()
    specialPress[1].cancel()
    stopBossAttackAudio()
    stopRaidBgm()
    syncSnapshot()
  }, [specialPress,syncSnapshot])
  const pauseGame = useDoorCallback(pauseFlight)

  const resumeGame = useDoorCallback(() => {
    const session = multiplayerSessionRef.current
    if (session && !session.isHost) return
    if (phaseRef.current !== 'paused' || schoolRef.current?.complete) return
    phaseRef.current = 'playing'
    lastTimeRef.current = performance.now()
    const activeBoss = enemiesRef.current.find((enemy) => enemy.isBoss) ?? null
    const carrierScene = initialLaunchRef.current || Boolean(carrierStopRef.current?.remaining)
    startRaidBgm(stageRef.current, carrierScene ? 'hangar' : activeBoss ? 'boss'
      : activeRival(enemiesRef.current) ? 'rival' : enemiesRef.current.length > 0 ? 'combat' : 'cruise', activeBoss?.bossKind ?? null)
    syncSnapshot()
  })

  const pushShot = useCallback((shot: Omit<Shot, 'id'>) => {
    // In capture mode (local prediction), redirect to the capture buffer instead of the shared shot list
    const target = fireCaptureRef.current ?? shotsRef.current
    const scale = missileLaunchScale(shot.kind)
    target.push({ ...shot, vx: shot.vx * scale, vy: shot.vy * scale, id: shotId++ })
  }, [])

  const emitCommandBossShot = useCallback((shot: Omit<Shot, 'id'>) => {
    enemyShotsRef.current.push({ ...shot, id: shotId++ })
  }, [])

  const firePlayer = useCallback((sourcePlayer = playerRef.current) => {
    const player = sourcePlayer
    const pilotFlight=player===remotePlayerRef.current ? wingFlight : flight
    if (isGodGundamBarragePilot(player, progressRef.current) && (player.godMeleeCloak ?? 0) > 0) return
    const stacks = player.weapons
    let totalStacks = 0
    for (const key of WEAPON_KEYS) totalStacks += stacks[key]
    const shipKey = player.ship.key
    const coreLanderBurning = isCoreLanderBurning(player)
    const coreLanderCombatModel = getPlayerCoreLanderCombatModel(player, progressRef.current)
    const coreLanderFireInterval = getCoreLanderFireInterval(player)
    const isWhiteMesiah = shipKey === 'mesiah' && getRaidShipBaseVisualKey(getRaidPlayerVisualShipKey(player, progressRef.current)) === 'mesiahWhite'
    const canFireMain = player.fireCooldown <= 0
    const canFireMesiahDrones = shipKey === 'mesiah' && player.hp > 0 && player.mesiahDroneFireCooldown <= 0
    const followUp = !canFireMain && coreLanderCombatModel === 'godGundam' ? nextCoreRound(player) : undefined
    if (!canFireMain && !canFireMesiahDrones && !followUp && coreLanderCombatModel !== 'epyon') return

    const useCoOpAltitude = isCoOpActive() && flight.enabled
    const pushPilotShot=(shot:Omit<Shot,'id'>)=>{
      if (useCoOpAltitude && !shot.chasePath) {
        if (pilotFlight.steering) pilotFlight.writeShotPath(shot,player)
        else shot.chasePath=[0,0]
      }
      pushShot(shot)
    }
    const baseDamage = getPlayerBaseAttack(player) + (coreLanderCombatModel ? getGodGundamStageAttackBonus(stageRef.current) : 0)
    const isArk = shipKey === 'dreadnought'
    const viewport = viewportMetricsRef.current
    const isSmallViewport = Boolean(viewport && viewport.cssWidth < 640)
    const ownPilot = player === (fireCaptureRef.current ? remotePlayerRef.current : playerRef.current)
    const pilotColor = player === devilAssistPlayerRef.current ? '#facc15' : ownPilot ? PLAYER_COLOR : ALLY_PLAYER_COLOR
    const bank = shipKey === 'coreLander' ? 0 : getRaidPlayerFlightBank(pilotColor, player.x)
    const reducedFlightMotion = coreLanderCombatModel !== 'epyon' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const firingPose = canFireMain && viewport && !coreLanderCombatModel && (bank !== 0 || shipKey === 'xwing')
      ? getRaidBankingFrame(getRaidPlayerVisualShipKey(player, progressRef.current), bank, landscapeRef.current, reducedFlightMotion)
      : null
    const muzzleTime = canFireMain || followUp ? performance.now() : 0
    const pushMainShot = (shot: Omit<Shot, 'id'>) => {
      if (shot.kind === 'rocket' || shot.kind === 'homing') player.bayCycle = .38
      if (coreLanderCombatModel && viewport && !pilotFlight.chase && (shot.railSide || shot.kind==='coreBlast' || shot.kind==='spiegelKunai')) {
        const origin=shipsRef.current?.mechReleaseOffset(pilotColor,coreLanderCombatModel,shot.railSide,shot.gnPort)
        if (origin) {
          shot.x=player.x+origin.x*WIDTH/viewport.cssWidth
          shot.y=player.y+origin.y*HEIGHT/viewport.cssHeight
        }
      }
      // Keep shots from the spread rifles close to the aiming lane on narrow screens.
      if (shot.railSide && !pilotFlight.chase && !shot.vx) {
        const dx=player.x-shot.x
        shot.vx = shot.kind==='freedomRay' ? clamp(dx*3.3,-48,48) : clamp(dx*2.2,-10,10)
      }
      pilotFlight.launch(shot,player)
      if(shot.gnLock!==undefined){
        const lock=enemiesRef.current.find(e=>e.id===shot.gnLock)
        if(lock && lock.y<shot.y-2){
          const range=shot.y-lock.y
          shot.vx=clamp((lock.x-shot.x)*-shot.vy/range,-92,92)
          if(pilotFlight.steering){
            const z=pilotFlight.pilotLift(player)
            const slope=(z-pilotFlight.enemyLift(lock))/range
            shot.chasePath=[z-slope*shot.y,slope]
          }
        }
        delete shot.gnLock
      }
      if (!pilotFlight.chase && shot.kind!=='epyonSlash') {
        recordRaidMuzzleFlash(muzzleFlashesRef.current, player, shot, muzzleTime, viewport?.cssWidth ?? WIDTH, viewport?.cssHeight ?? HEIGHT)
      }
      pushPilotShot(shot)
    }
    const emitMainShot = (canFireMain || followUp) && viewport
      ? createRaidMainShotEmitter(pushMainShot, player, shipKey, Boolean(coreLanderCombatModel),
        viewport.cssWidth, viewport.cssHeight, firingPose || reducedFlightMotion ? 0 : bank, landscapeRef.current,
        player.sizeScale, coreLanderCombatModel, firingPose?.wing)
      : pushMainShot
    if(coreLanderCombatModel==='reborns'){
      if(fireReborns(player,baseDamage,enemiesRef.current,pushMainShot))
        playGameSound('laser',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
      return
    }
    if (coreLanderCombatModel === 'infiniteJustice' || coreLanderCombatModel === 'ooRaiser') {
      const cue=fireDuel(player,baseDamage,pilotFlight,enemiesRef.current,pushMainShot)
      if(cue==='laser')playGameSound('laser',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
      return
    }
    if (coreLanderCombatModel === 'strikeFreedom') {
      if (!fireFreedomRifles(player,baseDamage,pushMainShot)) return
      player.fireCooldown=coreLanderFireInterval
      playGameSound('laser',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
      return
    }
    if (coreLanderCombatModel === 'epyon') {
      const held=ownPilot ? specialPress[0].fraction(performance.now())
        : player!==remotePlayerRef.current ? 0
        : sameScreenCoopRef.current ? specialPress[1].fraction(performance.now()) : remoteChargeRef.current
      const cue = fireEpyon(player,enemiesRef.current,pilotFlight,baseDamage,shot=>{
        if (shot.kind==='epyonLash') pushPilotShot(shot)
        else pushMainShot(shot)
      },held)
      if (cue==='whip') playRaidCue('heavy',raidStereoPan(player.x,player.y,landscapeRef.current))
      else if (cue) playGameSound('laser',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
      return
    }
    if (coreLanderCombatModel === 'wingGundam') {
      if (wingFiring(player.wingBeam)) return
      const damage = Math.round(Math.ceil((baseDamage + 9) / 4) * 1.2)
      fireWingRifles(player, damage, emitMainShot)
      player.fireCooldown = coreLanderFireInterval
      playGameSound('laser', raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
      return
    }
    if (followUp) {
      emitMainShot(followUp)
      playGameSound('laser',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
      return
    }
    const defaultScoutOffset = pilotFlight.steering ? 7.4 : isArk
      ? (isSmallViewport ? 14 : 7.4)
      : (isSmallViewport ? 12 : 5.6)
    const scoutScale = isArk ? 0.9 : 0.86
    const optionSupportStacks = getOptionSupportStacks(player)
    const emitters: Array<{ x: number; y: number; scale: number; main: boolean; attackShipKey?: string; baseOnly?: boolean; target?: Enemy | null; laserOnly?: boolean }> = []

    if (canFireMain) {
      emitters.push({ x: player.x, y: player.y, scale: 1, main: true })
      if (isArk) {
        emitters.push(
          { x: clamp(player.x - defaultScoutOffset, 4, 96), y: player.y + 1.8, scale: scoutScale, main: false, attackShipKey: 'rocket' },
          { x: clamp(player.x + defaultScoutOffset, 4, 96), y: player.y + 1.8, scale: scoutScale, main: false, attackShipKey: 'rocket' },
        )
        if (optionSupportStacks > 0) {
          for (const scout of normalizeMesiahScoutDrones(player)) {
            if (!scout.active || !scout.canFire || scout.stack >= optionSupportStacks) continue
            emitters.push({ x: scout.x, y: scout.y, scale: 0.54, main: false, attackShipKey: 'spaceEt', baseOnly: true })
          }
        }
      } else if (optionSupportStacks > 0) {
        if (shipKey === 'mesiah') {
          for (const scout of normalizeMesiahScoutDrones(player)) {
            if (!scout.active || !scout.canFire || scout.stack >= optionSupportStacks) continue
            const target = scout.targetId === null
              ? null
              : enemiesRef.current.find((enemy) => enemy.id === scout.targetId && enemy.hp > 0) ?? null
            if (scout.targetId !== null && !target) continue
            emitters.push({
              x: scout.x,
              y: scout.y,
              scale: 0.72,
              main: false,
              attackShipKey: 'fast',
              laserOnly: true,
              target,
            })
          }
        } else {
          for (const scout of normalizeMesiahScoutDrones(player)) {
            if (!scout.active || !scout.canFire || scout.stack >= optionSupportStacks) continue
            emitters.push({ x: scout.x, y: scout.y, scale: scoutScale, main: false })
          }
        }
      }
    }
    if (canFireMesiahDrones) {
      for (const drone of normalizeMesiahDrones(player)) {
        if (!drone.active || !drone.canFire || drone.targetId === null) continue
        const target = enemiesRef.current.find((enemy) => enemy.id === drone.targetId && enemy.hp > 0 && enemy.y > -8) ?? null
        if (!target) continue
        emitters.push({
          x: drone.x,
          y: drone.y,
          scale: 0.72,
          main: false,
          attackShipKey: isWhiteMesiah ? 'mesiahDroneSpaceJet' : 'mesiahDrone',
          baseOnly: true,
          target,
        })
      }
    }
    const firingWeapons = { ...EMPTY_WEAPON_FLAGS }
    for (const key of WEAPON_KEYS) {
      firingWeapons[key] = stacks[key] > 0 && player.weaponCooldowns[key] <= 0
    }

    let mesiahDroneFired = false
    let mesiahRocketsFired = false
    const canFireMesiahRockets = shipKey === 'mesiah' && player.mesiahRocketCooldown <= 0
    const fireBlackCometPulse = (emitter: { x: number; y: number; scale: number }, aim: Vec, emitShot: typeof pushShot, radiusScale = 1) => {
      const mag = Math.sqrt((aim.x) * (aim.x) + (aim.y) * (aim.y)) || 1
      emitShot({
        x: emitter.x,
        y: emitter.y - 3.6,
        vx: (aim.x / mag) * 108,
        vy: (aim.y / mag) * 108,
        damage: Math.ceil((baseDamage + 3) * emitter.scale),
        kind: 'pulse',
        radius: 1.8 * radiusScale * emitter.scale,
      })
    }

    const fireHomingPair = (
      emitter: { x: number; y: number; scale: number },
      emitShot: typeof pushShot,
      {
        mountOffset = 5.4, mountY = -1.8,
        launchSpeedX = 28, launchSpeedY = 46, speedStep = 4,
        damageBonus = 4, radius = 2.1, turn = 5.2,
      } = {},
    ) => {
      const damage = Math.ceil((baseDamage + damageBonus) * emitter.scale)
      emitShot({ x: emitter.x - mountOffset, y: emitter.y + mountY, vx: -launchSpeedX, vy: -launchSpeedY, damage, kind: 'homing', radius, turn })
      emitShot({ x: emitter.x + mountOffset, y: emitter.y + mountY, vx: launchSpeedX + speedStep, vy: -launchSpeedY - speedStep, damage, kind: 'homing', radius, turn })
    }

    emitters.forEach((emitter) => {
      const emitShot = emitter.main ? emitMainShot : pushPilotShot
      const damage = Math.max(1, Math.ceil(baseDamage * emitter.scale))
      const attackShipKey = emitter.attackShipKey ?? (isArk && !emitter.main ? 'rocket' : shipKey)
      const activeWeapons = emitter.laserOnly
        ? { ...EMPTY_WEAPON_FLAGS, laser: firingWeapons.laser }
        : emitter.baseOnly ? EMPTY_WEAPON_FLAGS : firingWeapons

      // -- MESIAH DRONE: detached Space Jet support fire for white Mesiah --
      if (attackShipKey === 'mesiahDroneSpaceJet') {
        const aim = emitter.target ? getMesiahEscortAim(emitter, emitter.target) : null
        if (!aim) return
        emitShot({
          x: emitter.x,
          y: emitter.y - 3.6,
          vx: aim.x * 158,
          vy: aim.y * 158,
          damage: Math.ceil((baseDamage + 1) * emitter.scale),
          kind: 'needle' as any,
          radius: 0.82 * emitter.scale,
        })
        mesiahDroneFired = true
      }

      // -- MESIAH DRONE: detached Black Comet support fire --
      else if (attackShipKey === 'mesiahDrone') {
        const aim = emitter.target ? getMesiahEscortAim(emitter, emitter.target) : null
        if (!aim) return
        fireBlackCometPulse(emitter, aim, emitShot, 0.58)
        mesiahDroneFired = true
      } else if (attackShipKey === 'rocket') {
        fireBlackCometPulse(emitter, { x: 0, y: -1 }, emitShot)
        if (activeWeapons.spread) {
          const fan = stacks.spread >= 2 ? [-34, -18, 18, 34] : [-24, 24]
          fan.forEach((vx) => emitShot({ x: emitter.x, y: emitter.y - 2.8, vx, vy: -86, damage, kind: 'spread', radius: 1.35 }))
        }
        if (activeWeapons.laser) {
          const side = stacks.laser >= 2 ? 1.6 : 0
          emitShot({ x: emitter.x - side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2 + stacks.laser) * emitter.scale), kind: 'laser', radius: 1.85, pierce: 1 + stacks.laser })
          if (stacks.laser >= 3) {
            emitShot({ x: emitter.x + side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2) * emitter.scale), kind: 'laser', radius: 1.65, pierce: 2 })
          }
        }
        if (activeWeapons.scatter) {
          const count = Math.min(8, 2 + stacks.scatter * 2)
          for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.18
            emitShot({ x: emitter.x, y: emitter.y - 1.5, vx: Math.cos(angle) * 82, vy: Math.sin(angle) * 82, damage, kind: 'scatter', radius: 1.2 })
          }
        }
        if (activeWeapons.rocket) {
          const offsets = stacks.rocket >= 2 ? [-4.2, 4.2] : [0]
          offsets.forEach((offset) => {
            emitShot({ x: emitter.x + offset, y: emitter.y - 1, vx: offset * 1.7, vy: -72, damage: Math.ceil((baseDamage + 4 + stacks.rocket) * emitter.scale), kind: 'rocket', radius: 2.2 })
          })
        }
        if (emitter.main && activeWeapons.homing) fireHomingPair(emitter, emitShot)
      }

      // -- RED WRAITH: rapid twin needle streams --
      else if (attackShipKey === 'fast') {
        const aim = emitter.target ? getMesiahEscortAim(emitter, emitter.target) : { x: 0, y: -1 }
        if (!aim) return
        emitShot({ x: emitter.x - 1.2, y: emitter.y - 3, vx: aim.x * 110 - 3, vy: aim.y * 110, damage, kind: 'needle' as any, radius: 1.1 })
        emitShot({ x: emitter.x + 1.2, y: emitter.y - 3, vx: aim.x * 110 + 3, vy: aim.y * 110, damage, kind: 'needle' as any, radius: 1.1 })
        if (activeWeapons.spread) {
          const fan = stacks.spread >= 2 ? [-34, -18, 18, 34] : [-24, 24]
          fan.forEach((vx) => emitShot({ x: emitter.x, y: emitter.y - 2.8, vx, vy: -86, damage, kind: 'spread', radius: 1.35 }))
        }
        if (activeWeapons.laser) {
          const side = stacks.laser >= 2 ? 1.6 : 0
          emitShot({ x: emitter.x - side, y: emitter.y - 5, vx: aim.x * 132, vy: aim.y * 132, damage: Math.ceil((baseDamage + 2 + stacks.laser) * emitter.scale), kind: 'laser', radius: 1.85, pierce: 1 + stacks.laser })
          if (stacks.laser >= 3) {
            emitShot({ x: emitter.x + side, y: emitter.y - 5, vx: aim.x * 132, vy: aim.y * 132, damage: Math.ceil((baseDamage + 2) * emitter.scale), kind: 'laser', radius: 1.65, pierce: 2 })
          }
        }
        if (activeWeapons.scatter) {
          const count = Math.min(8, 2 + stacks.scatter * 2)
          for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.18
            emitShot({ x: emitter.x, y: emitter.y - 1.5, vx: Math.cos(angle) * 82, vy: Math.sin(angle) * 82, damage, kind: 'scatter', radius: 1.2 })
          }
        }
        if (activeWeapons.rocket) {
          const offsets = stacks.rocket >= 2 ? [-4.2, 4.2] : [0]
          offsets.forEach((offset) => {
            emitShot({ x: emitter.x + offset, y: emitter.y - 1, vx: offset * 1.7, vy: -72, damage: Math.ceil((baseDamage + 4 + stacks.rocket) * emitter.scale), kind: 'rocket', radius: 2.2 })
          })
        }
        if (emitter.main && activeWeapons.homing) fireHomingPair(emitter, emitShot)
      }

      // -- MESIAH: Red Wraith stream plus default rocket pair --
      else if (attackShipKey === 'mesiah') {
        const boostedDamage = Math.ceil((baseDamage + 2) * emitter.scale)
        emitShot({ x: emitter.x - 1.45, y: emitter.y - 3.4, vx: -3, vy: -116, damage: boostedDamage, kind: 'needle' as any, radius: 1.12 })
        emitShot({ x: emitter.x + 1.45, y: emitter.y - 3.4, vx: 3, vy: -116, damage: boostedDamage, kind: 'needle' as any, radius: 1.12 })
        if (canFireMesiahRockets) {
          ;[-4.6, 4.6].forEach((offset) => {
            emitShot({ x: emitter.x + offset, y: emitter.y - 1.2, vx: offset * 1.35, vy: -76, damage: Math.ceil((baseDamage + 7) * emitter.scale), kind: 'rocket', radius: 2.35 })
          })
          mesiahRocketsFired = true
        }
        if (activeWeapons.spread) {
          const fan = stacks.spread >= 2 ? [-34, -18, 18, 34] : [-24, 24]
          fan.forEach((vx) => emitShot({ x: emitter.x, y: emitter.y - 2.8, vx, vy: -86, damage: boostedDamage, kind: 'spread', radius: 1.35 }))
        }
        if (activeWeapons.laser) {
          const side = stacks.laser >= 2 ? 1.6 : 0
          emitShot({ x: emitter.x - side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 4 + stacks.laser) * emitter.scale), kind: 'laser', radius: 1.85, pierce: 1 + stacks.laser })
        }
        if (activeWeapons.scatter) {
          const count = Math.min(8, 2 + stacks.scatter * 2)
          for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.18
            emitShot({ x: emitter.x, y: emitter.y - 1.5, vx: Math.cos(angle) * 82, vy: Math.sin(angle) * 82, damage: boostedDamage, kind: 'scatter', radius: 1.2 })
          }
        }
        if (activeWeapons.rocket) {
          const offsets = stacks.rocket >= 2 ? [-6.2, -3.2, 3.2, 6.2] : [-5.2, 5.2]
          offsets.forEach((offset) => {
            emitShot({ x: emitter.x + offset, y: emitter.y - 1, vx: offset * 1.5, vy: -74, damage: Math.ceil((baseDamage + 8 + stacks.rocket) * emitter.scale), kind: 'rocket', radius: 2.35 })
          })
        }
        if (emitter.main && activeWeapons.homing) fireHomingPair(emitter, emitShot, { damageBonus: 5, turn: 5.6 })
      }

      else if (attackShipKey === 'coreLander') {
        if (coreLanderCombatModel === 'spiegel') {
          throwKunai(emitter, emitter.scale,
            Math.max(1, Math.ceil((baseDamage + 4) * emitter.scale * SPIEGEL_KUNAI_DAMAGE_MULTIPLIER)),
            coreLanderBurning, emitShot)
        } else if (emitter.main && coreLanderCombatModel === 'godGundam') {
          emitShot(startCoreVolley(player, coreLanderFireInterval, Math.ceil(baseDamage + 9), coreLanderBurning))
        } else {
          emitShot({
            x: emitter.x,
            y: emitter.y - 4.8,
            vx: 0,
            vy: -82,
            damage: Math.ceil((baseDamage + 9) * emitter.scale),
            kind: 'coreBlast',
            radius: coreLanderBurning ? 3.05 : 2.8,
            burning: coreLanderBurning,
          })
        }
        if (activeWeapons.spread) {
          const fan = stacks.spread >= 2 ? [-30, -16, 16, 30] : [-22, 22]
          fan.forEach((vx) => emitShot({ x: emitter.x, y: emitter.y - 3.2, vx, vy: -88, damage, kind: 'spread', radius: 1.28 }))
        }
        if (activeWeapons.laser) {
          const side = stacks.laser >= 2 ? 1.8 : 0
          emitShot({ x: emitter.x - side, y: emitter.y - 5.4, vx: 0, vy: -134, damage: Math.ceil((baseDamage + 3 + stacks.laser) * emitter.scale), kind: 'laser', radius: 1.9, pierce: 1 + stacks.laser })
          if (stacks.laser >= 3) {
            emitShot({ x: emitter.x + side, y: emitter.y - 5.4, vx: 0, vy: -134, damage: Math.ceil((baseDamage + 3) * emitter.scale), kind: 'laser', radius: 1.7, pierce: 2 })
          }
        }
        if (activeWeapons.scatter) {
          const count = Math.min(8, 2 + stacks.scatter * 2)
          for (let i = 0; i < count; i += 1) {
            const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.16
            emitShot({ x: emitter.x, y: emitter.y - 2.2, vx: Math.cos(angle) * 84, vy: Math.sin(angle) * 84, damage, kind: 'scatter', radius: 1.18 })
          }
        }
        if (activeWeapons.rocket) {
          const offsets = stacks.rocket >= 2 ? [-5.6, 5.6] : [0]
          offsets.forEach((offset) => {
            emitShot({ x: emitter.x + offset, y: emitter.y - 1.6, vx: offset * 1.35, vy: -76, damage: Math.ceil((baseDamage + 5 + stacks.rocket) * emitter.scale), kind: 'rocket', radius: 2.18 })
          })
        }
        if (emitter.main && activeWeapons.homing) fireHomingPair(emitter, emitShot, { mountOffset: 5.2, mountY: -2, launchSpeedX: 26, launchSpeedY: 48, radius: 2.05, turn: 5.4 })
      }

      else if (attackShipKey === 'gatling') {
        const target = emitter.target
        const aim = target ? { x: target.x - emitter.x, y: target.y - emitter.y } : { x: 0, y: -1 }
        const mag = Math.sqrt((aim.x) * (aim.x) + (aim.y) * (aim.y)) || 1
        const shotVx = (aim.x / mag) * 112
        const shotVy = (aim.y / mag) * 112
        const perpX = -(aim.y / mag) * 3.2 * emitter.scale
        const perpY = (aim.x / mag) * 3.2 * emitter.scale
        emitShot({ x: emitter.x + perpX, y: emitter.y + perpY - 1.8, vx: shotVx - 2 * emitter.scale, vy: shotVy, damage, kind: 'pulse', radius: 1.25 * emitter.scale })
        emitShot({ x: emitter.x - perpX, y: emitter.y - perpY - 1.8, vx: shotVx + 2 * emitter.scale, vy: shotVy, damage, kind: 'pulse', radius: 1.25 * emitter.scale })
        if (activeWeapons.spread) {
          const fan = stacks.spread >= 2 ? [-34, -18, 18, 34] : [-24, 24]
          fan.forEach((vx) => emitShot({ x: emitter.x, y: emitter.y - 2.8, vx, vy: -86, damage, kind: 'spread', radius: 1.35 }))
        }
        if (activeWeapons.laser) {
          const side = stacks.laser >= 2 ? 1.6 : 0
          emitShot({ x: emitter.x - side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2 + stacks.laser) * emitter.scale), kind: 'laser', radius: 1.85, pierce: 1 + stacks.laser })
          if (stacks.laser >= 3) {
            emitShot({ x: emitter.x + side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2) * emitter.scale), kind: 'laser', radius: 1.65, pierce: 2 })
          }
        }
        if (activeWeapons.scatter) {
          const count = Math.min(8, 2 + stacks.scatter * 2)
          for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.18
            emitShot({ x: emitter.x, y: emitter.y - 1.5, vx: Math.cos(angle) * 82, vy: Math.sin(angle) * 82, damage, kind: 'scatter', radius: 1.2 })
          }
        }
        if (activeWeapons.rocket) {
          const offsets = stacks.rocket >= 2 ? [-4.2, 4.2] : [0]
          offsets.forEach((offset) => {
            emitShot({ x: emitter.x + offset, y: emitter.y - 1, vx: offset * 1.7, vy: -72, damage: Math.ceil((baseDamage + 4 + stacks.rocket) * emitter.scale), kind: 'rocket', radius: 2.2 })
          })
        }
        if (emitter.main && activeWeapons.homing) fireHomingPair(emitter, emitShot)
      }

      // -- NIGHT LANCE: single thick slow piercing laser ray --
      else if (attackShipKey === 'laser') {
        emitShot({
          x: emitter.x,
          y: emitter.y - 4,
          vx: 0,
          vy: -95, // was -55, now actually reaches enemies
          damage: Math.ceil((baseDamage + 10 + stacks.laser * 3) * emitter.scale),
          kind: 'laser',
          radius: 7.5,
          pierce: 6, // was 4
        })
        // Night Lance's signature pair gains damage from the homing pickup.
        if (emitter.main) fireHomingPair(emitter, emitShot, { damageBonus: stacks.homing > 0 ? 4 : 3 })
        if (activeWeapons.spread) {
          const fan = stacks.spread >= 2 ? [-34, -18, 18, 34] : [-24, 24]
          fan.forEach((vx) => emitShot({ x: emitter.x, y: emitter.y - 2.8, vx, vy: -86, damage, kind: 'spread', radius: 1.35 }))
        }
        if (activeWeapons.laser) {
          const side = stacks.laser >= 2 ? 1.6 : 0
          emitShot({ x: emitter.x - side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2 + stacks.laser) * emitter.scale), kind: 'laser', radius: 1.85, pierce: 1 + stacks.laser })
          if (stacks.laser >= 3) {
            emitShot({ x: emitter.x + side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2) * emitter.scale), kind: 'laser', radius: 1.65, pierce: 2 })
          }
        }
        if (activeWeapons.scatter) {
          const count = Math.min(8, 2 + stacks.scatter * 2)
          for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.18
            emitShot({ x: emitter.x, y: emitter.y - 1.5, vx: Math.cos(angle) * 82, vy: Math.sin(angle) * 82, damage, kind: 'scatter', radius: 1.2 })
          }
        }
        if (activeWeapons.rocket) {
          const offsets = stacks.rocket >= 2 ? [-4.2, 4.2] : [0]
          offsets.forEach((offset) => {
            emitShot({ x: emitter.x + offset, y: emitter.y - 1, vx: offset * 1.7, vy: -72, damage: Math.ceil((baseDamage + 4 + stacks.rocket) * emitter.scale), kind: 'rocket', radius: 2.2 })
          })
        }
      }

      // -- OBSIDIAN ARK: slow heavy rocket core --
      else if (attackShipKey === 'dreadnought') {
        // CORE WEAPON (this was missing)
        emitShot({
          x: emitter.x,
          y: emitter.y - 4,
          vx: 0,
          vy: -72, // slow heavy missile feel
          damage: Math.ceil((baseDamage + 6) * emitter.scale),
          kind: 'rocket',
          radius: 3.2,
        })

        if (activeWeapons.spread) {
          const fan = stacks.spread >= 2 ? [-34, -18, 18, 34] : [-24, 24]
          fan.forEach((vx) =>
            emitShot({
              x: emitter.x,
              y: emitter.y - 2.8,
              vx,
              vy: -86,
              damage,
              kind: 'spread',
              radius: 1.35
            })
          )
        }

        if (activeWeapons.laser) {
          const side = stacks.laser >= 2 ? 1.6 : 0
          emitShot({
            x: emitter.x - side,
            y: emitter.y - 5,
            vx: 0,
            vy: -132,
            damage: Math.ceil((baseDamage + 2 + stacks.laser) * emitter.scale),
            kind: 'laser',
            radius: 1.85,
            pierce: 1 + stacks.laser
          })

          if (stacks.laser >= 3) {
            emitShot({
              x: emitter.x + side,
              y: emitter.y - 5,
              vx: 0,
              vy: -132,
              damage: Math.ceil((baseDamage + 2) * emitter.scale),
              kind: 'laser',
              radius: 1.65,
              pierce: 2
            })
          }
        }

        if (activeWeapons.rocket) {
          const offsets = stacks.rocket >= 2 ? [-4.2, 4.2] : [0]

          offsets.forEach((offset) => {
            emitShot({
              x: emitter.x + offset,
              y: emitter.y - 1,
              vx: offset * 1.2,
              vy: -62,
              damage: Math.ceil((baseDamage + 8 + stacks.rocket * 2) * emitter.scale),
              kind: 'rocket',
              radius: 3.8
            })
          })
        }

        if (emitter.main && activeWeapons.homing) fireHomingPair(emitter, emitShot, { launchSpeedX: 22, launchSpeedY: 40, speedStep: 3 })
      }

      // -- CROSSWING NOVA: forward-aligned S-foil cannons --
      else if (attackShipKey === 'xwing') {
        const wingOffset = emitter.main ? 4.2 : 2.7
        const innerOffset = emitter.main ? 1.65 : 1.05
        emitShot({ x: emitter.x - wingOffset, y: emitter.y - 4.4, vx: -1.5, vy: -118, damage: Math.ceil((baseDamage + 2) * emitter.scale), kind: 'laser', radius: 1.35, pierce: 1 + Math.floor(stacks.laser / 2) }, true)
        emitShot({ x: emitter.x + wingOffset, y: emitter.y - 4.4, vx: 1.5, vy: -118, damage: Math.ceil((baseDamage + 2) * emitter.scale), kind: 'laser', radius: 1.35, pierce: 1 + Math.floor(stacks.laser / 2) }, true)
        emitShot({ x: emitter.x - innerOffset, y: emitter.y - 5.2, vx: -0.8, vy: -128, damage: Math.ceil((baseDamage + 1) * emitter.scale), kind: 'needle' as any, radius: 0.95 }, 'inner')
        emitShot({ x: emitter.x + innerOffset, y: emitter.y - 5.2, vx: 0.8, vy: -128, damage: Math.ceil((baseDamage + 1) * emitter.scale), kind: 'needle' as any, radius: 0.95 }, 'inner')
        if (activeWeapons.spread) {
          const fan = stacks.spread >= 2 ? [-34, -18, 18, 34] : [-24, 24]
          fan.forEach((vx) => emitShot({ x: emitter.x, y: emitter.y - 2.8, vx, vy: -86, damage, kind: 'spread', radius: 1.35 }))
        }
        if (activeWeapons.laser) {
          const side = stacks.laser >= 2 ? 1.6 : 0
          emitShot({ x: emitter.x - side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2 + stacks.laser) * emitter.scale), kind: 'laser', radius: 1.85, pierce: 1 + stacks.laser })
          if (stacks.laser >= 3) {
            emitShot({ x: emitter.x + side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2) * emitter.scale), kind: 'laser', radius: 1.65, pierce: 2 })
          }
        }
        if (activeWeapons.scatter) {
          const count = Math.min(8, 2 + stacks.scatter * 2)
          for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.18
            emitShot({ x: emitter.x, y: emitter.y - 1.5, vx: Math.cos(angle) * 82, vy: Math.sin(angle) * 82, damage, kind: 'scatter', radius: 1.2 })
          }
        }
        if (activeWeapons.rocket) {
          const offsets = stacks.rocket >= 2 ? [-4.2, 4.2] : [0]
          offsets.forEach((offset) => {
            emitShot({ x: emitter.x + offset, y: emitter.y - 1, vx: offset * 1.7, vy: -72, damage: Math.ceil((baseDamage + 4 + stacks.rocket) * emitter.scale), kind: 'rocket', radius: 2.2 })
          })
        }
        if (emitter.main && activeWeapons.homing) fireHomingPair(emitter, emitShot)
      }

      // -- SPACE JET: single thin fast green laser line --
      else if (attackShipKey === 'spaceEt') {
        const phaseDrift = (shotId % 3) - 1
        emitShot({
          x: emitter.x,
          y: emitter.y - 3.6,
          vx: phaseDrift * 3.2,
          vy: -188,  // fastest shot in the game
          damage,
          kind: 'needle' as any,
          radius: 0.72,  // thin
        })
        if (activeWeapons.spread) {
          const fan = stacks.spread >= 2 ? [-34, -18, 18, 34] : [-24, 24]
          fan.forEach((vx) => emitShot({ x: emitter.x, y: emitter.y - 2.8, vx, vy: -86, damage, kind: 'spread', radius: 1.35 }))
        }
        if (activeWeapons.laser) {
          const side = stacks.laser >= 2 ? 1.6 : 0
          emitShot({ x: emitter.x - side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2 + stacks.laser) * emitter.scale), kind: 'laser', radius: 1.85, pierce: 1 + stacks.laser })
          if (stacks.laser >= 3) {
            emitShot({ x: emitter.x + side, y: emitter.y - 5, vx: 0, vy: -132, damage: Math.ceil((baseDamage + 2) * emitter.scale), kind: 'laser', radius: 1.65, pierce: 2 })
          }
        }
        if (activeWeapons.scatter) {
          const count = Math.min(8, 2 + stacks.scatter * 2)
          for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.18
            emitShot({ x: emitter.x, y: emitter.y - 1.5, vx: Math.cos(angle) * 82, vy: Math.sin(angle) * 82, damage, kind: 'scatter', radius: 1.2 })
          }
        }
        if (activeWeapons.rocket) {
          const offsets = stacks.rocket >= 2 ? [-4.2, 4.2] : [0]
          offsets.forEach((offset) => {
            emitShot({ x: emitter.x + offset, y: emitter.y - 1, vx: offset * 1.7, vy: -72, damage: Math.ceil((baseDamage + 4 + stacks.rocket) * emitter.scale), kind: 'rocket', radius: 2.2 })
          })
        }
        if (emitter.main && activeWeapons.homing) fireHomingPair(emitter, emitShot)
      }
      // -- FALLBACK --
      else {
        emitShot({ x: emitter.x, y: emitter.y - 3.6, vx: 0, vy: -96, damage, kind: 'pulse', radius: 1.35 })
      }
    })

    if (mesiahDroneFired) player.mesiahDroneFireCooldown = MESIAH_DRONE_FIRE_INTERVAL_SECONDS
    if (mesiahRocketsFired) player.mesiahRocketCooldown = MESIAH_ROCKET_FIRE_INTERVAL_SECONDS
    if (!canFireMain) {
      if (mesiahDroneFired) playGameSound('laser',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
      return
    }

    if ((shipKey === 'mesiah' || stacks.rocket > 0 || stacks.homing > 0) && Math.random() < 0.12) playGameSound('rocket',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
      ; WEAPON_KEYS.forEach((key) => {
        if (firingWeapons[key]) {
          player.weaponCooldowns[key] = WEAPON_FIRE_INTERVALS[key]
        }
      })

    const baseInterval =
      shipKey === 'fast' ? 0.072 :       // Red Wraith � very rapid
        shipKey === 'gatling' ? 0.088 :    // Crimson Saw � dual gatling rhythm
          shipKey === 'mesiah' ? 0.082 :
            shipKey === 'coreLander' ? coreLanderFireInterval :
          shipKey === 'dreadnought' ? 0.32 : // Obsidian Ark � slow heavy
            shipKey === 'laser' ? 1.0 :        // Night Lance � slow thick ray
              shipKey === 'spaceEt' ? 0.001 :    // Space Jet � fastest
                shipKey === 'xwing' ? 0.5 :       // Crosswing � shotgun pump rhythm
                  0.10                              // Black Comet � default

    const tunedBaseInterval = shipKey === 'coreLander' ? coreLanderFireInterval : shipKey === 'spaceEt' ? 0.002 : shipKey === 'xwing' ? 0.34 : baseInterval
    const minFireCooldown = shipKey === 'spaceEt' ? 0.032 : 0.042
    player.fireCooldown = shipKey === 'coreLander'
      ? coreLanderFireInterval
      : Math.max(minFireCooldown, (tunedBaseInterval - Math.min(0.045, totalStacks * 0.006)) / player.ship.fireRate)
    playGameSound('laser',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
    if (shipKey === 'dreadnought') playRaidCue('heavy', raidStereoPan(player.x, player.y, landscapeRef.current))
  }, [pushShot,specialPress])
  // Keep the stable ref current so predictGuestPlayer can call firePlayer without a forward-reference issue
  firePlayerRef.current = firePlayer

  const spawnEnemyAt = useCallback((x: number, y: number, wave: number, pattern: number, trainSlot = 0, profile?: EnemySpawnProfile, eliteKind?: MiniBossKind | null) => {
    const powerPressure = getPowerScore(playerRef.current)
    const stage = stageRef.current
    const isMultiplayer = isCoOpActive()
    const kind = eliteKind ?? null
    const isElite = Boolean(kind)
    const eliteFighter = eliteKind === undefined && !profile?.rewardScoutWing
      && Math.random() < getEliteEnemyChance(stage, wave, trainSlot, profile?.motion !== undefined)
      && !enemiesRef.current.some(enemy => enemy.hp > 0 && (enemy.eliteFighter || enemy.isMiniBoss))
    const variant = profile?.variant ?? (enemyId + 1) % LEGACY_FIGHTER_COUNT
    const fighter = isElite ? undefined : getRaidFighter(variant)
    const color = fighter?.color ?? DARK_ENEMY_COLORS[Math.floor(Math.random() * DARK_ENEMY_COLORS.length)]
    const eliteX = profile?.cruiseElite ? x : clamp(Math.random() < 0.62 ? x + (Math.random() - 0.5) * 32 : 8 + Math.random() * 84, 8, 92)
    const originX = isElite && !profile?.cruiseElite ? clamp(eliteX + (Math.random() - 0.5) * 18, 12, 88) : x
    const toughness = enemyHpMultRef.current * (isMultiplayer ? 1.36 : 1)
    // Former cruise mini-bosses used .84; regular combat fighters get half that baseline.
    const hull = getRaidCruiseHullHp(stage, wave, powerPressure, kind ?? 'stalker')
    const durability = getRaidFighterDurability(variant, hull * (eliteFighter ? .84 : .42), toughness, eliteFighter)
    const hp = isElite ? Math.round(hull * RAID_MINI_BOSS_HP_SCALE * toughness * (profile?.cruiseElite ? .84 : 1))
      : fighter?.defense === 'scout' && !eliteFighter ? getRaidScoutHp(wave, powerPressure, enemyHpMultRef.current)
        : durability.hp
    const fighterRadius = fighter?.radius ?? 3.7
    const enemy: Enemy = {
      id: enemyId++,
      x: isElite ? eliteX : x,
      y: isElite && !profile?.cruiseElite ? Math.min(y, -7 - Math.random() * 16) : y,
      vx: fighter ? 0 : kind === 'lancer' ? (Math.random() < 0.5 ? -1 : 1) * 10 : (Math.random() - 0.5) * (isElite ? 7 : 4),
      vy: isElite ? kind === 'brood' ? 10.4 : kind === 'lancer' ? 13.2 : 11.8 : (profile?.speed ?? fighter?.speed ?? (14 + Math.random() * 7 + wave * 0.38)),
      hp,
      maxHp: hp,
      radius: isElite ? kind === 'brood' ? 6.9 : kind === 'lancer' ? 6.15 : 6.5
        : eliteFighter ? Math.max(4.8, fighterRadius * 1.22) : fighterRadius,
      variant: isElite ? enemyId % RAID_ELITE_SPRITE_COUNT : variant,
      isBoss: false,
      isMiniBoss: isElite,
      eliteFighter: eliteFighter || undefined,
      rewardScoutWing: profile?.rewardScoutWing,
      fireCooldown: isElite ? kind === 'lancer' ? 0.95 : kind === 'brood' ? 1.28 : 1.08
        : fighter ? .43 + trainSlot * .115 : .85 + Math.random() * .55,
      phase: profile?.phase ?? Math.random() * Math.PI * 2,
      color: isElite ? MINI_BOSS_COLORS[kind ?? 'stalker'] : color,
      pattern: isElite ? kind === 'brood' ? 7 : kind === 'lancer' ? 8 : 5 : pattern,
      bossKind: null,
      miniBossKind: kind,
      shieldTime: isElite ? 0.45 : 0,
      originX,
      amplitude: isElite ? kind === 'brood' ? 12 + Math.random() * 8 : kind === 'lancer' ? 24 + Math.random() * 14 : 18 + Math.random() * 10 : 8 + Math.random() * 14,
      trainSlot,
      squadId: profile?.squadId,
      cruiseManeuver: profile?.cruiseManeuver,
      cruiseFlank: profile?.cruiseFlank,
      cruiseEliteAge: profile?.cruiseElite ? 0 : undefined,
      broodParentId: profile?.broodParentId,
      ...(fighter && { formationMotion: profile?.motion, formationAge: 0, fighterShield: durability.shield || undefined }),
      pathSpeed: isElite ? kind === 'lancer' ? 0.105 : 0.076 : 0.06 + Math.random() * 0.035,
      chargeCooldown: isElite ? kind === 'lancer' ? 1.35 : kind === 'brood' ? 2.25 : 1.6 : 999,
      chargeTimer: 0,
      chargeLane: 50,
      chargeTargetY: 50,
      chargePattern: 'single',
    }
    enemiesRef.current.push(enemy)
    return enemy
  }, [])

  const spawnScoutWing = useCallback(() => {
    const cruise = scoutCruiseRef.current
    let active = 0
    for (const enemy of enemiesRef.current) {
      if (enemy.hp > 0) active++
    }
    // The authored combat waves leave space for a passing wing of light scouts.
    if (active + RAID_SCOUT_WING_SIZE > (isCoOpActive() ? 18 : 16)) {
      cruise.nextWing = cruise.age + .75
      return
    }
    const serial = cruise.serial++
    const wing: Enemy[] = []
    for (let slot = 0; slot < RAID_SCOUT_WING_SIZE; slot++) {
      const profile = getRaidScoutWingSlot(stageRef.current, serial, slot)
      wing.push(spawnEnemyAt(profile.x, profile.y, waveRef.current, 0, slot, profile))
    }
    cruise.wings.push(wing)
    cruise.nextWing = cruise.age + (serial === 0 ? 4.2 : 10.5 + Math.random() * 3)
  }, [spawnEnemyAt])

  const spawnFormation = useCallback((maxActive = RAID_STAGE_ENEMY_LIMIT) => {
    const stage = stageRef.current
    const serial = wingSerialRef.current
    let liveEnemies = 0
    for (const enemy of enemiesRef.current) {
      if (enemy.hp > 0) liveEnemies += 1
    }
    const count = Math.min(getRaidWingSize(stage, serial, liveEnemies), maxActive - liveEnemies)
    if (count <= 0) return
    wingSerialRef.current += 1
    const openingSweep = stage === 1 && serial % 3 === 1
    const flank = Math.floor(serial / 3) % 2 === 0 ? 1 : -1
    for (let i = 0; i < count; i += 1) {
      const slot = getRaidWingSlot(stage, serial, i)
      const { x, y } = openingSweep ? placeCruiseWing('sweep', i, count, flank) : slot
      spawnEnemyAt(x, y, waveRef.current, 0, i, {
        ...slot, squadId: stage * 4096 + serial,
        ...(openingSweep && { cruiseManeuver: 'sweep', cruiseFlank: flank }),
      })
    }
  }, [spawnEnemyAt])

  const spawnCruiseEncounter = useCallback(() => {
    const stage = stageRef.current
    const serial = wingSerialRef.current
    const { maneuver, elite, interval, mirror } = getCruiseEncounter(stage, serial)
    let liveEnemies = 0
    let liveElites = 0
    let scriptedEliteActive = false
    for (const enemy of enemiesRef.current) {
      if (enemy.hp <= 0) continue
      liveEnemies++
      if (enemy.isMiniBoss) liveElites++
      if (enemy.cruiseEliteAge !== undefined) scriptedEliteActive = true
    }

    // Give each escorted elite time to arrive, and avoid crowding the next command ship.
    if (elite && bossTimerRef.current < 16) {
      wingSerialRef.current++
      return .3
    }
    if (elite && (scriptedEliteActive || liveElites >= getMaxActiveEliteEnemies(stage, isCoOpActive()))) return .8
    // Fighters holding the field count against the next wing's full roster.
    const nextWingSize = maneuver === 'patrol' ? getRaidWingSize(stage, serial, 0)
      : getCruiseWingSize(stage, serial, 0, maneuver) + (elite ? 1 : 0)
    if (liveEnemies + nextWingSize > (isCoOpActive() ? 14 : 12)) return .55

    if (maneuver === 'patrol') {
      spawnFormation()
      return interval
    }
    wingSerialRef.current++
    const squadId = stage * 4096 + serial
    if (elite) spawnEnemyAt(50 + mirror * 12, -4, waveRef.current, 0, 0,
      { squadId, variant: 0, cruiseElite: true }, elite)
    const wingSize = getCruiseWingSize(stage, serial, liveEnemies, maneuver)
    const suppress = elite && wingSize > 0 && raidModeRef.current === 'campaign' && sortie.consumeEscortBlock(stage)
    const count = wingSize - (suppress ? 1 : 0)
    for (let slot = 0; slot < count; slot++) {
      const wing = getRaidWingSlot(stage, serial, slot)
      const position = placeCruiseWing(maneuver, slot, count, mirror)
      const flank = maneuver === 'dive' || maneuver === 'sweep' || slot % 2 === 0 ? mirror : -mirror
      spawnEnemyAt(position.x, position.y, waveRef.current, 0, slot, {
        ...wing, squadId, cruiseManeuver: maneuver, cruiseFlank: flank,
        speed: elite ? wing.speed * .86 : wing.speed,
      }, elite ? null : undefined)
    }
    return interval
  }, [spawnEnemyAt, spawnFormation])

  const spawnBoss = useCallback((bossKind: BossKind) => {
    const wave = waveRef.current
    const stage = stageRef.current
    const player = playerRef.current
    const powerScore = getPowerScore(playerRef.current)
    const isBossRush = raidModeRef.current === 'bossRush'
    const bossCycle: BossKind[] = ['carrier', 'orb', 'mantis', 'serpent', 'hydra', 'gate']
    if (bossKind === 'devil') {
      devilPreBuffRankRef.current = player.rank
      fullyBuffRaidPlayer(player)
      player.rank = PLAYER_MAX_RANK
      if (remotePlayerRef.current) {
        fullyBuffRaidPlayer(remotePlayerRef.current)
        remotePlayerRef.current.rank = PLAYER_MAX_RANK
      }
      if (!player.epyon) player.specialCooldown = 0
      if (remotePlayerRef.current && !remotePlayerRef.current.epyon) remotePlayerRef.current.specialCooldown = 0
    }
    const hpMultiplier =
      bossKind === 'devil' ? 55 :
        bossKind === 'final' ? 13.4 :
          bossKind === 'snake' ? 8.25 :
            bossKind === 'squid' ? 7.45 :
        bossKind === 'super' ? 3.45 :
          bossKind === 'gate' ? 1.75 :
            bossKind === 'hydra' ? 1.62 :
              bossKind === 'serpent' ? 1.48 :
                bossKind === 'mantis' ? 1.38 :
                  bossKind === 'orb' ? 1.3 :
                    1.16
    const stagePressure = Math.max(0, stage - 1)
    const multiplayerBossMultiplier = isCoOpActive() ? MULTIPLAYER_BOSS_HP_MULTIPLIER : 1
    const bossBaseHp = bossKind === 'devil'
      ? 1300 + wave * 165 + stagePressure * 290 + powerScore * 80
      : 1450 + wave * 180 + stagePressure * 320 + powerScore * 90
    const hp = Math.round(bossBaseHp * hpMultiplier * multiplayerBossMultiplier * enemyHpMultRef.current *
      getCommandBossHpScale(bossKind, stage, player.rank, remotePlayerRef.current?.rank, raidDifficultyRef.current))
    const radius =
      bossKind === 'devil' ? 12.8 :
        bossKind === 'final' ? 25 :
          bossKind === 'squid' ? 22 :
            bossKind === 'snake' ? 11.8 :
              bossKind === 'super' ? 21 :
              bossKind === 'gate' ? 15 :
                bossKind === 'hydra' ? 14 :
                  bossKind === 'serpent' ? 13.4 :
                    bossKind === 'mantis' ? 12.8 :
                      11.4
    enemiesRef.current.push({
      id: enemyId++,
      x: 50,
      y: bossKind === 'devil' ? -28 : bossKind === 'final' ? -30 : bossKind === 'squid' || bossKind === 'snake' ? -27 : bossKind === 'super' || bossKind === 'gate' ? -24 : -16,
      vx: 0,
      vy: (bossKind === 'devil' ? 3.4 : bossKind === 'final' ? 4.4 : bossKind === 'squid' || bossKind === 'snake' ? 4.9 : bossKind === 'super' || bossKind === 'gate' ? 5.3 : 7) * (isBossRush ? BOSS_RUSH_ENTRY_SPEED_SCALE : 1),
      hp,
      maxHp: hp,
      radius,
      variant: bossKind === 'squid' ? 4 : bossKind === 'snake' ? 5 : stage % 4,
      isBoss: true,
      isMiniBoss: false,
      fireCooldown: (bossKind === 'devil' ? 1.35 : Math.max(0.75, 1 - stagePressure * 0.025)) * (isBossRush ? BOSS_RUSH_ATTACK_COOLDOWN_SCALE : 1),
      phase: Math.random() * Math.PI * 2,
      color: BOSS_COLORS[bossKind],
      pattern: bossKind === 'devil' ? 10 : bossKind === 'final' ? 9 : bossKind === 'snake' ? 8 : bossKind === 'squid' ? 7 : bossKind === 'super' ? 6 : bossCycle.indexOf(bossKind),
      bossKind,
      bossArtStage: getGenericBossArt(bossKind, stage)?.stage,
      miniBossKind: null,
      shieldTime: (bossKind === 'devil' ? 7.2 : bossKind === 'final' ? 7.4 : bossKind === 'squid' || bossKind === 'snake' ? 5.8 : bossKind === 'super' || bossKind === 'gate' ? 5.4 : 3.8) + Math.min(2.2, stagePressure * 0.18),
      originX: 50,
      amplitude: bossKind === 'devil' ? 0 : bossKind === 'final' ? 34 : bossKind === 'snake' ? 36 : bossKind === 'squid' ? 24 : bossKind === 'super' ? 30 : bossKind === 'serpent' ? 28 : bossKind === 'gate' ? 18 : 23,
      trainSlot: 0,
      pathSpeed: (bossKind === 'devil' ? 0.018 : 0.05) * (isBossRush ? BOSS_RUSH_MOTION_SCALE : 1),
      chargeCooldown: bossKind === 'devil' ? 2.2 : bossKind === 'final' ? 3.2 : bossKind === 'snake' ? 3.4 : bossKind === 'squid' ? 0.75 : 999,
      mirageKind: null,
      mirageTimer: 0,
      mirageCooldown: bossKind === 'final' ? 8 + Math.random() * 6 : 0,
      chargeTimer: 0,
      chargeLane: 50,
      chargeTargetY: 50,
      chargePattern: 'single',
    })
    if (bossKind === 'devil') {
      devilBossEncounteredRef.current = true
      devilBossNextEligibleStageRef.current = stage + DEVIL_BOSS_MIN_STAGE_GAP + Math.floor(Math.random() * (DEVIL_BOSS_MAX_STAGE_GAP - DEVIL_BOSS_MIN_STAGE_GAP + 1))
      if (!devilAssistPlayerRef.current) {
        spawnDevilEncounterAssist('directEntry')
      }
    }
    if (player.forceField > 0) {
      player.forceField = Math.min(FORCE_FIELD_ARMOR, player.forceField + 1)
    }
    bossAlertRef.current = 1
    bossMessageRef.current = 'incoming'
    bossEntranceSlamRef.current = BOSS_ENTRANCE_SLAM_SECONDS
    triggerScreenShake(bossKind === 'devil' || bossKind === 'final' ? 4.8 : 3.6, 260)
    startRaidBgm(stage, 'boss', bossKind)
    playGameSound('stinger')
  }, [playerName, spawnDevilEncounterAssist, startRaidBgm, triggerScreenShake])

  const resolveBossKind = useCallback((): BossKind => {
    const stage = stageRef.current
    if (raidModeRef.current !== 'endless') return stage === NORMAL_RAID_DEVIL_BONUS_STAGE ? 'devil' : getCampaignBossKind(stage)
    if (shouldForceLocalDevilBossTest(stage, 'endless', playerName)) return 'devil'
    return pickEndlessBossKind(stage, waveRef.current, devilBossNextEligibleStageRef.current, isCreatorPlayerName(playerName))
  }, [playerName])

  const spawnPowerUp = useCallback((x: number, y: number, guaranteed = false) => {
    const player = playerRef.current
    const powerScore = getPowerScore(player)

    if (!guaranteed) {
      killsSincePowerRef.current += 1
      if (powerDropCooldownRef.current > 0) return

      const pityBonus =
        killsSincePowerRef.current >= POWER_PITY_KILLS + 6 ? 0.42 :
          killsSincePowerRef.current >= POWER_PITY_KILLS ? 0.21 :
            0
      const lowHullBonus = player.hp <= Math.ceil(player.maxHp * 0.35) ? 0.06 : 0
      const chance = clamp(
        0.10 + waveRef.current * 0.0035 + lowHullBonus + pityBonus - powerScore * 0.006,
        0.05,
        0.38,
      )

      if (Math.random() > chance) return
    }

    const candidates: PowerKind[] = []
    const fixedLoadout = Boolean(getPlayerCoreLanderCombatModel(player, progressRef.current))
    if (player.hp < player.maxHp) candidates.push('repair')
    if (player.forceField <= 1) candidates.push('forcefield', 'forcefield')
    if (player.shield < 2.5) candidates.push('shield')
    if (!fixedLoadout && getOptionSupportStacks(player) < (player.ship.key === 'mesiah' ? 2 : 1)) candidates.push('option')
    if (!fixedLoadout) {
      ; WEAPON_KEYS.forEach((key) => {
        const maxStack = WEAPON_STACK_CAPS[key]
        const copies = player.weapons[key] === 0 ? 3 : player.weapons[key] >= maxStack ? 0 : 2
        for (let i = 0; i < copies; i += 1) candidates.push(key)
      })
    }

    const type = candidates[Math.floor(Math.random() * candidates.length)] ?? 'repair'
    killsSincePowerRef.current = 0
    powerDropCooldownRef.current = guaranteed ? NORMAL_POWER_DROP_COOLDOWN * 0.7 : NORMAL_POWER_DROP_COOLDOWN + powerScore * 0.55
    powerUpsRef.current.push({ id: powerId++, type, x, y, vy: 11, radius: 3, spin: Math.random() * 360 })
  }, [])

  const dropEnemyPowerUp = useCallback((enemy: Enemy) => {
    if (enemy.isBoss || enemy.rewardScoutWing || enemy.trainingTarget) return
    const intercepted = raidModeRef.current === 'campaign' && stageRef.current === 3 &&
      enemy.cruiseManeuver === 'crossfire' && enemy.trainSlot === 0 && enemy.chargeTimer > 0
    if (intercepted) {
      powerUpsRef.current.push({id:powerId++, type:'shield', x:enemy.x, y:enemy.y, vy:8.5, radius:4.2, spin:0})
      playRaidCue('core')
      return
    }
    const guaranteed = enemy.cruiseEliteAge !== undefined
      || Boolean((enemy.isMiniBoss || enemy.eliteFighter) && Math.random() < ELITE_POWER_DROP_CHANCE)
    spawnPowerUp(enemy.x, enemy.y, guaranteed)
  }, [spawnPowerUp])

  const spawnLevelUpPowerUp = useCallback((x: number, y: number) => {
    killsSincePowerRef.current = 0
    powerDropCooldownRef.current = NORMAL_POWER_DROP_COOLDOWN * 0.45
    powerUpsRef.current.push({ id: powerId++, type: 'levelup', x, y, vy: 8.5, radius: 4.2, spin: Math.random() * 360 })
  }, [])

  const collectLevelUpReward = useCallback((powerUp: PowerUp, collector?: Player) => {
    const session = multiplayerSessionRef.current
    if (session && !session.isHost) return false
    if (powerUp.type !== 'levelup' || powerUp.y >= HEIGHT + 20) return false
    const livingPlayers = getLivingPlayers()
    if (!livingPlayers.length) return false
    const target = collector && collector.hp > 0 ? collector : getNearestLivingPlayer(powerUp)
    // Mark consumed before awarding so recovery/transition fallbacks cannot
    // grant a pickup that was already collected during this frame.
    powerUp.y = HEIGHT + 99
    for (const pilot of coOpRunRef.current ? livingPlayers : [target]) { levelUpPlayer(pilot); servicePilot(pilot) }
    pickupsCollectedRef.current += 1
    creditPilot(target, Math.round(120 * scoreMultRef.current), playerRef.current, remotePlayerRef.current)
    spawnSparks(target.x, target.y, powerColor('levelup'), 24, 6)
    addRipple(target.x, target.y, powerColor('levelup'), 11)
    playPickupVoiceLine('levelup')
    playGameSound('levelup')
    return true
  }, [getLivingPlayers, getNearestLivingPlayer, spawnSparks, addRipple])

  const collectPendingLevelUpRewards = useCallback(() => {
    compactInPlace(powerUpsRef.current, (powerUp) => {
      if (powerUp.type !== 'levelup') return true
      collectLevelUpReward(powerUp)
      return powerUp.y < HEIGHT + 20
    })
  }, [collectLevelUpReward])

  const submitRaidLeaderboardScore = useCallback((score: number) => {
    const session = multiplayerSessionRef.current
    if (practiceStageRef.current || hangarTrial || schoolRef.current || (session && !session.isHost)) return
    if (leaderboardSubmittedRef.current || score <= 0) return

    const coOpRun = coOpRunRef.current
    const leaderboardName = session
      ? session.players.map((roomPlayer) => roomPlayer.name).join(' + ')
      : coOpRun
        ? `${playerName} + P2`
      : playerName

    leaderboardSubmittedRef.current = true
    void submitLeaderboardScore({
      mode: coOpRun ? 'gradius_multiplayer' : raidModeRef.current === 'endless' ? 'gradius_endless' : raidModeRef.current === 'bossRush' ? 'gradius_boss_rush' : 'gradius_solo',
      playerName: leaderboardName,
      score,
      shipKey: selectedShipRef.current.key,
      stage: stageRef.current,
    })
  }, [playerName])

  const reportRaidRunComplete = useCallback((status: RunStatus) => {
    if (hangarTrial || schoolRef.current || runReportedRef.current) return
    const player = playerRef.current
    const remotePlayer = remotePlayerRef.current
    const score = teamScore(player, remotePlayer)
    if (status === 'exit' && score <= 0) return

    const session = multiplayerSessionRef.current
    const coOpRun = coOpRunRef.current
    const stage = stageRef.current
    const { startStage, fullyBuffed, mode } = pendingCarrierLaunchRef.current
    const sameScreenPilots = sameScreenCoopRef.current && remotePlayer
      ? [
          {
            label: 'P1',
            name: playerName,
            shipKey: player.ship.key,
            visualShipKey: getRaidPlayerVisualShipKey(player, progressRef.current),
            score: player.score,
            hp: player.hp,
            maxHp: player.maxHp,
          },
          {
            label: 'P2',
            name: 'P2',
            shipKey: remotePlayer.ship.key,
            visualShipKey: getRaidPlayerVisualShipKey(remotePlayer, progressRef.current),
            score: remotePlayer.score,
            hp: remotePlayer.hp,
            maxHp: remotePlayer.maxHp,
          },
        ]
      : undefined
    const commanderName = session
      ? session.players.map((roomPlayer) => roomPlayer.name).join(' + ')
      : coOpRun
        ? `${playerName} + P2`
      : playerName

    runReportedRef.current = true
    onRunComplete?.({
      mode: coOpRun ? 'gradius_multiplayer' : raidModeRef.current === 'endless' ? 'gradius_endless' : raidModeRef.current === 'bossRush' ? 'gradius_boss_rush' : 'gradius_solo',
      status,
      practice: !!practiceStageRef.current,
      lastHit: status === 'gameover' ? lastHitRef.current : undefined,
      playerName: commanderName,
      score,
      teamScore: coOpRun ? score : undefined,
      stage,
      shipKey: selectedShipRef.current.key,
      visualShipKey: getRaidPlayerVisualShipKey(session && !session.isHost && remotePlayer ? remotePlayer : player, progressRef.current),
      pilots: sameScreenPilots,
      durationMs: performance.now() - runStartTimeRef.current,
      flightReport: {...sortie.report},
      enemiesDestroyed: enemiesDestroyedRef.current,
      bossesDefeated: bossesDefeatedRef.current,
      pickupsCollected: pickupsCollectedRef.current,
      nukesUsed: nukesUsedRef.current,
      raidMode: raidModeRef.current,
      difficulty: raidDifficultyRef.current,
      devilBossEncountered: devilBossEncounteredRef.current,
      devilBossDefeated: devilBossDefeatedRef.current,
    }, status !== 'exit' && (!session || session.isHost) ? (onStarted) => {
      const defeated = status === 'gameover'
      resetGame(defeated ? stage : startStage, fullyBuffed, mode, defeated || !coOpRun, onStarted)
    } : undefined)
  }, [onRunComplete, playerName, resetGame])

  const showRaidVictory = useCallback(() => {
    carrierStopRef.current = null
    phaseRef.current = 'victory'
    victoryBlackoutRef.current = VICTORY_BLACKOUT_SECONDS
    startRaidBgm(MAX_RAID_STAGE, 'ending')
    reportRaidRunComplete('victory')
    syncSnapshot()
  }, [reportRaidRunComplete, startRaidBgm, syncSnapshot])

  const exitRaid = useCallback(() => {
    if (hangarTrial) { stopGameSounds(); scenePresentation.stop(); onClose(); return }
    if (schoolRef.current?.trial) {
      // Inline trials reuse both renderers and return to the same launch selection.
      stopGameSounds()
      stopRaidBgm()
      scenePresentation.stop()
      clearTraining()
      raidModeRef.current = initialRaidMode
      phaseRef.current = 'select'
      playerRef.current = getInitialPlayer(selectedShipRef.current, getDefaultPlayerVisualShipKey(selectedShipRef.current.key, progressRef.current))
      playerRef.current.sizeScale = shipSizeRef.current
      syncSnapshot()
      return
    }
    const score = teamScore(playerRef.current, remotePlayerRef.current)
    const defeated = phaseRef.current === 'gameover'
    if (phaseRef.current === 'victory' || carrierStopRef.current?.debrief) {
      submitRaidLeaderboardScore(score)
      reportRaidRunComplete('victory')
    } else if (defeated) {
      submitRaidLeaderboardScore(score)
      reportRaidRunComplete('gameover')
    } else if (!schoolRef.current && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
      if (!practiceStageRef.current && !coOpRunRef.current && score > highScoreRef.current) {
        highScoreRef.current = score
        saveHighScore(score)
      }
      submitRaidLeaderboardScore(score)
      reportRaidRunComplete('exit')
    }
    stopGameSounds()
    scenePresentation.stop()
    if (defeated) multiplayerSessionRef.current = null
    onClose(defeated ? 'title' : undefined)
  }, [onClose, reportRaidRunComplete, scenePresentation, submitRaidLeaderboardScore, clearTraining, initialRaidMode, stopRaidBgm, syncSnapshot, hangarTrial])

  const damagePlayer = useCallback((amount: number, targetPlayer = playerRef.current, contact?: Vec, cause: RunResult['lastHit'] = 'beam') => {
    const player = targetPlayer
    if (schoolRef.current || burstIntroRef.current || player.hp <= 0 || player.invuln > 0) return
    if (comfort().hitPulse && (player === playerRef.current || sameScreenCoopRef.current)) {
      vibratePilot(player.forceField > 0 || player.shield > 0 ? 'shield' : 'hull')
    }
    let scaledAmount = Math.max(1, Math.round(amount * enemyDamageMultRef.current))
    const armor=player.reborns
    if(armor?.fold===1 && player.shield<=0 && player.forceField<=0){
      // Carry fractional mitigation so five 1 HP contacts cost exactly 4 HP.
      const credit=(armor.armorCredit??0)+scaledAmount
      scaledAmount-=Math.floor(credit/5)
      armor.armorCredit=credit%5
      if(!scaledAmount){player.invuln=Math.max(player.invuln,.7);return}
    }
    if(player.forceField>0 || player.shield>0) {
      player.waveTime=.38
      sortie.report.absorbed+=scaledAmount
    } else sortie.report.hull+=Math.min(player.hp,scaledAmount)
    if (player.forceField > 0) {
      const combined = player.shield > 0
      player.forceField = Math.max(0, player.forceField - scaledAmount)
      if (!player.forceField && !combined) playRaidCue('shieldBreak')
      player.invuln = 0.22
      spawnSparks(player.x, player.y, '#22d3ee', 24, 7)
      addRipple(player.x, player.y, '#22d3ee', player.forceField > 0 ? 12 : 17)
      scenePresentation.playerEvent(player, player.forceField <= 0 ? combined ? 'combined-break' : 'field-break' : combined ? 'combined-hit' : 'field-hit', contact)
      return
    }
    if (player.shield > 0) {
      player.shield = Math.max(0, player.shield - 1.2)
      if (!player.shield) playRaidCue('shieldBreak')
      player.invuln = 0.35
      spawnSparks(player.x, player.y, '#fcd34d', 20, 6)
      addRipple(player.x, player.y, '#fcd34d', 9)
      scenePresentation.playerEvent(player, player.shield > 0 ? 'shield-hit' : 'shield-break', contact)
      return
    }
    const wasCritical = needsRepair(player)
    player.hp -= scaledAmount
    scarPilot(player,contact?.x ?? player.x,scaledAmount)
    scenePresentation.playerEvent(player, 'hull-hit', contact)
    if (!wasCritical && needsRepair(player)) playRaidCue('alarm')
    player.invuln = 1.05
    spawnSparks(player.x, player.y, '#ffc18d', 22, 6,
      contact ? Math.atan2(contact.y - player.y, contact.x - player.x) : undefined)
    addRipple(player.x, player.y, '#ef4444', 8)
    if (player.hp <= 0) {
      lastHitRef.current = cause
      player.hp = 0
      player.dragoons = undefined
      player.duel = undefined
      player.reborns = undefined
      player.wingBeam = undefined
      if(player.epyon)player.epyon.excaliburAge=undefined
      playGameSound('destroyed_explosion',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
      spawnSparks(player.x, player.y, '#fb7185', 62, 8)
      addRipple(player.x, player.y, '#fb7185', 18)
      const ally = player === playerRef.current ? remotePlayerRef.current : playerRef.current
      const allyAlive = Boolean(coOpRunRef.current && ally && ally.hp > 0)
      if (allyAlive) {
        player.hp = 0
        player.invuln = 2.2
        return
      }

      phaseRef.current = 'gameover'
      playGameSound('gameover')
      stopBGM()
      stopRaidBgm()
      if (!practiceStageRef.current && !coOpRunRef.current && player.score > highScoreRef.current) {
        highScoreRef.current = player.score
        saveHighScore(player.score)
      }
      submitRaidLeaderboardScore(teamScore(playerRef.current, remotePlayerRef.current))
      reportRaidRunComplete('gameover')
    }
  }, [addRipple, reportRaidRunComplete, spawnSparks, stopRaidBgm, submitRaidLeaderboardScore])

  const finishBarrage = useCallback((elapsedBeforeCollision = 0) => {
    const barrage = godBarrageRef.current
    if (!barrage) return
    godBarrageRef.current = null
    const pilot = barrage.casterIsGuest ? remotePlayerRef.current : playerRef.current
    if (!pilot || pilot.hp <= 0 || !isGodGundamBarragePilot(pilot, progressRef.current)) return
    pilot.x = barrage.startX
    pilot.y = barrage.startY
    pilot.godMeleeCloak = 0
    const recovery = BARRAGE_RECOVERY_SECONDS + elapsedBeforeCollision
    pilot.barrageRecovery = recovery
    pilot.invuln = Math.max(pilot.invuln, recovery)
  }, [])

  const destroyPlayer = useCallback((targetPlayer: Player, horizon?: Vec) => {
    const player = targetPlayer
    if (burstIntroRef.current || player.hp <= 0) return
    if (comfort().hitPulse && (player === playerRef.current || sameScreenCoopRef.current)) vibratePilot('hull')
    player.hp = 0
    player.dragoons = undefined
    player.duel = undefined
    player.reborns = undefined
    player.wingBeam = undefined
    if(player.epyon)player.epyon.excaliburAge=undefined
    player.forceField = 0
    player.shield = 0
    player.invuln = 2.2
    playGameSound('destroyed_explosion',raidAudioPosition(player.x,player.y,landscapeRef.current,playerRef.current))
    if (horizon) {
      spawnSparks(player.x, player.y, '#cbb6ff', 24, 4)
      addRipple(horizon.x, horizon.y, '#d8b4fe', 9)
    } else {
      spawnSparks(player.x, player.y, '#fb7185', 76, 9)
      addRipple(player.x, player.y, '#fb7185', 21)
    }

    const ally = player === playerRef.current ? remotePlayerRef.current : playerRef.current
    const allyAlive = Boolean(coOpRunRef.current && ally && ally.hp > 0)
    if (allyAlive) return

    phaseRef.current = 'gameover'
    playGameSound('gameover')
    stopBossAttackAudio()
    stopBGM()
    stopRaidBgm()
    const finalScore = teamScore(playerRef.current, remotePlayerRef.current)
    if (!coOpRunRef.current && finalScore > highScoreRef.current) {
      highScoreRef.current = finalScore
      if (!practiceStageRef.current) saveHighScore(finalScore)
    }
    submitRaidLeaderboardScore(finalScore)
    reportRaidRunComplete('gameover')
  }, [addRipple, reportRaidRunComplete, spawnSparks, stopRaidBgm, submitRaidLeaderboardScore])

  const devilMuzzle = useCallback((enemy:Enemy,slot:number,pose:'attack'|'attack2'='attack2') => {
    const viewport=viewportMetricsRef.current
    const width=viewport?.cssWidth ?? 390, height=viewport?.cssHeight ?? 844
    const landscape=landscapeRef.current, sideways=landscape && !flight.chase
    const live=shipsRef.current?.devilMouthOffset(enemy.id,slot)
    const frame=devilFrame(enemy,width,height,landscape,flight.chase ? chaseCamera : undefined,shipSizeRef.current,!!live)
    // The fallback renderer uses pre-rendered poses. Sample the same
    // normalized jaw centers recorded when those sprites were baked.
    const [u,v]=devilMouths[pose][slot]
    const jawX=u*frame.size, jawY=v*frame.size
    const dx=(live?.x ?? (sideways ? jawY : jawX))+frame.dx
    const dy=(live?.y ?? (sideways ? -jawX : jawY))+frame.dy
    if(!flight.chase) return {x:enemy.x+dx*WIDTH/width,y:enemy.y+dy*HEIGHT/height}
    // Invert the camera at the boss depth. Vertical offset is altitude in flight.
    const y=enemy.y
    const x=enemy.x+dx*WIDTH/width/(chaseCamera.xAt(1,y)-chaseCamera.xAt(0,y))
    const muzzleLift=flight.enemyLift(enemy)+dy*HEIGHT/height/(chaseCamera.yAt(y,1)-chaseCamera.yAt(y,0))
    return {x,y,muzzleLift,...(!flight.enabled ? {muzzleY:y} : {})}
  },[flight,chaseCamera])

  const fireEnemy = useCallback((enemy: Enemy, player: Player, time = performance.now()) => {
    if (enemy.isBoss) {
      if (getCommandBossProfile(enemy)) return // Command hulls use their authoritative encounter scheduler.
      const kind = enemy.bossKind === 'final' && enemy.mirageKind && (enemy.mirageTimer ?? 0) > 0 ? enemy.mirageKind : enemy.bossKind ?? 'carrier'
      if (kind === 'squid') {
        const sweep = Math.sin(time / 320) * 18
        ;[-24, -12, 0, 12, 24].forEach((offset, index) => {
          enemyShotsRef.current.push({
            id: shotId++,
            x: enemy.x + offset + sweep * (index % 2 === 0 ? 0.18 : -0.18),
            y: enemy.y + 12,
            vx: sweep * 0.18 + offset * 0.24,
            vy: 38 + Math.abs(offset) * 0.22,
            damage: 1,
            kind: 'squidSpine',
            radius: 2.25,
          })
        })
        ;[-15, 15].forEach((offset) => {
          const aimX = player.x - (enemy.x + offset)
          const aimY = player.y - enemy.y
          const mag = Math.sqrt((aimX) * (aimX) + (aimY) * (aimY)) || 1
          enemyShotsRef.current.push({ id: shotId++, x: enemy.x + offset, y: enemy.y + 2, vx: (aimX / mag) * 34, vy: (aimY / mag) * 34, damage: 1, kind: 'squidInk', radius: 1.9 })
        })
      }
      if (kind === 'snake') {
        const fangSpread = Math.sin(time / 260) * 7
        ;[-1, 0, 1].forEach((offset) => {
          const aimX = player.x + offset * 5 - enemy.x
          const aimY = player.y - enemy.y
          const mag = Math.sqrt((aimX) * (aimX) + (aimY) * (aimY)) || 1
          enemyShotsRef.current.push({ id: shotId++, x: enemy.x + offset * 4, y: enemy.y + 4, vx: (aimX / mag) * 42 + offset * fangSpread, vy: (aimY / mag) * 42, damage: 1, kind: 'snakeFang', radius: 1.55 })
        })
        ;[-18, 18].forEach((offset) => {
          enemyShotsRef.current.push({ id: shotId++, x: enemy.x + offset, y: enemy.y + 10, vx: -offset * 0.55, vy: 32, damage: 1, kind: 'venomSpit', radius: 1.65 })
        })
      }
      if (kind === 'devil') {
        enemy.devilNormalAttackTimer = 0.52
        const side=enemy.devilVolleySide ?? 0
        enemy.devilVolleySide=1-side
        // Alternate the outer, inner and lower pairs without doubling the salvo.
        ;[[0,2,5],[4,3,1]][side].forEach((slot,index)=>{
          const mouth=devilMuzzle(enemy,slot)
          const aimX=player.x+(index-1)*3.5-mouth.x
          const aimY=player.y-mouth.y
          const speed=31/(Math.hypot(aimX,aimY)||1)
          enemyShotsRef.current.push({
            id: shotId++,
            ...mouth,
            vx: aimX*speed,
            vy: aimY*speed+3,
            damage: 1,
            kind: index === 1 ? 'voidShot' : 'superShot',
            radius: index === 1 ? 2.05 : 1.65,
          })
        })
        if (Math.random() < 0.42) {
          enemyShotsRef.current.push({
            id: shotId++,
            ...devilMuzzle(enemy,3-side),
            vx: Math.sin(time / 350) * 1.2,
            vy: 8.5,
            damage: 1,
            kind: 'poisonCloud',
            radius: 3.25,
            life: 3.2,
            maxLife: 3.2,
          })
        }
      }
      markBossAttack(enemy, kind === 'snake' ? 'venom' : kind === 'squid' ? 'strike' : 'cannon')
      return
    }

    const available = MULTIPLAYER_MAX_ENEMY_SHOTS - 8 - enemyShotsRef.current.length
    if (enemy.cruiseManeuver === 'crossfire') {
      if (fireCruiseCrossfire(enemy, available, emitCommandBossShot)) enemy.fighterShotFlash = FIGHTER_FIRE_FLASH
    } else {
      fireRaidFighter(enemy, player, available, emitCommandBossShot)
    }
  }, [emitCommandBossShot,devilMuzzle])

  const beginCarrierRecovery = useCallback((targetStage: number, boss?: BossKind) => {
    collectPendingLevelUpRewards()
    const player = playerRef.current
    const guest = remotePlayerRef.current
    queuedBossRef.current = boss ?? null
    stopBossAttackAudio()
    carrierStopRef.current = {
      sourceStage: stageRef.current, targetStage, remaining: CARRIER_RECOVERY_SECONDS,
      ...(boss ? { boss } : { debrief: true as const }),
      firstInterception: !hostileContactSeenRef.current,
      hostStart: { x: player.x, y: player.y },
      guestStart: guest ? { x: guest.x, y: guest.y } : undefined,
    }
    carrierDeckAgeRef.current = 0
    bossMessageRef.current = null
    bossAlertRef.current = 0
    enemiesRef.current = []
    scoutCruiseRef.current.wings.length = 0
    enemyShotsRef.current = []
    shotsRef.current = []
    guestLocalShotsRef.current = []
    asteroidsRef.current = []
    meteorsRef.current = []
    ionStrikesRef.current = []
    wrecksRef.current = []
    powerUpsRef.current = []
    recycleSparkList(sparksRef.current)
    recycleRippleList(ripplesRef.current)
    burstIntroRef.current = null
    nukeStrikeRef.current = null
    godBarrageRef.current = null
    godMeleeStrikesRef.current = []
    devilAssistPlayerRef.current = null
    devilAssistMoveTargetRef.current = null
    devilAssistEntryRef.current = 0
    asteroidWarningRef.current = 0
    asteroidApproachRef.current.length = 0
    asteroidSpawnDelayRef.current = 0
    randomEventsRef.current.length = 0
    pointerTargetRef.current = null
    pointerVisualRef.current = null
    remotePointerTargetRef.current = null
    remotePointerVisualRef.current = null
    keysRef.current.clear()
    remoteKeysRef.current.clear()
    multiplayerHandledRemoteNukeRef.current = multiplayerRemoteNukeRef.current
    startRaidBgm(targetStage, 'hangar')
    syncSnapshot()
  }, [collectPendingLevelUpRewards, startRaidBgm, syncSnapshot])

  const updateGame = useCallback((dt: number) => {
    if (phaseRef.current !== 'playing') return
    const guestPilot=remotePlayerRef.current
    if (!burstIntroRef.current && guestPilot && multiplayerRemoteNukeRef.current > multiplayerHandledRemoteNukeRef.current) {
      multiplayerHandledRemoteNukeRef.current = multiplayerRemoteNukeRef.current
      activateNuke(guestPilot,remoteHeldSpecialRef.current)
    }
    const intro=burstIntroRef.current
    if (intro) {
      // No movement, weapons, countdowns, collisions or event-horizon
      // captures while the camera is off the field, for either pilot.
      const pilot=intro.second ? guestPilot : playerRef.current
      const finished=advanceBurstIntro(intro,dt)
      if (intro.model==='strikeFreedom' && pilot?.dragoons?.burst) {
        // Stay just short of the common damage tick until the lens is home.
        // Only deployment and aiming move while combat is suspended.
        const salvo=pilot.dragoons
        salvo.age=Math.min(HUNT_START-1e-4,intro.age)
        if (!finished) {
          const live=enemiesRef.current.filter(e=>e.hp>0 && e.y>=0 && e.y<HEIGHT &&
            (!flight.enabled || e.y<pilot.y-1) && !isRaidFighterPhased(e))
          advanceDragoons(salvo,0,pilot,flight,live,()=>{})
        }
      }
      if (!finished) return
      burstIntroRef.current=null
      if (pilot && intro.model!=='strikeFreedom' && getPlayerCoreLanderCombatModel(pilot,progressRef.current)===intro.model) {
        activateNuke(pilot,intro.model==='reborns' || intro.model==='epyon' || intro.model==='infiniteJustice',true)
      }
    }
    const stop = carrierStopRef.current
    if (stop?.remaining) {
      stop.remaining = Math.max(0, stop.remaining - dt)
      if (!stop.remaining) {
        servicePilot(playerRef.current, true)
        if (remotePlayerRef.current) servicePilot(remotePlayerRef.current, true)
        playerRef.current.engineBoost = 0
        if (remotePlayerRef.current) remotePlayerRef.current.engineBoost = 0
        carrierDeckAgeRef.current = 0
        phaseRef.current = 'briefing'
        startRaidBgm(stop.targetStage, 'hangar')
        syncSnapshot()
      }
      return
    }
    const school = schoolRef.current
    if (!stop && !school) journeyStageAgeRef.current += dt
    nearMissCooldownRef.current = Math.max(0, nearMissCooldownRef.current - dt)

    const player = playerRef.current
    // Physics stays host-authoritative. Each pilot uses the axes of their
    // own camera; portrait and landscape retain their original controls.
    const chaseCombat = flightViewRef.current === 'chase'
    const session = multiplayerSessionRef.current
    const ally = remotePlayerRef.current
    const allyChase = Boolean(ally && (sameScreenCoopRef.current ? chaseCombat :
      session && guestChaseRef.current === true && !session.players.some(p=>!supportsChase(p.shipKey))))
    const altitudeCombat = chaseCombat || allyChase
    // In mixed-camera rooms the common targets stay on the flat pilot's
    // plane. Chase pilots can still climb, dodge and aim into that plane.
    const levelField = Boolean(ally && chaseCombat !== allyChase)
    flight.begin(player, sceneryRunTokenRef.current, altitudeCombat, chaseCombat, chaseCombat, levelField)
    if (!chaseCombat) player.chaseY=undefined
    if (ally) {
      wingFlight.begin(ally, sceneryRunTokenRef.current, altitudeCombat, allyChase, allyChase, levelField)
      if (!allyChase) ally.chaseY=undefined
    }
    const scoreMult = scoreMultRef.current
    if(player.dragoonCooldown)player.dragoonCooldown=epyonCooldown(player.dragoonCooldown,dt)
    player.specialCooldown = player.epyon
      ? epyonCooldown(player.specialCooldown, dt)
      : Math.max(0, (player.specialCooldown ?? 0) - dt)
    if (player.epyon?.excaliburCooldown) player.epyon.excaliburCooldown=epyonCooldown(player.epyon.excaliburCooldown,dt)
    const remotePlayerForCooldown = remotePlayerRef.current
    tickPilotFx(player,dt)
    if(remotePlayerForCooldown)tickPilotFx(remotePlayerForCooldown,dt)
    if (player.fractureTime) updateFracture(player,dt)
    if (player.bayCycle) player.bayCycle = Math.max(0,player.bayCycle-dt) || undefined
    if (remotePlayerForCooldown?.fractureTime) updateFracture(remotePlayerForCooldown,dt)
    if (remotePlayerForCooldown?.bayCycle) remotePlayerForCooldown.bayCycle = Math.max(0,remotePlayerForCooldown.bayCycle-dt) || undefined
    if (remotePlayerForCooldown) {
      if(remotePlayerForCooldown.dragoonCooldown)
        remotePlayerForCooldown.dragoonCooldown=epyonCooldown(remotePlayerForCooldown.dragoonCooldown,dt)
      if(remotePlayerForCooldown.epyon?.excaliburCooldown)
        remotePlayerForCooldown.epyon.excaliburCooldown=epyonCooldown(remotePlayerForCooldown.epyon.excaliburCooldown,dt)
      remotePlayerForCooldown.specialCooldown = remotePlayerForCooldown.epyon
        ? epyonCooldown(remotePlayerForCooldown.specialCooldown, dt)
        : Math.max(0, (remotePlayerForCooldown.specialCooldown ?? 0) - dt)
    }
    nukeFlashRef.current = Math.max(0, nukeFlashRef.current - dt)
    asteroidWarningRef.current = Math.max(0, asteroidWarningRef.current - dt)
    if (nukeStrikeRef.current) {
      const strike = nukeStrikeRef.current
      const event = randomEventsRef.current.find(event => event.kind === 'rift')
      const hole = event && event.warning <= 0 ? getBlackHole(event) : null
      const from = hole ? strikePoint(strike) : null
      if(strike.focusKind) trackChaseStrike(strike,flight,enemiesRef.current,asteroidsRef.current,enemyShotsRef.current)
      strike.age = Math.min(strike.duration, strike.age + dt)
      const to = hole ? strikePoint(strike) : null
      if (event && hole && from && to && crossesEventHorizon(hole, from, to)) {
        recordBlackHoleCapture(event, hole, { kind: 'nuke', body: strike }, to, from)
        nukeStrikeRef.current = null
      } else if (strike.age >= strike.duration) {
        nukeStrikeRef.current = null
        detonateNuke(strike.targetX, strike.targetY, strike.targetLift)
      }
    }
    const activeBarrage = godBarrageRef.current
    if (activeBarrage) {
      activeBarrage.age = Math.min(activeBarrage.duration, activeBarrage.age + dt)
      // Player timers run later in this tick, before collision checks.
      if (activeBarrage.age >= activeBarrage.duration) finishBarrage(dt)
    }
    if (godMeleeStrikesRef.current.length > 0) {
      for (const strike of godMeleeStrikesRef.current) strike.age += dt
      compactInPlace(godMeleeStrikesRef.current, (strike) => strike.age < strike.duration)
    }
    if (stageClearRef.current > 0) {
      enemyTactics.retreat(enemiesRef.current,dt)
      const before = stageClearRef.current
      stageClearRef.current = Math.max(0, stageClearRef.current - dt)
      const remotePlayer = remotePlayerRef.current
      const devilAssistPlayer = devilAssistPlayerRef.current
      asteroidWarningRef.current = 0
      asteroidApproachRef.current.length = 0
      asteroidSpawnDelayRef.current = 0
      randomEventsRef.current.length = 0
      const nextStage = pendingNextStageRef.current
      const returningAfterVictory = victoryPendingRef.current && raidModeRef.current === 'campaign'
      const recovering = nextStage !== null && shouldRecoverAfterStage(raidModeRef.current, stageRef.current, nextStage)
      const ascent = planetClearProgress(before, stageRef.current, raidModeRef.current, enemiesRef.current)
      animateStageClearPlayer(player, dt, 50, pointerTargetRef.current, keysRef.current, ascent)
      if (recovering || returningAfterVictory) player.y = Math.max(62, player.y)
      if (remotePlayer) {
        animateStageClearPlayer(remotePlayer, dt, 58, remotePointerTargetRef.current, remoteKeysRef.current, ascent)
        if (recovering || returningAfterVictory) remotePlayer.y = Math.max(64, remotePlayer.y)
      }
      if (devilAssistPlayer) {
        animateStageClearPlayer(devilAssistPlayer, dt, devilAssistPlayer.x < 50 ? 38 : 62)
      }
      if (ascent !== undefined) {
        const small = (viewportMetricsRef.current?.cssWidth ?? 800) < 640
        followPlanetExit(player, enemiesRef.current, dt, small, landscapeRef.current, chaseCombat)
        if (remotePlayer) followPlanetExit(remotePlayer, enemiesRef.current, dt, small, landscapeRef.current, chaseCombat)
      }
      // The normal pickup loop is below this early-return branch. Keep boss
      // level rewards moving and collectible while the pilots fly to the bay.
      for (const powerUp of powerUpsRef.current) {
        if (powerUp.type !== 'levelup' || powerUp.y >= HEIGHT + 20) continue
        const target = getNearestLivingPlayer(powerUp)
        if (target.hp <= 0) continue
        const pull = Math.min(1, dt * 8)
        powerUp.x += (target.x - powerUp.x) * pull
        powerUp.y += (target.y - powerUp.y) * pull
        powerUp.spin += dt * 180
        const reach = powerUp.radius + getRaidPlayerHitRadius(target) + 4.2
        if (distSq(powerUp, target) <= reach * reach) collectLevelUpReward(powerUp, target)
      }
      compactInPlace(powerUpsRef.current, powerUp => powerUp.y < HEIGHT + 20)
      updateSparksInPlace(sparksRef.current, dt)
      updateRipplesInPlace(ripplesRef.current, dt)
      for (const enemy of enemiesRef.current) {
        if (enemy.isBoss && enemy.hp <= 0) {
          enemy.defeatTimer = Math.max(0, (enemy.defeatTimer ?? enemy.devilDefeatedTimer ?? STAGE_CLEAR_SECONDS) - dt)
          if (enemy.bossKind === 'devil') enemy.devilDefeatedTimer = enemy.defeatTimer
          if (enemy.bossArtStage !== undefined) {
            enemy.x += (enemy.id % 2 ? -3.5 : 3.5) * dt
            enemy.y += 4.2 * dt
          }
        }
      }
      if (before > 0 && stageClearRef.current <= 0) {
        collectPendingLevelUpRewards()
        if (victoryPendingRef.current) {
          victoryPendingRef.current = false
          if (returningAfterVictory) {
            beginCarrierRecovery(stageRef.current)
          } else {
            showRaidVictory()
          }
          return
        }
        const pendingNextStage = pendingNextStageRef.current
        if (coachOpeningRef.current && stageRef.current === 1 && pendingNextStage === 2) {
          coachOpeningRef.current = false
          setOpeningCue(null)
        }
        if (pendingNextStage !== null) {
          pendingNextStageRef.current = null
          if (recovering) {
            beginCarrierRecovery(pendingNextStage, pendingNextStage === NORMAL_RAID_DEVIL_BONUS_STAGE ? 'devil' : getCampaignBossKind(pendingNextStage))
            return
          }
          stageRef.current = pendingNextStage
          syncBossRushStageLevel(pendingNextStage)
          journeyStageAgeRef.current = 0
          scoutCruiseRef.current = createRaidScoutCruise()
          waveRef.current = pendingNextStage
          devilAssistPlayerRef.current = null
          devilAssistMoveTargetRef.current = null
          devilAssistEntryRef.current = 0
          startRaidBgm(stageRef.current, 'cruise')
        }
        orbitEntryRef.current = ascent !== undefined
        player.x = 50
        player.y = orbitEntryRef.current ? orbitStation(false) : HEIGHT + 12
        player.invuln = Math.max(player.invuln, getRaidStageEntrySeconds(stageRef.current, raidModeRef.current) + 0.35)
        enemiesRef.current = []
        asteroidsRef.current = []
        meteorsRef.current = []
        ionStrikesRef.current = []
        wrecksRef.current = []
        shotsRef.current = []
        enemyShotsRef.current = []
        godBarrageRef.current = null
        asteroidClusterTimerRef.current = raidModeRef.current === 'bossRush' ? 999 : getAsteroidClusterInterval()
        randomEventTimerRef.current = raidModeRef.current === 'bossRush' ? 999 : getRandomEventInterval()
        spawnLockRef.current = 1.2
        spawnTimerRef.current = 3.2
        formationTimerRef.current = 1.8
        wingSerialRef.current = 0
        reserveSerialRef.current = 0
        stageEntryRef.current = getRaidStageEntrySeconds(stageRef.current, raidModeRef.current)
        pointerTargetRef.current = null
        pointerVisualRef.current = null
        if (remotePlayer) {
          remotePlayer.x = 58
          remotePlayer.y = orbitEntryRef.current ? orbitStation(true) : HEIGHT + 14
          remotePlayer.invuln = Math.max(remotePlayer.invuln, getRaidStageEntrySeconds(stageRef.current, raidModeRef.current) + 0.35)
        }
        const nextDevilAssistPlayer = devilAssistPlayerRef.current
        if (nextDevilAssistPlayer) {
          nextDevilAssistPlayer.y = HEIGHT + 14
          nextDevilAssistPlayer.invuln = Math.max(nextDevilAssistPlayer.invuln, getRaidStageEntrySeconds(stageRef.current, raidModeRef.current) + 0.35)
        }
        remotePointerTargetRef.current = null
        remotePointerVisualRef.current = null
      }
      return
    }

    if (stageEntryRef.current > 0) {
      stageEntryRef.current = Math.max(0, stageEntryRef.current - dt)
      const entryProgress = 1 - stageEntryRef.current / getRaidStageEntrySeconds(stageRef.current, raidModeRef.current)
      const orbital = orbitEntryRef.current && !initialLaunchRef.current
      const easedEntry = sampleLaunchFlight(entryProgress, prefersRaidReducedMotion())
      if (initialLaunchRef.current) {
        const carrierKind = sortieCarrier(player.ship.key,remotePlayerRef.current?.ship.key)
        const underway = carrierKind === 'underway'
        const pairedDeck = !!remotePlayerRef.current
        const laneOffset = carrierKind === 'archangel' ? ARCHANGEL_LANE_OFFSET : 8
        const launchDuration = underway ? MESIAH_ENTRY_SECONDS : CARRIER_LAUNCH_SECONDS
        const age = launchDuration - stageEntryRef.current
        const flight = sampleCarrierLaunch(age, landscapeRef.current, prefersRaidReducedMotion(), (viewportMetricsRef.current?.cssHeight ?? 800) < 700, underway)
        player.x = pairedDeck ? flight.x - laneOffset : flight.x
        player.y = flight.y
        player.engineBoost = flight.engine * 1.2
        player.invuln = Math.max(player.invuln, .4)
        if (remotePlayerRef.current) {
          remotePlayerRef.current.x = flight.x + laneOffset
          remotePlayerRef.current.y = flight.y
          remotePlayerRef.current.engineBoost = player.engineBoost
          remotePlayerRef.current.invuln = Math.max(remotePlayerRef.current.invuln, .4)
        }
        if (stageEntryRef.current <= 0) {
          initialLaunchRef.current = false
          carrierStopRef.current = null
          startRaidBgm(stageRef.current, 'cruise')
          if (!stop) journeyStageAgeRef.current = 0
          if (coachOpeningRef.current) setOpeningCue(null)
          syncSnapshot()
        }
        pointerTargetRef.current = null
        pointerVisualRef.current = null
        remotePointerTargetRef.current = null
        remotePointerVisualRef.current = null
        return
      }
      player.engineBoost = Math.max(player.engineBoost ?? 0, .9)
      player.x += (50 - player.x) * Math.min(1, dt * 6.4)
      const entryStartY = HEIGHT + 12
      player.y = orbital ? orbitStation(false,entryProgress) : entryStartY + (82 - entryStartY) * easedEntry
      player.invuln = Math.max(player.invuln, 0.4)
      const remotePlayer = remotePlayerRef.current
      if (remotePlayer) {
        remotePlayer.x += (58 - remotePlayer.x) * Math.min(1, dt * 6.4)
        const allyEntryStartY = HEIGHT + 14
        remotePlayer.y = orbital ? orbitStation(true,entryProgress) : allyEntryStartY + (84 - allyEntryStartY) * easedEntry
        remotePlayer.invuln = Math.max(remotePlayer.invuln, 0.4)
      }
      const devilAssistPlayer = devilAssistPlayerRef.current
      if (devilAssistPlayer) {
        const assistTargetX = devilAssistPlayer.visualShipKey === 'spiegel' ? 62 : 38
        devilAssistPlayer.x += (assistTargetX - devilAssistPlayer.x) * Math.min(1, dt * 6.4)
        devilAssistPlayer.y = HEIGHT + 14 + (84 - (HEIGHT + 14)) * easedEntry
        devilAssistPlayer.invuln = Math.max(devilAssistPlayer.invuln, 0.4)
        devilAssistPlayer.engineBoost = Math.max(devilAssistPlayer.engineBoost ?? 0, 1.1)
      }
      if (orbital) {
        const small = (viewportMetricsRef.current?.cssWidth ?? 800) < 640
        followPlanetExit(player, enemiesRef.current, dt, small, landscapeRef.current, chaseCombat)
        if (remotePlayer) followPlanetExit(remotePlayer, enemiesRef.current, dt, small, landscapeRef.current, chaseCombat)
      }
      if (stageEntryRef.current <= 0) orbitEntryRef.current = false
      pointerTargetRef.current = null
      pointerVisualRef.current = null
      remotePointerTargetRef.current = null
      remotePointerVisualRef.current = null
      updateSparksInPlace(sparksRef.current, dt)
      updateRipplesInPlace(ripplesRef.current, dt)
      return
    }

    const previousPlayerX = player.x
    const previousPlayerY = player.y
    const playerInGodBarrage = castingBarrage(godBarrageRef.current, false)
    if (playerInGodBarrage) {
      player.x = playerInGodBarrage.startX
      player.y = playerInGodBarrage.startY
      player.invuln = Math.max(player.invuln, 0.16)
      pointerTargetRef.current = null
      pointerVisualRef.current = null
    }
    if (player.hp > 0 && !playerInGodBarrage) {
      const beforeLift = flight.lift
      if (flight.steering) player.y = flight.controlY
      if (touchStick.active) pointerTargetRef.current = touchStick.targetFor(player, GAMEPAD_POINTER_LEAD)
      movePlayerWithInput(player, dt, pointerTargetRef.current, keysRef.current, getPlayerCoreLanderCombatModel(player, progressRef.current))
      if (flight.steering) {
        flight.finishMove(player,previousPlayerY,dt,previousPlayerX,
          randomEventsRef.current.some(event => event.kind === 'rift' && event.warning <= 0))
        flight.sight(player,enemiesRef.current,(player.x-previousPlayerX)/Math.max(.001,dt),
          (flight.lift-beforeLift)/Math.max(.001,dt*.32),sampleCommandBossCloak)
      }
    }
    const remotePlayer = remotePlayerRef.current
    const previousRemoteX = remotePlayer?.x ?? 0
    const previousRemoteY = remotePlayer?.y ?? 0
    const remotePlayerInGodBarrage = castingBarrage(godBarrageRef.current, true)
    if (remotePlayerInGodBarrage && remotePlayer) {
      remotePlayer.x = remotePlayerInGodBarrage.startX
      remotePlayer.y = remotePlayerInGodBarrage.startY
      remotePlayer.invuln = Math.max(remotePlayer.invuln, 0.16)
      remotePointerTargetRef.current = null
      remotePointerVisualRef.current = null
    }
    if (remotePlayer && remotePlayer.hp > 0 && !remotePlayerInGodBarrage) {
      const beforeLift=wingFlight.lift
      if (wingFlight.steering) remotePlayer.y=wingFlight.controlY
      movePlayerWithInput(remotePlayer, dt, remotePointerTargetRef.current, remoteKeysRef.current, getPlayerCoreLanderCombatModel(remotePlayer, progressRef.current))
      if (wingFlight.steering) {
        wingFlight.finishMove(remotePlayer,previousRemoteY,dt,previousRemoteX,
          randomEventsRef.current.some(event => event.kind === 'rift' && event.warning <= 0))
        wingFlight.sight(remotePlayer,enemiesRef.current,(remotePlayer.x-previousRemoteX)/Math.max(.001,dt),
          (wingFlight.lift-beforeLift)/Math.max(.001,dt*.32),sampleCommandBossCloak)
      }
    }
    const devilAssistPlayer = devilAssistPlayerRef.current
    if (devilAssistPlayer && devilAssistPlayer.hp > 0) {
      const assistModel = getPlayerCoreLanderCombatModel(devilAssistPlayer, progressRef.current)
      if (devilAssistEntryRef.current > 0) {
        devilAssistEntryRef.current = Math.max(0, devilAssistEntryRef.current - dt)
        const entryProgress = 1 - devilAssistEntryRef.current / STAGE_ENTRY_SECONDS
        const easedEntry = 1 - Math.pow(1 - clamp(entryProgress, 0, 1), 3)
        const assistTargetX = devilAssistPlayer.visualShipKey === 'spiegel' ? 62 : 38
        devilAssistPlayer.x += (assistTargetX - devilAssistPlayer.x) * Math.min(1, dt * 5.2)
        devilAssistPlayer.y = HEIGHT + 14 + (84 - (HEIGHT + 14)) * easedEntry
        devilAssistPlayer.invuln = Math.max(devilAssistPlayer.invuln, 0.4)
        devilAssistPlayer.engineBoost = Math.max(devilAssistPlayer.engineBoost ?? 0, 1.12)
        devilAssistMoveTargetRef.current = { x: devilAssistPlayer.x, y: 84 }
      } else {
        const devilBoss = enemiesRef.current.find((enemy) => enemy.isBoss && enemy.bossKind === 'devil' && enemy.hp > 0) ?? null
        if (devilBoss) {
        const assistTime = performance.now() / 1000
        const exhausted = (devilAssistPlayer.godMeleeExhaust ?? 0) > 0
        const sideBias = assistModel === 'spiegel' ? 1 : -1
        const meleeRange = getGodGundamMeleeRange(devilAssistPlayer, assistModel)
        const meleeStandOff = clamp(meleeRange + devilBoss.radius - 9, 28, 39)
        const rangedStandOff = clamp(meleeRange + devilBoss.radius + 17, 48, 64)
        let desiredX = clamp(
          devilBoss.x +
            sideBias * (15 + Math.sin(assistTime * 0.72 + devilBoss.id) * 3.5) +
            Math.sin(assistTime * 0.48 + devilBoss.phase) * 8,
          12,
          88,
        )
        let desiredY = devilBoss.y > 0
          ? clamp(devilBoss.y + (exhausted ? rangedStandOff : meleeStandOff) + Math.cos(assistTime * 0.62) * 2.8, exhausted ? 62 : 48, exhausted ? 86 : 72)
          : 84
        let dodgeUrgency = 0
        if ((devilBoss.chargeTimer ?? 0) > 0) {
          const lanes: number[] = []
          forEachDevilBossBeamLane(devilBoss.chargeLane ?? 50, devilBoss.chargePattern ?? 'single', (lane) => lanes.push(lane))
          for (const lane of lanes) {
            if (Math.abs(desiredX - lane) < 11 || Math.abs(devilAssistPlayer.x - lane) < 12) {
              desiredX = clamp(lane + (devilAssistPlayer.x <= lane ? -17 : 17), 10, 90)
              desiredY = Math.max(desiredY, 62)
              dodgeUrgency = Math.max(dodgeUrgency, 1)
            }
          }
        }
        for (const shot of enemyShotsRef.current) {
          if ((shot.life ?? 1) <= 0) continue
          const dangerRadius = shot.kind === 'beam' ? 18 : 10
          const dx = devilAssistPlayer.x - shot.x
          const dy = devilAssistPlayer.y - shot.y
          const dangerSq = dangerRadius * dangerRadius
          if (dx * dx + dy * dy > dangerSq) continue
          const mag = Math.hypot(dx, dy) || 1
          desiredX = clamp(desiredX + (dx / mag) * (shot.kind === 'beam' ? 18 : 11), 9, 91)
          desiredY = clamp(desiredY + (dy / mag) * 8, 34, 88)
          dodgeUrgency = Math.max(dodgeUrgency, shot.kind === 'beam' ? 1 : 0.7)
        }
        const moveTarget = devilAssistMoveTargetRef.current ?? { x: devilAssistPlayer.x, y: devilAssistPlayer.y }
        const targetEase = Math.min(1, dt * (dodgeUrgency > 0 ? 3.7 : 1.55))
        moveTarget.x += (desiredX - moveTarget.x) * targetEase
        moveTarget.y += (desiredY - moveTarget.y) * targetEase
        devilAssistMoveTargetRef.current = moveTarget
        const leadX = moveTarget.x - devilAssistPlayer.x
        const leadY = moveTarget.y - devilAssistPlayer.y
        const leadDistance = Math.hypot(leadX, leadY)
        const maxLead = dodgeUrgency > 0 ? 8.5 : exhausted ? 5.8 : 5.2
        const pointerTarget = leadDistance > maxLead
          ? { x: devilAssistPlayer.x + (leadX / leadDistance) * maxLead, y: devilAssistPlayer.y + (leadY / leadDistance) * maxLead }
          : moveTarget
        movePlayerWithInput(devilAssistPlayer, dt, pointerTarget, DEVIL_ASSIST_KEYS, assistModel)
        } else if (stageRef.current === NORMAL_RAID_DEVIL_BONUS_STAGE && stageClearRef.current <= 0) {
        const idleTarget = devilAssistMoveTargetRef.current ?? { x: devilAssistPlayer.x, y: devilAssistPlayer.y }
        idleTarget.x += ((devilAssistPlayer.visualShipKey === 'spiegel' ? 62 : 38) - idleTarget.x) * Math.min(1, dt * 1.8)
        idleTarget.y += (84 - idleTarget.y) * Math.min(1, dt * 1.8)
        devilAssistMoveTargetRef.current = idleTarget
        movePlayerWithInput(devilAssistPlayer, dt, idleTarget, DEVIL_ASSIST_KEYS, assistModel)
        }
      }
    }

    const isSmallViewport = Boolean(viewportMetricsRef.current && viewportMetricsRef.current.cssWidth < 640)
    if (player.hp > 0 && !playerInGodBarrage) updatePlayerTimers(player, dt, enemiesRef.current, isSmallViewport, landscapeRef.current, flight.steering)
    if (remotePlayer && remotePlayer.hp > 0 && !remotePlayerInGodBarrage) updatePlayerTimers(remotePlayer, dt, enemiesRef.current, isSmallViewport, landscapeRef.current, wingFlight.steering)
    if (devilAssistPlayer && devilAssistPlayer.hp > 0) updatePlayerTimers(devilAssistPlayer, dt, enemiesRef.current, isSmallViewport, landscapeRef.current)
    if (getPlayerCoreLanderCombatModel(player, progressRef.current)) clearPickupLoadout(player)
    if (remotePlayer && getPlayerCoreLanderCombatModel(remotePlayer, progressRef.current)) clearPickupLoadout(remotePlayer)
    if (devilAssistPlayer && getPlayerCoreLanderCombatModel(devilAssistPlayer, progressRef.current)) clearPickupLoadout(devilAssistPlayer)
    if (player.hp > 0 && !playerInGodBarrage) firePlayer(player)
    if (remotePlayer && remotePlayer.hp > 0 && !remotePlayerInGodBarrage) firePlayer(remotePlayer)
    if (devilAssistPlayer && devilAssistPlayer.hp > 0 && devilAssistEntryRef.current <= 0 && (devilAssistPlayer.godMeleeCloak ?? 0) <= 0) firePlayer(devilAssistPlayer)
    const livingPlayersThisTick = remotePlayer
      ? (player.hp > 0 ? (remotePlayer.hp > 0 ? [player, remotePlayer] : [player]) : remotePlayer.hp > 0 ? [remotePlayer] : [])
      : (player.hp > 0 ? [player] : [])
    const getNearestLivingPlayerThisTick = (origin: Vec) => {
      let nearest: Player | null = null
      let nearestDistance = Infinity
      for (const livingPlayer of livingPlayersThisTick) {
        if (livingPlayer.hp <= 0) continue
        const distance = distSq(origin, livingPlayer)
        if (distance < nearestDistance) {
          nearest = livingPlayer
          nearestDistance = distance
        }
      }
      return nearest ?? player
    }

    const scoutCruise = scoutCruiseRef.current
    if (!school) scoutCruise.age += dt
    const scoutOpening = raidModeRef.current !== 'bossRush' && scoutCruise.age + 1e-6 < RAID_SCOUT_OPENING_SECONDS
    spawnLockRef.current = Math.max(0, spawnLockRef.current - dt)
    const rival = activeRival(enemiesRef.current)
    const rivalRoute = rivalRouteRef.current
    const interception = !school && !queuedBossRef.current && rivalRoute?.due(stageRef.current, raidModeRef.current)
    const rivalApproach = interception && bossTimerRef.current <= CRUISE_BOSS_APPROACH_SECONDS
    const rivalExit = rivalRoute?.engaged(stageRef.current) && bossTimerRef.current > 0 &&
      bossTimerRef.current <= RIVAL_EXIT_SECONDS && !queuedBossRef.current
    const canSpawnStageEnemies = !rival && !rivalExit && !rivalApproach && !school && raidModeRef.current !== 'bossRush' && spawnLockRef.current <= 0 && stageClearRef.current <= 0
    const events = randomEventsRef.current
    const ambushActive = events.some(event => event.kind === 'ambush')
    const eventBlocksBoss = ambushActive || ionStrikesRef.current.length > 0 ||
      events.some(event => event.kind === 'rift' || event.kind === 'solar' || event.kind === 'ion')
    if (!school && !ambushActive) {
      spawnTimerRef.current -= dt
      formationTimerRef.current -= dt
    }
    let bossActive = enemiesRef.current.some((enemy) => enemy.isBoss)
    if (!school && !bossActive && !rival && !ambushActive) {
      bossTimerRef.current = Math.max(0, bossTimerRef.current - dt)
    }
    if(!school && raidModeRef.current==='campaign')sortie.update(stageRef.current,journeyStageAgeRef.current,dt,
      !bossActive && bossTimerRef.current>CRUISE_BOSS_APPROACH_SECONDS,livingPlayersThisTick)
    const activeBossForBgm = bossActive ? enemiesRef.current.find((enemy) => enemy.isBoss) ?? null : null
    const desiredBgmMode: RaidBgmMode = bossActive ? 'boss' : rival || rivalExit ? 'rival' : enemiesRef.current.length > 0 ? 'combat' : 'cruise'
    if (!getGameSoundEnabled()) {
      if (raidBgmModeRef.current) stopRaidBgm()
    } else if (raidBgmModeRef.current !== desiredBgmMode || raidBgmStageRef.current !== stageRef.current || raidBgmBossKindRef.current !== (activeBossForBgm?.bossKind ?? null)) {
      startRaidBgm(stageRef.current, desiredBgmMode, activeBossForBgm?.bossKind ?? null)
    }
    powerDropCooldownRef.current = Math.max(0, powerDropCooldownRef.current - dt)
    const finalBoss = enemiesRef.current.find((enemy) => enemy.isBoss && enemy.bossKind === 'final' && enemy.hp > 0)
    if (finalBoss && finalBoss.y > 0 && stageClearRef.current <= 0) {
      finalBossSupportDropTimerRef.current = Math.max(0, finalBossSupportDropTimerRef.current - dt)
      if (finalBossSupportDropTimerRef.current <= 0) {
        let activeSupportDrops = 0
        for (const powerUp of powerUpsRef.current) {
          if (powerUp.type === 'repair' || powerUp.type === 'forcefield') activeSupportDrops += 1
          if (activeSupportDrops >= 2) break
        }
        if (activeSupportDrops < 1) {
          const hurtPlayer = player.hp < player.maxHp || (remotePlayerRef.current?.hp ?? 999) < (remotePlayerRef.current?.maxHp ?? 0)
          const dropChance = hurtPlayer ? 0.18 : 0.07
          if (Math.random() < dropChance) {
            const type: PowerKind = hurtPlayer && Math.random() < 0.62 ? 'repair' : 'forcefield'
            powerUpsRef.current.push({ id: powerId++, type, x: 12 + Math.random() * 76, y: -6, vy: 8.4, radius: type === 'forcefield' ? 3.4 : 3.1, spin: Math.random() * 360 })
          }
        }
        finalBossSupportDropTimerRef.current = 18 + Math.random() * 16
      }
    } else {
      finalBossSupportDropTimerRef.current = Math.min(finalBossSupportDropTimerRef.current, 18 + Math.random() * 12)
    }
    if (bossMessageRef.current !== 'incoming') {
      bossAlertRef.current = Math.max(0, bossAlertRef.current - dt)
    }

    if (!school && bossTimerRef.current <= 0 && !bossActive && !rival && !eventBlocksBoss && !scoutOpening) {
      // Intercept before resolution, including the Endless carrier roll.
      // The short approach timer stays frozen until the rival is defeated.
      if (interception && rivalRoute) {
        rivalRoute.engage(stageRef.current)
        const challenger = spawnEnemyAt(50, -8, waveRef.current, 0, 0, undefined, 'stalker')
        equipRival(challenger, rivalRoute.model)
        bossTimerRef.current = RIVAL_EXIT_SECONDS
        startRaidBgm(stageRef.current, 'rival')
        playGameSound('stinger')
      } else {
        const boss = queuedBossRef.current ?? resolveBossKind()
        if (!queuedBossRef.current && raidModeRef.current === 'endless' && shouldRecoverBeforeEndlessBoss(boss)) {
          beginCarrierRecovery(stageRef.current, boss)
          return
        }
        queuedBossRef.current = null
        spawnBoss(boss)
        bossActive = true
        bossTimerRef.current = 0
        waveRef.current += 1
      }
    }
    const authoredCruise = stageRef.current >= 2 && (raidModeRef.current === 'endless' || stageRef.current <= MAX_RAID_STAGE)
    const firstBlackHoleDue = raidModeRef.current === 'campaign' && !blackHoleSeenRef.current
      && stageRef.current >= FIRST_BLACK_HOLE_STAGE && stageRef.current <= MAX_RAID_STAGE
      && journeyStageAgeRef.current >= FIRST_BLACK_HOLE_CRUISE_SECONDS
    if (canSpawnStageEnemies && !bossActive && scoutCruise.age >= scoutCruise.nextWing
      && (scoutOpening || bossTimerRef.current > CRUISE_BOSS_APPROACH_SECONDS)) spawnScoutWing()
    if (canSpawnStageEnemies && !bossActive && !ambushActive && !scoutOpening) {
      if (authoredCruise) {
        if (formationTimerRef.current <= 0 && bossTimerRef.current > CRUISE_BOSS_APPROACH_SECONDS) {
          const interval = spawnCruiseEncounter()
          formationTimerRef.current = interval >= 4 ? interval + Math.random() * 1.1 : interval
        }
      } else {
        const combatLimit = isCoOpActive() ? 14 : 12
        if (formationTimerRef.current <= 0) {
          spawnFormation(combatLimit)
          formationTimerRef.current = getRaidStageEncounter(stageRef.current).interval
        }
        if (spawnTimerRef.current <= 0) {
          if (enemiesRef.current.length < combatLimit) {
            const variant = getRaidReserveVariant(stageRef.current, reserveSerialRef.current++)
            spawnEnemyAt(16 + Math.random() * 68, -6, waveRef.current, Math.floor(Math.random() * 4), 0, { variant })
          }
          spawnTimerRef.current = getRaidStageEncounter(stageRef.current).interval * 0.62
        }
      }
    }
    const cruiseApproach = authoredCruise && bossTimerRef.current <= CRUISE_BOSS_APPROACH_SECONDS
    if (canSpawnStageEnemies && !bossActive && stageRef.current >= 2) {
      if (asteroidSpawnDelayRef.current > 0) {
        asteroidSpawnDelayRef.current = Math.max(0, asteroidSpawnDelayRef.current - dt)
        if (asteroidSpawnDelayRef.current <= 0) {
          spawnAsteroidCluster()
          asteroidClusterTimerRef.current = getAsteroidClusterInterval()
        }
      } else if (!cruiseApproach) {
        asteroidClusterTimerRef.current = Math.max(0, asteroidClusterTimerRef.current - dt)
        if (asteroidClusterTimerRef.current === 0 && asteroidsRef.current.length < MAX_ASTEROIDS) {
          asteroidApproachRef.current = planAsteroidCluster()
          asteroidWarningRef.current = ASTEROID_CLUSTER_WARNING_SECONDS
          asteroidSpawnDelayRef.current = ASTEROID_CLUSTER_SPAWN_DELAY_SECONDS
          playGameSound('countdown')
        }
      }
    } else if (asteroidSpawnDelayRef.current > 0) {
      asteroidApproachRef.current.length = 0
      asteroidSpawnDelayRef.current = 0
      asteroidWarningRef.current = 0
    }

    let blackHole: ReturnType<typeof getBlackHole> | null = null
    for (const activeRandomEvent of events) {
      activeRandomEvent.warning = Math.max(0, activeRandomEvent.warning - dt)
      if (activeRandomEvent.warning <= 0) {
        activeRandomEvent.age += dt
        if (activeRandomEvent.age >= activeRandomEvent.duration) continue
        activeRandomEvent.spawnIn = Math.max(0, (activeRandomEvent.spawnIn ?? 0) - dt)

        if (activeRandomEvent.kind === 'meteor' && activeRandomEvent.spawnIn <= 0) {
          const spawnCount = Math.min(MAX_METEORS - meteorsRef.current.length, stageRef.current >= 9 ? 2 : 1)
          for (let index = 0; index < spawnCount; index += 1) {
            const x = 8 + Math.random() * 84
            meteorsRef.current.push({
              id: meteorId++,
              x,
              y: -10 - index * 7,
              vx: (Math.random() - 0.5) * 13,
              vy: 36 + Math.random() * 18 + stageRef.current * 0.35,
              radius: 1.15 + Math.random() * 1.05,
              life: 6.8,
              phase: Math.random() * Math.PI * 2,
            })
          }
          activeRandomEvent.spawnIn = 0.58 + Math.random() * 0.18
        } else if (activeRandomEvent.kind === 'ion' && activeRandomEvent.spawnIn <= 0) {
          const volley = Math.floor((activeRandomEvent.age + dt) / ION_VOLLEY_SPACING)
          if (activeRandomEvent.age + ION_STRIKE_WARMUP < activeRandomEvent.duration && ionStrikesRef.current.length < MAX_ION_STRIKES) {
            const pilot = livingPlayersThisTick[Math.floor(volley / 2) % 2] ?? livingPlayersThisTick[0] ?? player
            const seed = activeRandomEvent.seed + volley * 2.34
            ionStrikesRef.current.push({
              id: ionStrikeId++,
              x: volley % 2 === 0 ? clamp(pilot.x + Math.sin(seed) * 3, 10, 90) : 50 + Math.sin(seed) * 35,
              width: 8.4,
              warmup: ION_STRIKE_WARMUP,
              life: ION_STRIKE_DURATION,
              duration: ION_STRIKE_DURATION,
            })
          }
          activeRandomEvent.spawnIn = ION_VOLLEY_SPACING
        } else if (activeRandomEvent.kind === 'wreck' && activeRandomEvent.spawnIn <= 0 && wrecksRef.current.length < MAX_WRECKS) {
          const leftEntry = Math.random() < 0.5
          const hp = 170 + stageRef.current * 18 + getPowerScore(player) * 5
          const variant = pickGameplayWreckVariant(Math.random(), lastWreckVariantRef.current)
          lastWreckVariantRef.current = variant
          const variantData = getDerelictWreckVariantData(variant)
          const scale = 0.92 + Math.random() * 0.22
          wrecksRef.current.push({
            id: wreckId++,
            x: leftEntry ? 18 + Math.random() * 8 : 82 - Math.random() * 8,
            y: -Math.hypot(variantData.width,variantData.height)*scale*.6-4,
            vx: leftEntry ? 1.3 + Math.random() * 1.2 : -1.3 - Math.random() * 1.2,
            vy: 12,
            entering: true,
            width: variantData.width * scale,
            height: variantData.height * scale,
            hp,
            maxHp: hp,
            phase: Math.random() * Math.PI * 2,
            variant,
            rotation: variantData.rotation + (leftEntry ? 0 : Math.PI) + (Math.random() - 0.5) * 7 * DEG,
          })
          activeRandomEvent.spawnIn = 999
        } else if (activeRandomEvent.kind === 'ambush' && !bossActive && !scoutOpening && activeRandomEvent.spawnIn <= 0) {
          const ambushWave = activeRandomEvent.ambushWave ?? 0
          let liveEnemies = 0
          let liveElites = 0
          for (const enemy of enemiesRef.current) {
            if (enemy.hp <= 0) continue
            liveEnemies += 1
            if (enemy.isMiniBoss) liveElites += 1
          }
          const difficulty = raidDifficultyRef.current
          const count = getRaidAmbushWaveSize(difficulty, ambushWave, liveEnemies)
          const elite = ambushWave === 1 && difficulty !== 'easy' && liveElites < getMaxActiveEliteEnemies(stageRef.current, isCoOpActive())
            ? pickEliteEnemyKind(stageRef.current, waveRef.current, 0) : null
          for (let index = 0; index < count; index++) {
            const lane = getRaidAmbushLane(activeRandomEvent.seed, ambushWave, index)
            const pattern = (index + ambushWave) % 3
            spawnEnemyAt(lane, -5 - index * 3.2, waveRef.current, pattern, index, undefined, index === count - 1 ? elite : null)
          }
          activeRandomEvent.ambushWave = ambushWave + 1
          activeRandomEvent.spawnIn = ambushWave >= 2 ? activeRandomEvent.duration : RAID_AMBUSH_WAVE_SPACING
        }

        if (activeRandomEvent.kind === 'rift') {
          if (activeRandomEvent.captures) compactInPlace(activeRandomEvent.captures,
            capture => capture.kind === 'pilot' || activeRandomEvent.age - capture.at < BLACK_HOLE_CAPTURE_SECONDS)
          blackHole = getBlackHole(activeRandomEvent)
          const from = { x: previousPlayerX, y: previousPlayerY }
          const remoteFrom = { x: previousRemoteX, y: previousRemoteY }
          if (player.hp > 0 && !playerInGodBarrage && !isDuelBurst(player)
            && (crossesEventHorizon(blackHole, from, player) || pullIntoBlackHole(player, blackHole, dt, 34))) {
            recordBlackHoleCapture(activeRandomEvent, blackHole, { kind: 'pilot', body: compactPlayer(player), remote: false }, player, from)
            destroyPlayer(player, blackHole)
          }
          if (remotePlayer && remotePlayer.hp > 0 && !remotePlayerInGodBarrage && !isDuelBurst(remotePlayer)
            && (crossesEventHorizon(blackHole, remoteFrom, remotePlayer) || pullIntoBlackHole(remotePlayer, blackHole, dt, 34))) {
            recordBlackHoleCapture(activeRandomEvent, blackHole, { kind: 'pilot', body: compactPlayer(remotePlayer), remote: true }, remotePlayer, remoteFrom)
            destroyPlayer(remotePlayer, blackHole)
          }
          if (player.hp <= 0 && (!remotePlayer || remotePlayer.hp <= 0)) return
        }
      }
    }
    compactInPlace(events, event => event.age < event.duration)
    const riftEvent = events.find(event => event.kind === 'rift')
    const solarEvent = events.find(event => event.kind === 'solar')
    if (canSpawnStageEnemies && !bossActive && !cruiseApproach) {
      const forceLocalDerelictWreck = shouldForceLocalDerelictWreckTest(stageRef.current, raidModeRef.current) && !localDerelictWreckTestTriggeredRef.current
      if (stageRef.current >= 2 || forceLocalDerelictWreck) {
        randomEventTimerRef.current = Math.max(0, randomEventTimerRef.current - dt)
      }
      if (firstBlackHoleDue && events.length < MAX_CONCURRENT_RAID_EVENTS && !riftEvent) startRandomRaidEvent('rift')
      if (randomEventTimerRef.current === 0 && events.length < MAX_CONCURRENT_RAID_EVENTS && (stageRef.current >= 2 || forceLocalDerelictWreck)) {
        const kind = forceLocalDerelictWreck
          ? 'wreck' : pickNextRandomRaidEventKind(stageRef.current, stageRef.current % 2 === 0, lastRandomEventKindRef.current, events)
        if (kind) {
          if (forceLocalDerelictWreck) localDerelictWreckTestTriggeredRef.current = true
          startRandomRaidEvent(kind)
          randomEventTimerRef.current = getRandomEventInterval()
        }
      }
    }

    const now = performance.now()
    const nowSeconds = now / 1000
    const asteroidDriftTime = now / 900

    let hasHomingShot = false
    for (const shot of shotsRef.current) {
      if (shot.kind === 'homing') {
        hasHomingShot = true
        break
      }
    }
    let homingTargets: Map<number, Enemy> | null = null
    if (hasHomingShot) {
      homingTargets = homingTargetsRef.current
      homingTargets.clear()
      for (const enemy of enemiesRef.current) {
        if (enemy.hp > 0 && enemy.y >= -10) homingTargets.set(enemy.id, enemy)
      }
    }

    const shots = shotsRef.current
    let liveShotCount = 0
    for (const shot of shots) {
      if (shot.kind==='epyonLash') {
        if (shot.life!==1) continue
        shot.life=0
        shots[liveShotCount++]=shot
        continue
      }
      if (flight.enabled) flight.track(shot,false,player,enemiesRef.current)
      if (shot.kind === 'homing') {
        shot.retargetTime = Math.max(0, (shot.retargetTime ?? 0) - dt)
        let target = shot.homingTargetId && homingTargets ? homingTargets.get(shot.homingTargetId) ?? null : null

        if (!target || shot.retargetTime <= 0) {
          target = acquireHomingTarget(shot, enemiesRef.current)
          shot.homingTargetId = target?.id
          shot.retargetTime = HOMING_RETARGET_SECONDS + (shot.id % 7) * HOMING_RETARGET_STAGGER_SECONDS
        }

        if (target) {
          if (flight.enabled) flight.guide(shot,target,dt)
          const aimX = target.x - shot.x
          const aimY = target.y - shot.y
          const mag = Math.sqrt((aimX) * (aimX) + (aimY) * (aimY)) || 1
          const speed = homingCruiseSpeed(shot.vx, shot.vy)
          const turn = Math.min(1, (shot.turn ?? 8) * dt)
          shot.vx += ((aimX / mag) * speed - shot.vx) * turn
          shot.vy += ((aimY / mag) * speed - shot.vy) * turn
        }
      }
      if (shot.kind === 'beam' && shot.angle !== undefined && shot.spin) {
        shot.angle += shot.spin * dt
      }
      const shotX = shot.x, shotY = shot.y
      if (!advanceRaidEventShot(shot, dt, blackHole)) {
        if (blackHole && riftEvent) recordBlackHoleCapture(riftEvent, blackHole,
          { kind: 'shot', body: shot, hostile: false }, shot, { x: shotX, y: shotY })
        continue
      }
      if (shot.y > -10 && shot.y < HEIGHT + 10 && shot.x > -10 && shot.x < WIDTH + 10) {
        shots[liveShotCount] = shot
        liveShotCount += 1
      }
    }
    shots.length = liveShotCount

    const expiredSquidBubbles = expiredSquidBubblesRef.current
    expiredSquidBubbles.length = 0
    const enemyShots = enemyShotsRef.current
    let liveEnemyShotCount = 0
    for (const shot of enemyShots) {
      // Once a round has cleared the cockpit it cannot turn back, split
      // behind the camera, or use up a slot for the next incoming volley.
      if (flight.enabled && shot.kind !== 'beam' && shot.y > Math.max(player.y,remotePlayer?.y ?? player.y) + shot.radius + 4) continue
      if (flight.enabled) flight.track(shot,true,getNearestLivingPlayerThisTick(shot),enemiesRef.current)
      if (shot.life !== undefined) {
        shot.life = Math.max(0, shot.life - dt)
        if (shot.life <= 0) {
          if (shot.kind === 'squidBubble' && (shot.splitLevel ?? 0) < 5) expiredSquidBubbles.push({ ...shot })
          continue
        }
      }
      if (shot.kind === 'beam' && shot.angle !== undefined && shot.spin) {
        shot.angle += shot.spin * dt
      }
      if (shot.kind === 'squidBubble') {
        shot.retargetTime = Math.max(0, (shot.retargetTime ?? 0) - dt)
        if (shot.bubbleRecoilRecovery) shot.bubbleRecoilRecovery = Math.max(0, shot.bubbleRecoilRecovery - dt)
        const target = getNearestLivingPlayerThisTick(shot)
        const coasting = flight.enabled && target.y-shot.y < 15
        if (flight.enabled && !coasting) flight.guide(shot,target,dt)
        const aimX = target.x - shot.x
        const aimY = target.y - shot.y
        const mag = Math.sqrt((aimX) * (aimX) + (aimY) * (aimY)) || 1
        const level = shot.splitLevel ?? 0
        const speed = 8.8 + level * 2.9
        const turn = coasting ? 0 : Math.min(1, dt * (1.05 + level * 0.12))
        shot.vx += ((aimX / mag) * speed - shot.vx) * turn
        shot.vy += ((aimY / mag) * speed - shot.vy) * turn
      }
      const shotX = shot.x, shotY = shot.y
      if (!advanceRaidEventShot(shot, dt, blackHole)) {
        if (blackHole && riftEvent) recordBlackHoleCapture(riftEvent, blackHole,
          { kind: 'shot', body: shot, hostile: true }, shot, { x: shotX, y: shotY })
        continue
      }
      const beamMargin = shot.kind === 'beam' && shot.life !== undefined ? 120 : shot.kind === 'poisonCloud' || shot.kind === 'squidBubble' ? 24 : 12
      if (shot.kind === 'poisonCloud') {
        shot.vx += Math.sin(nowSeconds * 1.4 + shot.id) * dt * 1.6
      }
      if (shot.y > -beamMargin && shot.y < HEIGHT + beamMargin && shot.x > -12 && shot.x < WIDTH + 12) {
        enemyShots[liveEnemyShotCount] = shot
        liveEnemyShotCount += 1
      }
    }
    enemyShots.length = liveEnemyShotCount

    const asteroids = asteroidsRef.current
    let liveAsteroidCount = 0
    for (const asteroid of asteroids) {
      asteroid.x += asteroid.vx * dt
      asteroid.y += asteroid.vy * dt
      const beforePull = blackHole ? { x: asteroid.x, y: asteroid.y } : asteroid
      if (blackHole && pullIntoBlackHole(asteroid, blackHole, dt, 66)) {
        if (riftEvent) recordBlackHoleCapture(riftEvent, blackHole, { kind: 'asteroid', body: asteroid }, asteroid, beforePull)
        continue
      }
      asteroid.spin += asteroid.spinSpeed * dt
      asteroid.vx += Math.sin(asteroidDriftTime + asteroid.phase) * dt * (asteroid.tier === 2 ? 1.1 : 1.8)
      const xPadding = Math.max(5, asteroid.radius * 0.72)
      const yPadding = Math.max(7, asteroid.radius * 0.5)
      const minX = xPadding
      const maxX = WIDTH - xPadding
      const minY = yPadding
      const maxY = HEIGHT - yPadding
      if (asteroid.x < minX || asteroid.x > maxX) {
        const rebound = Math.max(6, Math.abs(asteroid.vx) * 0.78)
        asteroid.x = clamp(asteroid.x, minX, maxX)
        asteroid.vx = asteroid.x <= minX ? rebound : -rebound
      }
      if (asteroid.y > maxY) {
        asteroid.y = maxY
        asteroid.vy = -Math.max(8, Math.abs(asteroid.vy) * 0.76)
      } else if (asteroid.y < minY && asteroid.vy < 0) {
        asteroid.y = minY
        asteroid.vy = Math.max(8, Math.abs(asteroid.vy) * 0.76)
      }
      if (asteroid.hp > 0 && asteroid.y > -asteroid.radius - 20) {
        asteroids[liveAsteroidCount] = asteroid
        liveAsteroidCount += 1
      }
    }
    asteroids.length = liveAsteroidCount

    const meteors = meteorsRef.current
    let liveMeteorCount = 0
    for (const meteor of meteors) {
      meteor.x += meteor.vx * dt
      meteor.y += meteor.vy * dt
      const beforePull = blackHole ? { x: meteor.x, y: meteor.y } : meteor
      if (blackHole && pullIntoBlackHole(meteor, blackHole, dt, 66)) {
        if (riftEvent) recordBlackHoleCapture(riftEvent, blackHole, { kind: 'meteor', body: meteor }, meteor, beforePull)
        continue
      }
      meteor.life -= dt
      meteor.vx += Math.sin(nowSeconds * 1.7 + meteor.phase) * dt * 1.7
      if (meteor.life > 0 && meteor.y < HEIGHT + 18 && meteor.x > -18 && meteor.x < WIDTH + 18) {
        meteors[liveMeteorCount] = meteor
        liveMeteorCount += 1
      }
    }
    meteors.length = liveMeteorCount

    const ionStrikes = ionStrikesRef.current
    let liveIonStrikeCount = 0
    for (const strike of ionStrikes) {
      if (strike.warmup > 0) {
        strike.warmup = Math.max(0, strike.warmup - dt)
      } else {
        strike.life -= dt
      }
      if (strike.life > 0) {
        ionStrikes[liveIonStrikeCount] = strike
        liveIonStrikeCount += 1
      }
    }
    ionStrikes.length = liveIonStrikeCount

    const wrecks = wrecksRef.current
    let liveWreckCount = 0
    for (const wreck of wrecks) {
      updateDerelictWreckMotion(wreck, dt, nowSeconds)
      const beforePull = blackHole ? { x: wreck.x, y: wreck.y } : wreck
      if (blackHole && pullIntoBlackHole(wreck, blackHole, dt, 49)) {
        if (riftEvent) recordBlackHoleCapture(riftEvent, blackHole, { kind: 'wreck', body: wreck }, wreck, beforePull)
        continue
      }
      if (wreck.hp > 0) {
        wrecks[liveWreckCount] = wreck
        liveWreckCount += 1
      }
    }
    wrecks.length = liveWreckCount

    const distress = orders.update(enemiesRef.current,asteroidsRef.current,livingPlayersThisTick,
      stageRef.current,sceneryRunTokenRef.current,dt)
    if (distress && canSpawnStageEnemies && !bossActive && !ambushActive && !scoutOpening &&
      bossTimerRef.current > CRUISE_BOSS_APPROACH_SECONDS && enemiesRef.current.length < RAID_STAGE_ENEMY_LIMIT) {
      spawnEnemyAt(clamp(distress.x,12,88),-6,waveRef.current,0,distress.trainSlot+1,
        { variant:LEGACY_FIGHTER_COUNT+4, squadId:distress.squadId },null)
    }
    const enemies = enemiesRef.current
    let reinforcements: Enemy[] | undefined
    let liveEnemyCount = 0
    enemyTactics.update(enemies,dt,stageRef.current,sceneryRunTokenRef.current,player.hp>0?player:remotePlayerRef.current ?? player)
    const fighterDifficulty = raidDifficultyRef.current
    const fighterCadence = fighterDifficulty === 'easy' ? 1.23 : fighterDifficulty === 'expert' ? .84 : fighterDifficulty === 'hard' ? .92 : 1
    const sustainedCadence = fighterCadence * getRaidFighterVolleyScale(enemies)
    flight.advanceFire(dt)
    for (const enemy of enemies) {
      if (enemy.rival && enemy.hp <= 0) {
        if (!enemy.rivalExit) beginRivalExit(enemy)
        if (advanceRivalExit(enemy, dt)) enemies[liveEnemyCount++] = enemy
        continue
      }
      if (!enemy.isBoss && enemy.hp <= 0) {
        const defeatTimer = Math.max(0, (enemy.defeatTimer ?? 0) - dt)
        if (defeatTimer > 0) {
          enemy.defeatTimer = defeatTimer
          enemy.hitFlash = Math.max(enemy.hitFlash ?? 0, defeatTimer)
          enemies[liveEnemyCount] = enemy
          liveEnemyCount += 1
        }
        continue
      }
      if (enemy.trainingTarget) {
        enemy.hitFlash = Math.max(0, (enemy.hitFlash ?? 0) - dt)
        enemies[liveEnemyCount++] = enemy
        continue
      }
      if(enemy.egnerTime && !enemy.isBoss){
        enemy.egnerTime=Math.max(0,enemy.egnerTime-dt)
        if(!enemy.isMiniBoss && !enemy.eliteFighter || enemy.egnerTime%.05>.017){
          enemies[liveEnemyCount++]=enemy
          continue
        }
      }
      if (enemy.rival) {
        const target = getNearestLivingPlayerThisTick(enemy)
        const first = enemyShotsRef.current.length
        const action = advanceRival(enemy, target, shotsRef.current, dt, fighterCadence,
          MULTIPLAYER_MAX_ENEMY_SHOTS - 8 - first, emitCommandBossShot,
          flight.enabled && !flight.levelField ? flight.pilotLift(target) : undefined,
          wingFiring(player.wingBeam) ? wingRay(player, flight) : undefined,
          remotePlayer && wingFiring(remotePlayer.wingBeam) ? wingRay(remotePlayer, flight) : undefined)
        if (action === 'aim') {
          if (flight.enabled) flight.commit(enemy, target)
          markBossAttack(enemy, 'charge', enemy.rivalVolley!.warning)
        } else if (action === 'mark') {
          markBossAttack(enemy, 'charge', enemy.rivalStrike!.warning)
        } else if (action === 'impact') {
          const mark = enemy.rivalStrike!
          const beam = mark.weapon === 'buster' || mark.weapon === 'dragoons'
          markBossAttack(enemy, beam ? 'beam' : 'strike')
          addRipple(mark.x, mark.y, beam ? '#7affff' : '#ff6252', 10, mark.lift)
          spawnSparks(mark.x, mark.y, '#ffc36b', 16, 5, 0, mark.lift)
          for (const pilot of livingPlayersThisTick) {
            if (strikeHits(mark, pilot, flight.pilotLift(pilot))) damagePlayer(1, pilot, mark, beam ? 'beam' : 'impact')
          }
        } else if (action === 'charge') {
          enemy.chargeTimer = flight.windup(enemy, enemy.chargeTimer, target)
          markBossAttack(enemy, 'charge', enemy.chargeTimer)
        } else if (action === 'fire') {
          if (flight.chase && enemy.y >= target.y) enemyShotsRef.current.length = first
          else {
            flight.registerVolley(enemy, enemyShotsRef.current, first, target, enemies, true)
            if ((enemy.rivalVolley?.round ?? 1) === 1)
              markBossAttack(enemy, enemy.rival === 'epyon' ? 'strike' : 'cannon')
          }
        }
        enemies[liveEnemyCount++] = enemy
        continue
      }
      if (blackHole && !enemy.isBoss && crossesEventHorizon(blackHole, enemy)) {
        if (riftEvent) recordBlackHoleCapture(riftEvent, blackHole, { kind: 'enemy', body: enemy }, enemy)
        continue
      }
      if (enemy.cruiseEliteAge !== undefined) {
        enemy.cruiseEliteAge += dt
        if (cruiseEliteShouldWithdraw(enemy.cruiseEliteAge, bossTimerRef.current)) {
          enemy.chargeTimer = 0
          enemy.vy = -30
          enemy.y += dt * enemy.vy
          if (blackHole && pullIntoBlackHole(enemy, blackHole, dt, 85)) {
            if (riftEvent) recordBlackHoleCapture(riftEvent, blackHole, { kind: 'enemy', body: enemy }, enemy)
            continue
          }
          if (enemy.y > -26) enemies[liveEnemyCount++] = enemy
          continue
        }
      }
      const t = nowSeconds + enemy.phase
      const commandProfile = getCommandBossProfile(enemy)
      const salvoStart = enemyShotsRef.current.length
      const releasing = flight.enabled && (enemy.chargeTimer>0 || enemy.bossAttackState==='warning' || enemy.bossAttackState==='burst')
      const bossKind = enemy.bossKind ?? 'carrier'
      const bossRushAggressive = enemy.isBoss && raidModeRef.current === 'bossRush'
      const special = enemy.isBoss && !commandProfile
      const pilot = special ? watchBossTarget(enemy,livingPlayersThisTick,player,dt) :
        isCoOpActive() ? getNearestLivingPlayerThisTick(enemy) : player
      if (special) enemy.bossEncounterAge = (enemy.bossEncounterAge ?? 0)+dt
      const bossMotionT = (special ? enemy.bossEncounterAge! : nowSeconds) *
        (bossRushAggressive ? BOSS_RUSH_MOTION_SCALE : 1) + enemy.phase
      const bossFireDrain = bossRushAggressive ? BOSS_RUSH_SPECIAL_RECHARGE_SCALE : 1
      const bossAttackCooldownScale = bossRushAggressive ? BOSS_RUSH_ATTACK_COOLDOWN_SCALE : 1
      if (enemy.isBoss && enemy.hp > 0) playBossCriticalStinger(enemy)
      const finalRage = bossKind === 'final' ? clamp((0.55 - enemy.hp / Math.max(1, enemy.maxHp)) / 0.55, 0, 1) : 0
      let bossX = !enemy.isBoss || (commandProfile && enemy.bossEncounterAge !== undefined) ? enemy.x :
        bossKind === 'devil' ? 50 :
          bossKind === 'carrier' ? 50 + Math.sin(bossMotionT * 0.7) * 26 :
            bossKind === 'orb' ? 50 + Math.sin(bossMotionT * 1.4) * 18 :
              bossKind === 'squid' ? 50 + Math.sin(bossMotionT * 0.58) * 23 + Math.sin(bossMotionT * 1.4) * 4 :
                bossKind === 'snake' ? 50 + Math.sin(bossMotionT * 1.05) * 34 + Math.sin(bossMotionT * 2.1) * 6 :
                  bossKind === 'serpent' ? 50 + Math.sin(bossMotionT * 0.9) * 32 :
                    bossKind === 'mantis' ? 50 + Math.sin(bossMotionT * 1.7) * 24 :
                      bossKind === 'hydra' ? 50 + Math.sin(bossMotionT * 0.62) * 26 + Math.sin(bossMotionT * 1.8) * 5 :
                        bossKind === 'gate' ? 50 + Math.sin(bossMotionT * 0.38) * 14 :
                          bossKind === 'final' ? 50 + Math.sin(bossMotionT * (0.26 + finalRage * 0.08)) * (24 + finalRage * 2.5) + Math.sin(bossMotionT * (0.92 + finalRage * 0.18)) * (3.5 + finalRage * 1.5) :
                            50 + Math.sin(bossMotionT * 0.42) * 30
      let bossYTarget = !enemy.isBoss ? enemy.y :
        bossKind === 'devil' ? 21 + Math.sin(bossMotionT * 0.42) * 1.8 :
          bossKind === 'final' ? 17 + Math.sin(bossMotionT * (0.52 + finalRage * 0.16)) * (2.2 + finalRage * 0.9) :
            bossKind === 'squid' ? 18 + Math.sin(bossMotionT * 0.75) * 3 :
              bossKind === 'snake' ? 19 + Math.sin(bossMotionT * 1.3) * 4 :
                bossKind === 'super' ? 20 + Math.sin(bossMotionT * 0.8) * 3 :
                  bossKind === 'gate' ? 18 + Math.sin(bossMotionT * 0.65) * 2 :
                    bossKind === 'hydra' ? 19 + Math.cos(bossMotionT * 0.9) * 4 :
                      bossKind === 'mantis' ? 19 + Math.sin(bossMotionT * 1.4) * 5 :
                        bossKind === 'serpent' ? 20 + Math.cos(bossMotionT * 1.1) * 5 :
                          bossKind === 'orb' ? 17 + Math.sin(bossMotionT * 1.8) * 4 :
                            18
      if (special && bossKind!=='devil') {
        // Keep the origin fixed from the first warning through release. Between
        // attacks the squid boxes the pilot in, the serpent hunts the flank,
        // and the mothership sails counter to the pilot's lateral position.
        const style = enemy.mirageKind ?? bossKind
        const offset = style==='snake' ? (pilot.x-50)*.34 : style==='squid' ? (pilot.x-50)*.25 : (50-pilot.x)*.19
        const speed = style==='snake' ? 46 : style==='squid' ? 22 : 16
        bossX = enemy.x + clamp(bossX+offset-enemy.x,-speed*dt,speed*dt)
        if (enemy.chargeTimer>0) { bossX=enemy.x; bossYTarget=enemy.y }
      }
      const ordinaryEnemy = !enemy.isBoss && !enemy.isMiniBoss
      const fighter = ordinaryEnemy ? getRaidFighter(enemy.variant) : undefined
      const assignedPilot = enemy.wingPilot === undefined ? undefined : livingPlayersThisTick[enemy.wingPilot]
      const fighterTarget = ordinaryEnemy ? assignedPilot ?? getNearestLivingPlayerThisTick(enemy) : undefined
      if (fighter && fighterTarget) {
        enemy.formationAge = (enemy.formationAge ?? 0) + dt
        commitRaidFighterManeuver(enemy, fighterTarget)
        advanceRaidFighterDefense(enemy, fighterTarget, dt)
      }
      const trainT = (enemy.y - enemy.trainSlot * 6.2) * enemy.pathSpeed + enemy.phase
      const trainX = enemy.isBoss || enemy.isMiniBoss ? enemy.x :
        fighter ? getRaidFighterPathX(enemy, fighterTarget) :
        enemy.pattern === 0 ? enemy.originX + Math.sin(trainT) * enemy.amplitude :
          enemy.pattern === 1 ? enemy.originX + Math.sin(trainT) * enemy.amplitude + Math.sin(trainT * 2.1) * 5 :
            enemy.pattern === 2 ? enemy.originX + Math.sin(trainT * 0.72) * enemy.amplitude * 0.7 :
              enemy.originX + Math.cos(trainT) * enemy.amplitude
      const miniKind = enemy.miniBossKind ?? 'stalker'
      const eliteTarget = enemy.isMiniBoss ? assignedPilot ?? getNearestLivingPlayerThisTick(enemy) : player
      const miniBossX = !enemy.isMiniBoss ? enemy.x :
        miniKind === 'brood' ? enemy.originX + Math.sin(t * 0.72) * enemy.amplitude + Math.sin(t * 1.9) * 4 + (eliteTarget.x - enemy.originX) * 0.1 :
          miniKind === 'lancer' ? eliteTarget.x + Math.sin(t * 1.55) * enemy.amplitude :
            eliteTarget.x + Math.sin(t * 1.05) * enemy.amplitude
      const miniBossYTarget = !enemy.isMiniBoss ? enemy.y : enemy.orderY !== undefined ? Math.max(enemy.orderY,enemy.y-dt*8) :
        miniKind === 'brood' ? clamp(eliteTarget.y - 58 + Math.sin(t * 0.8) * 4, 18, 34) :
          miniKind === 'lancer' ? clamp(eliteTarget.y - 50 + Math.cos(t * 1.35) * 5, 20, 40) :
            clamp(eliteTarget.y - 54 + Math.sin(t * 1.2) * 5, 18, 36)
      let chargeCooldown = enemy.chargeCooldown
      let chargeTimer = enemy.chargeTimer
      let chargeLane = enemy.chargeLane
      let chargeTargetY = enemy.chargeTargetY ?? enemy.y + 34
      let chargePattern = enemy.chargePattern
      let rapidCharge = enemy.rapidCharge ?? false
      let beamVolleyLeft = enemy.beamVolleyLeft ?? 0
      let beamVolleyRecovery = Math.max(0, (enemy.beamVolleyRecovery ?? 0) - dt * bossFireDrain)
      let devilNormalAttackTimer = Math.max(0, (enemy.devilNormalAttackTimer ?? 0) - dt)
      let devilSnakeBurstLeft = Math.max(0, enemy.devilSnakeBurstLeft ?? 0)
      let mirageKind = enemy.mirageKind ?? null
      let mirageTimer = Math.max(0, enemy.mirageTimer ?? 0)
      let mirageCooldown = Math.max(0, (enemy.mirageCooldown ?? 0) - dt * bossFireDrain)
      let fireCooldown = enemy.fireCooldown
      let mirageActive = enemy.isBoss && bossKind === 'final' && mirageKind !== null && mirageTimer > 0
      if (mirageActive) {
        // Complete the visible strike and its retraction before shedding a form.
        mirageTimer = Math.max(chargeTimer>0 || beamVolleyRecovery>0 ? .01 : 0, mirageTimer-dt)
        if (mirageTimer <= 0) {
          mirageKind = null
          mirageActive = false
          mirageCooldown = 13.5-finalRage*3
          enemy.formStep = 0
          chargeTimer = 0
          chargeCooldown = 1.15
          beamVolleyLeft = 0
          rapidCharge = false
          spawnSparks(enemy.x, enemy.y, '#38bdf8', 82, 11)
          addRipple(enemy.x, enemy.y, '#38bdf8', 38)
          playGameSound('countdown')
        }
      } else if (enemy.isBoss && bossKind === 'final' && mirageCooldown <= 0 && chargeTimer <= 0 &&
        !(enemy.portLoss === 1 && enemy.starboardLoss === 1) &&
        beamVolleyLeft <= 0 && enemy.shieldTime<=0 && !enemyShotsRef.current.some(shot=>shot.kind==='beam')) {
        // Herd a stationary pilot, ambush a moving one. Then alternate forms.
        mirageKind = enemy.mirageLastKind ? (enemy.mirageLastKind==='squid' ? 'snake' : 'squid')
          : Math.abs(pilot.x-(enemy.bossReadX ?? pilot.x))>3 ? 'snake' : 'squid'
        if (enemy.portLoss === 1) mirageKind = 'snake'
        if (enemy.starboardLoss === 1) mirageKind = 'squid'
        enemy.mirageLastKind = mirageKind
        enemy.formStep = 0
        mirageTimer = 10.8
        mirageCooldown = mirageTimer
        mirageActive = true
        chargeTimer = 0
        chargeCooldown = 0.45
        beamVolleyLeft = 0
        rapidCharge = false
        spawnSparks(enemy.x, enemy.y, mirageKind === 'squid' ? '#f472b6' : '#22d3ee', 96, 12)
        addRipple(enemy.x, enemy.y, mirageKind === 'squid' ? '#f472b6' : '#22d3ee', 42)
        playGameSound('countdown')
      }
      const attackBossKind: BossKind | MirageBossKind = mirageActive && mirageKind ? mirageKind : bossKind
      const ready = chargeTimer>0 || (enemy.shieldTime<=0 && enemyShotsRef.current.length<=COMMAND_SHOT_LIMIT-12)
      if (enemy.isBoss && bossKind === 'devil' && ready && (chargeTimer>0 || enemy.y >= bossYTarget - 0.5)) {
        if (chargeTimer > 0) {
          const beforeCharge = chargeTimer
          chargeTimer = Math.max(0, chargeTimer - dt)
          if (beforeCharge > 0 && chargeTimer <= 0) {
            const emitDevilBeam = (x: number, y: number, angle?: number, radius = 3.6, life = 1.08) => {
              enemyShotsRef.current.push({
                id: shotId++,
                x,
                y,
                vx: 0,
                vy: 0,
                damage: 1,
                kind: 'beam',
                radius,
                life,
                maxLife: life,
                angle,
              })
            }
            if (chargePattern === 'horizontal') {
              emitDevilBeam(50, chargeTargetY, 0, getDevilBossBeamRadius(chargePattern), 1.04)
              ;[-18, 18].forEach((offset) => {
                enemyShotsRef.current.push({ id: shotId++, ...devilMuzzle(enemy,offset<0 ? 4 : 5,'attack'), vx: offset * 0.18, vy: 36, damage: 1, kind: 'blade', radius: 1.8 })
              })
              if (!flight.enabled) addRipple(50, chargeTargetY, '#ef4444', 25)
            } else if (chargePattern === 'cross') {
              for (const target of livingPlayersThisTick) {
                if (target.hp <= 0) continue
                if (flight.inStrike(enemy,target,chargeLane,chargeTargetY,10.5,8.5)) {
                  damagePlayer(2, target)
                  spawnSparks(target.x, target.y, '#f97316', 46, 9)
                  addRipple(target.x, target.y, '#ef4444', 18)
                }
              }
              for (let i = 0; i < 8; i += 1) {
                const angle = (i / 8) * Math.PI * 2
                enemyShotsRef.current.push({
                  id: shotId++,
                  ...devilMuzzle(enemy,i%6,'attack'),
                  vx: Math.cos(angle) * 22,
                  vy: Math.sin(angle) * 16 + 12,
                  damage: 1,
                  kind: i % 2 === 0 ? 'voidShot' : 'orbShot',
                  radius: 1.55,
                })
              }
              addRipple(chargeLane, chargeTargetY, '#ef4444', 21)
            } else if (chargePattern === 'rotate') {
              const baseAngle = enemy.phase + Math.PI / 4
              emitDevilBeam(50, 50, baseAngle, getDevilBossBeamRadius(chargePattern), 1.22)
              emitDevilBeam(50, 50, baseAngle + Math.PI / 2, getDevilBossBeamRadius(chargePattern), 1.22)
              if (!flight.enabled) addRipple(50, 50, '#ef4444', 28)
            } else if (chargePattern === 'diagonal') {
              // Only the closing jaws can hit. The neck and the return path are safe.
              for (const target of livingPlayersThisTick) {
                if (target.hp > 0 && flight.inStrike(enemy,target,chargeLane,chargeTargetY,
                  flight.enabled ? DEVIL_BITE.flightWidth : DEVIL_BITE.halfWidth,
                  DEVIL_BITE.halfDepth,DEVIL_BITE.flightHeight)) {
                  damagePlayer(1,target)
                  spawnSparks(target.x,target.y,'#bef264',28,8)
                }
              }
              addRipple(chargeLane,chargeTargetY,'#a3e635',15)
            } else {
              forEachDevilBossBeamLane(chargeLane, chargePattern, (lane) => {
                emitDevilBeam(lane, 50, undefined, getDevilBossBeamRadius(chargePattern), 1.08)
                if (!flight.enabled) addRipple(lane, 50, '#ef4444', chargePattern === 'scatter' ? 14 : 19)
              })
            }
            const strike = chargePattern === 'diagonal' || chargePattern === 'cross'
            if (chargePattern === 'diagonal') {
              spawnSparks(chargeLane,chargeTargetY,'#bef264',24,7)
            } else if (flight.enabled && !strike) {
              addRipple(enemy.x,enemy.y,'#ef4444',14)
              spawnSparks(enemy.x,enemy.y,'#ef4444',28,9)
            } else spawnSparks(enemy.x, enemy.y + 12, '#ef4444', 68, 9)
            markBossAttack(enemy, strike ? 'strike' : 'beam')
            triggerScreenShake(chargePattern === 'diagonal' ? 1.5 : 2.25, chargePattern === 'rotate' ? 300 : 220)
            if (chargePattern === 'diagonal') {
              devilSnakeBurstLeft = Math.max(0, devilSnakeBurstLeft - 1)
              if (devilSnakeBurstLeft <= 0 && beamVolleyLeft > 0) beamVolleyLeft = Math.max(0, beamVolleyLeft - 1)
            } else if (beamVolleyLeft > 0) beamVolleyLeft = Math.max(0, beamVolleyLeft - 1)
            const hpRatio = enemy.hp / Math.max(1, enemy.maxHp)
            chargeCooldown = chargePattern === 'diagonal' && devilSnakeBurstLeft > 0
              ? DEVIL_BITE.recovery + .04
              : beamVolleyLeft > 0
              ? (hpRatio <= 0.36 ? 0.92 : 1.08)
              : (chargePattern === 'cross' ? 4.8 : chargePattern === 'rotate' ? 5.8 : 4.2) + specialRoll(enemy,6)*1.2
            beamVolleyRecovery = chargePattern === 'diagonal' ? DEVIL_BITE.recovery : beamVolleyLeft > 0 ? 1.08 : 0.86
            fireCooldown = Math.max(fireCooldown, 1.45)
          }
        } else {
          chargeCooldown = Math.max(0, chargeCooldown - dt * bossFireDrain)
          if (chargeCooldown <= 0) {
            const target = pilot
            const dodge = commitSpecial(enemy,target,raidDifficultyRef.current)
            const hpRatio = enemy.hp / Math.max(1, enemy.maxHp)
            const volleyActive = beamVolleyLeft > 0
            const roll = specialRoll(enemy,0)
            if (devilSnakeBurstLeft > 0) {
              chargePattern = 'diagonal'
            } else {
              if (!volleyActive) {
                const volleyChance = hpRatio <= 0.36 ? 0.68 : hpRatio <= 0.62 ? 0.40 : hpRatio <= 0.78 ? 0.23 : 0.12
                if (specialRoll(enemy,1) < volleyChance) beamVolleyLeft = hpRatio <= 0.36 ? 3 + Math.floor(specialRoll(enemy,2) * 2) : hpRatio <= 0.62 ? 2 + Math.floor(specialRoll(enemy,2) * 2) : 2
              }
              const skillVolleyActive = beamVolleyLeft > 0
              chargePattern = skillVolleyActive
                ? hpRatio <= 0.36
                  ? roll < 0.18 ? 'diagonal' : roll < 0.34 ? 'trident' : roll < 0.5 ? 'pincer' : roll < 0.66 ? 'horizontal' : roll < 0.8 ? 'scatter' : roll < 0.92 ? 'cross' : 'rotate'
                  : roll < 0.18 ? 'diagonal' : roll < 0.38 ? 'trident' : roll < 0.58 ? 'pincer' : roll < 0.74 ? 'horizontal' : roll < 0.9 ? 'scatter' : 'cross'
                : hpRatio < 0.36
                  ? roll < 0.16 ? 'diagonal' : roll < 0.34 ? 'horizontal' : roll < 0.54 ? 'trident' : roll < 0.74 ? 'cross' : roll < 0.88 ? 'rotate' : 'scatter'
                  : roll < 0.14 ? 'diagonal' : roll < 0.36 ? 'trident' : roll < 0.58 ? 'horizontal' : roll < 0.78 ? 'cross' : roll < 0.92 ? 'scatter' : 'rotate'
              if (chargePattern === 'diagonal') devilSnakeBurstLeft = hpRatio <= 0.36 ? 4 : 2 + Math.floor(specialRoll(enemy,3) * 2)
            }
            const skillVolleyActive = beamVolleyLeft > 0
            if (chargePattern === 'diagonal') {
              enemy.devilBiteHead = ((enemy.devilBiteHead ?? -1) + 1) % DEVIL_BITE.heads
            }
            chargeTimer = getDevilBossChargeDuration(chargePattern, skillVolleyActive)
            chargeLane = chargePattern === 'rotate' ? 50 : chargePattern === 'diagonal' ? clamp(target.x+dodge, 5, 95) : clamp(target.x + (specialRoll(enemy,4) - 0.5) * (chargePattern === 'horizontal' || chargePattern === 'cross' ? 8 : 3), 16, 84)
            const aimY = chargePattern==='horizontal' ? target.chaseY ?? target.y : target.y
            chargeTargetY = chargePattern === 'diagonal' ? clamp(aimY, 6, 95) : clamp(aimY + (specialRoll(enemy,5) - 0.5) * 8, 28, 84)
            chargeCooldown = 999
            if (chargePattern==='diagonal') {
              if (!flight.enabled) addRipple(chargeLane,chargeTargetY,'#a3e635',12)
            } else if (flight.enabled && chargePattern!=='cross') {
              addRipple(enemy.x,enemy.y,'#ef4444',10)
              spawnSparks(enemy.x,enemy.y,'#fb7185',18,8)
            } else {
              addRipple(chargePattern === 'rotate' ? 50 : chargeLane, chargePattern === 'rotate' ? 50 : chargeTargetY, skillVolleyActive ? '#f87171' : '#ef4444', chargePattern === 'rotate' ? 27 : skillVolleyActive ? 21 : 18)
              spawnSparks(enemy.x, enemy.y + 8, skillVolleyActive ? '#fca5a5' : '#fb7185', skillVolleyActive ? 58 : 44, 8)
            }
            chargeTimer = flight.windup(enemy,chargeTimer,pilot)
            markBossAttack(enemy, 'charge', chargeTimer)
          }
        }
      }
      if (enemy.isBoss && bossKind === 'final' && ready && !mirageActive && enemy.y >= bossYTarget - 0.5) {
        if (chargeTimer > 0) {
          const beforeCharge = chargeTimer
          chargeTimer = Math.max(0, chargeTimer - dt)
          if (beforeCharge > 0 && chargeTimer <= 0) {
            const wasRapidCharge = rapidCharge
            rapidCharge = false
            const beamRadius = getFinalBossBeamRadius(chargePattern) * (wasRapidCharge ? 0.82 : 1)
            const emitFinalBeam = (x: number, y: number, angle?: number, spin?: number) => {
              enemyShotsRef.current.push({
                id: shotId++,
                x,
                y,
                vx: 0,
                vy: 0,
                damage: 2,
                kind: 'beam',
                radius: beamRadius,
                life: FINAL_BOSS_BEAM_LIFE_SECONDS,
                maxLife: FINAL_BOSS_BEAM_LIFE_SECONDS,
                angle,
                spin,
              })
            }
            if (chargePattern === 'horizontal') {
              emitFinalBeam(50, chargeLane, 0)
              if (!flight.enabled) addRipple(50, chargeLane, '#38bdf8', 22)
            } else if (chargePattern === 'diagonal') {
              emitFinalBeam(50, 50, chargeLane < 50 ? Math.PI / 4 : -Math.PI / 4)
              if (!flight.enabled) addRipple(50, 50, '#38bdf8', 24)
            } else if (chargePattern === 'cross') {
              const angle = chargeLane < 50 ? Math.PI / 4 : -Math.PI / 4
              emitFinalBeam(50, 50, angle)
              emitFinalBeam(50, 50, angle + Math.PI / 2)
              if (!flight.enabled) addRipple(50, 50, '#38bdf8', 28)
            } else if (chargePattern === 'rotate') {
              const angle = enemy.phase + Math.PI / 4
              emitFinalBeam(50, 50, angle, 0.46)
              emitFinalBeam(50, 50, angle + Math.PI / 2, 0.46)
              if (!flight.enabled) addRipple(50, 50, '#38bdf8', 32)
            } else {
              forEachFinalBossBeamLane(chargeLane, chargePattern, (lane) => {
                emitFinalBeam(lane, 50)
                if (!flight.enabled) addRipple(lane, 50, '#38bdf8', chargePattern === 'scatter' ? 14 : 22)
              })
            }
            spawnSparks(enemy.x, flight.enabled ? enemy.y : enemy.y+8, '#38bdf8', flight.enabled ? 28 : 84, 9)
            if (flight.enabled) addRipple(enemy.x,enemy.y,'#38bdf8',14)
            markBossAttack(enemy, 'beam')
            if (wasRapidCharge) beamVolleyLeft = Math.max(0,beamVolleyLeft-1)
            const linked = beamVolleyLeft>0
            chargeCooldown = linked ? .48 : (chargePattern==='rotate' || chargePattern==='cross' ? 2.95 : 2.38)-finalRage*.48
            if (!linked && wasRapidCharge) beamVolleyRecovery = 4.2
            fireCooldown = Math.max(fireCooldown,linked ? 1.1 : 1.65)
          }
        } else {
          chargeCooldown = Math.max(0, chargeCooldown - dt * bossFireDrain)
          if (chargeCooldown <= 0) {
            const hpRatio = enemy.hp / Math.max(1,enemy.maxHp)
            const dodge = commitSpecial(enemy,pilot,raidDifficultyRef.current)
            const step = enemy.mirageBeamStep ?? 0
            const follow = beamVolleyLeft>0
            chargePattern = compromisedPattern(enemy,miragePattern(step,hpRatio,dodge,chargePattern,follow))
            if (!follow) {
              enemy.mirageBeamStep = step+1
              // Count the initial beam in a pair. Never stack two live cuts.
              if (beamVolleyRecovery<=0 && step%3===1 && chargePattern!=='rotate') {
                beamVolleyLeft = enemy.portLoss === 1 || enemy.starboardLoss === 1 ? 1 :
                  hpRatio<.34 && raidDifficultyRef.current!=='easy' ? 3 : 2
              }
            }
            rapidCharge = beamVolleyLeft>0
            const windup = follow ? .99 : rapidCharge ? 1.24 : FINAL_BOSS_BEAM_CHARGE_SECONDS
            chargeTimer = windup + (raidDifficultyRef.current==='easy' ? .24 : 0)
            chargeLane = mirageLane(chargePattern,pilot.x,pilot.chaseY ?? pilot.y,dodge)
            chargeCooldown = 999
            const laneCount = getFinalBossBeamLaneCount(chargePattern)
            if (flight.enabled) addRipple(enemy.x,enemy.y,'#38bdf8',10)
            else addRipple(chargeLane, 84, '#38bdf8', laneCount >= 4 ? 16 : laneCount === 3 ? 18 : laneCount === 2 ? 20 : 24)
            spawnSparks(enemy.x, flight.enabled ? enemy.y : enemy.y+6, '#38bdf8', flight.enabled ? 18 : 52, 8)
            chargeTimer = flight.windup(enemy,chargeTimer,pilot)
            markBossAttack(enemy, 'charge', chargeTimer)
          }
        }
      }
      const squidSpecialReady = enemy.y >= Math.min(bossYTarget - 0.5, 16.5)
      if (enemy.isBoss && attackBossKind === 'squid' && ready && squidSpecialReady) {
        if (chargeTimer > 0) {
          const beforeCharge = chargeTimer
          chargeTimer = Math.max(0, chargeTimer - dt)
          if (beforeCharge > 0 && chargeTimer <= 0) {
            if (chargePattern === 'rotate') {
              const aimX = chargeLane - enemy.x
              const aimY = chargeTargetY - (enemy.y + 14)
              const mag = Math.sqrt((aimX) * (aimX) + (aimY) * (aimY)) || 1
              enemyShotsRef.current.push({
                id: shotId++,
                x: enemy.x,
                y: enemy.y + 14,
                vx: (aimX / mag) * 7.2,
                vy: (aimY / mag) * 7.2,
                damage: 2,
                kind: 'squidBubble',
                radius: 13.2,
                hp: Math.round(320 + stageRef.current * 22 + getPowerScore(playerRef.current) * 12 + (remotePlayerRef.current ? getPowerScore(remotePlayerRef.current) * 6 : 0)),
                splitLevel: 0,
                life: 22,
                maxLife: 22,
              })
              spawnSparks(enemy.x, enemy.y + 10, '#f0abfc', 42, 8)
              addRipple(enemy.x, enemy.y + 14, '#f472b6', 22)
              markBossAttack(enemy, 'strike')
              chargeCooldown = squidRecovery(enemy.formStep ?? 1,true,enemy.hp/enemy.maxHp)
              fireCooldown = Math.max(fireCooldown, 1.25)
            } else {
              for (const target of livingPlayersThisTick) {
                if (target.hp <= 0) continue
                if (flight.inStrike(enemy,target,chargeLane,chargeTargetY,8.5,7.5)) {
                  damagePlayer(2, target)
                  spawnSparks(target.x, target.y, '#fb7185', 34, 8)
                  addRipple(target.x, target.y, '#fb7185', 16)
                }
              }
              spawnSparks(chargeLane, chargeTargetY, '#f472b6', 44, 8)
              addRipple(chargeLane, chargeTargetY, '#f472b6', 18)
              markBossAttack(enemy, 'strike')
              chargeCooldown = squidRecovery(enemy.formStep ?? 0,squidPressure(enemyShotsRef.current),enemy.hp/enemy.maxHp)
              fireCooldown = Math.max(fireCooldown, 1.05)
            }
          }
        } else {
          chargeCooldown = Math.max(0, chargeCooldown - dt * bossFireDrain)
          if (chargeCooldown <= 0) {
            const step = enemy.formStep ?? 0
            const lostArms = enemy.bossKind === 'squid' ? Number(enemy.portLoss === 1) + Number(enemy.starboardLoss === 1) : 0
            // Losing an arm costs the second whip. Both gone leave only
            // one live parent at a time, while the mantle still fires spines.
            const bubbleActive = squidPressure(enemyShotsRef.current)
            if (lostArms === 2 ? bubbleActive : lostArms === 1 && (step%3 === 2 || step%3 === 0 && bubbleActive)) {
              chargeCooldown = lostArms === 2 ? 1.25 : .85
              enemy.formStep = step + 1
            } else {
              const bubble = lostArms === 2 || (step%3===0 && !bubbleActive)
              const dodge = commitSpecial(enemy,pilot,raidDifficultyRef.current)
              enemy.formStep = step+1
              chargeTimer = bubble ? .78 : .9
              chargePattern = bubble ? 'rotate' : 'single'
              chargeLane = clamp(pilot.x + (step%3===2 ? dodge : 0),8,92)
              chargeTargetY = clamp(pilot.y,14,92)
              chargeCooldown = 999
              if (bubble) {
                addRipple(enemy.x, enemy.y + 14, '#f472b6', 18)
                spawnSparks(enemy.x, enemy.y + 7, '#f0abfc', 34, 7)
              } else {
                addRipple(chargeLane, chargeTargetY, '#f472b6', 15)
                spawnSparks(chargeLane,chargeTargetY,'#f0abfc',18,5)
              }
              chargeTimer = flight.windup(enemy,chargeTimer,pilot)
              markBossAttack(enemy, 'charge', chargeTimer)
            }
          }
        }
      }
      if (enemy.isBoss && attackBossKind === 'snake' && ready && enemy.y >= bossYTarget - 0.5) {
        if (chargeTimer > 0) {
          const beforeCharge = chargeTimer
          chargeTimer = Math.max(0, chargeTimer - dt)
          if (beforeCharge > 0 && chargeTimer <= 0) {
            const lane = clamp(chargeLane, 14, 86)
            const targetY = clamp(chargeTargetY, 24, 86)
            const emitPoisonCloud = (x: number, y: number, radius: number, vx: number, vy: number, life: number) => {
              enemyShotsRef.current.push({
                id: shotId++,
                x: clamp(x, 7, 93),
                y,
                vx,
                vy,
                damage: 1,
                kind: 'poisonCloud',
                radius,
                life,
                maxLife: life,
              })
            }
            forEachVenomCloud(chargePattern,lane,enemy.y,targetY,emitPoisonCloud)
            if (chargePattern === 'horizontal') {
              ;[-1, 1].forEach((side) => {
                enemyShotsRef.current.push({
                  id: shotId++,
                  x: lane + side * 38,
                  y: targetY - 4,
                  vx: -side * 24,
                  vy: 6,
                  damage: 1,
                  kind: 'snakeFang',
                  radius: 1.85,
                })
              })
            } else if (chargePattern === 'cross') {
              for (const target of livingPlayersThisTick) {
                if (target.hp <= 0) continue
                if (flight.inStrike(enemy,target,lane,targetY,9.5,7.5)) {
                  damagePlayer(2, target)
                  spawnSparks(target.x, target.y, '#bef264', 38, 8)
                  addRipple(target.x, target.y, '#84cc16', 17)
                }
              }
              ;[-1, 1].forEach((side) => {
                enemyShotsRef.current.push({
                  id: shotId++,
                  x: lane + side * 4.5,
                  y: targetY - 2,
                  vx: side * 5,
                  vy: 12,
                  damage: 1,
                  kind: 'venomSpit',
                  radius: 2.1,
                  life: 1.6,
                  maxLife: 1.6,
                })
              })
              beamVolleyRecovery = 0.42
            }
            spawnSparks(enemy.x, enemy.y + 4, '#22d3ee', 44, 8)
            addRipple(lane, chargePattern === 'horizontal' || chargePattern === 'cross' ? targetY : enemy.y + 30, chargePattern === 'scatter' ? '#22d3ee' : chargePattern === 'horizontal' || chargePattern === 'cross' ? '#84cc16' : '#22d3ee', chargePattern === 'scatter' ? 20 : chargePattern === 'horizontal' ? 22 : 16)
            markBossAttack(enemy, chargePattern === 'cross' ? 'strike' : 'venom')
            chargeCooldown = serpentRecovery(chargePattern,enemy.hp/enemy.maxHp)
            fireCooldown = Math.max(fireCooldown, 1.7)
          }
        } else {
          chargeCooldown = Math.max(0, chargeCooldown - dt * bossFireDrain)
          if (chargeCooldown <= 0) {
            const dodge = commitSpecial(enemy,pilot,raidDifficultyRef.current)
            const step = enemy.formStep ?? 0
            enemy.formStep = step+1
            chargePattern = compromisedPattern(enemy,serpentPattern(step,dodge,enemy.hp/enemy.maxHp,chargePattern))
            chargeTimer = chargePattern==='horizontal' ? 1.18 : chargePattern==='cross'||chargePattern==='scatter' ? 1.08 : .95
            const inset = chargePattern==='scatter' ? 35 : chargePattern==='pincer' ? 32 : chargePattern==='trident' ? 25 : 14
            chargeLane = clamp(pilot.x+dodge,inset,100-inset)
            chargeTargetY = chargePattern==='horizontal' ? clamp(pilot.y,30,86)
              : chargePattern==='cross' ? clamp(pilot.y,26,86) : enemy.y+32
            chargeCooldown = 999
            addRipple(chargeLane, chargePattern === 'horizontal' || chargePattern === 'cross' ? chargeTargetY : enemy.y + 32, chargePattern === 'horizontal' || chargePattern === 'cross' ? '#84cc16' : '#22d3ee', chargePattern === 'scatter' ? 20 : 17)
            spawnSparks(enemy.x, enemy.y + 3, '#38bdf8', 36, 7)
            chargeTimer = flight.windup(enemy,chargeTimer,pilot)
            markBossAttack(enemy, 'charge', chargeTimer)
          }
        }
      }
      if (commandProfile) {
        const guidedOpening = coachOpeningRef.current && stageRef.current === 1
        const event = advanceCommandBoss(enemy, dt, livingPlayersThisTick, raidDifficultyRef.current,
          Math.max(0, COMMAND_SHOT_LIMIT - enemyShotsRef.current.length), emitCommandBossShot, guidedOpening)
        if (event & COMMAND_WARNING) {
          if (flight.enabled) {
            const duration = enemy.bossWarningSeconds ?? 0
            enemy.bossWarningSeconds = flight.windup(enemy,duration,pilot)
            enemy.bossAttackTimer = (enemy.bossAttackTimer ?? 0) + (enemy.bossWarningSeconds-duration)
            enemy.bossBurstInterval = (enemy.bossBurstInterval ?? .29) + .05
          }
          markBossAttack(enemy, 'charge', enemy.bossWarningSeconds)
          if (guidedOpening && enemy.bossAttackSerial === 0) setOpeningCue('charge')
          else if (guidedOpening && enemy.bossAttackSerial === 1) setOpeningCue(null)
        }
        if (event & COMMAND_FIRED) markBossAttack(enemy, commandBossReleaseCue(enemy))
        if (guidedOpening && enemy.bossAttackSerial === 0 && enemy.bossAttackState === 'recovery'
          && (enemy.bossRecoverySeconds ?? 0) - (enemy.bossAttackTimer ?? 0) >= .68 && !firstCounterattackRef.current) {
          firstCounterattackRef.current = true
          setOpeningCue('recovery')
        }
      }
      if (enemy.isMiniBoss && enemy.y >= 12) {
        const canLaunchEscorts = () => {
          const room = RAID_STAGE_ENEMY_LIMIT - enemies.length - (reinforcements?.length ?? 0) * 2
          return room >= 2 && !enemies.some(escort => escort.broodParentId === enemy.id && escort.hp > 0)
        }
        if (chargeTimer > 0) {
          chargeTimer = Math.max(0, chargeTimer - dt)
          if (chargeTimer === 0) {
            if (enemy.miniBossAttack === 'launch') {
              if (canLaunchEscorts()) (reinforcements ??= []).push(enemy)
            } else if (fireCruiseEliteAttack(enemy, MULTIPLAYER_MAX_ENEMY_SHOTS - 8 - enemyShotsRef.current.length, emitCommandBossShot)) {
              markBossAttack(enemy, miniKind === 'brood' ? 'strike' : 'cannon')
            }
            enemy.miniBossAttack = undefined
            enemy.miniBossAttackOriginX = undefined
          }
        } else {
          chargeCooldown = Math.max(0, chargeCooldown - dt)
          if (chargeCooldown === 0) {
            beginCruiseEliteAttack(enemy, eliteTarget, miniKind === 'brood' && canLaunchEscorts())
            chargeTimer = enemy.chargeTimer
            chargeCooldown = enemy.chargeCooldown
            chargeLane = enemy.chargeLane
            chargeTargetY = enemy.chargeTargetY
            chargeTimer = flight.windup(enemy,chargeTimer,pilot)
            markBossAttack(enemy, 'charge', chargeTimer)
          }
        }
      }
      const cruiseAttackX = enemy.miniBossAttackOriginX !== undefined && chargeTimer > 0 ? enemy.miniBossAttackOriginX : miniBossX
      if (enemy.cruiseManeuver === 'crossfire' && chargeTimer > 0) flight.lockCrossfire(enemy)
      const freeFiringFighter = fighterTarget && enemy.cruiseManeuver !== 'crossfire'
      if (enemy.fighterShotFlash) enemy.fighterShotFlash = Math.max(0, enemy.fighterShotFlash - dt)
      const nextFire = fireCooldown - dt * (enemy.isBoss ? bossFireDrain : 1)
      // Keep the approach and the lead-in to a special free of stray shots.
      const bossInPause = special && (enemy.shieldTime>0 || !ready || chargeCooldown<.6 || enemy.chargeTimer>0)
      const biteRetracting = attackBossKind === 'snake' && chargePattern === 'cross' && beamVolleyRecovery > 0
      const holdForPass = flight.chase && fighterTarget && !inChaseFiringArc(enemy, fighterTarget)
      if (holdForPass) {
        enemy.fighterRearGun = false
        enemy.fighterShotAngle = undefined
        enemy.fireCooldown = Math.max(enemy.fireCooldown, FIGHTER_FIRE_WARNING)
      } else if (freeFiringFighter) {
        advanceRaidFighterFire(enemy, fighterTarget, dt, isRaidScout(enemy) ? fighterCadence : sustainedCadence,
          flight.fighterSlots(MULTIPLAYER_MAX_ENEMY_SHOTS - 8 - salvoStart, salvoStart), emitCommandBossShot)
      } else if (!commandProfile && !enemy.isMiniBoss && !enemy.tacticHoldFire && nextFire <= 0 && enemy.y > 0 && chargeTimer <= 0 && !biteRetracting && !bossInPause && (bossKind !== 'final' || mirageActive)) {
        fireEnemy(enemy, special ? pilot : getNearestLivingPlayerThisTick(enemy), special ? bossMotionT*1000 : now)
        if (bossKind === 'devil') devilNormalAttackTimer = Math.max(devilNormalAttackTimer, enemy.devilNormalAttackTimer ?? 0)
      }

      // Boss scripts also emit directly, outside the regular fighter scheduler.
      // Never release a salvo from behind the pilot, including during a rift.
      if (flight.chase && salvoStart < enemyShotsRef.current.length) {
        if (enemy.y >= (fighterTarget ?? (special ? pilot : eliteTarget)).y) enemyShotsRef.current.length = salvoStart
        else flight.registerVolley(enemy, enemyShotsRef.current, salvoStart, pilot, enemies,
          releasing || enemy.cruiseManeuver === 'crossfire')
      }

      const enemyBeforeMoveX = enemy.x
      const fighterY = fighterTarget ? advanceRaidFighterY(enemy, fighterTarget, dt) : enemy.y
      const fighterX = getRaidRamAttackLane(enemy) ?? enemy.tacticX ?? trainX
      const phaseShift = getRaidFighterPhaseShift(enemy)
      const steeringRate = isRaidFighterPhased(enemy) ? 15 : 5.8
      enemy.x = commandProfile && enemy.bossEncounterAge !== undefined ? enemy.x : enemy.isBoss
        ? clamp(bossX, bossKind === 'devil' ? 50 : bossKind === 'final' ? 14 : bossKind === 'snake' ? 15 : bossKind === 'super' ? 20 : 16, bossKind === 'devil' ? 50 : bossKind === 'final' ? 86 : bossKind === 'snake' ? 85 : bossKind === 'super' ? 80 : 84)
        : enemy.isMiniBoss
          ? clamp(enemy.x + (cruiseAttackX - enemy.x) * Math.min(1, dt * 3.6) + enemy.vx * dt * 0.24, 10, 90)
          : clamp(enemy.x + (fighterX + phaseShift - enemy.x) * Math.min(1, dt * steeringRate) + enemy.vx * dt, 4, 96)
      if (fighter && (enemy.cruiseManeuver === 'sweep' || fighter.defense === 'phase' || fighter.defense === 'ram') && dt > 0) {
        enemy.fighterBankVx = (enemy.x - enemyBeforeMoveX) / dt
      }
      enemy.y = commandProfile && enemy.bossEncounterAge !== undefined ? enemy.y : enemy.isBoss
        ? (enemy.y < bossYTarget ? Math.min(bossYTarget, enemy.y + enemy.vy * dt) : bossYTarget)
        : enemy.isMiniBoss
          ? (enemy.y < miniBossYTarget ? Math.min(miniBossYTarget, enemy.y + enemy.vy * dt)
            : blackHole ? enemy.y + (miniBossYTarget - enemy.y) * Math.min(1, dt * .8) : miniBossYTarget)
          : fighterY
      const beforePull = blackHole ? { x: enemy.x, y: enemy.y } : enemy
      if (blackHole && !enemy.isBoss && pullIntoBlackHole(enemy, blackHole, dt, 85)) {
        if (riftEvent) recordBlackHoleCapture(riftEvent, blackHole, { kind: 'enemy', body: enemy }, enemy, beforePull)
        continue
      }
      if (enemy.isBoss && bossMessageRef.current === 'incoming') {
        if (enemy.y >= Math.min(5, bossYTarget - 6)) {
          bossAlertRef.current = 0
          bossMessageRef.current = null
        } else {
          bossAlertRef.current = Math.max(bossAlertRef.current, 1)
        }
      }
      enemy.shieldTime = Math.max(0, enemy.shieldTime - dt)
      const nextBossFireCooldown = bossKind === 'devil'
        ? Math.max(1.05, 1.55 - waveRef.current * 0.018 - stageRef.current * 0.02)
        : Math.max(bossKind === 'final' ? 0.62 : bossKind === 'snake' ? 1.05 : bossKind === 'squid' ? 1.08 : 0.85, 1.82 - waveRef.current * 0.028 - stageRef.current * 0.035)
      if (!freeFiringFighter && !holdForPass) enemy.fireCooldown = commandProfile || enemy.isMiniBoss ? 0 : fireCooldown !== enemy.fireCooldown ? fireCooldown : nextFire <= 0
        ? (enemy.isBoss
          ? Math.max(0.42, nextBossFireCooldown * bossAttackCooldownScale)
          : fighter?.cooldown ?? Math.max(1.05, 1.46 + Math.random() * .64 - waveRef.current * .025))
        : nextFire
      enemy.chargeCooldown = chargeCooldown
      enemy.chargeTimer = chargeTimer
      enemy.chargeLane = chargeLane
      enemy.chargeTargetY = chargeTargetY
      enemy.chargePattern = chargePattern
      enemy.rapidCharge = rapidCharge
      enemy.beamVolleyLeft = beamVolleyLeft
      enemy.beamVolleyRecovery = beamVolleyRecovery
      enemy.devilNormalAttackTimer = devilNormalAttackTimer
      enemy.devilSnakeBurstLeft = devilSnakeBurstLeft
      enemy.mirageKind = mirageKind
      enemy.mirageTimer = mirageTimer
      enemy.mirageCooldown = mirageCooldown
      enemy.hitFlash = Math.max(0, (enemy.hitFlash ?? 0) - dt)
      if (enemy.bossImpactTime) enemy.bossImpactTime = Math.max(0, enemy.bossImpactTime - dt)
      if (enemy.scorch)enemy.scorch=Math.max(0,enemy.scorch-dt)||undefined
      if (enemy.fractureTime) updateFracture(enemy,dt)
      const enemyMargin = enemy.isBoss || enemy.isMiniBoss ? 90 : 28
      const enemyOnField = enemy.y > -(fighter ? 40 : enemyMargin) && enemy.y < HEIGHT + enemyMargin && enemy.x > -enemyMargin && enemy.x < WIDTH + enemyMargin
      if ((enemy.isBoss || enemy.isMiniBoss || enemyOnField) && enemy.hp > 0) {
        enemies[liveEnemyCount] = enemy
        liveEnemyCount += 1
      }
    }
    enemies.length = liveEnemyCount
    if (reinforcements) for (const carrier of reinforcements) {
      if (!enemies.includes(carrier)) continue
      for (const side of [-1, 1]) {
        spawnEnemyAt(clamp(carrier.x + side * 11, 7, 93), carrier.y - 2, waveRef.current, 0, side < 0 ? 0 : 1,
          { variant: LEGACY_FIGHTER_COUNT + 4, squadId: carrier.squadId ?? -carrier.id,
            cruiseManeuver: 'escort', cruiseFlank: side, broodParentId: carrier.id }, null)
      }
      markBossAttack(carrier, 'strike')
    }


    const powerUps = powerUpsRef.current
    let livePowerUpCount = 0
    for (const powerUp of powerUps) {
      const targetPlayer = getNearestLivingPlayerThisTick(powerUp)
      const targetDx = targetPlayer.x - powerUp.x
      const targetDy = targetPlayer.y - powerUp.y
      const targetDistanceSq = targetDx * targetDx + targetDy * targetDy
      const magnetRange = powerUp.type === 'levelup' ? 31 : 18
      const magnetStrength = targetPlayer.hp > 0 && targetDistanceSq < magnetRange * magnetRange
        ? 1 - Math.sqrt(targetDistanceSq) / magnetRange
        : 0
      if (powerUp.type === 'levelup') {
        powerUp.x += (targetPlayer.x - powerUp.x) * Math.min(1, dt * 3.2)
        powerUp.y += powerUp.vy * dt + (targetPlayer.y - powerUp.y) * Math.min(1, dt * (0.8 + magnetStrength * 1.1))
      } else {
        powerUp.y += powerUp.vy * dt
        if (magnetStrength > 0) {
          const pull = Math.min(1, dt * (1.4 + magnetStrength * 5.4))
          powerUp.x += targetDx * pull * 0.82
          powerUp.y += targetDy * pull * 0.42
        }
      }
      const pickupFrom = blackHole ? { x: powerUp.x, y: powerUp.y } : powerUp
      if (blackHole && pullIntoBlackHole(powerUp, blackHole, dt, 57)) {
        if (riftEvent) recordBlackHoleCapture(riftEvent, blackHole, { kind: 'pickup', body: { ...powerUp } }, powerUp, pickupFrom)
        if (powerUp.type === 'levelup') collectLevelUpReward(powerUp)
        continue
      }
      const targetMagnet = clamp(magnetStrength * 1.25, 0, 1)
      powerUp.magnet = (powerUp.magnet ?? 0) + (targetMagnet - (powerUp.magnet ?? 0)) * Math.min(1, dt * 8)
      powerUp.spin += dt * 180
      if (powerUp.y < HEIGHT + 8) {
        powerUps[livePowerUpCount] = powerUp
        livePowerUpCount += 1
      }
    }
    powerUps.length = livePowerUpCount

    if (ionStrikes.length > 0) {
      for (const strike of ionStrikes) {
        if (!ionStrikeIsLive(strike)) continue
        const halfWidth = ionStrikeHalfWidth(strike)
        compactInPlace(shotsRef.current, shot => Math.abs(shot.x - strike.x) > halfWidth)
        compactInPlace(enemyShotsRef.current, shot => Math.abs(shot.x - strike.x) > halfWidth)
        for (const pilot of livingPlayersThisTick) {
          const bit = pilot === player ? 1 : 2
          if ((strike.hitMask ?? 0) & bit || Math.abs(pilot.x - strike.x) > halfWidth + getRaidPlayerHitRadius(pilot)) continue
          strike.hitMask = (strike.hitMask ?? 0) | bit
          damagePlayer(1, pilot, { x: strike.x, y: pilot.y - 3 }, 'storm')
        }
      }
    }

    if (solarEvent && solarEvent.warning <= 0) {
      for (let index = 0; index < SOLAR_WAVE_COUNT; index++) {
        const wave = getSolarWave(solarEvent, index)
        for (const pilot of livingPlayersThisTick) {
          const bit = 1 << (index * 2 + (pilot === player ? 0 : 1))
          if ((solarEvent.solarHitMask ?? 0) & bit || !solarWaveHits(wave, pilot, getRaidPlayerHitRadius(pilot), dt)) continue
          solarEvent.solarHitMask = (solarEvent.solarHitMask ?? 0) | bit
          damagePlayer(1, pilot, { x: pilot.x, y: wave.y - 3 }, 'storm')
        }
      }
    }

    updateSparksInPlace(sparksRef.current, dt)
    updateRipplesInPlace(ripplesRef.current, dt)

    // Stagger disposal; only discard expired/unreachable cosmetic effects.
    // This is intentionally wider than the draw band to prevent thrashing
    // around the viewport boundary. Combat actors are NOT retired here.
    const visualNow = performance.now()
    if (visualNow - lastVisualRetirementRef.current >= 500) {
      lastVisualRetirementRef.current = visualNow
      const vp = viewportMetricsRef.current
      if (vp) {
        const retireBounds = createRaidVisibilityBounds(vp.cssWidth, vp.cssHeight, WIDTH, HEIGHT, 2)
        const sparks = sparksRef.current
        let nextSpark = 0
        for (const effect of sparks) {
          if (raidObjectInView(retireBounds, effect.x, effect.y, 3)) sparks[nextSpark++] = effect
          else recycleSpark(effect)
        }
        sparks.length = nextSpark
        const ripples = ripplesRef.current
        let nextRipple = 0
        for (const effect of ripples) {
          if (raidObjectInView(retireBounds, effect.x, effect.y, effect.size * 3)) ripples[nextRipple++] = effect
          else recycleRipple(effect)
        }
        ripples.length = nextRipple
        // Reclaim a bounded number of dead-enemy image backings per pass.
        pruneNormalEnemyRasters(enemiesRef.current, 8)
      }
    }

    const directHit = (enemy: Enemy, x: number, damage: number, source:DamageSource='special') => {
      if (!enemy.isBoss) return sortie.damage(enemy,damage,source)
      const previous = enemy.fractureSide
      const dealt = strikeBoss(enemy,x,damage)
      const bank = enemy.fractureSide
      if (bank !== undefined && previous !== bank) sortie.report.armor++
      if (bank !== undefined && previous !== bank && enemy.hp > dealt) {
        const sx = enemy.x + bank * enemy.radius * .62
        spawnSparks(sx, enemy.y, '#ffca76', 32, 9, bank < 0 ? Math.PI : 0)
        addRipple(sx, enemy.y, '#ff7942', 12)
        playRaidCue('heavy',raidStereoPan(sx,enemy.y,landscapeRef.current))
      }
      return sortie.damage(enemy,dealt,source)
    }
    const spawnedAsteroids = spawnedAsteroidsRef.current
    spawnedAsteroids.length = 0
    const spawnedSquidBubbles = spawnedSquidBubblesRef.current
    spawnedSquidBubbles.length = 0
    const breakAsteroid = (asteroid: AsteroidHazard, awardScore: boolean) => {
      asteroid.hp = 0
      spawnedAsteroids.push(...splitAsteroidHazard(
        asteroid,
        stageRef.current,
        getPowerScore(playerRef.current) + (remotePlayerRef.current ? getPowerScore(remotePlayerRef.current) * 0.7 : 0),
      ))
      const scoreValue = asteroid.tier === 2 ? 190 : asteroid.tier === 1 ? 82 : 26
      if (awardScore) {
        player.score += Math.round((scoreValue + stageRef.current * 4) * scoreMult)
        if (remotePlayerRef.current) {
          remotePlayerRef.current.score += Math.round((scoreValue + stageRef.current * 4) * scoreMult)
        }
      }
      spawnSparks(asteroid.x, asteroid.y, asteroid.tier === 2 ? '#fb923c' : '#fbbf24', asteroid.tier === 2 ? 38 : 22, asteroid.tier === 2 ? 8 : 5)
      addRipple(asteroid.x, asteroid.y, asteroid.tier === 2 ? '#fb923c' : '#fbbf24', asteroid.tier === 2 ? 15 : 9)
      playGameSound(asteroid.tier === 2 ? 'explosion_big' : 'explosion',raidAudioPosition(asteroid.x,asteroid.y,landscapeRef.current,playerRef.current))
    }

    const splitSquidBubble = (bubble: Shot) => {
      const splitLevel = bubble.splitLevel ?? 0
      spawnSparks(bubble.x, bubble.y, '#f0abfc', splitLevel >= 2 ? 18 : 38, 7)
      addRipple(bubble.x, bubble.y, '#f472b6', splitLevel >= 2 ? 9 : 15)
      playGameSound(splitLevel >= 2 ? 'explosion' : 'hit')
      if (splitLevel >= 2 || (flight.enabled && bubble.y >= player.y - 12)) return
      const childCount = 2
      for (let i = 0; i < childCount; i += 1) {
        const angle = (i / childCount) * Math.PI * 2 + Math.random() * 0.55
        const radius = Math.max(1.05, bubble.radius * 0.64)
        spawnedSquidBubbles.push({
          id: shotId++,
          x: bubble.x + Math.cos(angle) * radius * 0.8,
          y: bubble.y + Math.sin(angle) * radius * 0.8,
          vx: Math.cos(angle) * (6.7 + splitLevel * 2.35),
          vy: Math.sin(angle) * (6.7 + splitLevel * 2.35),
          damage: splitLevel === 0 ? 2 : 1,
          kind: 'squidBubble',
          radius,
          hp: Math.max(splitLevel === 0 ? 95 : 34, Math.ceil((bubble.hp ?? 100) * 0.58)),
          splitLevel: splitLevel + 1,
          life: Math.max(6, 13 - splitLevel * 2),
          maxLife: Math.max(6, 13 - splitLevel * 2),
          retargetTime: 0.55,
        })
      }
    }

    const finishEnemy = (enemy: Enemy) => {
      if (enemy.rival) {
        beginRivalExit(enemy)
        compactInPlace(enemyShotsRef.current, shot => shot.rivalId !== enemy.id)
        return
      }
      enemiesDestroyedRef.current += 1
      scenePresentation.defeat(enemy)
    }

    const detonateCoreLanderBlast = (shot: Shot, sourceEnemyId?: number) => {
      const spiegelKunai = shot.kind === 'spiegelKunai'
      const blastRadius = CORE_LANDER_AOE_RADIUS * (shot.gnPort ? .56 : shot.burning ? 1.12 : 1)
      const splashDamage = Math.max(1, Math.ceil((shot.coreVolleyDamage ?? shot.damage) * (spiegelKunai ? SPIEGEL_KUNAI_SPLASH_DAMAGE_MULTIPLIER : 0.58)))
      spawnSparks(shot.x, shot.y, spiegelKunai ? '#e2e8f0' : '#fb923c', spiegelKunai ? 14 : 24, spiegelKunai ? 5 : 7)
      addRipple(shot.x, shot.y, spiegelKunai ? '#f87171' : '#fb923c', spiegelKunai ? 9 : 13)
      playGameSound('explosion',raidAudioPosition(shot.x,shot.y,landscapeRef.current,playerRef.current))

      for (const enemy of enemiesRef.current) {
        if (enemy.hp <= 0 || enemy.id === sourceEnemyId || isRaidFighterPhased(enemy)) continue
        const hitRange = blastRadius + enemy.radius
        if (
          Math.abs(shot.x - enemy.x) <= hitRange &&
          Math.abs(shot.y - enemy.y) <= hitRange &&
          (flight.enabled ? flight.separation(shot, enemy, flight.shotLift(shot), flight.enemyLift(enemy)) : distSq(shot, enemy)) <= hitRange * hitRange
        ) {
          const shielded = isRaidBossShielded(enemy)
          if (shielded) continue
          const damage = enemy.isBoss ? Math.max(1, Math.ceil(splashDamage * 0.45)) : absorbRaidFighterShield(enemy, splashDamage)
          if (damage <= 0) continue
          sortie.damage(enemy,damage,damageSource(shot.kind),enemy.isBoss?1:0)
          enemy.hp = enemy.isBoss ? Math.max(1, enemy.hp - damage) : enemy.hp - damage
          playBossCriticalStinger(enemy)
          enemy.hitFlash = Math.max(enemy.hitFlash ?? 0, enemy.isBoss ? 0.18 : enemy.isMiniBoss ? 0.14 : 0.1)
          spawnSparks(enemy.x, enemy.y, spiegelKunai ? '#cbd5e1' : enemy.isBoss ? '#fdba74' : '#fb923c', enemy.isBoss ? 12 : enemy.isMiniBoss ? 9 : 5, enemy.isBoss || enemy.isMiniBoss ? 6 : 4)
          if (enemy.hp <= 0 && !enemy.isBoss) {
            finishEnemy(enemy)
            const scoreValue = getRaidEnemyScoreValue(enemy, waveRef.current)
            player.score += Math.round(scoreValue * scoreMult)
            if (remotePlayer) remotePlayer.score += Math.round(scoreValue * scoreMult)
            dropEnemyPowerUp(enemy)
          }
        }
      }
    }

    for (const bubble of expiredSquidBubbles) splitSquidBubble(bubble)
    expiredSquidBubbles.length = 0

    // Index all active contacts once per physics tick. Querying only the
    // nearby cells avoids scanning every bubble/asteroid/wreck for every
    // fired shot when bosses unleash dense projectile patterns.
    const bubbleHash = bubbleCollisionHashRef.current
    const asteroidHash = asteroidCollisionHashRef.current
    const wreckHash = wreckCollisionHashRef.current
    clearRaidSpatialHash(bubbleHash)
    clearRaidSpatialHash(asteroidHash)
    clearRaidSpatialHash(wreckHash)
    for (const bubble of enemyShotsRef.current) {
      if (bubble.kind === 'squidBubble' && (bubble.hp ?? 1) > 0 && (bubble.life ?? 1) > 0) {
        insertRaidSpatialHash(bubbleHash, bubble, bubble.radius)
      }
    }
    for (const asteroid of asteroidsRef.current) {
      if (asteroid.hp > 0) insertRaidSpatialHash(asteroidHash, asteroid, asteroid.radius)
    }
    for (const wreck of wrecksRef.current) {
      if (wreck.hp > 0) insertRaidSpatialHash(wreckHash, wreck, wreck.width * 0.5, wreck.height * 0.55)
    }

    for (const shot of shotsRef.current) {
      if (shot.y <= -50) continue
      for (const bubble of queryRaidSpatialHash(bubbleHash, shot.x, shot.y, shot.radius)) {
        if (bubble.kind !== 'squidBubble' || (bubble.hp ?? 1) <= 0 || (bubble.retargetTime ?? 0) > 0) continue
        const hitRange = shot.radius + bubble.radius
        if (
          Math.abs(shot.x - bubble.x) <= hitRange &&
          Math.abs(shot.y - bubble.y) <= hitRange &&
          (flight.enabled ? flight.separation(shot, bubble, flight.shotLift(shot), flight.shotLift(bubble)) : distSq(shot, bubble)) <= hitRange * hitRange
        ) {
          const bubbleLevel = bubble.splitLevel ?? 0
          const bubbleSplitHp = bubble.hp ?? 120
          const bubbleArmor = bubbleLevel === 0 ? 0.34 : bubbleLevel === 1 ? 0.42 : bubbleLevel === 2 ? 0.5 : 0.62
          const bubbleHitCap = bubbleLevel === 0 ? 20 : bubbleLevel === 1 ? 18 : bubbleLevel === 2 ? 15 : 12
          const bubbleDamage = bubbleHitDamage(shot, bubbleHitCap, bubbleArmor)
          bubble.hp = (bubble.hp ?? 1) - bubbleDamage
          if (registerSquidBubbleHit(bubble, shot.vx, shot.vy, bubbleDamage)) {
            addRipple(bubble.x, bubble.y, '#f0abfc', 7)
          }
          spawnSparks(shot.x, shot.y, '#f0abfc', 5, 5)
          if (isCoreLanderAoeShot(shot)) {
            detonateCoreLanderBlast(shot)
            shot.y = -999
          } else if (shot.pierce && shot.pierce > 0) {
            shot.pierce -= 1
          } else {
            shot.y = -999
          }
          if ((bubble.hp ?? 0) <= 0) {
            splitSquidBubble({ ...bubble, hp: bubbleSplitHp })
            bubble.life = 0
            bubble.y = HEIGHT + 99
          }
          break
        }
      }
    }
    for (const shot of shotsRef.current) {
      if (shot.y <= -50) continue
      for (const asteroid of queryRaidSpatialHash(asteroidHash, shot.x, shot.y, shot.radius)) {
        if (asteroid.hp <= 0) continue
        const hitRange = shot.radius + asteroid.radius
        if (
          Math.abs(shot.x - asteroid.x) <= hitRange &&
          Math.abs(shot.y - asteroid.y) <= hitRange &&
          (flight.enabled ? flight.separation(shot, asteroid, flight.shotLift(shot), flight.rockLift(asteroid)) : distSq(shot, asteroid)) <= hitRange * hitRange
        ) {
          asteroid.hp -= shot.damage
          const rockY = flight.enabled ? asteroid.y : shot.y
          const rockLift = flight.enabled ? flight.rockLift(asteroid) : undefined
          spawnSparks(shot.x, rockY, '#fbbf24', asteroid.tier === 2 ? 5 : 3, asteroid.tier === 2 ? 5 : 3, undefined, rockLift)
          if (isCoreLanderAoeShot(shot)) {
            detonateCoreLanderBlast(shot)
          } else if (shot.kind === 'rocket') {
            addRipple(shot.x, rockY, '#fb923c', 8, rockLift)
            playGameSound('explosion',raidAudioPosition(shot.x,shot.y,landscapeRef.current,playerRef.current))
          }
          if (isCoreLanderAoeShot(shot)) {
            shot.y = -999
          } else if (shot.pierce && shot.pierce > 0) {
            shot.pierce -= 1
          } else {
            shot.y = -999
          }
          if (asteroid.hp <= 0) {
            breakAsteroid(asteroid, true)
          }
          break
        }
      }
    }

    for (const shot of shotsRef.current) {
      if (shot.y <= -50) continue
      for (const wreck of queryRaidSpatialHash(wreckHash, shot.x, shot.y, shot.radius)) {
        if (wreck.hp <= 0) continue
        const hitX = wreck.width * 0.5 + shot.radius
        const hitY = wreck.height * 0.55 + shot.radius
        if (Math.abs(shot.x - wreck.x) <= hitX && Math.abs(shot.y - wreck.y) <= hitY &&
          (!flight.enabled || Math.abs(flight.shotLift(shot)) <= hitY)) {
          wreck.hp -= shot.damage
          spawnSparks(shot.x, shot.y, '#94a3b8', 5, 5)
          if (isCoreLanderAoeShot(shot)) {
            detonateCoreLanderBlast(shot)
            shot.y = -999
          } else if (shot.pierce && shot.pierce > 0) {
            shot.pierce -= 1
          } else {
            shot.y = -999
          }
          if (wreck.hp <= 0) {
            player.score += Math.round((240 + stageRef.current * 18) * scoreMult)
            if (remotePlayerRef.current) remotePlayerRef.current.score += Math.round((240 + stageRef.current * 18) * scoreMult)
            spawnSparks(wreck.x, wreck.y, '#fb7185', 44, 8)
            addRipple(wreck.x, wreck.y, '#fb7185', 17)
            playGameSound('explosion_big',raidAudioPosition(wreck.x,wreck.y,landscapeRef.current,playerRef.current))
          }
          break
        }
      }
    }

    let bossDefeatedThisFrame = false
    let preserveLoadoutForSuperBoss = false
    let completedRun = false
    const markEnemyDefeatedBySuit = (enemy: Enemy) => {
      finishEnemy(enemy)
      if (enemy.isBoss) {
        bossesDefeatedRef.current += 1
        enemy.defeatTimer = STAGE_CLEAR_SECONDS
        if (enemy.bossKind === 'devil') {
          devilBossDefeatedRef.current = true
          enemy.devilDefeatedTimer = enemy.defeatTimer
          enemy.devilVisualPose = 'rage'
          enemy.devilPoseChangedAt = now
        }
      }
      const scoreValue = getRaidEnemyScoreValue(enemy, waveRef.current)
      player.score += Math.round(scoreValue * scoreMult)
      if (remotePlayerRef.current) {
        remotePlayerRef.current.score += Math.round(scoreValue * scoreMult)
      }
      dropEnemyPowerUp(enemy)
      if (!enemy.isBoss && !enemy.rival) enemy.defeatTimer = Math.max(enemy.defeatTimer ?? 0, GOD_GUNDAM_DEFEAT_HOLD_SECONDS)
      if (enemy.isBoss) {
        playBossCriticalStinger(enemy, true)
        bossDefeatedThisFrame = true
        const clearedStage = stageRef.current
        const nextBossRushStage = raidModeRef.current === 'bossRush' ? nextBoss(clearedStage) : undefined
        const startNormalRaidDevilBonus =
          raidModeRef.current === 'campaign' &&
          enemy.bossKind === 'final' &&
          clearedStage >= MAX_RAID_STAGE &&
          normalRaidDevilBonusEligibleRef.current &&
          !normalRaidDevilBonusTriggeredRef.current
        if (startNormalRaidDevilBonus) {
          normalRaidDevilBonusTriggeredRef.current = true
          preserveLoadoutForSuperBoss = true
          pendingNextStageRef.current = NORMAL_RAID_DEVIL_BONUS_STAGE
          unlockedStageRef.current = MAX_RAID_STAGE
          if (!coOpRunRef.current) {
            saveUnlockedStage(MAX_RAID_STAGE)
            saveCheckpointStage(14)
          }
          bossAlertRef.current = 2.4
          bossMessageRef.current = 'clear'
        } else if (raidModeRef.current === 'bossRush' ? nextBossRushStage === null : raidModeRef.current !== 'endless' && clearedStage >= MAX_RAID_STAGE) {
          completedRun = true
          victoryPendingRef.current = true
          if (raidModeRef.current === 'campaign') {
            unlockedStageRef.current = MAX_RAID_STAGE
          }
          if (raidModeRef.current === 'campaign' && !coOpRunRef.current) {
            saveUnlockedStage(MAX_RAID_STAGE)
            saveCheckpointStage(14)
          }
          bossAlertRef.current = 2.4
          bossMessageRef.current = 'clear'
        } else {
          const nextStage = raidModeRef.current === 'bossRush' ? nextBossRushStage ?? BOSS_RUSH_STAGES[0] : clearedStage + 1
          preserveLoadoutForSuperBoss = raidModeRef.current === 'bossRush' || nextStage % 5 === 0
          pendingNextStageRef.current = nextStage
          if (raidModeRef.current === 'campaign') {
            unlockedStageRef.current = Math.max(unlockedStageRef.current, Math.min(nextStage, MAX_RAID_STAGE))
            if (!coOpRunRef.current) saveUnlockedStage(unlockedStageRef.current)
          }
          if (raidModeRef.current === 'campaign' && !coOpRunRef.current && (RAID_CHECKPOINTS as readonly number[]).includes(nextStage)) {
            saveCheckpointStage(nextStage)
          }
          bossAlertRef.current = 2.4
          bossMessageRef.current = 'clear'
        }
        player.godMeleeCloak = 0
        if (remotePlayerRef.current) remotePlayerRef.current.godMeleeCloak = 0
      playGameSound('levelup')
      playGameSound('combo')
      window.setTimeout(() => playGameSound('score'), 180)
    }

    }
    const spawnGodGundamPassiveStrike = (owner: Player, target: Vec & { radius: number }, visualIndex: number, sourceOverride?: Vec, preserveChain = false, attackSideOverride?: -1 | 1) => {
      const model = getPlayerCoreLanderCombatModel(owner, progressRef.current) ?? 'godGundam'
      if (model === 'wingGundam' || model === 'epyon' || model === 'strikeFreedom' || model === 'infiniteJustice' || model === 'ooRaiser' || model === 'reborns') return
      const sourceX = sourceOverride?.x ?? owner.godMeleeChainX ?? owner.x
      const sourceY = sourceOverride?.y ?? owner.godMeleeChainY ?? owner.y
      const side = sourceX <= target.x ? -1 : 1
      godMeleeStrikesRef.current.push({
        id: godMeleeStrikeId++,
        x: target.x,
        y: target.y,
        sourceX,
        sourceY,
        model,
        lift: flight.effectLift(target.x,target.y,enemiesRef.current,asteroidsRef.current),
        sourceLift: flight.effectLift(sourceX,sourceY,enemiesRef.current,asteroidsRef.current),
        pose: getGodGundamPassivePose(visualIndex, model),
        side,
        age: 0,
        duration: GOD_GUNDAM_MELEE_VISUAL_DURATION_SECONDS,
        size: 1,
        targetRadius: target.radius,
        burning: isCoreLanderBurning(owner),
        impactOnly: !preserveChain && !!godBarrageRef.current && owner === (godBarrageRef.current.casterIsGuest ? remotePlayerRef.current : playerRef.current),
        clone: preserveChain,
        attackSideOverride,
      })
      if (!preserveChain) {
        owner.godMeleeChainX = target.x
        owner.godMeleeChainY = target.y
      }
    }
    const updateGodGundamMeleePassive = (owner: Player) => {
      if (!isGodGundamBarragePilot(owner, progressRef.current) || owner.hp <= 0) {
        owner.godMeleeHeat = 0
        owner.godMeleeExhaust = 0
        owner.godMeleeVisualTimer = 0
        owner.godMeleeCloak = 0
        return
      }
      if ((owner.godMeleeExhaust ?? 0) > 0) {
        owner.godMeleeHeat = Math.max(0, (owner.godMeleeHeat ?? 0) - dt * 4)
        owner.godMeleeChainX = owner.x
        owner.godMeleeChainY = owner.y
        return
      }

      const ownerModel = getPlayerCoreLanderCombatModel(owner, progressRef.current) ?? 'godGundam'
      const ownerDamageScale = owner === devilAssistPlayerRef.current ? DEVIL_ASSIST_DAMAGE_SCALE : 1
      const meleeColor = ownerModel === 'spiegel' ? '#f87171' : '#facc15'
      const meleeRippleColor = ownerModel === 'spiegel' ? '#e2e8f0' : '#fbbf24'
      const range = getGodGundamMeleeRange(owner, ownerModel)
      type GodMeleeCandidate = {
        target: (Enemy | AsteroidHazard | Shot) & { id: number; radius: number }
        kind: 'enemy' | 'asteroid' | 'bubble'
        key: string
      }
      const meleeCandidates: Array<GodMeleeCandidate & { distance: number }> = []
      const chainOrigin = { x: owner.godMeleeChainX ?? owner.x, y: owner.godMeleeChainY ?? owner.y }
      const lastTargetKey = owner.godMeleeLastTargetKey ?? ''
      const considerTarget = (target: (Enemy | AsteroidHazard | Shot) & { id: number; radius: number }, key: string, kind: GodMeleeCandidate['kind'], hitRange: number) => {
        const ownerDistance = distSq(owner, target)
        if (ownerDistance > hitRange * hitRange) return
        const chainDistance = distSq(chainOrigin, target)
        meleeCandidates.push({ target, kind, key, distance: chainDistance })
      }
      for (const enemy of enemiesRef.current) {
        if (enemy.hp <= 0 || enemy.y < -18 || enemy.y > HEIGHT + 16) continue
        considerTarget(enemy, `e:${enemy.id}`, 'enemy', range + enemy.radius)
      }
      for (const asteroid of asteroidsRef.current) {
        if (asteroid.hp <= 0 || asteroid.y < -asteroid.radius - 20 || asteroid.y > HEIGHT + asteroid.radius + 20) continue
        considerTarget(asteroid, `a:${asteroid.id}`, 'asteroid', Math.max(range, range + asteroid.radius * 0.55))
      }
      for (const bubble of enemyShotsRef.current) {
        if (bubble.kind !== 'squidBubble' || (bubble.hp ?? 1) <= 0 || bubble.y < -18 || bubble.y > HEIGHT + 18) continue
        considerTarget(bubble, `b:${bubble.id}`, 'bubble', range + bubble.radius * 2.2)
      }
      let preferredTarget: (GodMeleeCandidate & { distance: number }) | null = null
      let fallbackTarget: (GodMeleeCandidate & { distance: number }) | null = null
      for (const candidate of meleeCandidates) {
        if (candidate.key !== lastTargetKey) {
          if (!preferredTarget || candidate.distance < preferredTarget.distance) preferredTarget = candidate
        } else if (!fallbackTarget || candidate.distance < fallbackTarget.distance) {
          fallbackTarget = candidate
        }
      }
      const candidate = preferredTarget ?? fallbackTarget
      if (!candidate) {
        owner.godMeleeHeat = Math.max(0, (owner.godMeleeHeat ?? 0) - dt * GOD_GUNDAM_MELEE_HEAT_RECOVERY_PER_SECOND)
        owner.godMeleeChainX = owner.x
        owner.godMeleeChainY = owner.y
        owner.godMeleeLastTargetKey = ''
        return
      }
      owner.godMeleeLastTargetKey = candidate.key

      owner.godMeleeHeat = (owner.godMeleeHeat ?? 0) + dt
      owner.godMeleeCloak = Math.max(owner.godMeleeCloak ?? 0, GOD_GUNDAM_MELEE_VISUAL_DURATION_SECONDS * 0.9)
      owner.invuln = Math.max(owner.invuln, 0.2)
      if (owner.godMeleeHeat >= GOD_GUNDAM_MELEE_EXHAUST_LIMIT_SECONDS) {
        owner.godMeleeHeat = 0
        owner.godMeleeExhaust = GOD_GUNDAM_MELEE_EXHAUST_COOLDOWN_SECONDS
        owner.godMeleeCloak = 0
        owner.godMeleeChainX = owner.x
        owner.godMeleeChainY = owner.y
        owner.godMeleeLastTargetKey = ''
        addRipple(owner.x, owner.y, meleeColor, 14)
        spawnSparks(owner.x, owner.y, meleeColor, 26, 6)
        return
      }

      const spiegelClonesActive = hasSpiegelShadowClones(owner, ownerModel)
      const isMeleeCandidateAlive = (meleeCandidate: GodMeleeCandidate) => {
        if (meleeCandidate.kind === 'enemy') return (meleeCandidate.target as Enemy).hp > 0
        if (meleeCandidate.kind === 'asteroid') return (meleeCandidate.target as AsteroidHazard).hp > 0
        return ((meleeCandidate.target as Shot).hp ?? 1) > 0 && ((meleeCandidate.target as Shot).life ?? 0) > 0
      }
      const pickSpiegelCloneCandidate = (side: -1 | 1, usedKeys: string[]) => {
        let best: (GodMeleeCandidate & { distance: number }) | null = null
        let fallback: (GodMeleeCandidate & { distance: number }) | null = null
        let bestScore = Number.POSITIVE_INFINITY
        let fallbackScore = Number.POSITIVE_INFINITY
        for (const meleeCandidate of meleeCandidates) {
          if (!isMeleeCandidateAlive(meleeCandidate)) continue
          const directionBias = side < 0
            ? Math.max(0, meleeCandidate.target.x - owner.x)
            : Math.max(0, owner.x - meleeCandidate.target.x)
          const score = meleeCandidate.distance + directionBias * directionBias * 0.8 + Math.abs(meleeCandidate.target.y - owner.y) * 1.8
          if (usedKeys.includes(meleeCandidate.key)) {
            if (score < fallbackScore) {
              fallback = meleeCandidate
              fallbackScore = score
            }
          } else if (score < bestScore) {
            best = meleeCandidate
            bestScore = score
          }
        }
        return best ?? fallback
      }
      const drawMeleeCandidateHit = (meleeCandidate: GodMeleeCandidate & { distance: number }, visualIndex: number, sourceOverride?: Vec, clone = false, attackSideOverride?: -1 | 1) => {
        const hitTarget = meleeCandidate.target
        spawnGodGundamPassiveStrike(owner, hitTarget, visualIndex, sourceOverride, clone, attackSideOverride)
        const strikeEnemy = meleeCandidate.kind === 'enemy' ? meleeCandidate.target as Enemy : null
        spawnSparks(hitTarget.x, hitTarget.y, clone ? '#e2e8f0' : meleeColor, strikeEnemy?.isBoss ? 7 : strikeEnemy?.isMiniBoss ? 6 : 4, clone ? 3 : 4)
        if (!clone) playCoreLanderPhysicalAttackSound(godMeleeStrikeId + hitTarget.id)
        if (!clone && godMeleeStrikeId % 4 === 0) addRipple(hitTarget.x, hitTarget.y, meleeRippleColor, strikeEnemy?.isBoss ? 6 : 4)
        if (clone && visualIndex % 3 === 0) addRipple(hitTarget.x, hitTarget.y, '#e2e8f0', strikeEnemy?.isBoss ? 5 : 3)
      }
      const damageMeleeCandidate = (meleeCandidate: GodMeleeCandidate & { distance: number }, damageScale = 1) => {
        if (meleeCandidate.kind === 'enemy') {
          const targetEnemy = meleeCandidate.target as Enemy
          if (targetEnemy.hp <= 0) return false
          const damage = getGodGundamMeleeDamagePerSecond(owner, targetEnemy, stageRef.current, ownerModel) * dt * damageScale
          targetEnemy.shieldTime = 0
          targetEnemy.hp -= directHit(targetEnemy,owner.x,damage)
          playBossCriticalStinger(targetEnemy)
          targetEnemy.hitFlash = Math.max(targetEnemy.hitFlash ?? 0, targetEnemy.isBoss ? 0.18 : targetEnemy.isMiniBoss ? 0.14 : 0.1)
          if (targetEnemy.hp <= 0) markEnemyDefeatedBySuit(targetEnemy)
          return true
        }
        if (meleeCandidate.kind === 'asteroid') {
          const targetAsteroid = meleeCandidate.target as AsteroidHazard
          if (targetAsteroid.hp <= 0) return false
          targetAsteroid.hp -= (getPlayerBaseAttack(owner) + getGodGundamStageAttackBonus(stageRef.current)) * GOD_GUNDAM_MELEE_DAMAGE_PER_SECOND * 1.35 * dt * damageScale
          if (targetAsteroid.hp <= 0) {
            const scoreValue = 180 + stageRef.current * 15 + targetAsteroid.tier * 80
            player.score += Math.round(scoreValue * scoreMult)
            if (remotePlayerRef.current) remotePlayerRef.current.score += Math.round(scoreValue * scoreMult)
            spawnSparks(targetAsteroid.x, targetAsteroid.y, targetAsteroid.tier === 2 ? '#fb923c' : '#fbbf24', targetAsteroid.tier === 2 ? 38 : 22, targetAsteroid.tier === 2 ? 8 : 5)
            addRipple(targetAsteroid.x, targetAsteroid.y, targetAsteroid.tier === 2 ? '#fb923c' : '#fbbf24', targetAsteroid.tier === 2 ? 15 : 9)
            playGameSound(targetAsteroid.tier === 2 ? 'explosion_big' : 'explosion',raidAudioPosition(targetAsteroid.x,targetAsteroid.y,landscapeRef.current,playerRef.current))
          }
          return true
        }
        const targetBubble = meleeCandidate.target as Shot
        if ((targetBubble.hp ?? 1) <= 0) return false
        const splitHp = targetBubble.hp ?? 120
        targetBubble.hp = (targetBubble.hp ?? 1) - (getPlayerBaseAttack(owner) + getGodGundamStageAttackBonus(stageRef.current)) * GOD_GUNDAM_MELEE_DAMAGE_PER_SECOND * 1.42 * dt * damageScale
        if ((targetBubble.hp ?? 0) <= 0) {
          splitSquidBubble({ ...targetBubble, hp: splitHp })
          targetBubble.life = 0
          targetBubble.y = HEIGHT + 99
        }
        return true
      }

      if ((owner.godMeleeVisualTimer ?? 0) <= 0) {
        drawMeleeCandidateHit(candidate, godMeleeStrikeId)
        if (spiegelClonesActive) {
          const visualUsedKeys = [candidate.key]
          for (const side of [-1, 1] as const) {
            const cloneCandidate = pickSpiegelCloneCandidate(side, visualUsedKeys)
            if (!cloneCandidate) continue
            drawMeleeCandidateHit(cloneCandidate, godMeleeStrikeId + side * 17, { x: owner.x + side * SPIEGEL_SHADOW_CLONE_OFFSET, y: owner.y + (side < 0 ? -7 : 7) }, true, side)
            visualUsedKeys.push(cloneCandidate.key)
          }
        }
        owner.godMeleeVisualTimer = GOD_GUNDAM_MELEE_VISUAL_INTERVAL_SECONDS
      }

      damageMeleeCandidate(candidate, ownerDamageScale)
      if (spiegelClonesActive) {
        const cloneDamageMultiplier = getSpiegelShadowCloneDamageMultiplier(owner, ownerModel)
        const usedCloneKeys = [candidate.key]
        for (const side of [-1, 1] as const) {
          const cloneCandidate = pickSpiegelCloneCandidate(side, usedCloneKeys)
          if (!cloneCandidate) continue
          damageMeleeCandidate(cloneCandidate, cloneDamageMultiplier * ownerDamageScale)
          usedCloneKeys.push(cloneCandidate.key)
        }
      }
    }
    if (!bossDefeatedThisFrame) {
      if (!playerInGodBarrage) updateGodGundamMeleePassive(player)
      const remoteOwner = remotePlayerRef.current
      if (remoteOwner && !remotePlayerInGodBarrage && !bossDefeatedThisFrame) updateGodGundamMeleePassive(remoteOwner)
      const devilAssistOwner = devilAssistPlayerRef.current
      if (devilAssistOwner && devilAssistEntryRef.current <= 0 && !bossDefeatedThisFrame) updateGodGundamMeleePassive(devilAssistOwner)
    }
    // One host-authoritative impact for every live target in the arena.
    // Use the suit kill handler so boss clears, drops and scores fire once.
    const slashArena = (owner:Player) => {
      const state=owner.epyon
      if(!state || owner.hp<=0 || !advanceExcalibur(state,dt))return
      const attack=getPlayerBaseAttack(owner)+getGodGundamStageAttackBonus(stageRef.current)
      for(const enemy of enemiesRef.current) {
        if(enemy.hp<=0 || enemy.y<=-18 || enemy.y>=HEIGHT+16)continue
        const power=excaliburDamage(enemy,attack)
        const hit:Shot={id:shotId++,kind:'epyonSlash',x:enemy.x,y:enemy.y,vx:1,vy:-1,radius:5,damage:power}
        const lift=flight.enemyLift(enemy)
        // Like the area blast, this cut breaks through temporary shields.
        enemy.shieldTime=0
        if(enemy.fighterShield){enemy.fighterShield=0;enemy.fighterShieldFlash=.34}
        recordBossImpact(enemy,hit,false,flight.enabled?0:undefined)
        recordMark(enemy,hit)
        enemy.hp-=directHit(enemy,enemy.x,power,'special')
        enemy.hitFlash=.18
        spawnSparks(enemy.x,enemy.y,'#ff7951',enemy.isBoss?36:9,8,-.52,lift)
        addRipple(enemy.x,enemy.y,'#ff203e',enemy.isBoss?24:7,lift)
        if(enemy.hp<=0)markEnemyDefeatedBySuit(enemy)
        else playBossCriticalStinger(enemy)
      }
      playRaidCue('heavy',raidStereoPan(owner.x,owner.y,landscapeRef.current))
      playGameSound('explosion_big',raidAudioPosition(owner.x,owner.y,landscapeRef.current,player))
      triggerScreenShake(4.8,320)
    }
    if(player.epyon?.excaliburAge!==undefined)slashArena(player)
    if(remotePlayer?.epyon?.excaliburAge!==undefined && !bossDefeatedThisFrame)slashArena(remotePlayer)
    if(player.visualShipKey==='reborns' || remotePlayer?.visualShipKey==='reborns'){
      for(const pilot of [player,remotePlayer]){
        if(pilot?.visualShipKey!=='reborns' || pilot.hp<=0 || bossDefeatedThisFrame)continue
        const charge=pilot===player?specialPress[0].fraction(now)
          :sameScreenCoopRef.current?specialPress[1].fraction(now):remoteChargeRef.current
        const attack=getPlayerBaseAttack(pilot)+getGodGundamStageAttackBonus(stageRef.current)
        advanceReborns(pilot,dt,charge,attack,pilot===player?flight:wingFlight,
          enemiesRef.current.filter(e=>!isRaidFighterPhased(e)),enemyShotsRef.current,(enemy,power,finish)=>{
            if(enemy.hp<=0 || bossDefeatedThisFrame)return
            const {x,y}=enemy
            const hit:Shot={id:shotId++,kind:'freedomRay',x,y,vx:x-pilot.x,vy:y-pilot.y,radius:2,damage:power}
            const blocked=isRaidBossShielded(enemy)
            recordBossImpact(enemy,hit,blocked,flight.enabled?0:undefined)
            spawnSparks(x,y,blocked?'#ffcf53':'#ff417b',finish?23:3,finish?8:4,undefined,flight.enemyLift(enemy))
            if(finish){
              triggerScreenShake(2.8,220)
              playRaidCue('heavy',raidStereoPan(pilot.x,pilot.y,landscapeRef.current))
            }
            if(blocked)return
            const damage=absorbRaidFighterShield(enemy,Math.ceil(power))
            if(damage<=0)return
            recordMark(enemy,hit)
            enemy.hp-=directHit(enemy,x,damage,'special')
            enemy.hitFlash=Math.max(enemy.hitFlash??0,.08)
            playBossCriticalStinger(enemy)
            if(enemy.hp<=0)markEnemyDefeatedBySuit(enemy)
          })
      }
    }
    if((player.duel || remotePlayer?.duel) && !bossDefeatedThisFrame){
      for(const owner of [player,remotePlayer]){
        if(!owner?.duel || bossDefeatedThisFrame)continue
        const ownerFlight=owner===remotePlayer?wingFlight:flight
        advanceDuel(owner,dt,ownerFlight,enemiesRef.current,(enemy,power,kind)=>{
          if(bossDefeatedThisFrame || enemy.hp<=0)return
          const x=enemy.x,y=enemy.y, beam=kind==='beam', final=kind==='finish'
          const hit:Shot={id:shotId++,kind:beam?'freedomRay':'epyonSlash',x,y,vx:x-owner.x,vy:y-owner.y,radius:3,damage:power}
          const blocked=isRaidBossShielded(enemy)
          recordBossImpact(enemy,hit,blocked,flight.enabled?0:undefined)
          spawnSparks(x,y,blocked?'#ffcd64':beam || owner.visualShipKey==='ooRaiser'?'#70ffe4':'#ff679f',final?30:beam?4:10,final?9:5,undefined,flight.enemyLift(enemy))
          if(beam)playGameSound('laser',raidAudioPosition(x,y,landscapeRef.current,player))
          else playRaidCue('heavy',raidStereoPan(x,y,landscapeRef.current))
          if(final)triggerScreenShake(3,230)
          if(blocked)return
          const damage=absorbRaidFighterShield(enemy,power)
          if(damage<=0)return
          recordMark(enemy,hit)
          enemy.hp-=directHit(enemy,x,damage,'special')
          enemy.hitFlash=Math.max(enemy.hitFlash??0,final?.21:.088)
          playBossCriticalStinger(enemy)
          if(enemy.hp<=0)markEnemyDefeatedBySuit(enemy)
        })
      }
    }
    if((player.dragoons || remotePlayer?.dragoons) && !bossDefeatedThisFrame){
      const live=enemiesRef.current.filter(e=>e.hp>0 && e.y>=0 && e.y<HEIGHT &&
        (!flight.enabled || e.y<player.y-1) && !isRaidFighterPhased(e))
      // The host resolves both pilots' volleys on independent clocks.
      for(const owner of [player,remotePlayer]){
        if(!owner?.dragoons || bossDefeatedThisFrame)continue
        const salvo=owner.dragoons
        if(salvo.burst && salvo.age<HUNT_START && salvo.age+dt>=HUNT_START && owner.hp>0){
          playGameSound('laser',raidAudioPosition(owner.x,owner.y,landscapeRef.current,player))
          playRaidCue('heavy',raidStereoPan(owner.x,owner.y,landscapeRef.current))
          triggerScreenShake(2.6,240)
        }
        const done=advanceDragoons(salvo,dt,owner,flight,live,(enemy,pod,power)=>{
          if(bossDefeatedThisFrame)return
          const x=pod.tx, y=pod.ty
          const hit:Shot={id:shotId++,kind:'freedomRay',x,y,vx:x-pod.x,vy:y-pod.y,radius:1,damage:power}
          const blocked=isRaidBossShielded(enemy)
          recordBossImpact(enemy,hit,blocked,flight.enabled?0:undefined)
          const weapon=salvo.burst?.guns.indexOf(pod)??-1
          spawnSparks(x,y,blocked?'#ffcf53':weapon<0?'#79ffb3':weapon<2?'#ff4659':'#54bfff',salvo.burst?2:4,4,undefined,pod.tz)
          if(blocked)return
          const damage=absorbRaidFighterShield(enemy,Math.max(power,enemy.isBoss && !salvo.burst ? Math.ceil(enemy.maxHp*.006) : 0))
          if(damage<=0)return
          recordMark(enemy,hit)
          enemy.hp-=directHit(enemy,x,damage,'special')
          enemy.hitFlash=Math.max(enemy.hitFlash??0,.075)
          playBossCriticalStinger(enemy)
          if(enemy.hp<=0)markEnemyDefeatedBySuit(enemy)
        })
        if(done)owner.dragoons=undefined
      }
    }
    const updateWingBeam = (owner: Player) => {
      const beam = owner.wingBeam
      if (!beam) return
      const { hits, explode, done } = advanceWingBeam(beam, dt)
      if (done || owner.hp <= 0) {
        owner.wingBeam = undefined
        return
      }
      if (!hits && !explode) return

      const ray = wingRay(owner, flight)
      const applyBeam = (blast: boolean, count: number) => {
        const center = blast ? beam.impact : undefined
        let farthest = Infinity
        const touches = (body: Vec & {radius: number}, lift: number) => {
          if (center) return wingExplosionHits(center, body, lift)
          if (!wingContact(ray, body, lift)) return false
          if (body.y < farthest) {
            farthest = body.y
            beam.impact = wingPoint(ray, Math.max(0, body.y))
          }
          return true
        }
        const power = beam.damage * (blast ? 6 : count)
        for (const enemy of enemiesRef.current) {
          if (enemy.hp <= 0 || isRaidFighterPhased(enemy)) continue
          const lift = flight.enemyLift(enemy)
          if (!touches(enemy, lift)) continue
          const point = center ?? wingPoint(ray, enemy.y)
          const x = enemy.x + clamp(point.x - enemy.x, -enemy.radius * .68, enemy.radius * .68)
          const hit: Shot = { id: shotId++, kind: 'laser', x, y: enemy.y, vx: ray.dx, vy: -1, radius: 1, damage: power }
          const blocked = isRaidBossShielded(enemy)
          recordBossImpact(enemy, hit, blocked, flight.enabled ? point.lift - lift : undefined)
          spawnSparks(x, enemy.y, blocked ? '#ffcf53' : '#66ffe0', blast ? 14 : 5, 5, undefined, lift)
          if (blocked) continue
          // A full, uninterrupted lock takes at least half a boss health bar
          // before armor. The final detonation also catches nearby ships.
          const floor = enemy.isBoss ? Math.ceil(enemy.maxHp * (blast ? .18 : .025 * count)) : 0
          const damage = absorbRaidFighterShield(enemy, Math.max(power, floor))
          if (damage <= 0) continue
          recordMark(enemy, hit)
          enemy.hp -= directHit(enemy, x, damage, 'special')
          enemy.hitFlash = Math.max(enemy.hitFlash ?? 0, .09)
          playBossCriticalStinger(enemy)
          if (enemy.hp <= 0) markEnemyDefeatedBySuit(enemy)
        }
        for (const rock of asteroidsRef.current) {
          if (rock.hp <= 0 || !touches(rock, flight.rockLift(rock))) continue
          rock.hp -= power
          if (rock.hp <= 0) breakAsteroid(rock, true)
        }
        for (const bubble of enemyShotsRef.current) {
          if (bubble.kind !== 'squidBubble' || (bubble.hp ?? 1) <= 0 || !touches(bubble, flight.shotLift(bubble))) continue
          const hp = bubble.hp ?? 120
          bubble.hp = hp - power
          if (bubble.hp <= 0) {
            splitSquidBubble({ ...bubble, hp })
            bubble.life = 0
            bubble.y = HEIGHT + 99
          }
        }
      }
      if (hits) applyBeam(false, hits)
      if (explode || bossDefeatedThisFrame) {
        const end = beam.impact ??= wingPoint(ray, Math.min(5, ray.y))
        applyBeam(true, 1)
        spawnSparks(end.x, end.y, '#fff8bd', 64, 11, undefined, end.lift)
        addRipple(end.x, end.y, '#36ffc7', WING_BLAST_RADIUS, end.lift)
        addRipple(end.x, end.y, '#fff6cd', WING_BLAST_RADIUS * .65, end.lift)
        playGameSound('explosion_big', raidAudioPosition(end.x, end.y, landscapeRef.current, player))
        triggerScreenShake(4.4, 430)
      }
    }
    if (player.wingBeam && !bossDefeatedThisFrame) updateWingBeam(player)
    if (remotePlayer?.wingBeam && !bossDefeatedThisFrame) updateWingBeam(remotePlayer)
    const godBarrage = godBarrageRef.current
    if (godBarrage && !bossDefeatedThisFrame) {
      const barrageTargets = godBarrageDamageTargetsScratch
      barrageTargets.length = 0
      for (let index = 0; index < enemiesRef.current.length; index += 1) {
        const enemy = enemiesRef.current[index]
        if (enemy.hp > 0 && enemy.y > -18 && enemy.y < HEIGHT + 16) barrageTargets.push(enemy)
      }
      const barrageAsteroidTargets = asteroidsRef.current
      const barrageBubbleTargets = enemyShotsRef.current
      let hasBarrageUtilityTarget = false
      for (const asteroid of barrageAsteroidTargets) {
        if (asteroid.hp > 0 && asteroid.y > -18 && asteroid.y < HEIGHT + 16) {
          hasBarrageUtilityTarget = true
          break
        }
      }
      if (!hasBarrageUtilityTarget) {
        for (const bubble of barrageBubbleTargets) {
          if (bubble.kind === 'squidBubble' && (bubble.hp ?? 1) > 0 && bubble.y > -18 && bubble.y < HEIGHT + 16) {
            hasBarrageUtilityTarget = true
            break
          }
        }
      }
      if (barrageTargets.length === 0 && !hasBarrageUtilityTarget) {
        finishBarrage()
      } else {
        godBarrage.hitTimer -= dt
        const playerPowerScore = getPlayerCoreLanderCombatModel(player, progressRef.current) ? Math.max(0, player.rank - 1) : getPowerScore(player)
        const remoteOwner = remotePlayerRef.current
        const remotePowerScore = remoteOwner
          ? getPlayerCoreLanderCombatModel(remoteOwner, progressRef.current)
            ? Math.max(0, remoteOwner.rank - 1)
            : getPowerScore(remoteOwner)
          : 0
        const powerScore = playerPowerScore + (remoteOwner ? Math.round(remotePowerScore * 0.6) : 0)
        const caster = godBarrage.casterIsGuest && remoteOwner ? remoteOwner : player
        const barrageModel = godBarrage.model ?? 'godGundam'
        const damageMultiplier = godBarrage.damageMultiplier ?? getGodGundamBarrageDamageMultiplier(caster, barrageModel)
        while (godBarrage.hitTimer <= 0 && !bossDefeatedThisFrame) {
          godBarrage.hitTimer += GOD_GUNDAM_BARRAGE_HIT_INTERVAL_SECONDS
          godBarrage.hitIndex += 1
          let hitAnyTarget = false
          for (let targetIndex = 0; targetIndex < barrageTargets.length; targetIndex += 1) {
            const target = barrageTargets[targetIndex]
            if (target.hp <= 0) continue
            const baseDamage = target.isBoss || target.isMiniBoss
              ? getGodGundamBarrageBossDamage(target, stageRef.current, powerScore)
              : Math.max(46 + stageRef.current * 5 + powerScore * 3, Math.round(target.maxHp * 0.34))
            const damage = Math.max(1, Math.round(baseDamage * damageMultiplier))
            spawnGodGundamPassiveStrike(caster, target, godBarrage.hitIndex + target.id)
            target.shieldTime = 0
            target.hp -= directHit(target,caster.x,damage)
            playBossCriticalStinger(target)
            target.hitFlash = Math.max(target.hitFlash ?? 0, target.isBoss ? 0.26 : target.isMiniBoss ? 0.2 : 0.14)
            hitAnyTarget = true
            const side = (godBarrage.hitIndex + target.id) % 2 === 0 ? -1 : 1
            spawnSparks(target.x + side * target.radius * 0.34, target.y + ((godBarrage.hitIndex + target.id) % 3 - 1) * 4, '#facc15', target.isBoss ? 18 : target.isMiniBoss ? 12 : 7, 6)
            if ((godBarrage.hitIndex + target.id) % 3 === 0) addRipple(target.x, target.y, '#fbbf24', target.isBoss ? 10 : target.isMiniBoss ? 7 : 5)
            if (target.hp <= 0) {
              markEnemyDefeatedBySuit(target)
              if (target.isBoss) {
                finishBarrage()
                break
              }
            }
          }
          if (!bossDefeatedThisFrame && godBarrageRef.current && barrageModel === 'spiegel' && godBarrage.burning) {
            let cloneTargetCount = 0
            for (const target of barrageTargets) {
              if (target.hp > 0) cloneTargetCount += 1
            }
            const cloneUsedTargetIds: number[] = []
            for (const side of [-1, 1] as const) {
              let cloneTarget: Enemy | null = null
              let bestCloneScore = Number.POSITIVE_INFINITY
              for (const target of barrageTargets) {
                if (target.hp <= 0) continue
                if (cloneUsedTargetIds.includes(target.id) && cloneTargetCount > 1) continue
                const directionBias = side < 0 ? Math.max(0, target.x - caster.x) : Math.max(0, caster.x - target.x)
                const score = directionBias * directionBias + Math.abs(target.y - caster.y) * 1.5 + ((godBarrage.hitIndex + target.id) % 7) * 3
                if (score < bestCloneScore) {
                  cloneTarget = target
                  bestCloneScore = score
                }
              }
              if (!cloneTarget) continue
              const clonePower = cloneTarget.isBoss || cloneTarget.isMiniBoss
                ? getGodGundamBarrageBossDamage(cloneTarget, stageRef.current, powerScore)
                : Math.max(46 + stageRef.current * 5 + powerScore * 3, Math.round(cloneTarget.maxHp * 0.34))
              const cloneDamage = Math.max(1, Math.round(clonePower * damageMultiplier * getSpiegelShadowCloneDamageMultiplier(caster, barrageModel)))
              spawnGodGundamPassiveStrike(caster, cloneTarget, godBarrage.hitIndex + cloneTarget.id + side * 23, { x: caster.x + side * SPIEGEL_SHADOW_CLONE_OFFSET, y: caster.y + (side < 0 ? -7 : 7) }, true, side)
              cloneTarget.shieldTime = 0
              cloneTarget.hp -= directHit(cloneTarget,caster.x + side * SPIEGEL_SHADOW_CLONE_OFFSET,cloneDamage)
              playBossCriticalStinger(cloneTarget)
              cloneTarget.hitFlash = Math.max(cloneTarget.hitFlash ?? 0, cloneTarget.isBoss ? 0.2 : cloneTarget.isMiniBoss ? 0.16 : 0.11)
              hitAnyTarget = true
              cloneUsedTargetIds.push(cloneTarget.id)
              spawnSparks(cloneTarget.x + side * cloneTarget.radius * 0.28, cloneTarget.y, '#e2e8f0', cloneTarget.isBoss ? 12 : cloneTarget.isMiniBoss ? 8 : 5, 5)
              if (cloneTarget.hp <= 0) {
                markEnemyDefeatedBySuit(cloneTarget)
                if (cloneTarget.isBoss) {
                  finishBarrage()
                  break
                }
              }
            }
          }
          if (!bossDefeatedThisFrame && godBarrageRef.current) {
            for (const asteroid of barrageAsteroidTargets) {
              if (asteroid.hp <= 0 || asteroid.y <= -18 || asteroid.y >= HEIGHT + 16) continue
              spawnGodGundamPassiveStrike(caster, asteroid, godBarrage.hitIndex + asteroid.id)
              const damage = Math.max(1, Math.round(Math.max(70 + stageRef.current * 8 + powerScore * 3, asteroid.maxHp * 0.24) * damageMultiplier))
              asteroid.hp -= damage
              hitAnyTarget = true
              spawnSparks(asteroid.x, asteroid.y, '#facc15', asteroid.tier === 2 ? 10 : 6, 5)
              if (asteroid.hp <= 0) {
                const scoreValue = 180 + stageRef.current * 15 + asteroid.tier * 80
                player.score += Math.round(scoreValue * scoreMult)
                if (remotePlayerRef.current) remotePlayerRef.current.score += Math.round(scoreValue * scoreMult)
                spawnSparks(asteroid.x, asteroid.y, asteroid.tier === 2 ? '#fb923c' : '#fbbf24', asteroid.tier === 2 ? 38 : 22, asteroid.tier === 2 ? 8 : 5)
                addRipple(asteroid.x, asteroid.y, asteroid.tier === 2 ? '#fb923c' : '#fbbf24', asteroid.tier === 2 ? 15 : 9)
                playGameSound(asteroid.tier === 2 ? 'explosion_big' : 'explosion',raidAudioPosition(asteroid.x,asteroid.y,landscapeRef.current,playerRef.current))
              }
            }
            for (const bubble of barrageBubbleTargets) {
              if (bubble.kind !== 'squidBubble' || (bubble.hp ?? 1) <= 0 || bubble.y <= -18 || bubble.y >= HEIGHT + 16) continue
              spawnGodGundamPassiveStrike(caster, bubble, godBarrage.hitIndex + bubble.id)
              const splitHp = bubble.hp ?? 120
              const damage = Math.max(1, Math.round(Math.max(30 + stageRef.current * 4 + powerScore * 2, splitHp * 0.45) * damageMultiplier))
              bubble.hp = splitHp - damage
              if (registerSquidBubbleHit(bubble, bubble.x - caster.x, bubble.y - caster.y, damage)) {
                addRipple(bubble.x, bubble.y, '#f0abfc', 7)
              }
              hitAnyTarget = true
              spawnSparks(bubble.x, bubble.y, '#f0abfc', 6, 5)
              if ((bubble.hp ?? 0) <= 0) {
                splitSquidBubble({ ...bubble, hp: splitHp })
                bubble.life = 0
                bubble.y = HEIGHT + 99
              }
            }
          }
          if (hitAnyTarget) playCoreLanderPhysicalAttackSound(godBarrage.hitIndex + (godBarrage.seed % 9))
          if (!hitAnyTarget) finishBarrage()
        }
      }
    }
    const enemyCollisionBuckets = enemyCollisionBucketsRef.current
    const largeEnemyCollision = largeEnemyCollisionRef.current
    const shotCollisionCandidates = shotCollisionCandidatesRef.current
    buildEnemyCollisionBuckets(enemiesRef.current, enemyCollisionBuckets, largeEnemyCollision)
    const viewport = viewportMetricsRef.current
    for (const shot of shotsRef.current) {
      if (shot.y <= -50) continue
      const wave = shot.kind==='epyonSlash'
        ? epyonWave(shot).update(shot,viewport?.cssWidth ?? WIDTH,viewport?.cssHeight ?? HEIGHT,
            landscapeRef.current, prefersRaidReducedMotion(), chaseCombat ? flight : undefined)
        : undefined
      const collisionCandidates = wave ? enemiesRef.current
        : collectShotCollisionCandidates(shot, enemyCollisionBuckets, largeEnemyCollision, shotCollisionCandidates)
      for (const enemy of collisionCandidates) {
        if (enemy.hp <= 0 || isRaidFighterPhased(enemy)) continue
        const hitRange = shot.radius + enemy.radius
        if (wave ? wave.hit(enemy,flight.enabled ? flight.enemyLift(enemy) : 0) : (
          Math.abs(shot.x - enemy.x) <= hitRange &&
          Math.abs(shot.y - enemy.y) <= hitRange &&
          (flight.enabled ? flight.separation(shot, enemy, flight.shotLift(shot), flight.enemyLift(enemy)) : distSq(shot, enemy)) <= hitRange * hitRange
        )) {
          // Each contact has its own armor section and sparks. Keep the
          // traveling wave's origin untouched for the next target.
          if(shot.gnPort!==undefined){
            const contacts=shot.gnHits??=[]
            if(contacts.includes(enemy.id))continue
            contacts.push(enemy.id)
            if(shot.gnPort && !isRaidBossShielded(enemy))detonateCoreLanderBlast(shot,enemy.id)
          }
          const contact = wave ? {...shot,x:wave.hitX,y:wave.hitY} : shot
          const bossShielded = isRaidBossShielded(enemy)
          const fighterShielded = (enemy.fighterShield ?? 0) > 0
          const damage = bossShielded ? 0 : absorbRaidFighterShield(enemy, shot.damage)
          // Place feedback on the struck body. Shot Y is the leading edge of a
          // collision sphere and can be dozens of units in front of a boss.
          const lift = flight.enabled ? flight.enemyLift(enemy) : 0
          const offset = flight.enabled ? clamp((wave?.hitLift ?? flight.shotLift(shot))-lift,-enemy.radius*.36,enemy.radius*.36) : 0
          const hitLift = chaseCombat ? lift+offset : undefined
          const hitY = chaseCombat ? enemy.y : contact.y
          const hitX = chaseCombat ? enemy.x+clamp(contact.x-enemy.x,-enemy.radius*.54,enemy.radius*.54) : contact.x
          // A burst has one heavy impact. The intervening rounds leave
          // small sparks without restarting the boss flash or impact audio.
          const tracer = Boolean(shot.coreRound)
          const impact = tracer ? undefined : recordBossImpact(enemy, contact, bossShielded, flight.enabled ? offset : undefined)
          if (impact && impact !== 'armor') playRaidCue(impact, raidStereoPan(contact.x, contact.y, landscapeRef.current))
          if (impact === 'armor' || (damage > 0 && !enemy.isBoss && !enemy.isMiniBoss && (enemy.hitFlash ?? 0) <= .035)) {
            scenePresentation.enemyHullHit(contact)
          }
          if (damage > 0) {
            recordMark(enemy,contact)
            enemy.hp -= directHit(enemy,contact.x,damage,damageSource(shot.kind))
            playBossCriticalStinger(enemy)
            enemy.hitFlash = Math.max(enemy.hitFlash ?? 0, tracer ? .045 : enemy.isBoss ? 0.24 : enemy.isMiniBoss ? 0.18 : 0.12)
          }
          const hitColor = bossShielded ? '#fbbf24' : fighterShielded ? '#8eeaff'
            : isOrganicBoss(enemy) ? (enemy.bossKind==='snake'?'#b8f571':'#fb87e6')
            : enemy.isMiniBoss || enemy.eliteFighter ? '#ffba61'
            : shot.kind==='epyonSlash' ? '#ff4242' : shot.kind==='epyonLash' ? '#ff966b'
            : shot.kind==='epyonRay' || shot.kind==='freedomRay' ? '#70ff87' : shot.kind === 'wingRail' ? '#48ffdb' : shot.kind === 'laser' || shot.kind === 'needle' ? '#8defff'
            : shot.kind === 'rocket' || shot.kind === 'homing' ? '#ffb45d' : enemy.isBoss ? '#fff7ad' : enemy.isMiniBoss ? '#e9d5ff' : '#fca5a5'
          spawnSparks(hitX, hitY, hitColor, tracer ? 2 : enemy.isBoss ? 10 : enemy.isMiniBoss ? 7 : 4, enemy.isBoss || enemy.isMiniBoss ? 6 : 4,
            bossShielded ? undefined : getHullImpactDirection(contact.x - enemy.x, contact.y - enemy.y, shot.vx, shot.vy), hitLift)
          if (!tracer && !bossShielded && (enemy.isBoss || enemy.isMiniBoss)) {
            addRipple(hitX, hitY, enemy.isBoss ? '#fca5a5' : '#c084fc', enemy.isBoss ? 7 : 5, hitLift)
          }
          if (!wave) {
            if (isCoreLanderAoeShot(shot) && !bossShielded) {
              detonateCoreLanderBlast(shot, enemy.id)
              shot.y = -999
            } else if (shot.pierce && shot.pierce > 0) {
              shot.pierce -= 1
            } else {
              // rocket explosion
              if (shot.kind === 'rocket') {
                spawnSparks(hitX, hitY, '#f97316', 28, 6, undefined, hitLift)
                addRipple(hitX, hitY, '#fb923c', 10, hitLift)
                playGameSound('explosion',raidAudioPosition(shot.x,shot.y,landscapeRef.current,playerRef.current))
              }
              shot.y = -999
            }
            if (bossShielded) break
          }
          if (shot.kind === 'rocket') {
            addRipple(enemy.x, enemy.y, '#fb923c', 8)
          }
          if (shot.kind === 'homing') {
            addRipple(enemy.x, enemy.y, '#facc15', 7)
          }
          if (enemy.hp <= 0) {
            finishEnemy(enemy)
            if (enemy.isBoss) {
              bossesDefeatedRef.current += 1
              enemy.defeatTimer = STAGE_CLEAR_SECONDS
              if (enemy.bossKind === 'devil') {
                devilBossDefeatedRef.current = true
                enemy.devilDefeatedTimer = enemy.defeatTimer
                enemy.devilVisualPose = 'rage'
                enemy.devilPoseChangedAt = now
              }
            }
            const scoreValue = getRaidEnemyScoreValue(enemy, waveRef.current)
            player.score += Math.round(scoreValue * scoreMult)
            if (remotePlayerRef.current) {
              remotePlayerRef.current.score += Math.round(scoreValue * scoreMult)
            }
            dropEnemyPowerUp(enemy)
            if (enemy.isBoss) {
              playBossCriticalStinger(enemy, true)
              bossDefeatedThisFrame = true
              const clearedStage = stageRef.current
              const nextBossRushStage = raidModeRef.current === 'bossRush' ? nextBoss(clearedStage) : undefined
              const startNormalRaidDevilBonus =
                raidModeRef.current === 'campaign' &&
                enemy.bossKind === 'final' &&
                clearedStage >= MAX_RAID_STAGE &&
                normalRaidDevilBonusEligibleRef.current &&
                !normalRaidDevilBonusTriggeredRef.current
              if (startNormalRaidDevilBonus) {
                normalRaidDevilBonusTriggeredRef.current = true
                preserveLoadoutForSuperBoss = true
                pendingNextStageRef.current = NORMAL_RAID_DEVIL_BONUS_STAGE
                unlockedStageRef.current = MAX_RAID_STAGE
                if (!coOpRunRef.current) {
                  saveUnlockedStage(MAX_RAID_STAGE)
                  saveCheckpointStage(14)
                }
                bossAlertRef.current = 2.4
                bossMessageRef.current = 'clear'
              } else if (raidModeRef.current === 'bossRush' ? nextBossRushStage === null : raidModeRef.current !== 'endless' && clearedStage >= MAX_RAID_STAGE) {
                completedRun = true
                victoryPendingRef.current = true
                if (raidModeRef.current === 'campaign') {
                  unlockedStageRef.current = MAX_RAID_STAGE
                }
                if (raidModeRef.current === 'campaign' && !coOpRunRef.current) {
                  saveUnlockedStage(MAX_RAID_STAGE)
                  saveCheckpointStage(14)
                }
                bossAlertRef.current = 2.4
                bossMessageRef.current = 'clear'
              } else {
                const nextStage = raidModeRef.current === 'bossRush' ? nextBossRushStage ?? BOSS_RUSH_STAGES[0] : clearedStage + 1
                preserveLoadoutForSuperBoss = raidModeRef.current === 'bossRush' || nextStage % 5 === 0
                pendingNextStageRef.current = nextStage
                if (raidModeRef.current === 'campaign') {
                  unlockedStageRef.current = Math.max(unlockedStageRef.current, Math.min(nextStage, MAX_RAID_STAGE))
                  if (!coOpRunRef.current) saveUnlockedStage(unlockedStageRef.current)
                }
                if (raidModeRef.current === 'campaign' && !coOpRunRef.current && (RAID_CHECKPOINTS as readonly number[]).includes(nextStage)) {
                  saveCheckpointStage(nextStage)
                }
                bossAlertRef.current = 2.4
                bossMessageRef.current = 'clear'
              }
              playGameSound('levelup')
              playGameSound('combo')
              window.setTimeout(() => playGameSound('score'), 180)
            }

          }
          if (!wave) break
        }
      }
    }
    compactInPlace(shotsRef.current, (shot) => shot.y > -50)
    if (bossDefeatedThisFrame) {
      player.dragoons = undefined
      player.reborns=undefined
      clearStageDuel(player)
      player.wingBeam = undefined
      if (remotePlayer) { clearStageDuel(remotePlayer); remotePlayer.reborns=undefined; remotePlayer.dragoons = undefined; remotePlayer.wingBeam = undefined }
      if(player.epyon)player.epyon.excaliburAge=undefined
      if(remotePlayer?.epyon)remotePlayer.epyon.excaliburAge=undefined
      collectPendingLevelUpRewards()
      const defeatedBoss = enemiesRef.current.find((enemy) => enemy.isBoss && enemy.hp <= 0)
      if(defeatedBoss && !isOrganicBoss(defeatedBoss))triggerScreenShake(defeatedBoss.bossKind === 'devil' || defeatedBoss.bossKind === 'final' ? 4 : 3, 520)
      if (completedRun) {
        shotsRef.current = []
        enemyShotsRef.current = []
        finishBarrage()
        enemiesRef.current = defeatedBoss ? [defeatedBoss] : []
        asteroidsRef.current = []
        meteorsRef.current = []
        ionStrikesRef.current = []
        wrecksRef.current = []
        asteroidWarningRef.current = 0
        asteroidApproachRef.current.length = 0
        asteroidSpawnDelayRef.current = 0
        randomEventsRef.current.length = 0
        powerUpsRef.current = []
        // Start the fly-forward animation like a normal stage clear
        stageClearRef.current = STAGE_CLEAR_SECONDS
        spawnLockRef.current = STAGE_CLEAR_SECONDS + 1.2
        if (!practiceStageRef.current && !coOpRunRef.current && player.score > highScoreRef.current) {
          highScoreRef.current = player.score
          saveHighScore(player.score)
        }
        submitRaidLeaderboardScore(teamScore(player, remotePlayerRef.current))
        return
      }
      if (preserveLoadoutForSuperBoss) {
        extendLoadoutForSuperBoss(player)
        if (remotePlayerRef.current) extendLoadoutForSuperBoss(remotePlayerRef.current)
      } else {
        resetStageLoadout(player)
        if (remotePlayerRef.current) resetStageLoadout(remotePlayerRef.current)
      }
      if (defeatedBoss?.bossKind === 'devil') {
        player.rank = devilPreBuffRankRef.current
        if (remotePlayerRef.current) remotePlayerRef.current.rank = devilPreBuffRankRef.current
      }
      const revivedHost = revivePlayerForBossClear(player, 42)
      const revivedGuest = remotePlayerRef.current ? revivePlayerForBossClear(remotePlayerRef.current, 58) : false
      if (revivedHost) {
        spawnSparks(player.x, player.y, '#86efac', 34, 7)
        addRipple(player.x, player.y, '#86efac', 15)
      }
      if (revivedGuest && remotePlayerRef.current) {
        spawnSparks(remotePlayerRef.current.x, remotePlayerRef.current.y, '#86efac', 34, 7)
        addRipple(remotePlayerRef.current.x, remotePlayerRef.current.y, '#86efac', 15)
      }
      bossTimerRef.current =
        raidModeRef.current === 'bossRush'
          ? BOSS_RUSH_NEXT_BOSS_DELAY_SECONDS
          : (raidModeRef.current === 'campaign' && pendingNextStageRef.current !== null
            ? getCampaignCruiseSeconds(pendingNextStageRef.current) : undefined) ?? BOSS_RESPAWN_SECONDS
      stageClearRef.current = STAGE_CLEAR_SECONDS
      spawnLockRef.current = STAGE_CLEAR_SECONDS + 1.2
      shotsRef.current = []
      enemyShotsRef.current = []
      finishBarrage()
      enemiesRef.current = enemiesRef.current.filter((enemy) => enemy.isBoss && enemy.hp <= 0)
      asteroidsRef.current = []
      meteorsRef.current = []
      ionStrikesRef.current = []
      wrecksRef.current = []
      asteroidWarningRef.current = 0
      asteroidApproachRef.current.length = 0
      asteroidSpawnDelayRef.current = 0
      randomEventsRef.current.length = 0
      asteroidClusterTimerRef.current = getAsteroidClusterInterval()
      randomEventTimerRef.current = getRandomEventInterval()
      powerUpsRef.current = []
      if (defeatedBoss)spawnLevelUpPowerUp(defeatedBoss.x,defeatedBoss.y)
      addRipple(player.x, player.y, '#fca5a5', 12)
    }

    const nearMissAlly = remotePlayerRef.current
    for (const enemyShot of enemyShotsRef.current) {
      if (enemyShot.kind === 'epyonSlash') {
        const wave = epyonWave(enemyShot).update(enemyShot, viewport?.cssWidth ?? WIDTH, viewport?.cssHeight ?? HEIGHT,
          landscapeRef.current, prefersRaidReducedMotion(), chaseCombat ? flight : undefined)
        for (const pilot of livingPlayersThisTick) {
          if (pilot.hp <= 0 || (pilot.barrageRecovery ?? 0) > 0) continue
          const radius = flight.cockpitRadius(getRaidPlayerHitRadius(pilot))
          if (wave.hit({ x: pilot.x, y: pilot.y, id: pilot === player ? 0 : 1, radius }, flight.pilotLift(pilot)))
            damagePlayer(1, pilot, { x: wave.hitX, y: wave.hitY }, 'shot')
        }
        continue
      }
      if (flight.enabled && enemyShot.kind !== 'beam' && enemyShot.y > Math.max(player.y,remotePlayer?.y ?? player.y)) continue
      if (flight.enabled) flight.track(enemyShot,true,getNearestLivingPlayerThisTick(enemyShot),enemiesRef.current)
      if (nearMissCooldownRef.current <= 0) {
        const pilot = player.hp > 0 && player.invuln <= .1 && passesNearPilot(enemyShot, player, dt) ? player
          : nearMissAlly && nearMissAlly.hp > 0 && nearMissAlly.invuln <= .1 && passesNearPilot(enemyShot, nearMissAlly, dt) ? nearMissAlly
          : null
        if (pilot) {
          nearMissCooldownRef.current = .65
          precisionDodge(pilot,enemyShot)
          sortie.report.dodges++
          if (pilot === player || sameScreenCoopRef.current) {
            playRaidCue('flyby', (landscapeRef.current ? pilot.y - enemyShot.y : enemyShot.x - pilot.x) / 8)
          }
        }
      }
      for (const targetPlayer of livingPlayersThisTick) {
        if (targetPlayer.hp <= 0 || (targetPlayer.barrageRecovery ?? 0) > 0) continue
        const hitRange = enemyShot.radius + flight.cockpitRadius(getRaidPlayerHitRadius(targetPlayer))
        if (enemyShot.kind === 'beam' && enemyShot.life !== undefined) {
          const beamHitRange = enemyShot.radius * 0.82 + getRaidPlayerHitRadius(targetPlayer) * 0.72
          const beamY = targetPlayer.y
          const beamHits = flight.enabled ? flight.beamHits(enemyShot,targetPlayer,getRaidPlayerHitRadius(targetPlayer))
            : enemyShot.angle === undefined
            ? Math.abs(enemyShot.x - targetPlayer.x) <= beamHitRange
            : Math.abs((targetPlayer.x - enemyShot.x) * Math.sin(enemyShot.angle) - (beamY - enemyShot.y) * Math.cos(enemyShot.angle)) <= beamHitRange
          if (beamHits) {
            damagePlayer(enemyShot.damage, targetPlayer, enemyShot, 'shot')
          }
          continue
        }
        if (
          Math.abs(enemyShot.x - targetPlayer.x) <= hitRange &&
          Math.abs(enemyShot.y - targetPlayer.y) <= hitRange &&
          (flight.enabled ? flight.separation(enemyShot, targetPlayer, flight.shotLift(enemyShot), flight.pilotLift(targetPlayer)) : distSq(enemyShot, targetPlayer)) <= hitRange * hitRange
        ) {
          if (enemyShot.kind === 'squidBubble') {
            splitSquidBubble({ ...enemyShot })
            enemyShot.life = 0
          }
          const contact = { x: enemyShot.x, y: enemyShot.y }
          enemyShot.y = HEIGHT + 99
          damagePlayer(enemyShot.kind === 'boss' || enemyShot.kind === 'plasma' || enemyShot.kind === 'blade' || enemyShot.kind === 'orbShot' || enemyShot.kind === 'superShot' || enemyShot.kind === 'beam' || enemyShot.kind === 'scatterBoss' || enemyShot.kind === 'poisonCloud' ? 1 : enemyShot.damage, targetPlayer, contact, enemyShot.kind === 'beam' ? 'beam' : 'shot')
          break
        }
      }
    }
    const enemyShotList = compactInPlace(enemyShotsRef.current, (shot) => {
      const margin = shot.kind === 'beam' && shot.life !== undefined ? 120 : shot.kind === 'squidBubble' || shot.kind === 'poisonCloud' ? 34 : 24
      return shot.y > -margin && shot.y < HEIGHT + margin && shot.x > -margin && shot.x < WIDTH + margin
    })
    for (const bubble of spawnedSquidBubbles) enemyShotList.push(bubble)
    spawnedSquidBubbles.length = 0

    for (const enemy of enemiesRef.current) {
      if (enemy.trainingTarget || enemy.rival || enemy.hp <= 0 || isRaidFighterPhased(enemy)) continue
      const armoredElite = enemy.isMiniBoss || enemy.eliteFighter
      for (const targetPlayer of livingPlayersThisTick) {
        if (targetPlayer.hp <= 0 || (targetPlayer.barrageRecovery ?? 0) > 0 || isDuelBurst(targetPlayer) || (enemy.eliteFighter && targetPlayer.invuln > 0)) continue
        const hitRange = enemy.radius + getRaidPlayerHitRadius(targetPlayer)
        if (
          Math.abs(enemy.x - targetPlayer.x) <= hitRange &&
          Math.abs(enemy.y - targetPlayer.y) <= hitRange &&
          (flight.enabled ? flight.separation(enemy, targetPlayer, flight.enemyLift(enemy), flight.pilotLift(targetPlayer)) : distSq(enemy, targetPlayer)) <= hitRange * hitRange
        ) {
          if (enemy.isBoss) {
            destroyPlayer(targetPlayer)
            spawnSparks(enemy.x, enemy.y, '#fb7185', 42, 7)
            addRipple(targetPlayer.x, targetPlayer.y, '#fb7185', 16)
          } else if (targetPlayer.forceField > 0) {
            if ((enemy.isBoss || armoredElite) && targetPlayer.invuln > 0) continue
            const armorCost = enemy.isBoss ? 2 : 1
            targetPlayer.waveTime=.38
            sortie.report.absorbed+=armorCost
            sortie.damage(enemy,enemy.isBoss?28+waveRef.current*8:armoredElite?34+waveRef.current*7:enemy.hp,'contact',enemy.isBoss||armoredElite?1:0)
            targetPlayer.forceField = Math.max(0, targetPlayer.forceField - armorCost)
            if (comfort().hitPulse && (targetPlayer === playerRef.current || sameScreenCoopRef.current)) vibratePilot('shield')
            scenePresentation.playerEvent(targetPlayer, targetPlayer.forceField <= 0
              ? targetPlayer.shield > 0 ? 'combined-break' : 'field-break'
              : targetPlayer.shield > 0 ? 'combined-hit' : 'field-hit', enemy)
            targetPlayer.invuln = 0.16
            if (enemy.isBoss || armoredElite) {
              enemy.hp = Math.max(1, enemy.hp - (enemy.isBoss ? 28 + waveRef.current * 8 : 34 + waveRef.current * 7))
            } else {
              enemy.hp = 0
              creditPilot(targetPlayer, Math.round((70 + waveRef.current * 10) * scoreMult), playerRef.current, remotePlayerRef.current)
              dropEnemyPowerUp(enemy)
            }
            spawnSparks(enemy.x, enemy.y, '#22d3ee', enemy.isBoss || armoredElite ? 40 : 18, 7)
            addRipple(enemy.x, enemy.y, '#22d3ee', enemy.isBoss || armoredElite ? 15 : 10)
            if (enemy.isBoss || armoredElite) playGameSound('hit',raidAudioPosition(enemy.x,enemy.y,landscapeRef.current,playerRef.current))
          } else {
            if (enemy.isBoss || armoredElite) {
              const collision=enemy.isBoss?22+waveRef.current*6:30+waveRef.current*6
              enemy.hp = Math.max(1, enemy.hp - sortie.damage(enemy,collision,'contact',1))
            } else {
              sortie.damage(enemy,enemy.hp,'contact')
              enemy.hp = 0
            }
            damagePlayer(enemy.isBoss ? 2 : 1, targetPlayer, enemy, 'impact')
            spawnSparks(enemy.x, enemy.y, '#fb7185', enemy.isBoss || armoredElite ? 35 : 14, 6)
          }
          if (enemy.hp <= 0 && !enemy.isBoss) scenePresentation.defeat(enemy)
          break
        }
      }
    }

    for (const asteroid of asteroidsRef.current) {
      if (asteroid.hp <= 0) continue
      for (const targetPlayer of livingPlayersThisTick) {
        if (targetPlayer.hp <= 0) continue
        const hitRange = asteroid.radius + getRaidPlayerHitRadius(targetPlayer)
        if (
          Math.abs(asteroid.x - targetPlayer.x) <= hitRange &&
          Math.abs(asteroid.y - targetPlayer.y) <= hitRange &&
          (flight.enabled ? flight.separation(asteroid, targetPlayer, flight.rockLift(asteroid), flight.pilotLift(targetPlayer)) : distSq(asteroid, targetPlayer)) <= hitRange * hitRange
        ) {
          damagePlayer(asteroid.tier === 2 ? 2 : 1, targetPlayer, asteroid, 'debris')
          breakAsteroid(asteroid, false)
          break
        }
      }
    }

    for (const meteor of meteorsRef.current) {
      for (const targetPlayer of livingPlayersThisTick) {
        if (targetPlayer.hp <= 0) continue
        const hitRange = meteor.radius + getRaidPlayerHitRadius(targetPlayer)
        if (
          Math.abs(meteor.x - targetPlayer.x) <= hitRange &&
          Math.abs(meteor.y - targetPlayer.y) <= hitRange &&
          flight.separation(meteor,targetPlayer,0,flight.pilotLift(targetPlayer)) <= hitRange * hitRange
        ) {
          meteor.life = 0
          damagePlayer(1, targetPlayer, meteor, 'debris')
          spawnSparks(meteor.x, meteor.y, '#fbbf24', 18, 6)
          addRipple(meteor.x, meteor.y, '#fb923c', 9)
          break
        }
      }
    }
    compactInPlace(meteorsRef.current, (meteor) => meteor.life > 0)

    for (const wreck of wrecksRef.current) {
      if (wreck.hp <= 0) continue
      for (const targetPlayer of livingPlayersThisTick) {
        if (targetPlayer.hp <= 0) continue
        if (
          Math.abs(wreck.x - targetPlayer.x) <= wreck.width * 0.5 + getRaidPlayerHitRadius(targetPlayer) &&
          Math.abs(wreck.y - targetPlayer.y) <= wreck.height * 0.58 + getRaidPlayerHitRadius(targetPlayer) &&
          Math.abs(flight.pilotLift(targetPlayer)) <= wreck.height * 0.58 + getRaidPlayerHitRadius(targetPlayer)
        ) {
          damagePlayer(2, targetPlayer, undefined, 'debris')
          wreck.hp = Math.max(0, wreck.hp - 70)
          spawnSparks(wreck.x, wreck.y, '#94a3b8', 18, 6)
          break
        }
      }
    }
    compactInPlace(wrecksRef.current, (wreck) => wreck.hp > 0)

    const asteroidList = compactInPlace(asteroidsRef.current, (asteroid) => asteroid.hp > 0)
    if (spawnedAsteroids.length > 0) {
      const room = Math.max(0, MAX_ASTEROIDS - asteroidList.length)
      for (let index = 0; index < spawnedAsteroids.length && index < room; index += 1) {
        asteroidList.push(spawnedAsteroids[index])
      }
      spawnedAsteroids.length = 0
    }

    compactInPlace(scoutCruise.wings, wing => {
      // Surviving scouts that escaped or fell into a hazard invalidate this clear.
      if (wing.some(enemy => enemy.hp > 0 && !enemiesRef.current.includes(enemy))) return false
      let defeated: Enemy | undefined
      compactInPlace(wing, enemy => {
        if (enemy.hp > 0) return true
        defeated = enemy
        return false
      })
      if (wing.length) return true
      if (defeated) spawnPowerUp(defeated.x, Math.min(defeated.y, HEIGHT - 22), true)
      return false
    })

    for (const powerUp of powerUpsRef.current) {
      const pickupAssist = powerUp.type === 'levelup' ? 4.2 : 1.8
      for (const targetPlayer of livingPlayersThisTick) {
        if (targetPlayer.hp <= 0) continue
        const hitRange = powerUp.radius + getRaidPlayerHitRadius(targetPlayer) + pickupAssist
        if (
          Math.abs(powerUp.x - targetPlayer.x) <= hitRange &&
          Math.abs(powerUp.y - targetPlayer.y) <= hitRange &&
          distSq(powerUp, targetPlayer) <= hitRange * hitRange
        ) {
          if (powerUp.type === 'levelup') {
            collectLevelUpReward(powerUp, targetPlayer)
            break
          }
          powerUp.y = HEIGHT + 99
          pickupsCollectedRef.current += 1
          if (powerUp.type === 'repair') {
            const previousHull = targetPlayer.hp
            targetPlayer.hp = Math.min(targetPlayer.maxHp, targetPlayer.hp + 1)
            if (targetPlayer.hp > previousHull) {
              servicePilot(targetPlayer)
              scenePresentation.playerEvent(targetPlayer, 'repair')
            }
          } else if (powerUp.type === 'shield') {
            targetPlayer.shield = Math.min(8, targetPlayer.shield + 3)
            targetPlayer.invuln = Math.max(targetPlayer.invuln, 0.8)
          } else if (powerUp.type === 'forcefield') {
            targetPlayer.forceField = targetPlayer.ship.key === 'spaceEt'
              ? Math.min(SPACE_ET_PASSIVE_FORCE_FIELD_CHARGES + FORCE_FIELD_ARMOR, targetPlayer.forceField + FORCE_FIELD_ARMOR)
              : FORCE_FIELD_ARMOR
            targetPlayer.invuln = Math.max(targetPlayer.invuln, 0.9)
          } else if (powerUp.type === 'option') {
            if (!getPlayerCoreLanderCombatModel(targetPlayer, progressRef.current)) {
              activateScoutSupportPickup(targetPlayer)
            }
          } else {
            if (!getPlayerCoreLanderCombatModel(targetPlayer, progressRef.current)) {
              targetPlayer.weapons[powerUp.type] = Math.min(WEAPON_STACK_CAPS[powerUp.type], targetPlayer.weapons[powerUp.type] + 1)
              targetPlayer.weaponTimers[powerUp.type] = 1
            }
          }
          creditPilot(targetPlayer, Math.round(120 * scoreMult), playerRef.current, remotePlayerRef.current)
          spawnSparks(powerUp.x, powerUp.y, powerColor(powerUp.type), 24, 6)
          addRipple(powerUp.x, powerUp.y, powerColor(powerUp.type), 11)
          playPickupVoiceLine(powerUp.type)
          playGameSound('levelup')
          break
        }
      }
    }
    compactInPlace(powerUpsRef.current, (powerUp) => powerUp.y < HEIGHT + 20)

    if (school) {
      player.score = 0
      const casting = Boolean(burstIntroRef.current || nukeStrikeRef.current || godBarrageRef.current ||
        player.wingBeam || player.reborns?.burst || player.duel?.flight || player.duel?.cut?.burst || player.dragoons ||
        player.epyon?.excaliburAge !== undefined || (school.lesson === 'tap' && player.epyon && player.specialCooldown > 0))
      school.tick(dt, player, enemiesRef.current, enemyShotsRef.current, powerUpsRef.current, (x, y) => {
        const drone = spawnEnemyAt(x, y, 1, 0, 0, { variant: 0, speed: 0 }, null)
        drone.trainingTarget = true
        return drone
      }, () => shotId++, casting, flight.pilotLift(player))
      if (school.complete) {
        if (!school.trial) rememberTutorial('completed')
        pauseFlight()
      }
      return
    }
    if (player.score > highScoreRef.current) {
      highScoreRef.current = player.score
    }
    if (remotePlayerRef.current && remotePlayerRef.current.score > highScoreRef.current) {
      highScoreRef.current = remotePlayerRef.current.score
    }
  }, [pauseFlight, rememberTutorial, activateNuke, addRipple, beginCarrierRecovery, dropEnemyPowerUp, collectLevelUpReward, collectPendingLevelUpRewards, emitCommandBossShot, damagePlayer, destroyPlayer, detonateNuke, finishBarrage, devilMuzzle, fireEnemy, firePlayer, getLivingPlayers, getNearestLivingPlayer, showRaidVictory, spawnAsteroidCluster, planAsteroidCluster, spawnBoss, spawnCruiseEncounter, spawnEnemyAt, spawnFormation, spawnScoutWing, spawnPowerUp, spawnLevelUpPowerUp, spawnSparks, scenePresentation, startRaidBgm, startRandomRaidEvent, stopRaidBgm, submitRaidLeaderboardScore, syncBossRushStageLevel, syncSnapshot, resolveBossKind, triggerScreenShake])

  const getRaidMenuScope = useCallback(() => {
    const root = rootRef.current
    return foregroundDialog() ?? Array.from(root?.querySelectorAll<HTMLElement>('.raid__overlay') ?? []).pop() ?? root
  }, [])

  const moveRaidMenuFocus = useCallback((direction: 1 | -1) => {
    const scope = getRaidMenuScope()
    const controls = scope ? getMenuControls(scope) : []
    if (!controls.length) return
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const currentIndex = active ? controls.indexOf(active) : -1
    const nextIndex = currentIndex < 0 ? (direction > 0 ? 0 : controls.length - 1) : (currentIndex + direction + controls.length) % controls.length
    controls[nextIndex]?.focus()
    controls[nextIndex]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [getRaidMenuScope])

  const activateRaidBackControl = useCallback(() => {
    const dialog = foregroundDialog()
    if (dialog && !dialog.classList.contains('raid__overlay') && dismissControllerDialog(dialog)) return
    if (phaseRef.current === 'playing') {
      pauseGame()
      return
    }
    if (phaseRef.current === 'paused') {
      resumeGame()
      return
    }
    if (dialog?.classList.contains('raid__overlay') && dismissControllerDialog(dialog)) return
    if (phaseRef.current === 'briefing') {
      if (carrierStopRef.current) return
      phaseRef.current = 'select'
      syncSnapshot()
      return
    }
    if (phaseRef.current !== 'gameover') exitRaid()
  }, [exitRaid, pauseGame, resumeGame, syncSnapshot])

  const pollRaidGamepads = useCallback((time: number, transitionBusy = false) => {
    const { primary, secondary } = controllerInputRef.current.poll(sameScreenCoopRef.current)
    const menuPad = primary ?? secondary
    const padActive = isControllerActive()
    if (padActive && steeringPointerIdRef.current !== null) clearPointer()
    const applyPilotMovement = (pilot: 'p1' | 'p2', pilotPlayer: Player | null, pad: RaidController | undefined) => {
      const targets = controllerTargetsRef.current
      const targetRef = pilot === 'p1' ? pointerTargetRef : remotePointerTargetRef
      const visualRef = pilot === 'p1' ? pointerVisualRef : remotePointerVisualRef
      if (pad && pilotPlayer && pilotPlayer.hp > 0 && (pilot === 'p2' || steeringPointerIdRef.current === null)) {
        const { x, y } = controllerDirection(pad)
        if (x || y) {
          const target = {
            x: clamp(pilotPlayer.x + (landscapeRef.current ? y : x) * GAMEPAD_POINTER_LEAD, 4, 96),
            y: clamp((pilotPlayer.chaseY ?? pilotPlayer.y) + (landscapeRef.current ? -x : y) * GAMEPAD_POINTER_LEAD, 13, 93),
          }
          targets[pilot] = target
          targetRef.current = target
          visualRef.current = null
          return
        }
      }
      if (targetRef.current === targets[pilot]) targetRef.current = null
      targets[pilot] = null
    }

    // Disconnecting a controller must cancel its press, never count as a tap.
    for(let slot=0;slot<2;slot++){
      const pad=slot===0?primary:secondary
      const press=specialPress[slot]
      if(padActive && press.source.startsWith('touch:'))press.cancel()
      if(press.source.startsWith('pad:') && (!pad || press.source!=='pad:'+pad.id))press.cancel()
      if(transitionBusy || phaseRef.current!=='playing')press.cancel()
    }
    if (!menuPad || transitionBusy) {
      if (controllerTargetsRef.current.p1) applyPilotMovement('p1', null, undefined)
      if (controllerTargetsRef.current.p2) applyPilotMovement('p2', null, undefined)
      return
    }

    if (phaseRef.current === 'playing' && !foregroundDialog()) {
      const session = multiplayerSessionRef.current
      const remotePlayer = remotePlayerRef.current
      const localPlayer = session && !session.isHost ? remotePlayer : playerRef.current
      if ((menuPad.pressed & (ControllerButton.Start | ControllerButton.Back)) && (!session || session.isHost)) {
        markControllerMenuInput()
        applyPilotMovement('p1', null, undefined)
        applyPilotMovement('p2', null, undefined)
        pauseGame()
        return
      }
      applyPilotMovement('p1', localPlayer, primary)
      applyPilotMovement('p2', remotePlayer, secondary)
      for(let slot=0;slot<2;slot++){
        const pad=slot===0?primary:secondary
        if(!pad)continue
        if(pad.pressed & ControllerButton.Special)beginSpecial(slot,'pad:'+pad.id)
        if(!(pad.buttons & ControllerButton.Special) && specialPress[slot].source.startsWith('pad:'))
          pollSpecial(slot,'pad:'+pad.id)
      }
      return
    }

    applyPilotMovement('p1', null, undefined)
    applyPilotMovement('p2', null, undefined)
    const scope = getRaidMenuScope()
    if (!scope) return
    controllerNavigationRef.current.move(menuPad, time, scope)
    const { pressed } = menuPad
    if (pressed & ControllerButton.Back) {
      markControllerMenuInput()
      activateRaidBackControl()
    } else if ((pressed & ControllerButton.Start) && phaseRef.current === 'paused' && scope.classList.contains('raid__overlay')) {
      markControllerMenuInput()
      resumeGame()
    } else if (pressed & (ControllerButton.Confirm | ControllerButton.Start)) {
      confirmControllerControl(scope, '[data-dialog-initial-focus], .raid__launch-primary, .raid__carrier-advance, .raid__carrier-skip')
    }
  }, [beginSpecial, pollSpecial, specialPress, clearPointer, activateRaidBackControl, getRaidMenuScope, pauseGame, resumeGame])

  useEffect(() => {
    let frameStep: 'update' | 'draw' | 'snapshot' = 'update'
    let lastFailureAt = -Infinity
    let consecutiveDrawFailures = 0
    const tick = (time: number) => {
      frameStep = 'update'
      const frameDelta = lastTimeRef.current > 0 ? Math.max(0, time - lastTimeRef.current) : 0
      // Keep the existing long-frame simulation guard; high-refresh displays
      // receive their actual shorter dt rather than repeated 60 Hz positions.
      const dt = multiplayerSessionRef.current?.rejoinUntil ? 0 : Math.min(0.033, frameDelta / 1000)
      lastTimeRef.current = time
      const perf = perfBudgetRef.current
      const measured = showPerfHudRef.current
      const simulationStart = measured ? performance.now() : 0
      if (doorSequence?.busy) keysRef.current.clear()
      const entranceSlamActive = phaseRef.current === 'playing' && bossEntranceSlamRef.current > 0
      if (!burstIntroRef.current && bossEntranceSlamRef.current > 0) {
        bossEntranceSlamRef.current = Math.max(0, bossEntranceSlamRef.current - dt)
      }
      const gameplayDt = entranceSlamActive && !burstIntroRef.current ? dt * BOSS_ENTRANCE_SLOWMO_SCALE : dt
      if (!doorSequence?.busy && !document.hidden && (phaseRef.current === 'briefing' || (phaseRef.current === 'playing' && (initialLaunchRef.current || carrierStopRef.current?.remaining)))) carrierDeckAgeRef.current += dt
      const session = multiplayerSessionRef.current
      if(session && !session.isHost && pendingCoopStateRef.current){
        const state=pendingCoopStateRef.current;pendingCoopStateRef.current=null
        applyMultiplayerState(state)
      }
      if (session && !session.isHost) {
        const chaseView = flightViewRef.current === 'chase'
        const enabled = networkChaseRef.current === true
        flight.begin(playerRef.current,sceneryRunTokenRef.current,enabled,chaseView,false,networkLevelFieldRef.current)
        const guest=remotePlayerRef.current
        if (guest) {
          const guestY=guest.chaseY
          wingFlight.begin(guest,sceneryRunTokenRef.current,enabled,chaseView,guestY!==undefined,networkLevelFieldRef.current)
          if (guestY!==undefined) wingFlight.correctControlY(guest,guestY)
        }
      }
      pollRaidGamepads(time, doorSequence?.busy)
      pollSpecial(0)
      pollSpecial(1)
      if (!session?.rejoinUntil && (!session || session.isHost) && (session || !doorSequence?.busy)) updateGame(gameplayDt)
      // Tick the victory blackout on every client (host sets it in updateGame, guest in applyMultiplayerState)
      if (victoryBlackoutRef.current > 0) {
        victoryBlackoutRef.current = Math.max(0, victoryBlackoutRef.current - dt)
      }
      const event = randomEventsRef.current.find(event => event.kind === 'rift')
      if (phaseRef.current === 'gameover' && event?.captures?.length) {
        // Combat already ended, but the last capture can finish beneath the results panel.
        event.age = Math.min(event.duration, event.age + dt)
      }
      if (session?.isHost && !session.rejoinUntil) sendMultiplayerState(time)
      else if (session && !session.rejoinUntil) {
        const intro=burstIntroRef.current
        if (intro && phaseRef.current==='playing') {
          intro.age=Math.min(burstSeconds[intro.model],intro.age+gameplayDt)
        } else if (!intro) {
          predictGuestPlayer(gameplayDt)
          advanceGuestVisuals(gameplayDt)
        }
        sendMultiplayerInput(time)
      }
      if (session) updateMultiplayerConnection(time)
      const simulationMs = measured ? performance.now() - simulationStart : 0
      const phase = phaseRef.current
      const drawStart = measured ? performance.now() : 0
      frameStep = 'draw'
      if (!preparingFlightRef.current && (!hangarTrial || phase !== 'select')) drawFxCanvas(time)
      consecutiveDrawFailures = 0
      frameStep = 'snapshot'
      const drawMs = measured ? performance.now() - drawStart : 0
      if (measured) {
        frameTimingsRef.current!.sample(frameDelta)
        if (perf.windowStart === 0) perf.windowStart = time
        perf.ticks += 1
        perf.simMs += simulationMs
        perf.frames += 1
        perf.drawMs += drawMs
        const costs = drawCostsRef.current
        perf.backgroundMs += costs.backgroundMs
        perf.gpuSubmitMs += costs.gpuSubmitMs
        perf.canvasMs += costs.canvasMs
        perf.bossMs += costs.bossMs
        perf.maxFrameMs = Math.max(perf.maxFrameMs, frameDelta)
        if (time - perf.windowStart >= 1000) {
          const windowMs = time - perf.windowStart
          const renderFps = Math.round(perf.frames * 1000 / Math.max(1, windowMs))
          const avgSim = (perf.simMs / Math.max(1, perf.ticks)).toFixed(1)
          const avgDraw = (perf.drawMs / Math.max(1, perf.frames)).toFixed(1)
          const quantiles = frameTimingsRef.current!.percentiles()
          const perDraw = Math.max(1, perf.frames)
          const gpu = pixiBackgroundRef.current?.getRaidGpuStats()
          const shipStats = shipsRef.current?.getShipStats()
          const bubbleCount = enemyShotsRef.current.reduce((count, shot) => count + (shot.kind === 'squidBubble' ? 1 : 0), 0)
          const liveShots = shotsRef.current
          let homingCount = 0
          let needleCount = 0
          for (const shot of liveShots) {
            if (shot.kind === 'homing') homingCount += 1
            else if (shot.kind === 'needle') needleCount += 1
          }
          const pilot = playerRef.current
          const scoutCount = pilot.ship.key === 'mesiah'
            ? normalizeMesiahScoutDrones(pilot).filter(scout => scout.active).length : 0
          if (perfHudRef.current) perfHudRef.current.textContent =
            `FPS ${renderFps} | Frame p50/p95/p99 ${quantiles.p50.toFixed(1)}/${quantiles.p95.toFixed(1)}/${quantiles.p99.toFixed(1)}ms | Sim ${avgSim}ms | Draw ${avgDraw}ms | GPU submit ${(perf.gpuSubmitMs / perDraw).toFixed(1)}ms | BG ${(perf.backgroundMs / perDraw).toFixed(1)}ms | Canvas ${(perf.canvasMs / perDraw).toFixed(1)}ms | Boss ${(perf.bossMs / perDraw).toFixed(1)}ms | Spike ${Math.round(perf.maxFrameMs)}ms | DPR ${viewportMetricsRef.current?.dpr.toFixed(2) ?? '?'} | Scouts ${scoutCount} | Shots ${liveShots.length}/${enemyShotsRef.current.length} (homing ${homingCount}, needle ${needleCount}) | Bubbles ${bubbleCount} | GPU nodes ${gpu?.shots ?? 0} | GPU textures ${gpu?.textures ?? 0} | WebGL ${gpu?.gpuFrameMs === null || gpu?.gpuFrameMs === undefined ? 'n/a' : gpu.gpuFrameMs.toFixed(1) + 'ms'} | 3D ${shipStats?.drawCalls ?? 0} calls / ${shipStats?.instanceBatches ?? 0} batches | 3D CPU ${shipStats?.cpuSubmitMs.toFixed(1) ?? '0'}ms | 3D GPU ${shipStats?.gpuFrameMs?.toFixed(1) ?? 'n/a'}ms | Boss atlas ${gpu?.bossTextureMB ?? 0}MB`
          perf.windowStart = time
          perf.frames = 0
          perf.ticks = 0
          perf.simMs = 0
          perf.drawMs = 0
          perf.maxFrameMs = 0
          perf.backgroundMs = 0
          perf.gpuSubmitMs = 0
          perf.canvasMs = 0
          perf.bossMs = 0
        }
      } else {
        frameTimingsRef.current!.reset()
        perf.windowStart = 0
        perf.frames = 0
        perf.ticks = 0
        perf.simMs = 0
        perf.drawMs = 0
        perf.maxFrameMs = 0
        perf.backgroundMs = 0
        perf.gpuSubmitMs = 0
        perf.canvasMs = 0
        perf.bossMs = 0
      }
      const renderInterval = phase === 'playing'
        ? (stageClearRef.current > 0 || bossAlertRef.current > 0 ? GAMEPLAY_ALERT_SNAPSHOT_INTERVAL_MS : GAMEPLAY_SNAPSHOT_INTERVAL_MS)
        : IDLE_SNAPSHOT_INTERVAL_MS
      if (time - lastRenderTimeRef.current >= renderInterval) {
        lastRenderTimeRef.current = time
        if (!session || session.isHost) syncSnapshot()
      }
    }

    const handleFrameError = (error: unknown) => {
      const now = performance.now()
      if (now - lastFailureAt >= 2000) {
        lastFailureAt = now
        console.error(`Air Raid frame failed during ${frameStep} (stage ${stageRef.current}, ${phaseRef.current})`, error)
      }
      if (frameStep === 'draw') {
        consecutiveDrawFailures += 1
        // A failed draw may leave the Canvas transform, clipping, or save stack half applied.
        if (consecutiveDrawFailures === 1) {
          const canvas = fxCanvasRef.current
          if (canvas) canvas.width = canvas.width
          const exhaustCanvas = exhaustCanvasRef.current
          if (exhaustCanvas) exhaustCanvas.width = exhaustCanvas.width
          fxCanvasContextRef.current = null
          fxCanvasSmoothingQualityRef.current = null
        }
      }
      if (frameStep === 'update' || (frameStep === 'draw' && consecutiveDrawFailures === 3)) pauseFlight()
    }
    const stopLoop = startRaidFrameLoop(tick, handleFrameError, stopGameSounds, () => { lastTimeRef.current = 0 })
    return () => {
      stopLoop()
      clearNormalEnemyRasters()
    }
  }, [applyMultiplayerState, advanceGuestVisuals, drawFxCanvas, pauseFlight, pollRaidGamepads, pollSpecial, predictGuestPlayer, sendMultiplayerInput, sendMultiplayerState, syncSnapshot, updateGame, updateMultiplayerConnection])

  useEffect(() => {
    const p1Keys = new Set(['w', 'a', 's', 'd'])
    const p2Keys = new Set(['arrowup', 'arrowdown', 'arrowleft', 'arrowright'])
    const worldKey = (key: string) => flightViewRef.current === 'landscape' ? ({
      arrowup: 'arrowleft', arrowright: 'arrowup', arrowdown: 'arrowright', arrowleft: 'arrowdown',
      w: 'a', d: 'w', s: 'd', a: 's',
    } as Record<string, string>)[key] ?? key : key
    const down = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('input,select,textarea,summary,.flight-comfort')) return
      const key = event.key.toLowerCase()
      if (phaseRef.current !== 'playing' && (key === 'arrowright' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowup')) {
        event.preventDefault()
        moveRaidMenuFocus(key === 'arrowright' || key === 'arrowdown' ? 1 : -1)
        return
      }
      if (key === 'enter' && phaseRef.current === 'paused') resumeGame()
      else if (key === 'enter' && phaseRef.current === 'briefing') {
        event.preventDefault()
        if (!event.repeat) rootRef.current?.querySelector<HTMLButtonElement>('.raid__carrier-advance')?.click()
      }
      else if (key === 'enter' && phaseRef.current === 'select') {
        if (!(event.target instanceof HTMLButtonElement) && !event.repeat) {
          event.preventDefault()
          rootRef.current?.querySelector<HTMLButtonElement>('.raid__launch-primary')?.click()
        }
      }
      if (key === 'p') {
        if (phaseRef.current === 'playing') pauseGame()
        else if (phaseRef.current === 'paused') resumeGame()
      }
      if (key === 'escape') {
        if (phaseRef.current === 'playing') pauseGame()
        else if (phaseRef.current === 'paused') resumeGame()
        else if (phaseRef.current === 'briefing' && carrierStopRef.current) event.preventDefault()
        else if (phaseRef.current === 'briefing') {
          phaseRef.current = 'select'
          syncSnapshot()
        }
        else if (phaseRef.current !== 'gameover') exitRaid()
      }
      if (sameScreenCoopRef.current && phaseRef.current === 'playing') {
        if (event.code === comfort().special) {
          event.preventDefault()
          if (!event.repeat) beginSpecial(0,event.code)
          return
        }
        if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
          event.preventDefault()
          if (!event.repeat) beginSpecial(1,event.code)
          return
        }
        if (p1Keys.has(key)) {
          event.preventDefault()
          keysRef.current.add(worldKey(key))
          return
        }
        if (p2Keys.has(key)) {
          event.preventDefault()
          remoteKeysRef.current.add(worldKey(key))
          return
        }
      }
      if (event.code === comfort().special && phaseRef.current === 'playing') {
        event.preventDefault()
        if (!event.repeat) beginSpecial(0,event.code)
        return
      }
      if (flightViewRef.current === 'chase' && (p1Keys.has(key) || p2Keys.has(key))) {
        event.preventDefault()
        pointerTargetRef.current = null
        pointerVisualRef.current = null
      }
      keysRef.current.add(worldKey(key))
    }
    const up = (event: KeyboardEvent) => {
      if(event.code===comfort().special)pollSpecial(0,event.code)
      if(event.code==='ShiftLeft' || event.code==='ShiftRight')pollSpecial(1,event.code)
      const key = event.key.toLowerCase()
      if (sameScreenCoopRef.current) {
        if (p1Keys.has(key)) keysRef.current.delete(worldKey(key))
        if (p2Keys.has(key)) remoteKeysRef.current.delete(worldKey(key))
        return
      }
      keysRef.current.delete(worldKey(key))
    }
    const cancelPress=()=>{specialPress[0].cancel();specialPress[1].cancel()}
    const clearMovement = () => {
      keysRef.current.clear()
      if (sameScreenCoopRef.current) remoteKeysRef.current.clear()
    }
    const hide = () => { if (document.hidden) clearMovement() }
    clearMovement()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clearMovement)
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('blur',cancelPress)
    document.addEventListener('visibilitychange',cancelPress)
    return () => {
      window.removeEventListener('blur',cancelPress)
      document.removeEventListener('visibilitychange',cancelPress)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clearMovement)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [beginSpecial, pollSpecial, specialPress, exitRaid, flightView, moveRaidMenuFocus, pauseGame, resumeGame, syncSnapshot])

  useEffect(() => {
    const syncCarrierAudio = () => {
      const phase = phaseRef.current
      const stop = carrierStopRef.current
      const carrierScene = phase === 'briefing' || (phase === 'playing' || phase === 'paused')
        && (initialLaunchRef.current || Boolean(stop?.remaining))
      const underway = sortieCarrier(playerRef.current.ship.key,remotePlayerRef.current?.ship.key) === 'underway'
      const launchAge = carrierScene && !underway && initialLaunchRef.current
        ? CARRIER_LAUNCH_SECONDS - stageEntryRef.current : null
      const insideBay = carrierScene && !underway && (stop?.remaining ?? 0) < 2.5
        && (launchAge === null || launchAge < CARRIER_DEPARTURE_START)
      carrierAudio.update(insideBay, launchAge, phase === 'paused' || document.hidden, language)
    }
    const timer = window.setInterval(syncCarrierAudio, 80)
    document.addEventListener('visibilitychange', syncCarrierAudio)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', syncCarrierAudio)
      carrierAudio.stop()
    }
  }, [carrierAudio, language])

  useEffect(() => {
    scenePresentation.warm()
    const sync = () => {
      const session = multiplayerSessionRef.current
      const own = session && !session.isHost ? remotePlayerRef.current ?? playerRef.current : playerRef.current
      const ally = session && !session.isHost ? playerRef.current : remotePlayerRef.current
      const stage = stageRef.current
      const carrier = Boolean(initialLaunchRef.current || carrierStopRef.current?.remaining)
      const stageClear = stageClearRef.current > 0
      // Scripted first contact and the Devil Gundam encounter keep their cues.
      const quietGain = phaseRef.current === 'playing' && raidModeRef.current === 'campaign' && raidBgmModeRef.current !== 'rival' &&
        stage > 1 && stage <= MAX_RAID_STAGE && !carrier && !stageClear && stageEntryRef.current <= 0 &&
        !randomEventsRef.current.some(event => event.kind === 'ambush') ? raidRevealGain(bossTimerRef.current) : 1
      const bgm = raidBgmElementRef.current
      raidBgmQuietGainRef.current = quietGain
      const targetVolume = raidBgmTargetVolumeRef.current * quietGain
      if (bgm && Math.abs(bgm.volume - targetVolume) > .001 && !bgmFadeRef.current &&
        !raidBgmDuckRestoreTimerRef.current && !raidBgmDuckAnimationRef.current) bgm.volume = targetVolume
      scenePresentation.update({ phase: phaseRef.current, stage, carrier, stageClear,
        player: own, ally, enemies: enemiesRef.current, hostileShots: enemyShotsRef.current.length,
        event: randomEventsRef.current.find(event => event.kind === 'ion' || event.kind === 'wreck')?.kind, landscape: landscapeRef.current,
        elite: getCachedEquippedCosmetics(own.ship.key).frame,
        bgm, track: raidBgmTrackRef.current ?? '', quietGain,
      })
    }
    const timer = window.setInterval(sync, 180)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
      scenePresentation.stop()
    }
  }, [scenePresentation])

  useEffect(() => {
    if (snapshot.phase !== 'playing' && snapshot.phase !== 'gameover') stopGameSounds()
  }, [snapshot.phase])

  useEffect(() => () => {
    stopGameSounds()
    stopBossAttackAudio()
    stopBGM()
    stopRaidBgm()
    if (raidBgmObjectUrlRef.current) {
      raidBgmElementRef.current?.removeAttribute('src')
      raidBgmElementRef.current?.load()
      URL.revokeObjectURL(raidBgmObjectUrlRef.current)
      raidBgmObjectUrlRef.current = null
      raidBgmTrackRef.current = null
    }
  }, [stopRaidBgm])

  const updatePointer = (clientX: number, clientY: number, pointerType: string) => {
    const root = rootRef.current
    if (!root) return
    if (touchStick.active) {
      if (pointerType === 'touch') touchStick.move(clientX, clientY)
      return
    }
    const rect = root.getBoundingClientRect()
    const isMouse = pointerType === 'mouse'
    if (flightViewRef.current === 'chase' && !isMouse) {
      if (pointerType === 'touch' && steeringPointerIdRef.current === null &&
          touchStick.begin(stickRingRef.current, rect, clientX, clientY, comfort().swap, comfort().sensitivity)) {
        pointerTargetRef.current = null
        pointerVisualRef.current = null
        return
      }
      // Relative touch steering leaves the ship visible and lets a thumb
      // reach the bottom edge without dragging through the system gesture bar.
      const own = multiplayerSessionRef.current && !multiplayerSessionRef.current.isHost
        ? remotePlayerRef.current : playerRef.current
      if (!own) return
      const x = (clientX - rect.left) * WIDTH / rect.width
      const y = (clientY - rect.top) * HEIGHT / rect.height
      const previous = steeringPointerIdRef.current === null ? null : pointerVisualRef.current
      const current = previous && pointerTargetRef.current ? pointerTargetRef.current : own
      const sensitivity = comfort().sensitivity / 100
      pointerTargetRef.current = previous ? {
        x: clamp(current.x + (x - previous.x) * 1.45 * sensitivity, 4, 96),
        y: clamp(current.y + (y - previous.y) * 1.25 * sensitivity, 13, 93),
      } : { x: own.x, y: own.chaseY ?? own.y }
      pointerVisualRef.current = { x, y }
      return
    }
    if (landscapeRef.current) {
      const x = clamp(((clientY - rect.top) / rect.height) * WIDTH, 3, 97)
      const offsetPx = isMouse ? 0 : Math.min(112, Math.max(72, rect.width * 0.12))
      const visualY = (1 - (clientX - rect.left) / rect.width) * HEIGHT
      pointerVisualRef.current = { x, y: clamp(visualY, 5, 97) }
      pointerTargetRef.current = { x, y: clamp(visualY - offsetPx / rect.width * HEIGHT, 12, 93) }
      return
    }
    const offsetPx = isMouse ? 0 : Math.min(112, Math.max(72, rect.height * 0.12))
    const visualY = ((clientY - rect.top) / rect.height) * HEIGHT
    pointerVisualRef.current = {
      x: clamp(((clientX - rect.left) / rect.width) * WIDTH, 3, 97),
      y: clamp(visualY, 5, 97),
    }
    pointerTargetRef.current = {
      x: pointerVisualRef.current.x,
      y: clamp(((clientY - rect.top - offsetPx) / rect.height) * HEIGHT, 12, 93),
    }
  }

  const isUiPointerTarget = (target: EventTarget | null) => (
    target instanceof HTMLElement && Boolean(target.closest('button'))
  )

  const player = snapshot.player
  const school = schoolRef.current
  const tutorialText = flightSchoolText[language]
  const briefingCarrier = sortieCarrier(player.ship.key,snapshot.allyPlayer?.ship.key)
  const mesiahUnderway = briefingCarrier === 'underway'
  const playerBaseAttack = getPlayerBaseAttack(player)
  const raidText = getRaidText(language)
  const hudText = raidText.hud
  const menuText = raidText.menu
  const hpPips = Array.from({ length: player.maxHp }, (_, index) => index < player.hp)
  const forcePips = Array.from({ length: Math.max(FORCE_FIELD_ARMOR, Math.ceil(player.forceField)) }, (_, index) => index < player.forceField)
  const weaponEntries = WEAPON_KEYS.filter((key) => player.weapons[key] > 0)
  const stageClearProgress = snapshot.stageClear > 0 ? 1 - snapshot.stageClear / STAGE_CLEAR_SECONDS : 0
  const stageFlashOpacity =
    stageClearProgress > 0.66 && stageClearProgress < 0.9 &&
    planetClearProgress(snapshot.stageClear,snapshot.stageTheme,snapshot.raidMode,enemiesRef.current) === undefined
      ? Math.sin(((stageClearProgress - 0.66) / 0.24) * Math.PI)
      : 0
  const completedCampaign = hasProgressionUnlockOverride() || hasClearedRaidInProgress(progressRef.current)
  const mesiahUnlocked = completedCampaign
  const coreLanderUnlocked = isCoreLanderUnlocked(progressRef.current)
  const playerVisualShipKey = getRaidPlayerVisualShipKey(player, progressRef.current)
  const allyVisualShipKey = snapshot.allyPlayer ? getRaidPlayerVisualShipKey(snapshot.allyPlayer, progressRef.current) : ''
  const checkpointStage = snapshot.phase === 'playing' ? 1 : getCheckpointStage()
  const stageSelectButtons = Array.from({ length: MAX_RAID_STAGE }, (_, index) => index + 1)
  const specialModel = getPlayerCoreLanderCombatModel(player, progressRef.current)
  const usingEpyon = specialModel === 'epyon'
  const epyonAction = usingEpyon ? specialPress[0].icon(player.epyon) : undefined
  const usingFreedom = specialModel==='reborns' || specialModel === 'strikeFreedom' || specialModel === 'infiniteJustice'
  const freedomHud = (pilot:Player,slot:number) => {
    const justice=pilot.visualShipKey==='infiniteJustice'
    const tap=Math.ceil((justice?pilot.duel?.cooldown:pilot.dragoonCooldown)??0), hold=Math.ceil(pilot.specialCooldown)
    const charging=Boolean(specialPress[slot]?.source && !hold)
    const burst=charging || (pilot.dragoons ? !!pilot.dragoons.burst : tap>0 && !hold)
    const hint=hold ? '✦ '+hold+'s' : hudText.holdExcalibur
    if(pilot.visualShipKey==='reborns'){
      const s=pilot.reborns, remaining=Math.ceil(s?.cooldown??0)
      const form=s?.cannon?'Frame':'Cannon'
      const tapText=form+(remaining?' '+remaining+'s':'')
      return {ready:rebornsReady(pilot),action:charging?'burst':form.toLowerCase(),charging,hint,tapText,
        holdText:charging?'REDLINE':hint,title:tapText+' · REDLINE '+hint}
    }
    if(justice){
      const tapText=tap?'SK '+tap+'s':'SKIFF'
      const holdText=hold?'Dive '+hold+'s':charging?'Talon Dive':hint
      const title='Skiff'+(tap?' '+tap+'s':'')+' · Talon Dive '+(hold?hold+'s':hudText.holdExcalibur)
      return {ready:duelReady(pilot),action:charging || (tap && !hold)?'burst':'tap',charging,hint,tapText,holdText,title}
    }
    const tapText=tap ? 'SWM '+tap+'s' : 'SWARM'
    const holdText=hold ? 'Burst '+hold+'s' : charging ? 'Full Burst' : hint
    const title=(tap ? 'SWARM '+tap+'s' : hudText.launchDragoons)+' · Full Burst '+(hold ? hold+'s' : hudText.holdExcalibur)
    return {ready:freedomReady(pilot),action:burst?'burst':'tap',charging,hint,tapText,holdText,title}
  }
  const freedom=usingFreedom ? freedomHud(player,0) : undefined
  const usingWing = specialModel === 'wingGundam'
  const usingGodBarrage = specialModel === 'godGundam' || specialModel === 'spiegel'
  const nukeCooldown = Math.ceil(snapshot.nukeCooldown)
  const carrierStop = carrierStopRef.current
  const nukeStageLocked = snapshot.phase === 'playing' && (snapshot.stageClear > 0 || stageEntryRef.current > 0 || Boolean(carrierStop?.remaining))
  const showFlightStick = flightView === 'chase' && !sameScreenCoop && snapshot.phase === 'playing' &&
    player.hp > 0 && !nukeStageLocked
  useEffect(() => {
    if (!showFlightStick) return
    const cancel = () => {
      if (steeringPointerIdRef.current !== null) clearPointer()
    }
    window.addEventListener('blur', cancel)
    window.addEventListener('resize', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      cancel()
      window.removeEventListener('blur', cancel)
      window.removeEventListener('resize', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [showFlightStick, clearPointer])
  const nukeReady = (!school || school.canUseSpecial) && snapshot.phase === 'playing' && !nukeStageLocked && (freedom?.ready ?? (snapshot.nukeCooldown <= 0))
  useEffect(() => {
    if (snapshot.phase !== 'playing') return
    if (snapshot.nukeCooldown > 0 && !nukeReady) {
      specialWasCoolingRef.current = true
    } else if (nukeReady && specialWasCoolingRef.current) {
      specialWasCoolingRef.current = false
      playRaidCue('ready')
    }
  }, [snapshot.phase, snapshot.nukeCooldown, nukeReady])
  const bladeCooldown=Math.ceil(player.epyon?.excaliburCooldown ?? 0)
  const bladeHint=bladeCooldown>0 ? '⚔ '+bladeCooldown+'s' : hudText.holdExcalibur
  const specialControls=(slot:number)=>{
    const cancelPointerPress=(event:ReactPointerEvent<HTMLButtonElement>)=>{
      event.stopPropagation()
      if(specialPress[slot].source==='touch:'+event.pointerId)specialPress[slot].cancel()
    }
    return {
      onPointerDown:(event:ReactPointerEvent<HTMLButtonElement>)=>{
        event.stopPropagation()
        if(event.button!==0)return
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        beginSpecial(slot,'touch:'+event.pointerId)
      },
      onPointerMove:(event:ReactPointerEvent<HTMLButtonElement>)=>event.stopPropagation(),
      onPointerUp:(event:ReactPointerEvent<HTMLButtonElement>)=>{
        event.stopPropagation()
        pollSpecial(slot,'touch:'+event.pointerId)
      },
      onPointerCancel:cancelPointerPress,
      onLostPointerCapture:cancelPointerPress,
      onContextMenu:(event:React.MouseEvent<HTMLButtonElement>)=>event.preventDefault(),
      onClick:(event:React.MouseEvent<HTMLButtonElement>)=>{
        if(event.detail===0){
          const pilot=specialPilot(slot)
          if(pilot)activateNuke(pilot)
        }
      },
    }
  }
  const transAm = specialModel === 'ooRaiser'
  const specialLabel = transAm ? 'Redline' : epyonAction === 'excalibur' ? 'Excalibur' : epyonAction === 'suit' ? hudText.suit
    : epyonAction === 'dragon' ? hudText.dragon : specialModel==='infiniteJustice' ? 'SKIFF' : usingFreedom ? 'SWARM' : usingWing ? hudText.buster : usingGodBarrage ? hudText.barrage : hudText.nuke
  const specialLaunchLabel = transAm ? 'Redline' : freedom ? freedom.title : usingEpyon ? (player.epyon?.dragon ? hudText.toSuit : hudText.toDragon)+' · Excalibur '+bladeHint : usingWing ? hudText.launchBuster : usingGodBarrage ? hudText.launchBarrage : hudText.launchNuke
  const specialLockedLabel = transAm ? 'Redline' : specialModel==='reborns' ? 'Cannon · REDLINE' : specialModel==='infiniteJustice' ? 'Skiff · Talon Dive' : usingFreedom ? hudText.dragoonLocked : usingEpyon ? hudText.switchMode : usingWing ? hudText.busterLocked : usingGodBarrage ? hudText.barrageLocked : hudText.nukeLocked
  const specialCoolingLabel = transAm ? 'Redline '+hudText.cooldown : specialModel==='infiniteJustice' ? 'Talon Dive '+hudText.cooldown : usingFreedom ? 'Full Burst '+hudText.cooldown : usingEpyon ? hudText.switchMode : usingWing ? hudText.busterCooling : usingGodBarrage ? hudText.barrageCooling : hudText.nukeCooling
  const specialAvailableLabel = transAm || usingFreedom || usingEpyon ? specialLaunchLabel : usingWing ? hudText.busterAvailable : usingGodBarrage ? hudText.barrageAvailable : hudText.nukeAvailable
  const nukeDisplay = freedom ? freedom.tapText : snapshot.phase === 'playing' && snapshot.nukeCooldown > 0 ? `${nukeCooldown}s` : specialLabel
  const nukeHint = freedom ? freedom.holdText : snapshot.phase === 'playing' && snapshot.nukeCooldown > 0 ? hudText.cooldown
    : usingEpyon ? bladeHint : controllerActive ? 'RB / R1' : hudText.space
  const bossIncoming = snapshot.bossAlert > 0 && snapshot.bossMessage === 'incoming'
  const contact = bossIncoming && snapshot.enemies.find(e => e.isBoss)?.bossKind !== 'devil'
    ? campaignContact(snapshot.stageTheme) : undefined
  const bossClear = snapshot.bossAlert > 0 && snapshot.bossMessage === 'clear'
  const bossRetreated = snapshot.enemies.some(enemy=>enemy.isBoss && enemy.hp<=0 && isOrganicBoss(enemy))
  const bossEntranceSlam = snapshot.phase === 'playing'
    ? clamp(snapshot.bossEntranceSlam / BOSS_ENTRANCE_SLAM_SECONDS, 0, 1)
    : 0
  const bossEntranceSlamActive = bossEntranceSlam > 0
  const isNetworkMultiplayer = Boolean(multiplayerSession)
  const isMultiplayer = isNetworkMultiplayer || sameScreenCoop
  const isEndlessRun = snapshot.raidMode === 'endless'
  const isBossRushRun = snapshot.raidMode === 'bossRush'
  const canControlOverlay = !isNetworkMultiplayer || Boolean(multiplayerSession?.isHost)
  const canUseCampaignStageTools = !isEndlessRun && !isBossRushRun && !isMultiplayer && completedCampaign && canControlOverlay
  const canContinueCampaignCheckpoint = !isEndlessRun && !isBossRushRun && !isMultiplayer && checkpointStage > 1
  const showLaunchMenu = !hangarTrial && snapshot.phase === 'select'
  useEffect(() => {
    if (!showLaunchMenu) setLaunchMenu(null)
  }, [showLaunchMenu])
  const modeText = getLanguageText(language).rocketMode
  const launchTitle = isMultiplayer ? modeText.coop : isBossRushRun ? modeText.bossRush : isEndlessRun ? modeText.endless : modeText.campaign
  const primaryRaidMenuLabel = isBossRushRun ? menuText.startBossRushRaid : isEndlessRun ? menuText.startEndlessRaid : menuText.startRaid
  const startPractice = (stage: number) => {
    if (isMultiplayer || hangarTrial) return
    practiceStageRef.current = stage
    setLaunchMenu(null)
    resetGame(stage, true, 'bossRush', true)
  }
  const startCurrentRaidMode = () => {
    practiceStageRef.current = null
    setLaunchMenu(null)
    if (isBossRushRun) {
      resetGame(BOSS_RUSH_STAGES[0], true, 'bossRush')
      return
    }
    if (isEndlessRun) {
      resetGame(1, false, 'endless')
      return
    }
    if (!isMultiplayer && needsFlightSchool(loadProgress(), snapshot.unlockedStage)) {
      setLaunchMenu('tutorial')
      return
    }
    openBriefing()
  }
  const [graphicsQuality, setGraphicsQualityState] = useState<GraphicsQuality>(() => getGraphicsQuality())
  const applyGraphicsQuality = (q: GraphicsQuality) => {
    graphicsQualityRef.current = q
    viewportMetricsRef.current = null
    setGraphicsQuality(q)
    setGraphicsQualityState(q)
  }
  const updateAudioMix = (key: keyof AudioMixSettings, value: number) => {
    const nextMix = { ...audioMix, [key]: Math.max(0, Math.min(1, value)) }
    setAudioMix(nextMix)
    setGameAudioMixSettings(nextMix)
    const audio = raidBgmElementRef.current
    const mode = raidBgmModeRef.current
    if (audio && mode) {
      const targetVolume = RAID_BGM_LEVEL[mode] * nextMix.master * nextMix.bgm
      raidBgmTargetVolumeRef.current = targetVolume
      if (!bgmFadeRef.current && raidBgmDuckRestoreTimerRef.current <= 0 && !raidBgmDuckAnimationRef.current) {
        audio.volume = targetVolume * raidBgmQuietGainRef.current
      }
    }
  }
  const audioMixControls: Array<{ key: keyof AudioMixSettings; label: string }> = [
    { key: 'master', label: menuText.masterVolume },
    { key: 'bgm', label: menuText.bgmVolume },
    { key: 'player', label: menuText.playerShotsVolume },
    { key: 'beam', label: menuText.beamVolume },
    { key: 'explosion', label: menuText.explosionVolume },
    { key: 'impact', label: menuText.impactVolume },
    { key: 'ui', label: menuText.uiVolume },
  ]
  const difficultyOptions: Array<{ key: RaidDifficulty; label: string; description: string }> = [
    { key: 'easy', label: menuText.diffEasy, description: menuText.diffEasyDesc },
    { key: 'normal', label: menuText.diffNormal, description: menuText.diffNormalDesc },
    { key: 'hard', label: menuText.diffHard, description: menuText.diffHardDesc },
    { key: 'expert', label: menuText.diffExpert, description: menuText.diffExpertDesc },
  ]
  const selectedDifficultyLabel = difficultyOptions.find((option) => option.key === selectedDifficulty)?.label ?? menuText.diffNormal
  const connectionClass = `raid__connection raid__connection--${multiplayerConnection.quality}`
  const finalScore = teamScore(player, snapshot.allyPlayer)
  const finaleShipSize = getShipSpriteSize(player.ship.key, 'picker') + 22
  const finaleAllyShipSize = snapshot.allyPlayer ? getShipSpriteSize(snapshot.allyPlayer.ship.key, 'picker') + 10 : 0
  const endingWingmen = ['xwing', 'dreadnought', 'spaceEt'].filter((shipKey) => shipKey !== player.ship.key && shipKey !== snapshot.allyPlayer?.ship.key)
  const endingBossesDefeated = Math.max(bossesDefeatedRef.current, snapshot.phase === 'victory' ? 3 : 0)
  const endingNukesUsed = nukesUsedRef.current
  const assetPreloadPercent = Math.min(100, Math.round(assetPreload.loaded / Math.max(1, assetPreload.total) * 100))
  const showAssetPreloadOverlay = assetPreload.status === 'loading' && snapshot.phase !== 'playing' && snapshot.phase !== 'paused' && snapshot.phase !== 'victory'
  const selectedShipArtwork = showLaunchMenu ? getDefaultPlayerVisualShipKey(selectedShipKey, progressRef.current) : selectedShipKey
  const selectedShipCopy = raidText.ships[selectedShipKey as keyof typeof raidText.ships]
  const selectedShipName = selectedShipKey === 'coreLander' ? getRaidGundamName(selectedShipArtwork) : selectedShipCopy?.name ?? player.ship.name
  const renderHullPips = (hudPlayer: Player, keyPrefix: string) => {
    const hullPips = Array.from({ length: hudPlayer.maxHp }, (_, index) => index < hudPlayer.hp)
    const fieldPips = Array.from({ length: Math.max(FORCE_FIELD_ARMOR, Math.ceil(hudPlayer.forceField)) }, (_, index) => index < hudPlayer.forceField)
    return (
      <>
        {hullPips.map((filled, index) => <i key={`${keyPrefix}-hull-${index}`} className={filled ? 'raid__pip raid__pip--filled' : 'raid__pip'} />)}
        {hudPlayer.forceField > 0 && fieldPips.map((filled, index) => (
          <i key={`${keyPrefix}-force-${index}`} className={filled ? 'raid__pip raid__pip--force raid__pip--filled' : 'raid__pip raid__pip--force'} />
        ))}
      </>
    )
  }
  const getPilotSpecialHud = (hudPlayer: Player) => {
    const usesBarrage = isGodGundamBarragePilot(hudPlayer, progressRef.current)
    const model = getPlayerCoreLanderCombatModel(hudPlayer, progressRef.current)
    if(model==='reborns' || model==='strikeFreedom' || model==='infiniteJustice'){
      const hud=freedomHud(hudPlayer,hudPlayer===player?0:sameScreenCoop?1:-1)
      return {label:hud.title,hint:hud.tapText+' · '+hud.holdText,ready:snapshot.phase==='playing' && !nukeStageLocked && hud.ready}
    }
    const charging = hudPlayer === player ? epyonAction === 'excalibur'
      : sameScreenCoop ? specialPress[1].icon(hudPlayer.epyon) === 'excalibur' : Boolean(hudPlayer.epyon?.excaliburCharge)
    const label = model==='ooRaiser' ? 'Redline' : model==='epyon' ? charging ? 'Excalibur' : hudPlayer.epyon?.dragon ? hudText.suit : hudText.dragon : model === 'wingGundam'
      ? hudText.buster : usesBarrage ? hudText.barrage : hudText.nuke
    const cooldown = Math.ceil(hudPlayer.specialCooldown ?? 0)
    const hint = cooldown > 0
      ? `${cooldown}s`
      : nukeStageLocked
      ? hudText.cooldown
      : hudPlayer.epyon?.excaliburCooldown ? '⚔ '+Math.ceil(hudPlayer.epyon.excaliburCooldown)+'s' : ''
    return { label, hint, ready: snapshot.phase === 'playing' && !nukeStageLocked && cooldown <= 0 && hudPlayer.hp>0 }
  }
  const ownPilotKey: 'p1' | 'p2' = isNetworkMultiplayer && !multiplayerSession?.isHost ? 'p2' : 'p1'
  const coopAlly = isMultiplayer ? snapshot.allyPlayer : null
  const secondFreedom=sameScreenCoop && (coopAlly?.visualShipKey==='reborns' || coopAlly?.visualShipKey==='strikeFreedom' || coopAlly?.visualShipKey==='infiniteJustice') ? freedomHud(coopAlly,1) : undefined
  const secondSpecial = sameScreenCoop && coopAlly && (coopAlly.visualShipKey==='epyon' || coopAlly.visualShipKey==='ooRaiser' || secondFreedom) && coopAlly.hp>0 &&
    (secondFreedom?.ready ?? !coopAlly.specialCooldown) && snapshot.phase==='playing' && !nukeStageLocked
  const secondCooldown=Math.ceil(coopAlly?.epyon?.excaliburCooldown??0)
  const renderPilotHud = (hudPlayer: Player, pilotKey: 'p1' | 'p2') => {
    const specialHud = getPilotSpecialHud(hudPlayer)
    const controlled = !isNetworkMultiplayer || pilotKey===ownPilotKey
    const shipName=hudPlayer.ship.key==='coreLander'?getRaidGundamName(hudPlayer.visualShipKey ?? ''):hudPlayer.ship.name
    const tone=isNetworkMultiplayer?(controlled?'self':'ally'):(pilotKey==='p1'?'self':'ally')
    return (
      <section className="raid__crew-pilot" data-tone={tone} aria-label={`${pilotKey.toUpperCase()} ${shipName}`}>
        <div className="raid__crew-heading">
          <div className="raid__crew-identity"><b>{pilotKey.toUpperCase()}</b><span title={shipName}>{shipName}</span></div>
          <b className="raid__crew-score" aria-label={`${hudText.score} ${hudPlayer.score}`}>{hudPlayer.score.toLocaleString()}</b>
        </div>
        <div className="raid__crew-details">
          <div className="raid__crew-hull" data-critical={needsRepair(hudPlayer)} aria-label={`${pilotKey.toUpperCase()} ${hudText.hullAndForce}: ${hudPlayer.hp}/${hudPlayer.maxHp}`}>
            {renderHullPips(hudPlayer,pilotKey)}
          </div>
          <span className="raid__crew-level" aria-label={`${hudText.level} ${hudPlayer.rank}, ATK ${getPlayerBaseAttack(hudPlayer).toFixed(1)}`}>LV {hudPlayer.rank} <small>ATK {getPlayerBaseAttack(hudPlayer).toFixed(1)}</small></span>
          <span className="raid__crew-special" data-ready={specialHud.ready}
            aria-label={`${pilotKey.toUpperCase()} ${specialHud.label} ${specialHud.hint}`}>
            <i aria-hidden="true" /><span>{specialHud.hint || specialHud.label}</span>
          </span>
        </div>
      </section>
    )
  }

  return (
    <div
      className={`raid raid--theme-${((snapshot.stageTheme - 1) % RAID_BACKGROUND_THEME_COUNT) + 1}${sameScreenCoop ? ' raid--same-screen' : ''}${isMultiplayer ? ' raid--coop' : ''}${landscape ? ' raid--landscape' : ''}`}
      data-swap={options.swap && !sameScreenCoop && flightView === 'chase' || undefined}
      data-large-hud={options.large || undefined}
      data-training={school ? true : undefined}
      data-trial-ship={school?.trial ? player.ship.key : undefined}
      data-trial-artwork={school?.trial ? playerVisualShipKey : undefined}
      data-launch-menu={showLaunchMenu || undefined}
      data-controller-active={controllerActive || undefined}
      ref={rootRef}
      onPointerDown={(event) => {
        if (sameScreenCoopRef.current) return
        if (isUiPointerTarget(event.target) || phaseRef.current !== 'playing' || stageEntryRef.current > 0) return
        if (event.pointerType !== 'mouse' && steeringPointerIdRef.current !== null) return
        updatePointer(event.clientX, event.clientY, event.pointerType)
        if (event.pointerType !== 'mouse') {
          steeringPointerIdRef.current = event.pointerId
          event.currentTarget.setPointerCapture(event.pointerId)
        }
      }}
      onPointerMove={(event) => {
        if (sameScreenCoopRef.current) return
        if (phaseRef.current !== 'playing') return
        if (event.pointerType === 'mouse' || event.pointerId === steeringPointerIdRef.current) {
          updatePointer(event.clientX, event.clientY, event.pointerType)
        }
      }}
      onPointerUp={(event) => {
        if (event.pointerType !== 'mouse' && event.pointerId === steeringPointerIdRef.current) clearPointer()
      }}
      onPointerCancel={(event) => {
        if (event.pointerId === steeringPointerIdRef.current) clearPointer()
      }}
      onLostPointerCapture={(event) => {
        if (event.pointerId === steeringPointerIdRef.current) clearPointer()
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') clearPointer()
      }}
    >
      {rejoinSeconds > 0 && <div role="status" className="rejoin-status">
        {{en:'Reconnecting',zh:'正在重连',ja:'再接続中',ko:'다시 연결 중'}[language]} · {rejoinSeconds}s
        {multiplayerSession?.isHost && <button type="button" className="trial-button" onClick={() => multiplayerSession.socket.close()}>
          {{en:'Continue solo',zh:'单人继续',ja:'ソロで続行',ko:'혼자 계속'}[language]}
        </button>}
      </div>}
      {shipRendererError && <div role="alert" className="raid__ship-renderer-error">
        <p>{shipRendererError}</p>
        <button type="button" onClick={() => window.location.reload()}>Reload ship renderer</button>
      </div>}
      {school ? (
        snapshot.phase === 'playing' && <FlightLesson course={school} language={language} controller={controllerActive}
          chase={flightView === 'chase'} side={flightView === 'landscape'} pause={pauseGame} />
      ) : coopAlly ? (
        <div className={`raid__hud raid__hud--crew${sameScreenCoop?' raid__hud--same-screen':''}`} inert={snapshot.phase !== 'playing'}>
          <div className="raid__crew-mission">
            <span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M1 9 8 2 15 9 8 14Z M4.5 6 8 9 11.5 6" /></svg>{hudText.stage}</span><b>{snapshot.stageTheme}</b>
            {isNetworkMultiplayer && <span className={`raid__crew-link raid__crew-link--${multiplayerConnection.quality}`}
              role="status" aria-label={multiplayerConnection.label} title={multiplayerConnection.label}>
              <i aria-hidden="true" /><span>{multiplayerConnection.rtt===null?'—':`${Math.round(multiplayerConnection.rtt)}ms`}</span>
            </span>}
          </div>
          {renderPilotHud(player,ownPilotKey)}
          {renderPilotHud(coopAlly,ownPilotKey==='p1'?'p2':'p1')}
          <button className="raid__pause raid__crew-pause" type="button" disabled={!canControlOverlay}
            onClick={pauseGame} aria-label={hudText.pause} title={hudText.pause}><span className="raid__pause-mark" aria-hidden="true" /></button>
        </div>
      ) : (
        <div className="raid__hud" inert={snapshot.phase !== 'playing'}>
          <div className="raid__stat">
            <span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M8 1 10 5.4 15 6 11.4 9.4 12.3 14.6 8 12.1 3.7 14.6 4.6 9.4 1 6 6 5.4Z" /></svg>{hudText.score}</span>
            <b>{player.score.toLocaleString()}</b>
          </div>
          <div className="raid__stat">
            <span>{hudText.stage}</span>
            <b>{snapshot.stageTheme}</b>
          </div>
          <div className="raid__stat raid__stat--level">
            <span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M2 12 8 8 14 12 M2 7 8 3 14 7" /></svg>{hudText.level}</span>
            <b key={player.rank}>LV {player.rank} ATK {playerBaseAttack.toFixed(1)}</b>
          </div>
          <div className="raid__stat raid__stat--weapon">
            <span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M8 1 15 5 8 9 1 5Z M1 8 8 12 15 8 M1 11 8 15 15 11" /></svg>{hudText.stack}</span>
            <b>
              {weaponEntries.length
                ? weaponEntries.map((key) => `${key === 'spread' ? 'V' : key === 'scatter' ? '✳' : key[0].toUpperCase()}${player.weapons[key]}`).join(' ')
                : hudText.base}
            </b>
          </div>
          <div className={needsRepair(player) ? "raid__hp raid__hp--critical" : "raid__hp"} aria-label={hudText.hullAndForce}>
            {hpPips.map((filled, index) => <i key={index} className={filled ? 'raid__pip raid__pip--filled' : 'raid__pip'} />)}
            {player.forceField > 0 && forcePips.map((filled, index) => (
              <i key={`force-${index}`} className={filled ? 'raid__pip raid__pip--force raid__pip--filled' : 'raid__pip raid__pip--force'} />
            ))}
          </div>
          <button
            className={nukeReady ? 'raid__nuke raid__nuke--ready' : 'raid__nuke'}
            data-mech-skill={specialModel}
            data-epyon-action={epyonAction}
            type="button"
            data-freedom-action={freedom?.action} data-charging={freedom?.charging || undefined}
            {...(usingEpyon || usingFreedom ? specialControls(0) : {onClick:()=>activateNuke()})}
            disabled={!nukeReady}
            aria-label={freedom && !nukeStageLocked ? freedom.title : nukeReady ? specialLaunchLabel : nukeStageLocked ? specialLockedLabel : snapshot.phase === 'playing' ? `${specialCoolingLabel} ${nukeCooldown} ${hudText.seconds}` : specialAvailableLabel}
          >
            <span className="raid__nuke-text">
              <b>{nukeDisplay}</b>
              <small>{nukeHint}</small>
            </span>
          </button>
          <button className="raid__pause" type="button" onClick={pauseGame} aria-label={hudText.pause} title={`${hudText.pause} (Esc)`}><span className="raid__pause-mark" aria-hidden="true" /></button>
        </div>
      )}

      {isNetworkMultiplayer && !coopAlly && (
        <div className={connectionClass} aria-live="polite">
          <i aria-hidden="true" />
          <span>{multiplayerConnection.label}</span>
        </div>
      )}

      <div className="raid__playfield">
        <div ref={pixiBackgroundHostRef} className="raid__pixi-background" aria-hidden="true" />
        <canvas ref={exhaustCanvasRef} className="raid__exhaust-canvas" aria-hidden="true" />
        <div ref={shipHostRef} className="raid__ships-3d" aria-hidden="true" />
        {!hangarTrial && <RaidLaunchSequence landscape={landscape} deckRef={carrierDeckCanvasRef} />}
        <canvas ref={fxCanvasRef} className="raid__fx-canvas" />
        {showPerfHud && !landscape && <div ref={perfHudRef} className="raid__perf-hud" aria-hidden="true">Measuring FPS…</div>}
      </div>
      {showPerfHud && landscape && <div ref={perfHudRef} className="raid__perf-hud" aria-hidden="true">Measuring FPS…</div>}

      {!school && <CosmosPresentation
        stageClear={snapshot.stageClear}
        stage={snapshot.stageTheme}
        phase={initialLaunchRef.current || carrierStop?.remaining ? 'briefing' : snapshot.phase}
        surfaceArenas={snapshot.raidMode !== 'endless'}
        bossActive={bossIncoming || snapshot.enemies.some((enemy) => enemy.isBoss)}
        encounterDetail={snapshot.raidMode !== 'bossRush' && snapshot.stageTheme <= MAX_RAID_STAGE
          ? raidText.hud.formationIntel[getCruiseOpeningLayout(snapshot.stageTheme)]
          : undefined}
      />}

      {bossEntranceSlamActive && (
        <div
          className="raid__boss-slam"
          style={{ opacity: 0.18 + bossEntranceSlam * 0.42 }}
          aria-hidden="true"
        />
      )}

      {showFlightStick && (
        <div className="raid__flight-stick" ref={stickRingRef} aria-hidden="true">
          <i /><span />
        </div>
      )}

      {snapshot.phase==='playing' && !nukeStageLocked && (
        <SpecialHoldMeter press={specialPress[0]} pilot={player} side="P1" />
      )}
      {secondSpecial && <SpecialHoldMeter press={specialPress[1]} pilot={coopAlly} side="P2" />}
      {secondSpecial && (
        <button className="raid__nuke-quick raid__blade-p2" data-mech-skill={coopAlly.visualShipKey}
          data-freedom-action={secondFreedom?.action} data-charging={secondFreedom?.charging || undefined}
          data-epyon-action={coopAlly.visualShipKey==='epyon' ? specialPress[1].icon(coopAlly.epyon) : undefined} type="button" {...specialControls(1)}
          aria-label={coopAlly.visualShipKey==='ooRaiser' ? 'P2 Redline' : secondFreedom ? 'P2 '+secondFreedom.title : 'P2 '+hudText.switchMode+' · Excalibur '+hudText.holdExcalibur}>
          {secondFreedom && <small className="raid__blade-hint">{secondFreedom.hint}</small>}
          {coopAlly.visualShipKey==='epyon' && <small className="raid__blade-hint">{secondCooldown ? '⚔ '+secondCooldown+'s' : hudText.holdExcalibur}</small>}
          <b>P2</b>
        </button>
      )}
      {nukeReady && (
        <button
          className="raid__nuke-quick"
          data-mech-skill={specialModel}
          data-epyon-action={usingEpyon && school?.lesson === 'hold' ? 'excalibur' : epyonAction}
          data-freedom-action={usingFreedom && school?.lesson === 'hold' ? 'burst' : freedom?.action} data-charging={freedom?.charging || undefined}
          type="button"
          {...specialControls(0)}
          aria-label={specialLaunchLabel}
          title={specialLaunchLabel}
        >
          {(freedom || usingEpyon) && <small className="raid__blade-hint">
            {!school?.trial && school?.lesson === 'tap' ? tutorialText.tap : freedom?.hint ?? bladeHint}
          </small>}
          {!specialModel && (
            <img className="raid__nuke-quick-icon" src={getPublicAssetUrl(RAID_OTHER_ASSET_PATHS.nukeMissile)} alt="" aria-hidden="true" draggable={false} />
          )}
        </button>
      )}

      {openingCue && snapshot.phase === 'playing' && snapshot.stageTheme === 1 && snapshot.stageClear <= 0 && (
        <div className="raid__fleet-radio">
          <FleetRadio>{command[openingCue]}</FleetRadio>
        </div>
      )}

      {flightLoad !== null && createPortal(
        <div role="status" style={{position:'fixed', zIndex:2147483647, left:'50%', bottom:'12%',
          transform:'translateX(-50%)', padding:'10px 18px', background:'#09151fee', color:'#e4f8ff',
          borderRadius:8, fontSize:14, fontVariantNumeric:'tabular-nums', pointerEvents:'none'}}>
          {menuText.loadingAssets} {flightLoad}%
          <progress aria-label={menuText.loadingAssets} value={flightLoad} max={100}
            style={{display:'block', width:'100%', height:5, marginTop:6, accentColor:'#67e8f9'}} />
        </div>, document.body)}
      {showAssetPreloadOverlay && (
        <div className="raid__asset-loading" role="status" aria-live="polite">
          <div className="raid__asset-loading-panel">
            <div className="raid__kicker">{menuText.loadingAssets}</div>
            <strong>{assetPreloadPercent}%</strong>
            <div className="raid__asset-loading-bar" aria-hidden="true">
              <i style={{ width: `${assetPreloadPercent}%` }} />
            </div>
            <p>{assetPreloadPercent >= 100 ? menuText.loadingAssetsReady : menuText.loadingAssetsCopy}</p>
          </div>
        </div>
      )}

      {(contact || (bossIncoming && flightView === 'chase')) && (
        <div className="flight-intel" role="alert">
          <div><span>{flightText(language).incoming} &nbsp; / &nbsp; {String(snapshot.stageTheme).padStart(2,'0')}</span>
            <b>{contact?.name ?? hudText.bossVectorIncoming}</b></div>
          {contact && <p>{flightBrief(language,snapshot.stageTheme)}</p>}
        </div>
      )}
      {bossIncoming && !contact && flightView !== 'chase' && (
        <div className={bossEntranceSlamActive ? 'raid__boss-warning raid__boss-warning--slam' : 'raid__boss-warning'} role="alert" aria-live="assertive">
          <div className="raid__boss-warning-panel raid__boss-warning-panel--top">
            <span>{hudText.attention}</span>
          </div>
          <div className="raid__boss-warning-panel raid__boss-warning-panel--main">
            <i aria-hidden="true" />
            <span>{hudText.securityAlert}</span>
            <i aria-hidden="true" />
          </div>
          <div className="raid__boss-warning-stripes" aria-hidden="true" />
          <small>{getGenericBossArt(snapshot.enemies.find(enemy => enemy.isBoss)?.bossKind ?? null, snapshot.stageTheme)?.name ?? hudText.bossVectorIncoming}</small>
        </div>
      )}

      {bossClear && snapshot.phase !== 'victory' && (
        <div className="raid__boss-alert raid__boss-alert--clear">
          {bossRetreated ? hudText.bossRetreated : hudText.bossDestroyed}
        </div>
      )}

      {snapshot.stageClear > 0 && (
        snapshot.raidMode === 'bossRush' && snapshot.stageTheme >= MAX_RAID_STAGE
          // Final-stage fly-through: black fade instead of white flash � leads into ending cutscene
          ? <div className="raid__stage-flash" style={{
              opacity: stageClearProgress > 0.58 ? Math.min(1, (stageClearProgress - 0.58) / 0.32) : 0,
              background: '#000',
            }} />
          : !options.dim && <div className="raid__stage-flash" style={{ opacity: stageFlashOpacity }} />
      )}

      {hangarTrial && snapshot.phase === 'select' && <button className="trial-loading" type="button" onClick={exitRaid}>{guideText[language].spinner} · {menuText.back}</button>}
      {school?.trial && school.complete && snapshot.phase === 'paused' && (
        <GameDialog className="school-dialog" aria-label={guideText[language].done} onDismiss={exitRaid}>
          <section className="trial-end">
            <small>{guideText[language].done} · 45s</small>
            <h2>{specialModel ? getRaidGundamName(specialModel) : selectedShipName}</h2>
            <p>{guideText[language].practice}</p>
            <button type="button" className="raid__start" onClick={startTestFlight}>{guideText[language].replay}</button>
            <button type="button" className="raid__menu-button" onClick={exitRaid}>{menuText.back}</button>
          </section>
        </GameDialog>
      )}
      {!school?.trial && school?.complete && snapshot.phase === 'paused' && (
        <FlightSchoolDialog language={language} complete primary={openBriefing} secondary={startTraining}
          back={() => { schoolRef.current = null; phaseRef.current = 'select'; syncSnapshot() }} />
      )}
      {!school?.complete && snapshot.phase === 'paused' && (
        <GameDialog className="raid__overlay" aria-label={menuText.paused} onDismiss={canControlOverlay ? resumeGame : undefined}>
          <div className="raid__panel raid__panel--pause">
            <div className="raid__kicker">{menuText.combatHold}</div>
            <h2>{menuText.paused}</h2>
            <div className="raid__records">
              <span>{school ? tutorialText.training : `${hudText.stage} ${snapshot.stageTheme}`}</span>
              <span>{school?.trial ? school.remaining + "s" : school ? `${school.index + 1} / ${school.lessons.length}` : `${hudText.score} ${player.score.toLocaleString()}`}</span>
            </div>
            {!school && !practiceStageRef.current && <small className="pilot-guide">{goalText(progressRef.current,language)}</small>}
            <ControllerFlightHints language={language} />
            <div className="raid__pause-actions">
              {canControlOverlay ? <button type="button" className="raid__start" data-dialog-dismiss onClick={resumeGame}>{menuText.continue}</button> : null}
              <button type="button" className="raid__menu-button" onClick={() => setSettingsOpen(true)}>{menuText.settings}</button>
              {school?.trial ? null : school ? <button type="button" className="raid__menu-button" onClick={skipTraining}>{tutorialText.skip}</button>
                : canControlOverlay ? <button type="button" className="raid__menu-button" onClick={() => resetGame()}>{menuText.restart}</button> : null}
              <button type="button" className="raid__menu-button" data-dialog-dismiss onClick={exitRaid}>{hudText.exit}</button>
            </div>
          </div>
        </GameDialog>
      )}

      {settingsOpen && (snapshot.phase === 'paused' || snapshot.phase === 'select' || snapshot.phase === 'gameover') && (
        <GameDialog className="raid__settings-overlay" aria-label={menuText.settings} onDismiss={() => setSettingsOpen(false)}>
          <div className="raid__panel raid__panel--settings">
            <h2>{menuText.settings}</h2>
            {!hangarTrial && <FlightViewControls chaseAllowed={chaseAllowed} language={language} view={flightView} onChange={next => {
              keysRef.current.clear()
              remoteKeysRef.current.clear()
              clearPointer()
              setFlightView(next)
            }} />}
            <ShipSizeControls language={language} />
            <ComfortControls language={language} />
            <div className="raid__settings-section">
              <span className="raid__settings-heading">{menuText.graphics}</span>
              <div className="raid__gfx-row raid__gfx-row--settings">
                {(['low', 'medium', 'high', 'max'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={graphicsQuality === q}
                    className={graphicsQuality === q ? 'raid__gfx-btn raid__gfx-btn--active' : 'raid__gfx-btn'}
                    onClick={() => applyGraphicsQuality(q)}
                  >
                    {menuText[q]}
                  </button>
                ))}
              </div>
            </div>
            <div className="raid__settings-section">
              <label className="raid__performance-toggle">
                <input type="checkbox" checked={showPerfHud} onChange={(event) => {
                  const next = event.currentTarget.checked
                  setShowPerfHud(next)
                  try { window.localStorage.setItem('raid-show-fps', next ? '1' : '0') } catch { /* optional */ }
                }} />
                Show FPS and performance timings (Air Raid)
              </label>
            </div>
            <div className="raid__settings-section">
              <span className="raid__settings-heading">{menuText.audioSettings}</span>
              <div className="raid__volume-list">
                {audioMixControls.map((control) => (
                  <label key={control.key} className="raid__volume-control">
                    <span>{control.label}</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={Math.round(audioMix[control.key] * 100)}
                      onChange={(event) => updateAudioMix(control.key, Number(event.target.value) / 100)}
                    />
                    <b>{Math.round(audioMix[control.key] * 100)}%</b>
                  </label>
                ))}
              </div>
            </div>
            <div className="raid__pause-actions">
              <button type="button" className="raid__start" data-dialog-dismiss onClick={() => setSettingsOpen(false)}>{menuText.close}</button>
            </div>
          </div>
        </GameDialog>
      )}

      {difficultyOpen && (snapshot.phase === 'paused' || snapshot.phase === 'select' || snapshot.phase === 'gameover') && (
        <GameDialog className="raid__settings-overlay" aria-label={menuText.selectDifficulty} onDismiss={() => setDifficultyOpen(false)}>
          <div className="raid__panel raid__panel--settings raid__panel--difficulty">
            <div className="raid__kicker">{menuText.difficulty}</div>
            <h2>{menuText.selectDifficulty}</h2>
            <div className="raid__settings-section">
              <div className="raid__difficulty-grid">
                {difficultyOptions.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={selectedDifficulty === option.key}
                    className={`raid__difficulty-card raid__difficulty-card--${option.key}${selectedDifficulty === option.key ? ' raid__difficulty-card--active' : ''}`}
                    onClick={() => { setSelectedDifficulty(option.key); raidDifficultyRef.current = option.key }}
                  >
                    <b>{option.label}</b>
                    <span>{option.description}</span>
                    <small>HP ×{DIFFICULTY_CONFIGS[option.key].enemyHpMult} · ATK ×{DIFFICULTY_CONFIGS[option.key].damageMult} · {hudText.score} ×{DIFFICULTY_CONFIGS[option.key].scoreMult}{option.key === 'expert' ? ' · 1 HP' : ''}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="raid__pause-actions">
              <button type="button" className="raid__start" data-dialog-dismiss onClick={() => setDifficultyOpen(false)}>{menuText.close}</button>
            </div>
          </div>
        </GameDialog>
      )}

      {snapshot.phase === 'briefing' && (
        <RaidCarrierBriefing goal={snapshot.raidMode === 'campaign' ? goalText(progressRef.current,language) : undefined} archangel={briefingCarrier==='archangel'} language={language} mode={snapshot.raidMode} stage={carrierStop?.targetStage ?? snapshot.stageTheme}
          recoveryBoss={carrierStop?.boss} firstInterception={carrierStop?.firstInterception}
          shipName={player.ship.key === 'coreLander' ? getRaidGundamName(playerVisualShipKey) : player.ship.name} underway={mesiahUnderway} canLaunch={canControlOverlay}
          onChangeGundam={!isNetworkMultiplayer && carrierStop && !carrierStop.debrief && player.ship.key === 'coreLander' && coreLanderUnlocked
            ? () => setPickingGundam(true) : undefined}
          debrief={carrierStop?.debrief} onInterception={markHostileContactSeen}
          onLaunch={carrierStop?.debrief ? showRaidVictory : () => resetGame()}
          onBack={carrierStop ? undefined : () => { if (!canControlOverlay) { exitRaid(); return }; stopRaidBgm(); phaseRef.current = 'select'; syncSnapshot() }} />
      )}
      {(initialLaunchRef.current || carrierStop?.remaining) && (snapshot.phase === 'playing' || snapshot.phase === 'paused') && (
        <div className="raid__carrier-flight-status">
          <div><span className="raid__carrier-phase--approach">{getCarrierMission(language, snapshot.raidMode,briefingCarrier==='archangel').approach}</span>
            <span className="raid__carrier-phase--boarding">{getCarrierMission(language, snapshot.raidMode).boarding}</span>
            <span className="raid__carrier-phase--clearing">{getCarrierMission(language, snapshot.raidMode).clearing}</span>
            <span className="raid__carrier-phase--ignition">{getCarrierMission(language, snapshot.raidMode).ignition}</span>
            <span className="raid__carrier-phase--launch">{getCarrierMission(language, snapshot.raidMode).depart}</span>
            <span className="raid__carrier-phase--clear">{mesiahUnderway ? getCarrierMission(language, snapshot.raidMode).engaged : getCarrierMission(language, snapshot.raidMode).clear}</span>
            <i /></div>
          {snapshot.phase === 'playing' && <button type="button" onClick={pauseGame} aria-label={hudText.pause}>Ⅱ</button>}
        </div>
      )}

      {snapshot.phase === 'victory' && (
        <div className="raid__ending" role="dialog" aria-modal="true" aria-labelledby="raid-ending-title">
            <div className="raid__ending-scene" aria-hidden="true">
              <div className="raid__ending-stars raid__ending-stars--far" />
              <div className="raid__ending-stars raid__ending-stars--near" />
              <img className="raid__ending-galaxy raid__ending-galaxy--left" src={getPublicAssetUrl('assets/others/galaxy.webp')} alt="" draggable={false} />
              <img className="raid__ending-galaxy raid__ending-galaxy--right" src={getPublicAssetUrl('assets/others/galaxy_2.webp')} alt="" draggable={false} />
              <img className="raid__ending-sun-asset" src={getPublicAssetUrl('assets/others/sun.webp')} alt="" draggable={false} />
              <img className="raid__ending-comet" src={getPublicAssetUrl('assets/others/comet.webp')} alt="" draggable={false} />
              <img className="raid__ending-station" src={getPublicAssetUrl('assets/others/space_station.webp')} alt="" draggable={false} />
              <img className="raid__ending-asteroid raid__ending-asteroid--one" src={getPublicAssetUrl('assets/others/asteroid.webp')} alt="" draggable={false} />
              <img className="raid__ending-asteroid raid__ending-asteroid--two" src={getPublicAssetUrl('assets/others/asteroid.webp')} alt="" draggable={false} />
              <div className="raid__ending-sun" />
              <div className="raid__ending-final-burst">
                <i />
                <i />
                <i />
              </div>
              <img className="raid__ending-fortress" src={getPublicAssetUrl('assets/aliens/final_boss.png')} alt="" draggable={false} />
              <div className="raid__ending-retreat-wave">
                {[1, 4, 6].map((variant, index) => (
                  <img key={`ending-alien-${variant}`} src={getRaidAlienSpriteUrl(variant)} alt="" draggable={false} style={{ '--retreat-index': index } as CSSProperties} />
                ))}
                {[0, 3].map((variant, index) => (
                  <img key={`ending-elite-${variant}`} className="raid__ending-retreat-elite" src={getRaidEliteSpriteUrl(variant)} alt="" draggable={false} style={{ '--retreat-index': index + 3 } as CSSProperties} />
                ))}
              </div>
              <div className="raid__ending-earth" />
              <div className="raid__ending-city-lights">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="raid__ending-home-signal">
                <span>{menuText.missionDebrief}</span>
                <b>{snapshot.raidMode === 'campaign' ? CAMPAIGN_COMMS_UI[language].ending : menuText.earthLineSecured}</b>
              </div>
              <div className="raid__ending-wake raid__ending-wake--host" />
              <div className="raid__ending-ship raid__ending-ship--host">
                <RaidShipSprite shipKey={playerVisualShipKey} size={finaleShipSize} sideView={landscape} />
              </div>
              {snapshot.allyPlayer ? (
                <>
                  <div className="raid__ending-wake raid__ending-wake--ally" />
                  <div className="raid__ending-ship raid__ending-ship--ally">
                    <RaidShipSprite shipKey={allyVisualShipKey} size={finaleAllyShipSize} sideView={landscape} />
                  </div>
                </>
              ) : null}
              <div className="raid__ending-fleet">
                {endingWingmen.map((shipKey, index) => (
                  <span key={shipKey} style={{ '--fleet-index': index } as CSSProperties}>
                    <RaidShipSprite shipKey={shipKey} size={44} sideView={landscape} />
                  </span>
                ))}
              </div>
            </div>

          <div className="raid__ending-panel">
            <div className="raid__kicker">{menuText.missionComplete}</div>
            <div className="raid__ending-medal" aria-hidden="true">
              <span>{MAX_RAID_STAGE}</span>
            </div>
            <h2 id="raid-ending-title">{snapshot.raidMode === 'campaign' ? CAMPAIGN_COMMS_UI[language].ending : menuText.earthLineSecured}</h2>
            {snapshot.raidMode !== 'campaign' && (
              <>
                <p>{menuText.endingCopy}</p>
                <div className="raid__ending-log" aria-label={menuText.missionDebrief}>
                  {raidText.endingLines.map((line, index) => (
                    <span key={line} style={{ '--ending-line': index } as CSSProperties}>{line}</span>
                  ))}
                </div>
                <p className="raid__ending-epilogue">{menuText.endingEpilogue}</p>
              </>
            )}
            <div className="raid__ending-stats">
              <span>
                <small>{hudText.stage}</small>
                <b>{MAX_RAID_STAGE}</b>
              </span>
              <span>
                <small>{hudText.bossDestroyed}</small>
                <b>{endingBossesDefeated}</b>
              </span>
              <span>
                <small>{hudText.nuke}</small>
                <b>{endingNukesUsed}</b>
              </span>
            </div>
            <div className="raid__ending-score">
              <span>{menuText.finalScore}</span>
              <strong>{finalScore.toLocaleString()}</strong>
            </div>
            <div className="raid__pause-actions raid__ending-actions">
              {canControlOverlay ? (
                <button type="button" className="raid__start" onClick={() => resetGame(1)}>
                  {menuText.startNewLaunch}
                </button>
              ) : null}
              <button type="button" className="raid__menu-button" data-dialog-dismiss onClick={exitRaid}>
                {menuText.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {stagePickerOpen && !isEndlessRun && !isBossRushRun && snapshot.phase !== 'playing' && snapshot.phase !== 'paused' && snapshot.phase !== 'briefing' && snapshot.phase !== 'victory' && (
        <GameDialog className="raid__stage-modal" aria-label={menuText.selectStageTitle} onDismiss={() => setStagePickerOpen(false)}>
          <div className="raid__stage-modal-panel">
            <div className="raid__kicker">{menuText.selectStageTitle}</div>
            <div className="raid__stage-select raid__stage-select--modal">
              {stageSelectButtons.map((stage) => (
                <button
                  key={stage}
                  type="button"
                  className={stage === MAX_RAID_STAGE ? 'raid__stage-button raid__stage-button--final' : 'raid__stage-button'}
                  onClick={() => {
                    setStagePickerOpen(false)
                    setLaunchMenu(null)
                    resetGame(stage)
                  }}
                >
                  {stage}
                </button>
              ))}
            </div>
            <div className="raid__pause-actions">
              <button type="button" className="raid__menu-button raid__menu-button--wide" data-dialog-dismiss onClick={() => setStagePickerOpen(false)}>
                {menuText.back}
              </button>
            </div>
          </div>
        </GameDialog>
      )}
      {snapshot.phase === 'gameover' && (!onRunComplete || !canControlOverlay) && (
        <RaidDefeatFallback language={language} title={menuText.shipDestroyed} onExit={exitRaid}
          onRestart={canControlOverlay ? () => resetGame(snapshot.stageTheme, pendingCarrierLaunchRef.current.fullyBuffed, snapshot.raidMode, true) : undefined} />
      )}
      {showLaunchMenu && (
        <div className="raid__overlay raid__launch-overlay">
          <section className="raid__panel raid__launch-panel launch-deck" aria-labelledby="raid-launch-title">
            <header className="raid__launch-heading">
              <div>
                <span className="raid__kicker">{menuText.rocketRaid}</span>
                <h2 id="raid-launch-title">{launchTitle}</h2>
              </div>
              {canControlOverlay && <button type="button" className="raid__menu-button" onClick={exitRaid}>{menuText.back}</button>}
            </header>
            {canControlOverlay && (
              <button
                type="button"
                className="raid__launch-ship"
                aria-haspopup="dialog"
                aria-label={`${menuText.chooseShip} · ${selectedShipName}`}
                onClick={() => setLaunchMenu('ships')}
              >
                <RaidShipPickerPreview shipKey={selectedShipArtwork} landscape={landscape} />
                <span className="raid__launch-ship-copy">
                  <strong>{selectedShipName}</strong>
                  <span>{menuText.changeShip}</span>
                </span>
                <span className="raid__launch-chevron" aria-hidden="true" />
              </button>
            )}
            <div className="launch-camera">
              <FlightViewControls compact language={language} view={flightView} onChange={setFlightView} chaseAllowed={chaseAllowed} />
            </div>
            {!isMultiplayer && <button className="trial-button" type="button" onClick={startTestFlight}>
              {guideText[language].try} {selectedShipName} · 45s
            </button>}
            <footer className="raid__launch-actions">
              <button type="button" className="raid__start raid__launch-primary" data-menu-default onClick={canControlOverlay
                ? canContinueCampaignCheckpoint ? () => resetGame(checkpointStage, true) : startCurrentRaidMode
                : exitRaid}>
                {canControlOverlay
                  ? canContinueCampaignCheckpoint ? `${menuText.continueStage} ${checkpointStage}` : primaryRaidMenuLabel
                  : menuText.exitCoop}
              </button>
              <button type="button" className="raid__menu-button" aria-haspopup="dialog" onClick={() => setLaunchMenu('setup')}>
                {menuText.flightSetup}
              </button>
            </footer>
          </section>
        </div>
      )}
      {showLaunchMenu && launchMenu === 'tutorial' && (
        <FlightSchoolDialog language={language} primary={startTraining} secondary={skipTraining} back={() => setLaunchMenu(null)} />
      )}
      {showLaunchMenu && launchMenu === 'ships' && (
        <GameDialog className="raid__settings-overlay raid__launch-overlay" aria-labelledby="raid-ship-picker-title" onDismiss={() => setLaunchMenu(null)}>
          <section className="raid__panel raid__launch-panel raid__launch-panel--fleet">
            <header className="raid__launch-heading">
              <h2 id="raid-ship-picker-title">{menuText.chooseShip}</h2>
              <button type="button" className="raid__menu-button" data-dialog-dismiss onClick={() => setLaunchMenu(null)}>{menuText.back}</button>
            </header>
            <div className="raid__ship-grid">
              {SHIP_OPTIONS.map((ship) => {
                const shipCopy = raidText.ships[ship.key as keyof typeof raidText.ships] ?? ship
                const locked = (ship.key === 'mesiah' && !mesiahUnlocked) || (ship.key === 'coreLander' && !coreLanderUnlocked)
                const artwork = getDefaultPlayerVisualShipKey(ship.key, progressRef.current, locked ? false : undefined)
                const name = ship.key === 'coreLander' ? getRaidGundamName(artwork) : shipCopy.name
                const lockedCopy = ship.key === 'coreLander' ? menuText.coreLanderUnlock : menuText.clearRaidToUnlock
                const selected = selectedShipKey === ship.key
                return (
                  <button
                    key={ship.key}
                    type="button"
                    className={`raid__ship-card${selected ? ' raid__ship-card--active' : ''}${locked ? ' raid__ship-card--locked' : ''}`}
                    disabled={locked}
                    aria-pressed={selected}
                    aria-label={locked ? `${name} · ${lockedCopy}` : name}
                    title={locked ? lockedCopy : name}
                    aria-haspopup={ship.key === 'coreLander' && !isNetworkMultiplayer ? 'dialog' : undefined}
                    onClick={() => {
                      if (ship.key === 'coreLander' && !isNetworkMultiplayer) setPickingGundam(true)
                      else { chooseShip(ship); setLaunchMenu(null) }
                    }}
                  >
                    <RaidShipPickerPreview shipKey={artwork} landscape={landscape} />
                    <span className="raid__ship-name">{name}</span>
                  </button>
                )
              })}
            </div>
          </section>
        </GameDialog>
      )}
      {showLaunchMenu && launchMenu === 'setup' && !stagePickerOpen && !settingsOpen && !difficultyOpen && (
        <GameDialog className="raid__settings-overlay raid__launch-overlay" aria-labelledby="raid-launch-setup-title" onDismiss={() => setLaunchMenu(null)}>
          <section className="raid__panel raid__launch-panel raid__launch-panel--setup">
            <header className="raid__launch-heading">
              <h2 id="raid-launch-setup-title">{menuText.flightSetup}</h2>
              <button type="button" className="raid__menu-button" data-dialog-dismiss onClick={() => setLaunchMenu(null)}>{menuText.back}</button>
            </header>
            <div className="raid__launch-options">
              <button type="button" className="raid__menu-button raid__menu-button--difficulty" onClick={() => setDifficultyOpen(true)}>
                <span>{menuText.difficulty}</span>
                <strong>{selectedDifficultyLabel} · ×{DIFFICULTY_CONFIGS[raidDifficultyRef.current].scoreMult}{raidDifficultyRef.current === 'expert' ? ' · 1 HP' : ''}</strong>
              </button>
              <div className="raid__launch-preferences">
                <button type="button" className="raid__menu-button" onClick={() => setSettingsOpen(true)}>{menuText.settings}</button>
                {!isMultiplayer && snapshot.raidMode === 'campaign' && (
                  <button type="button" className="raid__menu-button" onClick={startTraining}>{tutorialText.start}</button>
                )}
              </div>
              {!isMultiplayer && !isEndlessRun && (completedCampaign || snapshot.unlockedStage > 1) && (
                <div className="boss-drill">
                  <select value={drillStage} aria-label={guideText[language].drill} onChange={e => setDrillStage(Number(e.target.value))}>
                    {Array.from({length:completedCampaign ? 15 : Math.min(15,snapshot.unlockedStage-1)},(_,i) =>
                      <option key={i} value={i+1}>{hudText.stage} {i+1}</option>)}
                  </select>
                  <button type="button" className="raid__menu-button" onClick={() => startPractice(drillStage)}>{guideText[language].drill}</button>
                  <small className="pilot-guide">{guideText[language].practice}</small>
                </div>
              )}
              {canUseCampaignStageTools && (
                <button type="button" className="raid__menu-button" onClick={() => setStagePickerOpen(true)}>{menuText.selectStage}</button>
              )}
              {canContinueCampaignCheckpoint && !canUseCampaignStageTools && (
                <button type="button" className="raid__menu-button" onClick={startCurrentRaidMode}>{menuText.restartStage1}</button>
              )}
            </div>
          </section>
        </GameDialog>
      )}
      {pickingGundam && !isNetworkMultiplayer && (showLaunchMenu || (snapshot.phase === 'briefing' && carrierStop && !carrierStop.debrief)) && (
        <GundamPicker language={language} progress={progressRef.current} selected={progressRef.current.coreLanderModel}
          onBack={() => setPickingGundam(false)} onSelect={chooseGundam} />
      )}
    </div>
  )
}

function RaidDefeatFallback({ language, title, onExit, onRestart }: {
  language: LanguageCode
  title: string
  onExit: () => void
  onRestart?: () => void
}) {
  const [confirmingExit, setConfirmingExit] = useState(false)
  const text = getCommandText(language)
  const askToExit = () => setConfirmingExit(true)
  if (confirmingExit) return <ExitConfirmationDialog language={language} onConfirm={onExit} onCancel={() => setConfirmingExit(false)} />

  return (
    <GameDialog className="result-overlay result-overlay--gameover" aria-labelledby="raid-defeat-title" onDismiss={askToExit}>
      <div className="result-overlay__panel result-overlay__dialog-panel">
        <h2 id="raid-defeat-title">{title}</h2>
        <div className="result-overlay__actions">
          <GameButton aria-haspopup="dialog" data-dialog-dismiss onClick={askToExit}>{text.exit}</GameButton>
          {onRestart && <GameButton tone="primary" data-dialog-initial-focus onClick={onRestart}>{text.restart}</GameButton>}
        </div>
      </div>
    </GameDialog>
  )
}

