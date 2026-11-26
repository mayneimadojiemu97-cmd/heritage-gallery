/**
 * Brand mark and icon set.
 * One drawing system: 24-unit grid, 1.35 stroke, round caps and joins.
 * The mark is the receding arcade from the entrance room: an outer arch, an inner arch
 * and the point of light at the end of the passage.
 */

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg className="logo-mark" viewBox="0 0 28 32" width={(size * 28) / 32} height={size} aria-hidden="true">
      <path d="M3.5 30.5V13.25a10.5 10.5 0 0 1 21 0V30.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 30.5V17.5a5 5 0 0 1 10 0v13" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.7" />
      <path d="M1.25 30.5h25.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
      <circle className="logo-light" cx="14" cy="22.25" r="1.7" />
    </svg>
  )
}

/** Placeholder lockup until the brand name is decided: swap the word in one place */
export const BRAND_WORD = 'Gallery'

export function Logo({ descriptor = true }: { descriptor?: boolean }) {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-word">{BRAND_WORD}</span>
      {descriptor && (
        <>
          <span className="logo-rule" aria-hidden="true" />
          <span className="logo-desc">Vintage art, newly hung</span>
        </>
      )}
    </span>
  )
}

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.35,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export function HeartIcon({ filled = false, size = 20 }: { filled?: boolean; size?: number }) {
  return (
    <svg {...base} width={size} height={size} className={`icon icon-heart ${filled ? 'is-filled' : ''}`}>
      <path
        d="M12 19.6c-.28 0-6.3-3.62-7.86-7.5C3 9.27 4.65 6 7.78 6c1.9 0 3.35 1.1 4.22 2.68C12.87 7.1 14.32 6 16.22 6 19.35 6 21 9.27 19.86 12.1 18.3 15.98 12.28 19.6 12 19.6Z"
        fill={filled ? 'currentColor' : 'none'}
      />
    </svg>
  )
}

/** Shopping bag whose handle is an arch, echoing the mark */
export function BagIcon({ size = 20 }: { size?: number }) {
  return (
    <svg {...base} width={size} height={size} className="icon">
      <path d="M5.4 8.6h13.2l-.86 10.25a1.6 1.6 0 0 1-1.6 1.47H7.86a1.6 1.6 0 0 1-1.6-1.47L5.4 8.6Z" />
      <path d="M9 11V7.25a3 3 0 0 1 6 0V11" />
    </svg>
  )
}

export function CloseIcon({ size = 20 }: { size?: number }) {
  return (
    <svg {...base} width={size} height={size} className="icon">
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  )
}

export function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg {...base} width={22} height={22} className={`icon icon-menu ${open ? 'is-open' : ''}`}>
      <path className="m-top" d="M4 9h16" />
      <path className="m-bot" d="M9 15h11" />
    </svg>
  )
}

export function ZoomIcon({ size = 16 }: { size?: number }) {
  return (
    <svg {...base} width={size} height={size} className="icon">
      <circle cx="10.5" cy="10.5" r="5.75" />
      <path d="M15 15l4.5 4.5M10.5 8v5M8 10.5h5" />
    </svg>
  )
}
