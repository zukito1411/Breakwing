// Stage 1 normally approaches its boss after 90 seconds of cruise.
export const CRUISE_FLYBY_START = 38
export const GRACE_FLYBY_START = 42.2
export const GRACE_FLYBY_LENGTH = 9.7
export const ASTROPHAGE_START = GRACE_FLYBY_START + GRACE_FLYBY_LENGTH + .25
export const ASTROPHAGE_DURATION = 13
export const STAGE_ONE_CRUISE_SEQUENCE_END = ASTROPHAGE_START + ASTROPHAGE_DURATION

// One pose per existing scenery hull, shared by its anchor and shader.
// The classic views keep their authored lanes, lighting and scale.
export class CruisePass {
  constructor(private readonly side:-1|1) {}
  x=0
  y=0
  size=0
  alpha=1
  pitch=0
  yaw=0
  exposure=.52
  distanceKm=180

  sample(progress:number, width:number, height:number, lane:number, scale:number, yaw:number,
    chase?:import('./chaseView').ChaseView) {
    const span=Math.min(width,height)
    if(!chase) {
      this.size=span*scale
      this.x=width*lane
      this.y=-this.size*.7+(height+this.size*1.4)*progress
      this.alpha=1
      this.pitch=0
      this.yaw=yaw
      this.exposure=.52
      this.distanceKm=180
      return
    }
    // Approach on parallel courses either side of the pilot. Range one
    // crosses the fighter plane. Continue past it and out beside the lens.
    const side=this.side
    const remaining=1-progress
    const range=.16+5.05*remaining+4.8*remaining**3
    const near=1/(1+.22*range*range)
    const lateral=side*width*.336-Math.tanh(chase.cameraX)*width*.051
    const below=height*(.15+side*.048+(chase.cameraY-.407)*.34)
    this.x=chase.eyeX(width)+lateral/range
    this.y=chase.eyeY(height)+below/range
    this.size=span*scale*1.82/range
    this.distanceKm=18*range
    // Local +Y is the bow. Bring it towards the viewer, then bank the
    // dorsal panels into the light. Perspective reveals the flank on exit.
    this.pitch=Math.PI*.5+.04
    this.yaw=Math.PI+side*(.43+(chase.reduced ? 0 : .16*Math.sin(progress*4)))
    this.exposure=.7+.52*near
    const fade=Math.min(1,progress*12,remaining*18)
    this.alpha=fade*fade*(3-2*fade)
  }
}
