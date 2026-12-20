import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { useSyncExternalStore } from 'react'

export const ControllerButton = {
  Confirm: 1 << 0, Back: 1 << 1, Special: (1 << 5) | (1 << 7), Start: 1 << 9,
  Up: 1 << 12, Down: 1 << 13, Left: 1 << 14, Right: 1 << 15,
} as const

export type RaidController = { id: string; x: number; y: number; buttons: number }
type NativeState = { controllers: RaidController[]; reset?: boolean }
const NativeControllers = registerPlugin<{
  getState(): Promise<NativeState>
  vibrationSupport(): Promise<{available: boolean}>
  pulse(options: {duration: number; strength: number}): Promise<void>
  addListener(event: 'controllerState', listener: (state: NativeState) => void): Promise<PluginListenerHandle>
}>('GameControllers')

const android = Capacitor.getPlatform() === 'android'
const nativeMotor = android && Capacitor.isPluginAvailable('GameControllers')
const webMotor = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'

export async function vibrationSupported() {
  if (nativeMotor) {
    try { return (await NativeControllers.vibrationSupport()).available }
    catch { /* Older Android wrappers may only provide the browser API. */ }
  }
  return webMotor()
}

const pulses = {
  charge: {duration: 38, strength: 170},
  shield: {duration: 22, strength: 105},
  hull: {duration: 62, strength: 235},
}
export function vibratePilot(kind: keyof typeof pulses) {
  if (document.hidden) return
  const pulse = pulses[kind]
  const fallback = () => {
    try { if (!document.hidden && webMotor()) navigator.vibrate(pulse.duration) }
    catch { /* WebView or browser policy may block haptics. */ }
  }
  if (nativeMotor) void NativeControllers.pulse(pulse).catch(fallback)
  else fallback()
}

const STICK_DEADZONE = .18
const nativePresses = new Map<string, number>()
let nativeState: RaidController[] | undefined
let nativeStarted = false
let browserGamepadBlocked = false
let connected = false
let activeController: string | undefined
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useControllerConnected() {
  return useSyncExternalStore(subscribe, () => connected, () => false)
}

// Share the last input across the menu and flight pollers. Pairing a pad
// alone doesn't mean the player wants to give up the touchscreen.
function setActiveController(id?: string) {
  if (activeController === id) return
  const changedMode = Boolean(activeController) !== Boolean(id)
  activeController = id
  if (changedMode) for (const listener of listeners) listener()
}

export function markTouchInput() {
  setActiveController(undefined)
}

export function isControllerActive() {
  return activeController !== undefined
}

export function useControllerActive() {
  return useSyncExternalStore(subscribe, isControllerActive, () => false)
}

function acceptNativeState(state: NativeState, capturePresses: boolean) {
  if (state.reset || document.hidden) nativePresses.clear()
  else if (capturePresses) {
    for (const id of nativePresses.keys()) {
      if (!state.controllers.some(pad => pad.id === id)) nativePresses.delete(id)
    }
    for (const pad of state.controllers) {
      const held = nativeState?.find(previous => previous.id === pad.id)?.buttons ?? 0
      const pressed = pad.buttons & ~held
      if (pressed) nativePresses.set(pad.id, pressed | (nativePresses.get(pad.id) ?? 0))
    }
  }
  nativeState = state.controllers
}

function startNativeControllers() {
  if (nativeStarted || !android || !Capacitor.isPluginAvailable('GameControllers')) return
  nativeStarted = true
  let received = false
  void NativeControllers.addListener('controllerState', state => {
    received = true
    acceptNativeState(state, true)
  }).catch(() => { /* Native input may be unavailable in an older wrapper. */ })
  void NativeControllers.getState().then(state => {
    if (!received) acceptNativeState(state, false)
  }).catch(() => { /* Keep browser input available if the bridge cannot respond. */ })
}

export function readRaidControllers(): readonly RaidController[] {
  startNativeControllers()
  let pads: readonly RaidController[] = []
  // Android owns window focus and resets its input when the activity loses it.
  // The WebView can lack DOM focus while the activity still receives gamepad events.
  if (!document.hidden && (android || document.hasFocus())) {
    if (nativeState?.length) pads = nativeState
    else if (!browserGamepadBlocked && typeof navigator.getGamepads === 'function') {
      try {
        const active: RaidController[] = []
        for (const pad of navigator.getGamepads()) {
          if (!pad?.connected || (pad.mapping !== 'standard' && (pad.axes.length < 2 || pad.buttons.length < 2))) continue
          let buttons = 0
          pad.buttons.forEach((button, index) => {
            if (index < 16 && (button.pressed || button.value > .55)) buttons |= 1 << index
          })
          active.push({ id: `web:${pad.index}`, x: pad.axes[0] ?? 0, y: pad.axes[1] ?? 0, buttons })
        }
        pads = active
      } catch {
        browserGamepadBlocked = true
      }
    }
  }
  if (document.hidden) nativePresses.clear()
  if (connected !== Boolean(pads.length)) {
    connected = Boolean(pads.length)
    for (const listener of listeners) listener()
  }
  return pads
}

/** Keep a pilot's pad assigned even when the other pad disconnects. */
export class RaidControllerInput {
  private first: string | undefined
  private second: string | undefined
  private previous = new Map<string, RaidController>()

  poll(sharedScreen = false) {
    const pads = readRaidControllers()
    if (!pads.length) {
      this.first = this.second = undefined
      this.previous.clear()
      setActiveController(undefined)
      return { primary: undefined, secondary: undefined }
    }
    const connected = new Set(pads.map(pad => pad.id))
    for (const id of this.previous.keys()) {
      if (!connected.has(id)) this.previous.delete(id)
    }
    if (!this.first || !connected.has(this.first)) this.first = undefined
    if (!sharedScreen || !this.second || !connected.has(this.second)) this.second = undefined
    for (const pad of pads) {
      if (pad.id === this.first || pad.id === this.second) continue
      // Some Bluetooth drivers expose extra idle logical devices. Assign a
      // native pad when it actually sends input, then keep the pilot slot.
      const active = Math.hypot(pad.x, pad.y) > STICK_DEADZONE || pad.buttons || nativePresses.has(pad.id)
      if (pad.id.startsWith('android:') && !active) continue
      if (!this.first) this.first = pad.id
      else if (sharedScreen && !this.second) this.second = pad.id
    }
    if (activeController !== this.first && activeController !== this.second) setActiveController(undefined)
    const snapshot = (id: string | undefined) => {
      const pad = pads.find(item => item.id === id)
      if (!pad) return undefined
      const last = this.previous.get(pad.id)
      const native = pad.id.startsWith('android:')
      const pressed = native ? nativePresses.get(pad.id) ?? 0 : pad.buttons & ~(last?.buttons ?? pad.buttons)
      // A held button or a steady stick must not immediately undo a touch.
      // Compare against the last intentional deflection so slow turns count.
      const strength = Math.hypot(pad.x, pad.y)
      const steering = strength > STICK_DEADZONE
      // Letting a held stick spring back to center isn't a new command.
      const moved = steering && (!last || Math.hypot(last.x, last.y) <= STICK_DEADZONE ||
        (Math.hypot(pad.x - last.x, pad.y - last.y) > STICK_DEADZONE &&
          pad.x * last.x + pad.y * last.y < strength * strength))
      if (pressed || (!last && pad.buttons) || moved) setActiveController(pad.id)
      if (!last || !steering || moved || last.buttons !== pad.buttons) this.previous.set(pad.id, pad)
      if (native) {
        // Preserve a D-pad tap for one frame even if it has already released.
        const directions = ControllerButton.Up | ControllerButton.Down | ControllerButton.Left | ControllerButton.Right
        return { ...pad, buttons: pad.buttons | (pressed & directions), pressed }
      }
      return { ...pad, pressed }
    }
    const primary = snapshot(this.first)
    const secondary = snapshot(this.second)
    nativePresses.clear()
    return { primary, secondary }
  }
}

export function controllerDirection(pad: RaidController, deadzone = STICK_DEADZONE) {
  const x = Number(Boolean(pad.buttons & ControllerButton.Right)) - Number(Boolean(pad.buttons & ControllerButton.Left))
  const y = Number(Boolean(pad.buttons & ControllerButton.Down)) - Number(Boolean(pad.buttons & ControllerButton.Up))
  if (x || y) {
    const length = Math.hypot(x, y)
    return { x: x / length, y: y / length }
  }
  const length = Math.hypot(pad.x, pad.y)
  if (!Number.isFinite(length) || length <= deadzone) return { x: 0, y: 0 }
  const magnitude = Math.min(1, (length - deadzone) / (1 - deadzone))
  return { x: pad.x * magnitude / length, y: pad.y * magnitude / length }
}
