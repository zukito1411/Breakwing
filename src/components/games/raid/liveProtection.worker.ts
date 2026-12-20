import { bakeProtection } from './liveProtectionGeometry'

export {}
declare const self: {
  onmessage: ((event: MessageEvent<{ id: number; variants: Float32Array[];
    indices: Uint32Array; registration: number[]; bankRange: number }>) => void) | null
  postMessage(message: unknown, transfer: Transferable[]): void
}
self.onmessage = event => {
  const { id,variants,indices,registration,bankRange } = event.data
  const frames = bakeProtection(variants, indices, registration, bankRange)
  self.postMessage({ id,frames },[frames.buffer])
}
