import { buildInterceptor } from './interceptor'
import { projectHull } from './hullOcclusionBake'

// Both the production bake and the worker fallback use the same authored frame.
export function bakeInterceptor(key: string, nozzles: number[][]) {
  const panels = buildInterceptor(key, nozzles)
  const values = projectHull(panels.position, panels.index, true).exposure(panels.position)
  return { panels, values }
}

export function panelColors(finish: Uint8Array) {
  const color = new Float32Array(finish.length / 4 * 3)
  for (let i = 0; i < finish.length / 4; i++) {
    for (let j = 0; j < 3; j++) color[3*i+j] = finish[4*i+3] ? 1 : (finish[4*i+j]/255)**2
  }
  return color
}

// Fixed-width, lossless layout. Keep float arrays first for aligned zero-copy views.
export function encodeInterceptor({ panels, values }: ReturnType<typeof bakeInterceptor>) {
  const { position, uv, index, joints, finish } = panels
  const count = position.length / 3
  if (count > 65535) throw new Error('Interceptor exceeds the 16-bit flight index format')
  const fields = [new Uint32Array([count, index.length]), position, uv, new Uint16Array(index), joints, finish, values]
  const bytes = new Uint8Array(fields.reduce((sum, field) => sum + field.byteLength, 0))
  let offset = 0
  for (const field of fields) {
    bytes.set(new Uint8Array(field.buffer, field.byteOffset, field.byteLength), offset)
    offset += field.byteLength
  }
  return bytes
}

export function decodeInterceptor(buffer: ArrayBuffer) {
  const [n, faces] = new Uint32Array(buffer, 0, 2)
  if (!n || !faces || buffer.byteLength !== 8 + 30*n + 2*faces) throw new Error('Invalid flight frame')
  const position = new Float32Array(buffer, 8, 3*n)
  const uv = new Float32Array(buffer, 8 + 12*n, 2*n)
  const index = new Uint16Array(buffer, 8 + 20*n, faces)
  const base = 8 + 20*n + 2*faces
  const joints = new Int8Array(buffer, base, 2*n)
  const finish = new Uint8Array(buffer, base + 2*n, 4*n)
  const values = new Uint8Array(buffer, base + 6*n, 4*n)
  return { panels: { position, uv, index, joints, finish }, values, color: panelColors(finish) }
}
