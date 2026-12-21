# Paper Doll Closet

A personal style book that lives in the browser.

- **Colors**: drape colours next to a selfie, compare two side by side, and build a personal palette.
- **Makeup**: custom palettes for lips, eyes, blush, nails, base and brows, plus saved looks.
- **Brands**: where to buy what, my size at each brand, fit notes and products worth getting.
- **Wishlist**: items with photos or image links, price and status.
- **Moodboard**: a Pinterest-style board for inspiration, with tags.
- **Formulas**: dress a paper doll to save outfit formulas, using colours from the palette. Switch to **3D** to turn the doll around.

## Privacy

The site is public, but everything you add (including photos) is stored only in your own browser (IndexedDB). Nothing is uploaded. Use **Settings → Download backup / Restore from backup** to move data between devices.

## Files

- `index.html`: page shell
- `css/style.css`: all styles
- `js/app.js`: the six sections
- `js/art.js`: SVG drawings (paper doll, garments, makeup shapes)
- `js/doll3d.js`: the 3D doll (Three.js, loaded from a CDN only when 3D is opened)
- `js/seed.js`: starter content (brands, palette, makeup, formulas). Edit this to change what a fresh install starts with.
- `js/db.js`: browser storage and backup
- `sw.js`, `manifest.webmanifest`: offline support and "Add to Home Screen"

No build step. To run locally, serve the folder with any static server.
