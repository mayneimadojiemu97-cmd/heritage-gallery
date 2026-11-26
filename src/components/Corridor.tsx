import { useEffect, useMemo, useRef, useState } from 'react'
import { artSrc, artworks, byId, type Artwork } from '../data/artworks'
import type { CorridorHandle, Placement, RoomDef } from '../corridor/scene'
import { useShop } from '../state/shop'
import { FirstRoom } from './FirstRoom'
import { WallLabel } from './WallLabel'

/** The exhibition hang: which work goes where, room by room */
const HANG: { id: string; side: -1 | 1; z: number; h: number }[] = [
  { id: 'portrait-red-shawl', side: -1, z: -7.5, h: 3.5 },
  { id: 'peony-still-life', side: 1, z: -13, h: 3.2 },
  { id: 'magnolia-study', side: -1, z: -26, h: 3.4 },
  { id: 'hydrangea-study', side: 1, z: -30.5, h: 3.3 },
  { id: 'lily-study', side: -1, z: -35.4, h: 2.5 },
  { id: 'villa-landscape', side: -1, z: -48, h: 3.4 },
  { id: 'river-landscape', side: 1, z: -53.5, h: 3.0 },
  { id: 'pastoral-landscape', side: -1, z: -64.5, h: 2.7 },
  { id: 'woodland-path', side: 1, z: -68.5, h: 2.7 },
]

export const ROOMS: (RoomDef & { blurb: string })[] = [
  { name: 'Faces and flowers', start: 0, blurb: 'A portrait and a still life face each other across the first room.' },
  { name: 'Botanical studies', start: -20, blurb: 'Plates drawn to identify a plant, hung like paintings.' },
  { name: 'Wide horizons', start: -40, blurb: 'Valleys, villas and slow rivers.' },
  { name: 'Paths and pastorals', start: -60, terracotta: true, blurb: 'Prints and editions for every wall.' },
]

const CAM_START = 9
const CAM_END = -69
const END_Z = -80

const zToProgress = (z: number) => (CAM_START - z) / (CAM_START - CAM_END)

function useMode() {
  const get = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = window.matchMedia('(max-width: 760px)').matches
    let gl = false
    try {
      const c = document.createElement('canvas')
      gl = !!(c.getContext('webgl2') || c.getContext('webgl'))
    } catch {
      gl = false
    }
    return reduced ? 'static' : small || !gl ? 'procession' : '3d'
  }
  const [mode, setMode] = useState<'3d' | 'procession' | 'static'>(get)
  useEffect(() => {
    const mq = [window.matchMedia('(prefers-reduced-motion: reduce)'), window.matchMedia('(max-width: 760px)')]
    const on = () => setMode(get())
    mq.forEach((m) => m.addEventListener('change', on))
    return () => mq.forEach((m) => m.removeEventListener('change', on))
  }, [])
  return mode
}

export function Corridor() {
  const mode = useMode()
  return (
    <section id="exhibition" className="exhibition" aria-label="The entrance gallery and the current exhibition">
      <a className="skip-link" href="#exhibitions">
        Skip the exhibition walk
      </a>
      {mode === '3d' ? (
        <Corridor3D />
      ) : (
        <>
          <FirstRoom
            variant="static"
            onEnter={() => document.getElementById('procession')?.scrollIntoView({ behavior: 'smooth' })}
          />
          <Procession animated={mode === 'procession'} />
        </>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Desktop: scroll-driven 3D walk                                      */
/* ------------------------------------------------------------------ */

/** Scroll budget, in viewport heights (vh) */
const WALK_IN = 110 // entrance room: walking toward the arch
const CORR_START = 80 // the corridor camera starts moving while the room dissolves
const CORR_VH = 660 // the walk through the four rooms
const TRACK_VH = CORR_START + CORR_VH + 100

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

function Corridor3D() {
  const { openDetail } = useShop()
  const trackRef = useRef<HTMLDivElement>(null)
  const stageWrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const handle = useRef<CorridorHandle | null>(null)
  const [progress, setProgress] = useState(0)
  const [inRoom, setInRoom] = useState(true) // still in the entrance room
  const [focus, setFocus] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  const placements = useMemo<Placement[]>(
    () =>
      HANG.map((h) => {
        const a = byId(h.id)!
        const img = a.framed ? a.img.framed : a.img.canvas
        return { ...h, src: artSrc(h.id, a.framed ? 'framed' : 'canvas'), aspect: img[0] / img[1], plain: !a.framed }
      }),
    [],
  )

  useEffect(() => {
    const track = trackRef.current!
    const wrap = stageWrapRef.current!
    let disposed = false
    let visible = true
    let walking = false

    const activate = () => handle.current?.setActive(visible && walking)

    // The corridor sits behind the entrance room, so build it soon after the page settles
    const build = async () => {
      if (handle.current || disposed) return
      try {
        const { createCorridor } = await import('../corridor/scene')
        if (disposed) return
        handle.current = createCorridor(stageRef.current!, {
          placements,
          rooms: ROOMS,
          endZ: END_Z,
          camStart: CAM_START,
          camEnd: CAM_END,
          onFocus: setFocus,
          onSelect: (id) => openDetail(id),
          onReady: () => setReady(true),
        })
        onScroll()
        activate()
      } catch {
        setFailed(true)
      }
    }
    const buildTimer = window.setTimeout(build, 700)

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting
        if (visible) build()
        activate()
      },
      { rootMargin: '400px 0px' },
    )
    io.observe(track)

    const onScroll = () => {
      const r = track.getBoundingClientRect()
      const s = (-r.top / window.innerHeight) * 100 // scrolled distance in vh
      // entrance room: walk toward the arch, then dissolve into the corridor beyond it
      const t = clamp01(s / WALK_IN)
      const zoom = 1 + 2.6 * t * t
      wrap.style.setProperty('--fr-zoom', zoom.toFixed(4))
      wrap.style.setProperty('--fr-copy', (1 - clamp01(s / 32)).toFixed(3))
      wrap.style.setProperty('--fr-fade', (1 - clamp01((s - 80) / 28)).toFixed(3))
      wrap.style.setProperty('--fr-light', (1 + 0.38 * t * t).toFixed(3))
      const p = clamp01((s - CORR_START) / CORR_VH)
      handle.current?.setProgress(p)
      setProgress(p)
      setInRoom(s < 100)
      wrap.classList.toggle('is-past-room', s > 116)
      const w = s > 30
      if (w !== walking) {
        walking = w
        activate()
      }
    }
    const onResize = () => {
      handle.current?.resize()
      onScroll()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    onScroll()
    return () => {
      disposed = true
      window.clearTimeout(buildTimer)
      io.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      handle.current?.dispose()
      handle.current = null
    }
  }, [placements, openDetail])

  if (failed)
    return (
      <>
        <FirstRoom variant="static" onEnter={() => document.getElementById('procession')?.scrollIntoView({ behavior: 'smooth' })} />
        <Procession animated />
      </>
    )

  const scrollToVh = (vh: number) => {
    const top = trackRef.current!.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + (vh / 100) * window.innerHeight, behavior: 'smooth' })
  }
  const roomIndex = ROOMS.reduce((acc, r, i) => (progress >= zToProgress(r.start + 2) ? i : acc), -1)
  const goRoom = (i: number) => scrollToVh(CORR_START + zToProgress(ROOMS[i].start - 3) * CORR_VH)
  const focusArt = focus ? byId(focus) : undefined
  const atStart = !inRoom && progress < 0.11
  const atEnd = progress > 0.95

  return (
    <div className="corridor-track" ref={trackRef} style={{ height: `${TRACK_VH}vh` }}>
      <span id="walk" className="walk-anchor" style={{ top: `${CORR_START + 30}vh` }} aria-hidden="true" />
      <div className="corridor-stage" ref={stageWrapRef}>
        <div className="corridor-canvas" ref={stageRef} />
        <div className={`corridor-veil ${ready ? 'is-ready' : ''}`} aria-hidden="true" />

        <div className={`corridor-intro ${atStart ? 'is-on' : ''}`}>
          <p className="kicker">Now showing</p>
          <h2 className="display-l">The Long Gallery</h2>
          <p className="lede">
            Nine works hung across four rooms. Keep scrolling to walk through, and select any painting to see it
            up close.
          </p>
        </div>

        <nav className={`room-index ${inRoom ? 'is-hidden' : ''}`} aria-label="Exhibition rooms">
          <ol>
            {ROOMS.map((r, i) => (
              <li key={r.name}>
                <button
                  className={i === roomIndex ? 'is-current' : ''}
                  aria-current={i === roomIndex ? 'true' : undefined}
                  onClick={() => goRoom(i)}
                  tabIndex={inRoom ? -1 : 0}
                >
                  <span className="room-num">Room {['I', 'II', 'III', 'IV'][i]}</span>
                  <span className="room-name">{r.name}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="room-progress" aria-hidden="true">
            <span style={{ transform: `scaleY(${progress})` }} />
          </div>
        </nav>

        <div className={`corridor-label ${focusArt && !atEnd && !inRoom ? 'is-on' : ''}`} aria-live="polite">
          {focusArt && <WallLabel art={focusArt} compact />}
        </div>

        <div className={`corridor-end ${atEnd ? 'is-on' : ''}`}>
          <h2 className="display-m">The exhibition continues in the collection</h2>
          <div className="btn-row">
            <a className="btn btn-dark" href="#collections">
              Browse the collections
            </a>
            <a className="btn btn-ghost" href="#featured">
              See works for sale
            </a>
          </div>
        </div>

        {/* the entrance room sits in front of the corridor and dissolves through its arch */}
        <FirstRoom variant="stage" onEnter={() => scrollToVh(CORR_START + 30)} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Mobile and reduced motion: a procession of large framed works       */
/* ------------------------------------------------------------------ */

function Procession({ animated }: { animated: boolean }) {
  const list = useRef<HTMLOListElement>(null)
  const grouped = ROOMS.map((r, i) => ({
    room: r,
    i,
    works: HANG.filter((h) => h.z <= r.start && h.z > r.start - 20).map((h) => byId(h.id)!) as Artwork[],
  }))

  useEffect(() => {
    if (!animated) return
    const items = Array.from(list.current!.querySelectorAll<HTMLElement>('.proc-work'))
    let raf = 0
    const update = () => {
      raf = 0
      const vh = window.innerHeight
      for (const el of items) {
        const r = el.getBoundingClientRect()
        const c = (r.top + r.height / 2 - vh / 2) / vh // 0 when centred
        const d = Math.min(1, Math.abs(c))
        // approaching from below: small and far; centred: full size; above: passes and recedes
        const scale = 1 - d * 0.16
        const lift = c * -24
        el.style.setProperty('--s', scale.toFixed(3))
        el.style.setProperty('--y', `${lift.toFixed(1)}px`)
        el.style.setProperty('--o', (1 - Math.max(0, d - 0.35) * 0.9).toFixed(3))
      }
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [animated])

  return (
    <div className={`procession ${animated ? 'is-animated' : ''}`} id="procession">
      <span id="walk" aria-hidden="true" />
      <header className="procession-head">
        <p className="kicker">Now showing</p>
        <h2 className="display-l">The Long Gallery</h2>
        <p className="lede">Nine works hung across four rooms. Select any painting to see it up close.</p>
      </header>
      <ol className="procession-list" ref={list}>
        {grouped.map(({ room, i, works }) => (
          <li key={room.name} className={`proc-room ${room.terracotta ? 'is-terracotta' : ''}`}>
            <div className="proc-arch" aria-hidden="true" />
            <h3 className="proc-room-title">
              <span>Room {['I', 'II', 'III', 'IV'][i]}</span> {room.name}
            </h3>
            {works.map((a) => (
              <ProcessionWork key={a.id} art={a} />
            ))}
          </li>
        ))}
      </ol>
    </div>
  )
}

function ProcessionWork({ art }: { art: Artwork }) {
  const { openDetail } = useShop()
  return (
    <figure className="proc-work">
      <button className="proc-frame" data-cursor="View" onClick={() => openDetail(art.id)} aria-label={`View ${art.title}`}>
        <img
          src={artSrc(art.id, art.framed ? 'framed' : 'canvas')}
          width={(art.framed ? art.img.framed : art.img.canvas)[0]}
          height={(art.framed ? art.img.framed : art.img.canvas)[1]}
          alt={`${art.title}, ${art.category.toLowerCase()}${art.framed ? ' in a gilt frame' : ''}`}
          loading="lazy"
          decoding="async"
        />
      </button>
      <figcaption>
        <WallLabel art={art} compact />
      </figcaption>
    </figure>
  )
}

export const exhibitionWorks = HANG.map((h) => byId(h.id)!).filter(Boolean)
export { artworks }
