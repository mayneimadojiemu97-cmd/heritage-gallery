import sizes from '../art-sizes.json'

/**
 * Sample inventory for the prototype.
 * Every image was cut from the supplied gallery references, which are generated images,
 * so no artist, date or provenance is claimed. Prices, dimensions and item types are
 * sample values to demonstrate the shop and must be replaced with verified data.
 */

export type ItemType = 'original' | 'period-print' | 'reproduction' | 'limited-edition'
export type CollectionId = 'botanical' | 'portraits' | 'landscapes' | 'still-life'
export type Availability = 'available' | 'reserved' | 'sold'

export interface Artwork {
  id: string
  title: string
  collection: CollectionId
  category: string
  attribution: string
  date: string
  itemType: ItemType
  medium: string
  dimensions: { w: number; h: number } // image size in cm
  framed: boolean
  condition?: string
  price: number
  availability: Availability
  edition?: { size: number; remaining: number }
  description: string
  palette: string[]
  /** pixel size of the framed and canvas-only images */
  img: { framed: [number, number]; canvas: [number, number] }
}

const base = import.meta.env.BASE_URL
// In the single-file preview build, images are embedded and looked up here
const embedded = (globalThis as { __ASSETS?: Record<string, string> }).__ASSETS
const asset = (path: string) => embedded?.[path] ?? `${base}${path}`
export const artSrc = (id: string, v: 'framed' | 'canvas' | 'sm' = 'canvas') =>
  asset(`art/${id}${v === 'canvas' ? '' : `-${v}`}.webp`)
export const roomSrc = (id: string) => asset(`rooms/${id}.webp`)

const s = sizes as unknown as Record<string, { framed: [number, number]; canvas: [number, number] }>

const raw: Omit<Artwork, 'img'>[] = [
  {
    id: 'portrait-red-shawl',
    title: 'Woman in a Red Shawl',
    collection: 'portraits',
    category: 'Classical portrait',
    attribution: 'Artist unknown',
    date: 'Date unknown',
    itemType: 'original',
    medium: 'Oil on canvas',
    dimensions: { w: 120, h: 102 },
    framed: true,
    condition: 'Good. Light surface craquelure; frame shows minor wear to gilding.',
    price: 14800,
    availability: 'available',
    description:
      'A half-length portrait of a young woman turning over her shoulder, a crimson shawl gathered at her arm against a dark, loosely brushed ground. The warmth of the skin is built up against the shadowed background, which keeps every bit of light on the face and shoulder.',
    palette: ['#3b3221', '#e8d6bd', '#8e2f22'],
  },
  {
    id: 'magnolia-study',
    title: 'Magnolia Study',
    collection: 'botanical',
    category: 'Botanical illustration',
    attribution: 'Artist unknown',
    date: 'Date unknown',
    itemType: 'period-print',
    medium: 'Hand-coloured print on paper',
    dimensions: { w: 96, h: 74 },
    framed: true,
    condition: 'Good. Even toning to the paper consistent with age; small marginal marks.',
    price: 3400,
    availability: 'available',
    description:
      'Two open magnolia blooms and a bud on a single branch, drawn in the manner of a scientific plate: precise leaf venation, softly modelled petals, and a pale ground left open around the subject.',
    palette: ['#e9dcc0', '#56603c', '#f3ead6'],
  },
  {
    id: 'villa-landscape',
    title: 'Villa above the Valley',
    collection: 'landscapes',
    category: 'Vintage landscape',
    attribution: 'Artist unknown',
    date: 'Date unknown',
    itemType: 'original',
    medium: 'Oil on canvas',
    dimensions: { w: 162, h: 100 },
    framed: true,
    condition: 'Very good. Stable paint layer; frame recently cleaned.',
    price: 18500,
    availability: 'available',
    description:
      'A broad pastoral view with a hillside villa among cypresses, framed by a dark oak on the left. The eye travels from the shaded foreground across lit fields to a hazy mountain range.',
    palette: ['#6b6a3c', '#c9b37a', '#8fa3b1'],
  },
  {
    id: 'peony-still-life',
    title: 'Peonies with Peaches',
    collection: 'still-life',
    category: 'Still-life painting',
    attribution: 'Artist unknown',
    date: 'Date unknown',
    itemType: 'original',
    medium: 'Oil on canvas',
    dimensions: { w: 178, h: 100 },
    framed: true,
    condition: 'Good. Some retouching visible under UV light in the upper background.',
    price: 21000,
    availability: 'reserved',
    description:
      'Blush peonies spill from a silver vase on a draped table, with grapes and two ripe peaches in the foreground. The bouquet is lit from the left against a deep olive-brown ground.',
    palette: ['#3d3324', '#f1d9d2', '#7a2f3a'],
  },
  {
    id: 'hydrangea-study',
    title: 'Hydrangea in Bloom',
    collection: 'botanical',
    category: 'Botanical illustration',
    attribution: 'Artist unknown',
    date: 'Date unknown',
    itemType: 'period-print',
    medium: 'Hand-coloured print on paper',
    dimensions: { w: 60, h: 82 },
    framed: true,
    condition: 'Good. Light foxing at the lower edge.',
    price: 2600,
    availability: 'available',
    description:
      'A single rose-pink hydrangea head with broad leaves below, set in the centre of a warm, toned sheet. The individual florets are carefully outlined and washed in two tones of pink.',
    palette: ['#c4566c', '#e9d8b9', '#5f6b3e'],
  },
  {
    id: 'river-landscape',
    title: 'Still River at Evening',
    collection: 'landscapes',
    category: 'Vintage landscape',
    attribution: 'Artist unknown',
    date: 'Date unknown',
    itemType: 'original',
    medium: 'Oil on canvas',
    dimensions: { w: 142, h: 100 },
    framed: true,
    condition: 'Fair. Old relining; scattered small losses along the lower edge, inpainted.',
    price: 9200,
    availability: 'available',
    description:
      'A quiet river bends through wooded banks under a golden sky, the trees doubled in the still water. A calm, horizontal picture that works well over a long sofa or sideboard.',
    palette: ['#7a6a3d', '#e3c98d', '#6d7f86'],
  },
  {
    id: 'lily-study',
    title: 'Yellow Lilies',
    collection: 'botanical',
    category: 'Botanical illustration',
    attribution: 'After an unknown botanical plate',
    date: 'Printed 2026',
    itemType: 'reproduction',
    medium: 'Giclée print on cotton rag paper',
    dimensions: { w: 50, h: 64 },
    framed: false,
    price: 240,
    availability: 'available',
    description:
      'A modern print made from an image of a botanical plate: a stem of golden lilies with long, arching leaves. Printed to order and supplied unframed, rolled in a protective tube.',
    palette: ['#e3b64a', '#e6d8b8', '#66703f'],
  },
  {
    id: 'pastoral-landscape',
    title: 'Pastoral with Distant Hills',
    collection: 'landscapes',
    category: 'Vintage landscape',
    attribution: 'After an unknown painter',
    date: 'Printed 2026',
    itemType: 'limited-edition',
    medium: 'Giclée print on canvas, edition of 50',
    dimensions: { w: 90, h: 70 },
    framed: true,
    edition: { size: 50, remaining: 18 },
    price: 680,
    availability: 'available',
    description:
      'A numbered print of a pastoral scene: a road winding between trees toward soft blue hills. Each print is stretched on canvas and supplied in a gilt-effect frame with a numbered certificate.',
    palette: ['#8a6d3a', '#d9c08a', '#7b8a8f'],
  },
  {
    id: 'woodland-path',
    title: 'Woodland Path',
    collection: 'landscapes',
    category: 'Vintage landscape',
    attribution: 'After an unknown painter',
    date: 'Printed 2026',
    itemType: 'reproduction',
    medium: 'Giclée print on canvas',
    dimensions: { w: 50, h: 61 },
    framed: false,
    price: 320,
    availability: 'available',
    description:
      'A sunlit path running between tall trees, printed on canvas from an image of the original. Supplied unframed and ready for framing.',
    palette: ['#6f5a32', '#d7b977', '#7f8b74'],
  },
]

export const artworks: Artwork[] = raw.map((a) => ({ ...a, img: s[a.id] }))
export const byId = (id: string) => artworks.find((a) => a.id === id)

export const itemTypeLabel: Record<ItemType, string> = {
  original: 'Original',
  'period-print': 'Vintage print',
  reproduction: 'Reproduction',
  'limited-edition': 'Limited edition',
}

export const itemTypeExplainer: Record<ItemType, string> = {
  original: 'A unique work made by hand. Only one exists.',
  'period-print':
    'A print made in its own period from an engraved or lithographic plate, not a modern copy.',
  reproduction: 'A new print made from an image of an existing work. Printed to order.',
  'limited-edition': 'A modern print made in a fixed, numbered run, with a certificate.',
}

export const availabilityLabel: Record<Availability, string> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
}

export const isUnique = (a: Artwork) => a.itemType === 'original' || a.itemType === 'period-print'

export const formatPrice = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

export const formatSize = (a: Artwork) => {
  const inch = (cm: number) => Math.round((cm / 2.54) * 10) / 10
  return `${a.dimensions.w} × ${a.dimensions.h} cm (${inch(a.dimensions.w)} × ${inch(a.dimensions.h)} in)`
}

export interface Collection {
  id: CollectionId
  name: string
  intro: string
  room: string
}

export const collections: Collection[] = [
  {
    id: 'botanical',
    name: 'The Botanical Collection',
    intro:
      'Plates drawn to identify a plant, not to decorate a room, which is exactly why they sit so well in one. Clear outlines, toned paper and quiet colour.',
    room: 'botanical-room',
  },
  {
    id: 'portraits',
    name: 'Classical Portraits',
    intro:
      'Faces painted to be looked at for a long time. Dark grounds, warm skin and the calm attention of a sitter who knew they would outlast the moment.',
    room: 'portrait-room',
  },
  {
    id: 'landscapes',
    name: 'Vintage Landscapes',
    intro:
      'Wide views of valleys, rivers and woodland paths: pictures that open a wall up and give a room a horizon.',
    room: 'landscape-room',
  },
  {
    id: 'still-life',
    name: 'The Still Life Collection',
    intro:
      'Flowers at their fullest and fruit at its ripest, painted against deep grounds that make every petal glow.',
    room: 'stilllife-room',
  },
]
