# heritage-gallery
Vintage art gallery and e-commerce website

## Landing page prototype

Immersive gallery and shop front end. React + TypeScript + Vite, with Three.js for the corridor.

## Run it
```
npm install
npm run dev       # local development
npm run build     # production build in dist/
```
`vite.config.ts` uses `base: './'`, so `dist/` can be hosted from any folder (Cloudflare Pages, Netlify, Vercel).

## Where things live
- `src/components/FirstRoom.tsx`: the entrance gallery (hero). On desktop it sits in front of the 3D corridor; scrolling walks toward its arched passage and dissolves into the corridor (timings at the top of `Corridor3D` in `Corridor.tsx`)
- `src/corridor/scene.ts`: the 3D corridor (walls, floor reflections, skylights, arches, framed works, scroll-synced camera, picking)
- `src/components/Corridor.tsx`: scroll syncing, wall labels, room index; the mobile "procession" and reduced-motion versions; **the hang (which work goes where) is the `HANG` list**
- `src/components/Sections.tsx`: hero, exhibitions, collections, featured works, stories, philosophy, newsletter, final call, footer
- `src/components/Overlays.tsx`: artwork detail, bag, favourites, checkout (simulated), toast
- `src/state/shop.tsx`: bag and favourites (saved in localStorage)
- `src/data/artworks.ts`: **all sample artwork data**: titles, item types, prices, sizes and collections
- `public/art`, `public/rooms`: images cut from the four reference gallery images

## Behaviour by device
- Desktop with WebGL: full 3D corridor (Three.js is loaded only when the section approaches)
- Screens ≤ 760px, or no WebGL: scroll-linked procession of large framed works
- prefers-reduced-motion: the same procession with no motion

## Not connected yet (by design)
Payments, database, authentication, email. Checkout simulates a successful order.

## Sample content
Every artwork comes from AI-generated reference images, so artists, dates and provenance are shown as unknown. Prices, sizes, item types and conditions are sample values and must be replaced with verified data before launch.
