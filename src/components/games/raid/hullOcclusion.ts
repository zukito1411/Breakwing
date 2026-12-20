import { PROTECTION_BANKS, PROTECTION_STRIDE } from './liveProtectionGeometry'
import { decodeInterceptor } from './interceptorBake'
import { BufferAttribute, BufferGeometry, Mesh, Vector3, type Object3D } from 'three'
import type { FlightDetails } from './flightHullDetail'
import { BOSS_KEEL_DESIGNS } from './bossKeelDesigns'
import { roundHullRim } from './hullFairing'
import type { HullShell } from './bossUnderbody'

type Result = { lining?:Uint8Array; panels?:Required<FlightDetails> & {joints:Int8Array}; color?:Float32Array; values: Uint8Array; points?: Float32Array; details?: FlightDetails; visibility?: Uint8Array }

let worker: Worker | null = null
let serial = 0
const pending = new Map<number, { resolve(result: Result): void; reject(error: Error): void }>()
function bake(points: Float32Array, indices: Uint32Array | null, key?: string, aspect?:[number,number], nozzles?:number[][], shell?:HullShell) {
  if (!worker) {
    worker = new Worker(new URL('./hullOcclusion.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<Result & { id: number }>) => {
      pending.get(event.data.id)?.resolve(event.data); pending.delete(event.data.id)
    }
    worker.onerror = event => {
      for (const job of pending.values()) job.reject(new Error(event.message))
      pending.clear(); worker?.terminate(); worker = null
    }
  }
  return new Promise<Result>((resolve,reject) => {
    const id = serial++; pending.set(id,{ resolve,reject })
    worker!.postMessage({ id,points,indices,key,aspect,nozzles,shell }, [points.buffer,...(indices ? [indices.buffer] : [])])
  })
}

const frames = import.meta.env?.PROD
  ? import.meta.glob<string>('../../../../.flight-frames/*.bin', { eager: true, query: '?url', import: 'default' })
  : {}

async function interceptorData(key: string, nozzles: number[][]) {
  const url = frames['../../../../.flight-frames/' + key + '.bin']
  if (url && typeof DecompressionStream !== 'undefined') {
    try {
      const response = await fetch(url)
      if (response.ok && response.body) {
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
        const data = await new Response(stream).arrayBuffer()
        const length = 2 * PROTECTION_BANKS * PROTECTION_STRIDE
        const split = data.byteLength - length * Float32Array.BYTES_PER_ELEMENT
        const model = decodeInterceptor(data.slice(0, split))
        return { ...model, contours: new Float32Array(data.slice(split)) }
      }
    } catch { /* An interrupted install can reconstruct this exact frame locally. */ }
  }
  return bake(new Float32Array(0), null, key, undefined, nozzles)
}

/** The bake returns a complete mesh in flight space. No base GLB,
 * duplicate midplane, appended geometry, or additional material draw. */
export async function prepareInterceptor(key:string, nozzles:number[][]) {
  const data=await interceptorData(key,nozzles)
  const {panels,color,values}=data
  if(!panels || !color)throw new Error('Missing structural airframe for '+key)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(panels.position,3))
  geometry.setAttribute('color',new BufferAttribute(color,3))
  geometry.setAttribute('uv',new BufferAttribute(panels.uv,2))
  geometry.setAttribute('raidJoint',new BufferAttribute(panels.joints,2))
  geometry.setAttribute('raidFinish',new BufferAttribute(panels.finish,4,true))
  geometry.setAttribute('raidOcclusion',new BufferAttribute(values,4,true))
  geometry.setIndex(new BufferAttribute(panels.index instanceof Uint16Array ? panels.index : new Uint16Array(panels.index),1))
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return { geometry, contours: 'contours' in data ? data.contours : undefined }
}

/** Shared vertex cavity visibility is prepared in a worker during admission.
 * No screen-space AO pass, shadow framebuffer, or per-frame ray tracing. */
export async function prepareHullOcclusion(object: Object3D, key?: string, aspect?:[number,number]) {
  object.updateMatrixWorld(true)
  const p = new Vector3(), jobs: Promise<void>[] = []
  object.traverse(child => {
    if (!(child instanceof Mesh) || child.geometry.hasAttribute('raidOcclusion')) return
    const geometry = child.geometry, positions = geometry.getAttribute('position')
    if (!positions) return
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    // Animated limbs retain dynamic normals; do not paint rest-pose shadows on them.
    if (materials.some(material => material.userData.bossOrganicLimb)) {
      geometry.setAttribute('raidOcclusion',new BufferAttribute(new Uint8Array(positions.count*4).fill(255),4,true)); return
    }
    const points = new Float32Array(positions.count*3)
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions,i).applyMatrix4(child.matrixWorld)
      points[i*3] = p.x; points[i*3+1] = p.y; points[i*3+2] = p.z
    }
    const indices = geometry.index ? new Uint32Array(geometry.index.array) : null
    const stage = materials[0].userData.bossHullStage
    const elite = key?.match(/^eliteHull([0-4])$/)
    const { deckVertexCount, shellVertexCount } = geometry.userData
    const shell = (stage || elite) && deckVertexCount && shellVertexCount
      ? { stage: stage ?? 0, elite: elite ? Number(elite[1]) : undefined, deckVertexCount, shellVertexCount }
      : undefined
    jobs.push(bake(points,indices,key,aspect,undefined,shell).then(({ values, points:faired, details, visibility, lining }) => {
      if (details && visibility && faired) {
        const inverse=child.matrixWorld.clone().invert()
        geometry.setAttribute('position',new BufferAttribute(faired,3).applyMatrix4(inverse))
        // Smooth the procedural shell with its new coordinates. Keep the
        // artist's split normals on the UV islands in the flight meshes.
        if(aspect)geometry.computeVertexNormals()
        if(shell)roundHullRim(faired,geometry.getAttribute('normal').array,deckVertexCount,shellVertexCount,
          !!elite || !!BOSS_KEEL_DESIGNS[stage])
        appendFittings(child, details, lining)
        const all = new Uint8Array(values.length + visibility.length)
        all.set(values)
        all.set(visibility, values.length)
        values = all
      }
      // Imported GLBs can be Y-up. Store the worker's world-space sky
      // direction in mesh space so banking and instancing rotate it once.
      if (!aspect) {
        const inverse=child.matrixWorld.clone().invert()
        for(let i=0;i<values.length;i+=4) {
          p.set(values[i+1]-128,values[i+2]-128,values[i+3]-128).transformDirection(inverse)
          values[i+1]=128+Math.round(p.x*127)
          values[i+2]=128+Math.round(p.y*127)
          values[i+3]=128+Math.round(p.z*127)
        }
      }
      geometry.setAttribute('raidOcclusion', new BufferAttribute(values, 4, true))
    }))
  })
  await Promise.all(jobs)
}

/** Keep the original paint UVs and all extra attributes aligned. The appended faces share the
 * original draw, docking probes, protection mask, instancing and disposal. */
function appendFittings(mesh: Mesh, details: FlightDetails, lining?: Uint8Array) {
  const geometry = mesh.geometry, count = geometry.getAttribute('position').count
  const extra = new BufferGeometry()
  extra.setAttribute('position', new BufferAttribute(details.position, 3))
  extra.setIndex(new BufferAttribute(details.index, 1))
  extra.applyMatrix4(mesh.matrixWorld.clone().invert())
  extra.computeVertexNormals()
  const added = details.position.length / 3
  for (const name of ['position', 'normal', 'uv', 'color', 'hullWall', 'hullVentral']) {
    const source = geometry.getAttribute(name)
    if(!source)continue
    const data = new Float32Array((count + added) * source.itemSize)
    data.set(source.array)
    const offset=count*source.itemSize
    if (name==='color') data.fill(1,offset)
    if (name==='uv' && details.uv) data.set(details.uv,offset)
    if (name==='normal' || name==='position') data.set(extra.getAttribute(name).array,offset)
    geometry.setAttribute(name, new BufferAttribute(data, source.itemSize))
  }
  const finish = new Uint8Array((count + added) * 4)
  if (lining) finish.set(lining, geometry.userData.deckVertexCount * 4)
  finish.set(details.finish, count * 4)
  geometry.setAttribute('raidFinish', new BufferAttribute(finish, 4, true))
  const source = geometry.index!
  const Index = count + added >= 65535 ? Uint32Array : Uint16Array
  const index = new Index(source.count + details.index.length)
  index.set(source.array)
  for (let i = 0; i < details.index.length; i++) index[source.count+i] = details.index[i] + count
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.computeBoundingSphere()
  geometry.computeBoundingBox()
  extra.dispose()
}
