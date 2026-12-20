import { bakePlanets, type PlanetBakeInput } from './planetBake'

declare const self: {
  onmessage: (event: MessageEvent<PlanetBakeInput>) => void
  postMessage(message: unknown, transfer: Transferable[]): void
}

self.onmessage = ({ data }) => {
  const result = bakePlanets(data)
  const transfer: Transferable[] = [result.cloud.buffer, result.density.buffer, result.water.buffer]
  for (const world of [result.pelagic, result.cinder]) {
    transfer.push(world.sky.buffer)
    if (world.ground) transfer.push(world.ground.buffer)
    for (const array of Object.values(world.buffers)) transfer.push(array.buffer)
  }
  self.postMessage(result, transfer)
}
