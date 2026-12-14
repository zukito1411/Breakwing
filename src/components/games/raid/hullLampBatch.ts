import {NormalBlending,BufferGeometry,DynamicDrawUsage,Float32BufferAttribute,Points,Scene,
 ShaderMaterial,Vector3,type Camera,type Object3D,type WebGLRenderer,type WebGLRenderTarget} from 'three'
import type {HullLampBinding} from './hullLampAnchors'
export const HULL_LAMP_CAPACITY=512
/** One tiny, depth-tested point batch for the entire live fleet. No point
 * lights, textures, bloom targets, geometry rebuilds or frame allocations. */
export class HullLampBatch{
 readonly geometry=new BufferGeometry()
 readonly material=new ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:NormalBlending,premultipliedAlpha:true,toneMapped:false,
  uniforms:{lampHeight:{value:1}},
  vertexShader:`attribute vec4 lampColor;attribute float lampSize;attribute float lampEnergy;
   varying vec4 glow;varying float energy;
   uniform float lampHeight;void main(){vec4 view=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*view;
    // Lift only the glow depth toward the viewer. Its screen anchor stays on
    // the fitting; nearby hull pixels must not cut the soft halo to a pinhole.
    vec4 glowDepth=projectionMatrix*vec4(view.xy,view.z+min(lampSize*.9,10.),1.);
    gl_Position.z=glowDepth.z/max(.001,glowDepth.w)*gl_Position.w;
    gl_PointSize=clamp(lampSize*lampHeight*projectionMatrix[1][1]/max(1.,-2.*view.z),1.,128.);
    energy=lampEnergy;
    glow=lampColor;}`,
  fragmentShader:`varying vec4 glow;varying float energy;
  void main() {
   vec2 offset = gl_PointCoord*2.-1.;
   float rr=dot(offset,offset);
   if(rr>=1.) discard;
   // Reconstruct the optical spread of bright emitters directly from
   // scene-linear energy before clipping. No thresholding of white paint,
   // navigation lights or HUD. Two blur widths share one depth-tested quad.
   bool flash=energy<0.;
   float radius=sqrt(rr)*(energy>0.?2.35:1.);
   float lens=1.-smoothstep(.10,.42,radius);
   float halo=max(0.,1.-radius);
   float alpha=flash?0.:min(.98,glow.a*(lens*.96+halo*halo*.60));
   vec3 tint=mix(glow.rgb,vec3(1.),lens*.18);
   float source=max(glow.r,max(glow.g,glow.b))*abs(energy);
   float excess=max(0.,source-1.);
   float spread=0.;
   if(excess>0.) {
     float kernel=(.26*exp2(-15.*rr)+.12*exp2(-4.*rr))*(1.-rr);
     spread=kernel*(excess/(.92+excess))*glow.a;
   }
   gl_FragColor=vec4(tint,alpha);
   #include <colorspace_fragment>
   gl_FragColor.rgb=gl_FragColor.rgb*(alpha+spread);
   gl_FragColor.a=alpha+(1.-alpha)*spread*.43;
  }`,
 })
 readonly points=new Points(this.geometry,this.material)
 private readonly positions=new Float32BufferAttribute(new Float32Array(HULL_LAMP_CAPACITY*3),3).setUsage(DynamicDrawUsage)
 private readonly colors=new Float32BufferAttribute(new Float32Array(HULL_LAMP_CAPACITY*4),4).setUsage(DynamicDrawUsage)
 private readonly sizes=new Float32BufferAttribute(new Float32Array(HULL_LAMP_CAPACITY),1).setUsage(DynamicDrawUsage)
 private readonly energy=new Float32BufferAttribute(new Float32Array(HULL_LAMP_CAPACITY),1).setUsage(DynamicDrawUsage)
 private readonly attributes=[this.positions,this.colors,this.sizes,this.energy]
 private readonly ranges=this.attributes.map(()=>({start:0,count:0}))
 private readonly point=new Vector3()
 private readonly pulse=new Float32Array(3)
 count=0
 constructor(){
  this.geometry.setAttribute('lampEnergy',this.energy)
  this.geometry.setAttribute('position',this.positions);this.geometry.setAttribute('lampColor',this.colors);this.geometry.setAttribute('lampSize',this.sizes)
  this.geometry.setDrawRange(0,0);this.points.frustumCulled=false;this.points.renderOrder=20;this.points.visible=false
 }
 begin(seconds:number,height:number,dpr:number,reduced:boolean){
  this.clear();this.material.uniforms.lampHeight.value=height*dpr
  for(let i=0;i<2;i++){
   const crest=Math.max(0,Math.cos(seconds*Math.PI*2/2.8+i*Math.PI*.8))
   this.pulse[i]=reduced ? .5 :.28+.72*crest*crest
  }
  this.pulse[2]=reduced ? .85 :.78+.22*Math.cos(seconds*Math.PI*2/4.8)
 }
 add(object:Object3D,bindings:readonly HullLampBinding[],size:number,opacity:number){
  if(!bindings.length||opacity<.03||this.count>=HULL_LAMP_CAPACITY)return
  object.updateWorldMatrix(true,true)
  this.addPrepared(bindings,size,opacity)
 }
 addPrepared(bindings:readonly HullLampBinding[],size:number,opacity:number){
  if(!bindings.length||opacity<.03||this.count>=HULL_LAMP_CAPACITY)return
  for(const binding of bindings)for(const site of binding.sites){
   if(this.count>=HULL_LAMP_CAPACITY)return
   this.point.set(site.point[0],site.point[1],site.point[2]).applyMatrix4(binding.mesh.matrixWorld)
   const spec=site.spec,core=spec.channel===2,diameter=Math.max(core?12:4.5,Math.min(core?30:7,size*spec.size*(core?2.2:1.7)))
   this.positions.setXYZ(this.count,this.point.x,this.point.y,this.point.z)
   this.sizes.setX(this.count,core ? diameter*2.35 : diameter)
   this.energy.setX(this.count,core ? 8*spec.strength*this.pulse[2]*opacity : 0)
   this.colors.setXYZW(this.count,site.rgb[0],site.rgb[1],site.rgb[2],opacity*spec.strength*this.pulse[spec.channel])
   this.count++
  }
 }
 // Bright muzzle flashes and blasts reuse the same point batch as the
 // reactors. The Canvas/Pixi pass already draws their sharp centers.
 addFlashes(positions:Float32Array,colors:Float32Array) {
  for(let i=0;i<positions.length && this.count<HULL_LAMP_CAPACITY;i+=4){
   const energy=colors[i+3]
   if(energy*Math.max(colors[i],colors[i+1],colors[i+2])<=1)continue
   const j=this.count++
   this.positions.setXYZ(j,positions[i],positions[i+1],positions[i+2])
   this.sizes.setX(j,Math.min(118,positions[i+3]*1.26))
   this.colors.setXYZW(j,colors[i],colors[i+1],colors[i+2],.87)
   this.energy.setX(j,-energy)
  }
 }
 clear(){this.count=0;this.points.visible=false;this.geometry.setDrawRange(0,0)}
 present(){
  this.geometry.setDrawRange(0,this.count);this.points.visible=this.count>0
  if(!this.count)return
  for(let i=0;i<this.attributes.length;i++){
   const attribute=this.attributes[i],range=this.ranges[i]
   range.start=0;range.count=this.count*attribute.itemSize
   attribute.clearUpdateRanges();attribute.updateRanges.push(range);attribute.needsUpdate=true
  }
 }
 async prepare(renderer:WebGLRenderer,camera:Camera,target:WebGLRenderTarget){
  const parent=this.points.parent,scene=new Scene(),previous=renderer.getRenderTarget()
  scene.add(this.points);this.points.visible=true;this.geometry.setDrawRange(0,1)
  try{await renderer.compileAsync(scene,camera);renderer.setRenderTarget(target);renderer.render(scene,camera)}
  finally{renderer.setRenderTarget(previous);this.points.removeFromParent();parent?.add(this.points);this.points.visible=false;this.geometry.setDrawRange(0,0)}
 }
 destroy(){this.points.removeFromParent();this.geometry.dispose();this.material.dispose()}
}
