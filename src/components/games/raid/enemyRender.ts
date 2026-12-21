import { rivalReborns } from './reborns'
import { RIVAL_FLIGHT_SECONDS } from './rivals'
import { drawRivalPlate, rivalPods } from './rivalRender'
import { devilFrame } from './devilFraming'
import type { ChaseView } from './chaseView'
import { getBossForceFieldStrength } from './bossDamageFx'
import { authoredDefeatAlpha } from './destructionProfile'
import type { EnemyBankMotion } from './enemyBanking'
import { enemyHullKey } from './enemyHulls'
import { fighterGunHeading, fighterHullBank, fighterHullHeading } from './fighterHulls'
import { drawLiveHull } from './liveHullBridge'
import { BOSS_FX, COMBAT_TILE, drawBossFx, drawRaidCombatTexture, getRaidCombatFrame } from './combatArt'
import { FIGHTER_FIRE_FLASH, getRaidFighterCharge, getRaidFighterOpacity } from './stageEncounters'
import { drawCommandBossEnergy, drawCommandBossHealthBar, drawCommandBossTelegraph, drawCommandPhaseAfterimages, getCommandBossHullOpacity, prefersRaidReducedMotion } from './commandBossRender'
import { sampleCommandBossCloak } from './commandBoss'
import { coreOpen } from './structuralDamage'
import { drawGenericBossShip } from './genericBossRender'
import { getEnemyCanvasSize } from './assets'
import { DEG, STAGE_CLEAR_SECONDS } from './constants'
import type { BossKind, Enemy, MirageBossKind } from './types'
import { clamp } from './utils'
import { drawCachedBossBar } from './bossHudRender'
import { devilBitePose, drawDevilBiteFallback, drawDevilGundamBoss, getDevilBossPose } from './devilBossRender'
import { drawSnakeVenomTelegraph } from './snakeBossRender'
import { specialBossHullKey } from './specialBossCatalog'
import { ORGANIC_BOSS_VIEW_YAW } from './raidView'
import { getStageBossIntroProgress } from './stageBossRender'

// Kept as lifecycle hooks for the runtime; enemy bodies no longer allocate Canvas rasters.
export function pruneNormalEnemyRasters(_activeEnemies: readonly Enemy[], _maxRetire = 8) {}
export function clearNormalEnemyRasters() {}

export function getBossDefeatFade(enemy: Enemy) {
  if (enemy.hp > 0) return 1
  const remaining=enemy.defeatTimer ?? enemy.devilDefeatedTimer ?? STAGE_CLEAR_SECONDS
  return authoredDefeatAlpha(enemy.defeatStyle,enemy.defeatFinale,STAGE_CLEAR_SECONDS-remaining,clamp(remaining/STAGE_CLEAR_SECONDS,0,1))
}

// Top-down fallback for unlocated damage. The chase view already shows the
// lit hull and the actual impact, so a second flash at center is misleading.
function drawBossResidualHit(ctx: CanvasRenderingContext2D, enemy: Enemy, size: number) {
  if (enemy.bossImpactTime || !enemy.hitFlash) return
  const alpha = Math.min(.66, enemy.hitFlash * 2.8)
  drawBossFx(ctx, BOSS_FX.impact, 0, 0, size * .22, size * .21, alpha, 0, true)
}

// Two narrow integrity rails hug the existing HP frame. The center diamond
// turns amber when precision hits on the keel deal bonus damage.
function drawBossBanks(ctx: CanvasRenderingContext2D, enemy: Enemy, x: number, y: number,
  size: number, command: boolean) {
  if (!enemy.isBoss || enemy.bossKind === 'devil' || enemy.hp <= 0 || enemy.shieldTime > 0 || enemy.y < 15) return
  const span = Math.min(62,size*.39)
  const top = y + size*.5 + (command ? 12 : enemy.bossKind === 'final' ? 20 : 16)
  const width = size*(command ? .9 : enemy.bossKind === 'final' ? 1.28 : 1.12)
  const heads = enemy.bossArtStage === 11
  const open = coreOpen(enemy)
  ctx.save()
  // Draw on top of the frame border, clear of the title and phase ticks.
  ctx.translate(x, top + (command ? -5 : enemy.bossKind === 'final' ? 21 : 18))
  for (let side=-1;side<=1;side++) {
    if (!heads && !side) continue
    const loss = (side<0 ? enemy.portLoss : side>0 ? enemy.starboardLoss : enemy.keelLoss) ?? 0
    const length = Math.min(span,width*(heads?.28:.4))
    const left = side ? side*(width*.5-length*.5)-length*.5 : -length*.5
    ctx.fillStyle='#08121f'
    ctx.fillRect(left-1,-2.5,length+2,5)
    ctx.fillStyle=loss>=1 ? '#82382a' : '#334255'
    ctx.fillRect(left,-1.5,length,3)
    ctx.fillStyle=loss>.65 ? '#ffb75a' : '#a8dded'
    const remaining=length*(1-loss)
    ctx.fillRect(left+(side<0?length-remaining:0),-1.5,remaining,3)
    if (loss>=1) {
      ctx.fillStyle='#ff7848'
      ctx.fillRect(left+length*.5-2,-1.5,4,3)
    }
  }
  if (!heads || open) {
    ctx.rotate(Math.PI/4)
    ctx.fillStyle='#071320'
    ctx.fillRect(-3.5,-3.5,7,7)
    ctx.fillStyle=open ? '#ffd067' : '#536475'
    ctx.fillRect(-2.4,-2.4,4.8,4.8)
  }
  ctx.restore()
}

function drawRaidEnemyHealthBar(
  ctx: CanvasRenderingContext2D, enemy: Enemy, x: number, y: number, size: number,
  viewportWidth: number, viewportHeight: number, landscape: boolean, command = false, chase?: ChaseView,
) {
  const draw = command ? drawCommandBossHealthBar : drawCachedBossBar
  if (chase && enemy.isBoss) return // Drawn once in the flight HUD.
  if (!landscape) {
    const barY = y+(enemy.bossKind==='snake'?size*.1:0)
    draw(ctx, enemy, x, barY, size)
    drawBossBanks(ctx, enemy, x, barY, size, command)
    return
  }
  // Keep the existing boss-bar artwork upright and contained on short screens.
  const barSize = Math.min(size, viewportWidth * .32)
  const margin = barSize * .9 + 12
  const screenX = clamp(viewportHeight - y, margin, viewportHeight - margin)
  const snake=enemy.bossKind==='snake'
  const barTop = clamp(x + size * (snake ? .62 : enemy.bossKind === 'devil' ? .6 : .4), 90, viewportWidth - (snake ? 32 : 40))
  const offset = command ? 12 : enemy.bossKind === 'devil' ? 30 : enemy.bossKind === 'final' ? 20
    : enemy.bossKind === 'snake' || enemy.bossKind === 'squid' || enemy.bossKind === 'super' ? 16 : 12
  ctx.save()
  ctx.translate(0, viewportHeight)
  ctx.rotate(-Math.PI / 2)
  draw(ctx, enemy, screenX, barTop - barSize * .5 - offset, barSize)
  drawBossBanks(ctx, enemy, screenX, barTop - barSize * .5 - offset, barSize, command)
  ctx.restore()
}

export function drawRaidEliteFighterBar(
  ctx: CanvasRenderingContext2D, enemy: Enemy, x: number, y: number, size: number,
  viewportWidth: number, viewportHeight: number, landscape: boolean,
) {
  ctx.save()
  ctx.globalAlpha *= getRaidFighterOpacity(enemy, prefersRaidReducedMotion())
  drawRaidEnemyHealthBar(ctx, enemy, x, y, size * .82, viewportWidth, viewportHeight, landscape)
  ctx.restore()
}

export function drawRaidEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  toX: (value: number) => number,
  toY: (value: number) => number,
  viewportWidth: number,
  time: number,
  _normalEnemyFilter: string,
  _dpr = 1,
  skipGpuStageBossBody = false,
  landscape = false,
  paused = false,
  captured = false,
  chase?: ChaseView,
  shipSize = 1.2,
) {
  const x = toX(enemy.x)
  const y = toY(enemy.y)
  const baseSize = getEnemyCanvasSize(enemy, viewportWidth, landscape) * (viewportWidth > 1100 ? 0.96 : 1)
  const size = chase ? chase.hullSize(enemy,baseSize,toY(100)) : baseSize
  const source = chase?.sources.get(enemy) ?? enemy

  const bossForceField = enemy.isBoss || enemy.isMiniBoss ? getBossForceFieldStrength(source) : 0
  const enemyBank: EnemyBankMotion | undefined = (enemy.isBoss || enemy.isMiniBoss)
    ? { x: enemy.x, y: enemy.y, time, paused: paused || enemy.hp <= 0,
      kind: enemy.isMiniBoss ? 'elite' : enemy.bossKind === 'squid' || enemy.bossKind === 'snake' || enemy.bossKind === 'devil' ? 'organic'
        : enemy.bossKind === 'final' ? 'mothership' : 'capital' }
    : undefined

  if (enemy.isBoss) {
    const defeatFade = getBossDefeatFade(enemy)
    const floatScale = 1 + Math.sin(time / 1100) * 0.03
    const rotation = Math.sin(time / 1100) * 0.5 * DEG
    const displayBossKind: BossKind | MirageBossKind | null = enemy.bossKind === 'final' && (enemy.mirageTimer ?? 0) > 0 && enemy.mirageKind
      ? enemy.mirageKind
      : enemy.bossKind
    if (displayBossKind === 'devil') {
      const height = toY(100)
      const sideways = landscape && !chase
      const frame = devilFrame(source,viewportWidth,height,landscape,chase,shipSize,true)
      ctx.save()
      ctx.translate(x+frame.dx, y+frame.dy)
      if (sideways) ctx.rotate(-Math.PI / 2)
      let bite
      if (!captured && source.chargePattern==='diagonal') {
        const rail=chase?.flight.enabled ? chase.rail : source.chargeTargetY ?? source.y
        const dx=toX(chase ? chase.xAt(source.chargeLane,rail) : source.chargeLane)-x
        const dy=toY(chase ? chase.yAt(rail,chase.flight.attackLift(source)) : rail)-y
        // Three casts its ray in playfield coordinates, before the landscape
        // display turn. Only the offset of the upright body changes axes.
        bite=devilBitePose(source,dx-frame.dx,dy-frame.dy)
      }
      // Keep damage feedback at the point of contact. A hull hit value
      // adds white emission to every panel of this single articulated mesh.
      const live = !skipGpuStageBossBody && drawLiveHull(ctx,enemyHullKey(enemy)!,0,0,
        frame.size,0,defeatFade,landscape,'enemy:'+enemy.id,{
        bossForceField, enemyBank,
        devilPose:{pose:getDevilBossPose(enemy,time),time,phase:enemy.phase,paused,bite,
          riderScale:frame.riderScale,spread:frame.spread,
          rage:clamp((.62-enemy.hp/Math.max(1,enemy.maxHp))/.5,0,1),defeat:1-defeatFade},
      })
      ctx.restore()
      const body = live ? frame : devilFrame(source,viewportWidth,height,landscape,chase,shipSize,false)
      if (!live) {
        ctx.save()
        ctx.translate(x+body.dx, y+body.dy)
        if (sideways) ctx.rotate(-Math.PI / 2)
        drawDevilGundamBoss(ctx,enemy,body.size,time,skipGpuStageBossBody,landscape)
        if (bite) drawDevilBiteFallback(ctx,{...bite,dx:bite.dx+frame.dx-body.dx,dy:bite.dy+frame.dy-body.dy},body.size,time,sideways)
        ctx.restore()
      }
      if (enemy.hp > 0 && !chase) {
        // Keep the HUD inside the playfield even when the wings overscan it.
        const barSize = sideways ? body.size : Math.min(540,viewportWidth*.91)
        const barY = sideways ? y+body.dy : y+body.dy+body.size*.35+10-barSize*.5
        drawRaidEnemyHealthBar(ctx,enemy,x,barY,barSize,viewportWidth,height,landscape)
      }
      return
    }
    if (displayBossKind === 'squid' || displayBossKind === 'snake' || displayBossKind === 'final') {
      const introProgress = getStageBossIntroProgress(source, displayBossKind)
      const introScale = 0.74 + introProgress * 0.26
      ctx.save()
      ctx.translate(x, y)
      ctx.globalAlpha *= defeatFade
      // Counter the rotated playfield so the organic boss is upright on screen.
      if (landscape && (displayBossKind === 'squid' || displayBossKind === 'snake')) ctx.rotate(-Math.PI / 2)
      ctx.rotate(displayBossKind === 'snake' ? 0 : rotation * 0.45)
      ctx.globalAlpha *= 0.58 + introProgress * 0.42
      // Fit the hood and complete coils into the same boss envelope. This is
      // presentation scale; simulation hit tests and committed lanes stay native.
      const bodyScale=floatScale*introScale*(displayBossKind==='snake' ? .8 : 1)
      ctx.scale(bodyScale,bodyScale)
      const key=specialBossHullKey(displayBossKind)!
      const organic=displayBossKind!=='final'
      if (enemyBank) enemyBank.kind = organic ? 'organic' : 'mothership'
      const reduced=prefersRaidReducedMotion()
      const bite=displayBossKind==='snake'&&enemy.chargePattern==='cross'
        &&(enemy.chargeTimer>0||(enemy.beamVolleyRecovery??0)>0)
      const whip=displayBossKind==='squid'&&enemy.chargeTimer>0&&enemy.chargePattern!=='rotate'
      const chargeWarm=clamp(1-enemy.chargeTimer/(bite?1.08:.9),0,1)
      const attack=bite&&enemy.chargeTimer<=0
        ?clamp((enemy.beamVolleyRecovery??0)/.42,0,1):bite||whip?chargeWarm:0
      // Targets use the body's upright local plane. Undo the landscape yaw
      // foreshortening so a 3D extension reaches the authoritative lane.
      const dx=toX(enemy.chargeLane)-x,dy=toY(enemy.chargeTargetY??enemy.y+34)-y
      const localX=(landscape?-dy:dx)/(size*bodyScale)
      const localY=(landscape?-dx:-dy)/(size*bodyScale)
      const rage=clamp((.55-enemy.hp/Math.max(1,enemy.maxHp))/.55,0,1)
      drawLiveHull(ctx,key,0,0,size,0,1,landscape,'enemy:'+enemy.id,{
        hit:Math.min(1,(enemy.hitFlash??0)/.18), enemyBank, bossForceField,
        wear: enemy, exposed: coreOpen(enemy),
        recoil: enemy.chargeTimer > 0 ? Math.max(0,1-enemy.chargeTimer) : 0,
        spin:organic||reduced?0:time/1000*(.055+rage*.018),
        bossPose:organic?{seconds:time/1000,attack:chase && bite ? attack*attack*(3-2*attack) : attack,
          portGone:enemy.bossKind!=='final' && enemy.portLoss===1,
          starboardGone:enemy.bossKind!=='final' && enemy.starboardLoss===1,targetX:localX/(landscape?Math.cos(ORGANIC_BOSS_VIEW_YAW):1),
          targetY:localY,motion:reduced?0:1}:undefined,
      })
      if (!chase) drawBossResidualHit(ctx, enemy, size)
      ctx.restore()
      if (enemy.hp > 0) {
        if (!chase && displayBossKind === 'squid' && enemy.chargeTimer > 0 && enemy.chargePattern !== 'rotate') {
          // Keep the actual target warning; the whip itself is a lit 3D limb.
          drawBossFx(ctx,BOSS_FX.precision,toX(enemy.chargeLane),toY(enemy.chargeTargetY??enemy.y+34),
            size*.24,size*.17,.7,0,true)
        }
        if (!chase && displayBossKind === 'snake' && (enemy.chargeTimer > 0 || (enemy.chargePattern === 'cross' && (enemy.beamVolleyRecovery ?? 0) > 0))) {
          drawSnakeVenomTelegraph(ctx,enemy,toX,toY,size,time,landscape,true)
        }
        drawRaidEnemyHealthBar(ctx, enemy, x, y, size, viewportWidth, toY(100), landscape, false, chase)
      }
      return
    }
    if (!chase) drawCommandBossTelegraph(ctx, enemy, toX, toY, viewportWidth)
    const reducedMotion = prefersRaidReducedMotion()
    const recoil = !reducedMotion && enemy.bossImpact?.kind === 'heavy' ? (enemy.bossImpactTime ?? 0) * size * .12 : 0
    const drift = enemy.hp <= 0 && !reducedMotion ? (1 - defeatFade) * (enemy.id % 2 ? -.18 : .18) : 0
    const hullOpacity = getCommandBossHullOpacity(enemy)
    if (enemy.bossManeuver === 'phaseShift') {
      drawCommandPhaseAfterimages(source, (ghostX, alpha, index) => {
        drawGenericBossShip(ctx, enemy, toX(chase ? chase.xAt(ghostX,source.y) : ghostX), y, size, rotation, floatScale, alpha, landscape, undefined,
          'fx:command-phase:' + enemy.id + ':' + index)
      })
    }
    drawGenericBossShip(ctx, enemy, x, y - recoil, size, rotation + drift, floatScale, defeatFade * hullOpacity, landscape, enemyBank, undefined, bossForceField)
    drawCommandBossEnergy(ctx, enemy, toX, toY, size, chase)
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha *= defeatFade
    if (!chase) drawBossResidualHit(ctx, enemy, size)
    ctx.restore()
    if (enemy.hp > 0 && sampleCommandBossCloak(enemy) < .8) {
      ctx.save()
      ctx.globalAlpha *= hullOpacity
      drawRaidEnemyHealthBar(ctx, enemy, x, y, size, viewportWidth, toY(100), landscape, true, chase)
      ctx.restore()
    }
    return
  }

  if (enemy.rival) {
    const roll = Math.max(-1, Math.min(1, (enemy.fighterBankVx ?? 0) / 55))
    const mark = enemy.rivalStrike
    const swing = mark?.weapon === 'melee' && mark.age >= mark.warning - .31
    const progress = swing ? clamp((mark.age - mark.warning + .31) / .59, 0, 1) : 0
    const exit = (enemy.rivalExit?.age ?? 0) / RIVAL_FLIGHT_SECONDS
    const turn = clamp(exit * 3, 0, 1)
    const boost = clamp((exit - .19) / .81, 0, 1)
    const span = (chase && swing ? Math.min(size * 1.16, toY(100) * .36) : size * 1.16)
      * (1 - boost * boost * (chase ? .9 : .35))
    const buster = mark?.weapon === 'buster' ? clamp(Math.min(mark.age / .55, (mark.warning + .46 - mark.age) / .28), 0, 1) : 0
    drawLiveHull(ctx, enemy.rival, x, y, span, roll * .13, clamp((1 - exit) * 6, 0, 1), landscape, 'enemy:' + enemy.id, {
      strike: swing ? { side: mark.side, progress,
        move: enemy.rival === 'godGundam' ? ['punch', 'uppercut', 'kick'][mark.index]
          : enemy.rival === 'infiniteJustice' ? ['attack', 'attack', 'kick'][mark.index]
          : ['katana1', 'katana2', 'shadowAttack'][mark.index] } : undefined,
      // The host already moves Justice through the target. A negative target
      // ID samples the playable saber/kick joints without a second lunge.
      reborns: enemy.rival==='reborns' ? rivalReborns(source) : undefined,
      raiserTransAm:enemy.rival==='ooRaiser' && (swing || enemy.hp<enemy.maxHp*.4),
      duel: swing && (enemy.rival === 'infiniteJustice' || enemy.rival==='ooRaiser') ? { cooldown: 0, next: 0,
        cut: { id: -1, x: mark.x, y: mark.y, lift: mark.lift ?? 0, move: mark.index,
          age: progress * .365, burst: false, hits: 0, power: 1 } } : undefined,
      epyon: enemy.rivalEpyon, wingBrace: buster, wingDrive: buster > .6,
      dragoons: enemy.rival==='strikeFreedom' && mark?.weapon === 'dragoons' ? rivalPods(source, mark) : undefined,
      rival: true, rivalTurn: turn * turn * (3 - 2 * turn), engineBoost: boost,
      hit: Math.min(1, (enemy.hitFlash ?? 0) / .14), bossForceField,
      thrust: .68 + .32 * Math.abs(roll) + boost, climb: clamp(-enemy.vy / 35, -1, 1),
      attack: (enemy.fighterShotFlash ?? 0) / .16,
    })
    if (!captured && !swing) drawRivalPlate(ctx, enemy, x, y, span, viewportWidth, toY(100), landscape)
    return
  }
  if (enemy.isMiniBoss) {
    const floatScale = 1 + Math.sin(time / 760 + enemy.phase) * 0.035
    const rotation = Math.sin(time / 900 + enemy.phase) * 1.4 * DEG
    const key = enemyHullKey(enemy)
    if (key) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rotation)
      drawLiveHull(ctx, key, 0, 0, size * floatScale, 0, 1, landscape, 'enemy:' + enemy.id,
        { hit: Math.min(1, (enemy.hitFlash ?? 0) / .14), enemyBank, bossForceField })
      ctx.restore()
    }
    ctx.save()
    ctx.translate(x, y)
    if (!chase) drawBossResidualHit(ctx, enemy, size)
    ctx.restore()
    if (!captured) drawRaidEnemyHealthBar(ctx, enemy, x, y, size * .82, viewportWidth, toY(100), landscape)
    return
  }

  const key = enemyHullKey(enemy)
  const heading = fighterHullHeading(enemy.fighterBankVx ?? enemy.vx, enemy.vy, viewportWidth, toY(100))
  const bank = fighterHullBank(enemy.fighterBankVx)
  if (key) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-heading)
    const opacity = enemy.fighterDefenseAge === undefined ? 1 : getRaidFighterOpacity(enemy, prefersRaidReducedMotion())
    drawLiveHull(ctx, key, 0, 0, size, bank, opacity, landscape, 'enemy:' + enemy.id,
      { hit: Math.min(1, (enemy.hitFlash ?? 0) / .16), bossForceField: chase?.fighterField(enemy.fighterShield, enemy.fighterShieldFlash) })
    ctx.restore()
  }
  const projected = size
  const hit = Math.min(1, (enemy.hitFlash ?? 0) / .16)
  const charge = getRaidFighterCharge(source)
  const muzzle = Math.min(1, (enemy.fighterShotFlash ?? 0) / FIGHTER_FIRE_FLASH)
  const texture = hit ? getRaidCombatFrame(COMBAT_TILE.ionImpact)
    : muzzle ? getRaidCombatFrame(COMBAT_TILE.muzzle) : charge ? getRaidCombatFrame(COMBAT_TILE.charge) : undefined
  if (texture) {
    const edge = projected * (hit ? (chase ? .36 : .74) : muzzle ? .76 : .46)
    const gunHeading = fighterGunHeading(enemy.fighterShotAngle, heading, viewportWidth, toY(100))
    drawRaidCombatTexture(ctx, texture, x+Math.sin(gunHeading)*projected*(hit ? .02 : .34),
      y+Math.cos(gunHeading)*projected*(hit ? .02 : .34), edge, edge, 0, true, hit || muzzle || charge)
  }
  if (enemy.eliteFighter && !captured) drawRaidEliteFighterBar(ctx, enemy, x, y, projected, viewportWidth, toY(100), landscape)
}
