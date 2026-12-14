import { buildFlightDetails } from './flightHullDetail'
import { projectHull } from './hullOcclusionBake'

self.onmessage = (event: MessageEvent<{ id: number; points: Float32Array; indices: Uint32Array | null; key?: string }>) => {
  const { id, points, indices, key } = event.data
  const projection = projectHull(points, indices)
  const details = key ? buildFlightDetails(key, projection.deck) : undefined
  if (details) projection.stamp(details.position, details.index)
  const values = projection.shade(points)
  if (details) {
    const visibility = projection.shade(details.position)
    self.postMessage({ id, values, details, visibility }, {
      transfer: [values.buffer, details.position.buffer, details.index.buffer, details.finish.buffer, visibility.buffer],
    })
  } else self.postMessage({ id, values }, { transfer: [values.buffer] })
}
