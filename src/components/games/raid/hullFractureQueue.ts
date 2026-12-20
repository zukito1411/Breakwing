import { fractureHulls, type FractureInput, type PackedGeometry } from './hullFracture'

// A single worker per renderer handles all destruction meshes. Keep the
// input buffers on the live ships and transfer the new fragment buffers back.
export class HullFractureQueue {
  private worker?: Worker
  private serial = 0
  private disabled = false
  private readonly pending = new Map<number, (result?: PackedGeometry[]) => void>()

  async build(input: FractureInput) {
    if (this.disabled) return fractureHulls(input)
    try {
      if (!this.worker) {
        const worker = new Worker(new URL('./hullFracture.worker.ts', import.meta.url), { type: 'module' })
        this.worker = worker
        worker.onmessage = ({ data: { id, fragments } }) => {
          this.pending.get(id)?.(fragments)
          this.pending.delete(id)
        }
        worker.onerror = worker.onmessageerror = () => this.stop(true)
      }
      const id = this.serial++
      this.worker.postMessage({ id, input })
      const fragments = await new Promise<PackedGeometry[] | undefined>(resolve => this.pending.set(id, resolve))
      if (fragments || !this.disabled) return fragments
    } catch {
      this.stop(true)
    }
    return fractureHulls(input)
  }

  stop(failed = false) {
    this.disabled = failed
    this.worker?.terminate()
    this.worker = undefined
    for (const resolve of this.pending.values()) resolve()
    this.pending.clear()
  }
}
