import type { CruiseManeuver } from './cruiseEncounters'
import type { BlackHoleCapture } from './blackHoleDistortion'
import type { CarrierStop } from './carrierRecovery'
import type { CommandManeuver, CommandPattern } from './commandBoss'
import type { CoreLanderModel } from '../../../progression'
import type { GodGundamBarragePose } from './assets'

export type WeaponKey = 'spread' | 'laser' | 'scatter' | 'rocket' | 'homing'

export type PowerKind = WeaponKey | 'option' | 'shield' | 'forcefield' | 'repair' | 'levelup'

export type GamePhase = 'select' | 'briefing' | 'playing' | 'paused' | 'gameover' | 'victory'

export type BossMessage = 'incoming' | 'clear' | null

export type BossKind = 'carrier' | 'orb' | 'serpent' | 'mantis' | 'hydra' | 'gate' | 'super' | 'squid' | 'snake' | 'final' | 'devil'

export type MirageBossKind = 'squid' | 'snake'

export type MiniBossKind = 'stalker' | 'brood' | 'lancer'
export type MiniBossAttack = 'drill' | 'crossfire' | 'rail' | 'knives' | 'flank' | 'fan' | 'launch' | 'pods' | 'screen'

export type RaidBgmMode = 'rival' | 'cruise' | 'combat' | 'boss' | 'ending' | 'hangar'

export type RaidMode = 'campaign' | 'endless' | 'bossRush'

export type RaidDifficulty = 'easy' | 'normal' | 'hard' | 'expert'

export type RaidAssetPreloadState = { status: 'idle' | 'loading' | 'ready' | 'error'; loaded: number; total: number }

export type DevilBossPose = 'idle' | 'idle2' | 'attack' | 'attack2' | 'rage'

export type MultiplayerConnectionQuality = 'good' | 'ok' | 'poor' | 'offline'

export type RaidRandomEventKind = 'meteor' | 'solar' | 'rift' | 'wreck' | 'ambush' | 'ion'

export type CoreLanderCombatModel = CoreLanderModel

export type Vec = { x: number; y: number }

export type CameraShakeState = { until: number; duration: number; strength: number; seed: number }

export type ShipOption = {
  key: string
  name: string
  role: string
  speed: number
  hp: number
  fireRate: number
}

export type MesiahDroneUnit = Vec & {
  side: -1 | 1
  targetId: number | null
  rotation: number
  active: boolean
  canFire: boolean
}

export type MesiahScoutUnit = MesiahDroneUnit & {
  stack: number
  /** Pickup escort flight state, also used by non-Mesiah ships. Optional for older co-op packets. */
  flightPhase?: 'arriving' | 'active' | 'departing' | 'idle'
  flightAge?: number
  flightStartX?: number
  flightStartY?: number
  flightStartRotation?: number
}

export type SpiegelAfterimage = Vec & {
  life: number
}

export type StructuralWear = {
  // Fractions of local integrity lost. Scalars stay independent in the existing co-op snapshots.
  portLoss?: number
  starboardLoss?: number
  keelLoss?: number
  fractureSide?: number
  fractureTime?: number
}

export type Player = Vec & StructuralWear & {
  /** Screen-space climb input; y remains distance along the flight path. */
  chaseY?: number
  bayCycle?: number
  /** Cosmetic contact event, copied by host snapshots; it never changes collision or damage. */
  dodge?:number
  dodgeSide?:number
  waveTime?:number
  feedback?: PlayerFeedback
  /** Visual and collision scale; missing on older multiplayer clients. */
  sizeScale?: number
  hp: number
  maxHp: number
  invuln: number
  dragoonCooldown?: number
  reborns?: import('./reborns').Reborns
  duel?: import('./duel').Duel
  dragoons?: import('./dragoons').DragoonSalvo
  epyon?: import('./epyon').EpyonState
  wingBeam?: import('./wingBeam').WingBeam
  barrageRecovery?: number
  shield: number
  forceField: number
  passiveForceFieldRegen: number
  optionTimer: number
  optionStacks: number
  fireCooldown: number
  specialCooldown: number
  weaponCooldowns: Record<WeaponKey, number>
  score: number
  partnerPoints?: number
  rank: number
  ship: ShipOption
  visualShipKey: string
  weapons: Record<WeaponKey, number>
  weaponTimers: Record<WeaponKey, number>
  engineBoost: number
  spiegelAfterimageStrength: number
  spiegelAfterimages: SpiegelAfterimage[]
  mesiahDroneTimer: number
  mesiahDroneCooldown: number
  mesiahDroneFireCooldown: number
  mesiahRocketCooldown: number
  mesiahDrones: MesiahDroneUnit[]
  mesiahScoutDrones: MesiahScoutUnit[]
  burningBlend: number
  godMeleeHeat: number
  godMeleeExhaust: number
  godMeleeVisualTimer: number
  godMeleeCloak: number
  godMeleeChainX: number
  godMeleeChainY: number
  godMeleeLastTargetKey: string
}

export type PlayerFeedbackKind = 'field-hit' | 'shield-hit' | 'combined-hit' | 'field-break' | 'shield-break' | 'combined-break' | 'hull-hit' | 'repair'
export type PlayerFeedback = { serial: number; kind: PlayerFeedbackKind; dx: number; dy: number }
export type DestructionPresentationEvent = { serial: number; x: number; y: number; radius: number; tier: 'fighter' | 'armored' | 'capital'; seed: number; enemyId?: number; hull?: string; elite?: boolean; eliteFighter?: boolean; variant?: number; bossKind?: BossKind | null; vx?: number; vy?: number }

export type Shot = Vec & {
  id: number
  vx: number
  vy: number
  damage: number
  kind: WeaponKey | 'pulse' | 'coreBlast' | 'spiegelKunai' | 'epyonSlash' | 'epyonRay' | 'freedomRay' | 'epyonLash' | 'wingRail' | 'enemy' | 'boss' | 'plasma' | 'blade' | 'orbShot' | 'superShot' | 'needle' | 'voidShot' | 'beam' | 'scatterBoss' | 'poisonCloud' | 'squidBubble' | 'squidInk' | 'squidSpine' | 'snakeFang' | 'venomSpit'
  radius: number
  gnPort?: number
  gnHits?: number[]
  gnLock?: number
  railSide?: -1 | 1
  epyonMini?: boolean
  epyonLift?: number
  /** Compact remote reconstruction of the vertical projectile path. */
  chasePath?: [offset: number, slope: number]
  chaseBeam?: [ownerId: number, port: number, targetX: number, targetLift: number]
  muzzleLift?: number
  muzzleY?: number
  rivalId?: number
  epyonAge?: number
  coreRound?: number
  coreVolleyDamage?: number
  pierce?: number
  turn?: number
  homingTargetId?: number
  retargetTime?: number
  life?: number
  maxLife?: number
  angle?: number
  spin?: number
  hp?: number
  splitLevel?: number
  bubbleRecoilHits?: number
  bubbleRecoilRecovery?: number
  burning?: boolean
}

export type BossAttackCue = 'charge' | 'beam' | 'cannon' | 'strike' | 'venom'

export type BossImpactKind = 'shield' | 'armor' | 'heavy' | 'core'

export type RivalStrike = Vec & {
  weapon: 'whip' | 'melee' | 'buster' | 'dragoons'
  lift?: number
  fromX: number
  fromY: number
  reach: number
  index: number
  age: number
  warning: number
  side: -1 | 1
}

export type Enemy = Vec & StructuralWear & {
  egnerTime?:number
  rivalFold?:number
  rivalGuard?:number
  rivalVolley?: { age: number; warning: number; round: number; lift?: number }
  rivalEpyon?: import('./epyon').EpyonState
  rivalExit?: Vec & { age: number; side: number }
  rivalStrike?: RivalStrike
  rival?: string
  trainingTarget?: boolean
  fighterAimX?: number
  fighterBankVx?: number
  fighterShotFlash?: number
  fighterShotAngle?: number
  fighterRearGun?: boolean
  fighterRamAge?: number
  fighterRamTargetY?: number
  eliteFighter?: boolean
  rewardScoutWing?: true
  fighterShield?: number
  fighterShieldFlash?: number
  fighterDefenseAge?: number
  fighterPhaseSide?: number
  id: number
  vx: number
  vy: number
  hp: number
  maxHp: number
  radius: number
  variant: number
  isBoss: boolean
  isMiniBoss: boolean
  fireCooldown: number
  phase: number
  color: string
  pattern: number
  bossKind: BossKind | null
  /** Canonical art identity; optional for compatibility with older co-op packets. */
  bossArtStage?: number
  attackAudio?: Readonly<{ serial: number; cue: BossAttackCue; seconds?: number }>
  bossEncounterAge?: number
  bossPhaseStartedAge?: number
  bossLastVolleyAge?: number
  bossImpact?: Readonly<Vec & { kind: BossImpactKind; shotId: number; lift?: number }>
  bossImpactTime?: number
  bossAttackState?: 'warning' | 'burst' | 'recovery'
  bossAttackPattern?: CommandPattern
  bossAttackSerial?: number
  bossAttackTimer?: number
  bossWarningSeconds?: number
  bossCombatPhase?: number
  bossAttackX?: number
  bossAttackY?: number
  bossAimX?: number
  bossAimY?: number
  bossGapX?: number
  bossCycleStart?: number
  specialStep?: number
  formStep?: number
  mirageLastKind?: MirageBossKind
  mirageBeamStep?: number
  bossReadX?: number
  bossReadSlot?: number
  bossDodgeX?: number
  bossBurstIndex?: number
  bossBurstCount?: number
  bossBurstInterval?: number
  bossManeuver?: CommandManeuver
  bossManeuverStartAge?: number
  bossManeuverFromX?: number
  bossManeuverToX?: number
  bossLastManeuverSerial?: number
  bossShotSpeed?: number
  bossRecoverySeconds?: number
  miniBossKind: MiniBossKind | null
  miniBossAttack?: MiniBossAttack
  miniBossAttackIndex?: number
  miniBossAttackOriginX?: number
  broodParentId?: number
  shieldTime: number
  originX: number
  amplitude: number
  trainSlot: number
  squadId?: number
  cruiseManeuver?: CruiseManeuver
  cruiseFlank?: number
  cruiseEliteAge?: number
  scorch?:number
  scarX?:number
  scarY?:number
  wingPilot?: number
  orderX?: number
  orderY?: number
  orderHold?: boolean
  repairTarget?: number
  retreating?: boolean
  ambush?: number
  leadBias?: number
  respondToLoss?: boolean
  tacticX?: number
  tacticSpeed?: number
  tacticHoldFire?: boolean
  formationMotion?: number
  formationAge?: number
  pathSpeed: number
  chargeCooldown: number
  chargeTimer: number
  chargeLane: number
  chargeTargetY: number
  rapidCharge?: boolean
  beamVolleyLeft?: number
  beamVolleyRecovery?: number
  mirageKind?: MirageBossKind | null
  mirageTimer?: number
  mirageCooldown?: number
  hitFlash?: number
  devilVisualPose?: DevilBossPose
  devilPoseChangedAt?: number
  devilNormalAttackTimer?: number
  devilDefeatedTimer?: number
  devilSnakeBurstLeft?: number
  devilBiteHead?: number
  devilVolleySide?: number
  defeatTimer?: number
  defeatStyle?: number
  defeatFinale?: number
  bossHpStingerPlayed?: boolean
  chargePattern: 'single' | 'pincer' | 'trident' | 'scatter' | 'diagonal' | 'horizontal' | 'cross' | 'rotate'
}

export type EnemySpawnProfile = {
  rewardScoutWing?: true
  cruiseManeuver?: CruiseManeuver
  cruiseFlank?: number
  cruiseElite?: boolean
  broodParentId?: number
  squadId?: number
  variant: number
  motion?: number
  speed?: number
  phase?: number
}

export type PowerUp = Vec & {
  id: number
  type: PowerKind
  vy: number
  radius: number
  spin: number
  magnet?: number
}

export type Spark = Vec & {
  lift?: number
  id: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  size: number
  fragment?: boolean
}

export type Ripple = Vec & {
  lift?: number
  id: number
  life: number
  maxLife: number
  color: string
  size: number
}

export type NukeImpact = Vec & { lift?: number }
export type NukeStrike = {
  // Optional for earlier co-op snapshots.
  bank?: number
  startLift?: number
  targetLift?: number
  focusId?: number
  focusKind?: 'enemy' | 'rock' | 'bubble'
  startX: number
  startY: number
  targetX: number
  targetY: number
  age: number
  duration: number
}

export type GodGundamBarrage = {
  casterIsGuest?: boolean
  model?: CoreLanderCombatModel
  targetId: number
  startX: number
  startY: number
  targetX: number
  targetY: number
  age: number
  duration: number
  hitTimer: number
  hitIndex: number
  seed: number
  damageMultiplier?: number
  burning?: boolean
}

export type GodGundamPassiveStrike = Vec & {
  lift?: number; sourceLift?: number
  id: number
  sourceX: number
  sourceY: number
  model: CoreLanderCombatModel
  pose: GodGundamBarragePose
  side: -1 | 1
  age: number
  duration: number
  size: number
  targetRadius: number
  burning?: boolean
  impactOnly?: boolean
  clone?: boolean
  attackSideOverride?: -1 | 1
}

export type AsteroidHazard = Vec & {
  id: number
  vx: number
  vy: number
  hp: number
  maxHp: number
  radius: number
  tier: number
  spin: number
  spinSpeed: number
  phase: number
}

export type RaidRandomEvent = {
  captures?: BlackHoleCapture[]
  ambushWave?: number
  spawnIn?: number
  solarHitMask?: number
  kind: RaidRandomEventKind
  age: number
  duration: number
  warning: number
  seed: number
}

export type MeteorHazard = Vec & {
  id: number
  vx: number
  vy: number
  radius: number
  life: number
  phase: number
}

export type IonStrike = {
  hitMask?: number
  id: number
  x: number
  width: number
  warmup: number
  life: number
  duration: number
}

export type DerelictWreck = Vec & {
  id: number
  vx: number
  vy: number
  width: number
  height: number
  hp: number
  maxHp: number
  phase: number
  variant?: number
  rotation?: number
  entering?: boolean
}

export type Snapshot = {
  phase: GamePhase
  player: Player
  allyPlayer: Player | null
  shots: Shot[]
  enemyShots: Shot[]
  enemies: Enemy[]
  powerUps: PowerUp[]
  sparks: Spark[]
  ripples: Ripple[]
  wave: number
  stageTheme: number
  bossAlert: number
  bossMessage: BossMessage
  bossEntranceSlam: number
  highScore: number
  selectedShipKey: string
  pointer: Vec | null
  stageClear: number
  unlockedStage: number
  nukeCooldown: number
  nukeFlash: number
  asteroidWarning: number
  randomEvent: RaidRandomEvent | null
  raidMode: RaidMode
}

export type MultiplayerInput = {
  chase?: boolean
  positionChase?: boolean
  seq?: number
  target: Vec | null
  pointer: Vec | null
  position: Vec | null
  keys: string[]
  nuke: number
  excalibur?: boolean
  excaliburCharge?: number
  shipSizeScale?: number
  at: number
}

export type MultiplayerHostState = {
  chase?: boolean
  levelField?: boolean
  sentAt?: number
  guestInputAck?: {seq:number;x:number;y:number}
  sortie?: {report:import('./sortie').FlightReport;rescue:import('./sortie').Rescue}
  presentationEvents?: DestructionPresentationEvent[]
  seq: number
  phase: GamePhase
  hostPlayer: Player
  guestPlayer: Player | null
  shots: Shot[]
  enemyShots: Shot[]
  enemies: Enemy[]
  powerUps: PowerUp[]
  sparks: Spark[]
  ripples: Ripple[]
  wave: number
  stageTheme: number
  bossAlert: number
  bossMessage: BossMessage
  bossEntranceSlam: number
  highScore: number
  selectedShipKey: string
  hostPointer: Vec | null
  guestPointer: Vec | null
  journeyAge?: number
  bossApproachRemaining?: number
  rivalHull?: string
  stageEntry?: number
  carrierLaunch?: boolean
  carrierStop?: CarrierStop | null
  recoveryPending?: boolean
  raidMode?: RaidMode
  stageClear: number
  unlockedStage: number
  nukeCooldown: number
  nukeFlash: number
  nukeStrike: NukeStrike | null
  nukeBlastOrigin: NukeImpact
  burstIntro?: import('./burstIntro').BurstIntro
  godBarrage: GodGundamBarrage | null
  asteroids: AsteroidHazard[]
  incomingAsteroids?: AsteroidHazard[]
  asteroidApproachRemaining?: number
  asteroidWarning: number
  randomEvent: RaidRandomEvent | null
  secondaryRandomEvent?: RaidRandomEvent | null
  meteors: MeteorHazard[]
  ionStrikes: IonStrike[]
  wrecks: DerelictWreck[]
}

export type MultiplayerPlayerSnapshot = {
  at: number
  player: Player
}

export type MultiplayerEnemySnapshot = {
  at: number
  enemies: Enemy[]
}

export type MultiplayerAsteroidSnapshot = {
  at: number
  asteroids: AsteroidHazard[]
}

export type RelayGameMessage =
  | { type: 'game-message'; from: string; payload: { type: 'input'; input: MultiplayerInput } }
  | { type: 'game-message'; from: string; payload: { type: 'state'; state: MultiplayerHostState } }
  | { type: 'room-update'; room: { players: RaidMultiplayerSession['players'] } | null }
  | { type: 'pong'; at: number }
  | { type: 'left-room' }
  | { type: string; [key: string]: unknown }

export type BriefingBossKind = Extract<BossKind, 'squid' | 'snake' | 'final' | 'devil'>

export type RaidMultiplayerSession = {
  connectionMode?: 'online' | 'local'
  socket: WebSocket
  ticket?: string
  rejoinUntil?: number
  peerId: string
  roomCode: string
  isHost: boolean
  players: Array<{
    id: string
    name: string
    ready: boolean
    host: boolean
    shipKey: string
    visualShipKey?: string
  }>
}
