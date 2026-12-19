import { Euler, Matrix4, Vector3 } from 'three'
import { Armor } from './mechArmor'

// GN-0000 + GNR-010. The aircraft fairings share the same porcelain as the suit.
export const white=0xf7faff, pearl=0xdce3f1, mist=0xbac7dc, seam=0x677693
export const royal=0x344cce, blue=0x293eb5, indigo=0x192979, azur=0x506fec
export const ruby=0xbd0928, red=0xe61439, scarlet=0xff3540, gold=0xffb214, sun=0xffde45
export const black=0x0d1020, gap=0x050812, ink=0x222536, steel=0x42495c, alloy=0x818ba1
export const aqua=0x19ffd0, jade=0x00b580, glass=0x00594c, lime=0xbce941
type Pt=[number,number,number]
const quarter=Math.PI/2

export class Kit extends Armor {
  constructor(){super(1.32)}
  fit(piece:Kit,at:Pt,angles:Pt=[0,0,0],side=1){
    const m=new Matrix4().makeRotationFromEuler(new Euler(...angles)).setPosition(...at)
    if(side<0)m.premultiply(new Matrix4().makeScale(-1,1,1))
    this.attach(piece,m)
  }
  pair(half:Kit){
    this.fit(half,[0,0,0])
    this.fit(half,[0,0,0],[0,0,0],-1)
  }
  line(tint:number,r:number,...points:Pt[]){
    for(let i=1;i<points.length;i++)this.tube(tint,points[i-1],points[i],r,r,5)
  }
  // A deep optical stack with a ground rim and curved cover.
  condenser(x:number,y:number,z:number,r:number,kind:'ear'|'joint'|'sword'='joint'){
    const lens=new Kit(), green=kind==='joint'
    const ring=kind==='ear'?white:steel
    lens.socket(0,0,0,r,[[1,.49,ring],[1,.04,ring],[.94,-.045,kind==='ear'?pearl:ink],
      [.855,-.06,black],[.829,.04,gap],[.778,.02,green?0x596727:glass],[.735,0,black],[.68,.04,ink]],32)
    lens.socket(0,0,0,r,[[.762,.025,green?0x384818:0x00342e],[.718,-.061,green?0x688d1a:glass],
      [.62,-.15,green?0x405a0c:0x006358],[.527,-.204,green?0x607e19:0x006a5a],
      [.48,-.225,green?0x96b02b:jade],[.454,-.236,green?0x697e16:glass],
      [.352,-.266,green?0x87ad1d:0x00826c],[.215,-.296,green?lime:jade],
      [.135,-.303,green?0x92c112:0x009a81]],36)
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6, p=Math.cos(t),q=Math.sin(t)
      lens.tube(i%3===0?alloy:black,[p*r*.871,q*r*.871,-.061*r],[p*r*.941,q*r*.941,-.048*r],r*.014)
    }
    this.fit(lens,[x,y,z],[0,-quarter,0])
  }
  // Raised stencil strips, legible at model-viewer scale without a texture.
  caution(x:number,y:number,z:number,size=1,c=seam,tilt=0){
    const a=new Kit()
    for(const [u,v,w,h] of [[0,0,.56,1.02],[.9,0,2.7,.26],[.9,-.57,1.81,.21],[3,-.57,.68,.21]])
      a.inlay(c,.001,[[u*size,v*size],[(u+w)*size,v*size],[(u+w)*size,(v-h)*size],[u*size,(v-h)*size]])
    this.fit(a,[x,y,z],[0,0,tilt])
  }
}

export function axle(a:Kit,x:number,y:number,z:number,r:number){
  a.tube(ink,[-x,y,z],[x,y,z],r,r,24)
  for(const s of [-1,1]){
    for(const [p,q,c] of [[0,.08,steel],[.08,.12,black],[.12,.15,alloy],[.15,.18,steel],[.18,.195,ink]])
      a.tube(c,[s*(x+p*r),y,z],[s*(x+q*r),y,z],r*(1-p*2.4),r*(1-p*2.4),20)
  }
}

// Split the joint around the actual strut so it can flex without stretching.
export function strut(a:Kit,from:Pt,to:Pt,r:number){
  const p=new Vector3(...from),q=new Vector3(...to)
  const lerp=(u:number):Pt=>p.clone().lerp(q,u).toArray()
  a.tube(alloy,from,to,r*.64)
  for(const [l,u,w,c] of [[0,.44,1,steel],[.41,.5,1.1,ink],[.5,.54,.91,mist],[.9,1,1,black]])
    a.tube(c,lerp(l),lerp(u),r*w)
}
