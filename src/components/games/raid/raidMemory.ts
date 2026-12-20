// deviceMemory is an optional, coarse hint. Unknown phones use the conservative
// budget. Only idle resources are eligible, never visible actors or render targets.
const ram = typeof navigator === 'undefined' ? undefined :
  (navigator as Navigator & { deviceMemory?: number }).deviceMemory
const small = (ram ?? 4) <= 4
export const raidMemory = {
  idleMs: small ? 60_000 : 180_000,
  hiddenMs: small ? 5_000 : 20_000,
  inspection: small ? 2 : 4,
  idleHulls: small ? 6 : 14,
  prepared: small ? 32 : 44,
  sources: small ? 26 : 40,
}
