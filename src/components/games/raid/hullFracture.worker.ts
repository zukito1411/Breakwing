import { fractureHulls, type FractureInput } from './hullFracture'

declare const self: {
  onmessage: (event: MessageEvent<{ id: number; input: FractureInput }>) => void
  postMessage(message: unknown, transfer: Transferable[]): void
}

self.onmessage = ({ data: { id, input } }) => {
  const fragments = fractureHulls(input)
  const transfer: Transferable[] = []
  for (const geometry of fragments) {
    if (geometry.index) transfer.push(geometry.index.buffer)
    for (const { array } of Object.values(geometry.attributes)) transfer.push(array.buffer)
  }
  self.postMessage({ id, fragments }, transfer)
}
