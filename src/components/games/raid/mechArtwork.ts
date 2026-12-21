// Menus use transparent offline renders of the same rigs as the flight deck.
// Keep flight-only assets separate so Canvas sockets retain their registration.
export const MECH_SPECIALS_PATH = 'assets/ui/mech-skill-icons-v2.webp'
export const FULL_BURST_ICON_PATH = 'assets/ui/strike-freedom-full-burst-v1.svg'
export const REBORNS_ICONS = ['cannon','gundam','burst'].map(name=>'assets/ui/reborns-'+name+'-v1.svg')
export const TRANS_AM_ICON_PATH = 'assets/ui/00-raiser-trans-am-v1.svg'
export const LIFTER_ICON_PATH = 'assets/ui/infinite-justice-lifter-v1.svg'
export const ASSAULT_ICON_PATH = 'assets/ui/infinite-justice-assault-v1.svg'
export const DRAGOON_ICON_PATH = 'assets/ui/strike-freedom-special-v4.svg'
const suitKeys = ['godGundam', 'godGundamBurning', 'spiegel', 'wingGundam', 'epyon', 'strikeFreedom','infiniteJustice','ooRaiser','reborns']
function suitPreviews(view: 'portrait' | 'landscape'): Readonly<Record<string, string>> {
  return Object.fromEntries(suitKeys.map(key=>[key, `assets/ships/previews/${key}-${view}-v${key==='reborns'?1:key==='ooRaiser'?2:key==='infiniteJustice'?3:key==='wingGundam'?11:key==='epyon'?10:key.startsWith('godGundam')?9:key==='spiegel'?7:6}.webp`]))
}
export const MECH_PORTRAIT_PATHS = suitPreviews('portrait')
export const MECH_LANDSCAPE_PATHS = suitPreviews('landscape')
export const MECH_REAR_PATHS: Readonly<Record<string, string>> = {
  godGundam: 'assets/ships/god-gundam.png',
  godGundamBurning: 'assets/ships/god-gundam-burning.png',
  spiegel: 'assets/ships/spiegel.png',
  reborns: 'assets/ships/sideview/reborns-rear-v1.webp',
  ooRaiser: 'assets/ships/sideview/00-raiser-rear-v2.webp',
  infiniteJustice: 'assets/ships/sideview/infinite-justice-rear-v4.webp',
  strikeFreedom: 'assets/ships/sideview/strike-freedom-rear-v6.webp',
  epyon: 'assets/ships/sideview/epyon-rear-v10.webp',
  epyonDragon: 'assets/ships/sideview/epyon-dragon-rear-v9.webp',
  wingGundam: 'assets/ships/sideview/wing-gundam-rear-v10.webp',
}
export const MECH_SIDE_PATHS: Readonly<Record<string, string>> = {
  godGundam: 'assets/ships/sideview/god-gundam-flight-v4.webp',
  godGundamBurning: 'assets/ships/sideview/god-gundam-burning-flight-v5.webp',
  spiegel: 'assets/ships/sideview/spiegel-flight-v2.webp',
  reborns: MECH_LANDSCAPE_PATHS.reborns,
  ooRaiser: MECH_LANDSCAPE_PATHS.ooRaiser,
  infiniteJustice: MECH_LANDSCAPE_PATHS.infiniteJustice,
  strikeFreedom: MECH_LANDSCAPE_PATHS.strikeFreedom,
  epyon: MECH_LANDSCAPE_PATHS.epyon,
  epyonDragon: 'assets/ships/sideview/epyon-dragon-side-v9.webp',
  wingGundam: MECH_LANDSCAPE_PATHS.wingGundam,
}
export function isRaidMech(key: string) {
  return suitKeys.includes(key)
}
