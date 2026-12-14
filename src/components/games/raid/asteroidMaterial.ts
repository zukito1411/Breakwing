/** Canonical asteroid pigment response shared by hazards, scenery and the belt. */
export const ASTEROID_SURFACE_GLSL = `
vec3 shadeAsteroid(vec3 pigment, vec3 normal, vec3 light, vec3 halfLight) {
  float day = max(0.,dot(normal,light));
  float exposed = smoothstep(.08,.57,dot(pigment,vec3(.25,.6,.15)));
  vec3 sky = vec3(.09,.12,.18)*(.65+.5*exposed);
  vec3 color = pigment*(sky+vec3(1.21,1.13,1.03)*day);
  float glint = pow(max(0.,dot(normal,halfLight)),14.);
  return color+vec3(.13,.12,.10)*glint*day*(.25+.75*exposed);
}`

/** Normalize pose-wide lighting once on the CPU for both asteroid renderers. */
export function writeOrbitalLight(sun: Float32Array, source: Float32Array, half?: Float32Array) {
  const scale = 1/Math.max(1e-12,Math.hypot(source[0],source[1],source[2]))
  const x = source[0]*scale,y = source[1]*scale,z = source[2]*scale
  sun[0] = x;sun[1] = y;sun[2] = z
  if (half) {
    const rate = 1/Math.max(1e-12,Math.hypot(x,y,z+1))
    half[0] = x*rate;half[1] = y*rate;half[2] = (z+1)*rate
  }
}
