import { raidMemory } from './raidMemory'
import { ArchangelFlight, type ArchangelCue } from './archangelFlight'
import { BurstCamera } from './burstCamera'
import type { BurstIntro } from './burstIntro'
import { JusticeLight } from './justiceLight'
import { gnMuzzle } from './raiserFlight'
import { justiceTip } from './justiceArmor'
import { fullBurstPose } from './dragoons'
import { DragoonBeams } from './dragoonBeams'
import { freedomTip } from './freedomArmor'
import { WingBusterFx } from './wingBusterFx'
import type { WingBeam, WingRay } from './wingBeam'
import { ChaseScenery, FlightEffects, type FlightEnvironment } from './chaseScenery'
import { COMBAT_TILE, getRaidCombatFrame, getRaidProjectileMaterial, preloadRaidCombatArt } from './combatArt'
import { CHASE_FOV, type ChaseView } from './chaseView'
import { HullRadiance } from './hullRadiance'
import { BOSS_FORCE_FIELD_LAYER, PILOT_FORCE_FIELD_LAYER, BossForceField, type PilotFieldFrame } from './bossForceField'
import { CombatLightField, type CombatLightInput } from './combatLighting'
import { HullFractureQueue } from './hullFractureQueue'
import { HullDestructionBatch } from './hullDestruction'
import { RaiserWake } from './raiserWake'
import { WingFeathers } from './wingFeathers'
import { HullExhaust, fighterSockets } from './hullExhaust'
import { HullLampBatch } from './hullLampBatch'
import { bindHullLamps, type HullLampBinding } from './hullLampAnchors'
import { updateEnemyBank, type EnemyBankPose } from './enemyBanking'
import { ShipGpuTimer } from './shipGpuTimer'
import { HullInstances } from './hullInstances'
import { hullViewYaw, ORGANIC_BOSS_VIEW_YAW, RAID_CAMERA_FOV, raidCameraFocal } from './raidView'
import { railTip } from './wingArmor'
import { bootPorts, poseMechHull, type MechRig } from './mechHullRig'
import { bladeLength, dragonBlend } from './epyonMotion'
import { bootJetGain, bootJetPower, orientSideMech, plantedHalfSpan } from './mechStance'
import { isRaidMech } from './mechArtwork'
import { prepareLiveProtection } from './liveProtection'
import { SHIELDED_FIGHTER_HULLS } from './fighterHulls'
import { aimSerpentBite, poseOrganicBoss } from './specialBossGeometry'
import {
  DirectionalLight, Mesh, Group, HemisphereLight, NeutralToneMapping, Quaternion, Vector3,
  PerspectiveCamera, Scene, WebGLRenderer, Matrix4, type Material, type Object3D, type Texture, WebGLRenderTarget,
} from 'three'
import { sampleSurfaceWear } from './hullDamageSurface'
import { ENEMY_HULL_KEYS, ENEMY_HULL_SPECS } from './enemyHulls'
import { createShipLightingFrame, SHIP_LIGHTING_PALETTES, type ShipLightingFrame } from './shipLighting'
import { prepareShipReflections } from './shipReflections'
import { prepareHullSurfaces, type HullSurfaceBinding } from './shipSurface'
import { acquireHull, getHullRegistration, hullKey, loadHull, releaseHull, trimHullAssets } from './liveHullAssets'
import { bindLiveHulls, unbindLiveHulls, type LiveHullDraw, type LiveHullDestruction, type LiveHullSink } from './liveHullBridge'

const needsProtectionContour = (key: string) => !isRaidMech(key) && (!ENEMY_HULL_SPECS[key] || SHIELDED_FIGHTER_HULLS.has(key))

type HullNode = { wake?: RaiserWake; devil?: ReturnType<typeof prepareHullSurfaces>['devil']; rig?: MechRig; exhaustPaint?: string; engineWear?: LiveHullDraw['wear']; ports: number[][]; thrust: number; bossForceField: number; pilotProtection?: PilotFieldFrame; lamps: HullLampBinding[]; lampSize: number; lampOpacity: number; bankPose?: EnemyBankPose; body?: Mesh; hit: number; key: string; group: Group; object: Object3D; used: number; materials: Material[]; surfaces: HullSurfaceBinding[]; transient?: boolean }

/** Live player, support, fighter and cosmetic-copy meshes share one transparent layer.
 * Pixi owns scenery GLBs and Canvas retains the HUD and fallback effects. */
export class ThreeShipPresentation implements LiveHullSink {
  private renderer: WebGLRenderer | null = null
  private readonly gpuTimer = new ShipGpuTimer()
  private measureGpu = false
  private cpuSubmitMs = 0
  private readonly bossForceField = new BossForceField()
  private readonly shieldedHulls: HullNode[] = []
  private readonly protectedPilots: HullNode[] = []
  private fieldTime = 0
  private readonly drawWorld = () => {
    const renderer = this.renderer!
    renderer.render(this.world, this.camera)
    if (this.burst) return // shield masks use gameplay screen coordinates
    for (const node of this.protectedPilots) {
      const protection = node.pilotProtection!
      node.object.traverse(child => child.layers.enable(PILOT_FORCE_FIELD_LAYER))
      try {
        const strength = .64 + .3 * Math.max(protection.field, protection.shield)
        this.bossForceField.draw(renderer, this.world, this.camera, strength * node.lampOpacity, this.fieldTime, protection)
      } finally {
        node.object.traverse(child => child.layers.disable(PILOT_FORCE_FIELD_LAYER))
      }
    }
    if (!this.shieldedHulls.length) return
    let strength = 0
    for (const node of this.shieldedHulls) {
      strength = Math.max(strength, node.bossForceField)
      for (const surface of node.surfaces) surface.material.opacity = surface.opacity
    }
    try {
      this.bossForceField.draw(renderer, this.world, this.camera, strength, this.fieldTime)
    } finally {
      for (const node of this.shieldedHulls) {
        for (const surface of node.surfaces) surface.material.opacity = node.lampOpacity * surface.opacity
      }
    }
  }
  private localField?: ShipLightingFrame['field']
  private eclipseAt: ((x: number,y: number) => number) | undefined
  private readonly world = new Scene()
  private feathers?: WingFeathers
  private readonly exhaust = new HullExhaust()
  private readonly lamps = new HullLampBatch()
  private readonly radiance = new HullRadiance()
  private readonly horizon = new Quaternion()
  private readonly combatLights = new CombatLightField()
  private readonly fractures = new HullFractureQueue()
  private readonly destruction = new Map<string,HullDestructionBatch>()
  private readonly deathPoses = Array.from({length:12},()=>({id:'',used:-1,age:0,origin:new Vector3(),matrix:new Matrix4()}))
  private readonly deathRoot = new Group()
  private readonly deathObject = new Group()
  private deathCount=0
  private readonly deathMotion=new Matrix4()
  private readonly keyLight = new DirectionalLight(0xfff0dc, 2.8)
  private readonly fillLight = new DirectionalLight(0x86bddc, .34)
  private readonly ambientLight = new HemisphereLight(0xa0c5e4, 0x182436, .34)
  private readonly lighting = createShipLightingFrame()
  private readonly neutralLighting = createShipLightingFrame()
  private readonly lightDirection = new Vector3()
  private readonly keyDirection = new Vector3(-.61,.49,.62).normalize()
  private readonly reflectionAxis = new Vector3(-.61, .49, .62).normalize()
  private readonly reflectionTurn = new Quaternion()
  private readonly viewTurn = new Quaternion()
  private readonly bitePoint = new Vector3()
  private readonly mouths = Array.from({length:6},()=>new Vector3())
  private mouthOwner = ''
  private mouthFrame = -1
  devilMouthOffset(id:number,slot:number) {
    if(this.mouthOwner==='enemy:'+id && this.mouthFrame===this.frame) return this.mouths[slot]
  }
  private chase?: ChaseView
  private chaseScenery?: ChaseScenery
  private archangel?: ArchangelFlight
  private effects?: FlightEffects
  private justiceLight?: JusticeLight
  private dragoons?: DragoonBeams
  private busters?: WingBusterFx
  get spatialShots() { return this.effects?.submitted }
  private readonly nozzlePoint = new Vector3()
  private readonly flightAxis = new Vector3(0,1,0)
  private readonly flightViewTurn = new Quaternion().setFromAxisAngle(this.flightAxis,hullViewYaw(true))
  private readonly parkedViewTurn = new Quaternion().setFromAxisAngle(this.flightAxis,hullViewYaw(true,1))
  // Upright organic anatomy faces the combat camera rather than the flight
  // plane's wing-bank basis. Keep depth while retaining the eyes and fangs.
  private readonly organicViewTurn = new Quaternion().setFromAxisAngle(this.flightAxis, ORGANIC_BOSS_VIEW_YAW)
  private readonly headingTurn = new Quaternion()
  private readonly headingAxis = new Vector3(0,0,1)
  private readonly preparedTextures = new WeakSet<Texture>()
  private shared = false
  private reflectionTargets: WebGLRenderTarget[] = []
  private readonly uploadTarget = new WebGLRenderTarget(8, 8)
  private previousLightSeconds: number | null = null
  private dockBlend = 0
  private previousDock = -1
  private previousProbe = -1
  private burst?: BurstIntro | null
  private burstPilot?: string
  private sideView=false
  private orbit?: BurstCamera
  private readonly camera = new PerspectiveCamera(RAID_CAMERA_FOV, 1, 1, 20000)
  private readonly hulls = new Map<string, HullNode>()
  private readonly batches = new Map<string, { instances: HullInstances; owner: HullNode; count: number }>()
  // An empty pool means its warm nodes are all in use. Keep the real materials
  // and shader references on those nodes and touch the key on acquisition.
  private readonly nodePools = new Map<string, HullNode[]>()
  private readonly requests = new Set<string>()
  private readonly preparations = new Map<string,Promise<void>>()
  private readonly failed = new Set<string>()
  private width = 1
  private height = 1
  private density = 1
  private frame = 0
  private hadVisibleHulls = false
  private disposed = false
  private contextLost = false
  private readonly lost = (event: Event) => {
    event.preventDefault(); this.contextLost = true; this.gpuTimer.reset()
    this.reportError('Graphics context interrupted. Restoring the 3D scene…')
  }
  private readonly restored = () => { void this.restoreLighting() }

  private async prepareScreenPrograms(renderer: WebGLRenderer, scene: Scene) {
    // Linking alone leaves the first visible draw to query the driver for
    // uniforms and attributes. Include shared effects (even hidden ordnance)
    // at startup and context restore. Later hulls must only wait on their own
    // programs, never a different upload that is still linking.
    const offset = scene === this.world ? 0 : renderer.info.programs?.length ?? 0
    const linking = renderer.compileAsync(scene, this.camera)
    const programs = renderer.info.programs?.slice(offset) ?? []
    await linking
    if (this.disposed) return
    for (const program of programs) program.getUniforms()
  }

  private async restoreLighting() {
    const renderer = this.renderer
    if (!renderer || this.disposed) return
    try {
      for (const target of this.reflectionTargets) target.dispose()
      this.radiance.clear()
      this.reflectionTargets = []
      this.world.environment = null
      try {
        this.reflectionTargets = prepareShipReflections(renderer)
        this.world.environment = this.reflectionTargets[0].texture
      } catch (error) { console.warn('Ship reflection restore unavailable; retaining direct lighting:', error) }
      // Render-target contents and texture uploads are lost with the context.
      // Rebuild once during recovery, before admitting live hull submissions.
      for (const node of this.hulls.values()) for (const surface of node.surfaces) {
        if (surface.material.map) renderer.initTexture(surface.material.map)
      }
      await this.lamps.prepare(renderer,this.camera,this.uploadTarget)
      await this.prepareScreenPrograms(renderer, this.world)
      if (this.disposed) return
      this.contextLost = false
      this.reportError(null)
    } catch (error) {
      console.error('Live ship lighting restoration failed',error)
      if (!this.disposed) this.reportError('The ship renderer could not restore. Reload to try again.')
    }
  }
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

  constructor(private readonly reportError: (message: string | null) => void = () => {}, private readonly inspection=false) {
    // present() updates the whole scene once after all poses are submitted.
    // Reuse those same matrices in the instanced, lamp and shield passes.
    this.world.matrixWorldAutoUpdate = false
    this.deathRoot.add(this.deathObject)
  }

  private touchPool(key: string) {
    const pool = this.nodePools.get(key)
    if (pool) {
      this.nodePools.delete(key)
      this.nodePools.set(key, pool)
    }
    return pool
  }

  hasPreparedHull(key: string) { return this.nodePools.has(hullKey(key)) }

  prepareHull(key:string):Promise<void>{
    key=hullKey(key)
    const pending=this.preparations.get(key)
    if(pending)return pending
    if (this.touchPool(key)) {
      // The smaller contour cache can evict a ship while its materials remain
      // warm. Recheck it before the first frame when switching back to a hull.
      return !this.inspection && needsProtectionContour(key)
        ? loadHull(key).then(asset => prepareLiveProtection(key, asset))
        : Promise.resolve()
    }
    const operation=this.prepareModel(key).finally(()=>{
      this.preparations.delete(key)
      this.trimPrepared(this.inspection ? raidMemory.inspection : this.shared ? raidMemory.prepared : 48)
    })
    this.preparations.set(key,operation)
    return operation
  }

  private async prepareModel(key: string) {
    const source = await loadHull(key)
    const renderer = this.renderer
    if (!renderer || this.disposed) return
    // Use the first real node to pin the source while compilation and
    // silhouette preparation run. No throwaway mesh or material clone.
    const first = this.createNode(key)
    if (!first) throw new Error('Flight frame unavailable: ' + key)
    const pool = [first]
    const shaders: Promise<unknown>[] = []
    if (key === 'infiniteJustice' && !this.justiceLight) {
      this.justiceLight = new JusticeLight()
      this.world.add(this.justiceLight.mesh)
      shaders.push(renderer.compileAsync(this.justiceLight.mesh, this.camera, this.world))
    }
    if (!this.inspection && isRaidMech(key) && !this.orbit) {
      this.orbit = new BurstCamera()
      this.world.add(this.orbit.charge.mesh)
      shaders.push(renderer.compileAsync(this.orbit.charge.mesh, this.camera, this.world))
    }
    if (!this.inspection && needsProtectionContour(key)) shaders.push(prepareLiveProtection(key, source))
    const family = ENEMY_HULL_SPECS[key]?.family
    const reserve = this.inspection || family === 'boss' ? 1 : family === 'elite' || isRaidMech(key) ? 2
      : key === 'rocket' ? 10 : key === 'gatling' ? 7 : 4
    while(!this.disposed&&pool.length<reserve){
      const node=this.createNode(key)
      if(!node)break
      pool.push(node)
    }
    if (this.disposed) return
    // Keep in-flight batches separate. The frame loop resets visible batches
    // every tick, including while workers and shader compilation are pending.
    let batch: { instances: HullInstances; owner: HullNode; count: number } | undefined
    if (!this.inspection && !isRaidMech(key) && family !== 'boss') {
      const owner = this.createNode(key)
      const instances = owner ? HullInstances.create(owner.object) : null
      if (instances && owner) batch = { instances, owner, count: 0 }
      else if (owner) this.releaseNode(owner)
    }
    const special = ENEMY_HULL_SPECS[key]?.special
    const breakup = family && key !== 'devilGundamHull' && special !== 'squid' && special !== 'snake'
      ? new HullDestructionBatch() : undefined
    if (breakup) shaders.push(breakup.prepare(first.object, this.combatLights, this.fractures))
    const upload = new Scene()
    upload.environment = this.world.environment
    upload.environmentIntensity = this.world.environmentIntensity
    upload.add(this.keyLight.clone(), this.fillLight.clone(), this.ambientLight.clone())
    // All copies share the same buffers and shader variants.
    first.group.visible = true
    upload.add(first.group)
    if (batch) {
      batch.instances.mesh.count = 1; batch.instances.mesh.visible = true
      upload.add(batch.instances.mesh)
    }
    const camera = this.camera.clone()
    camera.aspect = 1; camera.position.set(0, 0, 1000); camera.updateProjectionMatrix()
    let admitted = false
    try {
      await Promise.all(shaders)
      if (this.disposed) return
      if (breakup) {
        breakup.add(new Matrix4(), .2, 0, 1)
        breakup.present()
        upload.add(breakup.root)
      }
      // The tiny upload pass uses a different color-space program from the
      // screen. Link it asynchronously BEFORE the first draw, and restore the
      // live framebuffer immediately so flight can continue while it links.
      const target = renderer.getRenderTarget()
      let linking
      try {
        renderer.setRenderTarget(this.uploadTarget)
        linking = renderer.compileAsync(upload, camera)
      } finally { renderer.setRenderTarget(target) }
      await linking
      if (this.disposed) return
      const previous = renderer.getRenderTarget()
      try {
        renderer.setRenderTarget(this.uploadTarget)
        renderer.render(upload, camera)
      } finally { renderer.setRenderTarget(previous) }

      await this.prepareScreenPrograms(renderer, upload)
      if (this.disposed) return
      this.nodePools.set(key, pool)
      admitted = true
    } finally {
      if (breakup) {
        breakup.reset()
        if (admitted) {
          this.world.add(breakup.root)
          this.destruction.set(key, breakup)
        } else breakup.destroy()
      }
      if (batch) {
        batch.instances.reset()
        batch.instances.mesh.removeFromParent()
        if (admitted) {
          this.world.add(batch.instances.mesh)
          this.batches.set(key, batch)
        } else {
          batch.instances.destroy()
          this.releaseNode(batch.owner)
        }
      }
      for (const node of pool) {
        node.group.visible = false
        node.group.removeFromParent()
        if (!admitted) {
          node.wake?.dispose()
          for (const material of node.materials) material.dispose()
          releaseHull(key, node.object)
        }
      }
    }
  }

  prepareArchangel(){
    if(this.disposed || this.archangel)return
    this.archangel=new ArchangelFlight()
    this.archangel.root.visible=false
    this.world.add(this.archangel.root)
  }

  private prepareChase() {
    if (!this.chaseScenery) {
      this.chaseScenery = new ChaseScenery()
      this.world.add(this.chaseScenery.root)
      this.chaseScenery.root.visible = false
    }
    return this.chaseScenery
  }

  // Flight dust is also visible in drills. The deck itself is only used on
  // launch or recovery, so a drill never needs to construct the carrier.
  async prepareCarrier() {
    await this.prepareHull('mesiahBlack')
    if (this.disposed) return
    const scenery = this.prepareChase()
    if (scenery.mesiah) return
    const asset = acquireHull('mesiahBlack')
    if (!asset) throw new Error('Mesiah flight frame unavailable')
    try { scenery.mountCarrier(asset.object) }
    catch (error) { releaseHull('mesiahBlack',asset.object); throw error }
  }

  private trimPrepared(limit: number) {
    if (this.disposed || this.nodePools.size <= limit) return
    const active = new Set([...this.hulls.values()].map(node => node.key))
    for (const [key, pool] of this.nodePools) {
      if (this.nodePools.size <= limit) break
      if (active.has(key) || this.preparations.has(key) || this.requests.has(key)) continue
      this.nodePools.delete(key)
      const batch = this.batches.get(key)
      if (batch) { batch.instances.destroy(); this.releaseNode(batch.owner); this.batches.delete(key) }
      this.destruction.get(key)?.destroy()
      this.destruction.delete(key)
      for (const node of pool) this.releaseNode(node)
    }
  }

  get reusable() { return !this.disposed && !this.contextLost }

  attach(host: HTMLDivElement) {
    if (!this.renderer || !this.reusable) return
    host.replaceChildren(this.renderer.domElement)
    if (!this.inspection) bindLiveHulls(this)
  }

  detach() {
    unbindLiveHulls(this)
    this.renderer?.domElement.remove()
    for (const node of this.hulls.values()) this.releaseNode(node)
    this.hulls.clear()
    this.shieldedHulls.length = this.protectedPilots.length = 0
    this.feathers?.present(0, false)
    this.previousLightSeconds = null
    this.previousDock = this.previousProbe = -1
    this.dockBlend = 0
    this.burst = this.burstPilot = this.eclipseAt = undefined
    this.mouthFrame = -1
    this.mouthOwner = ''
    this.chase = undefined
    if (this.chaseScenery) this.chaseScenery.root.visible = false
    this.camera.near = 1
    this.camera.far = 20000
    this.camera.fov = RAID_CAMERA_FOV
    this.camera.clearViewOffset()
    this.camera.position.set(this.width/2, this.height/2, raidCameraFocal(this.height))
    this.camera.updateMatrixWorld()
    for (const pose of this.deathPoses) pose.used = -1
    this.failed.clear()
    this.gpuTimer.reset()
    this.trimPrepared(this.inspection ? raidMemory.inspection : raidMemory.idleHulls)
  }

  private fleetPreparation?: Promise<void>

  // Standalone diagnostic viewers exercise the complete fleet.
  prepareCampaignHulls() {
    return this.fleetPreparation ??= this.prepareFleet().catch(error => {
      this.fleetPreparation = undefined
      throw error
    })
  }

  private async prepareFleet() {
    let next = 0
    // Bound simultaneous mesh extraction, uploads and shader compilation.
    await Promise.all(Array.from({length: 2}, async () => {
      while (!this.disposed && next < ENEMY_HULL_KEYS.length) {
        await this.prepareHull(ENEMY_HULL_KEYS[next++])
      }
    }))
  }

  async init(host: HTMLDivElement, chase = false, shared = false) {
    this.shared = shared
    if (this.disposed) return false
    try {
      const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
      // Driver diagnostic queries can force a pipeline flush on first use.
      // Keep the full shader diagnostics in development and review builds.
      if (import.meta.env.PROD) renderer.debug.checkShaderErrors = false
      this.renderer = renderer
      const context = renderer.getContext()
      if (!('beginQuery' in context)) throw new Error('Live 3D requires WebGL 2')
      renderer.setClearColor(0, 0)
      renderer.setPixelRatio(1)
      renderer.outputColorSpace = 'srgb'
      renderer.toneMapping = NeutralToneMapping
      renderer.toneMappingExposure = 1
      renderer.domElement.className = 'raid__ship-canvas'
      renderer.domElement.addEventListener('webglcontextlost', this.lost)
      renderer.domElement.addEventListener('webglcontextrestored', this.restored)
      this.world.add(this.lamps.points, this.exhaust.mesh)
      for (const light of [this.keyLight, this.fillLight, this.ambientLight]) {
        light.layers.enable(BOSS_FORCE_FIELD_LAYER)
        light.layers.enable(PILOT_FORCE_FIELD_LAYER)
      }
      this.world.add(this.keyLight, this.fillLight, this.ambientLight,
        this.keyLight.target, this.fillLight.target)
      try {
        this.reflectionTargets = prepareShipReflections(renderer)
        this.world.environment = this.reflectionTargets[0].texture
        this.world.environmentIntensity = .36
      } catch (error) {
        // Direct PBR highlights still work if floating-point reflection baking fails.
        console.warn('Ship reflection probes unavailable; retaining direct lighting:', error)
      }
      host.replaceChildren(renderer.domElement)
      if(!this.inspection && !shared)bindLiveHulls(this)
      await this.lamps.prepare(renderer,this.camera,this.uploadTarget)
      if(this.inspection || this.disposed)return !this.disposed
      // Admit the shared projectile and event shaders during the existing
      // loading pass, before the first volley or environmental encounter.
      this.effects = new FlightEffects()
      this.effects.root.visible=false
      this.dragoons = new DragoonBeams()
      this.world.add(this.dragoons.mesh)
      this.busters = new WingBusterFx()
      this.world.add(this.effects.root, this.busters.root)
      await this.bossForceField.prepare(renderer)
      await preloadRaidCombatArt()
      if (this.disposed) return false
      // Build the carrier while loading, before the first launch frame.
      if (chase) await this.prepareCarrier()
      const source=getRaidCombatFrame(COMBAT_TILE.plasma)?.source
      if(source?.resource){
        const boss=getRaidProjectileMaterial('boss',true)?.texture
        const paint=this.effects.preparePaint(source.resource as CanvasImageSource,source.pixelWidth,source.pixelHeight,
          boss?.source.resource ? { image:boss.source.resource as CanvasImageSource, x:boss.frame.x, y:boss.frame.y,
            width:boss.frame.width, height:boss.frame.height } : undefined)
        if(paint)renderer.initTexture(paint)
      }
      if (!shared) {
        await Promise.all(['rocket','mesiahBlack','gatling','dreadnought'].map(key => this.prepareHull(key)))
        await this.prepareCampaignHulls()
      }
      if (this.disposed) return false
      await this.prepareScreenPrograms(renderer, this.world)
      return !this.disposed
    } catch (error) {
      console.error('Live ship renderer initialization failed', error)
      this.reportError('The 3D ship renderer could not start: ' + (error instanceof Error ? error.message : String(error)))
      this.destroy()
      return false
    }
  }

  render(frame: { archangel?: ArchangelCue; burst?: BurstIntro | null; burstPilot?: string; width: number; height: number; dpr: number; landscape?: boolean; chase?: ChaseView; environment?: FlightEnvironment; measureGpu?: boolean; lighting?: ShipLightingFrame; dock?: number; combat?: CombatLightInput; eclipseAt?: (x: number,y: number) => number }) {
    const renderer = this.renderer
    if (!renderer || this.disposed || this.contextLost) return false
    this.burst=frame.burst
    this.burstPilot=frame.burstPilot
    this.sideView=!!frame.landscape && !frame.chase
    if (this.orbit) this.orbit.charge.mesh.visible=false
    this.frame++
    this.bossForceField.resetBounds()
    if (!this.reduced.matches && !frame.combat?.paused) this.fieldTime = frame.combat?.time ?? 0
    this.deathCount=0
    for(const batch of this.destruction.values())batch.reset()
    this.measureGpu = Boolean(frame.measureGpu)
    this.cpuSubmitMs = 0
    if (frame.width !== this.width || frame.height !== this.height || frame.dpr !== this.density) {
      this.width = frame.width; this.height = frame.height; this.density = frame.dpr
      renderer.setSize(Math.ceil(this.width*this.density), Math.ceil(this.height*this.density), false)
      renderer.domElement.style.width = this.width + 'px'
      renderer.domElement.style.height = this.height + 'px'
      this.camera.aspect = this.width/this.height
      this.camera.position.set(this.width*.5, this.height*.5, raidCameraFocal(this.height))
      this.camera.updateProjectionMatrix()
      this.camera.updateMatrixWorld()
      if(!this.inspection)this.bossForceField.resize(renderer, this.width, this.height)
    }
    const chase = frame.chase
    if(this.archangel?.root.visible)this.camera.near=1
    this.busters?.reset()
    this.effects?.update(chase,this.width,this.height,frame.environment)
    if (chase) {
      // The selection screen can draw while the hull worker is still busy.
      if (frame.archangel) {
        if (this.chaseScenery) this.chaseScenery.root.visible = false
      } else {
        const scenery = this.prepareChase()
        scenery.root.visible = true
        scenery.update(chase, this.width, this.height)
      }
      const cx = chase.eyeX(this.width), cy = chase.eyeY(this.height)
      // Shift the lens with the tracking arm. The near plane stays registered
      // to the HUD, while depth and the angle on the engines change in flight.
      this.camera.far = Math.max(20000,chase.focal(this.height)*80)
      this.camera.fov = CHASE_FOV
      this.camera.position.set(cx, this.height-cy, this.height*.5 / Math.tan(CHASE_FOV*Math.PI/360))
      this.camera.setViewOffset(this.width, this.height, this.width/2-cx, this.height/2-cy, this.width, this.height)
      this.camera.updateMatrixWorld()
    } else if (this.chase || this.archangel?.root.visible) {
      if (this.chaseScenery) this.chaseScenery.root.visible = false
      this.camera.far = 20000
      this.camera.fov = RAID_CAMERA_FOV
      this.camera.clearViewOffset()
      this.camera.position.set(this.width/2, this.height/2, raidCameraFocal(this.height))
      this.camera.updateMatrixWorld()
    }
    this.chase = chase
    if(frame.archangel)this.prepareArchangel()
    this.archangel?.update(frame.archangel,this.camera,this.width,this.height,this.sideView,!!chase)
    this.combatLights.update(frame.width,frame.height,this.camera.matrixWorldInverse,frame.combat,
      frame.environment ? this.effects?.special.light : undefined)
    this.lamps.begin(frame.lighting?.seconds??0,frame.height,frame.dpr,this.reduced.matches)
    this.eclipseAt = frame.eclipseAt
    this.updateLighting(frame.lighting ?? this.neutralLighting, frame.archangel ? 0 : frame.dock ?? 0, Boolean(frame.landscape))
    for (const node of this.hulls.values()) {
      node.group.visible = false
      if (node.body) node.body.visible = true
    }
    return true
  }

  private updateLighting(target: ShipLightingFrame, dock: number, landscape: boolean) {
    const previous = this.previousLightSeconds
    const dt = previous === null ? 0 : Math.max(0, Math.min(.05, target.seconds-previous))
    this.previousLightSeconds = target.seconds
    const changedWhilePaused = dt === 0 && (target.probe !== this.previousProbe || dock !== this.previousDock)
    const blend = previous === null || target.seconds < previous || this.reduced.matches || changedWhilePaused
      ? 1 : 1-Math.exp(-dt*4)
    this.previousDock = dock; this.previousProbe = target.probe
    this.dockBlend += (Math.max(0,Math.min(1,dock))-this.dockBlend)*blend
    const indoor = this.dockBlend, deck = SHIP_LIGHTING_PALETTES[6], state = this.lighting
    for (let axis = 0; axis < 3; axis++) {
      const sun = axis === 0 ? (landscape ? -.80 : -.35) : axis === 1 ? (landscape ? -.25 : -.78) : .75
      state.sun[axis] += (target.sun[axis]*(1-indoor)+sun*indoor-state.sun[axis])*blend
      const fill = axis === 0 ? (landscape ? .15 : .85) : axis === 1 ? (landscape ? -.85 : .15) : .45
      state.fillDirection[axis] += (target.fillDirection[axis]*(1-indoor)+fill*indoor-state.fillDirection[axis])*blend
      state.keyColor[axis] += (target.keyColor[axis]*(1-indoor)+deck.key[axis]*indoor-state.keyColor[axis])*blend
      state.skyColor[axis] += (target.skyColor[axis]*(1-indoor)+deck.sky[axis]*indoor-state.skyColor[axis])*blend
      state.groundColor[axis] += (target.groundColor[axis]*(1-indoor)+deck.ground[axis]*indoor-state.groundColor[axis])*blend
      state.fillColor[axis] += (target.fillColor[axis]*(1-indoor)+deck.fill[axis]*indoor-state.fillColor[axis])*blend
    }
    state.sunIntensity += (target.sunIntensity*(1-indoor)+deck.sun*indoor-state.sunIntensity)*blend
    state.fillIntensity += (target.fillIntensity*(1-indoor)+deck.bounce*indoor-state.fillIntensity)*blend
    state.ambientIntensity += (target.ambientIntensity*(1-indoor)+deck.ambient*indoor-state.ambientIntensity)*blend
    state.reflectionIntensity += (target.reflectionIntensity*(1-indoor)+deck.reflection*indoor-state.reflectionIntensity)*blend
    this.keyLight.color.setRGB(state.keyColor[0],state.keyColor[1],state.keyColor[2])
    this.keyLight.intensity = state.sunIntensity * (1+.32*(1-indoor))
    this.fillLight.color.setRGB(state.fillColor[0],state.fillColor[1],state.fillColor[2])
    // Broad reflected light from the opposite cloud bank. Adapt to a sun
    // behind the hull without increasing the direct key, weapon flashes or
    // dock lighting. Use the smoothed irradiance through world transitions.
    state.spaceWeight += (target.spaceWeight-state.spaceWeight)*blend
    const space = (1-indoor)*state.spaceWeight
    const backlight = Math.max(0, -state.sun[2])
    const vacuum = this.chase ? space : 0
    // Warm grazing light from the visible star, cooler bounce on the
    // opposite flank. Leave indoor and surface lighting on their probes.
    const direct = Math.abs(this.chase?.sunSide ?? 0)*vacuum
    this.keyLight.intensity *= 1+.16*vacuum+.28*direct
    this.keyLight.color.b *= 1-.18*direct
    this.keyLight.color.r *= 1+.06*vacuum
    this.fillLight.color.r *= 1-.22*vacuum
    this.fillLight.color.b *= 1+.17*vacuum
    this.fillLight.intensity = state.fillIntensity + space*(1.19 + backlight*1.87)
    this.ambientLight.color.setRGB(state.skyColor[0],state.skyColor[1],state.skyColor[2])
    this.ambientLight.groundColor.setRGB(state.groundColor[0],state.groundColor[1],state.groundColor[2])
    this.ambientLight.intensity = (state.ambientIntensity + space*(.32 + .34*backlight))*(1-.24*vacuum)
    this.keyLight.target.position.set(this.width*.5,this.height*.5,0)
    this.fillLight.target.position.copy(this.keyLight.target.position)
    this.keyDirection.set(state.sun[0],-state.sun[1],state.sun[2]).normalize()
    this.keyLight.position.copy(this.keyLight.target.position).addScaledVector(this.keyDirection,1800)
    const coverage = this.eclipseAt?.(this.width*.5,this.height*.5) ?? 0
    const probe = this.radiance.update(target,state,indoor,landscape,dt,blend === 1,this.reduced.matches,
      coverage,this.reflectionTargets)
    if (this.renderer) this.renderer.toneMappingExposure = 1+(this.radiance.exposure-1)*(1-indoor)
    this.localField = target.field
    if (probe) {
      this.world.environment = probe
      this.world.environmentIntensity = state.reflectionIntensity + space*(.42 + .33*backlight)
      this.reflectionTurn.setFromUnitVectors(this.reflectionAxis,this.keyDirection)
      const g = this.radiance.ground.value
      this.horizon.setFromUnitVectors(this.flightAxis,this.lightDirection.set(g.x,g.y,g.z))
      this.reflectionTurn.slerp(this.horizon,1-state.spaceWeight)
      this.reflectionTurn.slerp(this.horizon.identity(),indoor)
      this.world.environmentRotation.setFromQuaternion(this.reflectionTurn)
    }
    this.lightDirection.set(state.fillDirection[0],-state.fillDirection[1],state.fillDirection[2]+space*.36).normalize()
    this.fillLight.position.copy(this.fillLight.target.position).addScaledVector(this.lightDirection,1800)
  }

  /** The inspector's ignition layer follows the same perspective as the
   * active frame, even while interpolating a close-up or rolling the ship. */
  inspectEngines(ctx: CanvasRenderingContext2D, power:number, gold:boolean) {
    const node=this.hulls.get('inspection')
    if(!node || !this.inspection)return
    const d=this.density,w=this.width,h=this.height
    const cw=Math.ceil(w*d),ch=Math.ceil(h*d)
    if(ctx.canvas.width!==cw)ctx.canvas.width=cw
    if(ctx.canvas.height!==ch)ctx.canvas.height=ch
    ctx.setTransform(d,0,0,d,0,0)
    ctx.clearRect(0,0,w,h)
    this.projectEngines(ctx,node,power,gold)
  }

  // The pilot has just been posed. Resolve the whole wrist chain, including
  // its bank and the extended blade scale, before the scene-wide update.
  epyonBlade(id:string) {
    const node=this.hulls.get(id)
    const edge=node?.rig?.dragon?.edge
    if(!edge || !node.group.visible)return
    edge.updateWorldMatrix(true,false)
    const point=this.nozzlePoint.setFromMatrixPosition(edge.matrixWorld).project(this.camera)
    const x=(1+point.x)*this.width*.5, y=(1-point.y)*this.height*.5
    point.set(0,0,-bladeLength).applyMatrix4(edge.matrixWorld).project(this.camera)
    if(point.z>1 || point.z< -1)return
    return {key:edge,x,y,tx:(1+point.x)*this.width*.5,ty:(1-point.y)*this.height*.5}
  }

  submitWingBeam(id: string, beam: WingBeam, ray: WingRay) {
    const node = this.hulls.get(id)
    if (!this.busters || !node?.rig || !node.group.visible || node.key !== 'wingGundam') return false
    const left = node.rig.sides[0].rail, right = node.rig.sides[1].rail
    if (!left || !right) return false
    // The pilot was just posed. Resolve both arm chains before the scene-wide matrix update.
    left.updateWorldMatrix(true,false)
    right.updateWorldMatrix(true,false)
    return this.busters.submit(beam,ray,this.chase,this.width,this.height,left.matrixWorld,right.matrixWorld,this.reduced.matches)
  }

  // The last displayed release pose already includes the bank, the view
  // rotation and the user's scale. Recenter it on this simulation tick.
  mechReleaseOffset(id:string,key:string,railSide?:-1|1,gnPort=0) {
    const node=this.hulls.get(id)
    if(!node?.rig || !node.group.visible || node.key!==hullKey(key) || (this.chase && !railSide))return
    // Sustained beams are drawn just after their pilot is posed, before
    // the scene-wide matrix update. Refresh only the requested arm chain.
    if(railSide)node.rig.sides[railSide<0 ? 0 : 1].rail?.updateWorldMatrix(true,false)
    const center=this.nozzlePoint.setFromMatrixPosition(node.group.matrixWorld).project(this.camera)
    const cx=center.x,cy=center.y
    let x=0,y=0
    const sides=node.rig.sides
    if(node.rig.reborns){
      const r=node.rig.reborns
      const bone=gnPort?r.fangs[gnPort-1].bone:r.rifle
      bone.updateWorldMatrix(true,false)
      const tip=this.nozzlePoint.set(0,gnPort?-74:-82,gnPort?0:-12).applyMatrix4(bone.matrixWorld).project(this.camera)
      return {x:(tip.x-cx)*this.width*.5,y:(cy-tip.y)*this.height*.5}
    }
    if(railSide && key==='epyon'){
      const toe=node.rig.sides[railSide<0?0:1].boot
      toe.updateWorldMatrix(true,false)
      const tip=this.nozzlePoint.set(0,-9,-41).applyMatrix4(toe.matrixWorld).project(this.camera)
      return {x:(tip.x-cx)*this.width*.5,y:(cy-tip.y)*this.height*.5}
    }
    if(railSide){
      const rail=sides[railSide<0 ? 0 : 1].rail
      if(!rail)return
      const muzzle=key==='ooRaiser'?gnMuzzle:key==='infiniteJustice'?justiceTip:key==='strikeFreedom'?freedomTip:railTip
      const tip=this.nozzlePoint.set(muzzle[0],muzzle[1],muzzle[2]).applyMatrix4(rail.matrixWorld).project(this.camera)
      return {x:(tip.x-cx)*this.width*.5,y:(cy-tip.y)*this.height*.5}
    }
    for(const {side,hand,shoulder} of sides) {
      if(key==='spiegel' && side<0)continue
      // Use the front of the existing armor. The two light traces share
      // one centerline so banking never changes which lane takes damage.
      const point=key==='spiegel'
        ? this.nozzlePoint.set(0,-11,0).applyMatrix4(hand.matrixWorld).project(this.camera)
        : this.nozzlePoint.set(3,3,-23).applyMatrix4(shoulder.matrixWorld).project(this.camera)
      x+=point.x-cx
      y+=cy-point.y
    }
    const scale=key==='spiegel' ? .5 : .25
    return {x:x*this.width*scale,y:y*this.height*scale}
  }

  private projectEngines(ctx: CanvasRenderingContext2D, node: HullNode, power: number, gold: boolean) {
    const ports = getHullRegistration(node.key)?.nozzles
    if (!ports?.length) return
    const w=this.width,h=this.height
    for(const [x,y,z,r] of ports) {
      const p = this.nozzlePoint.set(x,y,z).applyMatrix4(node.rig?.engines.matrixWorld ?? node.object.matrixWorld).project(this.camera)
      const cx = (1+p.x)*w*.5, cy = (1-p.y)*h*.5
      p.set(x,y-r*(this.chase?7:gold?5.6:4.2),z).applyMatrix4(node.rig?.engines.matrixWorld ?? node.object.matrixWorld).project(this.camera)
      const tx = (1+p.x)*w*.5, ty = (1-p.y)*h*.5
      const radius=Math.max(1,node.group.scale.x*r)
      const length=Math.hypot(tx-cx,ty-cy)*power
      ctx.save()
      ctx.translate(cx,cy)
      ctx.rotate(Math.atan2(ty-cy,tx-cx))
      ctx.scale(radius+length,radius*1.5)
      const plume=ctx.createRadialGradient(0,0,0,0,0,1)
      plume.addColorStop(0,'#ffffff')
      plume.addColorStop(.18,gold?'#fff4bc':'#a4f7ff')
      plume.addColorStop(.41,gold?'#ffb84e99':'#20d4ff91')
      plume.addColorStop(1,gold?'#ff4b1600':'#1186f600')
      ctx.globalAlpha=Math.min(1,power*1.3)
      ctx.fillStyle=plume
      ctx.fillRect(-.12,-1,1.12,2)
      ctx.restore()
    }
  }

  private createNode(key: string): HullNode | undefined {
    const renderer = this.renderer
    if (!renderer) return undefined
    const asset = acquireHull(key)
    if (!asset) return undefined
    const group = new Group()
    group.add(asset.object)
    group.visible = false
    group.userData.registration = asset.registration.registration
    const prepared = prepareHullSurfaces(asset.object,key,renderer,this.preparedTextures,this.bossForceField.maskOnly,this.keyDirection,this.radiance,this.combatLights)
    let body: Mesh | undefined
    asset.object.traverse(child => { if (child instanceof Mesh) body = child })
    const ports = key.startsWith('fighter') && body ? fighterSockets(body,key) : asset.registration.nozzles
    // The wake is a sibling of the hull, outside the protection-mask layer.
    const wake=(prepared.rig?.raiser || prepared.rig?.reborns) && body && !this.inspection
      ? new RaiserWake(prepared.rig,body.geometry) : undefined
    if(wake)group.add(wake.root)
    return { wake, devil: prepared.devil, rig: prepared.rig, ports, thrust: 0, bossForceField: 0, lamps: bindHullLamps(asset.object), lampSize: 0, lampOpacity: 0, key, group, body, hit: 0, object: asset.object, used: this.frame,
      materials: prepared.owned, surfaces: prepared.bindings }
  }

  submitHull(draw: LiveHullDraw) {
    if (!this.renderer || this.disposed || this.contextLost) return false
    const key=hullKey(draw.key)
    const intro=this.burst?.model===key && this.burstPilot===draw.id ? this.burst : null
    if(intro)this.orbit?.prepare(draw,intro)
    let node = this.hulls.get(draw.id)
    if (node && node.key !== key) {
      this.releaseNode(node)
      this.hulls.delete(draw.id)
      node = undefined
    }
    if (!node) {
      const pool = this.touchPool(key)
      node = pool?.pop() ?? (pool ? this.createNode(key) : undefined)
      if (!node) {
        if (!this.requests.has(key)&&!this.failed.has(key)) {
          this.requests.add(key)
          void this.prepareHull(key).catch(error => {
            this.failed.add(key)
            console.error('Live hull preparation:',key,error)
            this.reportError('A required 3D hull could not load. Reload to try again.')
          }).finally(() => this.requests.delete(key))
        }
        return false
      }
      this.world.add(node.group)
      this.hulls.set(draw.id,node)
    }
    node.lampSize=draw.size;node.lampOpacity=draw.alpha
    if(node.wake && node.used<this.frame-1)node.wake.reset()
    node.used = this.frame
    if (node.body) node.body.visible = true
    node.transient=draw.id.startsWith('fx:')
    node.exhaustPaint=draw.exhaustPaint ?? (node.rig?.reborns?'#ff163a':node.rig?.raiser?'#15ff89':undefined)
    node.engineWear=draw.pilot ? draw.wear : undefined
    node.thrust=draw.thrust ?? (key.startsWith('fighter') && draw.id.startsWith('enemy:') ? .67 : 0)
    const { group } = node
    group.visible = draw.alpha > .01
    const contact = this.chase?.contacts.get(draw.id)
    // Resolve a faint silhouette first, then the armor and shield as it closes.
    let approach = contact ? Math.min(1, 12/contact.distance) : 1
    if (contact && contact.distance > 8) {
      // A new formation already has a bearing at the horizon. Bring its
      // lights up over the first third of a second, even when its lead
      // ship spawns just outside the gate. Close reinforcements stay solid.
      const age = contact.cruiseEliteAge ?? contact.formationAge ?? 1
      const t = Math.min(1,Math.max(0,age*3))
      const far = Math.min(1,(contact.distance-8)/5)
      approach *= 1-.94*far*(1-t*t*(3-2*t))
    }
    const strength = (draw.bossForceField ?? 0)*approach*approach
    if ((strength > 0) !== (node.bossForceField > 0)) {
      node.object.traverse(child => {
        if (strength > 0) child.layers.enable(BOSS_FORCE_FIELD_LAYER)
        else child.layers.disable(BOSS_FORCE_FIELD_LAYER)
      })
    }
    node.bossForceField = strength
    if (strength > 0) this.bossForceField.include(draw.x,draw.y,
      draw.size*(draw.bossPose || draw.warp ? 2 : 1)+20)
    const shield = draw.pilotProtection
    if (shield && (shield.field > 0 || shield.shield > 0)) {
      // Bound the composite; the mask itself uses the actual perspective camera.
      const warp = draw.warp
      const stretch = warp ? Math.max(1, warp.xx + Math.abs(warp.xy), warp.yy + Math.abs(warp.xy)) : 1
      node.pilotProtection = { ...shield, x: draw.x, y: draw.y, size: draw.size,
        extent: draw.size * (node.rig ? 1.4 : 1) * stretch + 24, angle: draw.angle }
    } else node.pilotProtection = undefined
    const [sx, sy, ox, oy] = group.userData.registration as number[]
    const angle=draw.angle
    const chase = this.chase
    const family = ENEMY_HULL_SPECS[key]?.family
    const eye = this.camera.position
    const focal = eye.z
    const range=contact?.distance ?? draw.escortRange ?? (draw.ascent && chase ? 1+.38*draw.ascent : undefined)
    const depth = range!==undefined ? focal*(range-1) : Math.max(0,draw.depth ?? 0)
    const perspective = 1+depth/focal
    if (contact) {
      // World positions are in camera-height units. Keep only small authored
      // offsets (hit animation and gravity lens) in the projected plane.
      group.position.set(eye.x + contact.worldX*this.height + (draw.x-contact.x*this.width*.01)*perspective,
        eye.y - contact.worldY*this.height - (draw.y-contact.y*this.height*.01)*perspective,-depth)
    } else group.position.set(eye.x+(draw.x-eye.x)*perspective,
      eye.y+(this.height-eye.y-draw.y)*perspective,-depth)
    this.headingTurn.setFromAxisAngle(this.headingAxis,angle)
    // Bank in the hull's local flight frame, then turn that frame on screen.
    // This matches the Canvas hardpoints and keeps a sideways enemy's length.
    const dock = Math.max(0,Math.min(1,draw.dock ?? 0))
    group.quaternion.copy(this.headingTurn)
    if (chase) {
      // Local +Y is the fighter's longitudinal axis. Pitch it into the
      // screen before applying bank so the camera sees the actual stern.
      const rear = draw.pilot || (!family && !draw.depth)
      const pitch = rear ? chase.pitch()
        : draw.devilPose ? -.06 : draw.bossPose ? -.13 : family === 'boss' ? -1.03 : family === 'elite' ? -1.02 : -1.39
      const inbound = contact && family==='normal'
      const yaw = rear ? chase.yaw() : inbound ? contact.heading : 0
      group.rotation.set(pitch, yaw, inbound ? 0 : angle, 'YXZ')
    }
    if(draw.inspection) {
      if (node.rig) {
        group.rotation.set(draw.inspection.pitch,angle,0,'XYZ')
        if(this.inspection){
          // Cross the front key with a cool backlight in the hangar. Reuse
          // the scene lights and leave the campaign's sector lighting alone.
          this.keyDirection.set(-.6,.62,.77).normalize()
          this.keyLight.position.copy(this.keyLight.target.position).addScaledVector(this.keyDirection,1800)
          this.keyLight.color.setHex(0xffefd9)
          this.keyLight.intensity=3.48
          this.fillLight.position.copy(this.fillLight.target.position).add(this.lightDirection.set(1350,780,-340))
          this.fillLight.color.setHex(0xa0cfff)
          this.fillLight.intensity=1.94
          this.ambientLight.intensity=1.15
        }
      } else group.rotation.set(draw.inspection.pitch,0,angle,'XYZ')
    }
    if (node.devil && draw.devilPose) {
      // Stay upright inside the rotated landscape playfield, facing the pilot.
      if (draw.landscape && !chase) group.rotateY(-.55)
    } else if (draw.landscape && !node.rig) {
      const view = draw.bossPose ? this.organicViewTurn : dock > 0
        ? this.viewTurn.copy(this.flightViewTurn).slerp(this.parkedViewTurn,dock) : this.flightViewTurn
      // Background formations can turn back through 180°. Turn them in the
      // flight plane before applying the side view so their decks stay up.
      if (draw.id.startsWith('story:') && !chase) group.quaternion.premultiply(view)
      else group.quaternion.multiply(view)
    }
    const dragon = node.rig?.dragon && draw.landscape && !chase && !draw.inspection
      ? dragonBlend(draw.epyon?.fold ?? 0,this.reduced.matches) : 0
    if (node.rig && draw.landscape && !chase && !draw.inspection) {
      orientSideMech(group.rotation,angle,dock,draw.dragoons ? fullBurstPose(draw.dragoons) : draw.wingBrace)
      // Expose the rifle side and visor between the forward GN binders.
      if(node.rig.raiser)group.rotation.y-=.32*(1-dock)
      // A folded dragon flies along +Y like a fighter. Transfer both
      // the view and roll to the fighter basis during the same fold.
      if (dragon) group.quaternion.slerp(this.viewTurn.copy(this.headingTurn).multiply(this.flightViewTurn),dragon)
    }
    if (node.rig && draw.strike) {
      // Preserve the normal flight heading on both ends of a special.
      const { side, yaw, blend = 1 } = draw.strike
      if (blend < 1) this.viewTurn.copy(group.quaternion)
      group.rotation.set(0, yaw ?? side*1.32, angle+(draw.landscape ? Math.PI/2 : 0), 'ZYX')
      if (blend < 1) group.quaternion.slerp(this.viewTurn, 1-blend)
    }
    // Player frames normally show their stern. Turn the rival towards the
    // pilot in its own flight plane, keeping the deck and the visor upright.
    if (draw.rival && !draw.strike) {
      // Turn into the normal outbound flight attitude before boosting away.
      if (draw.rivalTurn) this.viewTurn.copy(group.quaternion)
      if (node.rig) {
        if (chase) group.rotation.set(-1.30, Math.PI - draw.bank, 0, 'YXZ')
        else if (draw.landscape) group.rotation.set(0, 1.94, angle + Math.PI / 2, 'ZYX')
        else group.rotation.set(-.14, Math.PI, angle, 'YXZ')
      } else if (chase) group.rotation.set(-1.20, 0, Math.PI, 'YXZ')
      else group.rotateZ(Math.PI)
      if (draw.rivalTurn) group.quaternion.slerp(this.viewTurn, draw.rivalTurn)
    }
    // Rotate about the local wing axis, so the nozzle attachments and
    // running lights bank with the nose in each camera basis.
    if (draw.ascent) group.rotateX(draw.ascent * (chase ? .41 : draw.landscape ? .46 : -.49))
    // The same world-size body now travels through the pilot plane.
    const worldSize = draw.size * (node.rig && draw.escortRange ? (draw.strike ? perspective : 1) : contact || (chase && draw.ascent) ? perspective : chase && draw.depth ? 1.24 : draw.escortRange ? 1.32 : 1)
    group.scale.set(worldSize*sx/448, worldSize*sy/448, worldSize*sx/448)
    if (chase) {
      if (draw.pilot && chase.deck!==undefined && !draw.strike && !this.archangel?.root.visible) {
        const metres=100/this.height
        this.chaseScenery?.placePilotShadow((draw.x-this.width*.5)*metres,
          node.rig ? worldSize*plantedHalfSpan*metres : 0, node.rig ? draw.deckContact ?? 1 : 1)
      }
      node.lampSize = worldSize/perspective
      node.lampOpacity *= approach
    }
    const launch = draw.pilot && draw.carrierLane ? this.archangel?.pilotCue : undefined
    if (launch && this.archangel && draw.carrierLane) {
      this.archangel.seat(group,!!node.rig,draw.carrierLane)
      node.lampSize=group.scale.x*288
    }
    group.matrixAutoUpdate = !draw.warp
    if (draw.warp) {
      group.updateMatrix()
      const { xx, xy, yy } = draw.warp
      const basis = group.matrix.elements
      // Three's vertical axis is opposite the logical playfield's.
      for (let column = 0; column < 12; column += 4) {
        const x = basis[column], y = basis[column + 1]
        basis[column] = xx * x - xy * y
        basis[column + 1] = yy * y - xy * x
      }
    }
    node.object.position.set((144*sx+ox-224)/sx,(224-144*sy-oy)/sy,0)
    if(draw.inspection)node.object.position.y -= draw.inspection.focus*288
    let bank = draw.bank*(1-dock)
    if (draw.enemyBank && ENEMY_HULL_SPECS[key]) {
      const motion = draw.enemyBank
      node.bankPose ??= { x: motion.x, y: motion.y, time: motion.time, bank: 0, velocity: 0 }
      bank = updateEnemyBank(node.bankPose, motion, this.reduced.matches)
    } else node.bankPose = undefined
    node.object.rotation.y = this.reduced.matches ? 0 :
      chase?.flight.enabled && draw.pilot && chase.deck === undefined ? chase.turn*.61 : bank * 150*Math.PI/180
    if (node.rig) {
      const freeFlight = chase?.flight.enabled && chase.deck === undefined && (draw.pilot || draw.id.startsWith('fx:mirage:'))
      const turn = freeFlight ? chase.turn : bank / .14
      const climb = freeFlight ? chase.climb : draw.climb ?? 0
      // Let the limbs carry most of the bank. Excess roll hides the bent
      // knee behind the straight leg in the rear camera.
      const suitBank = this.reduced.matches ? 0 : turn*(chase ? .32 : .22)*(1-(draw.wingBrace??0))
      node.object.rotation.y = suitBank + (node.object.rotation.y-suitBank)*dragon
      const lash=draw.epyon
      let tip:Vector3|undefined
      if(lash && lash.move>=3){
        // The camera and the impact use the same playfield axes in all views.
        const x=(chase?chase.xAt(lash.x,lash.y):lash.x)*this.width*.01
        const y=(chase?chase.yAt(lash.y,lash.lift):lash.y)*this.height*.01
        const range=chase?Math.min(2.8,chase.range(lash.y)):.97
        tip=this.bitePoint.set(eye.x+(x-eye.x)*range,eye.y+(this.height-y-eye.y)*range,focal*(1-range))
      }
      poseMechHull(node.rig,draw,!!chase,this.reduced.matches ? 0 : turn,this.fieldTime,
        this.reduced.matches ? 0 : climb, this.reduced.matches, chase ? -chase.pitch()*(1-(this.archangel?.attached ?? 0)) : 0,tip,
        draw.reborns || draw.dragoons || draw.duel?.cut || draw.duel?.flight ? {width:this.width,height:this.height,eye,chase} : undefined,launch)
      if(intro)this.orbit?.pose(node.rig,intro)
    }
    if (node.devil && draw.devilPose) {
      const bite=draw.devilPose.bite
      if (bite) {
        // Invert the camera ray after the hull's yaw, bank and scale are
        // final. Advancing in depth must not move the jaws off the marker.
        const distance=chase ? Math.min(perspective,Math.max(1.28,perspective*.265)) : perspective*.96
        this.bitePoint.set(eye.x+(draw.x+bite.dx-eye.x)*distance,
          eye.y+(this.height-draw.y-bite.dy-eye.y)*distance,focal*(1-distance))
      }
      draw.devilPose.mouths=this.mouths
      node.devil(draw.id,draw.devilPose,this.reduced.matches,bite ? this.bitePoint : undefined)
      // Save offsets from the rendered body centre in logical canvas pixels.
      // The canvas itself is rotated for landscape after this projection.
      for(const point of this.mouths) {
        point.project(this.camera)
        point.set((1+point.x)*this.width*.5-draw.x,(1-point.y)*this.height*.5-draw.y,0)
      }
      this.mouthOwner=draw.id
      this.mouthFrame=this.frame
    }
    if (draw.bossPose) {
      const yaw = draw.landscape ? ORGANIC_BOSS_VIEW_YAW : 0
      // Keep the committed bite/whip lane in the same camera plane while
      // banking the body; the attack rig receives the inverse foreshortening.
      const targetScale = Math.cos(yaw) / Math.cos(yaw + node.object.rotation.y)
      const source = chase && contact && draw.bossPose.attack>0 ? chase.sources.get(contact) : undefined
      if (chase && source && key==='serpentGuardianHull' && source.chargePattern==='cross') {
        // The jaws advance along the warning bearing. Stop the hood short
        // of the cockpit so the pilot and both escape routes stay visible.
        const rail=chase.flight.enabled ? chase.rail : source.chargeTargetY ?? chase.rail
        const reach=chase.range(rail)
        const distance=Math.min(perspective,Math.max(reach+.32,worldSize*.9/(this.height*.58)))
        const x=chase.xAt(source.chargeLane,rail)*this.width*.01
        const y=chase.yAt(rail,chase.flight.attackLift(source))*this.height*.01
        this.bitePoint.set(eye.x+(x-eye.x)*distance,eye.y+(this.height-y-eye.y+this.height*.045)*distance,focal*(1-distance))
        aimSerpentBite(node.object,draw.bossPose,this.bitePoint)
        poseOrganicBoss(node.object,draw.bossPose,draw.id)
      } else poseOrganicBoss(node.object, draw.bossPose, draw.id, targetScale)
    }
    // Saucer spin belongs inside the inclined flight plane. Rotating the
    // projected heading instead makes the disc stand up like a wheel.
    node.object.rotation.z = this.reduced.matches ? 0 : draw.spin ?? 0
    // The existing instance state uses negative hit values for the pilot's red flash.
    node.hit = draw.damageBlink ? -1 : Math.max(0, Math.min(1, draw.hit ?? 0))
    let eclipse = Math.max(0, Math.min(1, this.eclipseAt?.(draw.x,draw.y) ?? 0)) * (1-this.dockBlend)
    if (chase && draw.pilot) {
      if (chase.deck!==undefined) {
        // Overhead crossbeams interrupt the key light until the ship clears
        // the hangar. The deck shade and light strips are in the same frame.
        const z=chase.deck*100
        const rib=Math.max(0,1-Math.abs(((z+47)%40)-20)/7)
        const inside=Math.min(1,Math.max(0,(405-z)/15),Math.max(0,(z+90)/18))
        eclipse=Math.max(eclipse,inside*(.23+.5*rib))
      } else if (this.keyDirection.z<-.02) {
        // Broad penumbra cast by a capital hull between the ship and its star.
        for (const hull of chase.contacts.values()) {
          if (!hull.isBoss || hull.distance<=1) continue
          const dz=(1-hull.distance)*focal
          const t=dz/this.keyDirection.z
          const lightX=draw.x+this.keyDirection.x*t
          const lightY=this.height-draw.y+this.keyDirection.y*t
          const radius=Math.max(.15,hull.radius*.045)*this.height
          const gap=Math.hypot(lightX-eye.x-hull.worldX*this.height,lightY-eye.y+hull.worldY*this.height)
          eclipse=Math.max(eclipse,.82*Math.min(1,Math.max(0,(radius-gap)/(radius*.38))))
        }
      }
    }
    // Keep the background flybys solid. In chase view the same entry
    // curve drives hull contrast, emissive lamps and engine glare.
    const exposure = contact ? .22+.78*approach : depth > 0 && draw.id.startsWith('story:') ? 1/(1+depth*.0024) : 1
    const heat = this.localField?.sample(draw.x,draw.y,true) ?? 0
    const drive = Math.min(1,Math.max(0,(draw.engineBoost ?? .18)/1.35))*(1-dock)
    // Large hulls enter the penumbra a wing at a time. Sample the local
    // gradient in CSS pixels and interpolate it in the existing vertex pass.
    let dx = 0, dy = 0
    if (this.eclipseAt && draw.size >= 80 && !node.transient) {
      const r = draw.size*.24
      const scale = .92*(1-this.dockBlend)/(2*r*perspective)
      dx = (this.eclipseAt(draw.x-r,draw.y)-this.eclipseAt(draw.x+r,draw.y))*scale
      dy = (this.eclipseAt(draw.x,draw.y+r)-this.eclipseAt(draw.x,draw.y-r))*scale
    }
    for (const surface of node.surfaces) {
      if (surface.wear) sampleSurfaceWear(surface.wear,draw,this.reduced.matches)
      surface.local.set(heat,drive,dx,dy)
      surface.material.opacity = node.lampOpacity * surface.opacity
      surface.material.emissiveIntensity = surface.emissiveIntensity + Math.max(0, node.hit) * .38
      if (surface.damageBlink) surface.damageBlink.value = node.hit < 0
      // Shadow the incident light, leaving the painted albedo and weak
      // environment reflection intact on the night side.
      surface.sunVisibility.value = exposure*(1-.92*eclipse)
    }
    return true
  }

  submitDestruction(draw: LiveHullDestruction) {
    const batch=this.destruction.get(draw.key)
    if (!batch || this.deathCount>=12) return false
    let pose=this.deathPoses.find(p=>p.id===draw.id && p.used>=this.frame-1)
    if (!pose) {
      pose=this.deathPoses.find(p=>p.used<this.frame-1)
      if(!pose)for(const candidate of this.deathPoses)if(candidate.used<this.frame && (!pose || candidate.age>pose.age))pose=candidate
      if (!pose) return false
      const source=this.hulls.get(draw.sourceId)
      if (source && source.key===draw.key && (!this.chase || source.used>=this.frame-1)) {
        source.object.updateWorldMatrix(true,false);pose.matrix.copy(source.object.matrixWorld)
        pose.origin.copy(source.group.position)
      } else {
        const registration=getHullRegistration(draw.key)?.registration
        if(!registration)return false
        const [sx,sy,ox,oy]=registration
        this.deathRoot.position.set(draw.x,this.height-draw.y,0)
        this.headingTurn.setFromAxisAngle(this.headingAxis,draw.angle)
        this.deathRoot.quaternion.copy(this.headingTurn)
        if(draw.landscape)this.deathRoot.quaternion.multiply(this.flightViewTurn)
        if (draw.distance!==undefined) this.deathRoot.rotation.set(-1.39,0,0)
        const size=draw.size*(draw.distance ?? 1)
        this.deathRoot.scale.set(size*sx/448,size*sy/448,size*sx/448)
        pose.origin.copy(this.deathRoot.position)
        this.deathObject.position.set((144*sx+ox-224)/sx,(224-144*sy-oy)/sy,0)
        this.deathRoot.updateWorldMatrix(true,true);pose.matrix.copy(this.deathObject.matrixWorld)
      }
      pose.id=draw.id
    }
    pose.used=this.frame;pose.age=draw.age
    const source=this.hulls.get(draw.sourceId)
    if(source)source.group.visible=false
    // Keep the hull's forward momentum; the shader adds rigid separation/spin.
    this.deathMotion.copy(pose.matrix)
    if (draw.distance!==undefined) {
      const eye=this.camera.position
      this.deathMotion.elements[12]+=eye.x+(draw.x-eye.x)*draw.distance-pose.origin.x
      this.deathMotion.elements[13]+=eye.y+(this.height-draw.y-eye.y)*draw.distance-pose.origin.y
      this.deathMotion.elements[14]+=eye.z*(1-draw.distance)-pose.origin.z
    } else {
      this.deathMotion.elements[12]+=draw.driftX*draw.age
      this.deathMotion.elements[13]-=draw.driftY*draw.age
    }
    const admitted=batch.add(this.deathMotion,draw.age,draw.seed,draw.alpha,draw.tempo,draw.style,draw.finale)
    if(admitted)this.deathCount++
    return admitted
  }

  present() {
    if (!this.renderer || this.disposed || this.contextLost) return
    const cpuStart = this.measureGpu ? performance.now() : 0
    // When no actors are visible, clear the previous frame once,
    // then leave the transparent canvas alone until a live hull is submitted.
    // A mask or inspection pass can present the same submitted poses twice.
    // Recount on each pass so a singleton never becomes its own second copy.
    for (const batch of this.batches.values()) { batch.count = 0; batch.instances.reset() }
    this.lamps.clear()
    this.exhaust.begin()
    this.dragoons?.begin()
    this.justiceLight?.begin()
    for(const batch of this.destruction.values())batch.present()
    this.shieldedHulls.length = 0
    this.protectedPilots.length = 0
    let visible = !!this.archangel?.root.visible || this.deathCount>0 || !!this.chase || !!this.effects?.root.visible
    for (const node of this.hulls.values()) {
      if (!node.group.visible) continue
      visible = true
      if (node.bossForceField > 0) this.shieldedHulls.push(node)
      else if (node.pilotProtection) this.protectedPilots.push(node)
      else {
        const batch = this.batches.get(node.key)
        if (batch) {
          if (node.body) node.body.visible = true
          batch.count++
        }
      }
    }
    let wingFlying=false
    if (visible) {
      this.world.updateMatrixWorld()
      for (const node of this.hulls.values()) {
        if (!node.group.visible) continue
        if (!node.transient) this.lamps.addPrepared(node.lamps,node.lampSize,node.lampOpacity)
        if(node.wake && node.rig){
          if(!node.transient && node.thrust && node.rig.airborne>.01 && !this.reduced.matches){
            node.wake.update(node.rig,this.fieldTime,!!this.chase,this.sideView,node.lampOpacity*node.rig.airborne)
          }else if(node.wake.root.visible)node.wake.reset()
        }
        if(node.rig?.justice && !node.transient){
          this.justiceLight?.add(node.rig,this.reduced.matches)
          this.dragoons?.addFatum(node.rig,this.exhaust,this.fieldTime,node.lampOpacity)
        }
        if (node.key==='strikeFreedom' && node.rig && !node.transient) {
          this.dragoons?.add(node.rig,this.exhaust,this.fieldTime,node.lampOpacity,this.reduced.matches)
        }
        if (node.thrust && !node.transient) {
          const rig=node.rig
          const lift=rig?.lift ?? 0
          const power=node.thrust*(1+lift*(lift>0 ? 1.08 : .66))
          this.exhaust.add(rig?.engines.matrixWorld ?? node.object.matrixWorld,node.ports,power,
            node.lampOpacity*(1+Math.min(0,lift)*.44),this.fieldTime,node.key.startsWith('fighter'),node.engineWear,node.exhaustPaint)
          // Low idle flames stay attached to the moving ankle sockets.
          // Only airborne pilots have live ports, never parked or melee rigs.
          if (rig && rig.airborne>.01) {
            if (node.key==='wingGundam' && !this.reduced.matches) {
              wingFlying=true
              if (Number.isFinite(rig.flapStart) && !rig.shedFeathers) {
                if (!this.feathers) {
                  this.feathers=new WingFeathers()
                  this.world.add(this.feathers.mesh)
                }
                this.feathers.shed(rig,this.fieldTime)
              }
            }
            const thrust=bootJetPower(lift)
            const gain=node.lampOpacity*rig.airborne*bootJetGain(lift)
            for (const p of rig.sides) this.exhaust.add(p.boot.matrixWorld,bootPorts,thrust,gain,
              this.fieldTime,false,node.engineWear,node.exhaustPaint)
          }
        }
        if (node.bossForceField || node.pilotProtection) continue
        const batch = this.batches.get(node.key), surface = node.surfaces[0]
        if (node.body && surface && batch && batch.count > 1) {
          batch.instances.add(node.body, surface.material.opacity / Math.max(.0001, surface.opacity),
            surface.sunVisibility.value, node.hit, surface.local.x, surface.local.y, surface.wear)
        }
      }
      this.lamps.addFlashes(this.combatLights.worldPositions,this.combatLights.colors.value)
      this.lamps.present()
      this.exhaust.present()
      this.dragoons?.present()
      this.justiceLight?.present()
      this.feathers?.present(this.fieldTime,wingFlying)
      for (const batch of this.batches.values()) batch.instances.present()
      const pilot=this.burst && this.burstPilot ? this.hulls.get(this.burstPilot) : undefined
      const orbit=this.orbit
      const focus=pilot?.group.visible && pilot.key===this.burst?.model ? pilot.rig : undefined
      if (orbit && focus && this.burst) {
        orbit.enter(this.camera,focus,this.burst,this.sideView,this.reduced.matches,
          this.keyLight,this.fillLight,this.ambientLight)
      }
      try {
        this.gpuTimer.render(this.renderer.getContext() as WebGL2RenderingContext,this.measureGpu,this.drawWorld)
      } finally {
        if (focus) orbit?.restore(this.camera,this.keyLight,this.fillLight,this.ambientLight)
      }
    }
    else if (this.hadVisibleHulls) this.renderer.clear()
    else this.renderer.info.reset()
    if (!visible) this.feathers?.present(this.fieldTime,false)
    this.hadVisibleHulls = visible
    for (const [id, node] of this.hulls) {
      if (node.transient||ENEMY_HULL_SPECS[node.key] ? node.used === this.frame : this.frame-node.used < 120) continue
      this.releaseNode(node)
      this.hulls.delete(id)
    }
    trimHullAssets()
    this.cpuSubmitMs = this.measureGpu ? performance.now() - cpuStart : 0
  }

  private releaseNode(node: HullNode) {
    node.bankPose = undefined
    node.wake?.reset()
    const pool = this.nodePools.get(node.key)
    const limit=8
    if (!this.disposed && pool && pool.length < limit) {
      node.group.visible = false; node.group.removeFromParent()
      pool.push(node)
      return
    }
    node.wake?.dispose()
    for (const material of node.materials) material.dispose()
    releaseHull(node.key, node.object)
    node.group.removeFromParent()
  }

  getCpuSubmissionMs() { return this.cpuSubmitMs }

  getShipStats() {
    return { lampPoints: this.lamps.count, lampDraws: this.lamps.points.visible?1:0, hulls: [...this.hulls.values()].filter(node => node.group.visible).length,
      textures: this.renderer?.info.memory.textures ?? 0,
      drawCalls: this.renderer?.info.render.calls ?? 0,
      triangles: this.renderer?.info.render.triangles ?? 0,
      cpuSubmitMs: this.cpuSubmitMs, gpuFrameMs: this.gpuTimer.milliseconds, gpuSubmittedAt: this.gpuTimer.submittedAt, gpuSampleAgeMs: this.gpuTimer.age,
      instanceBatches: [...this.batches.values()].filter(batch => batch.instances.mesh.visible).length }
  }

  destroy() {
    if (this.disposed) return
    this.disposed = true
    this.fractures.stop()
    unbindLiveHulls(this)
    this.justiceLight?.dispose()
    this.justiceLight=undefined
    this.dragoons?.dispose()
    this.dragoons = undefined
    this.busters?.dispose()
    this.busters = undefined
    this.effects?.dispose()
    this.effects = undefined
    if (this.chaseScenery) {
      this.chaseScenery.dispose()
      if (this.chaseScenery.mesiah) releaseHull('mesiahBlack',this.chaseScenery.mesiah)
    }
    this.chaseScenery = undefined
    this.archangel?.dispose()
    this.archangel=undefined
    for (const node of this.hulls.values()) this.releaseNode(node)
    this.hulls.clear()
    for (const batch of this.batches.values()) { batch.instances.destroy(); this.releaseNode(batch.owner) }
    this.batches.clear()
    for(const batch of this.destruction.values())batch.destroy()
    this.destruction.clear()
    for (const pool of this.nodePools.values()) for (const node of pool) this.releaseNode(node)
    this.nodePools.clear();this.failed.clear();this.requests.clear()
    for (const target of this.reflectionTargets) target.dispose()
    this.reflectionTargets.length = 0
    this.radiance.clear()
    this.orbit?.charge.dispose()
    this.lamps.destroy()
    this.feathers?.dispose()
    this.exhaust.dispose()
    this.uploadTarget.dispose()
    this.bossForceField.dispose()
    this.shieldedHulls.length = 0
    this.protectedPilots.length = 0
    this.gpuTimer.reset()
    this.world.environment = null
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.lost)
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.restored)
      this.renderer.dispose()
      this.renderer.forceContextLoss()
      this.renderer.domElement.remove()
      this.renderer = null
    }
  }
}
