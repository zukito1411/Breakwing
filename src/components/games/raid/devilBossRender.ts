import { DEVIL_BITE } from './bossTactics'
import { bossChargeProgress } from './bossWarnings'
import type { DevilBite } from './devilHull'
import { drawCanvasSpriteContain, getDevilBossCanvasSprite, RAID_DEVIL_BOSS_ATTACK_FILTER, RAID_DEVIL_BOSS_BASE_FILTER } from './assets'
import { getBossForceFieldStrength } from './bossDamageFx'
import { prefersRaidReducedMotion } from './commandBossRender'
import { drawShipProtection } from './shipProtection'
import { getDevilBossChargeDuration, getDevilBossRedFilter } from './bossAttacks'
import type { DevilBossPose, Enemy } from './types'
import { clamp } from './utils'
import { getBossDefeatFade } from './enemyRender'
import { easeOutCubic } from './stageBossRender'

export function getDevilBossPose(enemy: Enemy, time: number): DevilBossPose {
  if (enemy.hp <= 0) return 'rage'
  const hpRatio = enemy.hp / Math.max(1, enemy.maxHp)
  if ((enemy.beamVolleyRecovery ?? 0) > 0) return 'attack'
  if (enemy.chargeTimer > 0) {
    if (enemy.chargeTimer > 0.55) return 'rage'
    return 'attack'
  }
  if ((enemy.devilNormalAttackTimer ?? 0) > 0) return 'attack2'
  if (hpRatio <= 0.32) {
    const rageCycle = ((time / 1000) + enemy.phase * 0.53) % 2.6
    if (rageCycle < 1.25) return 'rage'
  } else if (hpRatio <= 0.62) {
    const rageCycle = ((time / 1000) + enemy.phase * 0.53) % 4.2
    if (rageCycle < 0.95) return 'rage'
  } else if (hpRatio <= 0.78) {
    const rageCycle = ((time / 1000) + enemy.phase * 0.37) % 6
    if (rageCycle < 0.55) return 'rage'
  }
  const idleCycle = ((time / 1000) + enemy.phase * 0.37) % 3.4
  return idleCycle > 1.7 ? 'idle2' : 'idle'
}

// Use the simulation clock for the entire strike. No frame-rate dependent
// chasing or easing past impact. The last part of recovery returns to idle.
export function devilBitePose(enemy:Enemy,dx:number,dy:number):DevilBite | undefined {
  const recovery=enemy.beamVolleyRecovery ?? 0
  if (enemy.hp<=0 || enemy.devilBiteHead===undefined || (enemy.chargeTimer<=0 && recovery<=0)) return
  const warm=enemy.chargeTimer>0
  const t=warm ? bossChargeProgress(enemy,getDevilBossChargeDuration('diagonal'))
    : clamp(recovery/DEVIL_BITE.recovery,0,1)
  const f=warm ? clamp((t-.36)/.64,0,1) : clamp(t*1.16,0,1)
  const reach=f*f*(3-2*f)
  const gape=warm ? clamp(t*2.5,0,1)*clamp((1-t)*8,0,1) : 0
  const coil=warm ? Math.sin(Math.PI*clamp(t/.65,0,1)) : 0
  return {slot:enemy.devilBiteHead,reach,gape,coil,dx,dy}
}

// A connected neck keeps the bite visible while the live hull is loading
// and on Canvas/Pixi fallback devices. Only this local drawing context has
// already been counter-rotated, so convert playfield offsets here.
export function drawDevilBiteFallback(ctx:CanvasRenderingContext2D,bite:DevilBite,size:number,time:number,sideways=false) {
  const side=bite.slot%2 ? 1 : -1
  const wave=prefersRaidReducedMotion()?0:Math.sin(time*.008+bite.slot)*size*.06
  const x=side*size*.18, y=size*.31
  const dx=sideways ? -bite.dy : bite.dx, dy=sideways ? bite.dx : bite.dy
  const endX=x+(dx-x)*bite.reach, endY=y+(dy-y)*bite.reach
  const r=Math.max(7,size*(.033+.02*bite.reach))
  ctx.save()
  ctx.lineCap='round'
  ctx.beginPath()
  ctx.moveTo(x*.3,y)
  ctx.bezierCurveTo(x*2,y+wave,endX+wave,endY-r*4,endX,endY)
  ctx.strokeStyle='#0b1921'; ctx.lineWidth=r*1.22; ctx.stroke()
  ctx.strokeStyle='#468364'; ctx.lineWidth=r*.93; ctx.stroke()
  ctx.setLineDash([2,4]); ctx.lineWidth=r*.83; ctx.strokeStyle='#254440'; ctx.stroke()
  ctx.translate(endX,endY)
  ctx.rotate(Math.atan2(endY-y,endX-x)-Math.PI/2)
  ctx.fillStyle='#295345'; ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill()
  ctx.fillStyle='#411124';ctx.fillRect(-r*.7,0,1.4*r,r*(.24+bite.gape*.8))
  for(const sign of [-1,1]){
    ctx.fillStyle='#bcff61';ctx.fillRect(sign*r*.44-r*.22,-r*.43,r*.44,r*.22)
    ctx.fillStyle='#fff8d6';ctx.beginPath();ctx.moveTo(sign*r*.76,0);ctx.lineTo(sign*r*.4,0)
    ctx.lineTo(sign*r*.46,r*.75);ctx.fill()
  }
  ctx.restore()
}

export function getDevilGpuPoseMotion(time: number, phase: number, size: number) {
  return {
    pulse: .985 + Math.sin(time / 880 + phase) * .016,
    drift: Math.sin(time / 690 + phase) * size * .006,
    tilt: Math.sin(time / 1080 + phase) * .012,
  }
}

export function drawDevilGundamBoss(ctx: CanvasRenderingContext2D, enemy: Enemy, size: number, time: number, gpuBodyReady = false, landscape = false) {
  const pose = getDevilBossPose(enemy, time)
  if (enemy.devilVisualPose !== pose) {
    enemy.devilVisualPose = pose
    enemy.devilPoseChangedAt = time
  }
  const hpRatio = enemy.hp / Math.max(1, enemy.maxHp)
  const attackActive = (enemy.beamVolleyRecovery ?? 0) > 0 || (enemy.devilNormalAttackTimer ?? 0) > 0
  const redBlend = enemy.hp <= 0
    ? 1
    : pose === 'rage' && hpRatio <= 0.36
      ? clamp(0.48 + ((0.36 - hpRatio) / 0.36) * 0.52, 0.48, 1)
      : 0
  const redStep = Math.round(redBlend * 4) / 4
  const sprite = getDevilBossCanvasSprite(pose)
  const defeatedFade = enemy.hp <= 0
    ? getBossDefeatFade(enemy)
    : 1
  const defeatedProgress = 1 - defeatedFade
  const transitionAge = time - (enemy.devilPoseChangedAt ?? time)
  const transitionProgress = easeOutCubic(transitionAge / 190)
  const transitionPush = 1 - transitionProgress
  const poseSettleScale = (1 + transitionPush * (pose === 'rage' ? 0.018 : pose === 'attack' || pose === 'attack2' ? 0.026 : 0.012)) * (1 + defeatedProgress * 0.045)
  const poseSettleY = transitionPush * size * (pose === 'attack' || pose === 'attack2' ? 0.014 : pose === 'rage' ? -0.008 : 0.006) + defeatedProgress * size * 0.035
  const pulse = (0.98 + Math.sin(time / 1100 + enemy.phase) * 0.018) * poseSettleScale
  const filter = redStep > 0
    ? getDevilBossRedFilter(redStep)
    : pose === 'rage' || enemy.chargeTimer > 0 || attackActive
      ? RAID_DEVIL_BOSS_ATTACK_FILTER
    : RAID_DEVIL_BOSS_BASE_FILTER

  if (!gpuBodyReady) {
    drawCanvasSpriteContain(
      ctx,
      sprite,
      0,
      size * 0.28 + poseSettleY,
      size,
      filter,
      defeatedFade,
      0,
      pulse,
      '#ef4444',
    )
  }

  const strength = getBossForceFieldStrength(enemy)
  if (!strength) return
  const motion = gpuBodyReady ? getDevilGpuPoseMotion(time, enemy.phase, size) : undefined
  const fieldScale = motion?.pulse ?? pulse
  ctx.save()
  ctx.globalAlpha *= strength
  ctx.translate(motion && landscape ? -motion.drift : 0, motion ? (landscape ? 0 : motion.drift) : poseSettleY)
  if (motion) ctx.rotate(motion.tilt)
  drawShipProtection(ctx, 0, size * .28 * (motion?.pulse ?? 1), size * fieldScale, time, 1, 0,
    { sprite, contain: true }, prefersRaidReducedMotion(), 0)
  ctx.restore()
}
