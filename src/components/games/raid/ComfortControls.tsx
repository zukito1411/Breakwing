import { useEffect, useState, useSyncExternalStore } from 'react'
import { vibratePilot, vibrationSupported } from '../../../controllers'
import type { LanguageCode } from '../../../i18n'

const key = 'breakwing-comfort'
const defaults = { swap:false, steady:false, dim:false, pulse:false, hitPulse:true, marker:false, contrast:false, large:false, sensitivity:100, special:'Space' }
const bindings = ['Space','KeyJ','KeyK','KeyX','KeyZ','ControlLeft']

function read() {
  const result = {...defaults}
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    for (const option of toggles) if (typeof saved[option] === 'boolean') result[option] = saved[option]
    if ([70,85,100,115,130].includes(saved.sensitivity)) result.sensitivity = saved.sensitivity
    if (bindings.includes(saved.special)) result.special = saved.special
  } catch { /* Private storage or malformed preferences. */ }
  return result
}
const toggles = ['swap','steady','dim','pulse','hitPulse','marker','contrast','large'] as const
let current = read()
const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export function comfort() { return current }
export function useComfort() { return useSyncExternalStore(subscribe, comfort, () => defaults) }
function apply(change: Partial<typeof defaults>) {
  current = {...current, ...change}
  try { localStorage.setItem(key, JSON.stringify(current)) } catch { /* session-only */ }
  listeners.forEach(listener => listener())
}
export const keyName = (code: string) => code === 'ControlLeft' ? 'Ctrl' : code.replace('Key','')

const copy = {
  en:['Controls & comfort','Swap stick and special · Third Person','Disable camera shake','Dim blast flashes','Vibrate on charged skill','Vibrate when hit','Pilot center dot','Outline hostile shots','Larger HUD text','Stick sensitivity','Special key'],
  zh:['操作与舒适度','第三人称左右对调','关闭镜头震动','减弱爆炸闪光','蓄力完成时振动','受击时振动','显示机体中心','勾勒敌弹','放大界面文字','摇杆灵敏度','特殊技能键'],
  ja:['操作と快適性','三人称で左右入れ替え','画面揺れなし','爆発の光を抑える','チャージ完了時に振動','被弾時に振動','自機中心点','敵弾の輪郭線','HUD文字を拡大','スティック感度','必殺技キー'],
  ko:['조작 및 편의','3인칭 스틱 좌우 전환','카메라 흔들림 끄기','폭발 섬광 줄이기','충전 완료 진동','피격 시 진동','기체 중심 표시','적 탄환 윤곽선','HUD 글자 확대','스틱 감도','특수기 키'],
}
export function ComfortControls({language}: {language:LanguageCode}) {
  const settings = useComfort()
  const [motor, setMotor] = useState(false)
  useEffect(() => {
    let active = true
    void vibrationSupported().then(available => { if (active) setMotor(available) })
    return () => { active = false }
  }, [])
  const t = copy[language]
  return <details className="raid__settings-section flight-comfort">
    <summary>{t[0]}</summary>
    {toggles.map((setting,i) => (setting === 'pulse' || setting === 'hitPulse') && !motor ? null :
      <label key={setting}><input type="checkbox" checked={settings[setting]}
        onChange={event => {
          const enabled = event.target.checked
          apply({[setting]: enabled})
          if (enabled && setting === 'pulse') vibratePilot('charge')
          if (enabled && setting === 'hitPulse') vibratePilot('hull')
        }} />{t[i+1]}</label>)}
    <label>{t[9]}<select value={settings.sensitivity} onChange={e => apply({sensitivity:Number(e.target.value)})}>
      {[70,85,100,115,130].map(value => <option key={value} value={value}>{value}%</option>)}
    </select></label>
    <label>{t[10]}<select value={settings.special} onChange={e => apply({special:e.target.value})}>
      {bindings.map(value => <option key={value} value={value}>{keyName(value)}</option>)}
    </select></label>
  </details>
}
