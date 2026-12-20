import { atmosphereNoise, bakeAtmosphereCloud, bakeCloudDensity, bakePlanetTerrain, bakePlanetWater,
  type PlanetAtmosphereKind } from './planetAtmosphereArt'
import { buildPlanetTerrain, createPlanetTerrainPeaks } from './planetTerrainGeometry'

export type PlanetBakeInput = { pelagic: Uint8ClampedArray; cinder: Uint8ClampedArray; needsGround: boolean }

// Preserve the Canvas gradient and its exact rounding. Only the noise and
// geometry depend on CPU arithmetic. No Pixi objects cross the worker boundary.
function bakeWorld(kind: PlanetAtmosphereKind, sky: Uint8ClampedArray, needsGround: boolean) {
  const seed = kind === 'pelagic' ? 17 : 78
  for (let y = 0; y < 512; y++) {
    const strength = Math.sin(y / 512 * Math.PI) * 19
    for (let x = 0; x < 1024; x++) {
      const density = atmosphereNoise(x / 110, y / 24, seed) - .48
      const i = (y * 1024 + x) * 4
      sky[i] += density * strength
      sky[i + 1] += density * strength
      sky[i + 2] += density * strength * 1.4
    }
  }
  // The 3D surface samples only the middle layer, and only if basalt is missing.
  const ground = needsGround ? bakePlanetTerrain(kind, 1) : undefined
  const peaks = createPlanetTerrainPeaks(kind)
  return { sky, ground, peaks, buffers: buildPlanetTerrain(kind, peaks) }
}

export function bakePlanets(input: PlanetBakeInput) {
  return {
    cloud: bakeAtmosphereCloud(), density: bakeCloudDensity(), water: bakePlanetWater(),
    pelagic: bakeWorld('pelagic', input.pelagic, input.needsGround),
    cinder: bakeWorld('cinder', input.cinder, input.needsGround),
  }
}

export type PlanetBake = ReturnType<typeof bakePlanets>
