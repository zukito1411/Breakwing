import { guideText, modelGuide } from './flightGuide'
import { getLanguageText, getReleaseText, type LanguageCode } from '../../../i18n'
import {
  CORE_LANDER_GOD_GUNDAM_UNLOCK_SCORE, CORE_LANDER_MODELS, WING_GUNDAM_UNLOCK_SCORE,
  isCoreLanderModelUnlocked, isCoreLanderUnlocked, type CoreLanderModel, type ProgressState,
} from '../../../progression'
import { GameDialog } from '../../ui/GameDialog'
import { RaidShipSprite } from '../RaidShipSprite'
import { getRaidGundamName } from './state'
import './gundamPicker.css'

type PickerProps = {
  language: LanguageCode
  progress: ProgressState
  selected: CoreLanderModel
  onSelect: (model: CoreLanderModel) => void
}

export function GundamSwitch({ language, progress, selected, onSelect, onOpen }: PickerProps & { onOpen: () => void }) {
  const available = CORE_LANDER_MODELS.filter(model => isCoreLanderModelUnlocked(progress, model))
  const index = available.indexOf(selected)
  const previous = available[(index + available.length - 1) % available.length]
  const next = available[(index + 1) % available.length]
  return <div className="gundam-switch">
    {available.length > 1 && index >= 0 && <button type="button" aria-label={getRaidGundamName(previous)} onClick={() => onSelect(previous)}>‹</button>}
    <button type="button" className="gundam-switch__open" aria-haspopup="dialog" onClick={onOpen}>
      <span>{getReleaseText(language).coreLanderModel}</span>
      <strong>{getRaidGundamName(selected)}</strong>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
    </button>
    {available.length > 1 && index >= 0 && <button type="button" aria-label={getRaidGundamName(next)} onClick={() => onSelect(next)}>›</button>}
  </div>
}

export function GundamPicker({ language, progress, selected, onSelect, onBack, allowPreview = false }: PickerProps & { allowPreview?: boolean; onBack: () => void }) {
  const text = getLanguageText(language).raidHangar
  const title = getReleaseText(language).coreLanderModel
  const available = CORE_LANDER_MODELS.filter(model => isCoreLanderUnlocked(progress) && isCoreLanderModelUnlocked(progress, model))
  return <GameDialog className="gundam-picker" aria-label={title} onDismiss={onBack}>
    <section className="gundam-picker__panel">
      <header>
        <h2>{title}</h2>
        <span>{available.length} / {CORE_LANDER_MODELS.length}</span>
        <button type="button" data-dialog-dismiss onClick={onBack}>{text.back}</button>
      </header>
      <div className="gundam-picker__body">
        <div className="gundam-picker__grid">
          {CORE_LANDER_MODELS.map(model => {
            const unlocked = available.includes(model)
            const active = selected === model
            return <button type="button" key={model} data-model={model} aria-pressed={active}
              data-dialog-initial-focus={active && (allowPreview || unlocked) || undefined}
              disabled={!allowPreview && !unlocked} onClick={() => onSelect(model)}>
              <RaidShipSprite shipKey={model} size={100} sideView={false} className="gundam-picker__art" />
              <strong>{getRaidGundamName(model)}</strong>
              {allowPreview && <small>{modelGuide(model, language).keys}</small>}
              {!unlocked && <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="4" y="9" width="12" height="9" rx="2" /><path d="M6 9V6a4 4 0 0 1 8 0v3" />
              </svg>}
              {active && unlocked && <span aria-hidden="true">✓</span>}
            </button>
          })}
        </div>
        {allowPreview && available.length < CORE_LANDER_MODELS.length && <p>{guideText[language].practice}</p>}
        {!available.includes('spiegel') && <p>{text.coreModelUnlock.replace('{score}', CORE_LANDER_GOD_GUNDAM_UNLOCK_SCORE.toLocaleString())}</p>}
        {!available.includes('wingGundam') && <p>{text.wingUnlock.replace('{score}', WING_GUNDAM_UNLOCK_SCORE.toLocaleString())}</p>}
      </div>
    </section>
  </GameDialog>
}
