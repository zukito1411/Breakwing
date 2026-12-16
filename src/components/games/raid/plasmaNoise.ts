export const turbulence = `
  float hash(vec2 p) {
    vec3 a=fract(p.xyx*vec3(.1031,.1073,.1099));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float noise2d(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float flow(vec2 p) {
    return .57*noise2d(p)+.29*noise2d(p*2.15)+.14*noise2d(p*4.4);
  }`
