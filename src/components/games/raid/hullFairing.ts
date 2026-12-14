/** Taubin smoothing in flight units. Join UV duplicates only for the
 * calculation, keeping paint coordinates and hard normal splits independent.
 * Shrinkage and tip drift are bounded even on thin tendrils. */
export function fairHull(points:Float32Array, index:Uint32Array, flight:boolean) {
  const count=points.length/3
  const welded=new Map<number,number>(), ids=new Uint32Array(count)
  for(let i=0;i<count;i++) {
    const k=i*3
    const hash=(Math.round(points[k]*100)*65536+Math.round(points[k+1]*100))*65536+Math.round(points[k+2]*100)
    const id=welded.get(hash)
    if(id===undefined)welded.set(hash,k)
    ids[i]=id??k
  }
  const neighbors=new Uint32Array(index.length*2), weights=new Float32Array(index.length*2)
  let n=0
  const sums=new Float32Array(count),temp=new Float32Array(points.length)
  for(let i=0;i<index.length;i++) {
    const a=ids[index[i]],b=ids[index[i%3===2?i-2:i+1]]
    const dx=points[a]-points[b],dy=points[a+1]-points[b+1],dz=points[a+2]-points[b+2]
    const l2=dx*dx+dy*dy+dz*dz
    // Ignore long interior bulkheads, thin bore walls and any edge
    // connecting opposite faces of the same stamped panel.
    if(l2<.01||l2>100||dx*dx+dy*dy<.01||points[a+2]*points[b+2]<0)continue
    const w=1/Math.sqrt(l2)
    neighbors[n]=a;neighbors[n+1]=b;weights[n]=w;n+=2
    sums[a/3]+=w;sums[b/3]+=w
  }
  const original=points.slice()
  for(const gain of [ .58, -.32, .57, -.32, .54 ]) {
    temp.fill(0)
    for(let j=0;j<n;j+=2){
      const a=neighbors[j],b=neighbors[j+1],w=weights[j]
      for(let k=0;k<3;k++){
        const d=(points[b+k]-points[a+k])*w
        temp[a+k]+=d
        temp[b+k]-=d
      }
    }
    for(let i=0;i<count;i++){
      const a=i*3
      if(ids[i]!==a||!sums[i])continue
      const f=gain/sums[i]
      for(let j=0;j<3;j++){
        const limit=j===2?1.8:flight?1.38:.63
        const t=a+j,delta=points[t]+temp[t]*f-original[t]
        points[t]=original[t]+Math.min(limit,Math.max(-limit,delta))
      }
    }
  }
  for(let i=0;i<count;i++)if(ids[i]!==i*3)for(let k=0;k<3;k++)points[i*3+k]=points[ids[i]+k]
}

/** Every clipped outline edge has its own UV quad(s). Share the outline
 * tangent across adjacent quads, then turn the wall normals from the upper
 * shoulder through the waist to the keel. The deck stays a separate island. */
export function roundHullRim(position:Float32Array,normal:Float32Array,deckCount:number,end:number,belt:boolean) {
  // volumeGeometry emits one quad per edge, or three for a split belt.
  const first=deckCount*2, stride=belt?12:4
  if((end-first)%stride!==0)return
  const tangents=new Map<number,number>()
  const xy=new Float32Array((end-first)/stride*4)
  const key=(i:number)=>Math.round(position[i]*1e6)*2**21+Math.round(position[i+1]*1e6)
  for(let v=first;v<end;v+=stride) {
    const i=v*3,dx=position[i+3]-position[i],dy=position[i+4]-position[i+1]
    for(let j=i;j<=i+3;j+=3) {
      const k=key(j)
      let t=tangents.get(k)
      if(t===undefined) { t=tangents.size*2; tangents.set(k,t) }
      xy[t]-=dy;xy[t+1]+=dx
    }
  }
  for(let v=first;v<end;v+=stride) {
    for(let side=0;side<2;side++) {
      const a=(v+side)*3,b=(v+stride-1-side)*3
      const t=tangents.get(key(a))!
      const length=Math.hypot(xy[t],xy[t+1]),height=position[a+2]-position[b+2]
      if(length<1e-7||height<1e-6)continue
      for(let q=0;q<stride;q+=4) {
        for(let row=0;row<2;row++) {
          const i=(v+q+(row===0 ? side : 3-side))*3
          const progress=(position[a+2]-position[i+2])/height
          // A split armor belt has a straight wall between two short
          // chamfers. Single-quad organic rims keep their continuous roll.
          const nz=belt ? q===4 ? 0 : q===0 ? (row===0 ? .55 : .18) : (row===0 ? -.18 : -.68)
            : .55-1.23*Math.max(0,Math.min(1,progress))
          const scale=Math.sqrt(Math.max(0,1-nz*nz))/length
          normal[i]=xy[t]*scale
          normal[i+1]=xy[t+1]*scale
          normal[i+2]=nz
        }
      }
    }
  }
}
