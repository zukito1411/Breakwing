import { getActiveMissionDefinitions, getMissionPeriodKey, isMissionComplete, type MissionId, type ProgressState } from '../../../progression'
import { getReleaseText, type LanguageCode } from '../../../i18n'

// Monday UTC gives every client the same rotation, including across New Year.
export function weeklyBosses(now = Date.now()) {
  const week = Math.floor((now - Date.UTC(2024, 0, 1)) / 604800000)
  return [1 + week % 5, 6 + (week * 3 + 1) % 5, 11 + (week * 2 + 3) % 5]
}

const pinKey = 'breakwing-objective'
export function trackMission(id?: MissionId) {
  try {
    if (id) localStorage.setItem(pinKey, id + '/' + getMissionPeriodKey(id))
    else localStorage.removeItem(pinKey)
    return true
  } catch { return false }
}

export function trackedMission(progress: ProgressState) {
  try {
    const pin = localStorage.getItem(pinKey)
    return pin && getActiveMissionDefinitions(new Date(), progress).find(m =>
      pin === m.id + '/' + getMissionPeriodKey(m.id) && !isMissionComplete(progress, m.id))?.id || undefined
  } catch { return undefined }
}

export function goalText(progress: ProgressState, language: LanguageCode) {
  const id = trackedMission(progress)
  return id && getReleaseText(language).missionsMap[id].desc
}

export const hitTips = {
  shot: ['Enemy fire · Cross the volley sideways.', '敌方火力 · 横移躲避弹幕。', '敵弾 · 横移動で回避。', '적 탄막 · 옆으로 회피하세요.'],
  impact: ['Collision · Leave room to break away.', '撞击 · 留出转向空间。', '衝突 · 離脱する隙間を確保。', '충돌 · 이탈할 공간을 확보하세요.'],
  beam: ['Boss attack · Leave the marked lane.', '首领攻击 · 离开警告区域。', 'ボス攻撃 · 予告範囲から離脱。', '보스 공격 · 경고 구역에서 벗어나세요.'],
  debris: ['Debris · Steer through the gap.', '碎片 · 从空隙中穿过。', '破片 · 隙間を抜けよう。', '잔해 · 틈 사이로 통과하세요.'],
  storm: ['Storm · Move clear of the warning strip.', '风暴 · 远离警示带。', '嵐 · 警告帯から離れよう。', '폭풍 · 경고선에서 벗어나세요.'],
}

export function hitTip(source: keyof typeof hitTips, language: LanguageCode) {
  return hitTips[source][{en:0, zh:1, ja:2, ko:3}[language]]
}
