import { Box3, BufferAttribute, BufferGeometry, Matrix4, Vector3, type TypedArray } from 'three'

type PackedAttribute = { array: TypedArray; size: number; normalized: boolean }
export type PackedGeometry = {
  attributes: Record<string, PackedAttribute>
  index?: TypedArray
  groups: BufferGeometry['groups']
}

export function packGeometry(geometry: BufferGeometry): PackedGeometry {
  const attributes: PackedGeometry['attributes'] = {}
  for (const [key, attribute] of Object.entries(geometry.attributes)) {
    // Intact-hull occlusion does not apply to spinning fragments.
    if (key === 'raidOcclusion') continue
    const plain = attribute instanceof BufferAttribute ? attribute : attribute.clone()
    attributes[key] = { array: plain.array, size: plain.itemSize, normalized: plain.normalized }
  }
  return { attributes, index: geometry.index?.array, groups: geometry.groups }
}

export function unpackGeometry(data: PackedGeometry) {
  const geometry = new BufferGeometry()
  for (const [key, { array, size, normalized }] of Object.entries(data.attributes))
    geometry.setAttribute(key, new BufferAttribute(array, size, normalized))
  if (data.index) geometry.setIndex(new BufferAttribute(data.index, 1))
  for (const group of data.groups) geometry.addGroup(group.start, group.count, group.materialIndex)
  return geometry
}

export type FractureInput = {
  min: number[]; max: number[]
  meshes: Array<{ geometry: PackedGeometry; matrix: number[] }>
}

export function fractureHulls(input: FractureInput) {
  const box = new Box3(new Vector3().fromArray(input.min), new Vector3().fromArray(input.max))
  return input.meshes.map(({ geometry, matrix }) => {
    // Structured cloning preserves aliases between instances of one mesh.
    // Copy only the attributes transformed in place, even in the worker.
    const baked = unpackGeometry(geometry)
    for (const name of ['position', 'normal', 'tangent']) {
      const attribute = baked.getAttribute(name)
      if (attribute) baked.setAttribute(name, attribute.clone())
    }
    baked.applyMatrix4(new Matrix4().fromArray(matrix))
    return packGeometry(fractureGeometry(baked, box))
  })
}

/** Split by structural stations, duplicating only seam vertices. Every piece
 * retains its original position, normals, UVs and paint; no fragment sprites. */
function fractureGeometry(source: BufferGeometry, box: Box3) {
  const span=new Vector3();box.getSize(span)
  const position=source.getAttribute('position'), indices=source.index
  const count=indices?.count ?? position.count, mapping=new Uint32Array(position.count*6)
  const originals:number[]=[], parts:number[]=[], output=new Uint32Array(count)
  const centers=Array.from({length:6},()=>new Vector3()), weights=new Uint32Array(6)
  for(let triangle=0;triangle<count;triangle+=3) {
    const a=indices?indices.getX(triangle):triangle
    const b=indices?indices.getX(triangle+1):triangle+1
    const c=indices?indices.getX(triangle+2):triangle+2
    const x=(position.getX(a)+position.getX(b)+position.getX(c))/3
    const y=(position.getY(a)+position.getY(b)+position.getY(c))/3
    const part=Math.min(2,Math.max(0,Math.floor((y-box.min.y)/Math.max(.001,span.y)*3)))*2+Number(x>(box.min.x+box.max.x)/2)
    for(let j=0;j<3;j++) {
      const original=j===0?a:j===1?b:c
      const key=original*6+part
      if(!mapping[key]) {
        originals.push(original);parts.push(part)
        mapping[key]=originals.length
        const center=centers[part]
        center.x+=position.getX(original);center.y+=position.getY(original);center.z+=position.getZ(original)
        weights[part]++
      }
      output[triangle+j]=mapping[key]-1
    }
  }
  for(let i=0;i<6;i++) centers[i].divideScalar(Math.max(1,weights[i]))
  const geometry=new BufferGeometry()
  for(const [name,attribute] of Object.entries(source.attributes)) {
    if(attribute instanceof BufferAttribute && attribute.normalized && attribute.array instanceof Uint8Array) {
      const bytes=new Uint8Array(originals.length*attribute.itemSize)
      for(let i=0;i<originals.length;i++)for(let c=0;c<attribute.itemSize;c++)
        bytes[i*attribute.itemSize+c]=attribute.array[originals[i]*attribute.itemSize+c]
      geometry.setAttribute(name,new BufferAttribute(bytes,attribute.itemSize,true))
      continue
    }
    const data=new Float32Array(originals.length*attribute.itemSize)
    for(let i=0;i<originals.length;i++) for(let c=0;c<attribute.itemSize;c++) data[i*attribute.itemSize+c]=attribute.getComponent(originals[i],c)
    geometry.setAttribute(name,new BufferAttribute(data,attribute.itemSize))
  }
  geometry.setIndex(new BufferAttribute(originals.length>65535 ? output : new Uint16Array(output),1))
  for(const group of source.groups) geometry.addGroup(group.start,group.count,group.materialIndex)
  const pivot=new Float32Array(originals.length*3),motion=new Float32Array(originals.length*4),spin=new Float32Array(originals.length*4)
  const extent=Math.max(span.x,span.y,span.z,.01)
  for(let i=0;i<originals.length;i++) {
    const part=parts[i],p=centers[part],side=part%2?1:-1,row=Math.floor(part/2)
    pivot.set([p.x,p.y,p.z],i*3)
    motion.set([side*extent*(.17+row*.035),(row-1)*extent*.17,extent*(part%3-1)*.15,row===1?.38:.09+row*.06],i*4)
    spin.set([.38+part*.11,side*.73,.24-row*.2,side*(.65+part*.17)],i*4)
  }
  geometry.setAttribute('raidBreakPivot',new BufferAttribute(pivot,3))
  geometry.setAttribute('raidBreakMotion',new BufferAttribute(motion,4))
  geometry.setAttribute('raidBreakSpin',new BufferAttribute(spin,4))
  return geometry
}
