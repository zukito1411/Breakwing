import { applyPixiGravityWarp, gravityWarp, type GravityField } from './blackHoleDistortion'
import { DESTRUCTION_FX_CAPACITY, destructionParticleTexture, sparkLength, type DestructionParticle } from './destructionEffects'
import { missileVisualScale } from './missilePresentation'
import { HOSTILE_PROJECTILE_COLOR } from './hostileProjectileArt'
import { MISSILE_SMOKE_CAPACITY } from './missileSmoke'
import type { MissileSmokePuff } from './missileSmoke'
import { normalEnemyHullKey } from './enemyHulls'
import { fighterGunHeading, fighterHullBank, fighterHullHeading } from './fighterHulls'
import { submitLiveHull } from './liveHullBridge'
import { FIGHTER_FIRE_FLASH, getRaidFighterCharge, getRaidFighterOpacity } from './stageEncounters'
import { impactFrameProgress, explosionDiameter, impactAlpha } from './combatFeel'
import { Color, Container, Sprite, Texture } from 'pixi.js'
import type { Renderer } from 'pixi.js'
import {
  getEnemyCanvasSize,
} from './assets'
import type { CachedCanvasDrawSource } from './assets'
import { getCachedProjectileOrbSprite, getCachedProjectileTrailSprite } from './utils'
import { getHomingMissileSprite } from './effectsRender'
import type { AsteroidHazard, Enemy, Ripple, Shot, Spark } from './types'
import { raidObjectInView } from './visibility'
import { createGpuBossProjectileCanvas, getGpuBossProjectileSpec } from './gpuBossProjectiles'
import type { GpuBossProjectileSpec } from './gpuBossProjectiles'
import { RaidGpuBossBodies } from './gpuBossBodies'
import type { RaidVisibilityBounds } from './visibility'
import { COMBAT_TILE, applyRaidBossArtwork, isRaidBossArtSolid, getRaidCombatFrame, getRaidCombatRootTextures, getRaidExplosionFrame, getRaidProjectileMaterial, getRaidProjectileTexture, preloadRaidCombatArt, sharesPlayerProjectileArt } from './combatArt'

export type RaidGpuForegroundFrame = {
  width: number
  height: number
  dpr: number
  visualScale: number
  landscape?: boolean
  shipSize?: number
  chase?: import('./chaseView').ChaseView
  reducedMotion?: boolean
  time: number
  guestView: boolean
  measureGpu: boolean
  bounds: RaidVisibilityBounds
  gravityField?: GravityField | null
  drawAdvancedShotFx: boolean
  projectileGlow: boolean
  drawRipples: boolean
  maxSparks: number
  maxRipples: number
  asteroids?: readonly AsteroidHazard[]
  incomingAsteroids?: readonly AsteroidHazard[]
  asteroidApproachProgress?: number
  enemies: readonly Enemy[]
  missileSmoke?: readonly MissileSmokePuff[]
  destructionEffects?: readonly DestructionParticle[]
  spatialShots?: ReadonlySet<Shot>
  shots: readonly Shot[]
  guestShots: readonly Shot[]
  enemyShots: readonly Shot[]
  sparks: readonly Spark[]
  ripples: readonly Ripple[]
}

// Special scripted weapons and beam-column warnings deliberately remain on
// Canvas. The remaining shots can use already-cached identical orb/trail art.
export function isGpuPlayerShot(shot: Shot, advanced: boolean) {
  if (shot.kind==='epyonSlash' || shot.kind==='epyonRay' || shot.kind==='freedomRay' || shot.kind==='epyonLash')return false
  if (getRaidProjectileMaterial(shot.kind)) return true
  // Homing support swarms have cached missile artwork; drawing them in
  // Canvas 2D per frame was expensive once four Mesiah scouts were active.
  if (shot.kind === 'homing') return true
  if (advanced) return shot.kind === 'needle' || shot.kind === 'wingRail'
  return shot.kind !== 'beam' && shot.kind !== 'coreBlast' && shot.kind !== 'spiegelKunai'
}

// Hostile suit shots use the playable weapon artwork on the combat canvas.
export function isRivalWeapon(shot: Shot) {
  return shot.rivalId !== undefined && (shot.kind === 'epyonSlash' || shot.kind === 'laser'
    || shot.kind === 'coreBlast' || shot.kind === 'freedomRay' || shot.kind === 'spiegelKunai')
}

export function isGpuEnemyShot(shot: Shot, advanced: boolean) {
  // Full-screen boss beams and heavy poison/bubble effects are rendered
  // from reusable GPU sprites rather than fresh gradients on the 2D canvas.
  if (shot.kind === 'beam') return shot.life !== undefined
  if (shot.kind === 'poisonCloud' || shot.kind === 'squidBubble' ||
    shot.kind === 'squidInk' || shot.kind === 'squidSpine' ||
    shot.kind === 'snakeFang' || shot.kind === 'venomSpit') return true
  if (!advanced) return true
  return shot.kind === 'orbShot' || shot.kind === 'blade' ||
    shot.kind === 'needle' || shot.kind === 'voidShot' ||
    shot.kind === 'scatterBoss' || shot.kind === 'superShot' ||
    shot.kind === 'enemy' || shot.kind === 'boss' || shot.kind === 'plasma'
}

type ShotStyle = { kind: 'trail' | 'orb'; color: string; lengthOrRadius: number; stroke: number }
const orb = (color: string, radius: number): ShotStyle => ({ kind: 'orb', color, lengthOrRadius: radius, stroke: 0 })
const trail = (color: string, length: number, stroke: number): ShotStyle => ({ kind: 'trail', color, lengthOrRadius: length, stroke })

function playerStyle(shot: Shot, advanced: boolean, scale: number): ShotStyle | null {
  if (!isGpuPlayerShot(shot, advanced)) return null
  if (shot.kind === 'wingRail') return trail('rgba(56,255,210,.94)', 54 * scale, 3.6 * scale)
  if (advanced) return trail('rgba(125,249,255,0.9)', 42 * scale, 3.2 * scale)
  if (shot.kind === 'laser' || shot.kind === 'rocket' || shot.kind === 'needle' || shot.kind === 'homing')
    return trail(shot.kind === 'rocket' ? 'rgba(251,146,60,0.88)' : 'rgba(125,249,255,0.86)', 36 * scale * missileVisualScale(shot.kind), 3 * scale * missileVisualScale(shot.kind))
  return orb('rgba(34,197,94,0.86)', 6 * scale)
}

function enemyStyle(shot: Shot, advanced: boolean, scale: number): ShotStyle | null {
  if (!isGpuEnemyShot(shot, advanced)) return null
  if (!advanced) {
    const green = shot.kind === 'poisonCloud' || shot.kind === 'venomSpit' || shot.kind === 'snakeFang'
    const pink = shot.kind === 'squidInk' || shot.kind === 'squidSpine'
    const color = sharesPlayerProjectileArt(shot.kind) ? HOSTILE_PROJECTILE_COLOR
      : green ? 'rgba(132,204,22,0.68)' : pink ? 'rgba(244,114,182,0.78)' : 'rgba(251,113,133,0.78)'
    return orb(color, (shot.kind === 'squidBubble' ? 12 : 8) * scale)
  }
  if (shot.kind === 'blade') return trail(HOSTILE_PROJECTILE_COLOR, 46 * scale, 7 * scale)
  if (shot.kind === 'needle') return trail(HOSTILE_PROJECTILE_COLOR, 42 * scale, 5 * scale)
  if (shot.kind === 'scatterBoss') return trail(HOSTILE_PROJECTILE_COLOR, 34 * scale, 5 * scale)
  if (shot.kind === 'orbShot') return orb('rgba(168,85,247,0.92)', 12 * scale)
  if (shot.kind === 'voidShot') return orb('rgba(192,132,252,0.95)', 15 * scale)
  if (shot.kind === 'superShot') return orb('rgba(251,191,36,0.95)', 14 * scale)
  return orb('rgba(251,113,133,0.9)', 10 * scale)
}

type OwnedTexture = { texture: Texture; canvas: HTMLCanvasElement; owned: boolean }
type EnemyPair = { ship: Sprite; glow: Sprite }
type ProjectileSprite = Sprite & { bornAt: number; originX: number; originY: number }

/**
 * A single shared Pixi/WebGL renderer draws both the background and pooled
 * game sprites. No extra full-screen GL context is created.
 * Physics, collision, networking and bosses never depend on GPU visibility.
 */
export class RaidGpuForeground {
  readonly root = new Container()
  private readonly destructionLayer = new Container()
  private readonly destructionNodes: Sprite[] = []
  private destructionCount = 0
  private readonly smokeLayer = new Container()
  private readonly smokeNodes: Sprite[] = []
  private smokeCount = 0
  private readonly particles = new Container()
  private readonly impacts = new Container()
  private readonly particleNodes: Sprite[] = []
  private readonly impactNodes: Sprite[] = []
  private particleCount = 0
  private impactCount = 0
  private sparkTexture: Texture | null = null
  private particleRingTexture: Texture | null = null
  private readonly glowLayer = new Container()
  private readonly alienLayer = new Container()
  private readonly projectileLayer = new Container()
  private readonly solidProjectileLayer = new Container()
  private readonly bossBodies = new RaidGpuBossBodies()
  private readonly enemyNodes = new Map<number, EnemyPair>()
  private readonly shotNodes = new Map<number, ProjectileSprite>()
  // Bounded recycling avoids continuous Sprite creation/destruction when
  // hundreds of projectiles enter and exit the viewport each second.
  private readonly inactiveShotNodes: ProjectileSprite[] = []
  private readonly inactiveEnemyNodes: EnemyPair[] = []
  private readonly textures = new Map<string, OwnedTexture>()
  private readonly visibleEnemies = new Set<number>()
  private readonly visibleShots = new Set<number>()
  private readonly tintCache = new Map<string, number>()
  private readonly usedTextures = new Set<Texture>()
  private readonly bossSpec: GpuBossProjectileSpec = { kind: 'beam', width: 0, height: 0, rotation: 0, alpha: 1, x: 0, y: 0 }
  private lastTexturePrune = 0
  private broken = false
  private destroyed = false

  constructor() {
    this.particles.blendMode = 'add'
    this.projectileLayer.blendMode = 'add'
    this.root.addChild(this.smokeLayer, this.particles, this.glowLayer, this.alienLayer, this.bossBodies.root, this.destructionLayer, this.impacts, this.solidProjectileLayer, this.projectileLayer)
  }

  private makeProjectileSprite(): ProjectileSprite {
    const sprite = new Sprite(Texture.WHITE) as ProjectileSprite
    sprite.anchor.set(0.5)
    sprite.visible = false
    sprite.bornAt = 0
    sprite.originX = 0
    sprite.originY = 0
    this.projectileLayer.addChild(sprite)
    return sprite
  }

  /** Allocate reusable nodes and upload art while the launch screen is active. */
  async prepare(renderer: Renderer) {
    await preloadRaidCombatArt()
    if (this.destroyed) return
    this.ensureParticleTextures()
    for (let index = 0; index < 48; index += 1) {
      const ship = new Sprite(Texture.WHITE)
      const glowSprite = new Sprite(Texture.WHITE)
      ship.anchor.set(0.5)
      glowSprite.anchor.set(0.5)
      ship.visible = glowSprite.visible = false
      this.alienLayer.addChild(ship)
      this.glowLayer.addChild(glowSprite)
      this.inactiveEnemyNodes.push({ ship, glow: glowSprite })
    }
    for (const kind of ['beam', 'squidBubble', 'squidInk', 'squidSpine', 'snakeFang', 'venomSpit', 'poisonCloud'] as const) {
      this.cachedTexture('boss-bullet:' + kind, createGpuBossProjectileCanvas(kind), true)
    }
    for (let index = 0; index < 256; index += 1) {
      if (this.destroyed) return
      this.inactiveShotNodes.push(this.makeProjectileSprite())
      if (index % 64 === 63) await new Promise<void>((resolve) => setTimeout(resolve, 0))
    }
    if (this.destroyed) return
    for (let index = 0; index < 96; index += 1) {
      const sprite = new Sprite(Texture.WHITE)
      sprite.anchor.set(0.5)
      sprite.visible = false
      this.particles.addChild(sprite)
      this.particleNodes.push(sprite)
    }
    for (let index = 0; index < 8; index += 1) {
      const sprite = new Sprite(Texture.WHITE)
      sprite.anchor.set(0.5)
      sprite.visible = false
      this.impacts.addChild(sprite)
      this.impactNodes.push(sprite)
    }
    for (let index=0;index<MISSILE_SMOKE_CAPACITY;index++) {
      const node=new Sprite(Texture.WHITE)
      node.anchor.set(.5);node.visible=false;node.eventMode='none'
      this.smokeLayer.addChild(node);this.smokeNodes.push(node)
    }
    for(let index=0;index<DESTRUCTION_FX_CAPACITY;index++) {
      const node=new Sprite(Texture.WHITE)
      node.anchor.set(.5);node.visible=false;node.eventMode='none'
      this.destructionLayer.addChild(node);this.destructionNodes.push(node)
    }
    // These shared atlases are reused by distant parts of the campaign.
    // Retain their uploads even while a particular attack type is idle.
    const combatAtlases = getRaidCombatRootTextures()
    for (const texture of combatAtlases) texture.source.autoGarbageCollect = false
    await renderer.prepare.upload([...combatAtlases, ...Array.from(this.textures.values(), (record) => record.texture)])
  }

  private colorTint(color: string) {
    let tint = this.tintCache.get(color)
    if (tint === undefined) {
      tint = new Color(color).toNumber()
      this.tintCache.set(color, tint)
    }
    return tint
  }

  private ensureParticleTextures() {
    if (this.sparkTexture && this.particleRingTexture) return
    const makeCanvas = (ring: boolean) => {
      const canvas = document.createElement('canvas')
      canvas.width = 64
      canvas.height = 64
      const ctx = canvas.getContext('2d')
      if (!ctx) return null
      if (ring) {
        ctx.beginPath()
        ctx.arc(32, 32, 29, 0, Math.PI * 2)
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 2
        ctx.stroke()
      } else {
        // Neutral hot core and feathered plume. Additive tinting now works
        // for blue impacts too, without multiplying them by orange artwork.
        const plume = ctx.createLinearGradient(0,0,64,0)
        plume.addColorStop(0,'#ffffff00')
        plume.addColorStop(.48,'#ffffff77')
        plume.addColorStop(.77,'#ffffffff')
        plume.addColorStop(1,'#ffffff00')
        ctx.fillStyle = plume
        ctx.fillRect(0,0,64,64)
        ctx.globalCompositeOperation = 'destination-in'
        const falloff = ctx.createLinearGradient(0,0,0,64)
        for (const t of [0,.34,.45,.55,.66,1])
          falloff.addColorStop(t,t===0 || t===1 ? '#ffffff00' : t===.34 || t===.66 ? '#ffffff4a' : '#ffffffff')
        ctx.fillStyle = falloff
        ctx.fillRect(0,0,64,64)
      }
      return canvas
    }
    const spark = makeCanvas(false)
    const ring = makeCanvas(true)
    if (!spark || !ring) return
    this.sparkTexture = this.cachedTexture('particle-spark', spark, true)
    this.particleRingTexture = this.cachedTexture('particle-ring', ring, true)
  }

  private paintParticle(texture: Texture, x: number, y: number, diameter: number, color: string | number, alpha: number, height = diameter, rotation = 0) {
    let sprite = this.particleNodes[this.particleCount]
    if (!sprite) {
      sprite = new Sprite(texture)
      sprite.anchor.set(0.5)
      this.particles.addChild(sprite)
      this.particleNodes.push(sprite)
    }
    this.particleCount += 1
    sprite.visible = true
    sprite.texture = texture
    sprite.tint = typeof color === 'string' ? this.colorTint(color) : color
    sprite.alpha = alpha
    sprite.position.set(x, y)
    sprite.width = diameter
    sprite.height = height
    sprite.rotation = rotation
  }

  private cachedTexture(key: string, canvas: HTMLCanvasElement, owned: boolean) {
    const existing = this.textures.get(key)
    if (existing) return existing.texture
    const texture = Texture.from(canvas)
    this.textures.set(key, { texture, canvas, owned })
    return texture
  }

  private updateAliens(frame: RaidGpuForegroundFrame) {
    this.visibleEnemies.clear()
    const sx = frame.width / 100
    const sy = frame.height / 100
    for (const alien of frame.enemies) {
      if (alien.hp<=0 || alien.isBoss || alien.isMiniBoss) continue
      const spriteMargin = alien.eliteFighter ? 12 : frame.landscape ? 8 : 5
      if (!raidObjectInView(frame.bounds, alien.x, alien.y, alien.radius + spriteMargin)) continue
      const size = getEnemyCanvasSize(alien, frame.width, frame.landscape) * (frame.width > 1100 ? 0.96 : 1)
        * (frame.chase?.scale(alien) ?? 1)
      this.visibleEnemies.add(alien.id)
      let pair = this.enemyNodes.get(alien.id)
      if (!pair) {
        pair = this.inactiveEnemyNodes.pop()
        if (pair) {
          pair.ship.visible = true
          pair.glow.visible = true
        } else {
          const ship = new Sprite(Texture.WHITE)
          const glow = new Sprite(Texture.WHITE)
          ship.anchor.set(0.5)
          glow.anchor.set(0.5)
          this.alienLayer.addChild(ship)
          this.glowLayer.addChild(glow)
          pair = { ship, glow }
        }
        this.enemyNodes.set(alien.id, pair)
      }
      const key = normalEnemyHullKey(alien.variant)
      const heading = fighterHullHeading(alien.fighterBankVx ?? alien.vx, alien.vy, frame.width, frame.height)
      const warp = gravityWarp(frame.gravityField, alien)
      submitLiveHull({ id: 'enemy:' + alien.id, key,
        x: alien.x*sx, y: alien.y*sy, size, bank: fighterHullBank(alien.fighterBankVx), angle: heading,
        alpha: getRaidFighterOpacity(alien, frame.reducedMotion),
        bossForceField: frame.chase?.fighterField(alien.fighterShield, alien.fighterShieldFlash),
        landscape: Boolean(frame.landscape), warp: warp ?? undefined, hit: Math.min(1, (alien.hitFlash ?? 0) / .16) })
      pair.ship.visible = false
      {
        const hit = Math.min(1, (alien.hitFlash ?? 0) / .16)
        const charge = getRaidFighterCharge(frame.chase?.sources.get(alien) ?? alien)
        const muzzle = Math.min(1, (alien.fighterShotFlash ?? 0) / FIGHTER_FIRE_FLASH)
        const effect = hit ? getRaidCombatFrame(COMBAT_TILE.ionImpact)
          : muzzle ? getRaidCombatFrame(COMBAT_TILE.muzzle) : charge ? getRaidCombatFrame(COMBAT_TILE.charge) : undefined
        if (pair.glow.parent !== this.impacts) this.impacts.addChild(pair.glow)
        pair.glow.visible = Boolean(effect)
        if (effect) {
          const projected = size
          const edge = projected * (hit ? (frame.chase ? .36 : .74) : muzzle ? .76 : .46)
          pair.glow.texture = effect
          pair.glow.blendMode = 'add'
          pair.glow.width = edge
          pair.glow.height = edge
          const gunHeading = fighterGunHeading(alien.fighterShotAngle, heading, frame.width, frame.height)
          pair.glow.position.set(alien.x*sx+Math.sin(gunHeading)*projected*(hit ? .02 : .34),
            alien.y*sy+Math.cos(gunHeading)*projected*(hit ? .02 : .34))
          pair.glow.alpha = hit || muzzle || charge
        }
      }
    }
    this.recycleEnemies()
  }

  private recycleEnemies() {
    for (const [id, pair] of this.enemyNodes) {
      if (this.visibleEnemies.has(id)) continue
      pair.ship.visible = false
      pair.glow.visible = false
      pair.ship.texture = Texture.WHITE
      pair.glow.texture = Texture.WHITE
      if (this.inactiveEnemyNodes.length < 48) this.inactiveEnemyNodes.push(pair)
      else {
        pair.ship.destroy()
        pair.glow.destroy()
      }
      this.enemyNodes.delete(id)
    }
  }

  private acquireShot(frame: RaidGpuForegroundFrame, shot: Shot, id: number, solid = false) {
    this.visibleShots.add(id)
    let node = this.shotNodes.get(id)
    if (!node) {
      node = this.inactiveShotNodes.pop() ?? this.makeProjectileSprite()
      node.bornAt = frame.time
      node.originX = shot.x * frame.width / 100
      node.originY = shot.y * frame.height / 100
      this.shotNodes.set(id, node)
    }
    const layer = solid ? this.solidProjectileLayer : this.projectileLayer
    if (node.parent !== layer) layer.addChild(node)
    node.visible = true
    node.tint = 0xffffff
    if (node.skew.x || node.skew.y) node.skew.set(0)
    return node
  }

  private showCombatShot(frame: RaidGpuForegroundFrame, shot: Shot, id: number, enemy = false, predicted = false) {
    const material = getRaidProjectileMaterial(shot.kind, enemy)
    if (!material) return false
    if (!raidObjectInView(frame.bounds, shot.x, shot.y, shot.radius + 16)) return true
    const node = this.acquireShot(frame, shot, id, material.solid)
    const sx = frame.width / 100
    const sy = frame.height / 100
    const heading = Math.atan2(shot.vy * sy, shot.vx * sx)
    node.texture = getRaidProjectileTexture(material.texture, frame.projectileGlow)
    node.anchor.set(0.5)
    node.position.set(shot.x * sx, shot.y * sy)
    const scale = frame.visualScale * (frame.chase?.scale(shot) ?? 1)
    node.width = material.width * scale
    node.height = material.height * scale
    node.rotation = material.directional ? heading : frame.time * 0.0003 + shot.id
    node.alpha = material.solid ? 1 : 0.94 + Math.sin(frame.time * 0.025 + shot.id) * 0.06
    node.blendMode = material.solid ? 'normal' : 'add'
    // A brief local muzzle flash, never a flash in the middle of a remote
    // projectile's flight when a delayed network snapshot first arrives.
    const age = frame.time - node.bornAt
    const muzzle = getRaidCombatFrame(COMBAT_TILE.muzzle)
    if (!enemy && (!frame.guestView || predicted) && age < 38 && muzzle) {
      this.paintParticle(muzzle, node.originX, node.originY, 25 * frame.visualScale,
        0xffffff, (1 - age / 38) * 0.7, 18 * frame.visualScale, heading)
    }
    return true
  }

  private showShot(frame: RaidGpuForegroundFrame, shot: Shot, id: number, style: ShotStyle) {
    if (!raidObjectInView(frame.bounds, shot.x, shot.y, shot.radius + 16)) return
    const art: CachedCanvasDrawSource | null = style.kind === 'orb'
      ? getCachedProjectileOrbSprite(style.color, style.lengthOrRadius)
      : getCachedProjectileTrailSprite(style.color, style.lengthOrRadius, style.stroke)
    if (!art) return
    const key = [style.kind, style.color, Math.round(style.lengthOrRadius * 2) / 2, Math.round(style.stroke * 2) / 2, Math.round(frame.dpr * 10) / 10].join('|')
    const texture = this.cachedTexture(key, art.canvas, false)
    const node = this.acquireShot(frame, shot, id)
    node.blendMode = 'add'
    node.texture = texture
    node.alpha = 1
    node.anchor.set(art.originX / art.width, art.originY / art.height)
    const scale = frame.chase?.scale(shot) ?? 1
    node.width = art.width*scale
    node.height = art.height*scale
    node.position.set(shot.x * frame.width / 100, shot.y * frame.height / 100)
    node.rotation = style.kind === 'trail' ? Math.atan2(shot.vy, shot.vx) : 0
  }

  private showHomingShot(frame: RaidGpuForegroundFrame, shot: Shot, id: number) {
    if (!raidObjectInView(frame.bounds, shot.x, shot.y, shot.radius + 16)) return
    // Use the SAME missile bitmap as the original advanced Canvas renderer;
    // only transfer positioning and rotation to pooled Pixi GPU sprites.
    const image = getHomingMissileSprite(frame.visualScale)
    if (!image.width || !image.height) return
    const texture = this.cachedTexture('player-homing:' + image.width + ':' + image.height, image, false)
    const node = this.acquireShot(frame, shot, id, true)
    node.visible = true
    node.blendMode = 'normal'
    node.texture = texture
    node.alpha = 1
    node.anchor.set(0.5)
    node.position.set(shot.x * frame.width / 100, shot.y * frame.height / 100)
    const scale = missileVisualScale(shot.kind)*(shot.epyonMini?.62:1)*(frame.chase?.scale(shot) ?? 1)
    node.width = image.width*scale
    node.height = image.height*scale
    node.rotation = Math.atan2(shot.vy*frame.height, shot.vx*frame.width) + Math.PI / 2
  }

  private showSpecialShot(frame: RaidGpuForegroundFrame, shot: Shot, id: number) {
    const spec = getGpuBossProjectileSpec(shot, frame.visualScale * (frame.chase?.scale(shot) ?? 1), frame.width, frame.height, frame.time, this.bossSpec)
    if (!spec) return false
    const illustrated = applyRaidBossArtwork(spec)
    if (spec.kind !== 'beam' && !raidObjectInView(frame.bounds, shot.x, shot.y,
      spec.width * 50 / Math.max(1, frame.width), spec.height * 50 / Math.max(1, frame.height))) return true
    const key = 'boss-bullet:' + spec.kind
    let texture = illustrated ? getRaidProjectileTexture(illustrated, frame.projectileGlow) : this.textures.get(key)?.texture
    if (!texture) {
      const canvas = createGpuBossProjectileCanvas(spec.kind)
      texture = this.cachedTexture(key, canvas, true)
    }
    const node = this.acquireShot(frame, shot, id, Boolean(illustrated && isRaidBossArtSolid(spec.kind)))
    node.visible = true
    node.blendMode = illustrated && isRaidBossArtSolid(spec.kind) ? 'normal' : 'add'
    node.anchor.set(0.5)
    node.texture = texture
    node.position.set(spec.x, spec.y)
    node.width = spec.width
    node.height = spec.height
    node.rotation = spec.rotation
    node.alpha = spec.alpha
    return true
  }

  private showPlayerShot(frame: RaidGpuForegroundFrame, shot: Shot, id: number, predicted = false) {
    if (this.showCombatShot(frame, shot, id, false, predicted)) return
    if (shot.kind === 'homing') this.showHomingShot(frame, shot, id)
    else {
      const style = playerStyle(shot, frame.drawAdvancedShotFx, frame.visualScale)
      if (style) this.showShot(frame, shot, id, style)
    }
  }

  private warpShot(frame: RaidGpuForegroundFrame, shot: Shot, id: number) {
    const warp = gravityWarp(frame.gravityField, shot)
    if (!warp || !this.visibleShots.has(id)) return
    const node = this.shotNodes.get(id)
    if (node) applyPixiGravityWarp(node, warp)
  }

  private updateShots(frame: RaidGpuForegroundFrame) {
    this.visibleShots.clear()
    for (const shot of frame.shots) {
      if (frame.spatialShots?.has(shot)) continue
      const id = shot.id * 3
      this.showPlayerShot(frame, shot, id)
      if (frame.gravityField) this.warpShot(frame, shot, id)
    }
    for (const shot of frame.guestShots) {
      if (frame.spatialShots?.has(shot)) continue
      const id = shot.id * 3 + 1
      this.showPlayerShot(frame, shot, id, true)
      if (frame.gravityField) this.warpShot(frame, shot, id)
    }
    for (const shot of frame.enemyShots) {
      if (isRivalWeapon(shot) || frame.spatialShots?.has(shot) || (frame.chase && shot.kind==='beam' && shot.life!==undefined)) continue
      const id = shot.id * 3 + 2
      if (!this.showSpecialShot(frame, shot, id) && !this.showCombatShot(frame, shot, id, true)) {
        const style = enemyStyle(shot, frame.drawAdvancedShotFx, frame.visualScale)
        if (style) this.showShot(frame, shot, id, style)
      }
      if (frame.gravityField) this.warpShot(frame, shot, id)
    }
    this.recycleShots()
  }

  private recycleShots() {
    for (const [id, sprite] of this.shotNodes) {
      if (this.visibleShots.has(id)) continue
      sprite.visible = false
      sprite.texture = Texture.WHITE
      if (this.inactiveShotNodes.length < 512) this.inactiveShotNodes.push(sprite)
      else sprite.destroy()
      this.shotNodes.delete(id)
    }
  }

  private updateDestruction(frame:RaidGpuForegroundFrame) {
    let count=0
    for(const p of frame.destructionEffects ?? []) {
      if(p.alpha<=.002 || !raidObjectInView(frame.bounds,p.x,p.y,p.width*50/frame.width,p.height*50/frame.height))continue
      const texture=destructionParticleTexture(p)
      if(!texture)continue
      const node=this.destructionNodes[count++]
      if(!node)break
      node.texture=texture;node.visible=true;node.alpha=p.alpha
      // Cool the incandescent particles. Reset pooled sprites for smoke and blasts.
      node.tint=p.kind==='spark'?0xff0000|((255-p.progress*156)<<8)|(255-p.progress*233):0xffffff
      node.blendMode=p.kind==='smoke'?'normal':'add'
      node.position.set(p.x*frame.width/100,p.y*frame.height/100)
      node.width=p.width;node.height=p.height;node.rotation=p.rotation
    }
    this.destructionCount=Math.min(count,this.destructionNodes.length)
    for(let i=this.destructionCount;i<this.destructionNodes.length;i++)this.destructionNodes[i].visible=false
  }

  private updateSmoke(frame: RaidGpuForegroundFrame) {
    const texture=getRaidCombatFrame(COMBAT_TILE.smoke)
    let count=0
    if (texture) for (const puff of frame.missileSmoke ?? []) {
      if (puff.alpha<=.002) continue
      const size=puff.size*frame.visualScale
      if (!raidObjectInView(frame.bounds,puff.x,puff.y,size*50/frame.width,size*50/frame.height)) continue
      const node=this.smokeNodes[count++]
      if (!node) break
      node.texture=texture;node.visible=true;node.alpha=puff.alpha
      node.position.set(puff.x*frame.width/100,puff.y*frame.height/100)
      node.width=size;node.height=size*.8;node.rotation=puff.rotation
    }
    this.smokeCount=Math.min(count,this.smokeNodes.length)
    for (let i=this.smokeCount;i<this.smokeNodes.length;i++) this.smokeNodes[i].visible=false
  }

  private updateParticles(frame: RaidGpuForegroundFrame) {
    // Previously each spark and ring created new tessellated Graphics
    // geometry on every frame. Reuse two small GPU textures and pooled
    // Sprite instances so dozens of particles share just two textures.
    this.ensureParticleTextures()
    this.particleCount = 0
    this.impactCount = 0
    const sx = frame.width / 100
    const sy = frame.height / 100
    if (this.particleRingTexture && frame.drawRipples) {
      for (let i = Math.max(0, frame.ripples.length - frame.maxRipples); i < frame.ripples.length; i++) {
        const ripple = frame.ripples[i]
        const progress = 1 - ripple.life / Math.max(0.001, ripple.maxLife)
        const scale = frame.chase?.effectScale(ripple) ?? 1
        const diameter = explosionDiameter(ripple.size, frame.visualScale, progress) * scale
        if (!raidObjectInView(frame.bounds, ripple.x, ripple.y,
          Math.max(ripple.size * 3, diameter * 50 / frame.width),
          Math.max(ripple.size * 3, diameter * 50 / frame.height))) continue
        const radius = scale * ripple.size * 2.7 * (0.35 + progress * 1.05)
        const tint = this.colorTint(ripple.color)
        const red = (tint >>> 16) & 255
        const green = (tint >>> 8) & 255
        const blue = tint & 255
        const warm = red > green * 0.95 && red > blue * 1.1
        const explosion = warm && ripple.size >= 5 ? getRaidExplosionFrame(impactFrameProgress(progress)) : undefined
        if (!explosion) {
          this.paintParticle(
            this.particleRingTexture, ripple.x * sx, ripple.y * sy, radius * 2,
            ripple.color, Math.max(0, ripple.life / Math.max(0.001, ripple.maxLife)) * 0.42,
          )
          const shock = getRaidCombatFrame(COMBAT_TILE.shock)
          if (shock) {
            this.paintParticle(shock, ripple.x * sx, ripple.y * sy, radius * 2.1,
              ripple.color, (1 - progress) * 0.34, radius * 1.5, ripple.id * 2.399)
          }
        }
        if (explosion) {
          let sprite = this.impactNodes[this.impactCount]
          if (!sprite) {
            sprite = new Sprite(explosion)
            sprite.anchor.set(0.5)
            this.impacts.addChild(sprite)
            this.impactNodes.push(sprite)
          }
          this.impactCount += 1
          sprite.texture = explosion
          sprite.visible = true
          sprite.position.set(ripple.x * sx, ripple.y * sy)
          sprite.width = diameter
          sprite.height = diameter
          sprite.rotation = ripple.id * 2.399
          sprite.alpha = impactAlpha(progress)
        } else {
          const corona = getRaidCombatFrame(COMBAT_TILE.ionImpact)
          if (corona && progress < 0.65) {
            this.paintParticle(corona, ripple.x * sx, ripple.y * sy,
              Math.max(20, ripple.size * 4.5) * frame.visualScale * scale, tint,
              Math.max(0, 1 - progress / 0.65) * 0.65, undefined, ripple.id * 2.399)
          }
        }
      }
    }
    if (this.sparkTexture) {
      const debris = getRaidCombatFrame(COMBAT_TILE.fragment)
      for (let i = Math.max(0, frame.sparks.length - frame.maxSparks); i < frame.sparks.length; i++) {
        const spark = frame.sparks[i]
        if (!raidObjectInView(frame.bounds, spark.x, spark.y, 3)) continue
        const life = Math.max(0, spark.life / Math.max(0.001, spark.maxLife))
        const floor = Math.min(1,frame.chase?.effectScale(spark) ?? 1)
        const fragment = spark.fragment ? debris : undefined
        if (fragment) {
          this.paintParticle(fragment, spark.x * sx, spark.y * sy, Math.max(3*floor, spark.size * 1.7),
            0xffffff, life, Math.max(3*floor, spark.size * 1.3), spark.id + (1 - life) * 4)
        } else {
          const vx=spark.vx*sx, vy=spark.vy*sy
          const length=sparkLength(vx,vy,spark.size,life,frame.reducedMotion,floor)
          const rgb=this.colorTint(spark.color), heat=.56*life*life
          const hot=rgb+(((255-(rgb>>16))*heat)<<16)+(((255-((rgb>>8)&255))*heat)<<8)+(((255-(rgb&255))*heat)|0)
          this.paintParticle(this.sparkTexture, spark.x*sx, spark.y*sy, length, hot, life,
            Math.max(2.6*floor,spark.size*(.62+.36*life)), Math.atan2(vy,vx))
        }
      }
    }
    for (let i = this.particleCount; i < this.particleNodes.length; i++) this.particleNodes[i].visible = false
    for (let i = this.impactCount; i < this.impactNodes.length; i++) this.impactNodes[i].visible = false
  }

  private pruneTextureCache(time: number) {
    if (this.textures.size <= 96) return
    if (time - this.lastTexturePrune < 1000) return
    this.lastTexturePrune = time
    const used = this.usedTextures
    used.clear()
    for (const pair of this.enemyNodes.values()) {
      used.add(pair.ship.texture)
      used.add(pair.glow.texture)
    }
    for (const shot of this.shotNodes.values()) used.add(shot.texture)
    if (this.sparkTexture) used.add(this.sparkTexture)
    if (this.particleRingTexture) used.add(this.particleRingTexture)
    for (const [key, record] of this.textures) {
      if (this.textures.size <= 96) break
      if (used.has(record.texture)) continue
      this.textures.delete(key)
      record.texture.destroy(true)
      if (record.owned) {
        record.canvas.width = 0
        record.canvas.height = 0
      }
    }
  }

  prewarmBoss(kind: 'squid' | 'snake' | 'final' | 'devil' | null, width: number, height: number, time: number) {
    this.bossBodies.prewarm(kind, width, height, time)
  }

  isBossGpuRendered(enemyId: number) { return this.bossBodies.isRendered(enemyId) }

  getStats() {
    const boss = this.bossBodies.getStats()
    return { enemies: this.enemyNodes.size, shots: this.shotNodes.size,
      textures: this.textures.size + getRaidCombatRootTextures().length, particles: this.particleCount + this.impactCount + this.smokeCount + this.destructionCount,
      bossFrames: boss.cachedFrames, bossTextureMB: boss.estimatedTextureMB }
  }

  update(frame: RaidGpuForegroundFrame) {
    if (this.broken || this.destroyed) return false
    try {
      this.bossBodies.update(frame)
      this.updateSmoke(frame)
      this.updateDestruction(frame)
      this.updateParticles(frame)
      this.updateAliens(frame)
      this.updateShots(frame)
      this.pruneTextureCache(frame.time)
      this.root.visible = true
      return true
    } catch (error) {
      console.warn('Raid GPU combat rendering failed; using Canvas combat rendering:', error)
      this.broken = true
      this.root.visible = false
      return false
    }
  }

  resetRun() {
    // IDs restart in a new simulation. Recycle now so no shot can inherit
    // another run's origin, birth time or stale sprite.
    this.visibleEnemies.clear()
    this.visibleShots.clear()
    this.recycleEnemies()
    this.recycleShots()
    this.root.visible = false
  }

  destroy() {
    if (this.destroyed) return
    this.destroyed = true
    this.root.removeChild(this.bossBodies.root)
    this.bossBodies.destroy()
    this.root.destroy({ children: true })
    this.enemyNodes.clear()
    this.shotNodes.clear()
    this.inactiveEnemyNodes.length = 0
    this.inactiveShotNodes.length = 0
    this.smokeNodes.length = 0
    this.destructionNodes.length = 0
    this.particleNodes.length = 0
    this.impactNodes.length = 0
    this.tintCache.clear()
    this.usedTextures.clear()
    this.sparkTexture = null
    this.particleRingTexture = null
    for (const record of this.textures.values()) {
      record.texture.destroy(true)
      if (record.owned) {
        record.canvas.width = 0
        record.canvas.height = 0
      }
    }
    this.textures.clear()
  }
}
