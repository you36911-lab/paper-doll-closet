import * as db from './db.js';
import {
  dollSVG, faceSVG, makeupShape, itemSVG, SLOTS, DEFAULT_OUTFIT, NEUTRALS, ITEM_TYPES, ITEM_CATEGORIES, categoryOf,
  optionLabel, LOGO,
} from './art.js';
import { DRAPE_SETS, seedRecords, MIGRATIONS } from './seed.js';

// ---------- helpers ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const main = $('#main');
const modal = $('#modal');
const normHex = h => {
  let v = String(h || '').trim().toUpperCase();
  if (!v.startsWith('#')) v = '#' + v;
  return /^#[0-9A-F]{6}$/.test(v) ? v : null;
};
const safeUrl = u => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}

function openModal({ title, body, foot = '', wide = false }) {
  modal.className = 'modal' + (wide ? ' wide' : '');
  modal.innerHTML = `
    <div class="modal-head"><h2>${esc(title)}</h2>
      <button class="icon-btn" data-close aria-label="Close">${ICON.x}</button></div>
    <div class="modal-body">${body}</div>
    ${foot ? `<div class="modal-foot">${foot}</div>` : ''}`;
  $('[data-close]', modal).onclick = closeModal;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  return modal;
}
function closeModal() { if (modal.open) modal.close(); }
// pop-ups only close with the × (or Save/Delete): clicking outside or pressing Esc does nothing, so nothing typed gets lost
modal.addEventListener('cancel', e => e.preventDefault());

function pickFile({ multiple = false, accept = 'image/*' } = {}) {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = () => resolve([...input.files]);
    input.click();
  });
}

async function savePhoto(file) {
  const blob = await db.resizeImage(file);
  const id = 'img-' + db.uid();
  await db.putBlob(id, blob);
  return id;
}

async function removePhoto(id) {
  if (!id) return;
  db.forgetBlobUrl(id);
  await db.delBlob(id);
}

const ICON = {
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
};

async function colorBook() {
  const palette = await db.all('color');
  const named = [...palette, ...NEUTRALS];
  return hex => {
    const h = (hex || '').toUpperCase();
    const hit = named.find(c => (c.hex || '').toUpperCase() === h);
    return hit ? hit.name : h;
  };
}

// ---------- state + routing ----------
const TABS = [
  ['colors', 'Colors'], ['makeup', 'Makeup'], ['brands', 'Brands'],
  ['wishlist', 'Wishlist'], ['mood', 'Moodboard'], ['formulas', 'Formulas'],
];
const state = {
  colors: { set: 'My palette', slot: 'A', A: { name: 'Powder blue', hex: '#B7CDE8' }, B: { name: 'Black', hex: '#111114' }, selfie: null },
  makeup: { cat: 'all' },
  brands: { q: '', tag: 'All' },
  wishlist: { status: 'all', cat: 'all', sort: 'new', q: '', types: [], colors: [], brands: [], seasons: [], min: '', max: '', open: false },
  mood: { tag: 'All' },
  dollView: '3d',
};
let renderToken = 0;

function currentRoute() {
  const r = location.hash.replace('#', '');
  return TABS.some(t => t[0] === r) ? r : 'colors';
}

async function render() {
  const route = currentRoute();
  $$('.tab').forEach(a => a.setAttribute('aria-current', a.dataset.route === route ? 'page' : 'false'));
  const token = ++renderToken;
  const views = { colors: viewColors, makeup: viewMakeup, brands: viewBrands, wishlist: viewWishlist, mood: viewMood, formulas: viewFormulas };
  await views[route](token);
}
const stale = token => token !== renderToken;

// =====================================================================
// COLORS
// =====================================================================
async function viewColors(token) {
  const s = state.colors;
  const [palette, selfies] = await Promise.all([db.all('color'), db.all('selfie')]);
  if (stale(token)) return;
  if (!s.selfie || !selfies.some(x => x.id === s.selfie)) s.selfie = selfies.length ? selfies[selfies.length - 1].id : null;
  const selfie = selfies.find(x => x.id === s.selfie);
  const photoUrl = selfie ? await db.blobUrl(selfie.photoId) : null;
  const thumbs = await Promise.all(selfies.map(async x => ({ id: x.id, url: await db.blobUrl(x.photoId) })));
  if (stale(token)) return;

  const verdictOf = hex => (palette.find(c => c.hex.toUpperCase() === hex.toUpperCase()) || {}).verdict;
  const sets = { 'My palette': palette.filter(c => c.verdict !== 'avoid').map(c => [c.name, c.hex]), ...DRAPE_SETS };
  const setColors = sets[s.set] || [];

  const panel = key => {
    const c = s[key];
    const tf = selfie ? `transform: scale(${selfie.zoom || 1}) translate(${selfie.x || 0}%, ${selfie.y || 0}%)` : '';
    const v = verdictOf(c.hex);
    return `
      <div>
        <button class="drape-panel ${s.slot === key ? 'active' : ''}" data-slot="${key}" aria-label="Drape ${key}: ${esc(c.name)}">
          <div class="drape-frame">
            ${photoUrl ? `<img src="${photoUrl}" alt="" style="${tf}">` : `<div style="position:absolute;inset:10% 18% auto;">${faceSVG({})}</div>`}
            <svg class="cloth" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0,64 C20,61 36,67 50,76 C64,67 80,61 100,64 L100,100 L0,100 Z" fill="${c.hex}"/>
              <path d="M30,74 C34,84 36,92 35,100 M70,74 C66,84 64,92 65,100" stroke="rgba(0,0,0,.08)" stroke-width=".6" fill="none"/>
            </svg>
            <div class="ring" style="box-shadow: inset 0 0 0 7px ${c.hex}"></div>
          </div>
        </button>
        <div class="drape-meta"><span><b>${esc(c.name)}</b></span><span class="hint">${c.hex}</span></div>
        <div class="drape-actions">
          <button class="btn small ${v === 'good' ? '' : 'ghost'}" data-verdict="good" data-key="${key}">Suits me</button>
          <button class="btn small ${v === 'avoid' ? '' : 'ghost'}" data-verdict="avoid" data-key="${key}">Not for me</button>
        </div>
      </div>`;
  };

  const group = (verdict, title, sub) => {
    const list = palette.filter(c => c.verdict === verdict);
    return `<div class="palette-group">
      <div class="section-head"><div><h3>${title}</h3><p>${sub}</p></div></div>
      ${list.length ? `<div class="palette-cards">${list.map(c => `
        <button class="card palette-card" data-color="${c.id}">
          <div class="chipcolor" style="background:${c.hex}"></div>
          <div class="info">${esc(c.name)}<small>${c.hex}${c.note ? ' · ' + esc(c.note) : ''}</small></div>
        </button>`).join('')}</div>` : `<p class="hint">Nothing here yet.</p>`}
    </div>`;
  };

  main.innerHTML = `
    <div class="page-head">
      <div><span class="eyebrow">Personal colour</span><h1>Colors</h1>
      <p>Drape two colours next to your face and compare. Mark what suits you and your palette builds itself.</p></div>
    </div>
    <div class="drape-layout">
      <div class="card drape-stage">
        <div class="selfie-strip">
          ${thumbs.map(t => `<button class="selfie-thumb ${t.id === s.selfie ? 'on' : ''}" data-selfie="${t.id}" aria-label="Use this selfie"><img src="${t.url}" alt=""></button>`).join('')}
          <button class="add-round" id="add-selfie" aria-label="Add a selfie">+</button>
        </div>
        <p class="hint" style="margin:6px 0 12px">${selfies.length ? 'Tap a panel, then tap a colour to drape it.' : 'Add a selfie in daylight, without filters. It stays on this device only.'}</p>
        <div class="drape-pair">${panel('A')}${panel('B')}</div>
        ${selfie ? `
        <details class="adjust">
          <summary>Adjust photo</summary>
          <div style="display:grid;gap:8px;margin-top:10px">
            <label class="slider-row">Zoom <input type="range" min="1" max="2.5" step="0.05" value="${selfie.zoom || 1}" data-adj="zoom"></label>
            <label class="slider-row">Left/right <input type="range" min="-30" max="30" step="1" value="${selfie.x || 0}" data-adj="x"></label>
            <label class="slider-row">Up/down <input type="range" min="-30" max="30" step="1" value="${selfie.y || 0}" data-adj="y"></label>
            <div><button class="btn small danger" id="del-selfie">Delete this selfie</button></div>
          </div>
        </details>` : ''}
      </div>
      <div class="card swatch-tray">
        <div class="chips" style="margin-bottom:14px">
          ${Object.keys(sets).map(k => `<button class="chip ${k === s.set ? 'on' : ''}" data-set="${esc(k)}">${esc(k)}</button>`).join('')}
        </div>
        <div class="swatches">
          ${setColors.map(([name, hex]) => {
            const v = verdictOf(hex);
            return `<button class="sw ${v === 'good' ? 'mark-good' : v === 'avoid' ? 'mark-avoid' : ''}" style="background:${hex}" data-hex="${hex}" data-name="${esc(name)}" title="${esc(name)}" aria-label="${esc(name)}"></button>`;
          }).join('') || '<p class="hint">No colours yet.</p>'}
        </div>
        <div class="field" style="margin:16px 0 0">
          <label for="custom-hex">Try any colour</label>
          <div class="color-input-row">
            <input type="color" id="custom-hex" value="#C8B8E0">
            <button class="btn small ghost" id="try-custom">Drape it</button>
          </div>
        </div>
        <p class="hint" style="margin-top:12px">Green dot = suits you, red dot = not for you.</p>
      </div>
    </div>

    <section class="section">
      <div class="section-head"><div><h2>My palette</h2></div>
        <button class="btn small" id="add-color">${ICON.plus} Add colour</button></div>
      ${group('good', 'Suits me', 'Wear these near your face')}
      ${group('maybe', 'Maybe', 'Works with a little help')}
      ${group('avoid', 'Not for me', 'Keep away from the face')}
    </section>`;

  // events
  $$('[data-slot]').forEach(b => b.onclick = () => { s.slot = b.dataset.slot; render(); });
  $$('[data-set]').forEach(b => b.onclick = () => { s.set = b.dataset.set; render(); });
  $$('.sw').forEach(b => b.onclick = () => {
    s[s.slot] = { name: b.dataset.name, hex: b.dataset.hex };
    s.slot = s.slot === 'A' ? 'B' : 'A';
    render();
  });
  $('#try-custom').onclick = () => {
    const hex = normHex($('#custom-hex').value);
    s[s.slot] = { name: 'Custom', hex };
    s.slot = s.slot === 'A' ? 'B' : 'A';
    render();
  };
  $$('[data-selfie]').forEach(b => b.onclick = () => { s.selfie = b.dataset.selfie; render(); });
  $('#add-selfie').onclick = async () => {
    const [file] = await pickFile();
    if (!file) return;
    const photoId = await savePhoto(file);
    const rec = await db.put({ kind: 'selfie', photoId, zoom: 1, x: 0, y: 0 });
    s.selfie = rec.id;
    render();
  };
  $$('[data-verdict]').forEach(b => b.onclick = async () => {
    const c = s[b.dataset.key];
    const existing = palette.find(p => p.hex.toUpperCase() === c.hex.toUpperCase());
    if (existing) {
      existing.verdict = b.dataset.verdict;
      await db.put(existing);
    } else {
      await db.put({ kind: 'color', name: c.name === 'Custom' ? c.hex : c.name, hex: c.hex.toUpperCase(), verdict: b.dataset.verdict, note: '' });
    }
    toast(b.dataset.verdict === 'good' ? 'Added to “Suits me”' : 'Added to “Not for me”');
    render();
  });
  if (selfie) {
    $$('[data-adj]').forEach(r => {
      r.oninput = () => {
        selfie[r.dataset.adj] = Number(r.value);
        $$('.drape-frame img').forEach(img => { img.style.transform = `scale(${selfie.zoom || 1}) translate(${selfie.x || 0}%, ${selfie.y || 0}%)`; });
      };
      r.onchange = () => db.put(selfie);
    });
    $('#del-selfie').onclick = async () => {
      if (!confirm('Delete this selfie from this device?')) return;
      await removePhoto(selfie.photoId);
      await db.del(selfie.id);
      s.selfie = null;
      render();
    };
  }
  $('#add-color').onclick = () => colorModal({ name: '', hex: '#C8B8E0', verdict: 'good', note: '' });
  $$('[data-color]').forEach(b => b.onclick = () => colorModal(palette.find(c => c.id === b.dataset.color)));
}

function colorModal(rec) {
  const isNew = !rec.id;
  openModal({
    title: isNew ? 'Add a colour' : 'Edit colour',
    body: `
      <div class="field"><label for="c-name">Name</label><input type="text" id="c-name" value="${esc(rec.name)}" placeholder="e.g. Dusty lilac"></div>
      <div class="field"><label for="c-hex">Colour</label>
        <div class="color-input-row"><input type="color" id="c-pick" value="${rec.hex}" aria-label="Pick colour"><input type="text" id="c-hex" value="${rec.hex}"></div></div>
      <div class="field"><label for="c-verdict">Verdict</label>
        <select id="c-verdict">${[['good', 'Suits me'], ['maybe', 'Maybe'], ['avoid', 'Not for me']].map(([v, l]) => `<option value="${v}" ${rec.verdict === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="c-note">Note</label><input type="text" id="c-note" value="${esc(rec.note)}"></div>
      <p class="error" id="c-err" hidden></p>`,
    foot: `${isNew ? '<span></span>' : '<button class="btn danger" id="c-del">Delete</button>'}<button class="btn" id="c-save">Save</button>`,
  });
  $('#c-pick').oninput = e => { $('#c-hex').value = e.target.value.toUpperCase(); };
  $('#c-hex').oninput = e => { const h = normHex(e.target.value); if (h) $('#c-pick').value = h; };
  $('#c-save').onclick = async () => {
    const hex = normHex($('#c-hex').value);
    if (!hex) { const er = $('#c-err'); er.textContent = 'Enter a colour like #C8B8E0.'; er.hidden = false; return; }
    Object.assign(rec, { kind: 'color', name: $('#c-name').value.trim() || hex, hex, verdict: $('#c-verdict').value, note: $('#c-note').value.trim() });
    await db.put(rec);
    closeModal(); render();
  };
  if (!isNew) $('#c-del').onclick = async () => { await db.del(rec.id); closeModal(); render(); };
}

// =====================================================================
// MAKEUP
// =====================================================================
const MK_CATS = [['lip', 'Lips'], ['eye', 'Eyes'], ['blush', 'Blush'], ['nail', 'Nails'], ['base', 'Base'], ['brow', 'Brows']];
const catLabel = c => (MK_CATS.find(x => x[0] === c) || [c, c])[1];

async function viewMakeup(token) {
  const s = state.makeup;
  const [items, looks] = await Promise.all([db.all('makeup'), db.all('look')]);
  if (stale(token)) return;
  const shown = s.cat === 'all' ? items : items.filter(i => i.category === s.cat);
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const lookColors = l => Object.fromEntries(Object.entries(l.items || {}).map(([k, id]) => [k, byId[id] && byId[id].hex]));

  main.innerHTML = `
    <div class="page-head">
      <div><span class="eyebrow">Beauty</span><h1>Makeup</h1>
      <p>Your own palettes for lips, eyes, blush and nails. Save combinations as looks.</p></div>
      <div class="btn-row"><button class="btn" id="add-mk">${ICON.plus} Add colour</button><button class="btn ghost" id="add-look">New look</button></div>
    </div>
    <div class="chips" style="margin-bottom:16px">
      <button class="chip ${s.cat === 'all' ? 'on' : ''}" data-cat="all">All</button>
      ${MK_CATS.map(([k, l]) => `<button class="chip ${s.cat === k ? 'on' : ''}" data-cat="${k}">${l}</button>`).join('')}
    </div>
    ${shown.length ? `<div class="grid grid-cards">${shown.map(i => `
      <button class="card mk-card" data-mk="${i.id}">
        ${makeupShape(i.category, i.hex)}
        <div><div class="name">${esc(i.name)}</div>
          <div class="sub">${esc([i.brand, catLabel(i.category)].filter(Boolean).join(' · '))}</div>
          <div style="margin-top:5px"><span class="pill ${i.owned ? 'blue' : 'lav'}">${i.owned ? 'Owned' : 'To try'}</span></div></div>
      </button>`).join('')}</div>`
      : `<div class="empty">${makeupShape(s.cat === 'all' ? 'lip' : s.cat, '#E8A9BD')}<p>No ${s.cat === 'all' ? 'makeup' : catLabel(s.cat).toLowerCase()} yet.</p></div>`}

    <section class="section">
      <div class="section-head"><div><h2>Looks</h2><p>Lip + eyes + blush + nails, saved together</p></div></div>
      ${looks.length ? `<div class="grid grid-small">${looks.map(l => `
        <button class="card look-card" data-look="${l.id}">${faceSVG(lookColors(l))}<div>${esc(l.name)}</div>${l.note ? `<div class="hint">${esc(l.note)}</div>` : ''}</button>`).join('')}</div>`
      : '<p class="hint">No looks yet.</p>'}
    </section>`;

  $$('[data-cat]').forEach(b => b.onclick = () => { s.cat = b.dataset.cat; render(); });
  $('#add-mk').onclick = () => makeupModal({ category: s.cat === 'all' ? 'lip' : s.cat, name: '', brand: '', hex: '#D4808F', owned: true, url: '', note: '' });
  $$('[data-mk]').forEach(b => b.onclick = () => makeupModal(byId[b.dataset.mk]));
  $('#add-look').onclick = () => lookModal({ name: '', items: {}, note: '' }, items);
  $$('[data-look]').forEach(b => b.onclick = () => lookModal(looks.find(l => l.id === b.dataset.look), items));
}

function makeupModal(rec) {
  const isNew = !rec.id;
  const hasDropper = 'EyeDropper' in window;
  openModal({
    title: isNew ? 'Add a makeup colour' : 'Edit makeup colour',
    body: `
      <div class="field-row">
        <div class="field"><label for="m-cat">Category</label><select id="m-cat">${MK_CATS.map(([k, l]) => `<option value="${k}" ${rec.category === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="m-owned">Status</label><select id="m-owned"><option value="1" ${rec.owned ? 'selected' : ''}>Owned</option><option value="0" ${!rec.owned ? 'selected' : ''}>To try</option></select></div>
      </div>
      <div class="field"><label for="m-name">Product / shade</label><input type="text" id="m-name" value="${esc(rec.name)}" placeholder="e.g. Juicy Lasting Tint – Peony Ballet"></div>
      <div class="field"><label for="m-brand">Brand</label><input type="text" id="m-brand" value="${esc(rec.brand)}"></div>
      <div class="field"><label for="m-hex">Colour</label>
        <div class="color-input-row" style="flex-wrap:wrap">
          <span id="m-preview" style="width:46px;height:46px">${makeupShape(rec.category, rec.hex)}</span>
          <input type="color" id="m-pick" value="${rec.hex}" aria-label="Pick colour">
          <input type="text" id="m-hex" value="${rec.hex}">
          <button class="btn small ghost" id="m-photo" type="button">Pick from photo</button>
          ${hasDropper ? '<button class="btn small ghost" id="m-drop" type="button">Eyedropper</button>' : ''}
        </div>
        <div class="pick-photo" id="m-canvas-wrap" hidden><p class="hint">Tap the photo where the colour is.</p><canvas id="m-canvas"></canvas></div>
      </div>
      <div class="field"><label for="m-url">Link</label><input type="url" id="m-url" value="${esc(rec.url)}" placeholder="https://"></div>
      <div class="field"><label for="m-note">Note</label><textarea id="m-note">${esc(rec.note)}</textarea></div>
      <p class="error" id="m-err" hidden></p>`,
    foot: `${isNew ? '<span></span>' : '<button class="btn danger" id="m-del">Delete</button>'}<button class="btn" id="m-save">Save</button>`,
  });
  const setHex = h => {
    const v = normHex(h); if (!v) return;
    $('#m-hex').value = v; $('#m-pick').value = v;
    $('#m-preview').innerHTML = makeupShape($('#m-cat').value, v);
  };
  $('#m-pick').oninput = e => setHex(e.target.value);
  $('#m-hex').oninput = e => setHex(e.target.value);
  $('#m-cat').onchange = () => setHex($('#m-hex').value);
  if (hasDropper) $('#m-drop').onclick = async () => { try { const r = await new window.EyeDropper().open(); setHex(r.sRGBHex); } catch (e) { /* cancelled */ } };
  $('#m-photo').onclick = async () => {
    const [file] = await pickFile();
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const cv = $('#m-canvas');
      const scale = Math.min(1, 900 / img.width);
      cv.width = img.width * scale; cv.height = img.height * scale;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      $('#m-canvas-wrap').hidden = false;
      cv.onclick = e => {
        const r = cv.getBoundingClientRect();
        const x = Math.round((e.clientX - r.left) * cv.width / r.width);
        const y = Math.round((e.clientY - r.top) * cv.height / r.height);
        const d = ctx.getImageData(Math.max(0, x - 2), Math.max(0, y - 2), 5, 5).data;
        let R = 0, G = 0, B = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
        setHex('#' + [R, G, B].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join(''));
      };
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };
  $('#m-save').onclick = async () => {
    const name = $('#m-name').value.trim();
    if (!name) { const er = $('#m-err'); er.textContent = 'Give it a name first.'; er.hidden = false; return; }
    Object.assign(rec, {
      kind: 'makeup', category: $('#m-cat').value, owned: $('#m-owned').value === '1', name,
      brand: $('#m-brand').value.trim(), hex: normHex($('#m-hex').value) || rec.hex, url: safeUrl($('#m-url').value), note: $('#m-note').value.trim(),
    });
    await db.put(rec); closeModal(); render();
  };
  if (!isNew) $('#m-del').onclick = async () => { if (!confirm('Delete this colour?')) return; await db.del(rec.id); closeModal(); render(); };
}

function lookModal(rec, items) {
  const isNew = !rec.id;
  const cats = ['brow', 'eye', 'blush', 'lip', 'nail'];
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const current = { ...(rec.items || {}) };
  const colors = () => Object.fromEntries(Object.entries(current).map(([k, id]) => [k, byId[id] && byId[id].hex]));
  openModal({
    title: isNew ? 'New look' : 'Edit look',
    body: `
      <div style="display:grid;grid-template-columns:140px 1fr;gap:16px;align-items:start">
        <div id="look-face" style="background:#F6F1E8;border-radius:14px;padding:8px">${faceSVG(colors())}</div>
        <div>
          <div class="field"><label for="l-name">Name</label><input type="text" id="l-name" value="${esc(rec.name)}" placeholder="e.g. Office pink"></div>
          ${cats.map(c => `<div class="field"><label for="l-${c}">${catLabel(c)}</label>
            <select id="l-${c}" data-lcat="${c}"><option value="">None</option>
            ${items.filter(i => i.category === c).map(i => `<option value="${i.id}" ${current[c] === i.id ? 'selected' : ''}>${esc(i.name)}${i.brand ? ' – ' + esc(i.brand) : ''}</option>`).join('')}</select></div>`).join('')}
          <div class="field"><label for="l-note">Note</label><input type="text" id="l-note" value="${esc(rec.note)}"></div>
          <p class="error" id="l-err" hidden></p>
        </div>
      </div>`,
    foot: `${isNew ? '<span></span>' : '<button class="btn danger" id="l-del">Delete</button>'}<button class="btn" id="l-save">Save look</button>`,
  });
  $$('[data-lcat]').forEach(sel => sel.onchange = () => {
    if (sel.value) current[sel.dataset.lcat] = sel.value; else delete current[sel.dataset.lcat];
    $('#look-face').innerHTML = faceSVG(colors());
  });
  $('#l-save').onclick = async () => {
    const name = $('#l-name').value.trim();
    if (!name) { const er = $('#l-err'); er.textContent = 'Give the look a name.'; er.hidden = false; return; }
    Object.assign(rec, { kind: 'look', name, items: current, note: $('#l-note').value.trim() });
    await db.put(rec); closeModal(); render();
  };
  if (!isNew) $('#l-del').onclick = async () => { if (!confirm('Delete this look?')) return; await db.del(rec.id); closeModal(); render(); };
}

// =====================================================================
// BRANDS
// =====================================================================
async function viewBrands(token) {
  const s = state.brands;
  const brands = sortBrands(await db.all('brand'));
  if (stale(token)) return;
  const tags = ['All', ...new Set(brands.flatMap(b => b.tags || []))];
  if (!tags.includes(s.tag)) s.tag = 'All';
  const q = s.q.toLowerCase();
  const shown = brands.filter(b => (s.tag === 'All' || (b.tags || []).includes(s.tag)) &&
    (!q || [b.name, b.goodFor, ...(b.products || []).map(p => p.name)].join(' ').toLowerCase().includes(q)));

  main.innerHTML = `
    <div class="page-head">
      <div><span class="eyebrow">Shopping</span><h1>Brands</h1>
      <p>Where to buy what, your size at each brand, and the pieces worth getting.</p></div>
      <button class="btn" id="add-brand">${ICON.plus} Add brand</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:18px">
      <input type="search" class="search" id="brand-q" placeholder="Search brands or products" value="${esc(s.q)}" aria-label="Search brands">
      <div class="chips">${tags.map(t => `<button class="chip ${t === s.tag ? 'on' : ''}" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    </div>
    ${shown.length ? `<div class="grid grid-cards brands-grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${shown.map(b => `
      <article class="card brand-card">
        <div class="top"><h3>${esc(b.name)}</h3><span class="tier">${esc(b.tier || '')}</span></div>
        ${b.goodFor ? `<div>${esc(b.goodFor)}</div>` : ''}
        ${(b.tags || []).length ? `<div class="chips">${b.tags.map(t => `<span class="pill grey">${esc(t)}</span>`).join('')}</div>` : ''}
        ${b.mySize || b.fitNote ? `<div class="kv">${b.mySize ? `<div><span>My size:</span> ${esc(b.mySize)}</div>` : ''}${b.fitNote ? `<div><span>Fit:</span> ${esc(b.fitNote)}</div>` : ''}</div>` : ''}
        ${(b.products || []).length ? `<ul class="product-list">${b.products.map(p => `<li>
            ${safeUrl(p.url) ? `<a href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener">${esc(p.name)}</a>` : `<span>${esc(p.name)}</span>`}
            <span class="price">${esc(p.price || '')}</span></li>`).join('')}</ul>` : ''}
        <div class="btn-row" style="margin-top:auto">
          ${safeUrl(b.url) ? `<a class="btn small ghost" href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener">${ICON.link} Visit</a>` : ''}
          <button class="btn small ghost" data-brand="${b.id}">Edit</button>
        </div>
      </article>`).join('')}</div>` : '<div class="empty"><p>No brands match.</p></div>'}`;

  const qInput = $('#brand-q');
  qInput.oninput = () => { s.q = qInput.value; clearTimeout(qInput._t); qInput._t = setTimeout(async () => { await render(); const n = $('#brand-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  $$('[data-tag]').forEach(b => b.onclick = () => { s.tag = b.dataset.tag; render(); });
  $('#add-brand').onclick = () => brandModal({ name: '', url: '', tier: '€€', tags: [], goodFor: '', mySize: '', fitNote: '', products: [] });
  $$('[data-brand]').forEach(b => b.onclick = () => brandModal(brands.find(x => x.id === b.dataset.brand)));
}

function brandModal(rec) {
  const isNew = !rec.id;
  const productRow = (p = {}) => `<div class="product-row" data-note="${esc(p.note || '')}">
    <input type="text" placeholder="Product" value="${esc(p.name || '')}" data-f="name" aria-label="Product name">
    <input type="url" placeholder="Link" value="${esc(p.url || '')}" data-f="url" aria-label="Product link">
    <input type="text" placeholder="Price" value="${esc(p.price || '')}" data-f="price" aria-label="Price">
    <button type="button" data-rm aria-label="Remove product">×</button></div>`;
  openModal({
    title: isNew ? 'Add a brand' : `Edit ${rec.name}`,
    body: `
      <div class="field-row">
        <div class="field"><label for="b-name">Brand</label><input type="text" id="b-name" value="${esc(rec.name)}"></div>
        <div class="field"><label for="b-tier">Price level</label><select id="b-tier">${['€', '€€', '€€€'].map(t => `<option ${rec.tier === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label for="b-url">Website</label><input type="url" id="b-url" value="${esc(rec.url)}" placeholder="https://"></div>
      <div class="field"><label for="b-good">Good for</label><input type="text" id="b-good" value="${esc(rec.goodFor)}" placeholder="e.g. collar knits, skorts"></div>
      <div class="field"><label for="b-tags">Tags</label><input type="text" id="b-tags" value="${esc((rec.tags || []).join(', '))}" placeholder="Knitwear, Bags, Petite"><span class="hint">Separate with commas</span></div>
      <div class="field-row">
        <div class="field"><label for="b-size">My size</label><input type="text" id="b-size" value="${esc(rec.mySize)}" placeholder="e.g. S / EU 34 / Petite 6"></div>
        <div class="field"><label for="b-fit">Fit notes</label><input type="text" id="b-fit" value="${esc(rec.fitNote)}" placeholder="e.g. sleeves run long"></div>
      </div>
      <div class="field"><label>Products worth buying</label><div id="b-products">${(rec.products || []).map(productRow).join('')}</div>
        <button type="button" class="btn small ghost" id="b-add-prod" style="justify-self:start">${ICON.plus} Add product</button></div>
      <p class="error" id="b-err" hidden></p>`,
    foot: `${isNew ? '<span></span>' : '<button class="btn danger" id="b-del">Delete</button>'}<button class="btn" id="b-save">Save</button>`,
  });
  const wire = () => $$('[data-rm]').forEach(x => x.onclick = () => x.parentElement.remove());
  wire();
  $('#b-add-prod').onclick = () => { $('#b-products').insertAdjacentHTML('beforeend', productRow()); wire(); };
  $('#b-save').onclick = async () => {
    const name = $('#b-name').value.trim();
    if (!name) { const er = $('#b-err'); er.textContent = 'Enter the brand name.'; er.hidden = false; return; }
    const products = $$('.product-row').map(r => ({
      name: $('[data-f=name]', r).value.trim(), url: safeUrl($('[data-f=url]', r).value), price: $('[data-f=price]', r).value.trim(), note: r.dataset.note || '',
    })).filter(p => p.name);
    Object.assign(rec, {
      kind: 'brand', name, tier: $('#b-tier').value, url: safeUrl($('#b-url').value), goodFor: $('#b-good').value.trim(),
      tags: $('#b-tags').value.split(',').map(t => t.trim()).filter(Boolean), mySize: $('#b-size').value.trim(), fitNote: $('#b-fit').value.trim(), products,
    });
    await db.put(rec); closeModal(); render();
  };
  if (!isNew) $('#b-del').onclick = async () => { if (!confirm(`Delete ${rec.name}?`)) return; await db.del(rec.id); closeModal(); render(); };
}

// =====================================================================
// WISHLIST
// =====================================================================
const STATUSES = [['thinking', 'Thinking'], ['want', 'Want'], ['bought', 'Bought']];
const statusPill = st => `<span class="pill ${st === 'bought' ? 'blue' : st === 'want' ? 'rose' : 'lav'}">${(STATUSES.find(x => x[0] === st) || ['', st])[1]}</span>`;

// "€89", "$37.80", "1.299,00 €", "49,95" -> number (or null)
// tidy any typed price into one format: €89.95 · €1,299.00 · $37.80 · £25.00 · ₩39,000
const CURRENCIES = [[/\$|usd/i, 'USD'], [/£|gbp/i, 'GBP'], [/₩|krw|원/i, 'KRW'], [/chf|fr\./i, 'CHF'], [/¥|jpy|円/i, 'JPY'], [/kr\b|sek|dkk|nok/i, null]];
function formatPrice(p) {
  const raw = String(p || '').trim();
  const v = priceValue(raw);
  if (!raw || v === null) return raw;          // nothing we can read: leave it as typed
  let cur = 'EUR';
  for (const [re, c] of CURRENCIES) if (re.test(raw)) { cur = c; break; }
  if (!cur) return raw;                        // kroner etc.: keep as typed
  const whole = cur === 'KRW' || cur === 'JPY';
  return new Intl.NumberFormat('en-IE', { style: 'currency', currency: cur, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(v).replace('US$', '$').replace(/CHF\s*/, 'CHF ');
}

function priceValue(p) {
  const m = String(p || '').match(/\d[\d.,\s]*/);
  if (!m) return null;
  let t = m[0].replace(/\s/g, '');
  const lastComma = t.lastIndexOf(','), lastDot = t.lastIndexOf('.');
  t = t.replace(/[.,]+$/, '');
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) t = t.replace(/[.,]/g, '');              // 1.299 / 39,000 (thousands, no cents)
  else if (lastComma > lastDot) t = t.replace(/\./g, '').replace(',', '.');  // 1.299,00
  else t = t.replace(/,/g, '');                                               // 1,299.00
  const v = parseFloat(t);
  return Number.isFinite(v) ? v : null;
}

// colour families, used for filtering + quick swatches in the item form
const COLOR_FAMILIES = [
  ['white', 'White / cream', '#F5EFE4'], ['black', 'Black', '#26262B'], ['grey', 'Grey', '#A4A4AA'],
  ['beige', 'Beige / camel', '#C9AE8E'], ['brown', 'Dark brown', '#6B4A36'], ['pink', 'Pink', '#EBC1CC'], ['red', 'Red / burgundy', '#A8344A'],
  ['orange', 'Orange', '#E5A472'], ['yellow', 'Yellow', '#EBD88A'], ['green', 'Green / khaki', '#A9C2A0'],
  ['lightblue', 'Light blue', '#BFD5EC'], ['blue', 'Blue / navy', '#5D7FAE'], ['purple', 'Purple / lilac', '#C8B8E0'],
];
const NO_COLOR_DRAW = '#E4DED3';   // neutral paper colour for drawings of items with no colour picked
const QUICK_SWATCHES = COLOR_FAMILIES.map(f => f[2]);   // one dot per colour family
function colorFamily(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return null;
  const n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (l > .93 || (l > .86 && (sat < .3 || (h >= 30 && h < 65 && sat < .7)))) return 'white';  // cream/ivory count as white
  if (l < .16) return 'black';
  if (sat < .12) return 'grey';
  if (h >= 15 && h < 50 && (l < .42 || sat < .5)) return l < .45 ? 'brown' : 'beige';
  if (h >= 290 && h < 345) return 'pink';
  if (h >= 345 || h < 15) return l > .68 ? 'pink' : 'red';
  if (h < 42) return 'orange';
  if (h < 70) return (l < .5 || (sat < .45 && l < .62)) ? 'green' : 'yellow';   // dull/dark yellows are olive & khaki
  if (h < 170) return 'green';
  if (h < 255) return l > .74 ? 'lightblue' : 'blue';
  return 'purple';
}
const SEASONS = [['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter']];
const seasonsOf = w => (w.seasons && w.seasons.length) ? w.seasons : [];
// brand names A–Z (ignoring case and accents); names starting with a symbol like '&' come first
const startsWithSymbol = n => !/^[\p{L}\p{N}]/u.test(n || '');
const byBrandName = (a, b) => startsWithSymbol(b) - startsWithSymbol(a) || (a || '').localeCompare(b || '', 'en', { sensitivity: 'base' });
const sortBrands = list => list.sort((a, b) => byBrandName(a.name, b.name));
const toggleIn = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];

// a wishlist item's pictures: uploaded photos (blob ids) and image links (https://…), mixed, first = cover
const isLink = p => /^https?:\/\//i.test(p || '');
const photosOf = w => {
  const list = Array.isArray(w.photoIds) ? [...w.photoIds] : [w.photoId].filter(Boolean);
  const link = safeUrl(w.imageUrl);   // older items kept one link separately
  if (link && !list.includes(link)) list.push(link);
  return list;
};
const photoSrc = async p => isLink(p) ? safeUrl(p) : db.blobUrl(p);
const dropPhoto = p => isLink(p) ? null : removePhoto(p);

async function wishImage(w) {
  const first = photosOf(w)[0];
  if (first && isLink(first)) return `<img src="${esc(safeUrl(first))}" alt="" referrerpolicy="no-referrer" data-fallback="${w.type || 'accessory'}|${w.color || NO_COLOR_DRAW}">`;
  if (first) {
    const u = await db.blobUrl(first);
    if (u) return `<img src="${u}" alt="">`;
  }
  return itemSVG(w.type || 'accessory', w.color || NO_COLOR_DRAW);
}
function wireFallbacks(root = main) {
  $$('img[data-fallback]', root).forEach(img => img.onerror = () => {
    const [t, c] = img.dataset.fallback.split('|');
    img.outerHTML = itemSVG(t, c);
  });
}

async function viewWishlist(token) {
  const s = state.wishlist;
  const items = (await db.all('wish')).reverse();
  if (stale(token)) return;
  const brandKey = w => (w.brand || '').trim();
  const q = s.q.trim().toLowerCase();
  const lo = priceValue(s.min), hi = priceValue(s.max);
  // every filter except the one named, so chip counts show what you'd get
  const pass = (w, skip) =>
    (skip === 'status' || s.status === 'all' || w.status === s.status) &&
    (skip === 'cat' || s.cat === 'all' || categoryOf(w.type) === s.cat) &&
    (skip === 'types' || !s.types.length || s.types.includes(w.type)) &&
    (skip === 'colors' || !s.colors.length || s.colors.includes(colorFamily(w.color))) &&
    (skip === 'brands' || !s.brands.length || s.brands.includes(brandKey(w))) &&
    (skip === 'seasons' || !s.seasons.length || s.seasons.some(x => seasonsOf(w).includes(x))) &&
    (lo === null || (priceValue(w.price) ?? -1) >= lo) &&
    (hi === null || (priceValue(w.price) ?? Infinity) <= hi) &&
    (!q || [w.name, w.brand, w.note].join(' ').toLowerCase().includes(q));
  const shown = items.filter(w => pass(w));
  const byName = (a, b) => (a || '').localeCompare(b || '', undefined, { sensitivity: 'base' });
  if (s.sort === 'low' || s.sort === 'high') {
    const dir = s.sort === 'low' ? 1 : -1;
    shown.sort((a, b) => {
      const pa = priceValue(a.price), pb = priceValue(b.price);
      if (pa === null && pb === null) return 0;
      if (pa === null) return 1;   // items without a price go last
      if (pb === null) return -1;
      return (pa - pb) * dir;
    });
  } else if (s.sort === 'brand') {
    shown.sort((a, b) => (!brandKey(a)) - (!brandKey(b)) || byName(a.brand, b.brand) || byName(a.name, b.name));
  } else if (s.sort === 'color') {
    const order = COLOR_FAMILIES.map(f => f[0]);
    const rank = w => { const i = order.indexOf(colorFamily(w.color)); return i < 0 ? order.length : i; };   // no colour → last
    shown.sort((a, b) => rank(a) - rank(b));
  } else if (s.sort === 'name') {
    shown.sort((a, b) => byName(a.name, b.name));
  }
  const count = (key, val) => items.filter(w => pass(w, key) && (
    key === 'cat' ? (val === 'all' || categoryOf(w.type) === val) :
    key === 'types' ? w.type === val :
    key === 'colors' ? colorFamily(w.color) === val :
    key === 'brands' ? brandKey(w) === val :
    key === 'seasons' ? seasonsOf(w).includes(val) : true)).length;

  // options offered in the panel: types of the chosen category, colours and brands you actually have
  const typeOpts = ITEM_TYPES.filter(t => (s.cat === 'all' || t[2] === s.cat) && (items.some(w => w.type === t[0]) || s.types.includes(t[0])));
  const colorOpts = COLOR_FAMILIES.filter(f => items.some(w => colorFamily(w.color) === f[0]) || s.colors.includes(f[0]));
  const brandOpts = [...new Set(items.map(brandKey).filter(Boolean).concat(s.brands))].sort(byBrandName);
  const active = s.types.length + s.colors.length + s.brands.length + s.seasons.length + (lo !== null) + (hi !== null);
  const imgs = await Promise.all(shown.map(wishImage));
  if (stale(token)) return;

  const chipRow = (label, key, opts) => opts.length ? `
    <div class="filter-row">
      <span class="filter-label">${label}</span>
      <div class="chips">${opts.map(([v, l, sw]) => `<button class="chip ${s[key].includes(v) ? 'on' : ''}" data-f="${key}" data-v="${esc(v)}" aria-pressed="${s[key].includes(v)}">${sw ? `<span class="sw-dot" style="background:${sw}"></span>` : ''}${esc(l)} <span class="hint">${count(key, v)}</span></button>`).join('')}</div>
    </div>` : '';

  main.innerHTML = `
    <div class="page-head">
      <div><span class="eyebrow">Shopping</span><h1>Wishlist</h1>
      <p>Things you're eyeing. Add a photo or an image link so you can see them at a glance.</p></div>
      <div class="head-btns"><button class="btn ghost desktop-only" id="shop-btn" title="Add items straight from shop pages">Save from shop</button>
      <button class="btn" id="add-wish">${ICON.plus} Add item</button></div>
    </div>
    <div class="filter-row">
      <span class="filter-label">Status</span>
      <div class="chips chips-status" aria-label="Status">
        <button class="chip ${s.status === 'all' ? 'on' : ''}" data-status="all">Any</button>
        ${STATUSES.map(([k, l]) => `<button class="chip ${s.status === k ? 'on' : ''}" data-status="${k}">${l}</button>`).join('')}
      </div>
    </div>
    <div class="filter-row">
      <span class="filter-label">Category</span>
      <div class="chips" aria-label="Category">
        <button class="chip ${s.cat === 'all' ? 'on' : ''}" data-wcat="all">Everything <span class="hint">${count('cat', 'all')}</span></button>
        ${ITEM_CATEGORIES.map(([k, l]) => `<button class="chip ${s.cat === k ? 'on' : ''}" data-wcat="${k}">${l} <span class="hint">${count('cat', k)}</span></button>`).join('')}
      </div>
    </div>
    <div class="filter-tools">
      <input type="search" class="search" id="w-q" placeholder="Search name, brand, note…" value="${esc(s.q)}" aria-label="Search wishlist">
      <button class="btn small ghost ${s.open ? 'is-open' : ''}" id="w-more" aria-expanded="${s.open}">Filters${active ? ` <span class="badge">${active}</span>` : ''}</button>
    </div>
    ${s.open ? `<div class="filter-panel" id="w-panel">
      ${chipRow('Type', 'types', typeOpts.map(t => [t[0], t[1]]))}
      ${chipRow('Season', 'seasons', SEASONS)}
      ${chipRow('Colour', 'colors', colorOpts.map(f => [f[0], f[1], f[2]]))}
      ${chipRow('Brand', 'brands', brandOpts.map(b => [b, b]))}
      <div class="filter-row">
        <span class="filter-label">Price</span>
        <div class="price-range">
          <input type="text" inputmode="decimal" id="w-min" placeholder="Min €" value="${esc(s.min)}" aria-label="Minimum price">
          <span>–</span>
          <input type="text" inputmode="decimal" id="w-max" placeholder="Max €" value="${esc(s.max)}" aria-label="Maximum price">
        </div>
      </div>
      ${!typeOpts.length && !colorOpts.length && !brandOpts.length ? '<p class="hint">Add a few items and their types, colours and brands show up here.</p>' : ''}
      ${active ? '<button class="btn small ghost" id="w-clear-f">Clear filters</button>' : ''}
    </div>` : ''}
    <div class="list-bar">
      <span class="hint">${shown.length} item${shown.length === 1 ? '' : 's'}</span>
      <label class="sort-select">Sort
        <select id="w-sort" aria-label="Sort wishlist">
          ${[['new', 'Newest'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['brand', 'Brand A–Z'], ['color', 'Colour'], ['name', 'Name A–Z']].map(([k, l]) => `<option value="${k}" ${s.sort === k ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>
    </div>
    ${shown.length ? `<div class="grid grid-cards">${shown.map((w, i) => `
      <button class="card wish-card" data-wish="${w.id}">
        <div class="wish-img">${imgs[i]}${photosOf(w).length > 1 ? `<span class="photo-count">+${photosOf(w).length - 1}</span>` : ''}</div>
        <div class="wish-info"><div class="name">${esc(w.name)}</div>
          <div class="meta"><span>${esc(w.brand || '')}</span><span>${esc(w.price || '')}</span></div>
          <div>${statusPill(w.status)}</div></div>
      </button>`).join('')}</div>` : `<div class="empty">${itemSVG('bag', '#DCD2F0')}<p>${items.length ? 'No items match these filters.' : 'Nothing here yet.'}</p></div>`}`;

  wireFallbacks();
  $$('[data-status]').forEach(b => b.onclick = () => { s.status = b.dataset.status; render(); });
  $$('[data-wcat]').forEach(b => b.onclick = () => {
    s.cat = b.dataset.wcat;
    if (s.cat !== 'all') s.types = s.types.filter(t => categoryOf(t) === s.cat);
    render();
  });
  $$('[data-f]').forEach(b => b.onclick = () => { s[b.dataset.f] = toggleIn(s[b.dataset.f], b.dataset.v); render(); });
  $('#w-more').onclick = () => { s.open = !s.open; render(); };
  if ($('#w-clear-f')) $('#w-clear-f').onclick = () => { Object.assign(s, { types: [], colors: [], brands: [], seasons: [], min: '', max: '' }); render(); };
  ['min', 'max'].forEach(k => { const el = $('#w-' + k); if (el) el.onchange = () => { s[k] = el.value.trim(); render(); }; });
  let qTimer;
  $('#w-q').oninput = e => {
    clearTimeout(qTimer);
    qTimer = setTimeout(async () => { s.q = e.target.value; await render(); const el = $('#w-q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 250);
  };
  $('#w-sort').onchange = e => { s.sort = e.target.value; render(); };
  $('#shop-btn').onclick = shopButtonModal;
  $('#add-wish').onclick = () => wishModal({ name: '', brand: '', price: '', url: '', type: '', color: '', status: 'thinking', note: '', imageUrl: '', photoId: '', seasons: [...s.seasons] });
  $$('[data-wish]').forEach(b => b.onclick = () => wishModal(items.find(w => w.id === b.dataset.wish)));
}


// =====================================================================
// SAVE FROM SHOP (bookmarklet): reads the product page you're on and opens
// this site with a filled-in "Add item" form. Runs in your own browser only.
// =====================================================================
function grabProduct(APP) {
  var d = document;
  var meta = function (sel) { var e = d.querySelector(sel); return e ? (e.getAttribute('content') || e.textContent || '').trim() : ''; };
  var P = null;
  var isProd = function (t) { return t === 'Product' || t === 'ProductGroup' || (Array.isArray(t) && (t.indexOf('Product') > -1 || t.indexOf('ProductGroup') > -1)); };
  var walk = function (o) {
    if (!o || P) return;
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (typeof o !== 'object') return;
    if (isProd(o['@type'])) { P = o; return; }
    if (o['@graph']) walk(o['@graph']);
    if (o.mainEntity) walk(o.mainEntity);
  };
  d.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) { try { walk(JSON.parse(s.textContent)); } catch (e) {} });
  var name = (P && P.name) || meta('meta[property="og:title"]') || d.title || '';
  var brand = (P && P.brand && (P.brand.name || (typeof P.brand === 'string' ? P.brand : ''))) || meta('meta[property="og:site_name"]') || '';
  var of = P && (P.offers || (P.hasVariant && P.hasVariant[0] && P.hasVariant[0].offers));
  if (of && of.offers) of = of.offers;
  if (Array.isArray(of)) of = of[0];
  var price = (of && (of.price || of.lowPrice || (of.priceSpecification && (of.priceSpecification.price || (of.priceSpecification[0] && of.priceSpecification[0].price))))) ||
    meta('meta[property="product:price:amount"]') || meta('meta[property="og:price:amount"]') || meta('[itemprop="price"]');
  var cur = (of && (of.priceCurrency || (of.priceSpecification && of.priceSpecification.priceCurrency))) ||
    meta('meta[property="product:price:currency"]') || meta('meta[property="og:price:currency"]') || meta('[itemprop="priceCurrency"]');
  var imgs = [];
  var addImg = function (x) {
    if (!x) return;
    if (Array.isArray(x)) { x.forEach(addImg); return; }
    if (typeof x === 'object') x = x.url || x.contentUrl || '';
    try { x = new URL(x, location.href).href; } catch (e) { return; }
    if (/^https?:/.test(x) && imgs.indexOf(x) < 0) imgs.push(x);
  };
  if (P) addImg(P.image);
  if (P && !P.image && P.hasVariant && P.hasVariant[0]) addImg(P.hasVariant[0].image);
  d.querySelectorAll('meta[property="og:image"], meta[property="og:image:secure_url"]').forEach(function (m) { addImg(m.getAttribute('content')); });
  var data = { name: String(name).slice(0, 200), brand: String(brand).slice(0, 80), price: price ? String(price) + ' ' + (cur || '') : '',
    url: location.href.split('#')[0], host: location.hostname, images: imgs.slice(0, 6) };
  var w = window.open(APP + '?add=' + encodeURIComponent(JSON.stringify(data)), 'paperdollcloset');
  if (!w) alert('Paper Doll Closet: please allow pop-ups for this site, then click again.');
}
const bookmarkletHref = () => {
  const app = location.origin + location.pathname;
  return 'javascript:' + encodeURIComponent(`(${grabProduct.toString()})(${JSON.stringify(app)});void 0`);
};

// guess the wishlist type from a product name (English + German shop words)
const TYPE_GUESSES = [
  ['balaclava', /balaclava|balaklava|sturmhaube|ski.?mas[kq]|kapuzenschal|schalmütze|hooded scarf|바라클라바/],
  ['lingerieset', /(bralette|\bbh\b|\bbra\b).*\bset\b|lingerie.?set|wäsche.?set|dessous.?set|\bset\b.*(bralette|\bbh\b|\bbra\b)/],
  ['perfume', /parfum|perfume|eau de|fragrance|duft/],
  ['bodymist', /body.?mist|body.?spray|körperspray/],
  ['bodycare', /lotion|body.?wash|duschgel|body.?butter|bodylotion|körper/],
  ['haircare', /shampoo|conditioner|hair.?oil|haaröl|spülung|haarmaske/],
  ['nailcare', /press.?on|nail ?(art|sticker|file|care)|nagelfeile/],
  ['nails', /nail|nagellack/],
  ['tools', /brush|pinsel|sponge|schwamm|curler|wimpernzange|tweezer/],
  ['lipmakeup', /lipstick|lip ?(tint|gloss|balm|oil|liner)|lippen/],
  ['eyemakeup', /mascara|eyeshadow|lidschatten|eyeliner|brow|augenbrauen|eye ?palette|wimpern/],
  ['facemakeup', /blush|rouge|foundation|concealer|cushion|powder|puder|bronzer|highlighter|primer/],
  ['skincare', /serum|cream|creme|moisturi|cleanser|toner|sunscreen|spf|essence|ampoule|mask/],
  ['beauty', /palette|makeup|make-up/],
  ['beanie', /beanie|strickmütze|\bmütze\b/],
  ['buckethat', /bucket/],
  ['cap', /\bcap\b|kappe|baseball/],
  ['hat', /beret|baskenmütze|\bhat\b|\bhut\b/],
  ['loungewear', /pyjama|pajama|schlafanzug|nightwear|nachthemd|lounge|homewear/],
  ['swimwear', /bikini|swimsuit|badeanzug|swimwear|bademode/],
  ['sportswear', /sports? bra|sport-bh|yoga|gym|training|activewear|sportswear/],
  ['coord', /co-?ord|zweiteiler|two.?piece|matching set|(knit|strick)\w*.?set\b/],
  ['playsuit', /playsuit|romper|kurzer overall|jumpsuit.*(kurz|short)|(kurz|short).*jumpsuit/],
  ['dress', /dress|kleid/],
  ['bodysuit', /bodysuit|\bbody\b/],
  ['bralette', /bralette|\bbh\b|\bbra\b|bustier/],
  ['briefs', /\bslip\b|briefs?\b|panty|panties|knickers|hipster|tanga|höschen|\bstring\b/],
  ['legwarmers', /leg.?warmer|stulpen/],
  ['tights', /tights|strumpfhose|feinstrumpf|nylons/],
  ['socks', /socks?\b|socken|strümpfe/],
  ['skort', /skort|hosenrock/],
  ['skirt', /skirt|\brock\b|minirock/],
  ['shorts', /shorts/],
  ['jeans', /jeans|denim (pants|trousers)/],
  ['leggings', /leggings/],
  ['trousers', /trousers|pants|\bhose\b|chino/],
  ['hoodie', /hoodie|sweatshirt|kapuzen/],
  ['shrug', /shrug|bolero/],
  ['cardigan', /cardigan|strickjacke/],
  ['vest', /\bvest\b|pullunder|weste|gilet/],
  ['blazer', /blazer/],
  ['cape', /\bcape\b|poncho/],
  ['coat', /coat|mantel|trench/],
  ['outer', /jacket|jacke|parka|bomber/],
  ['sweater', /sweater|jumper|pullover|knit|strick/],
  ['camisole', /camisole|\bcami\b|tank ?top|trägertop|spaghetti/],
  ['top', /t-?shirt|\btee\b|\btop\b|longsleeve/],
  ['blouse', /blouse|bluse|\bshirt\b|hemd/],
  ['wallet', /wallet|geldbörse|portemonnaie|card ?holder|kartenetui/],
  ['backpack', /backpack|rucksack/],
  ['clutch', /clutch|abendtasche/],
  ['crossbody', /crossbody|cross-body|umhängetasche|camera bag/],
  ['tote', /tote|shopper/],
  ['shoulderbag', /shoulder ?bag|schultertasche|hobo|baguette/],
  ['bag', /\bbag\b|tasche|handbag|purse|handtasche/],
  ['ankleboots', /ankle ?boots?|stiefelette|chelsea/],
  ['boots', /boots?\b|stiefel/],
  ['sneakers', /sneaker|trainers|turnschuh/],
  ['maryjanes', /mary.?jane|spangenschuh/],
  ['flats', /ballet|ballerina/],
  ['heels', /heels|pumps|slingback|high heel/],
  ['sandals', /sandal|sandale|mules?\b|pantolette/],
  ['slippers', /slipper|hausschuh/],
  ['shoes', /loafer|slipper|shoes?\b|schuh|halbschuh/],
  ['watch', /\bwatch\b|\buhr\b|armbanduhr/],
  ['earrings', /earrings?|ohrring|creolen|ear ?cuff/],
  ['necklace', /necklace|halskette|\bkette\b|pendant|anhänger|choker/],
  ['bracelet', /bracelet|armband|bangle/],
  ['ring', /\brings?\b/],
  ['jewelry', /jewel|schmuck/],
  ['hairacc', /hair.?clip|haarspange|haarklammer|scrunchie|haargummi|headband|haarreif|claw clip/],
  ['belt', /\bbelt\b|gürtel/],
  ['sunglasses', /sunglasses|sonnenbrille/],
  ['bagcharm', /charm|keyring|schlüsselanhänger|key ?chain/],
  ['scarf', /scarf|schal|tuch\b/],
  ['gloves', /gloves?|handschuh/],
];
const guessType = name => { const n = (name || '').toLowerCase(); const hit = TYPE_GUESSES.find(([, re]) => re.test(n)); return hit ? hit[0] : ''; };

// "Cotton blouse | ZARA Germany" → "Cotton blouse"; match the shop to one of your brands
const cleanName = n => {
  let t = String(n || '').split(/\s+[|–—]\s+|\s+-\s+(?=[^-]*$)/)[0].trim();
  if (t.length > 3 && t === t.toUpperCase()) t = t.charAt(0) + t.slice(1).toLowerCase();   // SHOUTY SHOP NAMES → Sentence case
  return t;
};
async function matchBrand(raw, host) {
  const brands = await db.all('brand');
  const flat = x => (x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const r = flat(raw), h = flat(host);
  const hit = brands.find(b => flat(b.name) && (r === flat(b.name) || r.startsWith(flat(b.name)))) ||
    brands.filter(b => flat(b.name).length > 2 && h.includes(flat(b.name))).sort((a, b) => flat(b.name).length - flat(a.name).length)[0];
  return hit ? hit.name : String(raw || '').replace(/\s+(germany|deutschland|de|official( site| store)?|online shop|shop)$/i, '').trim();
}

async function addFromShop(data) {
  const url = safeUrl(data.url);
  const existing = url && (await db.all('wish')).find(w => w.url === url);
  if (existing) { toast('Already on your wishlist'); return wishModal(existing); }
  const name = cleanName(data.name);
  wishModal({
    name, brand: await matchBrand(data.brand, data.host), price: formatPrice(data.price), url,
    type: guessType(name), color: '', status: 'thinking', note: '', imageUrl: '', photoId: '',
    photoIds: (data.images || []).map(safeUrl).filter(Boolean).slice(0, 6), seasons: [],
  });
}

async function shopButtonModal() {
  openModal({
    title: 'Save from any shop',
    body: `
      <p>Put this button in your browser's bookmarks bar once. Then, on any product page (Zara, ASOS, Cider…), click it and the <strong>Add item</strong> form opens here with the name, brand, price, link and photos filled in.</p>
      <div class="bm-wrap"><a class="btn bm-btn" id="bm" href="${esc(bookmarkletHref())}" draggable="true" title="Drag me to your bookmarks bar">🎀 Save to Paper Doll</a></div>
      <ol class="bm-steps">
        <li>Show the bookmarks bar: <strong>Ctrl + Shift + B</strong> (Mac: <strong>⌘ + Shift + B</strong>).</li>
        <li><strong>Drag</strong> the pink button above onto the bar.</li>
        <li>On a shop's product page, click <strong>🎀 Save to Paper Doll</strong>. Check the category and press Save.</li>
      </ol>
      <p class="hint">Browsers don't let bookmark buttons like this have their own icon, so the 🎀 in its name marks it instead. It reads the page in your own browser, nothing is sent anywhere else. Some shops hide the price or photos, so fill in whatever is missing. If nothing opens, allow pop-ups for that shop.</p>`,
  });
  $('#bm').onclick = e => { e.preventDefault(); toast('Drag it to your bookmarks bar instead of clicking'); };
}

async function wishModal(rec) {
  const isNew = !rec.id;
  const brands = sortBrands(await db.all('brand'));
  let photos = [...photosOf(rec)];   // current order; first = cover
  const added = [];                   // uploaded in this dialog (cleaned up if you cancel)
  let saved = false;
  let cur = 0;
  let noColor = !rec.color;
  let dupOk = false;
  const preview = async () => {
    const gal = $('#w-gallery');
    if (!gal) return;
    if (!photos.length) {
      const temp = { ...rec, photoIds: [], type: $('#w-type').value, color: noColor ? '' : $('#w-color').value };
      gal.innerHTML = `<div class="gal-track"><div class="gal-slide">${await wishImage(temp)}</div></div>`;
      wireFallbacks(gal);
      $('#w-thumbs').innerHTML = '';
      $('#w-clear').hidden = true;
      return;
    }
    cur = Math.min(cur, photos.length - 1);
    const urls = await Promise.all(photos.map(photoSrc));
    gal.innerHTML = `<div class="gal-track" id="w-track">${urls.map((u, i) => `<div class="gal-slide"><img src="${esc(u || '')}" alt="Photo ${i + 1} of ${urls.length}" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'hint',textContent:'This link didn’t load'}))"></div>`).join('')}</div>
      ${photos.length > 1 ? `<button type="button" class="gal-nav prev" aria-label="Previous photo">‹</button><button type="button" class="gal-nav next" aria-label="Next photo">›</button>
      <div class="gal-dots">${photos.map((_, i) => `<span class="${i === cur ? 'on' : ''}"></span>`).join('')}</div>` : ''}`;
    $('#w-thumbs').innerHTML = urls.map((u, i) => `<button type="button" class="gal-thumb ${i === cur ? 'on' : ''}" data-ti="${i}" aria-label="Show photo ${i + 1}"><img src="${esc(u || '')}" alt="" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">${i === 0 ? '<span class="cover-tag">Cover</span>' : ''}</button>`).join('');
    $('#w-clear').hidden = false;
    $('#w-cover').hidden = cur === 0;
    const track = $('#w-track');
    const go = i => { cur = (i + photos.length) % photos.length; track.scrollTo({ left: cur * track.clientWidth, behavior: 'smooth' }); mark(); };
    const mark = () => {
      $$('.gal-dots span', gal).forEach((d, i) => d.classList.toggle('on', i === cur));
      $$('.gal-thumb').forEach((t, i) => t.classList.toggle('on', i === cur));
      $('#w-cover').hidden = cur === 0;
    };
    requestAnimationFrame(() => { track.scrollLeft = cur * track.clientWidth; });
    let t; track.onscroll = () => { clearTimeout(t); t = setTimeout(() => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== cur) { cur = i; mark(); } }, 80); };
    if ($('.gal-nav.prev', gal)) { $('.gal-nav.prev', gal).onclick = () => go(cur - 1); $('.gal-nav.next', gal).onclick = () => go(cur + 1); }
    $$('[data-ti]').forEach(b => b.onclick = () => go(+b.dataset.ti));
  };
  openModal({
    title: isNew ? 'Add to wishlist' : 'Edit item',
    body: `
      <div class="gallery" id="w-gallery"></div>
      <div class="gal-thumbs" id="w-thumbs"></div>
      <div class="btn-row gal-actions">
        <button type="button" class="btn small ghost" id="w-upload">${ICON.plus} Add photos</button>
        <button type="button" class="btn small ghost" id="w-cover" hidden>Make cover</button>
        <button type="button" class="btn small ghost" id="w-clear" hidden>Remove this photo</button>
      </div>
      <p class="hint" style="margin:4px 0 12px">You can pick several photos at once (e.g. bra + briefs of a set) and mix them with image links. The first one is shown on the card. No photo? A little drawing is shown instead.</p>
      <div class="field"><label for="w-img">Add image link</label>
        <div class="link-add"><input type="url" id="w-img" placeholder="https:// (right-click an image → copy image address)"><button type="button" class="btn small" id="w-img-add">Add</button></div>
        <span class="hint">Paste several links at once (one per line or separated by spaces) to add them all.</span></div>
      <div class="field"><label for="w-name">Item</label><input type="text" id="w-name" value="${esc(rec.name)}"></div>
      <div class="field-row">
        <div class="field"><label for="w-brand">Brand</label><input type="text" id="w-brand" value="${esc(rec.brand)}" list="w-brands">
          <datalist id="w-brands">${brands.map(b => `<option value="${esc(b.name)}">`).join('')}</datalist></div>
        <div class="field"><label for="w-price">Price</label><input type="text" id="w-price" value="${esc(rec.price)}" placeholder="49,90 € or €49.90" inputmode="decimal"></div>
      </div>
      <div class="field"><label for="w-url">Link</label><input type="url" id="w-url" value="${esc(rec.url)}" placeholder="https://"></div>
      <div class="field-row">
        <div class="field"><label for="w-status">Status</label><select id="w-status">${STATUSES.map(([k, l]) => `<option value="${k}" ${rec.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="w-type">Category</label><select id="w-type" required><option value="" disabled ${rec.type ? '' : 'selected'}>Choose one…</option>${ITEM_CATEGORIES.map(([ck, cl]) => `<optgroup label="${cl}">${ITEM_TYPES.filter(t => t[2] === ck).map(([k, l]) => `<option value="${k}" ${rec.type === k ? 'selected' : ''}>${l}</option>`).join('')}</optgroup>`).join('')}</select></div>
      </div>
      <div class="field"><label for="w-color">Colour</label>
        <div class="color-input-row"><input type="color" id="w-color" value="${rec.color || '#BFD5EC'}"><span class="hint" id="w-fam"></span></div>
        <div class="quick-swatches"><button type="button" class="qs qs-none" id="w-nocolor" aria-label="No colour" title="No colour"></button>${QUICK_SWATCHES.map(c => `<button type="button" class="qs" data-qs="${c}" style="background:${c}" aria-label="Use colour ${c}"></button>`).join('')}</div>
        <span class="hint">Used for the colour filter and the little drawing. Tap ⊘ for no colour (perfume, body mist…).</span></div>
      <div class="field"><span class="label">Season</span>
        <div class="chips" id="w-seasons">${SEASONS.map(([k, l]) => `<button type="button" class="chip ${seasonsOf(rec).includes(k) ? 'on' : ''}" data-season="${k}" aria-pressed="${seasonsOf(rec).includes(k)}">${l}</button>`).join('')}</div>
        <span class="hint">Pick all that fit — all four = wear it all year.</span></div>
      <div class="field"><label for="w-note">Note</label><textarea id="w-note">${esc(rec.note)}</textarea></div>
      <p class="error" id="w-err" hidden></p>
      <div class="dup-warn" id="w-dup" hidden></div>`,
    foot: `${isNew ? '<span></span>' : '<button class="btn danger" id="w-del">Delete</button>'}
      <div class="btn-row">${safeUrl(rec.url) ? `<a class="btn ghost" href="${esc(safeUrl(rec.url))}" target="_blank" rel="noopener">${ICON.link} Open shop</a>` : ''}<button class="btn" id="w-save">Save</button></div>`,
  });
  const fam = () => {
    const f = !noColor && COLOR_FAMILIES.find(x => x[0] === colorFamily($('#w-color').value));
    $('#w-fam').textContent = noColor ? 'No colour' : (f ? f[1] : '');
    $('#w-color').classList.toggle('is-none', noColor);
    $('#w-nocolor').classList.toggle('on', noColor);
    $('#w-nocolor').setAttribute('aria-pressed', noColor);
  };
  fam();
  $('#w-color').addEventListener('input', () => { noColor = false; fam(); });
  $$('[data-qs]').forEach(b => b.onclick = () => { $('#w-color').value = b.dataset.qs; noColor = false; fam(); preview(); });
  $('#w-nocolor').onclick = () => { noColor = true; fam(); preview(); };
  $$('[data-season]').forEach(b => b.onclick = () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const resetDup = () => { dupOk = false; $('#w-dup').hidden = true; };   // changed a detail: check again on the next save
  ['w-type', 'w-brand', 'w-price', 'w-color'].forEach(id => $('#' + id).addEventListener('input', resetDup));
  $$('.quick-swatches .qs').forEach(b => b.addEventListener('click', resetDup));
  $('#w-price').addEventListener('blur', e => { e.target.value = formatPrice(e.target.value); });
  preview();
  ['w-type', 'w-color'].forEach(id => $('#' + id).addEventListener('change', preview));
  $('#w-type').addEventListener('change', () => { $('#w-type').classList.remove('invalid'); if ($('#w-err').textContent.startsWith('Choose')) $('#w-err').hidden = true; });
  const addLinks = () => {
    const links = $('#w-img').value.split(/\s+/).map(safeUrl).filter(Boolean);
    if (!links.length) return;
    const before = photos.length;
    links.forEach(u => { if (!photos.includes(u)) photos.push(u); });
    $('#w-img').value = '';
    if (photos.length > before) { cur = before; preview(); }
  };
  $('#w-img-add').onclick = addLinks;
  $('#w-img').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addLinks(); } });
  $('#w-img').addEventListener('paste', () => setTimeout(() => { if (/\s/.test($('#w-img').value.trim())) addLinks(); }));
  $('#w-upload').onclick = async () => {
    const files = await pickFile({ multiple: true });
    if (!files.length) return;
    const btn = $('#w-upload'); btn.disabled = true;
    for (const f of files) { const id = await savePhoto(f); added.push(id); photos.push(id); }
    btn.disabled = false;
    cur = photos.length - files.length;
    preview();
  };
  $('#w-clear').onclick = () => { photos.splice(cur, 1); preview(); };
  $('#w-cover').onclick = () => { const [p] = photos.splice(cur, 1); photos.unshift(p); cur = 0; preview(); };
  modal.addEventListener('close', async () => {
    if (saved) return;
    for (const id of added) await removePhoto(id);   // cancelled: drop the uploads from this dialog
  }, { once: true });
  $('#w-save').onclick = async () => {
    const name = $('#w-name').value.trim();
    if (!name) { const er = $('#w-err'); er.textContent = 'Give the item a name.'; er.hidden = false; return; }
    if (!$('#w-type').value) {
      const er = $('#w-err'); er.textContent = 'Choose a category first.'; er.hidden = false;
      $('#w-type').classList.add('invalid'); $('#w-type').focus(); return;
    }
    // same category, brand, price and colour already on the wishlist? ask once before saving a second copy (the name doesn't count)
    const norm = x => (x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const brandNow = $('#w-brand').value.trim();
    const typeNow = $('#w-type').value, priceNow = formatPrice($('#w-price').value), colorNow = noColor ? '' : $('#w-color').value.toLowerCase();
    const twin = !dupOk && (await db.all('wish')).find(w => w.id !== rec.id && w.type === typeNow && norm(w.brand) === norm(brandNow)
      && formatPrice(w.price || '') === priceNow && (w.color || '').toLowerCase() === colorNow);
    if (twin) {
      const box = $('#w-dup');
      box.innerHTML = `<p><strong>Already on your wishlist:</strong> “${esc(twin.name)}”${twin.brand ? ` from ${esc(twin.brand)}` : ''}${twin.price ? `, ${esc(twin.price)}` : ''}. Save another one anyway?</p>
        <div class="btn-row"><button type="button" class="btn small ghost" id="w-dup-open">Open the saved one</button><button type="button" class="btn small" id="w-dup-yes">Save anyway</button></div>`;
      box.hidden = false; box.scrollIntoView({ block: 'center', behavior: 'smooth' });
      $('#w-dup-yes').onclick = () => { dupOk = true; $('#w-save').click(); };
      $('#w-dup-open').onclick = async () => { for (const id of added) await removePhoto(id); saved = true; closeModal(); wishModal(twin); };
      return;
    }
    addLinks();   // a link typed but not yet added still counts
    for (const id of photosOf(rec)) if (!photos.includes(id)) await dropPhoto(id);
    for (const id of added) if (!photos.includes(id)) await removePhoto(id);
    saved = true;
    Object.assign(rec, {
      kind: 'wish', name, brand: $('#w-brand').value.trim(), price: formatPrice($('#w-price').value), url: safeUrl($('#w-url').value),
      status: $('#w-status').value, type: $('#w-type').value, color: noColor ? '' : $('#w-color').value, note: $('#w-note').value.trim(),
      imageUrl: '', photoIds: [...photos], photoId: photos.find(p => !isLink(p)) || '',
      seasons: $$('[data-season].on').map(b => b.dataset.season),
    });
    await db.put(rec); closeModal(); render();
  };
  if (!isNew) $('#w-del').onclick = async () => {
    if (!confirm('Delete this item?')) return;
    for (const id of new Set([...photosOf(rec), ...added])) await dropPhoto(id);
    saved = true;
    await db.del(rec.id); closeModal(); render();
  };
}

// =====================================================================
// MOODBOARD
// =====================================================================
async function viewMood(token) {
  const s = state.mood;
  const pins = (await db.all('pin')).reverse();
  if (stale(token)) return;
  const tags = ['All', ...new Set(pins.flatMap(p => p.tags || []))];
  if (!tags.includes(s.tag)) s.tag = 'All';
  const shown = s.tag === 'All' ? pins : pins.filter(p => (p.tags || []).includes(s.tag));
  const urls = await Promise.all(shown.map(async p => p.photoId ? db.blobUrl(p.photoId) : safeUrl(p.imageUrl)));
  if (stale(token)) return;

  main.innerHTML = `
    <div class="page-head">
      <div><span class="eyebrow">Inspiration</span><h1>Moodboard</h1>
      <p>Pin the looks you're dreaming of. Tag them so you can find the mood again.</p></div>
      <div class="btn-row"><button class="btn" id="add-pins">${ICON.plus} Add photos</button><button class="btn ghost" id="add-pin-link">Add from link</button></div>
    </div>
    ${tags.length > 1 ? `<div class="chips" style="margin-bottom:16px">${tags.map(t => `<button class="chip ${t === s.tag ? 'on' : ''}" data-ptag="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
    ${shown.length ? `<div class="mood-grid">${shown.map((p, i) => `
      <button class="mood-item" data-pin="${p.id}">
        ${urls[i] ? `<img src="${esc(urls[i])}" alt="${esc(p.note || 'Mood image')}" referrerpolicy="no-referrer" loading="lazy">` : ''}
        ${(p.tags || []).length ? `<span class="tags">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</span>` : ''}
      </button>`).join('')}</div>`
      : `<div class="empty">${itemSVG('accessory', '#DCD2F0')}<p>Your board is empty. Add screenshots from Pinterest, Instagram or your camera roll.</p></div>`}`;

  $$('[data-ptag]').forEach(b => b.onclick = () => { s.tag = b.dataset.ptag; render(); });
  $('#add-pins').onclick = async () => {
    const files = await pickFile({ multiple: true });
    if (!files.length) return;
    toast(`Adding ${files.length} photo${files.length > 1 ? 's' : ''}…`);
    for (const f of files) {
      const photoId = await savePhoto(f);
      await db.put({ kind: 'pin', photoId, imageUrl: '', tags: s.tag !== 'All' ? [s.tag] : [], note: '' });
    }
    render();
  };
  $('#add-pin-link').onclick = () => pinModal({ photoId: '', imageUrl: '', tags: s.tag !== 'All' ? [s.tag] : [], note: '' });
  $$('[data-pin]').forEach(b => b.onclick = () => pinModal(pins.find(p => p.id === b.dataset.pin)));
}

async function pinModal(rec) {
  const isNew = !rec.id;
  const src = rec.photoId ? await db.blobUrl(rec.photoId) : safeUrl(rec.imageUrl);
  openModal({
    title: isNew ? 'Pin from a link' : 'Pin',
    body: `
      ${src ? `<div class="lightbox" style="margin-bottom:14px"><img src="${esc(src)}" alt="" referrerpolicy="no-referrer"></div>` : ''}
      ${!rec.photoId ? `<div class="field"><label for="p-url">Image link</label><input type="url" id="p-url" value="${esc(rec.imageUrl)}" placeholder="https://"></div>` : ''}
      <div class="field"><label for="p-tags">Tags</label><input type="text" id="p-tags" value="${esc((rec.tags || []).join(', '))}" placeholder="Office, Cape, Makeup"><span class="hint">Separate with commas</span></div>
      <div class="field"><label for="p-note">Note</label><input type="text" id="p-note" value="${esc(rec.note)}" placeholder="What do you love about it?"></div>
      <p class="error" id="p-err" hidden></p>`,
    foot: `${isNew ? '<span></span>' : '<button class="btn danger" id="p-del">Delete</button>'}<button class="btn" id="p-save">Save</button>`,
  });
  $('#p-save').onclick = async () => {
    if (!rec.photoId) {
      const u = safeUrl($('#p-url').value);
      if (!u) { const er = $('#p-err'); er.textContent = 'Paste an image link that starts with https://'; er.hidden = false; return; }
      rec.imageUrl = u;
    }
    Object.assign(rec, { kind: 'pin', tags: $('#p-tags').value.split(',').map(t => t.trim()).filter(Boolean), note: $('#p-note').value.trim() });
    await db.put(rec); closeModal(); render();
  };
  if (!isNew) $('#p-del').onclick = async () => { if (!confirm('Remove this pin?')) return; await removePhoto(rec.photoId); await db.del(rec.id); closeModal(); render(); };
}

// =====================================================================
// FORMULAS
// =====================================================================
async function lookFace(lookId) {
  if (!lookId) return {};
  const look = await db.get(lookId);
  if (!look) return {};
  const out = {};
  for (const [k, id] of Object.entries(look.items || {})) {
    const m = await db.get(id);
    if (m) out[k] = m.hex;
  }
  return out;
}

async function viewFormulas(token) {
  const formulas = await db.all('formula');
  const name = await colorBook();
  const faces = await Promise.all(formulas.map(f => lookFace(f.lookId)));
  if (stale(token)) return;
  const pieceList = f => SLOTS.map(sl => f.outfit[sl.key]).map((pc, i) => pc && pc.type !== 'none'
    ? `<li>${esc(name(pc.color))} ${esc(optionLabel(SLOTS[i].key, pc.type).toLowerCase())}</li>` : '').join('');

  main.innerHTML = `
    <div class="page-head">
      <div><span class="eyebrow">Outfits</span><h1>Formulas</h1>
      <p>Dress the paper doll to save outfit formulas that always work. Colours come from your palette.</p></div>
      <button class="btn" id="add-formula">${ICON.plus} New formula</button>
    </div>
    ${formulas.length ? `<div class="grid grid-cards" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${formulas.map((f, i) => `
      <button class="card formula-card" data-formula="${f.id}">
        ${dollSVG(f.outfit, faces[i], { label: f.name })}
        <div><h3>${esc(f.name)}</h3>${f.occasion ? `<div style="margin-top:4px"><span class="pill lav">${esc(f.occasion)}</span></div>` : ''}
          <ul>${pieceList(f)}</ul>${f.note ? `<p class="hint">${esc(f.note)}</p>` : ''}</div>
      </button>`).join('')}</div>`
      : `<div class="empty"><div style="width:90px;margin:0 auto">${dollSVG(DEFAULT_OUTFIT)}</div><p>No formulas yet.</p></div>`}`;

  $('#add-formula').onclick = () => formulaModal({ name: '', occasion: '', note: '', lookId: '', outfit: JSON.parse(JSON.stringify(DEFAULT_OUTFIT)) });
  $$('[data-formula]').forEach(b => b.onclick = () => formulaModal(JSON.parse(JSON.stringify(formulas.find(f => f.id === b.dataset.formula)))));
}

async function formulaModal(rec) {
  const isNew = !rec.id;
  const [palette, looks, mkItems] = await Promise.all([db.all('color'), db.all('look'), db.all('makeup')]);
  const mkById = Object.fromEntries(mkItems.map(i => [i.id, i]));
  const lookDots = l => ['eye', 'blush', 'lip'].map(k => mkById[(l.items || {})[k]]).filter(Boolean)
    .map(m => `<span class="dot" style="background:${m.hex}"></span>`).join('');
  let lookId = looks.some(l => l.id === rec.lookId) ? rec.lookId : '';
  const choices = [...palette.filter(c => c.verdict !== 'avoid'), ...NEUTRALS]
    .filter((c, i, arr) => arr.findIndex(x => x.hex.toUpperCase() === c.hex.toUpperCase()) === i);
  const outfit = { ...JSON.parse(JSON.stringify(DEFAULT_OUTFIT)), ...rec.outfit };
  let face = await lookFace(rec.lookId);
  const occasions = ['Work', 'Weekend', 'Date', 'Travel', 'Interview'];

  openModal({
    title: isNew ? 'New formula' : 'Edit formula',
    wide: true,
    body: `
      <div class="builder">
        <div class="builder-doll">
          <div class="view-toggle" role="group" aria-label="Doll view">
            <button type="button" class="chip ${state.dollView !== '3d' ? 'on' : ''}" data-view="2d">2D</button>
            <button type="button" class="chip ${state.dollView === '3d' ? 'on' : ''}" data-view="3d">3D</button>
          </div>
          <div id="doll" ${state.dollView === '3d' ? 'hidden' : ''}>${dollSVG(outfit, face)}</div>
          <div id="doll3d" class="doll3d" ${state.dollView === '3d' ? '' : 'hidden'}></div>
          <div class="view-toggle" id="cam-toggle" ${state.dollView === '3d' ? '' : 'hidden'}>
            <button type="button" class="chip on" data-cam="body">Full body</button>
            <button type="button" class="chip" data-cam="face">Face close-up</button>
          </div>
          <p class="hint" id="doll3d-hint" style="text-align:center;margin:2px 0 0" ${state.dollView === '3d' ? '' : 'hidden'}>Drag to turn her around</p>
          <div class="look-picker">
            <div class="eyebrow" style="margin:10px 0 6px">Makeup look</div>
            <div class="chips">
              <button type="button" class="chip ${!lookId ? 'on' : ''}" data-lookpick="">None</button>
              ${looks.map(l => `<button type="button" class="chip ${lookId === l.id ? 'on' : ''}" data-lookpick="${l.id}">${lookDots(l)}${esc(l.name)}</button>`).join('')}
            </div>
            ${looks.length ? '' : '<p class="hint">Save looks in the Makeup tab to try them here.</p>'}
          </div>
        </div>
        <div>
          <div class="field-row">
            <div class="field"><label for="f-name">Name</label><input type="text" id="f-name" value="${esc(rec.name)}" placeholder="e.g. Rainy office day"></div>
            <div class="field"><label for="f-occ">Occasion</label><input type="text" id="f-occ" value="${esc(rec.occasion)}" list="f-occs"><datalist id="f-occs">${occasions.map(o => `<option value="${o}">`).join('')}</datalist></div>
          </div>
          ${SLOTS.map(sl => `
            <div class="slot">
              <div class="slot-head"><strong>${sl.label}</strong>
                <select data-slot-type="${sl.key}" aria-label="${sl.label}">${sl.options.map(([v, l]) => `<option value="${v}" ${outfit[sl.key].type === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
              <div class="mini-swatches" data-slot-colors="${sl.key}">
                ${choices.map(c => `<button type="button" style="background:${c.hex}" data-hex="${c.hex}" title="${esc(c.name)}" aria-label="${esc(c.name)}" class="${outfit[sl.key].color.toUpperCase() === c.hex.toUpperCase() ? 'on' : ''}"></button>`).join('')}
              </div>
            </div>`).join('')}
          <div class="field" style="margin-top:12px"><label for="f-note">Note</label><input type="text" id="f-note" value="${esc(rec.note)}"></div>
          <p class="error" id="f-err" hidden></p>
        </div>
      </div>`,
    foot: `${isNew ? '<span></span>' : '<div class="btn-row"><button class="btn danger" id="f-del">Delete</button><button class="btn ghost" id="f-dup">Duplicate</button></div>'}<button class="btn" id="f-save">Save formula</button>`,
  });
  let view3d = null;
  const redraw = () => {
    $('#doll').innerHTML = dollSVG(outfit, face);
    if (view3d) view3d.update(outfit, face);
  };
  const show3d = async on => {
    state.dollView = on ? '3d' : '2d';
    $$('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === state.dollView));
    $('#doll').hidden = on; $('#doll3d').hidden = !on; $('#doll3d-hint').hidden = !on; $('#cam-toggle').hidden = !on;
    if (on && !view3d) {
      $('#doll3d').innerHTML = '<p class="hint" style="padding:40px 0;text-align:center">Loading 3D…</p>';
      try {
        const { mount3D } = await import('./doll3d.js');
        if (!modal.open || $('#doll3d').hidden) return;
        view3d = mount3D($('#doll3d'), outfit, face);
      } catch (e) {
        $('#doll3d').innerHTML = '<p class="hint" style="padding:30px 10px;text-align:center">3D could not load. Check your connection and try again.</p>';
      }
    }
  };
  $$('[data-view]').forEach(b => b.onclick = () => show3d(b.dataset.view === '3d'));
  modal.addEventListener('close', () => { if (view3d) { view3d.dispose(); view3d = null; } }, { once: true });
  if (state.dollView === '3d') show3d(true);
  $$('[data-slot-type]').forEach(sel => sel.onchange = () => { outfit[sel.dataset.slotType].type = sel.value; redraw(); });
  $$('[data-slot-colors]').forEach(row => row.onclick = e => {
    const b = e.target.closest('button[data-hex]');
    if (!b) return;
    const key = row.dataset.slotColors;
    outfit[key].color = b.dataset.hex;
    if (outfit[key].type === 'none') {
      const first = SLOTS.find(s => s.key === key).options.find(o => o[0] !== 'none');
      outfit[key].type = first[0];
      $(`[data-slot-type="${key}"]`).value = first[0];
    }
    $$('button', row).forEach(x => x.classList.toggle('on', x === b));
    redraw();
  });
  $$('[data-lookpick]').forEach(b => b.onclick = async () => {
    lookId = b.dataset.lookpick;
    $$('[data-lookpick]').forEach(x => x.classList.toggle('on', x === b));
    face = await lookFace(lookId);
    redraw();
  });
  $$('[data-cam]').forEach(b => b.onclick = () => {
    $$('[data-cam]').forEach(x => x.classList.toggle('on', x === b));
    if (view3d) view3d.focus(b.dataset.cam);
  });
  const collect = () => ({ kind: 'formula', name: $('#f-name').value.trim(), occasion: $('#f-occ').value.trim(), lookId, note: $('#f-note').value.trim(), outfit });
  $('#f-save').onclick = async () => {
    const data = collect();
    if (!data.name) { const er = $('#f-err'); er.textContent = 'Give the formula a name.'; er.hidden = false; $('#f-name').focus(); return; }
    Object.assign(rec, data);
    await db.put(rec); closeModal(); render();
  };
  if (!isNew) {
    $('#f-del').onclick = async () => { if (!confirm('Delete this formula?')) return; await db.del(rec.id); closeModal(); render(); };
    $('#f-dup').onclick = async () => {
      const data = collect();
      await db.put({ ...data, name: (data.name || rec.name) + ' (copy)', outfit: JSON.parse(JSON.stringify(outfit)) });
      closeModal(); render(); toast('Duplicated');
    };
  }
}

// =====================================================================
// SETTINGS / BACKUP
// =====================================================================
async function settingsModal() {
  let usage = '';
  try {
    const est = await navigator.storage.estimate();
    usage = `Using about ${(est.usage / 1024 / 1024).toFixed(1)} MB on this device.`;
  } catch (e) { /* not supported */ }
  openModal({
    title: 'Backup & data',
    body: `
      <p>Everything you add, including photos, is saved <strong>only in this browser</strong>. Nothing is uploaded, so your selfies stay private even though the site is public.</p>
      <p>To move your closet between phone and laptop, download a backup on one and restore it on the other. Back up now and then so nothing gets lost if the browser data is cleared.</p>
      <p class="hint">${usage}</p>
      <div style="display:grid;gap:10px;margin-top:16px">
        <button class="btn" id="s-export">Download backup</button>
        <button class="btn ghost" id="s-import">Restore from backup</button>
        <button class="btn danger" id="s-reset">Reset to starter content</button>
      </div>`,
  });
  $('#s-export').onclick = async () => {
    const data = await db.exportAll();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `paper-doll-closet-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Backup downloaded');
  };
  $('#s-import').onclick = async () => {
    const [file] = await pickFile({ accept: 'application/json,.json' });
    if (!file) return;
    if (!confirm('Restoring replaces everything currently on this device. Continue?')) return;
    try {
      await db.importAll(JSON.parse(await file.text()));
      closeModal(); toast('Backup restored'); render();
    } catch (e) { alert(e.message || 'Could not read that file.'); }
  };
  $('#s-reset').onclick = async () => {
    if (!confirm('This deletes everything on this device, including your photos, and brings back the starter content. Download a backup first if you want to keep anything. Continue?')) return;
    await db.clearAll();
    await seed();
    closeModal(); toast('Reset done'); render();
  };
}

// =====================================================================
// BOOT
// =====================================================================
async function seed() {
  await db.putMany(seedRecords());
  await db.put({ id: 'meta', kind: 'meta', seeded: true, migrations: MIGRATIONS.map(m => m.id) });
}

// types that were split into finer ones (Dec 2026): sort existing items into the new type when the name makes it clear
MIGRATIONS.push({ id: 'split-types-dec26', run: async (db) => {
  // only from an old broad type into one of the new types split off from it, so your own choices stay
  const splits = {
    outer: ['coat'], trousers: ['jeans', 'leggings'], skirt: ['skort'], top: ['camisole', 'bodysuit'],
    shoes: ['flats', 'maryjanes', 'heels', 'boots', 'ankleboots', 'sneakers', 'sandals', 'slippers'],
    hat: ['beanie', 'cap', 'buckethat'], jewelry: ['earrings', 'necklace', 'bracelet', 'ring'],
    bag: ['shoulderbag', 'crossbody', 'tote', 'clutch', 'backpack', 'wallet'],
    beauty: ['lipmakeup', 'eyemakeup', 'facemakeup', 'tools'],
  };
  for (const w of await db.all('wish')) {
    const g = splits[w.type] && guessType(w.name);
    if (g && splits[w.type].includes(g)) { w.type = g; await db.put(w); }
  }
} });

async function migrate() {
  const meta = await db.get('meta');
  const done = new Set(meta.migrations || []);
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    await m.run(db);
    done.add(m.id);
  }
  meta.migrations = [...done];
  await db.put(meta);
}

async function boot() {
  $('#logo').innerHTML = LOGO;
  $('#tabs').innerHTML = TABS.map(([r, l]) => `<a class="tab" href="#${r}" data-route="${r}">${l}</a>`).join('');
  $('#settings').innerHTML = ICON.gear;
  $('#settings').onclick = settingsModal;
  try {
    if (!(await db.get('meta'))) await seed();
    await migrate();
    // keep every wishlist price in the same tidy format
    for (const w of await db.all('wish')) { const f = formatPrice(w.price); if (f !== (w.price || '')) { w.price = f; await db.put(w); } }
  } catch (e) {
    main.innerHTML = `<div class="empty"><p>This browser is blocking local storage (private mode?). Paper Doll Closet needs it to save your closet.</p></div>`;
    return;
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  window.addEventListener('hashchange', () => { closeModal(); render(); window.scrollTo(0, 0); });
  const incoming = new URLSearchParams(location.search).get('add');
  if (incoming) {
    history.replaceState(null, '', location.pathname + '#wishlist');
    await render();
    try { await addFromShop(JSON.parse(incoming)); } catch (e) { toast('Could not read that page'); }
    return void ('serviceWorker' in navigator && location.protocol === 'https:' && navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

boot();
