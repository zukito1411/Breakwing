import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { LanguageCode } from '../../../i18n'
import { GameDialog } from '../../ui/GameDialog'
import { getPublicAssetUrl } from '../sound'
import { flightBrief, flightText } from './flightText'
import { cosmicArrival, cosmicRegionIndex, COSMIC_REGIONS } from './cosmos'
import { campaignContact } from './campaignContact'
import './flightDeck.css'

const points = [
  [9, 19],
  [29, 12],
  [49, 24],
  [70, 17],
  [90, 24],
  [83, 51],
  [63, 43],
  [44, 57],
  [27, 44],
  [9, 54],
  [14, 81],
  [34, 88],
  [51, 76],
  [69, 86],
  [90, 78],
]
const path = points.map((p) => p.join(',')).join(' ')
export function SectorChart({ language, progress }: { language: LanguageCode; progress: number }) {
  const reached = Math.max(1, Math.min(15, progress || 1))
  const [open, show] = useState(false),
    [stage, select] = useState(reached)
  const words = flightText(language),
    boss = campaignContact(stage)
  const region = cosmicArrival(stage, true)
  return (
    <>
      <button type="button" className="deck-route" onClick={() => show(true)} aria-haspopup="dialog">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="12" cy="12" r="6" />
          <ellipse cx="12" cy="12" rx="11.5" ry="3" transform="rotate(-30 12 12)" />
        </svg>
        {words.route}
      </button>
      {open &&
        createPortal(
          <GameDialog className="flight-dialog" aria-labelledby="sector-name" onDismiss={() => show(false)}>
            <section className="deck-full">
              <header>
                <div>
                  <small>
                    {words.sector} {String(stage).padStart(2, '0')} / 15
                  </small>
                  <h2 id="sector-name">{region.name}</h2>
                </div>
                <button data-dialog-dismiss onClick={() => show(false)}>
                  {words.back}
                </button>
              </header>
              <div className="sector-body">
                <div className="sector-map">
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <g fill="none" stroke="#34566e" strokeWidth=".28">
                      <ellipse cx="48" cy="45" rx="39" ry="26" />
                      <ellipse cx="48" cy="45" rx="52" ry="38" />
                      <polyline points={path} strokeDasharray="1.2 1.3" strokeWidth=".55" stroke="#71adc1" />
                      <polyline
                        points={points
                          .slice(0, reached)
                          .map((p) => p.join(','))
                          .join(' ')}
                        stroke="#92fff3"
                        strokeWidth=".68"
                      />
                    </g>
                  </svg>
                  {points.map(([x, y], i) => (
                    <button
                      type="button"
                      key={i}
                      className="sector-pin"
                      style={{ left: x + '%', top: y + '%', color: COSMIC_REGIONS[cosmicRegionIndex(i + 1)].accent }}
                      aria-label={words.sector + ' ' + (i + 1)}
                      aria-pressed={i + 1 === stage}
                      onClick={() => select(i + 1)}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </button>
                  ))}
                </div>
                <article aria-live="polite" className="sector-intel">
                  {boss && <img alt="" key={boss.assetPath} src={getPublicAssetUrl(boss.assetPath)} />}
                  <div>
                    <small>
                      {words.incoming} / {String(stage).padStart(2, '0')}
                    </small>
                    <h3>{boss?.name}</h3>
                    <p>{flightBrief(language, stage)}</p>
                  </div>
                </article>
              </div>
              <div className="sector-key">
                {COSMIC_REGIONS.map((zone) => (
                  <span key={zone.name} style={{ color: zone.accent }}>
                    {zone.name}
                  </span>
                ))}
              </div>
            </section>
          </GameDialog>,
          document.body,
        )}
    </>
  )
}
