import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  artSrc,
  artworks,
  byId,
  formatPrice,
  formatSize,
  isUnique,
  itemTypeExplainer,
  roomSrc,
  type Artwork,
} from '../data/artworks'
import { useShop } from '../state/shop'
import { CloseIcon, ZoomIcon } from './Brand'
import { Availability, FavButton, TypeBadge } from './WallLabel'

/* ---------------- shared modal shell with focus handling ---------------- */
function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    document.body.classList.add('no-scroll')
    const el = ref.current
    const first = el?.querySelector<HTMLElement>('[data-autofocus], button, a, input')
    first?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        closeRef.current()
      }
      if (e.key === 'Tab' && el) {
        const f = Array.from(
          el.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, select, textarea, [tabindex="0"]'),
        ).filter((n) => n.offsetParent !== null)
        if (!f.length) return
        const a = f[0]
        const b = f[f.length - 1]
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault()
          b.focus()
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault()
          a.focus()
        }
      }
    }
    el?.addEventListener('keydown', onKey)
    return () => {
      el?.removeEventListener('keydown', onKey)
      if (!document.querySelector('.modal')) document.body.classList.remove('no-scroll')
      prev?.focus?.({ preventScroll: true })
    }
  }, [open])
  return ref
}


/* ---------------- artwork detail ---------------- */
const ROOM_OF: Record<string, string> = {
  'portrait-red-shawl': 'portrait-room',
  'woodland-path': 'portrait-room',
  'magnolia-study': 'botanical-room',
  'hydrangea-study': 'botanical-room',
  'lily-study': 'botanical-room',
  'villa-landscape': 'landscape-room',
  'river-landscape': 'landscape-room',
  'peony-still-life': 'stilllife-room',
  'pastoral-landscape': 'stilllife-room',
}

export function ArtworkDetail() {
  const { detailId, openDetail } = useShop()
  const art = detailId ? byId(detailId) : undefined
  const close = () => openDetail(null)
  const ref = useModal(!!art, close)
  if (!art) return null
  return (
    <div className="modal detail" role="dialog" aria-modal="true" aria-labelledby="detail-title" ref={ref}>
      <div className="modal-backdrop" onClick={close} />
      <DetailBody key={art.id} art={art} onClose={close} />
    </div>
  )
}

function DetailBody({ art, onClose }: { art: Artwork; onClose: () => void }) {
  const { addToBag, inBag, openPanel, openDetail } = useShop()
  const views = [
    ...(art.framed
      ? [{ key: 'framed', label: 'Framed', src: artSrc(art.id, 'framed'), w: art.img.framed[0], h: art.img.framed[1] }]
      : []),
    { key: 'canvas', label: art.framed ? 'Image only' : 'As supplied', src: artSrc(art.id), w: art.img.canvas[0], h: art.img.canvas[1] },
    { key: 'room', label: 'In the gallery', src: roomSrc(ROOM_OF[art.id]), w: 1672, h: 941 },
  ]
  const [view, setView] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [origin, setOrigin] = useState('50% 50%')
  const added = inBag(art.id)
  const related = artworks.filter((a) => a.collection === art.collection && a.id !== art.id).slice(0, 3)
  const v = views[view]

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!zoom) return
    const r = e.currentTarget.getBoundingClientRect()
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`)
  }

  return (
    <div className="detail-sheet">
      <button className="close-btn" onClick={onClose} aria-label="Close artwork" data-autofocus>
        <CloseIcon />
      </button>
      <div className="detail-media">
        <div
          className={`zoom-box ${zoom ? 'is-zoomed' : ''}`}
          onPointerMove={move}
          onClick={() => setZoom((z) => !z)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ' || e.key === '+' || e.key === '-') {
              e.preventDefault()
              setZoom(e.key === '-' ? false : e.key === '+' ? true : !zoom)
            }
          }}
          role="button"
          tabIndex={0}
          data-cursor={zoom ? 'Zoom out' : 'Zoom'}
          aria-label={zoom ? 'Zoom out' : 'Zoom in to see detail'}
        >
          <img
            key={v.key}
            src={v.src}
            width={v.w}
            height={v.h}
            alt={
              v.key === 'room'
                ? `${art.title} shown hanging in the gallery`
                : `${art.title}${v.key === 'framed' ? ' in its frame' : ''}`
            }
            style={{ transformOrigin: origin }}
          />
        </div>
        <div className="view-tabs" role="group" aria-label="Choose view">
          {views.map((vv, i) => (
            <button key={vv.key} className={i === view ? 'is-on' : ''} aria-pressed={i === view} onClick={() => { setView(i); setZoom(false) }}>
              {vv.label}
            </button>
          ))}
          <span className="zoom-hint">
            <ZoomIcon /> {zoom ? 'Move to explore. Select to zoom out.' : 'Select the image to zoom.'}
          </span>
        </div>
      </div>

      <div className="detail-info">
        <p className="kicker">{art.category}</p>
        <h2 id="detail-title" className="display-s">
          {art.title}
        </h2>
        <p className="detail-attrib">
          {art.attribution}. {art.date}.
        </p>

        <div className="detail-type">
          <TypeBadge art={art} />
          <p>{itemTypeExplainer[art.itemType]}</p>
        </div>

        <div className="buy-box">
          <div className="buy-row">
            <span className="buy-price">{formatPrice(art.price)}</span>
            <Availability art={art} />
          </div>
          <div className="buy-actions">
            {art.availability !== 'available' ? (
              <button className="btn btn-dark" disabled>
                {art.availability === 'reserved' ? 'Reserved by another buyer' : 'Sold'}
              </button>
            ) : added && isUnique(art) ? (
              <button className="btn btn-dark" onClick={() => openPanel('bag')}>
                In your bag. View bag
              </button>
            ) : (
              <button className="btn btn-dark" onClick={() => addToBag(art.id)}>
                Add to bag
              </button>
            )}
            <FavButton art={art} className="fav-lg" />
          </div>
          <p className="buy-note">
            {isUnique(art)
              ? 'One of a kind. Insured delivery with signature; packed in a crate or double-walled box.'
              : 'Printed to order and dispatched within 10 working days.'}
          </p>
        </div>

        <p className="detail-desc">{art.description}</p>

        <dl className="spec">
          <div>
            <dt>Medium</dt>
            <dd>{art.medium}</dd>
          </div>
          <div>
            <dt>Image size</dt>
            <dd>{formatSize(art)}</dd>
          </div>
          <div>
            <dt>Frame</dt>
            <dd>{art.framed ? 'Framed. Frame described separately from the work.' : 'Supplied unframed'}</dd>
          </div>
          {art.condition && (
            <div>
              <dt>Condition</dt>
              <dd>{art.condition}</dd>
            </div>
          )}
          <div>
            <dt>Provenance</dt>
            <dd>No documented provenance.</dd>
          </div>
        </dl>

        <p className="sample-note">Sample listing for the prototype. Details are for demonstration only.</p>

        {related.length > 0 && (
          <div className="related">
            <h3>More from this collection</h3>
            <ul>
              {related.map((r) => (
                <li key={r.id}>
                  <button onClick={() => openDetail(r.id)}>
                    <img src={artSrc(r.id, 'sm')} alt="" width={r.img.canvas[0]} height={r.img.canvas[1]} loading="lazy" />
                    <span>{r.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------------- side drawers: bag and favourites ---------------- */
function Drawer({ open, title, onClose, children, footer }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useModal(open, onClose)
  if (!open) return null
  return (
    <div className="modal drawer" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
      <div className="modal-backdrop" onClick={onClose} />
      <aside className="drawer-panel">
        <header className="drawer-head">
          <h2>{title}</h2>
          <button className="close-btn" onClick={onClose} aria-label={`Close ${title.toLowerCase()}`}>
            <CloseIcon />
          </button>
        </header>
        <div className="drawer-body">{children}</div>
        {footer && <footer className="drawer-foot">{footer}</footer>}
      </aside>
    </div>
  )
}

export function BagDrawer() {
  const { panel, openPanel, lines, setQty, removeFromBag, subtotal, openDetail } = useShop()
  const close = () => openPanel(null)
  return (
    <Drawer
      open={panel === 'bag'}
      title="Your bag"
      onClose={close}
      footer={
        lines.length > 0 && (
          <>
            <div className="sum-row">
              <span>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <p className="small-print">Delivery and any taxes are calculated at checkout.</p>
            <button className="btn btn-dark btn-block" onClick={() => openPanel('checkout')}>
              Go to checkout
            </button>
          </>
        )
      }
    >
      {lines.length === 0 ? (
        <div className="empty">
          <p>Your bag is empty. Find a work in the collections and add it here.</p>
          <a className="btn btn-ghost" href="#collections" onClick={close}>
            Browse collections
          </a>
        </div>
      ) : (
        <ul className="bag-lines">
          {lines.map(({ art, qty }) => (
            <li key={art.id} className="bag-line">
              <button
                className="bl-img"
                onClick={() => {
                  close()
                  openDetail(art.id)
                }}
                aria-label={`View ${art.title}`}
              >
                <img src={artSrc(art.id, 'sm')} alt="" width={art.img.canvas[0]} height={art.img.canvas[1]} />
              </button>
              <div className="bl-info">
                <p className="bl-title">{art.title}</p>
                <TypeBadge art={art} />
                <div className="bl-row">
                  {isUnique(art) ? (
                    <span className="bl-unique">One of a kind</span>
                  ) : (
                    <div className="qty" role="group" aria-label={`Quantity of ${art.title}`}>
                      <button onClick={() => setQty(art.id, qty - 1)} disabled={qty <= 1} aria-label="Decrease quantity">
                        −
                      </button>
                      <span aria-live="polite">{qty}</span>
                      <button onClick={() => setQty(art.id, qty + 1)} disabled={qty >= 10} aria-label="Increase quantity">
                        +
                      </button>
                    </div>
                  )}
                  <span className="bl-price">{formatPrice(art.price * qty)}</span>
                </div>
                <button className="link-btn small" onClick={() => removeFromBag(art.id)}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  )
}

export function FavouritesDrawer() {
  const { panel, openPanel, favourites, addToBag, inBag, openDetail, toggleFavourite } = useShop()
  const close = () => openPanel(null)
  const items = favourites.map((id) => byId(id)!).filter(Boolean)
  return (
    <Drawer open={panel === 'favourites'} title="Favourites" onClose={close}>
      {items.length === 0 ? (
        <div className="empty">
          <p>Nothing saved yet. Select the heart on any work to keep it here.</p>
        </div>
      ) : (
        <ul className="bag-lines">
          {items.map((art) => (
            <li key={art.id} className="bag-line">
              <button
                className="bl-img"
                onClick={() => {
                  close()
                  openDetail(art.id)
                }}
                aria-label={`View ${art.title}`}
              >
                <img src={artSrc(art.id, 'sm')} alt="" width={art.img.canvas[0]} height={art.img.canvas[1]} />
              </button>
              <div className="bl-info">
                <p className="bl-title">{art.title}</p>
                <TypeBadge art={art} />
                <div className="bl-row">
                  <span className="bl-price">{formatPrice(art.price)}</span>
                  {art.availability === 'available' && !(inBag(art.id) && isUnique(art)) ? (
                    <button className="btn btn-small btn-dark" onClick={() => addToBag(art.id)}>
                      Add to bag
                    </button>
                  ) : (
                    <Availability art={art} />
                  )}
                </div>
                <button className="link-btn small" onClick={() => toggleFavourite(art.id)}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  )
}

/* ---------------- checkout (simulated) ---------------- */
type Fields = Record<string, string>
const DELIVERY = [
  { id: 'insured', label: 'Insured courier', note: '5–8 working days, signature on delivery', price: 120 },
  { id: 'white-glove', label: 'White-glove delivery', note: 'Two-person delivery, unpacking and hanging advice', price: 380 },
]

export function Checkout() {
  const { panel, openPanel, lines, subtotal, clearBag } = useShop()
  const open = panel === 'checkout'
  const close = () => openPanel(null)
  const ref = useModal(open, close)
  const [step, setStep] = useState(0)
  const [f, setF] = useState<Fields>({ country: 'Nigeria', delivery: 'insured' })
  const [errors, setErrors] = useState<Fields>({})
  const [order, setOrder] = useState<null | { no: string; total: number; items: { title: string; qty: number; price: number }[]; email: string }>(null)

  useEffect(() => {
    if (open) {
      setStep(0)
      setErrors({})
      setOrder(null)
    }
  }, [open])

  if (!open) return null
  const del = DELIVERY.find((d) => d.id === f.delivery)!
  const total = subtotal + del.price
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const validate = (s: number) => {
    const e: Fields = {}
    if (s === 0) {
      if (!f.name?.trim()) e.name = 'Enter your full name.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email || '')) e.email = 'Enter an email address like name@example.com.'
      if (!/^[+\d][\d\s-]{6,}$/.test(f.phone || '')) e.phone = 'Enter a phone number so the courier can reach you.'
    }
    if (s === 1) {
      if (!f.address?.trim()) e.address = 'Enter the street address.'
      if (!f.city?.trim()) e.city = 'Enter the town or city.'
      if (!f.postcode?.trim()) e.postcode = 'Enter a postcode, or "none" if you don\'t have one.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = (e: FormEvent) => {
    e.preventDefault()
    if (!validate(step)) {
      setTimeout(() => ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0)
      return
    }
    if (step < 2) setStep(step + 1)
    else {
      setOrder({
        no: `VG-${Math.floor(100000 + Math.random() * 900000)}`,
        total,
        email: f.email,
        items: lines.map((l) => ({ title: l.art.title, qty: l.qty, price: l.art.price })),
      })
      clearBag()
    }
  }

  const field = (k: string, label: string, type = 'text', auto?: string) => (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        value={f[k] || ''}
        onChange={set(k)}
        autoComplete={auto}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `err-${k}` : undefined}
      />
      {errors[k] && (
        <em className="field-error" id={`err-${k}`}>
          {errors[k]}
        </em>
      )}
    </label>
  )

  const steps = ['Contact', 'Delivery', 'Review and pay']

  return (
    <div className="modal checkout" role="dialog" aria-modal="true" aria-labelledby="co-title" ref={ref}>
      <div className="modal-backdrop" onClick={close} />
      <div className="co-sheet">
        <button className="close-btn" onClick={close} aria-label="Close checkout">
          <CloseIcon />
        </button>
        {order ? (
          <div className="co-done" role="status">
            <p className="kicker">Order confirmed</p>
            <h2 id="co-title" className="display-s">
              Thank you. Your order {order.no} is placed.
            </h2>
            <p>
              We've sent a confirmation to {order.email}. The gallery will email again when your work is packed
              and dispatched, with a tracking link.
            </p>
            <ul className="co-summary">
              {order.items.map((i) => (
                <li key={i.title}>
                  <span>
                    {i.title}
                    {i.qty > 1 ? ` × ${i.qty}` : ''}
                  </span>
                  <span>{formatPrice(i.price * i.qty)}</span>
                </li>
              ))}
              <li className="co-total">
                <span>Total paid</span>
                <span>{formatPrice(order.total)}</span>
              </li>
            </ul>
            <ol className="co-status" aria-label="Order status">
              <li className="is-done">Placed</li>
              <li>Preparing</li>
              <li>Packed</li>
              <li>Dispatched</li>
              <li>Delivered</li>
            </ol>
            <p className="sample-note">Prototype: no payment was taken and no order was created.</p>
            <button className="btn btn-dark" onClick={close}>
              Back to the gallery
            </button>
          </div>
        ) : lines.length === 0 ? (
          <div className="co-done">
            <h2 id="co-title" className="display-s">
              Your bag is empty
            </h2>
            <button className="btn btn-dark" onClick={close}>
              Back to the gallery
            </button>
          </div>
        ) : (
          <div className="co-grid">
            <form className="co-form" onSubmit={next} noValidate>
              <h2 id="co-title" className="display-s">
                Checkout
              </h2>
              <ol className="co-steps">
                {steps.map((s, i) => (
                  <li key={s} className={i === step ? 'is-on' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
                    <button type="button" disabled={i > step} onClick={() => setStep(i)}>
                      {s}
                    </button>
                  </li>
                ))}
              </ol>

              {step === 0 && (
                <fieldset>
                  <legend>Your details</legend>
                  {field('name', 'Full name', 'text', 'name')}
                  {field('email', 'Email', 'email', 'email')}
                  {field('phone', 'Phone', 'tel', 'tel')}
                </fieldset>
              )}
              {step === 1 && (
                <fieldset>
                  <legend>Delivery address</legend>
                  {field('address', 'Street address', 'text', 'street-address')}
                  <div className="field-pair">
                    {field('city', 'Town or city', 'text', 'address-level2')}
                    {field('postcode', 'Postcode', 'text', 'postal-code')}
                  </div>
                  <label className="field">
                    <span>Country</span>
                    <select value={f.country} onChange={set('country')} autoComplete="country-name">
                      {['Nigeria', 'Ghana', 'Kenya', 'South Africa', 'United Kingdom', 'United States'].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <div className="radio-group" role="radiogroup" aria-label="Delivery method">
                    {DELIVERY.map((d) => (
                      <label key={d.id} className={`radio-card ${f.delivery === d.id ? 'is-on' : ''}`}>
                        <input type="radio" name="delivery" value={d.id} checked={f.delivery === d.id} onChange={set('delivery')} />
                        <span className="rc-main">
                          <strong>{d.label}</strong>
                          <span>{d.note}</span>
                        </span>
                        <span className="rc-price">{formatPrice(d.price)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {step === 2 && (
                <fieldset>
                  <legend>Review and pay</legend>
                  <div className="review">
                    <p>
                      <strong>{f.name}</strong>
                      <br />
                      {f.email}, {f.phone}
                    </p>
                    <p>
                      {f.address}, {f.city} {f.postcode}, {f.country}
                      <br />
                      {del.label}
                    </p>
                  </div>
                  <div className="pay-placeholder">
                    <p>
                      <strong>Payment</strong>
                    </p>
                    <p>
                      Card payment will appear here once a payment provider is connected. In this prototype,
                      placing the order simulates a successful payment.
                    </p>
                  </div>
                </fieldset>
              )}

              <div className="co-actions">
                {step > 0 && (
                  <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>
                    Back
                  </button>
                )}
                <button type="submit" className="btn btn-dark">
                  {step === 0 ? 'Continue to delivery' : step === 1 ? 'Continue to review' : `Place order, ${formatPrice(total)}`}
                </button>
              </div>
            </form>

            <aside className="co-aside" aria-label="Order summary">
              <h3>Order summary</h3>
              <ul className="co-summary">
                {lines.map(({ art, qty }) => (
                  <li key={art.id}>
                    <img src={artSrc(art.id, 'sm')} alt="" width={art.img.canvas[0]} height={art.img.canvas[1]} />
                    <span>
                      {art.title}
                      {qty > 1 ? ` × ${qty}` : ''}
                      <TypeBadge art={art} />
                    </span>
                    <span>{formatPrice(art.price * qty)}</span>
                  </li>
                ))}
                <li className="co-sub">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </li>
                <li className="co-sub">
                  <span>{del.label}</span>
                  <span>{formatPrice(del.price)}</span>
                </li>
                <li className="co-total">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </li>
              </ul>
              <p className="small-print">Taxes and import duties for your country are confirmed before dispatch.</p>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}

export function Toast() {
  const { toast, openPanel } = useShop()
  return (
    <div className={`toast ${toast ? 'is-on' : ''}`} role="status" aria-live="polite">
      {toast && (
        <>
          <span>{toast}</span>
          {toast.startsWith('Added') && (
            <button className="link-btn" onClick={() => openPanel('bag')}>
              View bag
            </button>
          )}
        </>
      )}
    </div>
  )
}
