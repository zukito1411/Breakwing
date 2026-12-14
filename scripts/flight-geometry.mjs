import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Same uncompressed, single indexed mesh and Y-up conversion as admission.
export function readHull(path) {
  const bytes = readFileSync(path),
    length = bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.subarray(20, 20 + length))
  const primitive = gltf.meshes[0].primitives[0]
  function read(id) {
    const a = gltf.accessors[id],
      view = gltf.bufferViews[a.bufferView]
    const Type = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType]
    const components = a.type === 'VEC3' ? 3 : 1
    assert.ok(!view.byteStride || view.byteStride === components * Type.BYTES_PER_ELEMENT)
    return new Type(
      bytes.buffer,
      bytes.byteOffset + length + 28 + (view.byteOffset ?? 0) + (a.byteOffset ?? 0),
      a.count * components
    )
  }
  const points = read(primitive.attributes.POSITION).slice()
  for (let i = 0; i < points.length; i += 3) {
    const z = points[i + 1]
    points[i + 1] = -points[i + 2]
    points[i + 2] = z
  }
  const index = new Uint32Array(read(primitive.indices))
  return { position: points, index }
}
