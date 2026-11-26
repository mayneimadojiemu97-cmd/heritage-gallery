import { roomSrc } from '../data/artworks'

/**
 * The entrance gallery: the first room a visitor stands in.
 * The arched passage on the left leads into the Long Gallery (the 3D corridor).
 *
 * In the desktop "stage" version, Corridor3D drives these CSS variables from scroll:
 *   --fr-zoom  camera walk towards the passage (1 → ~3.2)
 *   --fr-copy  headline and buttons fading out as the visitor starts walking
 *   --fr-fade  the room dissolving into the 3D corridor beyond the arch
 */
export function FirstRoom({ variant, onEnter }: { variant: 'stage' | 'static'; onEnter: () => void }) {
  return (
    <div
      className={`first-room is-${variant}`}
      id="top"
      data-cursor={variant === 'stage' ? 'Scroll to walk in' : undefined}
    >
      <div className="fr-box">
        <img
          src={roomSrc('entrance')}
          width={1672}
          height={941}
          alt="The entrance gallery: a large portrait of a woman in a red shawl hangs in a gilt frame above a limestone bench. To the left, a series of arches leads into the next exhibition room."
          fetchPriority="high"
        />
      </div>
      <div className="fr-scrim" aria-hidden="true" />
      <div className="fr-copy">
        <h1 className="fr-title">
          <span className="line">
            <span>Timeless Art</span>
          </span>
          <span className="line">
            <span>for Modern Spaces.</span>
          </span>
        </h1>
        <p className="fr-lede">
          Discover rare paintings, botanical plates and classic prints, thoughtfully curated for today.
        </p>
        <div className="btn-row">
          <button className="btn btn-light" onClick={onEnter}>
            Enter the Exhibition
          </button>
          <a className="btn btn-ghost-light" href="#collections">
            Browse Collections
          </a>
        </div>
      </div>
      {variant === 'stage' && (
        <p className="fr-cue" aria-hidden="true">
          <span /> Scroll to walk through the arch
        </p>
      )}
    </div>
  )
}
