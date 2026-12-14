import { DataTexture, EquirectangularReflectionMapping, FloatType, LinearSRGBColorSpace,
  PMREMGenerator, RGBAFormat, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import { SHIP_LIGHTING_PALETTES } from './shipLighting'

/** Small rough-reflection probes, baked once at loading. Never capture the live
 * scene or allocate reflection framebuffers in the flight loop. */
export function prepareShipReflections(renderer: WebGLRenderer) {
  const generator = new PMREMGenerator(renderer), targets: WebGLRenderTarget[] = []
  try {
    generator.compileEquirectangularShader()
    // All seven probes share a projection. Evaluate the directional lobes
    // once per texel and reuse the factors when applying each palette.
    const width = 128, height = 64
    const lobes = new Float32Array(width * height * 6)
    for (let y = 0; y < height; y++) {
      const latitude = ((y + .5) / height - .5) * Math.PI
      const ny = Math.sin(latitude), radial = Math.cos(latitude)
      const ceiling = Math.exp(-(((ny - .68) / .15) ** 2))
      for (let x = 0; x < width; x++) {
        const longitude = ((x + .5) / width - .5) * Math.PI * 2
        const nx = radial * Math.cos(longitude), nz = radial * Math.sin(longitude)
        const i = (y * width + x) * 6
        lobes[i] = .025 + .13 * Math.max(0, ny)
        lobes[i+1] = .36 * Math.max(0, -ny)
        const cosine = Math.max(0, nx * -.61 + ny * .49 + nz * .62)
        // A small bright source above a broad penumbra resolves into a sharp
        // glint on clear coats but a wide highlight on rough plates.
        lobes[i+2] = cosine ** 24 * 1.65 + cosine ** 168 * 8
        lobes[i+3] = Math.max(0, nx * .72 - ny * .3 + nz * .55) ** 5 * .18
        lobes[i+4] = ceiling * (.45 + .55 * nz * nz) * 1.7
        // An inclined bright cloud band shows up in curved metal and glass
        // as the ship banks. Its orientation follows the rotated space probe.
        const band = ny - .38*nx + .17*nz
        const limb = band + .065*Math.sin(5*longitude)
        lobes[i+5] = Math.exp(-band*band*34) * (.4 + nx*nx)
          + Math.exp(-limb*limb*530) * (1.8 + 1.3*nx*nx)
      }
    }
    for (let preset = 0; preset < SHIP_LIGHTING_PALETTES.length; preset++) {
      const palette = SHIP_LIGHTING_PALETTES[preset]
      const pixels = new Float32Array(width * height * 4)
      for (let i = 0, j = 0; i < pixels.length; i += 4, j += 6) {
        const key = lobes[j+2] + (preset === 6 ? lobes[j+4] : 0)
        const fill = lobes[j+3] + lobes[j+5]*(preset < 4 ? 1 : preset === 6 ? 0 : .68)
        for (let channel = 0; channel < 3; channel++) {
          pixels[i + channel] = palette.sky[channel] * lobes[j]
            + palette.ground[channel] * lobes[j+1] + palette.key[channel] * key
            + palette.fill[channel] * fill
        }
        pixels[i + 3] = 1
      }
      const source = new DataTexture(pixels, width, height, RGBAFormat, FloatType)
      source.mapping = EquirectangularReflectionMapping
      source.colorSpace = LinearSRGBColorSpace
      source.needsUpdate = true
      try {
        const target = generator.fromEquirectangular(source)
        target.texture.name = 'raid-hull-reflection-' + preset
        targets.push(target)
      }
      finally { source.dispose() }
    }
    return targets
  } catch (error) {
    for (const target of targets) target.dispose()
    throw error
  } finally { generator.dispose() }
}
