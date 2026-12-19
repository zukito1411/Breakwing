import type { Player } from './types'

type Pilot = Pick<Player, 'score' | 'partnerPoints'>

// Shared events are already credited to both pilots. Only individual events
// (pickup, contact) need a matching credit in the other pilot's team ledger.
export function creditPilot(target: Pilot, points: number, first: Pilot, second?: Pilot | null) {
  target.score += points
  const other = target === first ? second : first
  if (second && other) other.partnerPoints = (other.partnerPoints ?? 0) + points
}

export function teamScore(first: Pilot, second?: Pilot | null) {
  return Math.max(first.score + (first.partnerPoints ?? 0),
    second ? second.score + (second.partnerPoints ?? 0) : 0)
}
