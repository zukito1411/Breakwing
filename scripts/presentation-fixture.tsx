import { MECH_SPECIALS_PATH, TRANS_AM_ICON_PATH, LIFTER_ICON_PATH, ASSAULT_ICON_PATH, DRAGOON_ICON_PATH, FULL_BURST_ICON_PATH } from '../src/components/games/raid/mechArtwork'
import { createEmptyProgress, saveProgress } from '../src/progression'
import ReactDOM from 'react-dom/client'
import { GradiusRaid } from '../src/components/games/GradiusRaid'
import type { RaidMultiplayerSession } from '../src/components/games/raid/types'
import { RaidCarrierBriefing } from '../src/components/games/raid/RaidCarrierBriefing'
import { SpaceDoorProvider } from '../src/components/ui/SpaceDoor'
import '../src/index.css'
import '../src/App.css'
import '../src/game-ui.css'
import '../src/landscape-ui.css'
import '../src/coop-ui.css'
const params = new URLSearchParams(location.search)
const previewModel = params.get('model')
if (previewModel === 'godGundam' || previewModel === 'spiegel' || previewModel === 'wingGundam' || previewModel === 'epyon' || previewModel === 'strikeFreedom' || previewModel === 'infiniteJustice') {
  const progress = createEmptyProgress()
  progress.gradiusEndlessTotalScore = 5000000
  progress.shipMastery.coreLander = { xp: 0, level: 1, runs: 1, bestScore: 1000000, totalScore: previewModel === 'wingGundam' || previewModel === 'epyon' || previewModel === 'strikeFreedom' || previewModel === 'infiniteJustice' ? 5000000 : 1000000, victories: 0 }
  progress.coreLanderModel = previewModel
  saveProgress(progress, false)
}
const root = document.getElementById('root')!
root.style.setProperty('--ui-mech-specials', 'url("/' + MECH_SPECIALS_PATH + '")')
root.style.setProperty('--ui-trans-am', 'url("/' + TRANS_AM_ICON_PATH + '")')
root.style.setProperty('--ui-lifter', 'url("/' + LIFTER_ICON_PATH + '")')
root.style.setProperty('--ui-assault', 'url("/' + ASSAULT_ICON_PATH + '")')
root.style.setProperty('--ui-dragoons', 'url("/' + DRAGOON_ICON_PATH + '")')
root.style.setProperty('--ui-full-burst', 'url("/' + FULL_BURST_ICON_PATH + '")')
root.style.setProperty('--ui-hangar-art', 'url("/assets/ui/orbital-hangar-v1.png")')
root.style.setProperty('--ui-console-texture', 'url("/assets/ui/console-plate-v1.png")')
const briefing = params.get('briefing')
// Only the browser test fixture supplies sessions directly. The socket itself
// still uses the normal relay and the Raid runtime uses its real listeners.
const coOpWindow = window as Window & {
  mountRaidCoop?: (session: RaidMultiplayerSession) => void
}
const renderRoot = ReactDOM.createRoot(root)
coOpWindow.mountRaidCoop = session => renderRoot.render(
  <SpaceDoorProvider><GradiusRaid onClose={() => {}} playerName="Co-op QA" language="en"
    multiplayerSession={session} initialShipKey={session.players.find(p=>p.id===session.peerId)?.shipKey} /></SpaceDoorProvider>,
)
const app = briefing
  ? <div className="raid raid--landscape" style={{ position: 'absolute', inset: 0 }}>
    <RaidCarrierBriefing language="en" mode="campaign" stage={briefing === 'ending' ? 15 : Number(briefing)}
      shipName="Interceptor" underway={false} canLaunch debrief={briefing === 'ending'} onInterception={() => {}}
      onLaunch={() => { root.dataset.briefingComplete = 'true' }} />
  </div>
  : <SpaceDoorProvider><GradiusRaid onClose={() => {}} playerName="Presentation QA" language="en" initialMode={params.get('mode') === 'endless' ? 'endless' : 'campaign'} initialShipKey={params.has('shared') ? 'rocket' : previewModel ? 'coreLander' : undefined}
    sameScreenCoop={params.has('shared')} sameScreenGuestShipKey={params.get('shared') ?? undefined} /></SpaceDoorProvider>
if (!params.has('network')) renderRoot.render(app)
