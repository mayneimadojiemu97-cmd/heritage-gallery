import { ShopProvider } from './state/shop'
import { Cursor } from './components/Cursor'
import { Nav } from './components/Nav'
import { Corridor } from './components/Corridor'
import { Collections, Exhibitions, Featured, FinalCta, Footer, Newsletter, Philosophy, Stories } from './components/Sections'
import { ArtworkDetail, BagDrawer, Checkout, FavouritesDrawer, Toast } from './components/Overlays'

export default function App() {
  return (
    <ShopProvider>
      <a className="skip-main" href="#main">Skip to content</a>
      <Nav />
      <main id="main">
        <Corridor />
        <Exhibitions />
        <Collections />
        <Featured />
        <Stories />
        <Philosophy />
        <Newsletter />
        <FinalCta />
      </main>
      <Footer />
      <ArtworkDetail />
      <BagDrawer />
      <FavouritesDrawer />
      <Checkout />
      <Toast />
      <Cursor />
    </ShopProvider>
  )
}
