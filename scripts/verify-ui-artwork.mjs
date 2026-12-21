import { existsSync, statSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Fail production builds before a Netlify deploy or signed Android release
// if the shared menu artwork was not copied from public/ into dist/.
const campaignBossAssets = JSON.parse(readFileSync('docs/campaign-boss-art-manifest.json', 'utf8')).assets
const bankingRegistrations = JSON.parse(readFileSync('src/components/games/raid/bankingAnchors.json', 'utf8'))
const modelKeys=Object.keys(JSON.parse(readFileSync('public/assets/ships/models/v1/manifest.json','utf8')))
const mechs=['godGundam','godGundamBurning','spiegel','wingGundam','epyon','strikeFreedom','infiniteJustice','ooRaiser','reborns']
const required = [
  ...['cannon','gundam','burst'].map(name=>'assets/ui/reborns-'+name+'-v1.svg'),
  'assets/ships/reborns-cavity-v4.webp',
  'assets/ships/sideview/reborns-launch-v4.webp',
  'assets/ships/sideview/reborns-rear-v4.webp',
  'assets/ships/00-raiser-cavity-v1.webp',
  'assets/ships/sideview/00-raiser-launch-v2.webp',
  'assets/ships/sideview/00-raiser-rear-v2.webp',
  ...mechs.flatMap(key=>['portrait','landscape'].map(view=>`assets/ships/previews/${key}-${view}-v${key==='reborns'?4:key==='ooRaiser'?2:key==='infiniteJustice'?3:key==='wingGundam'?11:key==='epyon'?10:key.startsWith('godGundam')?9:key==='spiegel'?7:6}.webp`)),
  'assets/GundamEnemy/colony-cavity-v2.webp',
  ...['idle','idle2','attack','attack2','rage'].map(pose=>`assets/GundamEnemy/colony-${pose}-v4.webp`),
  'assets/ships/wing-gundam-cavity-v9.webp',
  ...['epyon-launch-v10','epyon-rear-v10','epyon-dragon-side-v9','epyon-dragon-rear-v9'].map(name=>`assets/ships/sideview/${name}.webp`),
  'assets/ships/epyon-cavity-v9.webp',
  'assets/ships/infinite-justice-cavity-v3.webp',
  'assets/ships/sideview/infinite-justice-launch-v3.webp',
  'assets/ships/sideview/infinite-justice-rear-v4.webp',
  'assets/ui/infinite-justice-assault-v1.svg',
  'assets/ui/00-raiser-trans-am-v1.svg',
  'assets/ui/infinite-justice-lifter-v1.svg',
  'assets/ships/strike-freedom-cavity-v6.webp',
  'assets/ships/sideview/strike-freedom-launch-v6.webp',
  'assets/ships/sideview/strike-freedom-rear-v6.webp',
  'assets/ships/god-gundam-cavity-v8.webp',
  'assets/ships/spiegel-cavity-v5.webp',
  'assets/ships/sideview/wing-gundam-launch-v10.webp',
  'assets/ships/sideview/wing-gundam-rear-v10.webp',
  'assets/ships/models/v1/manifest.json',
  ...modelKeys.map(key=>`assets/ships/models/v1/${key}.glb`),
  ...['god-gundam.png','god-gundam-burning.png','spiegel.png'].map(file=>`assets/ships/${file}`),
  ...Object.keys(bankingRegistrations).filter(key=>!mechs.includes(key)).flatMap(key=>['portrait','landscape'].map(view=>
    `assets/ships/previews/${key}-${view}-v${key.startsWith('coreLander')?(view==='landscape'?7:5):15}.webp`)),
  ...['god-gundam-flight-v4','god-gundam-burning-flight-v5','spiegel-flight-v2',
    'god-gundam-two-palm-v1','god-gundam-burning-two-palm-v1','spiegel-actions-v1',
    'god-gundam-launch-v3','spiegel-launch-v1'].map(file=>`assets/ships/sideview/${file}.webp`),
  ...['punch','kick','uppercut-1','uppercut-2','katana-1','katana-2','spiegel-attack','spiegel-kick',
    'spiegel-kunai-throw','spiegel-kunai-throw-above','spiegel-punch','spiegel-shadow-attack',
    'spiegel-spin','spiegel-stop','spiegel-upper-attack'].map(file=>`assets/G-gundam-attacks/${file}.png`),
  'assets/raid-fx/planet-weather-atlas-v1.webp',
  'assets/raid-fx/flight-clouds-v1.webp',
  'assets/raid-fx/celestial-detail-atlas-v1.webp',
  'audio/immersion/manifest.json',
  ...JSON.parse(readFileSync('public/audio/immersion/manifest.json', 'utf8')).files.map(entry => entry.file),
  'assets/carrier/dock-clamp-atlas-v2.png',
  'assets/carrier/deck-cockpit-v1.webp',
  'assets/carrier/deck-props-v1.webp',
  'assets/carrier/deck-workers-v1.webp',
  'assets/carrier/deck-repair-v1.webp',
  'assets/carrier/deck-crew-motion-v1.webp',
  'assets/brand/zuki-logo-v1.png',
  'assets/carrier/carrier-bay-landscape-v1.webp',
  'assets/carrier/carrier-bay-portrait-v1.webp',
  ...campaignBossAssets.map((asset) => asset.path.replace(/^public\//, '')),
  ...Array.from({length:8},(_,index)=>`assets/aliens/alien_v${index}.png`),
  ...Array.from({length:5},(_,index)=>`assets/aliens/elite_${index}.png`),
  'assets/aliens/fighter-auric-artillery-v1.webp',
  'assets/aliens/fighter-cinder-interceptor-v1.webp',
  'assets/aliens/fighter-crimson-ram-v1.webp',
  'assets/aliens/fighter-jade-sensor-v1.webp',
  'assets/aliens/fighter-needle-scout-v1.webp',
  'assets/aliens/fighter-violet-gunship-v1.webp',
  'assets/raid-fx/wreck-ships-v1.webp',
  'assets/raid-fx/wreck-stations-v1.webp',
  'assets/raid-fx/terrain-water-v1.webp',
  'assets/raid-fx/terrain-basalt-v1.webp',
  'assets/raid-fx/destination-worlds-v1.webp',
  'assets/raid-fx/cosmos-regions-v1.webp',
  'assets/raid-fx/cosmos-regions-remaster-v2.webp',
  'assets/raid-fx/cosmos-regions-remaster-v3.webp',
  'assets/raid-fx/cosmos-landmarks-remaster-v2.webp',
  'assets/raid-fx/destination-worlds-remaster-v2.webp',
  'assets/raid-fx/wreck-ships-remaster-v2.webp',
  'assets/raid-fx/wreck-stations-remaster-v2.webp',
  'assets/raid-fx/cosmos-landmarks-v1.webp',
  'audio/cosmos-hull-v1.ogg',
  'audio/mesiah/amber-ringway.ogg',
  'audio/mesiah/silent-fleet.ogg',
  'audio/mesiah/violet-deepfield.ogg',
  'audio/mesiah/flight-deck.ogg',
  'audio/mesiah/redshift-duel.ogg',
  'audio/mesiah/command-fleet.ogg',
  'audio/mesiah/industrial-command.ogg',
  'audio/mesiah/devil-gundam.ogg',
  'audio/mesiah/hangar-bed.ogg',
  'audio/mesiah/hangar-ventilation.ogg',
  'audio/mesiah/transmission-link.ogg',
  'audio/mesiah/thruster-heat.ogg',
  'audio/mesiah/thruster-release.ogg',
  'audio/mesiah/hostile-channel.ogg',
  'assets/ui/mesiah-hostile-hologram-v1.webp',
  'assets/ui/mesiah-commander-hologram-v1.webp',
  'audio/sfx_boss_battle.mp3',
  'audio/bgm_boss_squid.mp3',
  'audio/bgm_boss_snake.mp3',
  'audio/bgm_boss_final.wav',
  'audio/boss/beam-charge.ogg',
  'audio/boss/beam-fire.ogg',
  'audio/boss/cannon.ogg',
  'audio/boss/creature-strike.ogg',
  'audio/boss/venom.ogg',
  'assets/raid-fx/player-missiles-v1.webp',
  'assets/raid-fx/nuke-missile-v1.webp',
  'assets/ui/space-door-v1.webp',
  'assets/ui/mech-skill-icons-v2.webp',
  'assets/ui/strike-freedom-special-v4.svg',
  'assets/ui/strike-freedom-full-burst-v1.svg',
  'assets/ui/orbital-hangar-v1.png',
  'assets/ui/console-plate-v1.png',
  'assets/raid-fx/combat-atlas-v2.png',
  'assets/raid-fx/explosion-atlas-v2.png',
  'assets/raid-fx/boss-atlas-v1.png',
  'assets/raid-fx/boss-combat-effects-v1.webp',
  ...['black-hole', 'ion-discharge', 'solar-front', 'storm-shelf'].map(hazard => `assets/raid-fx/hazard-${hazard}-v2.webp`),
  'assets/raid-fx/boss-plasma-beam-v1.webp',
]

for (const asset of required) {
  const source = join('public', asset)
  const destination = join('dist', asset)
  if (!existsSync(source) || !existsSync(destination)) {
    throw new Error(`Missing production asset: ${asset} (source: ${existsSync(source)}, dist: ${existsSync(destination)})`)
  }
  const expected = statSync(source).size
  const actual = statSync(destination).size
  if (actual !== expected || actual === 0) {
    throw new Error(`Production asset corrupted: ${asset} (expected ${expected} bytes, found ${actual})`)
  }
  console.log(`Verified production art: ${asset} (${actual} bytes)`)
}

console.log('All shared UI and raid artwork assets are present in dist.')
