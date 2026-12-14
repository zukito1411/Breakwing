import {
  AdditiveBlending, BufferGeometry, DoubleSide, DynamicDrawUsage,
  Float32BufferAttribute, Mesh, ShaderMaterial,
} from 'three'
import type { FlightBolt } from './chaseView'

/** One depth-tested batch. A ribbon spans the bolt's last few metres in
 * flight space. Perspective and the depth buffer resolve which hulls it
 * passes in front of, including near misses beside the camera. */
export function createChaseTracers() {
  const geometry = new BufferGeometry()
  const count=768
  const vertices=new Float32BufferAttribute(count*4*3,3).setUsage(DynamicDrawUsage)
  const params=new Float32BufferAttribute(count*4*3,3).setUsage(DynamicDrawUsage)
  const tint=new Float32BufferAttribute(count*4*3,3).setUsage(DynamicDrawUsage)
  const indices=[]
  for (let i=0;i<count*4;i+=4) indices.push(i,i+1,i+2,i+2,i+1,i+3)
  geometry.setAttribute('position',vertices)
  geometry.setAttribute('shape',params)
  geometry.setAttribute('tint',tint)
  geometry.setIndex(indices)
  const material=new ShaderMaterial({
    depthWrite:false,transparent:true,premultipliedAlpha:true,side:DoubleSide,blending:AdditiveBlending,
    vertexShader:`
      attribute vec3 shape,tint;
      varying vec3 ribbon,glow;
      void main() {
        ribbon=shape;
        glow=tint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ribbon,glow;
      void main() {
        float cap=max(0.,max(-ribbon.y,ribbon.y-ribbon.z));
        float r2=dot(vec2(ribbon.x,cap),vec2(ribbon.x,cap));
        float a=clamp(ribbon.y/max(.01,ribbon.z),0.,1.);
        float body=exp(-r2*13.)*mix(.24,.95,a);
        float tip=exp(-r2*5.-abs(ribbon.y-ribbon.z)*2.);
        float white=exp(-r2*84.)*(.12+.87*a);
        // Composite over the separate starfield canvas. Empty parts of this
        // additive ribbon must contribute zero alpha as well as zero light.
        float halo=exp(-r2*4.6)*(.12+.2*a);
        vec3 light=(glow*(body+.8*tip+halo)+vec3(white))*(1.-smoothstep(.56,1.,r2));
        gl_FragColor=vec4(light,clamp(max(light.r,max(light.g,light.b)),0.,1.));
      }`,
  })
  const mesh=new Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  function update(bolts:readonly FlightBolt[],height:number,focal:number) {
    mesh.visible=bolts.length>0
    if (!mesh.visible) return
    let index=0
    for (const b of bolts) {
      const warm=b.kind==='spread'||b.kind==='scatter'
      const red=b.hostile||warm?1:.08
      const green=b.hostile?.21:warm?.55:.69
      const blue=b.hostile?.065:warm?.09:1
      const ax=b.tailX/b.tailDistance,ay=b.tailY/b.tailDistance
      const bx=b.worldX/b.distance,by=b.worldY/b.distance
      const len=Math.hypot(bx-ax,by-ay)
      const dx=len>.00001?(bx-ax)/len:0,dy=len>.00001?(by-ay)/len:-1
      const radius=Math.max(3/height,(b.hostile?.038:b.kind==='laser'?.034:.024)/Math.sqrt(b.distance))
      for(let j=0;j<4;j++) {
        const head=j>=2, side=j%2?1:-1, end=head?1:-1
        const distance=head?b.distance:b.tailDistance
        const x=(head?bx:ax)+radius*(end*dx-side*dy)
        const y=(head?by:ay)+radius*(end*dy+side*dx)
        vertices.setXYZ(index,x*distance*height,-y*distance*height,(1-distance)*focal)
        params.setXYZ(index,side,head?len/radius+1:-1,len/radius)
        tint.setXYZ(index++,red,green,blue)
      }
    }
    geometry.setDrawRange(0,index/4*6)
    for (const attr of [vertices,params,tint]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,index*3)
      attr.needsUpdate=true
    }
  }
  return {mesh,update,dispose(){geometry.dispose();material.dispose()}}
}
