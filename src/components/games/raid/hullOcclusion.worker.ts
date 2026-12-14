import { sculptFlight } from './airframeDesigns'
import { buildInterceptor } from './interceptor'
import { sculptHostile } from './hostileDesigns'
import { fairHull } from './hullFairing'
import { projectHull } from './hullOcclusionBake'
import { fitUnderbody, type HullShell } from './bossUnderbody'

type Request = { shell?:HullShell; id:number; nozzles?:number[][]; points:Float32Array; indices:Uint32Array|null; key?:string; aspect?:[number,number] }

self.onmessage = (event: MessageEvent<Request>) => {
  const { id, points, indices, key, aspect } = event.data
  if (key && event.data.nozzles) {
    const panels=buildInterceptor(key,event.data.nozzles)
    const {position,index,uv,finish}=panels
    const values=projectHull(position,index,true).shade(position)
    // Preserve linear livery under the neutral panel map. Glass and lamps
    // take their own color from raidFinish in both renderers.
    const color=new Float32Array(position.length)
    for(let i=0; i<values.length; i++) {
      for(let j=0;j<3;j++)color[3*i+j]=finish[4*i+3] ? 1 : (finish[4*i+j]/255)**2
    }
    self.postMessage({id,values,panels,color},{transfer:[
      values.buffer,position.buffer,index.buffer,uv.buffer,finish.buffer,color.buffer,
    ]})
    return
  }
  // Painted enemies are unit-sized until assembled. Use the same coordinate
  // frame as the flight meshes to keep fairing tolerances independent of scale.
  if (aspect) for(let i=0;i<points.length;i++)points[i]*=288
  if(key && indices)fairHull(points,indices,!aspect)
  const projection = projectHull(points, indices)
  const details = key ? (aspect ? sculptHostile(key,aspect,projection.deck) : sculptFlight(key, projection.deck)) : undefined
  if (details) projection.stamp(details.position, details.index)
  const values = projection.shade(points)
  if (details) {
    const visibility = projection.shade(details.position)
    if(aspect) {
      for(let i=0;i<points.length;i++)points[i]/=288
      for(let i=0;i<details.position.length;i++)details.position[i]/=288
    }
    // The upper deck, its fittings and shadow bake stay at the release pose.
    const lining = aspect && event.data.shell ? fitUnderbody(points, aspect, event.data.shell) : undefined
    self.postMessage({ id, values, points, details, visibility, lining }, {
      transfer: [values.buffer, points.buffer, details.position.buffer, details.index.buffer, details.finish.buffer, visibility.buffer,
        ...(lining ? [lining.buffer] : []), ...(details.uv ? [details.uv.buffer] : [])],
    })
  } else self.postMessage({ id, values }, { transfer: [values.buffer] })
}
