import type { LanguageCode } from '../../i18n'
import type { FlightView } from '../games/raid/flightView'

const COPY = {
  en: { unavailable: 'Third person requires a 3D ship for every pilot. Choose Portrait or Landscape for this crew.',
    title: 'Display & Raid flight', vertical: 'Portrait', landscape: 'Landscape', chase: 'Third person',
    hint: 'Landscape uses a side view. Third person puts the camera behind your ship in landscape.',
    controls: 'Use the on-screen joystick or drag elsewhere to steer. Push farther for more speed. Controller and WASD / arrows also work. Fire is automatic.' },
  zh: { unavailable: '第三人称需要所有玩家使用 3D 机体。当前可选择竖屏或横屏。',
    title: '显示与突击视角', vertical: '竖屏', landscape: '横屏', chase: '第三人称',
    hint: '横屏使用侧视角。第三人称使用横屏机尾追踪视角。', controls: '使用屏幕摇杆，推得越远，移动越快。也可在其他区域拖动，或使用手柄、WASD 或方向键。自动射击。' },
  ja: { unavailable: '三人称視点には全員が3D機体を使う必要があります。縦画面か横画面を選択してください。',
    title: '画面とレイド視点', vertical: '縦画面', landscape: '横画面', chase: '三人称視点',
    hint: '横画面は機体を横から、三人称視点は横画面で機体を後方から映します。', controls: '画面のスティックを大きく倒すほど速く移動。ほかの場所でのドラッグ、ゲームパッド、WASD、矢印キーにも対応。射撃は自動です。' },
  ko: { unavailable: '모든 조종사가 3D 기체를 사용해야 3인칭을 선택할 수 있습니다. 세로 또는 가로를 선택하세요.',
    title: '화면 및 레이드 시점', vertical: '세로', landscape: '가로', chase: '3인칭',
    hint: '가로는 측면 시점이고 3인칭은 기체 뒤에서 보는 가로 화면입니다.', controls: '화면 스틱을 더 멀리 밀면 더 빨리 움직입니다. 다른 곳에서 드래그하거나 게임패드, WASD, 방향키로도 조종할 수 있습니다. 사격은 자동입니다.' },
}

export function FlightViewControls({ language, view, chaseAllowed = true, onChange, compact = false }: {
  compact?: boolean; language: LanguageCode; view: FlightView; chaseAllowed?: boolean; onChange: (view: FlightView) => void
}) {
  const copy = COPY[language]
  return (
    <div className="raid__settings-section">
      {!compact && <span className="raid__settings-heading">{copy.title}</span>}
      <div className="raid__gfx-row raid__gfx-row--settings" role="group" aria-label={copy.title}>
        {(['vertical', 'landscape', 'chase'] as const).map(mode => (
          <button key={mode} type="button" className={`raid__gfx-btn${view === mode ? ' raid__gfx-btn--active' : ''}`}
            disabled={mode === 'chase' && !chaseAllowed}
            style={mode === 'chase' && !chaseAllowed ? {opacity: .4, cursor: 'not-allowed'} : undefined}
            aria-pressed={view === mode} onClick={() => onChange(mode)}>
            {compact && <svg viewBox="0 0 48 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
              {mode === 'vertical' ? <><rect x="14" y="2" width="20" height="28" rx="2"/><path d="M24 9l-6 13 6-3 6 3z" fill="currentColor"/></> :
                mode === 'landscape' ? <><rect x="2" y="4" width="44" height="24" rx="2"/><path d="M34 16l-20-6 4 6-4 6z" fill="currentColor"/></> :
                  <><path d="M3 30L20 10M45 30L28 10M2 10H46"/><circle cx="24" cy="10" r="4"/><path d="M24 15l-13 9 10-1 3 5 3-5 10 1z" fill="currentColor"/></>}
            </svg>}
            {copy[mode]}</button>
        ))}
      </div>
      {(!compact || !chaseAllowed) && <p className="raid__flight-view-hint">{!chaseAllowed ? copy.unavailable : view === 'chase' ? copy.controls : copy.hint}</p>}
    </div>
  )
}
