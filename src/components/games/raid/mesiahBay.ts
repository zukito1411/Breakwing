import type { BufferGeometry } from 'three'

// The worker-built Mesiah airframe has one indexed hull. Cut through the stern
// into the pressure collar, then open the roof over the forward catapult.
// The cut terminates inside solid lining so no cut edges face the pilot.
// Copy only for this carrier, leaving the playable Mesiah and its UVs intact.
export function cutMesiahBay(source: BufferGeometry) {
  const index = source.index
  if (!index) throw new Error('Expected indexed Mesiah flight hull')
  const geometry = source.clone()
  const position = source.getAttribute('position')
  const output = geometry.index!
  let length = 0
  for (let i=0; i<index.count; i+=3) {
    const a=index.getX(i), b=index.getX(i+1), c=index.getX(i+2)
    const left=Math.min(position.getX(a),position.getX(b),position.getX(c))
    const right=Math.max(position.getX(a),position.getX(b),position.getX(c))
    if (left<9 && right> -9) {
      const top=Math.max(position.getZ(a),position.getZ(b),position.getZ(c))
      const bottom=Math.min(position.getZ(a),position.getZ(b),position.getZ(c))
      const bow=Math.max(position.getY(a),position.getY(b),position.getY(c))
      if (top> -4.5 && (bottom<7.5 || bow>24)) continue
    }
    output.setX(length++,a)
    output.setX(length++,b)
    output.setX(length++,c)
  }
  geometry.setDrawRange(0,length)
  return geometry
}
