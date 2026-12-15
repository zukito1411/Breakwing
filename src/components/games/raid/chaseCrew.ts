import { Color, DynamicDrawUsage, InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry } from 'three'

// Two marshals, two avionics teams, and patrols between the service carts.
// Each moves entirely within the painted aisles. All suit sections, tools
// and contact patches share one geometry, one material and one submission.
const stations = [
  [-21, 16, 0], [21, 16, 0], [-31, 40, 1], [31, 37, 1],
  [-25,-23, 2], [29,-46, 2], [-32,-83, 1], [32,-86, 1],
  [-24,-120, 2], [26,-145, 2],
]
const boots=0x111a28, slate=0x324256, glass=0x0a2638, ice=0xc5e7ff
const suits=[0xffac24,0xff5935,0x359cff]
const sides=[-1,1]

export function createDeckCrew() {
  // A rounded section reads as a pressure suit even at a few pixels wide.
  const unit=new SphereGeometry(.5,8,6)
  const positions=unit.getAttribute('position')
  const shape=(v:number)=>Math.sign(v)*.5*Math.pow(Math.abs(v*2),.64)
  for(let i=0;i<positions.count;i++) {
    positions.setXYZ(i,shape(positions.getX(i)),shape(positions.getY(i)),shape(positions.getZ(i)))
  }
  const mesh=new InstancedMesh(unit,new MeshStandardMaterial({
    metalness:.15,roughness:.57,emissive:0x0b0e13,
  }),stations.length*32)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled=false
  const person=new Object3D(), limb=new Object3D(), paint=new Color()
  let count=0, painted=false, previous=-1
  function part(x:number,y:number,z:number,w:number,h:number,d:number,color:number,roll=0,pitch=0) {
    limb.position.set(x,y,z)
    limb.scale.set(w,h,d)
    limb.rotation.set(pitch,0,roll)
    limb.updateMatrix()
    mesh.setMatrixAt(count,limb.matrix.premultiply(person.matrix))
    if(!painted) mesh.setColorAt(count,paint.setHex(color))
    count++
  }
  function update(clock:number) {
    if (clock===previous) return
    previous=clock
    count=0
    for(let i=0;i<stations.length;i++) {
      const [x,z,role]=stations[i], side=Math.sign(x), suit=suits[role]
      const t=clock+i*2.8
      const walk=role===2 ? Math.cos(t*.48) : 0
      const stride=walk*Math.sin(t*5.4)
      person.position.set(x,.18,z+(role===2 ? 14*Math.sin(t*.48) : 0))
      person.rotation.y=role===0 ? -side*.39 : role===1 ? side*1.2 : Math.acos(walk)*side
      person.updateMatrix()
      const rise=Math.abs(stride)*.29
      part(.25,.03,-.42,4.2,.08,3.1,0x091321)
      part(0,4.45+rise,0,2.27,2.88,1.48,suit)
      part(0,3.18+rise,0,2.54,.55,1.6,boots)
      part(0,4.3+rise,-.96,1.76,2.12,.68,slate)
      part(0,4.05+rise,.79,2.15,.32,.13,ice)
      part(0,6.47+rise,0,1.74,1.81,1.76,suit)
      part(0,6.46+rise,.56,1.75,.92,.93,glass)
      part(0,6.69+rise,1.01,1.22,.13,.08,0x80dbff)
      part(0,7.25+rise,0,.39,.32,1.42,ice)
      for(const s of sides) {
        part(s*.89,6.42+rise,0,.45,.94,.86,slate)
        part(s*.57,5+rise,.74,.27,1.47,.15,ice)
        const step=s*stride
        part(s*.66,1.91+rise,step*.54,.98,2.85,1.03,slate,0,-step*.46)
        part(s*.66,1.38+rise,step*.78,1.02,.38,1.12,suit)
        part(s*.72,.48+Math.max(0,step)*.52,.23+step*1.18,1.08,.82,1.62,boots)
        const a=role===0 ? 1.94+.61*Math.sin(clock*3.1) : .24
        const p=role===1 ? -.96+.28*Math.sin(t*2.2+s) : role===2 ? .6*step : -.08
        const dx=s*Math.sin(a), dy=-Math.cos(a)*Math.cos(p), dz=-Math.cos(a)*Math.sin(p)
        const ax=1.32*s, ay=5.33+rise
        part(ax+dx,ay+dy,dz,.87,2.43,1.04,suit,s*a,p)
        part(ax+2.2*dx,ay+2.2*dy,2.2*dz,.92,.99,1.03,boots)
        if (role===0) part(ax+3.55*dx,ay+3.55*dy,3.55*dz,.42,2.34,.42,0xfff09d,s*a,p)
      }
    }
    mesh.count=count
    mesh.instanceMatrix.needsUpdate=true
    if (!painted && mesh.instanceColor) mesh.instanceColor.needsUpdate=true
    painted=true
  }
  return {mesh,update,dispose(){
    mesh.dispose()
    mesh.geometry.dispose()
    mesh.material.dispose()
  }}
}
