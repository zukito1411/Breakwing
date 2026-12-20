import { preloadCarrierAssets } from './carrierAssets'
import { PixiRaidBackground } from './background'
import { ThreeShipPresentation } from './threeShipPresentation'
import { loadHull, trimHullAssets } from './liveHullAssets'
import { crewHulls, entryHulls } from './sectorPreparation'
import { raidMemory } from './raidMemory'

type Report = (error: string | null) => void

// One gameplay pair and one independent Hangar camera. Detached canvases have
// no RAF loop, React callback or live hull sink. A warm-up and the subsequent
// mount share the same promises even if the player skips through the menus.
function createSlot(inspection: boolean) {
  let report: Report | undefined
  const relay: Report = message => report?.(message)
  const ships = new ThreeShipPresentation(relay, inspection)
  const background = inspection ? undefined : new PixiRaidBackground()
  const shipReady = ships.init(document.createElement('div'), false, true)
  const skyReady = background?.init(document.createElement('div'), relay, true) ?? Promise.resolve(true)
  const ready = Promise.all([skyReady, shipReady])
  let timer: number | undefined
  let retired = false
  let owner: symbol | undefined

  function retire() {
    if (owner || retired) return
    retired = true
    window.clearTimeout(timer)
    document.removeEventListener('visibilitychange', schedule)
    window.removeEventListener('pagehide', retire)
    if (slots.get(inspection)?.ships === ships) slots.delete(inspection)
    void ready.finally(() => {
      ships.destroy()
      background?.destroy()
      trimHullAssets(true)
    })
  }
  function schedule() {
    window.clearTimeout(timer)
    if (!owner && !retired) timer = window.setTimeout(retire, document.hidden ? raidMemory.hiddenMs : raidMemory.idleMs)
  }
  document.addEventListener('visibilitychange', schedule)
  window.addEventListener('pagehide', retire)
  schedule()
  return {
    ships, background, ready, retire,
    get mounted() { return !!owner },
    get available() { return !owner && !retired && ships.reusable && (background?.reusable ?? true) },
    async warm(key: string) {
      schedule()
      await Promise.all([loadHull(key), shipReady])
      if (!retired && ships.reusable) await ships.prepareHull(key)
    },
    mount(host: HTMLDivElement, onError: Report, sky?: HTMLDivElement) {
      const token = owner = Symbol()
      report = onError
      schedule()
      ships.attach(host)
      if (sky) background?.attach(sky)
      const mounted = ready.then(([skyOk, shipOk]) => {
        if (owner !== token) return false
        if (skyOk && sky) background?.attach(sky)
        if (!skyOk || !shipOk) onError('The graphics renderer could not start. Reload to try again.')
        return skyOk && shipOk
      })
      return {
        ships, background, ready: mounted,
        release() {
          if (owner !== token) return
          owner = report = undefined
          ships.detach()
          background?.detach()
          if (!ships.reusable || background?.reusable === false) retire()
          else schedule()
        },
      }
    },
  }
}

const slots = new Map<boolean, ReturnType<typeof createSlot>>()
function getSlot(inspection: boolean) {
  let slot = slots.get(inspection)
  if (slot && !slot.available) {
    slot.retire()
    slot = undefined
  }
  if (!slot) {
    slot = createSlot(inspection)
    slots.set(inspection, slot)
  }
  return slot
}

export function mountInspection(host: HTMLDivElement, onError: Report) {
  return getSlot(true).mount(host, onError)
}

export function mountRaid(host: HTMLDivElement, sky: HTMLDivElement, onError: Report) {
  const slot = getSlot(false)
  return { ...slot.mount(host, onError, sky), background: slot.background! }
}

export function warmMenuFlight(visual: string, purpose: 'preview' | 'training' | 'campaign') {
  // Debounce rapid Hangar scrolling and yield to the menu's first paint.
  const timer = window.setTimeout(() => {
    if (document.hidden || slots.get(false)?.mounted) return
    const slot = getSlot(false)
    const keys = crewHulls([visual])
    if (purpose !== 'preview') {
      for (const key of entryHulls(1, 'campaign', purpose === 'training')) keys.add(key)
    }
    const jobs = [...keys].map(key => slot.warm(key))
    // Only story and co-op have committed to a carrier launch. Do the
    // dock decoding and mesh admission during the briefing and ship choice.
    if (purpose === 'campaign') {
      jobs.push(preloadCarrierAssets([visual]).then(() => {}), slot.warm('mesiahBlack'))
    }
    void Promise.all(jobs).catch(error => {
      console.warn('Optional flight warmup failed:', error)
    })
  }, 90)
  return () => window.clearTimeout(timer)
}
