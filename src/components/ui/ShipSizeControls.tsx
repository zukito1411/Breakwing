import type { LanguageCode } from '../../i18n'
import { setRaidShipSize, useRaidShipSize } from '../games/raid/shipSize'

const COPY = {
  en: { title: 'Player ship size', warning: "Visual size only. Hit detection and pickup range stay the same." },
  ja: { title: '自機サイズ', warning: "見た目のサイズのみ変化します。当たり判定とアイテム取得範囲は一定です。" },
  ko: { title: '플레이어 기체 크기', warning: "표시 크기만 바뀝니다. 피격 판정과 아이템 획득 범위는 유지됩니다." },
  zh: { title: '玩家飞船大小', warning: "仅改变显示大小。受击和拾取范围保持不变。" },
}
export function ShipSizeControls({ language }: { language: LanguageCode }) {
  const value = useRaidShipSize()
  const text = COPY[language] ?? COPY.en
  return (
    <div className="raid__settings-section raid__ship-size">
      <label className="raid__volume-control">
        <span>{text.title}</span>
        <input type="range" min="100" max="150" step="5" value={Math.round(value * 100)}
          onChange={event => setRaidShipSize(Number(event.currentTarget.value) / 100)} />
        <b>{Math.round(value * 100)}%</b>
      </label>
      <p className="raid__ship-size-warning">{text.warning}</p>
    </div>
  )
}
