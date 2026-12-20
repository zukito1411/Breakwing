import { bakePlanets, type PlanetBake, type PlanetBakeInput } from './planetBake'

// One bake per renderer. A retired renderer must neither keep this worker
// running nor publish its textures into a replacement WebGL context.
export async function preparePlanets(input: () => PlanetBakeInput, signal: AbortSignal) {
  if (signal.aborted) return
  let worker: Worker | undefined
  let cancel: (() => void) | undefined
  try {
    const job = new Worker(new URL('./planetBake.worker.ts', import.meta.url), { type: 'module' })
    worker = job
    return await new Promise<PlanetBake | undefined>((resolve, reject) => {
      cancel = () => resolve(undefined)
      signal.addEventListener('abort', cancel, { once: true })
      job.onmessage = event => resolve(event.data)
      job.onerror = job.onmessageerror = reject
      const gradients = input()
      job.postMessage(gradients, [gradients.pelagic.buffer, gradients.cinder.buffer])
    })
  } catch (error) {
    if (signal.aborted) return
    // A failed module load can leave both original buffers detached.
    console.warn('Planet worker unavailable, preparing terrain locally:', error)
    return bakePlanets(input())
  } finally {
    worker?.terminate()
    if (cancel) signal.removeEventListener('abort', cancel)
  }
}
