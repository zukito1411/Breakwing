import {
  Bone, BufferGeometry, Color, DetachedBindMode, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh,
  Matrix4, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, Skeleton, SkinnedMesh, Sphere,
  Uint16BufferAttribute, Vector3,
} from 'three'

// X, Z, duty (marshal, technician, patrol), standing height in deck units.
// The tool teams face the equipment carts. Patrols stay inside the aisles.
const stations = [
  [-21,16,0,5.25],[21,16,0,5.02],[-30,40,1,5.18],[30,37,1,5.32],
  [-25,-23,2,5.12],[28,-46,2,5.38],[-30,-83,1,5.04],[30,-80,1,5.21],
  [-24,-120,2,5.26],[26,-145,2,5.08],
]
const rubber=0x141d29, slate=0x35455b, trim=0xd8edf3, glass=0x102637, baton=0xffb923
const suits=[0xffb122,0xf46135,0x4196df]
const sides=[-1,1]
type Ring = [height:number, width:number, depth:number, forward?:number, lateral?:number, parentWeight?:number]

// Sculpt in centimetres around joint pivots. Each loop follows the changing
// cross-section and centreline of the body. Blend the fabric across joints,
// keeping hard items like the visor, soles and tools rigid.
function buildCrew() {
  const bones:Bone[]=[], xyz:number[]=[], colors:number[]=[], finish:number[]=[], indices:number[]=[]
  const joints:number[]=[], weights:number[]=[], tint=new Color(), origin=new Vector3()
  function joint(parent:Bone|null,name:string,x=0,y=0,z=0) {
    const bone=new Bone()
    bone.name=name
    bone.position.set(x,y,z)
    parent?.add(bone)
    bones.push(bone)
    return bone
  }
  function form(bone:Bone,paint:number,loops:Ring[],segments=8) {
    const own=bones.indexOf(bone), parent=bone.parent ? bones.indexOf(bone.parent as Bone) : own
    bone.getWorldPosition(origin)
    tint.setHex(paint)
    const roughness=paint===glass ? .14 : paint===trim ? .31 : paint===rubber ? .78 : .59
    const emission=paint===baton ? 2.8 : paint===trim ? .22 : 0
    for(let row=0;row<loops.length;row++) {
      const [y,w,d,z=0,x=0,blend=0]=loops[row], start=xyz.length/3
      for(let i=0;i<segments;i++) {
        const a=i*2*Math.PI/segments
        xyz.push(origin.x+x+w*Math.cos(a),origin.y+y,origin.z+z+d*Math.sin(a))
        colors.push(tint.r,tint.g,tint.b)
        finish.push(roughness,emission)
        joints.push(own,parent,0,0)
        weights.push(1-blend,blend,0,0)
        if(row) {
          const u=start+i,v=start+(i+1)%segments
          indices.push(u-segments,u,v,v,v-segments,u-segments)
        }
      }
    }
  }
  const people=stations.map(([, , role])=>{
    const suit=suits[role]
    const base=joint(null,'base')
    const hips=joint(base,'hips',0,92)
    const spine=joint(hips,'spine',0,10)
    const neck=joint(spine,'neck',0,53,2)
    // Pelvis, webbing belt, waist, rib cage, deltoids and sloping shoulders.
    form(hips,slate,[[-9,7,6],[-5,15,11,-1],[3,17,12,-1],[12,15,10]])
    form(hips,rubber,[[8,16,11],[9,17,12],[15,17,12],[16,15,10]])
    form(spine,suit,[[2,14,9,0,0,.8],[8,16,11],[17,15,11],[32,19,13,1],[42,21,12],[47,17,10],[52,7,7]],12)
    form(spine,trim,[[19,16.4,12,.2],[22,17.3,12.5,.4]],12)
    form(spine,slate,[[9,10,4,-10],[14,13,6,-11],[39,13,6,-11],[45,9,4,-9],[46,0,0,-8]])
    form(spine,trim,[[29,11,2,-16],[32,11,2,-16]])
    form(spine,rubber,[[48,10,9],[51,10,9],[52,7,7],[57,6,6]])
    // Helmet shell, jaw guard, curved face shield and glint along the brow.
    form(neck,suit,[[0,5,7,2],[4,10,11,1],[13,11,12],[20,10,11],[24,6,7],[25,0,0]],12)
    form(neck,glass,[[4,5,4,9],[8,10,6,7],[16,11,7,6],[18,8,5,6]],12)
    form(neck,0x96daef,[[14,8,3.5,10],[15,9,3.6,10]],10)
    form(neck,slate,[[1,6,6,3],[4,8,7,5],[6,7,5,8]])
    const limbs=sides.map(side=>{
      const arm=joint(spine,'shoulder',side*20,42)
      const elbow=joint(arm,'elbow',0,-31)
      const thigh=joint(hips,'hip',side*9)
      const knee=joint(thigh,'knee',0,-41)
      const ankle=joint(knee,'ankle',0,-42)
      form(neck,slate,[[6,2,3,0,side*10],[9,3,5,0,side*10],[16,3,5,0,side*10],[19,0,0,0,side*10]],6)
      form(spine,trim,[[20,2,1,10.6,side*8],[31,2.4,1.6,12.6,side*9],
        [41,2.6,1.7,12,side*10],[47,2.5,2,8,side*12],[49,2.4,2,3,side*12],[50,2,1,0,side*12]],6)
      form(hips,slate,[[4,3,4,3,side*16],[6,4,6,3,side*16],[14,4,6,3,side*16],[16,2,3,3,side*16]],6)
      // Flight suit sleeves, reinforced elbow, gauntlet and thumb.
      form(arm,suit,[[-32,5,5],[-21,6,7,1],[-10,7,7],[0,8,8],[6,6,6,0,-side*2],[8,0,0,0,-side*4]])
      form(arm,trim,[[-13,7.5,7.5],[-9,8,8]])
      form(elbow,slate,[[-26,4,4],[-15,5,6],[-7,6,7],[0,6,6,0,0,.4],[5,5,6,0,0,.85]])
      form(elbow,suit,[[-24,5,5],[-20,5.4,5.5]])
      form(elbow,rubber,[[-39,0,0,2],[-37,4,5,2],[-31,5,6,1],[-25,4,5],[-23,5,5]])
      form(elbow,rubber,[[-35,1,2,5,-side*3],[-30,2,3,5,-side*3],[-27,1,2,3,-side*2]],5)
      if(role===0) {
        form(elbow,rubber,[[-46,2,2],[-34,2,2]],6)
        form(elbow,baton,[[-78,0,0],[-76,2.6,2.6],[-47,2.6,2.6],[-45,2,2]],6)
      }
      // Thigh narrows towards the patella, calf bulges behind the shin.
      form(thigh,slate,[[-42,6,7],[-32,7,8,1],[-13,9,10,1],[0,9,10],[7,7,8,0,0,.5]])
      form(thigh,suit,[[-27,8.2,9.5,1],[-23,8.7,10,1]])
      form(knee,slate,[[-36,5,6],[-27,5.5,7,-1],[-14,7,9,-2],[-6,6,7],[0,6.5,7,0,0,.4],[5,6,7,0,0,.85]])
      form(knee,rubber,[[-7,4,2,6],[-3,6,4,6],[4,6,3,7],[8,3,1,6]],6)
      form(knee,trim,[[-28,6,7.5,-1],[-25,6.5,8,-1]])
      form(ankle,rubber,[[-9,7,15,6],[-6,7.5,15,6],[-2,7,13,5],[2,6,9,1],[10,6,7],[11,5,6]])
      return {side,arm,elbow,thigh,knee,ankle}
    })
    base.updateMatrixWorld(true)
    return {base,hips,spine,neck,limbs}
  })
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setAttribute('finish',new Float32BufferAttribute(finish,2))
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(joints,4))
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh=new SkinnedMesh(geometry,new MeshStandardMaterial({
    vertexColors:true,roughness:.6,metalness:.12,emissive:0x0b0e13,
  }))
  // Glass, fabric and reflective strips catch the actual hangar lights
  // differently. Only the signal wands and safety tape carry a glow.
  mesh.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 finish; varying vec2 vFinish;\n'+shader.vertexShader.replace(
      '#include <color_vertex>', '#include <color_vertex>\n vFinish=finish;')
    shader.fragmentShader='varying vec2 vFinish;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFinish.x;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vFinish.y*diffuseColor.rgb;')
  }
  // Local bone palettes stay outside the scene tree. The renderer never
  // walks these hierarchies during combat or while the crew is paused.
  mesh.bindMode=DetachedBindMode
  mesh.bind(new Skeleton(bones),new Matrix4())
  mesh.boundingSphere=new Sphere(new Vector3(0,3,-60),115)
  mesh.frustumCulled=false
  return {mesh,people}
}

export function createDeckCrew() {
  const {mesh,people}=buildCrew()
  const shade=new InstancedMesh(new PlaneGeometry(3.6,4.4).rotateX(-Math.PI/2),new ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 p;
      void main(){ float a=max(0.,1.-dot(p,p)); gl_FragColor=vec4(.006,.011,.021,.68*a*a); }`,
  }),stations.length)
  shade.instanceMatrix.setUsage(DynamicDrawUsage)
  shade.frustumCulled=false
  mesh.add(shade)
  const pose=new Matrix4()
  let previous=-1
  function update(clock:number) {
    if(clock===previous)return
    previous=clock
    for(let i=0;i<people.length;i++) {
      const [x,z,role,height]=stations[i], {base,hips,spine,neck,limbs}=people[i]
      const side=Math.sign(x), t=clock+i*2.8, scale=height/180
      const travel=role===2 ? 13*Math.sin(t*.26) : 0
      const velocity=role===2 ? Math.cos(t*.26) : 0
      const gait=Math.min(1,Math.abs(velocity)*4)
      const stride=travel/scale*Math.PI/63
      const facing=role===0 ? -side*.48 : role===1 ? side*1.39 : side*Math.acos(Math.max(-1,Math.min(1,velocity*5)))
      base.scale.setScalar(scale)
      base.position.set(x,.12,z+travel)
      base.rotation.y=facing
      shade.setMatrixAt(i,pose.makeTranslation(x,.23,z+travel-.25))
      hips.position.set(gait*2.6*Math.cos(stride),91-gait*(1.5+5.5*Math.sin(stride)**2),0)
      spine.rotation.set(role===1 ? .27+.07*Math.sin(t*1.9) : .055+.014*Math.sin(t*2),
        .12*gait*Math.sin(stride),.03*Math.sin(t*1.4))
      neck.rotation.set(role===1 ? .16 : -.07,.31*Math.sin(t*1.24),.04*Math.sin(t))
      for(const {side:s,arm,elbow,thigh,knee,ankle} of limbs) {
        // Solve each leg from the moving pelvis to the sole. During the
        // support half-cycle the foot travels backwards at deck speed.
        const step=s*Math.sin(stride)
        const swing=Math.max(0,s*Math.cos(stride)*Math.sign(velocity))
        const forward=gait*63/Math.PI*Math.asin(step)+(1-gait)*s*6
        const down=hips.position.y-9-12*gait*swing*swing
        const bend=Math.acos(Math.max(-1,Math.min(1,(down*down+forward*forward-41*41-42*42)/(2*41*42))))
        const hip=-Math.atan2(forward,down)-Math.atan2(42*Math.sin(bend),41+42*Math.cos(bend))
        thigh.rotation.set(hip,0,s*(.085-.06*gait))
        knee.rotation.x=bend
        ankle.rotation.set(-hip-bend,s*.1,-thigh.rotation.z)
        if(role===0) {
          const cue=Math.sin(clock*2.8+i*.25)
          arm.rotation.set(-.26,0,s*(1.62+.43*cue),'ZXY')
          elbow.rotation.set(-.34,0,s*(.67+.24*cue))
        } else if(role===1) {
          arm.rotation.set(-.67-.23*Math.sin(t*2+s),0,s*.17)
          elbow.rotation.set(-1.14+.31*Math.sin(t*2+s),0,-s*.54)
        } else {
          arm.rotation.set(.42*gait*step+.12,0,s*.12)
          elbow.rotation.set(-.47-.16*gait*step,0,0)
        }
      }
      base.updateMatrixWorld(true)
    }
    shade.instanceMatrix.needsUpdate=true
  }
  update(0)
  return {mesh,update,dispose(){
    mesh.removeFromParent()
    mesh.skeleton.dispose()
    mesh.geometry.dispose()
    mesh.material.dispose()
    shade.geometry.dispose()
    shade.material.dispose()
    shade.dispose()
  }}
}
