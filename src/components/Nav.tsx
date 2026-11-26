import { useEffect, useState } from 'react'
import { useShop } from '../state/shop'
import { BagIcon, HeartIcon, Logo, MenuIcon } from './Brand'

const links = [
  { href: '#walk', label: 'Exhibition' },
  { href: '#collections', label: 'Collections' },
  { href: '#featured', label: 'Works for sale' },
  { href: '#stories', label: 'Stories' },
  { href: '#about', label: 'About' },
]

export function Nav() {
  const { count, favourites, openPanel } = useShop()
  const [solid, setSolid] = useState(false)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    document.body.classList.toggle('menu-open', menu)
  }, [menu])

  return (
    <header className={`nav ${solid ? 'is-solid' : ''} ${menu ? 'is-menu' : ''}`}>
      <div className="nav-inner">
        <a className="wordmark" href="#top" aria-label="Gallery home">
          <Logo />
        </a>
        <nav className="nav-links" aria-label="Main">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="nav-actions">
          <button className="icon-btn" onClick={() => openPanel('favourites')} aria-label={`Favourites, ${favourites.length} saved`}>
            <HeartIcon filled={favourites.length > 0} />
            {favourites.length > 0 && <span className="count">{favourites.length}</span>}
          </button>
          <button className="icon-btn bag-btn" onClick={() => openPanel('bag')} aria-label={`Shopping bag, ${count} items`}>
            <BagIcon />
            <span className="bag-label">Bag</span>
            {count > 0 && <span className="count">{count}</span>}
          </button>
          <button
            className="icon-btn menu-btn"
            aria-expanded={menu}
            aria-controls="mobile-menu"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            onClick={() => setMenu((m) => !m)}
          >
            <MenuIcon open={menu} />
          </button>
        </div>
      </div>
      <div id="mobile-menu" className="mobile-menu" hidden={!menu}>
        {links.map((l) => (
          <a key={l.href} href={l.href} onClick={() => setMenu(false)}>
            {l.label}
          </a>
        ))}
      </div>
    </header>
  )
}
