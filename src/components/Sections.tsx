import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  artSrc,
  artworks,
  byId,
  collections,
  formatPrice,
  itemTypeExplainer,
  itemTypeLabel,
  roomSrc,
  type Artwork,
  type CollectionId,
  type ItemType,
} from '../data/artworks'
import { useShop } from '../state/shop'
import { Logo } from './Brand'
import { ROOMS } from './Corridor'
import { Availability, FavButton, TypeBadge, WallLabel } from './WallLabel'

/** Adds .is-in once an element scrolls into view (used for a few image reveals only) */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add('is-in')
          io.disconnect()
        }
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

/* ------------------------------------------------------------------ */
const EXHIBIT_IMAGES = ['portrait-room', 'botanical-room', 'landscape-room', 'stilllife-room']
const EXHIBIT_ALTS = [
  'Arched gallery with a large portrait in a gilt frame',
  'Skylit gallery hung with large botanical plates',
  'Gallery of landscape paintings under a long skylight',
  'Still life of peonies hung beside a terracotta arch',
]

export function Exhibitions() {
  const [i, setI] = useState(0)
  const goRoom = (idx: number) => {
    document.getElementById('walk')?.scrollIntoView({ behavior: 'smooth' })
    // the room index inside the corridor takes over from there
    void idx
  }
  return (
    <section className="exhibitions section" id="exhibitions" aria-labelledby="ex-title">
      <div className="section-head">
        <h2 id="ex-title" className="display-m">
          Four rooms, one long walk
        </h2>
        <p className="lede">
          The current exhibition is hung as four rooms. Each one is built around a single way of looking.
        </p>
      </div>
      <div className="ex-layout">
        <div className="ex-stage">
          {EXHIBIT_IMAGES.map((img, idx) => (
            <img
              key={img}
              className={idx === i ? 'is-on' : ''}
              src={roomSrc(img)}
              width={1672}
              height={941}
              alt={EXHIBIT_ALTS[idx]}
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
        <ol className="ex-list">
          {ROOMS.map((r, idx) => (
            <li key={r.name} className={idx === i ? 'is-on' : ''}>
              <button onMouseEnter={() => setI(idx)} onFocus={() => setI(idx)} onClick={() => setI(idx)}>
                <span className="ex-num">Room {['I', 'II', 'III', 'IV'][idx]}</span>
                <span className="ex-name">{r.name}</span>
                <span className="ex-blurb">{r.blurb}</span>
              </button>
            </li>
          ))}
          <li className="ex-cta">
            <button className="btn btn-ghost" onClick={() => goRoom(i)}>
              Walk the exhibition
            </button>
          </li>
        </ol>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
export function Collections() {
  const [active, setActive] = useState<CollectionId>('botanical')
  const [shown, setShown] = useState<CollectionId>('botanical')
  const [phase, setPhase] = useState<'in' | 'out'>('in')
  const col = collections.find((c) => c.id === shown)!
  const works = artworks.filter((a) => a.collection === shown)

  const choose = (id: CollectionId) => {
    if (id === active) return
    setActive(id)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setShown(id)
      return
    }
    setPhase('out')
    window.setTimeout(() => {
      setShown(id)
      setPhase('in')
    }, 260)
  }

  return (
    <section className="collections section" id="collections" aria-labelledby="col-title">
      <div className="section-head">
        <h2 id="col-title" className="display-m">
          The collections
        </h2>
        <div className="col-tabs" role="tablist" aria-label="Collections">
          {collections.map((c) => (
            <button
              key={c.id}
              role="tab"
              id={`tab-${c.id}`}
              aria-selected={active === c.id}
              aria-controls="col-panel"
              className={active === c.id ? 'is-on' : ''}
              onClick={() => choose(c.id)}
            >
              {c.name}
              <span className="col-count">{artworks.filter((a) => a.collection === c.id).length}</span>
            </button>
          ))}
        </div>
      </div>

      <div id="col-panel" role="tabpanel" aria-labelledby={`tab-${active}`} className={`col-panel phase-${phase}`}>
        <div className="col-intro">
          <div className="col-room">
            <img src={roomSrc(col.room)} width={1672} height={941} alt="" loading="lazy" decoding="async" />
          </div>
          <h3 className="display-s">{col.name}</h3>
          <p>{col.intro}</p>
          <p className="col-note">
            {works.length} {works.length === 1 ? 'work' : 'works'} in this collection
          </p>
        </div>
        <ul className="col-strip">
          {works.map((a, idx) => (
            <li key={a.id} className={`col-item ${idx % 2 ? 'is-low' : ''}`}>
              <CollectionWork art={a} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function CollectionWork({ art }: { art: Artwork }) {
  const { openDetail } = useShop()
  const size = art.framed ? art.img.framed : art.img.canvas
  const h = size[1] > size[0] ? 'tall' : 'wide'
  return (
    <figure className={`col-work is-${h} ${art.framed ? '' : 'is-unframed'}`}>
      <button className="frame-btn" data-cursor="View" onClick={() => openDetail(art.id)} aria-label={`View ${art.title}`}>
        <img
          src={artSrc(art.id, art.framed ? 'framed' : 'canvas')}
          width={size[0]}
          height={size[1]}
          alt={`${art.title}, ${art.category.toLowerCase()}`}
          loading="lazy"
          decoding="async"
        />
      </button>
      <figcaption>
        <span className="cw-title">{art.title}</span>
        <span className="cw-meta">
          <TypeBadge art={art} /> {formatPrice(art.price)}
        </span>
      </figcaption>
      <FavButton art={art} className="on-image" />
    </figure>
  )
}

/* ------------------------------------------------------------------ */
export function Featured() {
  const { openDetail } = useShop()
  const lead = byId('villa-landscape')!
  const rhythm = ['portrait-red-shawl', 'peony-still-life', 'hydrangea-study'].map((id) => byId(id)!)
  const prints = ['lily-study', 'pastoral-landscape', 'woodland-path', 'magnolia-study'].map((id) => byId(id)!)
  const leadRef = useReveal<HTMLDivElement>()

  return (
    <section className="featured section" id="featured" aria-labelledby="feat-title">
      <div className="section-head">
        <h2 id="feat-title" className="display-m">
          Works for sale
        </h2>
        <p className="lede">
          Every work is labelled as an original, a vintage print, a reproduction or a limited edition, so
          you always know exactly what you are buying.
        </p>
      </div>

      <article className="feat-lead">
        <div className="feat-lead-img reveal" ref={leadRef}>
          <button className="frame-btn" data-cursor="View" onClick={() => openDetail(lead.id)} aria-label={`View ${lead.title}`}>
            <img
              src={artSrc(lead.id)}
              width={lead.img.canvas[0]}
              height={lead.img.canvas[1]}
              alt={`${lead.title}: a hillside villa among cypresses above a wide valley`}
              loading="lazy"
              decoding="async"
            />
          </button>
        </div>
        <div className="feat-lead-text">
          <p className="kicker">Featured work</p>
          <h3 className="display-s">{lead.title}</h3>
          <p>{lead.description}</p>
          <WallLabel art={lead} />
        </div>
      </article>

      <div className="feat-rhythm">
        {rhythm.map((a, i) => (
          <article key={a.id} className={`feat-card fc-${i}`}>
            <button className="frame-btn fc-img" data-cursor="View" onClick={() => openDetail(a.id)} aria-label={`View ${a.title}`}>
              <img
                src={artSrc(a.id)}
                width={a.img.canvas[0]}
                height={a.img.canvas[1]}
                alt={`${a.title}, ${a.category.toLowerCase()}`}
                loading="lazy"
                decoding="async"
              />
            </button>
            <FavButton art={a} className="on-image" />
            <div className="fc-text">
              <h3>{a.title}</h3>
              <p className="fc-meta">
                {a.category}, {a.attribution.toLowerCase()}
              </p>
              <div className="fc-row">
                <TypeBadge art={a} />
                <Availability art={a} />
              </div>
              <div className="fc-row">
                <span className="fc-price">{formatPrice(a.price)}</span>
                <button className="link-btn" onClick={() => openDetail(a.id)}>
                  View artwork
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="feat-prints">
        <h3 className="display-xs">Prints and editions to start a collection</h3>
        <ul className="print-row">
          {prints.map((a) => (
            <li key={a.id} className="print-card">
              <button className="frame-btn pc-img" data-cursor="View" onClick={() => openDetail(a.id)} aria-label={`View ${a.title}`}>
                <img
                  src={artSrc(a.id, 'sm')}
                  width={a.img.canvas[0]}
                  height={a.img.canvas[1]}
                  alt={`${a.title}, ${a.category.toLowerCase()}`}
                  loading="lazy"
                  decoding="async"
                />
              </button>
              <FavButton art={a} className="on-image" />
              <div className="pc-text">
                <h4>{a.title}</h4>
                <TypeBadge art={a} />
                <p className="pc-price">{formatPrice(a.price)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
export function Stories() {
  const r1 = useReveal<HTMLDivElement>()
  const r2 = useReveal<HTMLDivElement>()
  return (
    <section className="stories section" id="stories" aria-labelledby="stories-title">
      <div className="section-head">
        <h2 id="stories-title" className="display-m">
          Stories behind the art
        </h2>
        <p className="lede">
          Context for how these kinds of pictures were made and why they look the way they do. Where we
          don't know a fact about a work, we say so.
        </p>
      </div>

      <article className="story">
        <div className="story-img reveal" ref={r1}>
          <img
            src={artSrc('magnolia-study')}
            width={byId('magnolia-study')!.img.canvas[0]}
            height={byId('magnolia-study')!.img.canvas[1]}
            alt="Detail of a magnolia botanical study on toned paper"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="story-text">
          <h3 className="display-s">Why botanical plates feel so calm</h3>
          <p>
            Botanical illustration was made to help people identify plants, so it favours clarity over drama.
            The plant is usually shown on its own against a plain ground, often with leaf, flower and bud
            together so every identifying feature is visible at once.
          </p>
          <p>
            That discipline is what makes the plates so easy to live with. They bring colour and detail to a
            wall without competing with the room around them.
          </p>
          <a className="link-btn" href="#collections">
            Explore the botanical collection
          </a>
        </div>
      </article>

      <article className="story is-flipped">
        <div className="story-img reveal" ref={r2}>
          <img
            src={artSrc('portrait-red-shawl', 'framed')}
            width={1400}
            height={1178}
            alt="A carved and gilded frame around a portrait of a woman in a red shawl"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="story-text">
          <h3 className="display-s">A frame has its own history</h3>
          <p>
            Ornate gilt frames are typically carved or cast, coated in gesso and then gilded. Paintings
            often change frames over their lives, as owners and fashions change, so a frame isn't always as
            old as the picture inside it.
          </p>
          <p>
            That's why our listings describe the frame and the work separately, and only claim a frame is
            original when we can show it.
          </p>
          <a className="link-btn" href="#about">
            How we describe every work
          </a>
        </div>
      </article>
    </section>
  )
}

/* ------------------------------------------------------------------ */
export function Philosophy() {
  const types: ItemType[] = ['original', 'period-print', 'reproduction', 'limited-edition']
  return (
    <section className="philosophy section" id="about" aria-labelledby="phil-title">
      <div className="phil-grid">
        <div className="phil-lead">
          <h2 id="phil-title" className="display-m">
            We curate, we label honestly, and we pack every piece as if it were our own.
          </h2>
        </div>
        <div className="phil-points">
          <div>
            <h3>Fewer, better works</h3>
            <p>
              We would rather hang nine pieces well than list ninety. Every work is chosen, photographed and
              described by the gallery.
            </p>
          </div>
          <div>
            <h3>Nothing we can't support</h3>
            <p>
              No guessed artists, invented dates or borrowed provenance. If something is unknown, the label
              says unknown.
            </p>
          </div>
          <div>
            <h3>Delivered with care</h3>
            <p>
              Framed works travel corner-protected in double-walled boxes or crates, insured and signed for
              on delivery.
            </p>
          </div>
        </div>
      </div>
      <div className="type-key" aria-label="What each label means">
        <h3 className="display-xs">What each label means</h3>
        <dl>
          {types.map((t) => (
            <div key={t}>
              <dt>
                <span className={`type-badge type-${t}`}>{itemTypeLabel[t]}</span>
              </dt>
              <dd>{itemTypeExplainer[t]}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
export function Newsletter() {
  const [email, setEmail] = useState('')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter an email address like name@example.com.')
    if (!consent) return setError('Tick the box to agree to receive emails from the gallery.')
    setError(null)
    setDone(true)
  }

  return (
    <section className="newsletter section" aria-labelledby="nl-title">
      <div className="nl-inner">
        <h2 id="nl-title" className="display-m">
          Hear about the next exhibition first
        </h2>
        <p className="lede">
          One email when a new exhibition opens or new works are hung. No more than twice a month.
        </p>
        {done ? (
          <p className="nl-done" role="status">
            Thanks. Check {email} for a confirmation link to finish signing up.
          </p>
        ) : (
          <form className="nl-form" onSubmit={submit} noValidate>
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                aria-invalid={!!error && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)}
                aria-describedby={error ? 'nl-error' : undefined}
              />
            </label>
            <button className="btn btn-dark" type="submit">
              Subscribe
            </button>
            <label className="check">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>I agree to receive emails about exhibitions and new works. I can unsubscribe at any time.</span>
            </label>
            {error && (
              <p className="form-error" id="nl-error" role="alert">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
export function FinalCta() {
  return (
    <section className="final" aria-labelledby="final-title">
      <img src={roomSrc('stilllife-room')} width={1672} height={941} alt="" loading="lazy" decoding="async" />
      <div className="final-text">
        <h2 id="final-title" className="display-l">
          Find the painting your wall has been waiting for.
        </h2>
        <div className="btn-row">
          <a className="btn btn-light" href="#featured">
            See works for sale
          </a>
          <a className="btn btn-ghost-light" href="#exhibition">
            Walk the exhibition again
          </a>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <a className="wordmark" href="#top" aria-label="Gallery home">
            <Logo descriptor={false} />
          </a>
          <p className="footer-note">Old-world art. New-world presentation.</p>
        </div>
        <nav aria-label="Explore">
          <h3>Explore</h3>
          <a href="#walk">The exhibition</a>
          <a href="#collections">Collections</a>
          <a href="#featured">Works for sale</a>
          <a href="#stories">Stories</a>
        </nav>
        <nav aria-label="Buying">
          <h3>Buying</h3>
          <a href="#about">What each label means</a>
          <a href="#about">Shipping and packing</a>
          <a href="#about">Returns</a>
          <a href="#about">Contact the gallery</a>
        </nav>
        <nav aria-label="Legal">
          <h3>Legal</h3>
          <a href="#top">Privacy</a>
          <a href="#top">Terms</a>
          <a href="#top">Cookie settings</a>
        </nav>
      </div>
      <p className="demo-note">
        Prototype. Artworks, prices, dimensions and item types are sample content, and checkout does not take
        payment.
      </p>
    </footer>
  )
}
