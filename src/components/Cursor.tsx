import { useEffect, useRef, useState } from 'react'

/**
 * Gallery cursor: a point of light with a pulsing ring, the same beacon that marks
 * the passage in the entrance room. Mouse and trackpad only; touch screens and
 * reduced-motion users keep the system cursor.
 *
 * Labels come from the nearest [data-cursor] ancestor; buttons and links enlarge the
 * ring; text fields fall back to the native text cursor.
 */
export function Cursor() {
  const [enabled, setEnabled] = useState(false)
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const check = () => setEnabled(fine.matches && !reduced.matches)
    check()
    fine.addEventListener('change', check)
    reduced.addEventListener('change', check)
    return () => {
      fine.removeEventListener('change', check)
      reduced.removeEventListener('change', check)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    const root = document.documentElement
    root.classList.add('has-cursor')
    const d = dot.current!
    const r = ring.current!
    const l = label.current!
    let x = -100
    let y = -100
    let rx = -100
    let ry = -100
    let raf = 0
    let scrollTimer = 0
    let lastText = ''

    const loop = () => {
      rx += (x - rx) * 0.2
      ry += (y - ry) * 0.2
      d.style.transform = `translate3d(${x}px, ${y}px, 0)`
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0)`
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 ? requestAnimationFrame(loop) : 0
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop)
    }

    const setState = (target: Element | null) => {
      let text = ''
      let mode = ''
      const el = target as HTMLElement | null
      if (!el) return
      if (el.closest('input, textarea, select, [contenteditable="true"]')) mode = 'native'
      else if (el instanceof HTMLCanvasElement && el.style.cursor === 'pointer') {
        mode = 'view'
        text = 'View'
      } else {
        const labelled = el.closest<HTMLElement>('[data-cursor]')
        const interactive = el.closest('a, button, [role="button"], label, summary')
        if (labelled && (!interactive || labelled.contains(interactive) === false || labelled === interactive)) {
          text = labelled.dataset.cursor || ''
          mode = 'view'
        } else if (interactive) mode = 'link'
        else if (labelled) {
          text = labelled.dataset.cursor || ''
          mode = 'view'
        }
      }
      root.dataset.cursorMode = mode
      if (text !== lastText) {
        lastText = text
        l.textContent = text
      }
      r.classList.toggle('has-label', !!text)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      x = e.clientX
      y = e.clientY
      root.classList.add('cursor-in')
      setState(e.target as Element)
      kick()
    }
    const onLeave = () => root.classList.remove('cursor-in')
    const onDown = () => root.classList.add('cursor-down')
    const onUp = () => root.classList.remove('cursor-down')
    const onScroll = () => {
      root.classList.add('cursor-scrolling')
      window.clearTimeout(scrollTimer)
      scrollTimer = window.setTimeout(() => {
        root.classList.remove('cursor-scrolling')
        // what is under the pointer changes as the page moves
        setState(document.elementFromPoint(x, y))
      }, 160)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(scrollTimer)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('mouseleave', onLeave)
      root.classList.remove('has-cursor', 'cursor-in', 'cursor-down', 'cursor-scrolling')
      delete root.dataset.cursorMode
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <div className="cursor" aria-hidden="true">
      <div className="cursor-ring" ref={ring}>
        <i className="cursor-pulse" />
        <span className="cursor-label" ref={label} />
      </div>
      <div className="cursor-dot" ref={dot} />
    </div>
  )
}
