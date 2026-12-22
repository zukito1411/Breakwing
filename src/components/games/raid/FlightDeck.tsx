import { mountInspection } from './raidRenderers'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { ShipCosmeticEquipState } from '../../../progression'
import type { LanguageCode } from '../../../i18n'
import { GameDialog } from '../../ui/GameDialog'
import { isRaidMech } from './mechArtwork'
import { isInterceptor } from './flightKeys'
import { flightText } from './flightText'
import type { ThreeShipPresentation } from './threeShipPresentation'
import './flightDeck.css'

const views = [
  { yaw: -1.14, pitch: -0.63, focus: 0, zoom: 1 },
  { yaw: -0.87, pitch: -0.52, focus: 0.16, zoom: 1.78 },
  { yaw: 0.26, pitch: -1.18, focus: -0.32, zoom: 1.56 },
  { yaw: -1.48, pitch: -0.28, focus: -0.09, zoom: 1.82 },
]
const suitViews = [
  {yaw:2.58,pitch:.08,focus:0,zoom:.97},
  {yaw:3.38,pitch:.08,focus:.266,zoom:2.32},
  {yaw:-.42,pitch:-.19,focus:.16,zoom:1.84},
  {yaw:.18,pitch:-.1,focus:.04,zoom:.84},
]
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))
type Controls = {
  load: (key: string) => void
  focus: (at: number) => void
  turn: (by: number) => void
  zoom: (by: number) => void
  resize: () => void
}

// One isolated viewer per hangar. Moving into the dialog reparents its
// existing canvas without compiling a second copy of the ship.
export function FlightDeck({
  ship,
  name,
  language,
  cosmetics,
  unlocked,
  children,
}: {
  ship: string
  name: string
  language: LanguageCode
  cosmetics: ShipCosmeticEquipState
  unlocked: boolean
  children: ReactNode
}) {
  const [full, expand] = useState(false)
  const [part, select] = useState(0)
  const [ready, setReady] = useState('')
  const slot = useRef<HTMLDivElement>(null),
    viewer = useRef<Controls | null>(null)
  const [host] = useState(() => {
    const el = document.createElement('div')
    el.className = 'deck-model'
    return el
  })
  const trail = useRef(Boolean(cosmetics.trail))
  useEffect(() => {
    trail.current = Boolean(cosmetics.trail)
    viewer.current?.resize()
  }, [cosmetics.trail])
  const labels = flightText(language)
  const suit = isRaidMech(ship)
  const enabled = isInterceptor(ship) || suit
  const parts = suit ? [labels.suit,labels.head,labels.parts[2],ship==='spiegel' || ship==='wingGundam'||ship==='epyon'||ship === 'strikeFreedom' || ship === 'infiniteJustice' || ship === 'ooRaiser' || ship === 'reborns'?labels.action:labels.burning] : labels.parts
  const live = enabled && ready === ship
  useEffect(() => {
    const target = slot.current
    if (!target || !enabled) return
    target.append(host)
    viewer.current?.resize()
    const observer = new ResizeObserver(() => viewer.current?.resize())
    observer.observe(target)
    return () => observer.disconnect()
  }, [host, full, enabled])
  useEffect(() => {
    if (!enabled) return
    let disposed = false,
      scene: ThreeShipPresentation | undefined,
      frame = 0,
      key = '',
      pending = '',
      start = 0
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const ignitionLayer = document.createElement('canvas')
    ignitionLayer.setAttribute('aria-hidden', 'true')
    const light = ignitionLayer.getContext('2d')
    const pose = { ...views[0], deployment: 0, fold: 0 },
      goal = { ...pose }
    const pointers = new Map<number, [number, number]>()
    let focus = 0,
      previous = 0
    const redraw = () => {
      if (!frame && !disposed) frame = requestAnimationFrame(render)
    }
    function render(now: number) {
      frame = 0
      if (disposed || !scene || !key || document.hidden) return
      const w = host.clientWidth,
        h = host.clientHeight
      if (!w || !h) return
      const seconds = (now - start) / 1000
      const ignition = reduced ? 1 : clamp(seconds / 1.25, 0, 1)
      const k = reduced ? 1 : 1 - Math.exp(-Math.min(64, now - previous) * 0.014)
      previous = now
      let moving = false
      for (const axis of ['yaw', 'pitch', 'focus', 'zoom', 'deployment', 'fold'] as const) {
        const diff = goal[axis] - pose[axis]
        if (Math.abs(diff) > 0.0005) moving = true
        pose[axis] += diff * k
      }
      const size = Math.min(w * 0.94, h * 1.08) * pose.zoom
      scene.render({ width: w, height: h, dpr: devicePixelRatio || 1, dock: 0.64 })
      const power = focus === 2 ? 1 : Math.min(1, ignition * 1.5) * (0.64 + 0.34 * Math.sin(ignition * Math.PI))
      const ok = scene.submitHull({
        key,
        id: 'inspection',
        x: w * 0.5,
        y: h * 0.5,
        size,
        angle: pose.yaw - 0.38 * (1 - ignition) ** 3,
        inspection: { pitch: pose.pitch, focus: pose.focus, fold: pose.fold },
        alpha: 1,
        landscape: false,
        bank: 0,
        engineBoost: power,
        burning: pose.deployment, attack: key==='spiegel'?pose.deployment:0,
        bay: focus === 3 ? 1 : Math.sin(ignition * Math.PI),
        steer: focus === 2 ? 0.68 : 0,
      })
      scene.present()
      if (ok && key === pending) {
        if (light) scene.inspectEngines(light, power, trail.current)
        setReady(key)
      }
      if (moving || ignition < 1) redraw()
    }
    const reset = (i: number) => {
      focus = i
      select(i)
      Object.assign(goal, isRaidMech(key) ? suitViews[i] : views[i], {deployment:i===3 ? 1 : 0})
      if(key==='reborns'){
        if(i===0)Object.assign(goal,{yaw:-2.86,zoom:.94})
        if(i===3)Object.assign(goal,{yaw:-2.68,pitch:.14,focus:.04,zoom:.79})
      }
      if(key==='ooRaiser'){
        if(i===0)goal.yaw=-2.52
        if(i===3)Object.assign(goal,{yaw:-2.59,pitch:-.06,focus:.035,zoom:.82})
      }
      goal.fold=(key==='strikeFreedom' || key==='infiniteJustice') && i!==3 ? 1 : 0
      if(key === 'strikeFreedom' || key === 'infiniteJustice'){
        if(i===0)Object.assign(goal,{yaw:2.91,zoom:.93,focus:.035})
        if(i===3)Object.assign(goal,key==='strikeFreedom'
          ? {yaw:3.31,pitch:-.06,zoom:.60,focus:.21}
          : {yaw:3.04,zoom:.65,focus:.13})
        if(i===2)Object.assign(goal,{yaw:-.19,pitch:.04,zoom:.9,focus:.04})
      }
      // Inspect the complete open fan from behind before bracing for a salvo.
      if(key==='strikeFreedom' && i===2)Object.assign(goal,{yaw:0,zoom:.61,focus:.16,fold:0})
      if (key==='epyon' && i===0) goal.yaw=-2.90
      pose.yaw -= Math.round((pose.yaw - goal.yaw) / (2 * Math.PI)) * 2 * Math.PI
      redraw()
    }
    // Serialize rapid roster changes, dropping superseded requests before
    // mesh admission. The previous request cannot replace a newer choice.
    let busy = false,
      initialized = false
    const prepare = async () => {
      if (!scene || !initialized || busy || disposed) return
      busy = true
      try {
        while (pending && pending !== key && !disposed) {
          const next = pending
          await scene.prepareHull(next)
          if (disposed) return
          key = next
          if (key === pending) {
            start = performance.now()
            previous = start
            reset(0)
            pose.fold=goal.fold
          }
        }
      } catch {
        if (!disposed) setReady('')
      } finally {
        busy = false
      }
    }
    const zoom = (by: number) => {
      goal.zoom = clamp(goal.zoom * by, 0.58, 2.35)
      redraw()
    }
    const turn = (by: number) => {
      goal.yaw += by
      redraw()
    }
    const controls = {
      load: (next: string) => {
        pending = next
        if (key === next) redraw()
        else void prepare()
      },
      focus: reset,
      turn,
      zoom,
      resize: redraw,
    }
    viewer.current = controls
    const onDown = (e: PointerEvent) => {
      if (pointers.size >= 2) return
      host.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, [e.clientX, e.clientY])
    }
    const onMove = (e: PointerEvent) => {
      const before = pointers.get(e.pointerId)
      if (!before) return
      if (pointers.size === 1) {
        goal.pitch = clamp(goal.pitch + (e.clientY - before[1]) * 0.014, -Math.PI, Math.PI)
        turn((e.clientX - before[0]) * 0.014)
      } else
        for (const point of pointers.values())
          if (point !== before) {
            const previousDistance = Math.hypot(before[0] - point[0], before[1] - point[1])
            if (previousDistance > 4) zoom(Math.hypot(e.clientX - point[0], e.clientY - point[1]) / previousDistance)
          }
      before[0] = e.clientX
      before[1] = e.clientY
    }
    const release = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      zoom(Math.exp(-e.deltaY * 0.0014))
    }
    host.addEventListener('pointerdown', onDown)
    host.addEventListener('pointermove', onMove)
    host.addEventListener('lostpointercapture', release)
    host.addEventListener('wheel', wheel, { passive: false })
    document.addEventListener('visibilitychange', redraw)
    const instance = mountInspection(host, () => {
      if (!disposed) setReady('')
    })
    scene = instance.ships
    void instance.ready.then(ready => {
      if (ready && !disposed) {
        host.prepend(ignitionLayer)
        initialized = true
        void prepare()
      }
    })
      .catch(() => {
        if (!disposed) setReady('')
      })
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      viewer.current = null
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('lostpointercapture', release)
      host.removeEventListener('wheel', wheel)
      document.removeEventListener('visibilitychange', redraw)
      instance.release()
      host.replaceChildren()
      host.remove()
    }
  }, [host, enabled])
  useEffect(() => {
    setReady('')
    viewer.current?.load(ship)
  }, [ship])
  if (!enabled) return <>{children}</>
  const viewport = (
    <div className="deck-view" data-ready={live} data-locked={!unlocked && !full} ref={slot}>
      {cosmetics.aura && <div className="raid-hangar__aura raid-hangar__aura--active" />}
      {cosmetics.frame && <div className="raid-hangar__frame raid-hangar__frame--active" />}
    </div>
  )
  const choose = (index: number) => viewer.current?.focus(index)
  return (
    <>
      {!live && children}
      {!full && viewport}
      {live && !full && (
        <button type="button" className="deck-inspect" onClick={() => expand(true)}>
          {labels.inspect} <b>3D</b>
        </button>
      )}
      {full &&
        createPortal(
          <GameDialog className="flight-dialog" aria-labelledby="flight-model-name" onDismiss={() => expand(false)}>
            <section className="deck-full">
              <header>
                <div>
                  <small>
                    {labels.systems} / 0{part + 1}
                  </small>
                  <h2 id="flight-model-name">{name}</h2>
                </div>
                <button data-dialog-dismiss onClick={() => expand(false)}>
                  {labels.back}
                </button>
              </header>
              <div className="deck-bay">
                {viewport}
                <div className="deck-legend">
                  <b>{parts[part]}</b>
                  <span>{labels.drag}</span>
                </div>
              </div>
              <div className="deck-controls">
                <div>
                  {views.map((_, i) => (
                    <button key={i} aria-pressed={part === i} onClick={() => choose(i)}>
                      {parts[i]}
                    </button>
                  ))}
                </div>
                <div>
                  <button aria-label={labels.left} onClick={() => viewer.current?.turn(-Math.PI / 6)}>
                    ↶
                  </button>
                  <button aria-label={labels.right} onClick={() => viewer.current?.turn(Math.PI / 6)}>
                    ↷
                  </button>
                  <button aria-label="−" onClick={() => viewer.current?.zoom(0.8)}>
                    −
                  </button>
                  <button aria-label="+" onClick={() => viewer.current?.zoom(1.25)}>
                    +
                  </button>
                  <button onClick={() => choose(0)}>{labels.reset}</button>
                </div>
              </div>
            </section>
          </GameDialog>,
          document.body,
        )}
    </>
  )
}
