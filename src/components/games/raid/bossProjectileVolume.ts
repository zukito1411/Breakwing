import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, ShaderMaterial, SphereGeometry } from 'three'

// The same sphere batch handles plasma, iridescent membranes, tapering
// spines and clouds. Material IDs are per instance, stable across views.
export const BOSS_VOLUME = {
  squidBubble:1, squidInk:2, squidSpine:3, snakeFang:4, venomSpit:5, poisonCloud:6,
} as const

export function createProjectileVolumes() {
  const capacity=384
  const geometry=new SphereGeometry(1,16,12)
  const profile=new InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(DynamicDrawUsage)
  geometry.setAttribute('profile',profile)
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{seconds:{value:0}},
    vertexShader:`
      uniform float seconds;
      attribute vec3 profile;
      varying vec3 tint,local,params;
      varying float facing,shine;
      void main(){
        float type=profile.x, phase=profile.y+seconds*4.;
        vec3 q=position;
        if (type==3. || type==4.) {
          q.xz*=1.-.77*position.y;
          q.x+=.33*position.y*position.y;
        } else if (type==2.) {
          q.xz*=.95+.6*position.y;
        } else if (type==6.) {
          q*=.93+.105*sin(phase+position.x*7.)*sin(position.z*6.-phase+position.y*5.);
        } else if (type>0.) {
          q*=1.+.045*sin(phase+position.y*5.+position.z*3.);
        }
        vec4 p=modelViewMatrix*instanceMatrix*vec4(q,1.);
        vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
        vec3 v=normalize(-p.xyz);
        facing=max(0.,dot(v,n));
        shine=max(0.,dot(normalize(v+vec3(-.6,.8,.1)),n));
        tint=instanceColor;
        local=position;
        params=vec3(type,phase,profile.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 tint,local,params;
      varying float facing,shine;
      void main(){
        float rim=1.-smoothstep(.11,.49,facing);
        float core=pow(facing,9.),glint=pow(shine,26.);
        float type=params.x,t=params.y;
        vec3 light=tint*(.72+.35*rim)+vec3(.28*rim+.55*core+.75*glint);
        float alpha=.93;
        if(type==1.) {
          vec3 film=.53+.47*cos(vec3(.3,2.3,4.7)+facing*11.+local.y*2.+t*.31);
          light=vec3(.51,.14,.71)+film*.39+(.36*rim+.96*glint+.28*core);
          alpha=.24+.67*rim+.3*core+.58*glint;
        } else if(type==2.) {
          light=mix(vec3(.24,.026,.48),vec3(1.,.26,.49),.5+.5*local.y)+vec3(.52*core+.7*glint);
          alpha=smoothstep(-1.,-.18,local.y);
        } else if(type==3. || type==4.) {
          vec3 base=type==3. ? vec3(.35,.04,.54) : vec3(.41,.84,.08);
          vec3 tip=type==3. ? vec3(1.,.35,.48) : vec3(1.,.93,.59);
          light=mix(base,tip,local.y*.5+.5)+vec3(.24*rim+.72*glint+smoothstep(.37,1.,local.y));
        } else if(type==5.) {
          light=mix(vec3(.25,.78,.046),vec3(1.,.96,.42),rim+.85*core)+vec3(glint);
        } else if(type==6.) {
          float puff=.5+.5*sin(local.x*8.+t*.4+sin(7.*local.z))*cos(local.y*12.-t*.53);
          light=mix(vec3(.07,.38,.15),vec3(.88,1.,.32),.69*puff+.27*core);
          alpha=params.z*(.33+.4*puff)*smoothstep(.09,.8,facing);
        }
        gl_FragColor=vec4(light,min(alpha,1.));
      }`,
  })
  return {mesh:new InstancedMesh(geometry,material,capacity),profile}
}
