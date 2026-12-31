// Every image on the site, with descriptive alt text and an honesty label.
// kind:
//   'rendering' - artist's rendering of the finished venue (labeled on the image)
//   'enhanced'  - photo that appears digitally edited [verify with the team]
//   'photo'     - real photograph
export type ImageKind = 'rendering' | 'enhanced' | 'photo';
export interface SiteImage { src: string; alt: string; kind: ImageKind; w: number; h: number }

const img = (file: string, alt: string, kind: ImageKind, w: number, h: number): SiteImage =>
  ({ src: `/images/${file}`, alt, kind, w, h });

export const images = {
  exterior: img('mill17-exterior-riverfront-sunset.jpg', "Mill 17's brick mill building and footbridge over the Kalamazoo River at sunset in Plainwell, Michigan", 'photo', 1400, 1049),
  exteriorVideoStill: img('mill17-exterior-river-falls.jpg', 'The brick Mill 17 building above the falls on the Kalamazoo River in autumn', 'photo', 1280, 672), // frame from the exterior video, about 31s in
  ceremony: img('mill17-riverside-ceremony.jpg', 'Riverside wedding ceremony with white chairs and a floral arch on the bank of the Kalamazoo River', 'photo', 1400, 492),
  hallChandeliers: img('mill17-grand-hall-chandeliers.jpg', 'Rendering of the empty Mill 17 Grand Hall with timber columns, brick walls and crystal chandeliers', 'rendering', 1223, 688),
  hallReception: img('mill17-grand-hall-reception.jpg', 'Rendering of the Grand Hall set for a wedding reception with round tables and cross-back chairs', 'rendering', 1400, 788),
  hallInterior: img('mill17-grand-hall-interior-rendering.jpg', 'Rendering of the empty Grand Hall with brick walls, arched windows, timber columns, string lights and chandeliers', 'rendering', 1638, 2048),
  hallEmpty: img('mill17-grand-hall-empty.jpg', 'Rendering of the Grand Hall floor with string lights and tall factory windows', 'rendering', 941, 941),
  table: img('mill17-table-setting.jpg', 'Rendering of a candlelit round reception table with white florals in the Grand Hall', 'rendering', 1400, 547),
  indoorCeremony: img('mill17-indoor-ceremony.jpg', 'Rendering of an indoor ceremony aisle in the Grand Hall with floral arch and wooden chairs', 'rendering', 941, 941),
  candles: img('mill17-candlelit-place-setting.jpg', 'Rendering of a candlelit place setting with roses and gold chargers', 'rendering', 1254, 1003),
  suite: img('mill17-getting-ready-suite.jpg', 'Rendering of a getting-ready suite with vanity mirrors, sofas and natural light', 'rendering', 1210, 968),
  arcade: img('mill17-token-and-tap-arcade.jpg', 'Rendering of Token & Tap, the private retro arcade bar at Mill 17', 'rendering', 1176, 941),
  pizza: img('mill17-late-night-pizza-station.jpg', 'Rendering of a late-night gourmet pizza station in the Grand Hall', 'rendering', 1280, 1024),
  fountain: img('mill17-exterior-fountain-sign.jpg', 'Rendering of the Mill 17 sign on the brick exterior with a lit fountain at dusk', 'rendering', 1000, 1000),
} satisfies Record<string, SiteImage>;

// Responsive WebP variants made by scripts/images.mjs (keep these rules in step with it).
const WIDTHS = [480, 800, 1200];
export const variantWidths = (i: SiteImage) =>
  [...WIDTHS.filter(w => w < i.w), ...(i.w - WIDTHS.at(-1)! > 150 || i.w < WIDTHS.at(-1)! ? [i.w] : [])];
export const srcset = (i: SiteImage) =>
  variantWidths(i).map(w => `${i.src.replace(/^\/images\/(.+)\.jpe?g$/, '/images/v/$1')}-${w}.webp ${w}w`).join(', ');

export const kindLabel: Record<ImageKind, string | null> = {
  rendering: "Artist's rendering",
  enhanced: 'Digitally enhanced photo',
  photo: null,
};
