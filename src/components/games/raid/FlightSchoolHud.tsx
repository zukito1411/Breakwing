import { getCommandText } from '../../../commandText'
import { getRaidText, type LanguageCode } from '../../../i18n'
import { GameDialog } from '../../ui/GameDialog'
import { getBriefingPickupType, PickupPreviewCanvas } from './briefing'
import { COMMANDER_HOLOGRAM_URL } from './hostileBriefing'
import { powerColor } from './state'
import { flightSchoolText } from './flightSchoolText'
import type { FlightSchool } from './flightSchool'
import './flightSchool.css'

export function FlightSchoolDialog({ language, complete, primary, secondary, back }: {
  language: LanguageCode; complete?: boolean; primary: () => void; secondary: () => void; back: () => void
}) {
  const text = flightSchoolText[language]
  return (
    <GameDialog className="school-dialog" aria-labelledby="school-title" onDismiss={back}>
      <section className="school-brief">
        <div className="school-portrait" aria-hidden="true">
          <img src={COMMANDER_HOLOGRAM_URL} alt="" draggable={false} />
        </div>
        <div className="school-copy">
          <div className="school-channel"><i />{text.training}</div>
          <h2 id="school-title">{complete ? text.ready : text.title}</h2>
          <p>{complete ? text.reset : text.intro}</p>
          <small>{complete ? text.tip : text.once}</small>
        </div>
        <div className="school-actions">
          <button type="button" data-dialog-initial-focus onClick={primary}>{complete ? text.launch : text.start}</button>
          <button type="button" onClick={secondary}>{complete ? text.again : text.skip}</button>
        </div>
        <button className="school-back" type="button" aria-label={getRaidText(language).menu.back} data-dialog-dismiss onClick={back}>×</button>
      </section>
    </GameDialog>
  )
}

const symbols = {
  move: 'M24 4v40M4 24h40M17 11l7-7 7 7M17 37l7 7 7-7M11 17l-7 7 7 7M37 17l7 7-7 7',
  aim: 'M24 3v11M24 34v11M3 24h11M34 24h11M24 8a16 16 0 1 1-.01 0M24 22v4',
  dodge: 'M6 13l10 11L6 35M20 13l10 11-10 11M34 13l10 11-10 11',
  tap: 'M27 4 9 28h13l-2 16 19-26H26Z',
  hold: 'M24 5a19 19 0 1 1-17 10M24 13v12l8 4',
  done: 'M6 25l12 12L42 11',
}

export function FlightLesson({ course, language, controller, chase, side, pause }: {
  course: FlightSchool; language: LanguageCode; controller: boolean; chase: boolean; side: boolean; pause: () => void
}) {
  const text = flightSchoolText[language]
  const { hud, briefingPanels } = getRaidText(language)
  const { lesson, pickup, passed, model, index } = course
  const touch = window.matchMedia('(pointer: coarse)').matches
  const command = getCommandText(language)
  const key = controller ? 'RB / R1' : touch ? text.special : 'Space'
  let title: string, instruction: string
  if (lesson === 'move') {
    title = text.move
    instruction = controller ? text.pad : touch ? chase ? command.steerStick : command.steerTouch : text.mouse
  } else if (lesson === 'aim') {
    title = text.aim
    instruction = model ? text.fixed : text.fire
  } else if (lesson === 'dodge') {
    title = text.dodge
    instruction = side ? text.vertical : text.across
  } else if (pickup) {
    const entry = [...briefingPanels[1].items, ...briefingPanels[2].items].find(line => getBriefingPickupType(line) === pickup)!
    const [name, effect] = entry.split(':')
    title = name
    instruction = effect.trim()
  } else {
    const hold = lesson === 'hold'
    const [skill, effect] = model === 'infiniteJustice' ? hold ? ['Infinite Assault', text.assault] : ['Fatum-01', text.lifter]
      : model === 'strikeFreedom' ? hold ? ['Full Burst', text.burst] : ['DRAGOON', text.pods]
      : model === 'epyon' ? hold ? ['Excalibur', text.blade] : [hud.dragon, text.dragon]
      : model === 'ooRaiser' ? ['Trans-Am', text.raiser]
      : model === 'wingGundam' ? [hud.buster, text.wing]
      : model ? [hud.barrage, text.barrage] : [hud.nuke, text.nuke]
    title = passed ? skill : (hold ? text.hold : text.tap) + ' ' + key + (hold ? ' · 3s' : '') + ' / ' + skill
    instruction = course.retry ? hold ? text.early : text.late : effect
  }
  const icon = passed ? 'done' : lesson === 'tap' || lesson === 'hold' || lesson === 'aim' || lesson === 'dodge' ? lesson : 'move'
  return <div className="school-hud" data-step={lesson} data-cleared={passed || undefined}>
    <section className="school-order" role="status" style={{ borderLeftColor: passed ? '#76f6bb' : pickup ? powerColor(pickup) : undefined }}>
      <div className="school-icon" aria-hidden="true">
        {pickup && !passed ? <PickupPreviewCanvas type={pickup} /> : <svg viewBox="0 0 48 48"><path d={symbols[icon]} /></svg>}
      </div>
      <div>
        <div className="school-channel">{String(index + 1).padStart(2, '0')} / {course.lessons.length} <i /> {passed ? text.done : pickup ? text.collect : text.training}</div>
        <strong>{title}</strong>
        <p>{instruction}</p>
      </div>
      <div className="school-track" aria-hidden="true">
        {course.lessons.map((item, i) => <i key={item} data-status={i < index || (i === index && passed) ? 'done' : i === index ? 'current' : undefined} />)}
      </div>
    </section>
    <button type="button" className="raid__pause" onClick={pause} aria-label={hud.pause}><span className="raid__pause-mark" aria-hidden="true" /></button>
  </div>
}
