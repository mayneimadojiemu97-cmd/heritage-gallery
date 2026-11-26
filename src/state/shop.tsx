import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { byId, isUnique, type Artwork } from '../data/artworks'

export interface BagLine {
  id: string
  qty: number
}

export type Panel = null | 'bag' | 'favourites' | 'checkout'

interface ShopState {
  bag: BagLine[]
  favourites: string[]
  panel: Panel
  detailId: string | null
  toast: string | null
  addToBag: (id: string) => void
  setQty: (id: string, qty: number) => void
  removeFromBag: (id: string) => void
  clearBag: () => void
  toggleFavourite: (id: string) => void
  isFavourite: (id: string) => boolean
  inBag: (id: string) => boolean
  openPanel: (p: Panel) => void
  openDetail: (id: string | null) => void
  subtotal: number
  count: number
  lines: { art: Artwork; qty: number }[]
}

const Ctx = createContext<ShopState | null>(null)

const load = <T,>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
const save = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v))
  } catch {
    /* storage unavailable: keep state in memory */
  }
}

const readHash = () => {
  const m = location.hash.match(/^#artwork-([\w-]+)/)
  return m && byId(m[1]) ? m[1] : null
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [bag, setBag] = useState<BagLine[]>(() => load('vg.bag', []))
  const [favourites, setFavs] = useState<string[]>(() => load('vg.favs', []))
  const [panel, setPanel] = useState<Panel>(null)
  const [detailId, setDetailId] = useState<string | null>(readHash)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => save('vg.bag', bag), [bag])
  useEffect(() => save('vg.favs', favourites), [favourites])

  useEffect(() => {
    const onHash = () => setDetailId(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  const openDetail = useCallback((id: string | null) => {
    try {
      if (id) history.pushState(null, '', `#artwork-${id}`)
      else if (location.hash.startsWith('#artwork-')) history.pushState(null, '', location.pathname + location.search)
    } catch {
      /* sandboxed frames may refuse history changes; the view still opens */
    }
    setDetailId(id)
  }, [])

  const addToBag = useCallback((id: string) => {
    const art = byId(id)
    if (!art || art.availability !== 'available') return
    setBag((b) => {
      const line = b.find((l) => l.id === id)
      if (line) return isUnique(art) ? b : b.map((l) => (l.id === id ? { ...l, qty: l.qty + 1 } : l))
      return [...b, { id, qty: 1 }]
    })
    setToast(`Added “${art.title}” to your bag`)
  }, [])

  const setQty = useCallback((id: string, qty: number) => {
    setBag((b) => b.map((l) => (l.id === id ? { ...l, qty: Math.max(1, Math.min(10, qty)) } : l)))
  }, [])
  const removeFromBag = useCallback((id: string) => setBag((b) => b.filter((l) => l.id !== id)), [])
  const clearBag = useCallback(() => setBag([]), [])

  const toggleFavourite = useCallback((id: string) => {
    setFavs((f) => {
      const has = f.includes(id)
      const art = byId(id)
      setToast(has ? `Removed “${art?.title}” from favourites` : `Saved “${art?.title}” to favourites`)
      return has ? f.filter((x) => x !== id) : [...f, id]
    })
  }, [])

  const lines = useMemo(
    () => bag.map((l) => ({ art: byId(l.id)!, qty: l.qty })).filter((l) => l.art),
    [bag],
  )
  const subtotal = lines.reduce((s, l) => s + l.art.price * l.qty, 0)
  const count = lines.reduce((s, l) => s + l.qty, 0)

  const value: ShopState = {
    bag,
    favourites,
    panel,
    detailId,
    toast,
    addToBag,
    setQty,
    removeFromBag,
    clearBag,
    toggleFavourite,
    isFavourite: (id) => favourites.includes(id),
    inBag: (id) => bag.some((l) => l.id === id),
    openPanel: (p) => {
      if (p === 'checkout') openDetail(null)
      setPanel(p)
    },
    openDetail,
    subtotal,
    count,
    lines,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useShop = () => {
  const v = useContext(Ctx)
  if (!v) throw new Error('useShop outside ShopProvider')
  return v
}
