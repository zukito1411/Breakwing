// Menus use transparent offline renders of the same rigs as the flight deck.
// Keep flight-only assets separate so Canvas sockets retain their registration.
export const MECH_SPECIALS_PATH = 'assets/ui/mech-skill-icons-v2.webp'
export const DRAGOON_ICON_PATH = 'assets/ui/strike-freedom-special-v4.svg'
const suitKeys = ['godGundam', 'godGundamBurning', 'spiegel', 'wingGundam', 'epyon', 'strikeFreedom']
function suitPreviews(view: 'portrait' | 'landscape'): Readonly<Record<string, string>> {
  return Object.fromEntries(suitKeys.map(key=>[key, `assets/ships/previews/${key}-${view}-v${key.startsWith('godGundam')||key==='epyon'?9:key==='wingGundam'?8:key==='strikeFreedom'?5:4}.webp`]))
}
export const MECH_PORTRAIT_PATHS = suitPreviews('portrait')
export const MECH_LANDSCAPE_PATHS = suitPreviews('landscape')
export const MECH_REAR_PATHS: Readonly<Record<string, string>> = {
  godGundam: 'assets/ships/god-gundam.png',
  godGundamBurning: 'assets/ships/god-gundam-burning.png',
  spiegel: 'assets/ships/spiegel.png',
  strikeFreedom: 'assets/ships/sideview/strike-freedom-rear-v5.webp',
  epyon: 'assets/ships/sideview/epyon-rear-v9.webp',
  epyonDragon: 'assets/ships/sideview/epyon-dragon-rear-v8.webp',
  wingGundam: 'assets/ships/sideview/wing-gundam-rear-v7.webp',
}
export const MECH_SIDE_PATHS: Readonly<Record<string, string>> = {
  godGundam: 'assets/ships/sideview/god-gundam-flight-v4.webp',
  godGundamBurning: 'assets/ships/sideview/god-gundam-burning-flight-v5.webp',
  spiegel: 'assets/ships/sideview/spiegel-flight-v2.webp',
  strikeFreedom: MECH_LANDSCAPE_PATHS.strikeFreedom,
  epyon: MECH_LANDSCAPE_PATHS.epyon,
  epyonDragon: 'assets/ships/sideview/epyon-dragon-side-v8.webp',
  wingGundam: MECH_LANDSCAPE_PATHS.wingGundam,
}
export function isRaidMech(key: string) {
  return suitKeys.includes(key)
}
