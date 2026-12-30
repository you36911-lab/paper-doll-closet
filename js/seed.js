// Starter content, taken from Soohyun's style guide. Everything can be edited or deleted in the app.

export const DRAPE_SETS = {
  Summer: [
    ['Powder blue', '#B7CDE8'], ['Lavender', '#C8B8E0'], ['Rose pink', '#E8A9BD'], ['Soft fuchsia', '#C7739B'],
    ['Dusty rose', '#C9939C'], ['Mauve', '#A88AA5'], ['Periwinkle', '#8E9BD3'], ['Soft navy', '#3E4B6E'],
    ['Slate blue', '#6B7FA0'], ['Soft teal', '#7FB2B0'], ['Mint', '#B5DCCB'], ['Soft white', '#F4F1EC'],
    ['Light grey', '#C9CCD1'], ['Rose brown', '#8B6A6E'], ['Raspberry', '#B03A62'], ['Lemon', '#F2EA8E'],
  ],
  Winter: [
    ['Pure white', '#FFFFFF'], ['Black', '#111114'], ['True red', '#C8102E'], ['Fuchsia', '#D6247A'],
    ['Royal blue', '#2A4CC0'], ['Emerald', '#00876C'], ['Icy pink', '#F6D7E6'], ['Icy blue', '#D6E9F8'],
    ['Charcoal', '#3A3A3F'], ['Burgundy', '#7A1F3D'], ['Purple', '#6B2C91'], ['Icy lemon', '#FFF46B'],
  ],
  Spring: [
    ['Peach', '#F6B38E'], ['Coral', '#F27D63'], ['Warm yellow', '#F6CD4C'], ['Light camel', '#D8B07A'],
    ['Turquoise', '#3FBFB0'], ['Apple green', '#8CC63F'], ['Ivory', '#FFF5DE'], ['Salmon', '#F49C8A'],
    ['Warm aqua', '#6FD1C9'], ['Golden brown', '#A86B32'],
  ],
  Autumn: [
    ['Mustard', '#C9962B'], ['Rust', '#B5502A'], ['Olive', '#737B33'], ['Camel', '#B8895A'],
    ['Terracotta', '#C46A4A'], ['Deep teal', '#2F6F6E'], ['Chocolate', '#5B3A29'], ['Warm beige', '#D9C3A0'],
    ['Brick', '#A33B2E'], ['Forest', '#3D5A3A'],
  ],
};

const t0 = Date.UTC(2026, 11, 19);
let n = 0;
const stamp = () => t0 + (n++) * 1000;
const rec = (kind, data) => ({ id: `seed-${kind}-${n}`, kind, created: stamp(), ...data });


// Brands added later (Dec 2026). Used for new installs and added once for existing data.
const MORE_BRANDS = [
  ['Damson Madder', 'https://damsonmadder.com', '€€', ['Knitwear', 'Preppy'], 'Playful, feminine London label – Peter Pan collar cardigans. Also on ASOS. Pick plain colours, some prints are loud'],
  ['Maje', 'https://de.maje.com', '€€€', ['Outerwear', 'Preppy'], 'Tweed jackets, collar details – the lovelier French option'],
  ['Sandro', 'https://de.sandro-paris.com', '€€€', ['Basics', 'Outerwear'], 'Cleaner French basics'],
  ['Massimo Dutti', 'https://www.massimodutti.com/de', '€€', ['Basics', 'Knitwear'], 'Good-quality knits, blazers and shirts for work'],
  ['Uniqlo', 'https://www.uniqlo.com/de/de/', '€', ['Basics', 'Knitwear'], 'Cheap merino knits and shirts, small sizes available'],
  ['Self-Portrait', 'https://www.self-portrait.com', '€€€', ['Preppy'], 'Collars, bows, knit dresses – the "one day" dream brand'],
  ['Vagabond', 'https://www.vagabond.com', '€€', ['Shoes'], 'Clean Mary Janes and loafers, easy to buy in Germany'],
  ['Repetto', 'https://www.repetto.com', '€€€', ['Shoes'], 'The classic ballet flats and Mary Janes – last for years'],
  ['Matin Kim', 'https://www.matinkim.com', '€€', ['Bags'], 'Clean Korean bags – check shipping to Germany before ordering'],
  ['Bijou Brigitte', 'https://www.bijou-brigitte.com', '€', ['Accessories'], 'Cheap earrings and necklaces – go for silver tones'],
];
// Budget picks (added Dec 2026)
const BUDGET_BRANDS = [
  ['Stradivarius', 'https://www.stradivarius.com/de/', '€', ['Preppy', 'Skorts', 'Blouses'], 'Cheaper Zara sister – collar blouses, skorts, cute preppy pieces'],
  ['H&M', 'https://www2.hm.com/de_de/', '€', ['Basics', 'Knitwear', 'Accessories'], 'Basic knits, shirts, cardigans; cheap hair clips and earrings'],
  ['Reserved', 'https://www.reserved.com/de/de/', '€', ['Knitwear', 'Outerwear'], 'Clean knits and coats for the price, lots of stores in Germany'],
  ["Claire's", 'https://www.claires.com/de/', '€', ['Accessories'], 'Cheap ribbon clips and earrings – silver tones'],
  ['Buffalo', 'https://www.buffalo-boots.com', '€€', ['Shoes'], 'Platform Mary Janes, loafers and boots – a little height'],
];
// Lingerie (added Dec 2026): wireless, sets, soft colours
const LINGERIE_BRANDS = [
  ['Intimissimi', 'https://www.intimissimi.com/de/', '€€', ['Lingerie'], 'Best for lace bralettes + matching briefs, soft ivory and pink'],
  ['Hunkemöller', 'https://www.hunkemoller.de', '€€', ['Lingerie'], 'Lots of lace bralette sets – pick the simple ones'],
  ["Women'secret", 'https://womensecret.com/de/de', '€', ['Lingerie'], 'Cute cotton sets, small prints and pastels'],
];
const GANNI = ['Ganni', 'https://www.ganni.com/de/', '€€€', ['Knitwear', 'Outerwear'], 'Danish brand – cute collars, cardigans and pretty details. Pick the calmer pieces, some prints are loud'];
const COS = ['COS', 'https://www.cos.com', '€€', ['Basics', 'Knitwear', 'Outerwear'], 'Clean, minimal shapes – good wool knits, shirts and coats for work. Calm colours, easy to combine'];
const ADD_LINGERIE_TAG = ['& other stories', 'uniqlo', 'h&m'];
const GINA = ['Gina Tricot', 'https://www.ginatricot.com/de', '€€', ['Trend', 'Trousers', 'Petite'], 'Swedish brand – trendy pieces, basics and jeans. Has a petite line'];
const brandRec = ([name, url, tier, tags, goodFor]) => ({ kind: 'brand', name, url, tier, tags, goodFor, products: [], mySize: '', fitNote: '' });

// Things added after the first version, so people who already have data get them too.
export const MIGRATIONS = [
  { id: 'drop-jumpsuit-dec26', run: async (db) => {
    // the Jumpsuit type was removed: anything saved as one becomes a Playsuit
    for (const w of await db.all('wish')) if (w.type === 'jumpsuit') { w.type = 'playsuit'; await db.put(w); }
  } },
  { id: 'clear-lingerie-seasons-dec26', run: async (db) => {
    // lingerie isn't seasonal: take the season tags off every bra / briefs / set
    for (const w of await db.all('wish')) {
      if (['bralette', 'lingerieset', 'briefs'].includes(w.type) && w.seasons && w.seasons.length) { w.seasons = []; await db.put(w); }
    }
  } },
  { id: 'add-coach', run: async (db) => {
    const brands = await db.all('brand');
    if (brands.some(b => b.name.toLowerCase() === 'coach')) return;
    await db.put({ kind: 'brand', name: 'Coach', url: 'https://www.coach.com', tier: '€€€', tags: ['Bags'],
      goodFor: 'Classic leather bags – Tabby and Brooklyn lines are medium-sized and easy to match. Check Vinted for pre-loved ones',
      products: [], mySize: '', fitNote: '' });
  } },
  { id: 'add-brands-dec26', run: async (db) => {
    const have = new Set((await db.all('brand')).map(b => b.name.toLowerCase()));
    for (const b of MORE_BRANDS) if (!have.has(b[0].toLowerCase())) await db.put(brandRec(b));
  } },
  { id: 'add-budget-brands-dec26', run: async (db) => {
    const have = new Set((await db.all('brand')).map(b => b.name.toLowerCase()));
    for (const b of BUDGET_BRANDS) if (!have.has(b[0].toLowerCase())) await db.put(brandRec(b));
  } },
  { id: 'wish-seasons-dec26', run: async (db) => {
    // tag the starter wishlist items with seasons (only ones you haven't tagged yourself)
    const guess = { cardigan: ['spring', 'autumn', 'winter'], cape: ['autumn', 'winter'], bag: ['spring', 'summer', 'autumn', 'winter'] };
    for (const w of await db.all('wish')) {
      const starter = ['Collared Knit Cardigan (Peach)', 'Knit Collar Button Up Cardigan (Ivory)', 'ZW Wool Blend Button Cape (Dark navy)',
        'Aubrielle Top Handle Bag (Ivory)', 'Numéro Neuf Mini', 'Black cape jacket'].includes(w.name);
      if ((w.seasons && w.seasons.length) || !starter || !guess[w.type]) continue;
      w.seasons = guess[w.type]; await db.put(w);
    }
  } },
  { id: 'add-ganni-dec26', run: async (db) => {
    const have = new Set((await db.all('brand')).map(b => b.name.toLowerCase()));
    if (!have.has('ganni')) await db.put(brandRec(GANNI));
  } },
  { id: 'add-lingerie-dec26', run: async (db) => {
    const brands = await db.all('brand');
    const have = new Set(brands.map(b => b.name.toLowerCase()));
    for (const b of LINGERIE_BRANDS) if (!have.has(b[0].toLowerCase())) await db.put(brandRec(b));
    for (const b of brands) {
      if (ADD_LINGERIE_TAG.includes(b.name.toLowerCase()) && !(b.tags || []).includes('Lingerie')) {
        b.tags = [...(b.tags || []), 'Lingerie'];
        await db.put(b);
      }
    }
  } },
  { id: 'add-cos-dec26', run: async (db) => {
    const have = new Set((await db.all('brand')).map(b => b.name.toLowerCase()));
    if (!have.has('cos')) await db.put(brandRec(COS));
  } },
  { id: 'add-gina-tricot-dec26', run: async (db) => {
    const have = new Set((await db.all('brand')).map(b => b.name.toLowerCase()));
    if (!have.has('gina tricot')) await db.put(brandRec(GINA));
  } },
];

export function seedRecords() {
  n = 0;
  const out = [];

  // My palette (summer cool, soft)
  [
    ['Powder blue', '#B7CDE8', 'good', 'Sky-blue shadow gets lots of compliments'],
    ['Lavender', '#C8B8E0', 'good', ''],
    ['Rose pink', '#E8A9BD', 'good', 'Peony Ballet territory'],
    ['Lilac', '#C9B9E2', 'good', 'Lilac shadow looked great'],
    ['Soft navy', '#3E4B6E', 'good', 'Use instead of black'],
    ['Light grey', '#C9CCD1', 'good', ''],
    ['Soft white', '#F4F1EC', 'good', 'Better than stark white'],
    ['Lemon', '#F2EA8E', 'good', 'Cool yellow, not mustard'],
    ['Black', '#111114', 'maybe', 'Fine with a light scarf + silver jewellery'],
    ['Brick', '#A33B2E', 'avoid', 'Matte brick lip made the face look heavy'],
    ['Mustard', '#C9962B', 'avoid', ''],
    ['Camel', '#B8895A', 'avoid', ''],
  ].forEach(([name, hex, verdict, note]) => out.push(rec('color', { name, hex, verdict, note })));

  // Makeup
  const mk = [
    ['lip', 'Juicy Lasting Tint – Peony Ballet', 'rom&nd', '#D4808F', true, 'My "life makeup" lip'],
    ['lip', 'Glasting Water Tint (pink/mauve)', 'rom&nd', '#D98FA3', false, 'Glossy > matte'],
    ['lip', 'Ink Mood Glowy Tint (pink/mauve)', 'Peripera', '#CE7E94', false, ''],
    ['eye', 'Sky blue shadow', '', '#A9C8EC', true, 'Also nice on the outer lower lash line'],
    ['eye', 'Lilac shadow', '', '#C7B9E2', true, ''],
    ['eye', 'Silver pearl (aegyo-sal)', 'essence / Catrice', '#DADDE3', false, 'Inner 2/3 under the eye'],
    ['blush', 'Cool pink blush', '', '#EBA3B4', true, 'Slightly high, diagonal toward the ears'],
    ['blush', 'Lavender pink blush', '', '#E2A8C8', false, ''],
    ['nail', 'Pastel lemon', '', '#F3ECA0', true, ''],
    ['nail', 'Milky pink', '', '#F3D6DA', false, 'Everyday / office'],
    ['nail', 'Lavender grey', '', '#C9C2D6', false, ''],
    ['nail', 'Powder blue', '', '#BCD3EA', false, ''],
    ['nail', 'Berry plum', '', '#7E3D5E', false, 'Winter mood instead of wine red'],
  ];
  const mkIds = {};
  mk.forEach(([category, name, brand, hex, owned, note]) => {
    const r = rec('makeup', { category, name, brand, hex, owned, note, url: '' });
    mkIds[name] = r.id;
    out.push(r);
  });

  out.push(rec('look', { name: 'Life makeup', items: { lip: mkIds['Juicy Lasting Tint – Peony Ballet'], eye: mkIds['Lilac shadow'], blush: mkIds['Cool pink blush'], nail: mkIds['Milky pink'] }, note: 'Pink + lilac, glossy lip' }));
  out.push(rec('look', { name: 'Sky blue day', items: { lip: mkIds['Juicy Lasting Tint – Peony Ballet'], eye: mkIds['Sky blue shadow'], blush: mkIds['Lavender pink blush'], nail: mkIds['Pastel lemon'] }, note: '' }));

  // Brands
  const brand = (name, url, tier, tags, goodFor, products = [], mySize = '', fitNote = '') =>
    out.push(rec('brand', { name, url, tier, tags, goodFor, products, mySize, fitNote }));
  brand('Claudie Pierlot', 'https://www.claudiepierlot.com', '€€€', ['Knitwear', 'Outerwear', 'Preppy'], 'Collar & ribbon knits, cardigans, capes – closest to my taste');
  brand('Sézane', 'https://www.sezane.com', '€€€', ['Knitwear', 'Blouses'], 'Collar knits, blouses, cardigans');
  brand('ba&sh', 'https://ba-sh.com', '€€€', ['Outerwear', 'Preppy'], 'My life jacket (black cape) is from here');
  brand('& Other Stories', 'https://www.stories.com', '€€', ['Knitwear', 'Bags', 'Basics'], 'Good-quality basic knits and leather bags', [
    { name: 'Collared Knit Cardigan (Peach)', url: 'https://www.stories.com/en-nl/clothing/knitwear/cardigans/product/collared-knit-cardigan-peach-1260163005/', price: '€89', note: 'Alpaca/wool' },
    { name: 'Leather Shoulder Bag (Black)', url: 'https://www.stories.com/en-ww/product/leather-shoulder-bag-black-1214354001/', price: '$219', note: '30 × 17.5 × 9 cm' },
  ]);
  brand('Arket', 'https://www.arket.com', '€€', ['Knitwear', 'Basics'], 'Quality basics');
  brand('Mango', 'https://shop.mango.com', '€€', ['Basics', 'Outerwear'], 'Calm office basics', [
    { name: 'Asymmetrical knitted cape', url: 'https://shop.mango.com/us/en/p/women/sweaters-and-cardigans/sweaters/asymmetrical-knitted-cape/37041373/99/00', price: '$39.99', note: '' },
  ]);
  brand('Topshop', 'https://eu.topshop.com', '€€', ['Skorts', 'Trend'], 'Denim, mini skirts, trendy accents (EU site ships to Germany)');
  brand('Zara', 'https://www.zara.com/de/', '€€', ['Skorts', 'Outerwear'], 'Skorts – my go-to', [
    { name: 'ZW Collection Wool Blend Button Cape (Dark navy)', url: 'https://www.zara.com/us/en/zw-collection-wool-blend-button-cape-p07522277.html', price: '$169', note: '' },
    { name: 'Cape jacket with collar detail', url: 'https://www.zara.com/us/en/cape-jacket-with-collar-detail-p06761616.html', price: '$290', note: '' },
    { name: 'Pleated Skort (grey marl)', url: '', price: '', note: 'Preppy' },
    { name: 'Pinstripe Skort', url: '', price: '', note: '' },
  ]);
  brand('ASOS Petite', 'https://www.asos.com/women/petite/cat/?cid=4177', '€', ['Petite', 'Trousers', 'Shoes'], 'Trousers, long boots, tops in petite lengths', [
    { name: 'Petite cardigan with collar (green)', url: 'https://www.asos.com/asos-petite/asos-design-petite-cardigan-with-collar-in-green/prd/201654853', price: '', note: '' },
    { name: 'Knitted collar shirt cardigan (plum)', url: 'https://www.asos.com/asos-design/asos-design-knitted-collar-shirt-cardigan-with-seam-detail-in-plum/prd/208347803', price: '', note: '' },
  ]);
  brand('Charles & Keith', 'https://www.charleskeith.com', '€', ['Bags', 'Shoes'], 'Bags at a good price', [
    { name: 'Aubrielle Croc-Effect Belted Top Handle Bag (Ivory)', url: 'https://www.charleskeith.com/us/CK2-50270880-1_IVORY.html', price: '$99', note: 'Medium size' },
    { name: 'Cressida Quilted Top Handle Bag (Cream)', url: '', price: '$119', note: '' },
  ]);
  brand('Cider', 'https://www.shopcider.com', '€', ['Trend', 'Knitwear'], 'Accent pieces only (acrylic knits pill quickly)', [
    { name: 'Knit Fabric Collar Button Up Cardigan (Ivory)', url: 'https://www.shopcider.com/goods/knit-fabric-collar-button-up-cardigan-113858302', price: '$37.80', note: '' },
    { name: 'Wool-blend Collar Solid Button Cardigan', url: 'https://www.shopcider.com/goods/wool-blend-collar-solid-button-cardigan-113905979', price: '$20.80', note: '' },
  ]);
  brand('Coach', 'https://www.coach.com', '€€€', ['Bags'], 'Classic leather bags – Tabby and Brooklyn lines are medium-sized and easy to match. Check Vinted for pre-loved ones');
  brand('Polène', 'https://euro.polene-paris.com', '€€€', ['Bags'], 'Numéro Neuf Mini – the forever bag', [
    { name: 'Numéro Neuf Mini', url: 'https://euro.polene-paris.com/products/numero-neuf-mini-textured-sea-foam', price: '$540', note: '16 × 27.5 × 15 cm' },
  ]);
  brand('Vinted', 'https://www.vinted.de', '€', ['Secondhand'], 'Claudie Pierlot, Sézane, ba&sh, Polène for much less');
  MORE_BRANDS.forEach(b => out.push(rec('brand', brandRec(b))));
  BUDGET_BRANDS.forEach(b => out.push(rec('brand', brandRec(b))));
  LINGERIE_BRANDS.forEach(b => out.push(rec('brand', brandRec(b))));
  out.push(rec('brand', brandRec(GANNI)));
  out.push(rec('brand', brandRec(COS)));
  out.push(rec('brand', brandRec(GINA)));
  out.filter(r => r.kind === 'brand' && ADD_LINGERIE_TAG.includes(r.name.toLowerCase())).forEach(r => { r.tags = [...r.tags, 'Lingerie']; });

  // Wishlist
  const wish = (name, brandName, price, url, type, color, status, note = '') =>
    out.push(rec('wish', { name, brand: brandName, price, url, type, color, status, note, imageUrl: '', photoId: '',
      seasons: { cardigan: ['spring', 'autumn', 'winter'], cape: ['autumn', 'winter'], bag: ['spring', 'summer', 'autumn', 'winter'] }[type] || [] }));
  wish('Collared Knit Cardigan (Peach)', '& Other Stories', '€89', 'https://www.stories.com/en-nl/clothing/knitwear/cardigans/product/collared-knit-cardigan-peach-1260163005/', 'cardigan', '#F2C9B6', 'thinking', 'Alpaca + wool – a forever piece');
  wish('Knit Collar Button Up Cardigan (Ivory)', 'Cider', '$37.80', 'https://www.shopcider.com/goods/knit-fabric-collar-button-up-cardigan-113858302', 'cardigan', '#F1EADC', 'want');
  wish('ZW Wool Blend Button Cape (Dark navy)', 'Zara', '$169', 'https://www.zara.com/us/en/zw-collection-wool-blend-button-cape-p07522277.html', 'cape', '#2F3A5A', 'want', 'Navy twin of my life jacket');
  wish('Aubrielle Top Handle Bag (Ivory)', 'Charles & Keith', '$99', 'https://www.charleskeith.com/us/CK2-50270880-1_IVORY.html', 'bag', '#F0E8D8', 'thinking');
  wish('Numéro Neuf Mini', 'Polène', '$540', 'https://euro.polene-paris.com/products/numero-neuf-mini-textured-sea-foam', 'bag', '#BFD9D2', 'thinking', 'Check Vinted first');
  wish('Black cape jacket', 'ba&sh', '', '', 'cape', '#1E1E24', 'bought', 'My life jacket');

  // Formulas
  const f = (name, outfit, occasion, note) => out.push(rec('formula', { name, outfit, occasion, note, lookId: '' }));
  f('Office preppy', {
    outer: { type: 'none', color: '#1E1E24' }, top: { type: 'cardigan', color: '#EEE3CF' }, bottom: { type: 'skort', color: '#A8ACB5' },
    legs: { type: 'sheer', color: '#1E1E24' }, shoes: { type: 'loafers', color: '#1E1E24' }, bag: { type: 'tophandle', color: '#EEE3CF' },
    hat: { type: 'none', color: '#A8ACB5' }, extra: { type: 'none', color: '#BFD5EC' },
  }, 'Work', 'Collar cardigan buttoned up as a top');
  f('Doll cape day', {
    outer: { type: 'cape', color: '#1E1E24' }, top: { type: 'blouse', color: '#F5F2EC' }, bottom: { type: 'skort', color: '#A8ACB5' },
    legs: { type: 'sheer', color: '#1E1E24' }, shoes: { type: 'maryjanes', color: '#1E1E24' }, bag: { type: 'tophandle', color: '#EEE3CF' },
    hat: { type: 'beret', color: '#A8ACB5' }, extra: { type: 'none', color: '#BFD5EC' },
  }, 'Weekend', 'Life jacket + a light colour near the face');
  f('Soft summer sweater', {
    outer: { type: 'none', color: '#1E1E24' }, top: { type: 'sweater', color: '#B7CDE8' }, bottom: { type: 'pleated', color: '#2F3A5A' },
    legs: { type: 'socks', color: '#F5F2EC' }, shoes: { type: 'maryjanes', color: '#1E1E24' }, bag: { type: 'none', color: '#EEE3CF' },
    hat: { type: 'none', color: '#A8ACB5' }, extra: { type: 'ribbon', color: '#2F3A5A' },
  }, 'Weekend', 'Small velvet ribbon, not a big one');

  return out;
}
