import { HeartIcon } from './Brand'
import { availabilityLabel, formatPrice, itemTypeLabel, type Artwork } from '../data/artworks'
import { useShop } from '../state/shop'

export function TypeBadge({ art }: { art: Artwork }) {
  return <span className={`type-badge type-${art.itemType}`}>{itemTypeLabel[art.itemType]}</span>
}

export function Heart({ filled }: { filled: boolean }) {
  return <HeartIcon filled={filled} size={19} />
}

export function FavButton({ art, className = '' }: { art: Artwork; className?: string }) {
  const { isFavourite, toggleFavourite } = useShop()
  const on = isFavourite(art.id)
  return (
    <button
      className={`fav-btn ${on ? 'is-on' : ''} ${className}`}
      onClick={(e) => {
        e.stopPropagation()
        toggleFavourite(art.id)
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${art.title} from favourites` : `Save ${art.title} to favourites`}
    >
      <Heart filled={on} />
    </button>
  )
}

export function Availability({ art }: { art: Artwork }) {
  return (
    <span className={`avail avail-${art.availability}`}>
      <i aria-hidden="true" />
      {availabilityLabel[art.availability]}
      {art.edition && art.availability === 'available' ? `, ${art.edition.remaining} of ${art.edition.size} left` : ''}
    </span>
  )
}

/** Museum-style label: the recurring information element of the site */
export function WallLabel({ art, compact = false }: { art: Artwork; compact?: boolean }) {
  const { openDetail } = useShop()
  return (
    <div className={`wall-label ${compact ? 'is-compact' : ''}`}>
      <p className="wl-title">{art.title}</p>
      <p className="wl-meta">
        {art.attribution}
        <br />
        {art.date}, {art.medium.toLowerCase()}
      </p>
      <div className="wl-row">
        <TypeBadge art={art} />
        <Availability art={art} />
      </div>
      <div className="wl-foot">
        <span className="wl-price">{formatPrice(art.price)}</span>
        <span className="wl-actions">
          <FavButton art={art} />
          <button className="btn btn-small btn-dark" onClick={() => openDetail(art.id)}>
            View work
          </button>
        </span>
      </div>
    </div>
  )
}
