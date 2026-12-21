import { getLanguageText, getRaidText, type LanguageCode } from '../../../i18n'
import type { CoreLanderModel } from '../../../progression'
import { flightSchoolText } from './flightSchoolText'

export const guideText = {
  en: { trial: 'Test flight', practice: 'Practice only · No rewards', try: 'Try', replay: 'Fly again', done: 'Flight complete', record: 'Model record', spinner: 'Preparing flight…', summary: 'Movement, aim, dodge, shield and special', change: 'Change loadout', track: 'Track', tracked: 'Tracking', drill: 'Boss practice', pending: 'Sync pending', striker: 'Three slashes, three whip strikes, then six alternating hits. Dragon Mode fires lasers and missiles.', ninja: 'Explosive kunai and close attacks. Shadow clones appear at low hull.', rifle: 'Rapid-fire twin lasers.' },
  zh: { trial: '试飞', practice: '仅供练习 · 无奖励', try: '试用', replay: '再次出击', done: '试飞结束', record: '机体记录', spinner: '正在准备…', summary: '移动、瞄准、闪避、护盾和特殊技能', change: '更换机体', track: '追踪', tracked: '追踪中', drill: '首领练习', pending: '等待同步', striker: '三次斩击、三次鞭击，再交替攻击六次。龙形态发射激光和导弹。', ninja: '爆炸苦无和近身攻击。低耐久时出现影分身。', rifle: '双激光速射。' },
  ja: { trial: '試験飛行', practice: '練習用・報酬なし', try: '体験', replay: '再出撃', done: '飛行終了', record: '機体記録', spinner: '準備中…', summary: '移動・照準・回避・シールド・必殺技', change: '機体変更', track: '追跡', tracked: '追跡中', drill: 'ボス練習', pending: '同期待ち', striker: '斬撃3回、ムチ3回、交互に6回攻撃。ドラゴン形態はレーザーとミサイル。', ninja: '爆発クナイと近接攻撃。耐久力低下で影分身が出現。', rifle: 'ツインレーザーを連射。' },
  ko: { trial: '시험 비행', practice: '연습 전용 · 보상 없음', try: '체험', replay: '다시 출격', done: '비행 완료', record: '기체 기록', spinner: '준비 중…', summary: '이동, 조준, 회피, 방어막 및 특수기', change: '기체 변경', track: '추적', tracked: '추적 중', drill: '보스 연습', pending: '동기화 대기', striker: '검 3회, 채찍 3회 후 6회 교차 공격. 드래곤 모드는 레이저와 미사일 발사.', ninja: '폭발 쿠나이와 근접 공격. 내구도가 낮으면 분신 등장.', rifle: '트윈 레이저 연사.' },
}

const rebornsGuide: Record<LanguageCode,[string,string,string,string,string]> = {
  en:['GN Buster Rifle, saber and Fin Fangs','Cannon','Reverse into armored artillery mode. Tap again to return.','TRANS-AM','Deploy all twelve Fangs and finish with a rifle beam.'],
  zh:['GN破坏步枪、光束军刀与浮游炮','加农','切换至重炮形态，再次点击复原。','TRANS-AM','释放十二枚浮游炮，最后发射步枪光束。'],
  ja:['GNバスターライフル、サーベル、フィンファング','キャノン','砲撃形態に変形。再タップで戻る。','TRANS-AM','ファング12基で包囲し、ライフルでとどめを刺す。'],
  ko:['GN 버스터 라이플, 사벨과 핀 팡','캐논','포격 모드로 전환합니다. 다시 누르면 복귀합니다.','TRANS-AM','팡 12기를 전개하고 라이플 빔으로 마무리합니다.'],
}

export function modelGuide(model: CoreLanderModel, language: LanguageCode) {
  const h = getLanguageText(language).raidHangar
  const t = flightSchoolText[language]
  const g = guideText[language]
  const hud = getRaidText(language).hud
  const entries: Record<CoreLanderModel, [string, string, string, string?, string?]> = {
    godGundam: [h.attacks.coreLander, hud.barrage, t.barrage + ' ' + h.specials.coreLander],
    spiegel: [g.ninja, hud.barrage, t.barrage],
    wingGundam: [g.rifle, hud.buster, t.wing],
    epyon: [g.striker, hud.dragon, t.dragon, 'Excalibur', t.blade],
    strikeFreedom: [h.freedomAttack, 'DRAGOON', t.pods, 'Full Burst', t.burst],
    infiniteJustice: [h.infiniteJusticeAttack, 'Fatum-01', t.lifter, 'Infinite Assault', t.assault],
    reborns: rebornsGuide[language],
    ooRaiser: [h.raiserAttack, 'Trans-Am', t.raiser],
  }
  const [attack, tap, tapEffect, hold, holdEffect] = entries[model]
  const keys = t.tap + ' · ' + tap + (hold ? '   /   ' + t.hold + ' 3s · ' + hold : '')
  const details = model === 'ooRaiser' ? h.raiserSpecial : model === 'strikeFreedom' ? h.freedomSpecial
    : model === 'infiniteJustice' ? h.infiniteJusticeSpecial : tapEffect + (holdEffect ? ' ' + holdEffect : '')
  return { attack, tap, tapEffect, hold, holdEffect, keys, details }
}
