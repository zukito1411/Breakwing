import { LANDSCAPE_VIEW_YAW, raidCameraFocal } from './raidView'

// Ground UVs, terrain vertices and vent attachments use this same world space.
// X is the flight direction, Y is altitude and Z is distance across the ground.
export const PLANET_FLIGHT_ALTITUDE = 1.6
const NADIR_HEIGHT = 4.36
const NADIR_CENTER = 2.39
const NADIR_VIEW = [1,0] as const
export const PLANET_FLIGHT_TEXTURE_SCALE = .42
// An integer number of material repeats also makes long flights wrap seamlessly.
export const PLANET_FLIGHT_PERIOD = 7 / PLANET_FLIGHT_TEXTURE_SCALE
export const PLANET_FLIGHT_SPEED = .055
export const PLANET_FLIGHT_VIEW = [Math.cos(LANDSCAPE_VIEW_YAW), -Math.sin(LANDSCAPE_VIEW_YAW)] as const
export const planetFlightTravel = (seconds: number) => seconds * PLANET_FLIGHT_SPEED % PLANET_FLIGHT_PERIOD
export const planetFlightX = (x: number, travel: number) =>
  ((x - travel + PLANET_FLIGHT_PERIOD / 2) % PLANET_FLIGHT_PERIOD + PLANET_FLIGHT_PERIOD) % PLANET_FLIGHT_PERIOD - PLANET_FLIGHT_PERIOD / 2

// The ground mesh, horizon, vent lights and cloud footprints use this
// same altitude. No screen-space scaling of the completed scene.
function surveyHeight(overhead: boolean, climb: number) {
  return (overhead ? NADIR_HEIGHT : PLANET_FLIGHT_ALTITUDE) * (1 + climb*1.65)
}

export type PlanetFlightPoint = { x: number; y: number; scale: number }
export function projectPlanetFlightPoint(x: number, altitude: number, distance: number,
  width: number, height: number, travel: number, out: PlanetFlightPoint, overhead=false, climb=0) {
  const [c, s] = overhead ? NADIR_VIEW : PLANET_FLIGHT_VIEW
  const down = surveyHeight(overhead,climb) - altitude
  if (overhead) distance-=NADIR_CENTER
  const depth = s * distance + c * down, focal = raidCameraFocal(width)
  out.scale = focal / Math.max(.025, depth)
  out.x = width / 2 + planetFlightX(x, travel) * out.scale
  out.y = height / 2 - (c * distance - s * down) * out.scale
  return out
}

// A single forward frame for the moving surface, mesh and vent attachments.
type Chase = import('./chaseView').ChaseView
export const groundTravel = (view: Chase) => view.distance * 1.42 % PLANET_FLIGHT_PERIOD
export const groundHeight = (view: Chase, climb=0) => .64 + .36 * view.cameraY + 3.25*climb
export const peakDepth = (x: number, travel: number) =>
  (x - travel + 2*PLANET_FLIGHT_PERIOD + .75) % PLANET_FLIGHT_PERIOD - .75

export function projectChasePeak(x: number, altitude: number, distance: number,
  width: number, height: number, view: Chase, out: PlanetFlightPoint, climb=0) {
  const depth = peakDepth(x, groundTravel(view))
  const lane = (distance-2.39)*2.55 + .58*Math.sin(x*2.4+distance*3.1)
  out.scale = view.focal(height) / Math.max(.08,depth)
  out.x = view.eyeX(width) + (lane-view.cameraX*.49)*out.scale
  out.y = view.eyeY(height) + (groundHeight(view,climb)-altitude)*out.scale
  return out
}

// Uniforms shared by the ocean/rock plane and the raised island geometry.
// Outside chase view the third lens component holds the cross-track origin.
export function setPlanetCamera(u: {
  uViewport:Float32Array; uView:Float32Array; uChase:Float32Array
  uAltitude:number; uTravel:number; uFocal:number
}, width:number, height:number, seconds:number, chase?:Chase, overhead=false, climb=0) {
  u.uViewport[0]=width; u.uViewport[1]=height
  u.uChase[3]=chase ? 1 : 0
  if (chase) {
    u.uFocal=chase.focal(height)
    u.uAltitude=groundHeight(chase,climb)
    u.uView[0]=0; u.uView[1]=1
    u.uChase[0]=chase.eyeX(width)/width
    u.uChase[1]=chase.eyeY(height)/height
    u.uChase[2]=chase.cameraX*.49
    u.uTravel=groundTravel(chase)
  } else {
    u.uFocal=raidCameraFocal(width)
    u.uTravel=planetFlightTravel(seconds)
    u.uView.set(overhead ? NADIR_VIEW : PLANET_FLIGHT_VIEW)
    u.uAltitude=surveyHeight(overhead,climb)
    u.uChase[2]=overhead ? NADIR_CENTER : 0
  }
}
