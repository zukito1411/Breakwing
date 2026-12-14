import { useSyncExternalStore } from 'react'
import { requestDisplayOrientation } from '../../../native/displayOrientation'

export type FlightView = 'vertical' | 'landscape' | 'chase'

const STORAGE_KEY = 'raid-flight-view'
const CHANGE_EVENT = 'raid-flight-view-change'
let cachedView: FlightView | undefined

function getView(): FlightView {
  if (cachedView) return cachedView
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    cachedView = value === 'landscape' || value === 'chase' ? value : 'vertical'
  } catch { cachedView = 'vertical' }
  return cachedView
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedView = undefined
      listener()
    }
  }
  window.addEventListener(CHANGE_EVENT, listener)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener)
    window.removeEventListener('storage', onStorage)
  }
}

function setView(view: FlightView) {
  cachedView = view
  try { window.localStorage.setItem(STORAGE_KEY, view) } catch { /* optional storage */ }
  window.dispatchEvent(new Event(CHANGE_EVENT))
  void requestDisplayOrientation(view !== 'vertical')
}

export function useRaidFlightView() {
  const view = useSyncExternalStore(subscribe, getView, (): FlightView => 'vertical')
  return [view, setView] as const
}

export function restoreDisplayOrientation() {
  try {
    if (window.localStorage.getItem(STORAGE_KEY) !== null) void requestDisplayOrientation(getView() !== 'vertical')
  } catch { /* keep the device's current orientation if storage is unavailable */ }
}
