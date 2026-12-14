import { sculptFlight, shapeUnderbody } from './airframeDesigns'
import { sculptHostile } from './hostileDesigns'
import { fairHull } from './hullFairing'
import { projectHull } from './hullOcclusionBake'

type Request = { id:number; points:Float32Array; indices:Uint32Array|null; key?:string; aspect?:[number,number] }

self.onmessage = (event: MessageEvent<Request>) => {
  const { id, points, indices, key, aspect } = event.data
  // Painted enemies are unit-sized until assembled. Use the same coordinate
  // frame as the flight meshes to keep fairing tolerances independent of scale.
  if (aspect) for(let i=0;i<points.length;i++)points[i]*=288
  if(key && indices)fairHull(points,indices,!aspect)
  const underbody = !aspect && !!key && shapeUnderbody(key,points)
  const projection = projectHull(points, indices, underbody)
  const details = key ? (aspect ? sculptHostile(key,aspect,projection.deck) : sculptFlight(key, projection.deck)) : undefined
  if (details) projection.stamp(details.position, details.index)
  const values = projection.shade(points)
  if (details) {
    const visibility = projection.shade(details.position)
    if(aspect) {
      for(let i=0;i<points.length;i++)points[i]/=288
      for(let i=0;i<details.position.length;i++)details.position[i]/=288
    }
    self.postMessage({ id, values, points, details, visibility }, {
      transfer: [values.buffer, points.buffer, details.position.buffer, details.index.buffer, details.finish.buffer, visibility.buffer,
        ...(details.uv ? [details.uv.buffer] : [])],
    })
  } else self.postMessage({ id, values }, { transfer: [values.buffer] })
}
