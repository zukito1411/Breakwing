import { raidMemory } from './raidMemory'
import { buildRebornsHull } from './rebornsArmor'
import { buildRaiserHull } from './raiserArmor'
import { prepareLocalBounce } from './hullRadiance'
import { prepareHullLampAnchors } from './hullLampAnchors'
import { addBossVentralDetail } from './bossVentralDetail'
import { isInterceptor } from './flightKeys'
import { flightPaint, isFlightPaint } from './flightPanelAtlas'
import { prepareHullOcclusion, prepareInterceptor } from './hullOcclusion'
import { buildDevilHull } from './devilHull'
import { buildEpyon } from './epyonArmor'
import { buildMechHull, mechPorts } from './mechBody'
import { isRaidMech } from './mechArtwork'
import { Group, Mesh, MeshStandardMaterial, TextureLoader, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { getPublicAssetUrl } from '../sound'
import { ENEMY_HULL_SPECS } from './enemyHulls'
import { getBossArmorTexture, loadBossArmorTexture, loadMothershipKeelTexture } from './bossHullMaterials'
import { buildBossWeapons } from './bossHullWeapons'
import { paintedVolume } from './paintedVolume'
import { prepareHullDocking, type HullDocking } from './hullDocking'
import { buildOrganicAppendages, connectSquidBody, specialBossBodySource, SERPENT_HEAD_ELEVATION } from './specialBossGeometry'
import { SERPENT_SKIN_ART, SQUID_SKIN_ART } from './specialBossCatalog'
import { addMobHullDetail } from './mobHullDetail'

export type HullRegistration = {
  registration: number[]
  nozzles: number[][]
  wing: number[][]
}
type HullAsset = { object: Group; contours?: Float32Array; registration: HullRegistration; docking?: HullDocking; references: number; lastUse: number }
const assets = new Map<string, HullAsset>()
const pending = new Map<string, Promise<HullAsset>>()
const loader = new GLTFLoader()
let manifest: Promise<Record<string, HullRegistration>> | null = null
let activeLoads = 0
const loadQueue: Array<() => void> = []
function admittedLoad<T>(work: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const start = () => {
      activeLoads++
      void work().then(resolve, reject).finally(() => {
        activeLoads--
        loadQueue.shift()?.()
      })
    }
    if (activeLoads < 2) start()
    else loadQueue.push(start)
  })
}

export const CRUISE_HULL_KEYS = ['rockyFlyby', 'graceFlyby'] as const
export const isCruiseHull = (key: string) => key === CRUISE_HULL_KEYS[0] || key === CRUISE_HULL_KEYS[1]

export function hullKey(key: string) {
  // Burning is a pose. Reuse the geometry, texture and pool across the change.
  if (key === 'godGundamBurning') return 'godGundam'
  return key === 'mesiah' ? 'mesiahBlack' : key
}

export function loadHull(key: string): Promise<HullAsset> {
  key = hullKey(key)
  const existing = assets.get(key)
  if (existing) { existing.lastUse = performance.now(); return Promise.resolve(existing) }
  const request = pending.get(key)
  if (request) return request
  const cruise = isCruiseHull(key)
  const operation = admittedLoad(async () => {
    const object = new Group()
    let registration: HullRegistration
    let contours: Float32Array | undefined
    const enemy = ENEMY_HULL_SPECS[key]
    const devil = key === 'devilGundamHull'
    if (devil) {
      const paint = await new TextureLoader().loadAsync(getPublicAssetUrl(enemy.assetPath))
      paint.flipY = false
      object.add(buildDevilHull(paint))
      registration = {registration:[448/288,448/288,0,0],nozzles:[],wing:[]}
    } else if (isRaidMech(key)) {
      const ninja=key==='spiegel'
      const file=key==='reborns'?'reborns':key==='ooRaiser'?'00-raiser':key==='infiniteJustice'?'infinite-justice':key==='strikeFreedom'?'strike-freedom':key==='epyon'?'epyon':key==='wingGundam'?'wing-gundam':ninja?'spiegel':'god-gundam'
      const map=await new TextureLoader().loadAsync(getPublicAssetUrl('assets/ships/'+file+(key==='reborns'?'-cavity-v6.webp':key==='ooRaiser'?'-cavity-v1.webp':key==='infiniteJustice'?'-cavity-v3.webp':key==='epyon'||key==='wingGundam'?'-cavity-v9.webp':key.startsWith('godGundam')?'-cavity-v8.webp':key==='strikeFreedom'?'-cavity-v6.webp':'-cavity-v5.webp')))
        .catch(()=>null)
      if(map)map.flipY=false
      object.add(key==='reborns'?buildRebornsHull(map):key==='ooRaiser'?buildRaiserHull(map):key==='epyon'?buildEpyon(map):buildMechHull(ninja,map,key==='infiniteJustice'?'infiniteJustice':key==='strikeFreedom'?'strikeFreedom':key==='wingGundam'))
      registration={registration:[448/288,448/288,0,0],nozzles:key==='reborns'?[[-7,0,0,4],[7,0,0,4]]:key==='ooRaiser'?[[-10,0,0,5.12],[10,0,0,5.12]]:mechPorts(ninja),wing:[]}
    } else if (enemy) {
      const image = new Image()
      image.src = getPublicAssetUrl(enemy.assetPath)
      await image.decode()
      const source=enemy.special ? specialBossBodySource(image,enemy.special) : image
      const body = await paintedVolume(source, image.naturalWidth, image.naturalHeight, enemy.resolution, enemy.profile, enemy.filter, enemy.bossStage,enemy.hullDesign)
      if(enemy.bossStage!==undefined)addBossVentralDetail(body,enemy.bossStage,source,image.naturalWidth,image.naturalHeight)
      if(enemy.hullDesign)addMobHullDetail(body,enemy.hullDesign,image.naturalWidth,image.naturalHeight)
      // Fit the deck in its local frame before the head or tentacles are rigged.
      const span=Math.max(image.naturalWidth,image.naturalHeight)
      await prepareHullOcclusion(body,key,[image.naturalWidth/span,image.naturalHeight/span])
      const assembly=new Group();assembly.scale.setScalar(288);object.add(assembly)
      if(enemy.special==='squid') {
        const skin=new Image();skin.src=getPublicAssetUrl(SQUID_SKIN_ART);await skin.decode()
        assembly.add(connectSquidBody(body,skin))
      } else assembly.add(body)
      if(enemy.special==='snake') {
        body.name='boss-organic-head-v1';body.userData.organicKind=enemy.special
        let skin=image
        if(enemy.special==='snake') {
          skin=new Image();skin.src=getPublicAssetUrl(SERPENT_SKIN_ART);await skin.decode()
          body.position.set(0,.12,SERPENT_HEAD_ELEVATION);body.scale.setScalar(.9)
        }
        assembly.add(buildOrganicAppendages(skin,enemy.special))
      }
      if(enemy.special==='final')await loadMothershipKeelTexture()
      if (enemy.bossStage !== undefined) {
        const weapons = buildBossWeapons(enemy.bossStage, await loadBossArmorTexture())
        if (weapons) assembly.add(weapons)
      }
      registration = { registration: [448/288,448/288,0,0], nozzles: [], wing: [] }
    } else {
      if (!cruise) manifest ??= fetch(getPublicAssetUrl('assets/ships/models/v1/manifest.json')).then(response => {
        if (!response.ok) throw new Error('Live hull manifest unavailable')
        return response.json() as Promise<Record<string, HullRegistration>>
      }).catch(error => { manifest = null; throw error })
      if (isInterceptor(key)) {
        const registered=(await manifest)?.[key]
        if(!registered)throw new Error('Missing live hull registration for '+key)
        registration=registered
        const frame=await prepareInterceptor(key,registered.nozzles)
        const geometry=frame.geometry
        contours=frame.contours
        const map=flightPaint()
        object.add(new Mesh(geometry,new MeshStandardMaterial({
          map,vertexColors:true,metalness:.32,roughness:.49,
          emissiveMap:map,emissive:0x42546c,emissiveIntensity:.035,
        })))
      } else {
        const folder = cruise ? 'assets/ships/scenery/' : 'assets/ships/models/v1/'
        const [gltf, registrations] = await Promise.all([
          loader.loadAsync(getPublicAssetUrl(folder + key + '.glb')), cruise ? null : manifest,
        ])
        // glTF uses Y-up. Restore the authored flight X/Y plane and Z elevation.
        gltf.scene.rotation.x = Math.PI / 2
        object.add(gltf.scene)
        const registered = cruise ? { registration: [448/288,448/288,0,0], nozzles: [], wing: [] } : registrations?.[key]
        if (!registered) throw new Error('Missing live hull registration for ' + key)
        registration = registered
        object.traverse(child => {
          if (child instanceof Mesh && child.material instanceof MeshStandardMaterial) {
            child.material.emissive.setHex(0xffffff)
            child.material.emissiveMap = child.material.map
            child.material.emissiveIntensity = .18
          }
        })
      }
    }
    // Grace and Rocky use their authored v153 geometry, normals and UVs.
    // A keyed bake also reshapes the hull and attaches lander fittings.
    if (!devil && !isRaidMech(key)) await prepareHullOcclusion(object, enemy || cruise ? undefined : key)
    if (!cruise && !devil && !isRaidMech(key)) {
      prepareHullLampAnchors(object,key)
      if (registration.nozzles.length || enemy?.family === 'boss') prepareLocalBounce(object,registration.nozzles)
    }
    const docking = enemy || cruise || isRaidMech(key) ? undefined : prepareHullDocking(object,key,registration)
    const asset = { object, registration, docking, contours, references: 0, lastUse: performance.now() }
    assets.set(key, asset)
    return asset
  }).finally(() => pending.delete(key))
  pending.set(key, operation)
  return operation
}

export function acquireHull(key: string) {
  const asset = assets.get(hullKey(key))
  if (!asset) return null
  asset.references++
  asset.lastUse = performance.now()
  return { object: asset.object.clone(true), registration: asset.registration }
}

export function releaseHull(key: string, object: Object3D) {
  object.removeFromParent()
  const asset = assets.get(hullKey(key))
  if (asset) { asset.references = Math.max(0, asset.references - 1); asset.lastUse = performance.now() }
}

let nextTrim = 0
export function trimHullAssets(pressure = false) {
  const limit = pressure ? 0 : raidMemory.sources
  if (assets.size <= limit) return
  const now = performance.now()
  if (!pressure && now < nextTrim) return
  nextTrim = now + 1000
  let released = 0
  for (const [key, asset] of [...assets].sort((a,b) => a[1].lastUse - b[1].lastUse)) {
    if (assets.size <= limit || (!pressure && released >= 2)) break
    if (asset.references || pending.has(key) || (!pressure && now - asset.lastUse < 6000)) continue
    asset.object.traverse(child => {
      if (!(child instanceof Mesh)) return
      child.geometry.dispose()
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      for (const material of materials) {
        if (material instanceof MeshStandardMaterial && material.map !== getBossArmorTexture() && !isFlightPaint(material.map)) material.map?.dispose()
        material.dispose()
      }
    })
    assets.delete(key)
    released++
  }
}

export function getHullRegistration(key: string) { return assets.get(hullKey(key))?.registration ?? null }

export function getHullDocking(key: string) { return assets.get(hullKey(key))?.docking }
