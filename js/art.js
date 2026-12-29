// All hand-drawn SVG art: paper doll + garments, makeup swatch shapes,
// the little face for makeup looks, and item silhouettes for the wishlist.

export function mix(hex, target, amt) {
  const a = parse(hex), b = parse(target);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * amt));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function parse(hex) {
  let h = (hex || '#999999').replace('#', '');
  if (h.length === 3) h = h.split('').map(x => x + x).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0);
}
export const darker = (hex, amt = 0.28) => mix(hex, '#1b1d2a', amt);
export const lighter = (hex, amt = 0.45) => mix(hex, '#ffffff', amt);
export function isLight(hex) {
  const [r, g, b] = parse(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 170;
}

const SKIN = '#F3DCCB';
const SKIN_LINE = '#DDBBA4';
const HAIR = '#2B2422';

export const NEUTRALS = [
  { name: 'Black', hex: '#1E1E24' },
  { name: 'Soft navy', hex: '#2F3A5A' },
  { name: 'Charcoal', hex: '#4A4D57' },
  { name: 'Grey', hex: '#A8ACB5' },
  { name: 'Light grey', hex: '#D6D8DD' },
  { name: 'Soft white', hex: '#F5F2EC' },
  { name: 'Cream', hex: '#EEE3CF' },
  { name: 'Taupe', hex: '#B5A698' },
];

export const SLOTS = [
  { key: 'outer', label: 'Outerwear', options: [['none', 'None'], ['cape', 'Cape jacket'], ['tweed', 'Cropped tweed jacket'], ['trapeze', 'Trapeze coat']] },
  { key: 'top', label: 'Top', options: [['none', 'None'], ['cardigan', 'Collar cardigan'], ['blouse', 'Collar blouse'], ['sweater', 'Knit sweater'], ['vest', 'Knit vest + shirt']] },
  { key: 'bottom', label: 'Bottom', options: [['skort', 'Mini skort'], ['pleated', 'Pleated skort'], ['wide', 'Wide trousers'], ['none', 'None']] },
  { key: 'legs', label: 'Legwear', options: [['sheer', 'Sheer tights'], ['opaque', 'Opaque tights'], ['socks', 'Knee socks'], ['none', 'Bare legs']] },
  { key: 'shoes', label: 'Shoes', options: [['loafers', 'Loafers'], ['maryjanes', 'Mary Janes'], ['boots', 'Long boots']] },
  { key: 'bag', label: 'Bag', options: [['none', 'None'], ['tophandle', 'Top-handle bag'], ['shoulder', 'Shoulder bag']] },
  { key: 'hat', label: 'Hat', options: [['none', 'None'], ['beret', 'Beret'], ['bucket', 'Fluffy bucket hat'], ['balaclava', 'Balaclava']] },
  { key: 'extra', label: 'Extras', options: [['none', 'None'], ['ribbon', 'Hair ribbon'], ['scarf', 'Scarf'], ['gloves', 'Gloves']] },
];

export const DEFAULT_OUTFIT = {
  outer: { type: 'none', color: '#1E1E24' },
  top: { type: 'cardigan', color: '#EEE3CF' },
  bottom: { type: 'skort', color: '#A8ACB5' },
  legs: { type: 'sheer', color: '#1E1E24' },
  shoes: { type: 'loafers', color: '#1E1E24' },
  bag: { type: 'none', color: '#EEE3CF' },
  hat: { type: 'none', color: '#A8ACB5' },
  extra: { type: 'none', color: '#BFD5EC' },
};

export function optionLabel(slotKey, type) {
  const slot = SLOTS.find(s => s.key === slotKey);
  const opt = slot && slot.options.find(o => o[0] === type);
  return opt ? opt[1] : type;
}

const p = (d, fill, stroke, extra = '') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round" ${extra}/>`;

function garment(piece) {
  const c = piece.color;
  return { c, s: darker(c), l: lighter(c, 0.4) };
}

// ---- Garment layers -------------------------------------------------------
const LEG_L = 'M85,214 C85,260 91,294 93,328 C94,354 96,376 96,392 L105,392 C105,376 106,354 107,328 C108,294 110,260 110,214 Z';
const LEG_R = 'M110,214 C110,260 112,294 113,328 C114,354 115,376 115,392 L124,392 C124,376 126,354 127,328 C129,294 135,260 135,214 Z';

function drawLegs(piece) {
  if (!piece || piece.type === 'none') return '';
  const { c, s } = garment(piece);
  const L = LEG_L;
  const R = LEG_R;
  if (piece.type === 'socks') {
    return p('M93,302 L107,302 C106,330 104,368 104,392 L97,392 C96,368 95,330 93,302 Z', c, s) +
      p('M113,302 L127,302 C125,330 124,368 123,392 L116,392 C116,368 115,330 113,302 Z', c, s) +
      `<path d="M93,308 L107,308 M113,308 L127,308" stroke="${s}" stroke-width="1"/>`;
  }
  const op = piece.type === 'sheer' ? 0.45 : 1;
  return `<g opacity="${op}">${p(L, c, 'none')}${p(R, c, 'none')}</g>`;
}

function drawShoes(piece) {
  const { c, s, l } = garment(piece);
  if (piece.type === 'boots') {
    return p('M91,288 L108,288 C107,330 106,370 106,392 Q109,398 108,406 L88,406 Q86,397 96,390 C95,370 94,330 91,288 Z', c, s) +
      p('M112,288 L129,288 C126,330 125,370 124,390 Q134,397 132,406 L112,406 Q111,398 114,392 C114,370 113,330 112,288 Z', c, s) +
      `<path d="M91,294 L108,294 M112,294 L129,294" stroke="${l}" stroke-width="1"/>`;
  }
  const L = 'M96,388 L105,388 Q109,397 108,405 L88,405 Q86,395 96,388 Z';
  const R = 'M115,388 L124,388 Q134,395 132,405 L112,405 Q111,397 115,388 Z';
  let out = p(L, c, s) + p(R, c, s);
  if (piece.type === 'loafers') {
    out += `<path d="M93,394 L106,394 M114,394 L127,394" stroke="${l}" stroke-width="1.4"/>`;
  } else {
    out += `<path d="M94,392 L106,392 M114,392 L126,392" stroke="${s}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<circle cx="104" cy="392" r="1.3" fill="${l}"/><circle cx="116" cy="392" r="1.3" fill="${l}"/>`;
  }
  return out;
}

function drawBottom(piece) {
  if (!piece || piece.type === 'none') return '';
  const { c, s } = garment(piece);
  if (piece.type === 'wide') {
    return p('M86,186 L134,186 L143,396 L114,396 L110,236 L106,396 L77,396 Z', c, s) +
      `<path d="M86,193 L134,193" stroke="${s}" stroke-width="1"/>`;
  }
  let out = p('M86,186 L134,186 L145,246 L75,246 Z', c, s) + `<path d="M86,193 L134,193" stroke="${s}" stroke-width="1"/>`;
  if (piece.type === 'pleated') {
    out += `<path d="M95,193 L88,246 M103,193 L100,246 M110,193 L110,246 M117,193 L120,246 M125,193 L132,246" stroke="${s}" stroke-width=".9" opacity=".8"/>`;
  }
  return out;
}

const TOP_BODY = 'M80,110 Q110,102 140,110 L138,199 Q110,204 82,199 Z';
const SLEEVE_L = 'M80,112 L70,116 L59,212 L74,214 L84,142 Z';
const SLEEVE_R = 'M140,112 L150,116 L161,212 L146,214 L136,142 Z';

function drawTop(piece, underCape = false) {
  if (!piece || piece.type === 'none' || underCape) return '';
  const { c, s, l } = garment(piece);
  if (piece.type === 'vest') {
    const shirt = '#F7F5F0', shirtS = '#D9D4CA';
    return (underCape ? '' : p(SLEEVE_L, shirt, shirtS) + p(SLEEVE_R, shirt, shirtS)) + p(TOP_BODY, shirt, shirtS) +
      p('M84,113 Q92,108 100,108 L110,142 L120,108 Q128,108 136,113 L137,199 Q110,204 83,199 Z', c, s) +
      `<path d="M85,192 L135,192" stroke="${s}" stroke-width="1"/>` +
      p('M100,104 L110,114 L104,122 L95,111 Z', shirt, shirtS) + p('M120,104 L110,114 L116,122 L125,111 Z', shirt, shirtS);
  }
  let out = (underCape ? '' : p(SLEEVE_L, c, s) + p(SLEEVE_R, c, s)) + p(TOP_BODY, c, s);
  if (!underCape) out += `<path d="M61,204 L75,206 M159,204 L145,206" stroke="${s}" stroke-width="1"/>`;
  if (piece.type === 'cardigan') {
    out += `<path d="M110,114 L110,200" stroke="${s}" stroke-width="1"/>` +
      [130, 148, 166, 184].map(y => `<circle cx="110" cy="${y}" r="1.8" fill="${s}"/>`).join('') +
      `<path d="M83,192 L137,192" stroke="${s}" stroke-width="1"/>` +
      p('M100,104 L110,114 L104,124 L94,112 Z', l, s) + p('M120,104 L110,114 L116,124 L126,112 Z', l, s);
  } else if (piece.type === 'blouse') {
    out += `<path d="M110,116 L110,198" stroke="${s}" stroke-width=".8"/>` +
      p('M100,103 L110,114 L102,126 L92,110 Z', '#FBFAF7', s) + p('M120,103 L110,114 L118,126 L128,110 Z', '#FBFAF7', s);
  } else if (piece.type === 'sweater') {
    out += `<path d="M99,106 Q110,116 121,106" fill="none" stroke="${s}" stroke-width="2.4"/>` +
      `<path d="M83,191 L137,191" stroke="${s}" stroke-width="1"/>` +
      `<path d="M88,192 L88,200 M96,192 L96,201 M104,192 L104,202 M112,192 L112,202 M120,192 L120,201 M128,192 L128,200" stroke="${s}" stroke-width=".7" opacity=".7"/>`;
  }
  return out;
}

function drawOuter(piece) {
  if (!piece || piece.type === 'none') return '';
  const { c, s, l } = garment(piece);
  if (piece.type === 'cape') {
    return p('M98,98 L122,98 L125,108 Q152,116 172,228 Q110,238 48,228 Q68,116 95,108 Z', c, s) +
      `<rect x="99" y="91" width="22" height="15" rx="3" fill="${c}" stroke="${s}" stroke-width="1.2"/>` +
      `<path d="M110,108 L110,232" stroke="${s}" stroke-width="1"/>` +
      [122, 148, 174, 200].map(y => `<circle cx="113.5" cy="${y}" r="2.4" fill="${darker(c, .5)}"/>`).join('') +
      `<rect x="78" y="194" width="19" height="6" rx="1.5" fill="${c}" stroke="${s}" stroke-width="1"/>` +
      `<rect x="123" y="194" width="19" height="6" rx="1.5" fill="${c}" stroke="${s}" stroke-width="1"/>`;
  }
  if (piece.type === 'tweed') {
    const trim = lighter(c, .6);
    let out = p('M80,112 L68,118 L57,212 L73,214 L84,146 Z', c, s) + p('M140,112 L152,118 L163,212 L147,214 L136,146 Z', c, s) +
      p('M78,110 Q92,104 100,106 Q110,116 120,106 Q128,104 142,110 L144,197 L76,197 Z', c, s);
    out += `<path d="M100,107 Q110,117 120,107 M110,116 L110,197 M77,196 L143,196 M58,206 L74,208 M162,206 L146,208" fill="none" stroke="${trim}" stroke-width="2"/>`;
    for (let i = 0; i < 26; i++) {
      const x = 82 + ((i * 37) % 58), y = 122 + ((i * 23) % 70);
      out += `<circle cx="${x}" cy="${y}" r=".9" fill="${l}"/>`;
    }
    out += [132, 156, 180].map(y => `<circle cx="104" cy="${y}" r="2" fill="#D9C27A"/><circle cx="116" cy="${y}" r="2" fill="#D9C27A"/>`).join('');
    return out;
  }
  // trapeze coat
  return p('M80,112 L68,118 L56,214 L72,216 L84,146 Z', c, s) + p('M140,112 L152,118 L164,214 L148,216 L136,146 Z', c, s) +
    p('M80,108 Q110,98 140,108 L157,260 Q110,268 63,260 Z', c, s) +
    p('M98,102 L110,116 L100,128 L88,110 Z', c, s) + p('M122,102 L110,116 L120,128 L132,110 Z', c, s) +
    [136, 162, 188].map(y => `<circle cx="102" cy="${y}" r="2.2" fill="${s}"/><circle cx="118" cy="${y}" r="2.2" fill="${s}"/>`).join('') +
    `<path d="M57,207 L72,209 M163,207 L148,209" stroke="${s}" stroke-width="1"/>`;
}

function drawBag(piece) {
  if (!piece || piece.type === 'none') return '';
  const { c, s, l } = garment(piece);
  if (piece.type === 'shoulder') {
    return `<path d="M138,112 L84,204" stroke="${s}" stroke-width="2"/>` +
      `<rect x="62" y="200" width="34" height="24" rx="7" fill="${c}" stroke="${s}" stroke-width="1.2"/>` +
      `<path d="M62,207 Q79,216 96,207" fill="none" stroke="${s}" stroke-width="1"/><circle cx="79" cy="211" r="1.6" fill="${l}"/>`;
  }
  return `<path d="M148,224 Q159,204 170,224" fill="none" stroke="${s}" stroke-width="2.4"/>` +
    `<rect x="140" y="222" width="38" height="28" rx="5" fill="${c}" stroke="${s}" stroke-width="1.2"/>` +
    `<path d="M140,231 L178,231" stroke="${s}" stroke-width="1"/><rect x="155" y="229" width="8" height="5" rx="1" fill="${l}" stroke="${s}" stroke-width=".8"/>`;
}

function drawHat(piece) {
  if (!piece || piece.type === 'none') return '';
  const { c, s, l } = garment(piece);
  if (piece.type === 'beret') {
    return `<ellipse cx="104" cy="38" rx="36" ry="12" transform="rotate(-9 104 38)" fill="${c}" stroke="${s}" stroke-width="1.2"/>` +
      `<path d="M78,44 Q106,52 134,38" fill="none" stroke="${s}" stroke-width="1"/><circle cx="101" cy="26" r="2.6" fill="${s}"/>`;
  }
  let out = p('M80,54 C80,16 140,16 140,54 Z', c, s) + p('M68,56 Q110,44 152,56 Q154,64 146,64 Q110,58 74,64 Q66,64 68,56 Z', c, s);
  out += `<path d="M84,50 Q110,44 136,50" fill="none" stroke="${l}" stroke-width="1.2"/>`;
  return out;
}

// Knitted hood around the face, down over the neck. Drawn in head space (0, 0 = middle of the head).
function drawBalaclava(piece) {
  const { c, s, l } = garment(piece);
  const hood = 'M0,-57 C32,-57 52,-36 52,-4 C52,18 45,32 36,42 C35,50 38,56 42,62 Q0,76 -42,62 C-38,56 -35,50 -36,42 C-45,32 -52,18 -52,-4 C-52,-36 -32,-57 0,-57 Z';
  const face = 'M0,-24 C-20,-24 -32,-10 -32,8 C-32,27 -18,40 0,40 C18,40 32,27 32,8 C32,-10 20,-24 0,-24 Z';
  return `<path d="${hood} ${face}" fill="${c}" fill-rule="evenodd" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M0,-56 L0,-31 M-15,-54 Q-13,-42 -11,-29 M15,-54 Q13,-42 11,-29 M-30,-46 Q-26,-36 -22,-24 M30,-46 Q26,-36 22,-24 M-43,-31 Q-37,-24 -31,-15 M43,-31 Q37,-24 31,-15" fill="none" stroke="${s}" stroke-width="1" stroke-linecap="round" opacity=".4"/>` +
    `<path d="M-24,48 L-27,64 M-12,50 L-13,67 M0,51 L0,68 M12,50 L13,67 M24,48 L27,64" fill="none" stroke="${s}" stroke-width="1" stroke-linecap="round" opacity=".45"/>` +
    `<ellipse cx="0" cy="8" rx="34.5" ry="34.5" fill="none" stroke="${s}" stroke-width="6.4"/><ellipse cx="0" cy="8" rx="34.5" ry="34.5" fill="none" stroke="${c}" stroke-width="4.4"/>` +
    `<ellipse cx="0" cy="8" rx="34.5" ry="34.5" fill="none" stroke="${l}" stroke-width="3" stroke-dasharray="1 3.2" opacity=".6"/>`;
}

function drawScarf(piece) {
  const { c, s } = garment(piece);
  return p('M95,99 Q110,112 125,99 L128,110 Q110,124 92,110 Z', c, s) + p('M112,112 L119,154 L108,154 L106,114 Z', c, s) +
    `<path d="M109,154 L109,158 M113,154 L113,158 M117,154 L117,158" stroke="${s}" stroke-width="1"/>`;
}

function drawRibbon(piece) {
  const { c, s } = garment(piece);
  return `<g transform="translate(136 44) rotate(12)">` +
    p('M0,0 L-14,-8 L-14,8 Z', c, s) + p('M0,0 L14,-8 L14,8 Z', c, s) +
    p('M-2,2 L-7,16 L-3,15 L0,3 Z', c, s) + p('M2,2 L7,16 L3,15 L0,3 Z', c, s) +
    `<circle cx="0" cy="0" r="3.4" fill="${c}" stroke="${s}" stroke-width="1.2"/></g>`;
}

// ---- The doll ------------------------------------------------------------

// Under-eye glitter: tiny sparkles along the lower lash line (always glitter, never matte).
function glitter(eye) {
  const L = [[-19, 15.2, .7], [-17, 16.6, .55], [-15.2, 15.6, .8], [-13.4, 17.2, .5], [-11.6, 16, .7], [-9.8, 15, .55], [-16.2, 18.2, .45], [-12.4, 18.6, .45], [-18.2, 17.4, .4], [-10.6, 17.4, .4]];
  const dots = [...L, ...L.map(([x, y, r]) => [-x, y, r])];
  const light = lighter(eye, .6);
  return dots.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 3 === 0 ? '#FFFFFF' : light}" opacity="${i % 3 === 0 ? .95 : .85}"/>`).join('') +
    [[-15.2, 15.6], [15.2, 15.6]].map(([x, y]) => `<path d="M${x},${y - 2.2} L${x + .45},${y - .45} L${x + 2.2},${y} L${x + .45},${y + .45} L${x},${y + 2.2} L${x - .45},${y + .45} L${x - 2.2},${y} L${x - .45},${y - .45} Z" fill="#FFFFFF" opacity=".95"/>`).join('');
}

// Round face and hair, centred on (0, 0).
function headInner({ eye, blush = '#EBA3B4', lip = '#D98A9A', brow = '#6E5549' } = {}) {
  const h = [];
  h.push(`<ellipse cx="0" cy="4" rx="35" ry="34" fill="${SKIN}" stroke="${SKIN_LINE}" stroke-width="1"/>`);
  if (eye) {
    const gid = 'dl' + (++gradCount);
    h.push(`<defs><linearGradient id="${gid}u" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${eye}" stop-opacity=".85"/><stop offset=".25" stop-color="${eye}" stop-opacity=".55"/><stop offset=".55" stop-color="${eye}" stop-opacity=".2"/><stop offset="1" stop-color="${eye}" stop-opacity="0"/></linearGradient>
      <linearGradient id="${gid}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${eye}" stop-opacity=".8"/><stop offset="1" stop-color="${eye}" stop-opacity="0"/></linearGradient></defs>
      <path d="M-24,12.5 Q-14,19 -4.5,11.5 Q-8,0 -14,0 Q-21,0.5 -24,12.5 Z M4.5,11.5 Q14,19 24,12.5 Q21,0.5 14,0 Q8,0 4.5,11.5 Z" fill="url(#${gid}u)"/>
      <path d="M-20,14 Q-14,17.5 -8,13.5 Q-13,21 -20,14 Z M8,13.5 Q14,17.5 20,14 Q13,21 8,13.5 Z" fill="${lighter(eye, .45)}" opacity=".55"/>
      ${glitter(eye)}`);
  }
  h.push(`<path d="M-21,12 q7,5.5 14,0 M7,12 q7,5.5 14,0" fill="none" stroke="${HAIR}" stroke-width="1.8" stroke-linecap="round"/>`);
  h.push(`<path d="M-21,12 l-3,-3 M21,12 l3,-3" stroke="${HAIR}" stroke-width="1.4" stroke-linecap="round"/>`);
  h.push(`<path d="M-23.5,1.6 Q-16,-1.2 -7.5,0.2 M7.5,0.2 Q16,-1.2 23.5,1.6" fill="none" stroke="${brow}" stroke-width="2.1" stroke-linecap="round" opacity=".9"/>`);
  h.push(`<ellipse cx="-22" cy="23" rx="7.5" ry="4.5" fill="${blush}" opacity=".55"/><ellipse cx="22" cy="23" rx="7.5" ry="4.5" fill="${blush}" opacity=".55"/>`);
  h.push(`<path d="M-5,29 Q0,27 5,29 Q0,33 -5,29 Z" fill="${lip}"/>`);
  // no bangs: centre part, forehead showing, hair sweeping down both sides
  h.push(`<path d="M-47,4 C-49,-42 -26,-53 0,-53 C26,-53 49,-42 47,4 C44,0 41,-4 37,-6 C31,-16 14,-23 1,-22 L0,-20 L-1,-22 C-14,-23 -31,-16 -37,-6 C-41,-4 -44,0 -47,4 Z" fill="${HAIR}"/>`);
  h.push(`<path d="M0,-51 L0,-22" stroke="${SKIN_LINE}" stroke-width="1" opacity=".7"/>`);
  h.push(`<path d="M-5,-46 C-16,-42 -28,-32 -38,-12 M5,-46 C16,-42 28,-32 38,-12 M-14,-50 C-26,-46 -37,-36 -43,-18 M14,-50 C26,-46 37,-36 43,-18" fill="none" stroke="${HAIR_LINE}" stroke-width="1.2" stroke-linecap="round"/>`);
  // face-framing locks: long, wavy, ending on the chest
  const lock = `<path d="M-46,-8 C-44,-18 -39,-12 -35,-4 C-32,12 -27,24 -33,40 C-41,56 -27,66 -33,82 C-35,90 -40,94 -45,99 C-48,91 -43,85 -45,77 C-49,63 -59,54 -51,40 C-44,26 -53,10 -46,-8 Z" fill="${HAIR}"/>
    <path d="M-40,2 C-36,16 -33,28 -41,42 C-49,56 -33,68 -40,88" fill="none" stroke="${HAIR_LINE}" stroke-width="1.5" stroke-linecap="round"/>`;
  h.push(lock + `<g transform="scale(-1 1)">${lock}</g>`);
  return h.join('');
}
const HAIR_LINE = '#58493F';
const backHair = (len = 118) => {
  const curtain = `<path d="M-45,-6 C-56,10 -40,26 -52,44 C-64,62 -42,78 -54,96 C-62,108 -52,${len - 2} -48,${len + 4} Q-42,${len - 2} -36,${len + 3} L-34,-6 Z" fill="${HAIR}"/>
    <path d="M-44,10 C-52,26 -38,40 -48,58 C-58,74 -40,88 -50,${len - 6}" fill="none" stroke="${HAIR_LINE}" stroke-width="1.5" stroke-linecap="round"/>`;
  return `<path d="M-45,-4 C-47,-42 -26,-52 0,-52 C26,-52 47,-42 45,-4 L45,30 L-45,30 Z" fill="${HAIR}"/>
    <path d="M-38,0 L38,0 L38,${len - 6} Q28,${len + 3} 19,${len - 4} Q10,${len + 3} 0,${len - 4} Q-10,${len + 3} -19,${len - 4} Q-28,${len + 3} -38,${len - 6} Z" fill="${HAIR}"/>
    ${curtain}<g transform="scale(-1 1)">${curtain}</g>`;
};

export function dollSVG(outfit = DEFAULT_OUTFIT, face = {}, opts = {}) {
  const o = { ...DEFAULT_OUTFIT, ...outfit };
  const extra = o.extra || { type: 'none' };
  const lip = face.lip || '#D98A9A';
  const blush = face.blush || '#EBA3B4';
  const eye = face.eye || null;
  const handColor = extra.type === 'gloves' ? extra.color : SKIN;
  const handStroke = extra.type === 'gloves' ? darker(extra.color) : SKIN_LINE;
  const hideHands = o.outer && o.outer.type === 'cape';

  // Doll proportions: a big round head on a short, soft body.
  // Clothes are drawn in "body space" and squashed into shape with one transform.
  const BODY = 'translate(110 142) scale(1.12 0.74) translate(-110 -100)';
  const HEAD = 'translate(110 104)';
  const HAT = 'translate(110 100) scale(1.27) translate(-110 -60)';

  const parts = [];
  // long hair behind everything
  parts.push(`<g transform="${HEAD}">${backHair(118)}</g>`);

  const body = [];
  if (!hideHands) body.push(`<path d="M80,118 L70,170 L65,214 M140,118 L150,170 L155,214" fill="none" stroke="${SKIN}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`);
  body.push(p(LEG_L, SKIN, SKIN_LINE));
  body.push(p(LEG_R, SKIN, SKIN_LINE));
  body.push(`<rect x="102" y="86" width="16" height="26" fill="${SKIN}"/>`);
  if (!hideHands) body.push(p('M81,110 Q110,103 139,110 L136,228 L84,228 Z', '#EDE8E0', '#D8D1C5'));
  body.push(drawLegs(o.legs));
  body.push(drawShoes(o.shoes));
  body.push(drawBottom(o.bottom));
  body.push(drawTop(o.top, hideHands));
  body.push(drawOuter(o.outer));
  if (extra.type === 'scarf') body.push(drawScarf(extra));
  body.push(drawBag(o.bag));
  if (!hideHands) body.push(`<ellipse cx="65" cy="220" rx="5.8" ry="8.8" fill="${handColor}" stroke="${handStroke}" stroke-width="1"/><ellipse cx="155" cy="220" rx="5.8" ry="8.8" fill="${handColor}" stroke="${handStroke}" stroke-width="1"/>`);
  parts.push(`<g transform="${BODY}">${body.join('')}</g>`);

  parts.push(`<g transform="${HEAD}">${headInner({ eye, blush, lip, brow: face.brow })}</g>`);

  const hatT = o.hat && o.hat.type === 'bucket' ? 'translate(110 88) scale(1.62 1.32) translate(-110 -54)' : HAT;
  if (o.hat && o.hat.type === 'balaclava') parts.push(`<g transform="${HEAD}">${drawBalaclava(o.hat)}</g>`);
  else parts.push(`<g transform="${hatT}">${drawHat(o.hat)}</g>`);
  if (extra.type === 'ribbon') parts.push(`<g transform="${HAT}">${drawRibbon(extra)}</g>`);

  const label = opts.label || 'Paper doll outfit preview';
  return `<svg viewBox="0 20 220 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">${parts.join('')}</svg>`;
}

// ---- Makeup shapes ------------------------------------------------------

export function makeupShape(category, hex) {
  const c = hex || '#cccccc', s = darker(c, .25), l = lighter(c, .5);
  const wrap = inner => `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  switch (category) {
    case 'lip':
      return wrap(`<rect x="22" y="34" width="16" height="20" rx="2" fill="#D7D3CC"/><path d="M23,34 L23,16 Q30,4 37,12 L37,34 Z" fill="${c}" stroke="${s}" stroke-width="1"/><rect x="20" y="32" width="20" height="4" rx="1" fill="#C3BDB3"/>`);
    case 'nail':
      return wrap(`<path d="M18,54 L18,22 Q18,6 30,6 Q42,6 42,22 L42,54 Z" fill="${c}" stroke="${s}" stroke-width="1"/><path d="M24,14 Q30,10 33,13" fill="none" stroke="${l}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`);
    case 'blush':
      return wrap(`<circle cx="30" cy="30" r="25" fill="#ECE7DF"/><circle cx="30" cy="30" r="20" fill="${c}"/><path d="M17,26 Q30,18 43,26" fill="none" stroke="${l}" stroke-width="2" opacity=".6"/>`);
    case 'base':
      return wrap(`<rect x="19" y="18" width="22" height="36" rx="6" fill="${c}" stroke="${s}" stroke-width="1"/><rect x="24" y="8" width="12" height="11" rx="2" fill="#C3BDB3"/>`);
    case 'brow':
      return wrap(`<rect x="27" y="10" width="6" height="44" rx="3" fill="#D7D3CC"/><path d="M27,12 L30,4 L33,12 Z" fill="${c}"/><path d="M10,40 Q30,26 50,36" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`);
    default: // eye
      return wrap(`<rect x="7" y="7" width="46" height="46" rx="10" fill="#ECE7DF"/><circle cx="30" cy="30" r="17" fill="${c}"/><circle cx="24" cy="24" r="4" fill="${l}" opacity=".7"/>`);
  }
}

let gradCount = 0;
export function faceSVG(look = {}) {
  const nail = look.nail || null;
  const cid = 'fc' + (++gradCount);
  const nails = nail ? [-24, -12, 0, 12, 24].map(x => `<path d="M${x - 4.5},78 L${x - 4.5},69 Q${x - 4.5},63 ${x},63 Q${x + 4.5},63 ${x + 4.5},69 L${x + 4.5},78 Z" fill="${nail}" stroke="${darker(nail, .2)}" stroke-width=".8"/>`).join('') : '';
  return `<svg viewBox="-58 -58 116 ${nail ? 138 : 116}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Makeup look preview">
    <defs><clipPath id="${cid}"><rect x="-60" y="-60" width="120" height="116" rx="14"/></clipPath></defs>
    <g clip-path="url(#${cid})">${backHair(118)}<rect x="-8" y="30" width="16" height="30" fill="${SKIN}"/>${headInner({ eye: look.eye, blush: look.blush, lip: look.lip, brow: look.brow })}</g>${nails}
  </svg>`;
}

// ---- Item silhouettes for wishlist placeholders ----------------------------

export const ITEM_CATEGORIES = [
  ['clothes', 'Clothes'], ['legwear', 'Tights & socks'], ['lingerie', 'Lingerie'], ['bags', 'Bags'], ['shoes', 'Shoes'], ['hats', 'Hats'], ['accessories', 'Accessories'], ['makeup', 'Beauty'], ['nails', 'Nails'],
];
// [key, label, category]
export const ITEM_TYPES = [
  // clothes
  ['dress', 'Dress', 'clothes'], ['playsuit', 'Playsuit', 'clothes'], ['coord', 'Set / co-ord', 'clothes'],
  ['top', 'T-shirt / top', 'clothes'], ['camisole', 'Camisole / tank top', 'clothes'], ['bodysuit', 'Bodysuit', 'clothes'], ['blouse', 'Shirt / blouse', 'clothes'],
  ['sweater', 'Sweater / jumper', 'clothes'], ['hoodie', 'Hoodie / sweatshirt', 'clothes'], ['cardigan', 'Cardigan', 'clothes'], ['shrug', 'Shrug / bolero', 'clothes'], ['vest', 'Knit vest', 'clothes'],
  ['blazer', 'Blazer', 'clothes'], ['outer', 'Jacket', 'clothes'], ['coat', 'Coat', 'clothes'], ['cape', 'Cape', 'clothes'],
  ['skirt', 'Skirt', 'clothes'], ['skort', 'Skort', 'clothes'], ['shorts', 'Shorts', 'clothes'],
  ['trousers', 'Trousers', 'clothes'], ['jeans', 'Jeans', 'clothes'], ['leggings', 'Leggings', 'clothes'],
  ['loungewear', 'Pyjamas / loungewear', 'clothes'], ['sportswear', 'Sportswear', 'clothes'], ['swimwear', 'Swimwear', 'clothes'],
  // tights & socks
  ['tights', 'Tights', 'legwear'], ['socks', 'Socks', 'legwear'], ['legwarmers', 'Leg warmers', 'legwear'],
  // lingerie
  ['bralette', 'Bralette / bra', 'lingerie'], ['lingerieset', 'Lingerie set', 'lingerie'], ['briefs', 'Briefs', 'lingerie'],
  // bags
  ['bag', 'Handbag / top handle', 'bags'], ['shoulderbag', 'Shoulder bag', 'bags'], ['crossbody', 'Crossbody bag', 'bags'], ['tote', 'Tote / shopper', 'bags'],
  ['clutch', 'Clutch', 'bags'], ['backpack', 'Backpack', 'bags'], ['wallet', 'Wallet / card holder', 'bags'],
  // shoes
  ['shoes', 'Loafers', 'shoes'], ['flats', 'Ballet flats', 'shoes'], ['maryjanes', 'Mary Janes', 'shoes'], ['heels', 'Heels / pumps', 'shoes'],
  ['boots', 'Knee-high boots', 'shoes'], ['ankleboots', 'Ankle boots', 'shoes'], ['sneakers', 'Sneakers', 'shoes'], ['sandals', 'Sandals', 'shoes'], ['slippers', 'Slippers', 'shoes'],
  // hats
  ['hat', 'Beret', 'hats'], ['beanie', 'Beanie', 'hats'], ['cap', 'Cap', 'hats'], ['buckethat', 'Bucket hat', 'hats'], ['balaclava', 'Balaclava', 'hats'],
  // accessories
  ['earrings', 'Earrings', 'accessories'], ['necklace', 'Necklace', 'accessories'], ['bracelet', 'Bracelet', 'accessories'], ['ring', 'Ring', 'accessories'], ['jewelry', 'Jewellery (other)', 'accessories'],
  ['watch', 'Watch', 'accessories'], ['hairacc', 'Hair accessory', 'accessories'], ['accessory', 'Ribbon / bow', 'accessories'],
  ['scarf', 'Scarf', 'accessories'], ['gloves', 'Gloves', 'accessories'], ['belt', 'Belt', 'accessories'], ['sunglasses', 'Sunglasses', 'accessories'], ['bagcharm', 'Bag charm / keyring', 'accessories'],
  // beauty
  ['lipmakeup', 'Lip makeup', 'makeup'], ['eyemakeup', 'Eye makeup', 'makeup'], ['facemakeup', 'Face makeup (base, blush)', 'makeup'], ['beauty', 'Makeup (other)', 'makeup'],
  ['tools', 'Brushes & tools', 'makeup'], ['skincare', 'Skincare', 'makeup'],
  ['perfume', 'Perfume', 'makeup'], ['bodymist', 'Body mist / spray', 'makeup'], ['bodycare', 'Body care (lotion, wash…)', 'makeup'], ['haircare', 'Hair care', 'makeup'],
  // nails
  ['nails', 'Nail polish', 'nails'], ['nailcare', 'Press-ons / nail care', 'nails'],
];
// always shown A–Z: categories by name, and types by name inside each category
const byLabel = (x, y) => x[1].localeCompare(y[1], 'en', { sensitivity: 'base' });
ITEM_CATEGORIES.sort(byLabel);
ITEM_TYPES.sort(byLabel);
export const categoryOf = type => (ITEM_TYPES.find(t => t[0] === type) || [, , 'accessories'])[2];

export function itemSVG(type, hex = '#BFD5EC') {
  const c = hex, s = darker(c), l = lighter(c, .4);
  const w = inner => `<svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  const P = d => `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/>`;
  switch (type) {
    case 'jeans':
      return w(P('M30,10 L70,10 L76,112 L56,112 L50,40 L44,112 L24,112 Z') +
        `<path d="M30,18 L70,18" stroke="${s}"/><path d="M50,18 L50,40" stroke="${s}"/>` +
        `<path d="M34,24 Q38,30 44,26 M66,24 Q62,30 56,26" fill="none" stroke="#E0B25C" stroke-width="1.2"/>` +
        `<path d="M28,40 L27,108 M72,40 L73,108" stroke="#E0B25C" stroke-width="1" stroke-dasharray="2 2"/>`);
    case 'leggings':
      return w(P('M34,10 L66,10 L64,112 L54,112 L50,40 L46,112 L36,112 Z') + `<path d="M34,16 L66,16" stroke="${s}" stroke-width="2"/>`);
    case 'coat':
      return w(P('M30,12 L42,8 L50,30 L58,8 L70,12 L84,40 L88,104 L76,104 L74,60 L74,114 L26,114 L26,60 L24,104 L12,104 L16,40 Z') +
        `<path d="M42,8 L50,30 L40,26 Z M58,8 L50,30 L60,26 Z" fill="${l}" stroke="${s}"/><path d="M50,30 L50,114" stroke="${s}"/>` +
        `<circle cx="44" cy="44" r="2" fill="${s}"/><circle cx="56" cy="44" r="2" fill="${s}"/><circle cx="44" cy="62" r="2" fill="${s}"/><circle cx="56" cy="62" r="2" fill="${s}"/>` +
        `<path d="M30,66 L74,66" stroke="${s}" opacity=".5"/>`);
    case 'camisole':
      return w(`<path d="M40,10 L42,30 M60,10 L58,30" stroke="${s}" stroke-width="1.6"/>` +
        P('M36,30 Q50,40 64,30 L70,100 L30,100 Z') + `<path d="M36,30 Q50,40 64,30" fill="none" stroke="${l}" stroke-width="3"/>`);
    case 'bodysuit':
      return w(P('M34,12 L42,10 Q50,18 58,10 L66,12 L80,28 L72,36 L68,32 L68,74 Q60,92 54,96 L46,96 Q40,92 32,74 L32,32 L28,36 L20,28 Z') +
        `<path d="M42,10 Q50,18 58,10" fill="none" stroke="${s}" stroke-width="2"/>`);
    case 'loungewear':
      return w(P('M34,8 L44,6 Q50,12 56,6 L66,8 L82,26 L74,34 L68,28 L68,52 L32,52 L32,28 L26,34 L18,26 Z') +
        P('M32,58 L68,58 L72,112 L54,112 L50,74 L46,112 L28,112 Z') +
        `<circle cx="42" cy="26" r="2" fill="${l}"/><circle cx="58" cy="40" r="2" fill="${l}"/><circle cx="40" cy="84" r="2" fill="${l}"/><circle cx="60" cy="98" r="2" fill="${l}"/>` +
        `<path d="M32,64 L68,64" stroke="${s}"/>`);
    case 'sportswear':
      return w(`<path d="M40,10 Q50,30 60,10" fill="none" stroke="${s}" stroke-width="1.6"/>` + P('M36,14 Q50,34 64,14 L68,52 L32,52 Z') +
        P('M34,60 L66,60 L64,112 L54,112 L50,76 L46,112 L36,112 Z') + `<path d="M36,62 L35,110 M64,62 L65,110" stroke="${l}" stroke-width="2"/>`);
    case 'swimwear':
      return w(P('M36,14 L42,14 Q50,40 58,14 L64,14 L66,56 Q60,82 54,88 L46,88 Q40,82 34,56 Z') +
        `<path d="M42,14 Q50,40 58,14" fill="none" stroke="${s}" stroke-width="1.6"/><path d="M36,50 Q50,46 64,50" fill="none" stroke="${l}" stroke-width="2.4"/>`);
    case 'skort':
      return w(P('M30,26 L70,26 L84,92 Q50,98 16,92 Z') + `<path d="M30,34 L70,34" stroke="${s}"/>` +
        `<path d="M40,34 L34,94 M50,34 L50,96 M60,34 L66,94" stroke="${s}" opacity=".35"/>` +
        `<path d="M44,96 L44,104 L56,104 L56,96" fill="none" stroke="${s}" stroke-dasharray="2 2"/>`);
    case 'legwarmers':
      return w(P('M26,20 L46,20 L44,100 L28,100 Z') + P('M54,20 L74,20 L72,100 L56,100 Z') +
        [30, 44, 58, 72, 86].map(y => `<path d="M27,${y} L45,${y} M55,${y} L73,${y}" stroke="${s}" opacity=".45"/>`).join(''));
    case 'shoulderbag':
      return w(`<path d="M30,56 Q30,18 50,18 Q70,18 70,56" fill="none" stroke="${s}" stroke-width="3"/>` +
        P('M20,56 Q20,50 26,50 L74,50 Q80,50 80,56 L78,96 Q78,102 72,102 L28,102 Q22,102 22,96 Z') + `<path d="M22,66 L78,66" stroke="${s}" opacity=".5"/>`);
    case 'crossbody':
      return w(`<path d="M16,10 L60,60" stroke="${s}" stroke-width="2.4"/><path d="M84,10 L66,60" stroke="${s}" stroke-width="2.4" opacity=".4"/>` +
        P('M28,58 L72,58 Q78,58 78,64 L76,96 Q76,100 72,100 L28,100 Q24,100 24,96 L22,64 Q22,58 28,58 Z') +
        `<path d="M22,64 Q50,82 78,64" fill="${l}" stroke="${s}"/><circle cx="50" cy="74" r="2.4" fill="${s}"/>`);
    case 'tote':
      return w(`<path d="M34,44 L34,22 Q34,14 42,14 Q50,14 50,22 L50,44 M50,44 L50,22 Q50,14 58,14 Q66,14 66,22 L66,44" fill="none" stroke="${s}" stroke-width="2.6"/>` +
        P('M16,42 L84,42 L78,108 L22,108 Z'));
    case 'clutch':
      return w(P('M14,44 L86,44 L86,86 Q86,90 82,90 L18,90 Q14,90 14,86 Z') + `<path d="M14,44 L50,70 L86,44" fill="${l}" stroke="${s}"/><circle cx="50" cy="70" r="3" fill="#D9C79F" stroke="${s}"/>`);
    case 'backpack':
      return w(`<path d="M38,22 Q38,10 50,10 Q62,10 62,22" fill="none" stroke="${s}" stroke-width="3"/>` +
        P('M24,32 Q24,22 34,22 L66,22 Q76,22 76,32 L76,104 Q76,110 70,110 L30,110 Q24,110 24,104 Z') +
        P('M32,64 L68,64 L68,98 L32,98 Z') + `<path d="M24,40 Q50,50 76,40" fill="none" stroke="${s}"/>`);
    case 'wallet':
      return w(P('M18,40 L82,40 Q86,40 86,44 L86,86 Q86,90 82,90 L18,90 Q14,90 14,86 L14,44 Q14,40 18,40 Z') +
        `<path d="M14,52 L86,52" stroke="${s}"/><path d="M60,58 L86,58 L86,74 L60,74 Q54,74 54,66 Q54,58 60,58 Z" fill="${l}" stroke="${s}"/><circle cx="64" cy="66" r="2.4" fill="${s}"/>`);
    case 'flats':
      return w(P('M12,74 Q12,62 26,62 L70,62 Q88,62 90,76 Q90,86 78,86 L22,86 Q12,86 12,74 Z') +
        `<path d="M40,62 Q56,74 70,62" fill="${l}" stroke="${s}"/><path d="M50,66 L46,62 M50,66 L54,62" stroke="${s}"/>`);
    case 'maryjanes':
      return w(P('M12,74 Q12,60 26,60 L70,60 Q88,60 90,76 Q90,86 78,86 L22,86 Q12,86 12,74 Z') +
        `<path d="M38,60 Q54,72 70,60" fill="${l}" stroke="${s}"/><path d="M36,62 L50,50 L58,52" fill="none" stroke="${s}" stroke-width="3"/><circle cx="56" cy="52" r="2.2" fill="#D9C79F" stroke="${s}"/>` +
        `<rect x="20" y="86" width="12" height="6" fill="${s}"/>`);
    case 'heels':
      return w(P('M12,72 Q14,62 26,62 L46,64 Q66,48 84,40 L88,42 L86,58 L80,90 L76,90 L74,64 Q62,76 52,84 L18,84 Q12,82 12,72 Z') +
        `<path d="M26,62 Q40,72 50,66" fill="none" stroke="${s}" opacity=".5"/>`);
    case 'boots':
      return w(P('M40,6 L70,6 L72,74 Q74,84 84,88 Q92,92 90,102 L88,106 L20,106 Q16,106 16,100 Q16,90 30,86 Q38,82 40,70 Z') +
        `<path d="M40,12 L70,12" stroke="${s}"/><path d="M66,16 L66,70" stroke="${s}" stroke-dasharray="2 2"/><rect x="18" y="104" width="14" height="6" fill="${s}"/>`);
    case 'ankleboots':
      return w(P('M36,40 L68,40 L70,76 Q72,84 82,88 Q92,92 90,102 L88,106 L20,106 Q16,106 16,100 Q16,90 30,86 Q36,82 36,72 Z') +
        `<path d="M36,46 L68,46" stroke="${s}"/><path d="M66,50 L66,78" stroke="${s}" stroke-dasharray="2 2"/><rect x="62" y="104" width="12" height="8" fill="${s}"/>`);
    case 'sneakers':
      return w(P('M10,84 Q10,66 24,62 L42,58 Q50,50 58,56 L74,66 Q90,70 90,82 L90,92 L10,92 Z') +
        `<path d="M10,86 L90,86" stroke="${s}"/><rect x="10" y="86" width="80" height="8" rx="3" fill="#fff" stroke="${s}"/>` +
        `<path d="M44,62 L52,70 M48,58 L56,66 M52,56 L60,64" stroke="${l}" stroke-width="2"/>`);
    case 'sandals':
      return w(`<path d="M12,86 L88,86 Q92,86 90,92 L88,96 L14,96 Q10,96 10,92 Z" fill="${c}" stroke="${s}" stroke-width="1.4"/>` +
        `<path d="M30,86 Q40,62 56,62 Q68,62 70,86" fill="none" stroke="${s}" stroke-width="4"/><path d="M58,86 Q70,70 82,86" fill="none" stroke="${s}" stroke-width="3"/>`);
    case 'slippers':
      return w(P('M12,80 Q12,66 30,66 L72,66 Q90,66 90,80 Q90,90 78,90 L24,90 Q12,90 12,80 Z') +
        `<path d="M48,66 Q48,52 66,52 Q86,54 88,74" fill="${l}" stroke="${s}" stroke-width="1.4"/>`);
    case 'beanie':
      return w(P('M16,74 Q16,30 50,30 Q84,30 84,74 Z') + P('M12,72 L88,72 L88,90 L12,90 Z') +
        `<circle cx="50" cy="24" r="9" fill="${l}" stroke="${s}"/>` + [22, 34, 46, 58, 70, 82].map(x => `<path d="M${x},74 L${x},88" stroke="${s}" opacity=".45"/>`).join(''));
    case 'cap':
      return w(P('M20,72 Q20,36 52,36 Q80,36 80,72 Z') + P('M60,66 Q84,62 96,74 L64,76 Z') + `<circle cx="50" cy="36" r="3" fill="${s}"/><path d="M50,38 L50,72" stroke="${s}" opacity=".4"/>`);
    case 'balaclava':
      return w(`<path d="M50,12 C76,12 88,32 88,54 C88,72 80,82 76,88 C75,96 80,102 84,108 Q50,118 16,108 C20,102 25,96 24,88 C20,82 12,72 12,54 C12,32 24,12 50,12 Z M50,34 C36,34 28,44 28,56 C28,70 38,79 50,79 C62,79 72,70 72,56 C72,44 64,34 50,34 Z" fill="${c}" fill-rule="evenodd" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/>` +
        `<path d="M50,28 C33,28 22,41 22,56 C22,73 34,85 50,85 C66,85 78,73 78,56 C78,41 67,28 50,28 Z" fill="none" stroke="${s}" opacity=".6"/>` +
        [30, 40, 50, 60, 70].map(x => `<path d="M${x},92 L${50 + (x - 50) * 1.15},110" stroke="${s}" opacity=".45"/>`).join(''));
    case 'buckethat':
      return w(P('M30,40 Q30,30 50,30 Q70,30 70,40 L74,70 L26,70 Z') + P('M10,78 Q20,66 26,66 L74,66 Q80,66 90,78 Q50,86 10,78 Z'));
    case 'earrings':
      return w(`<path d="M34,28 L34,40 M66,28 L66,40" stroke="#C9A961" stroke-width="2"/><circle cx="34" cy="24" r="4" fill="none" stroke="#C9A961" stroke-width="2"/><circle cx="66" cy="24" r="4" fill="none" stroke="#C9A961" stroke-width="2"/>` +
        `<path d="M34,40 Q22,56 34,72 Q46,56 34,40 Z M66,40 Q54,56 66,72 Q78,56 66,40 Z" fill="${c}" stroke="${s}" stroke-width="1.4"/>`);
    case 'necklace':
      return w(`<path d="M18,14 Q20,64 50,72 Q80,64 82,14" fill="none" stroke="#C9A961" stroke-width="2"/>` +
        `<path d="M50,72 L42,84 L50,100 L58,84 Z" fill="${c}" stroke="${s}" stroke-width="1.4"/>`);
    case 'bracelet':
      return w(`<ellipse cx="50" cy="64" rx="34" ry="22" fill="none" stroke="#C9A961" stroke-width="3"/>` +
        [0, 1, 2, 3, 4].map(i => `<circle cx="${26 + i * 12}" cy="${82 + (i === 0 || i === 4 ? -6 : 0)}" r="4" fill="${c}" stroke="${s}"/>`).join(''));
    case 'ring':
      return w(`<ellipse cx="50" cy="76" rx="24" ry="22" fill="none" stroke="#C9A961" stroke-width="5"/>` +
        `<path d="M40,52 L50,38 L60,52 L50,58 Z" fill="${c}" stroke="${s}" stroke-width="1.4"/>`);
    case 'belt':
      return w(`<path d="M6,58 L94,58 L94,72 L6,72 Z" fill="${c}" stroke="${s}" stroke-width="1.4"/>` +
        `<rect x="34" y="52" width="22" height="26" rx="3" fill="none" stroke="#C9A961" stroke-width="3"/><path d="M45,58 L45,72" stroke="#C9A961" stroke-width="2"/>` +
        [66, 74, 82].map(x => `<circle cx="${x}" cy="65" r="1.6" fill="${s}"/>`).join(''));
    case 'sunglasses':
      return w(`<path d="M8,48 L92,48" stroke="${s}" stroke-width="2.4"/>` +
        `<path d="M14,48 L44,48 Q46,72 30,74 Q14,74 14,56 Z M56,48 L86,48 L86,56 Q86,74 70,74 Q54,72 56,48 Z" fill="${c}" stroke="${s}" stroke-width="1.6"/>` +
        `<path d="M44,50 Q50,44 56,50" fill="none" stroke="${s}" stroke-width="2"/><path d="M20,54 L26,54 M62,54 L68,54" stroke="#fff" stroke-width="2" opacity=".6"/>`);
    case 'bagcharm':
      return w(`<circle cx="50" cy="20" r="9" fill="none" stroke="#C9A961" stroke-width="3"/><path d="M50,29 L50,44" stroke="#C9A961" stroke-width="2" stroke-dasharray="3 2"/>` +
        `<path d="M50,58 Q38,44 30,52 Q22,60 30,70 L50,90 L70,70 Q78,60 70,52 Q62,44 50,58 Z" fill="${c}" stroke="${s}" stroke-width="1.4"/>`);
    case 'lipmakeup':
      return w(`<rect x="38" y="62" width="24" height="46" rx="3" fill="#E5DED3" stroke="#B9B1A5"/><rect x="40" y="52" width="20" height="12" rx="2" fill="#C9A961"/>` +
        `<path d="M42,52 L42,26 Q42,18 58,14 L58,52 Z" fill="${c}" stroke="${s}" stroke-width="1.2"/>`);
    case 'eyemakeup':
      return w(`<rect x="10" y="34" width="80" height="52" rx="6" fill="#2F2B2B"/>` +
        [0, 1, 2, 3].map(i => `<rect x="${17 + i * 18}" y="42" width="14" height="14" rx="3" fill="${i % 2 ? l : c}"/><rect x="${17 + i * 18}" y="62" width="14" height="14" rx="3" fill="${i % 2 ? c : s}"/>`).join(''));
    case 'facemakeup':
      return w(`<ellipse cx="50" cy="66" rx="38" ry="28" fill="#E5DED3" stroke="#B9B1A5"/><ellipse cx="50" cy="62" rx="30" ry="20" fill="${c}" stroke="${s}"/>` +
        `<path d="M32,58 Q42,52 52,58 M48,66 Q58,60 68,66" fill="none" stroke="#fff" stroke-width="1.6" opacity=".5"/>`);
    case 'tools':
      return w(`<path d="M30,108 L36,46 L44,46 L44,108 Z" fill="#E5DED3" stroke="#B9B1A5"/><rect x="34" y="38" width="12" height="10" fill="#C9A961"/><path d="M34,38 Q32,16 40,8 Q48,16 46,38 Z" fill="${c}" stroke="${s}"/>` +
        `<path d="M60,108 L62,56 L70,56 L70,108 Z" fill="#E5DED3" stroke="#B9B1A5"/><rect x="60" y="48" width="12" height="9" fill="#C9A961"/><path d="M60,48 Q58,30 66,24 Q74,30 72,48 Z" fill="${l}" stroke="${s}"/>`);
    case 'nailcare':
      return w([0, 1, 2, 3, 4].map(i => `<path d="M${16 + i * 15},${70 - (i === 2 ? 10 : i % 2 ? 6 : 0)} q0,-22 6,-22 q6,0 6,22 q0,10 -6,10 q-6,0 -6,-10 Z" fill="${c}" stroke="${s}" stroke-width="1.2"/>`).join('') +
        `<rect x="12" y="86" width="76" height="16" rx="4" fill="#E5DED3" stroke="#B9B1A5"/>`);
    case 'dress':
      return w(P('M38,12 L44,12 Q50,20 56,12 L62,12 L66,22 L74,28 L66,40 L64,52 Q76,80 86,106 Q50,114 14,106 Q24,80 36,52 L34,40 L26,28 L34,22 Z') +
        `<path d="M35,52 Q50,56 65,52" fill="none" stroke="${s}"/><path d="M44,12 Q50,20 56,12" fill="${l}" stroke="${s}"/>` +
        `<path d="M42,58 Q38,84 30,106 M58,58 Q62,84 70,106" fill="none" stroke="${s}" opacity=".45"/>`);
    case 'playsuit':
      return w(P('M38,10 L44,10 L44,18 Q50,24 56,18 L56,10 L62,10 L64,24 Q70,28 70,38 L68,58 L78,92 L54,94 L50,74 L46,94 L22,92 L32,58 L30,38 Q30,28 36,24 Z') +
        `<path d="M31,56 L69,56" stroke="${s}" stroke-width="2.4"/><path d="M50,26 L50,56" stroke="${s}" opacity=".5"/>` +
        `<path d="M44,18 Q50,24 56,18" fill="${l}" stroke="${s}"/><circle cx="50" cy="34" r="1.8" fill="${s}"/><circle cx="50" cy="44" r="1.8" fill="${s}"/>`);
    case 'coord':
      return w(P('M34,8 L44,6 Q50,12 56,6 L66,8 L80,20 L74,30 L68,26 L68,50 L32,50 L32,26 L26,30 L20,20 Z') +
        `<path d="M44,6 Q50,12 56,6" fill="none" stroke="${s}" stroke-width="2"/>` +
        P('M32,60 L68,60 L78,108 Q50,114 22,108 Z') + `<path d="M32,66 L68,66" stroke="${s}"/>` +
        `<path d="M42,66 L38,108 M50,66 L50,111 M58,66 L62,108" stroke="${s}" opacity=".35"/>`);
    case 'top':
      return w(P('M32,18 L42,14 Q50,22 58,14 L68,18 L86,34 L78,46 L70,40 L70,100 L30,100 L30,40 L22,46 L14,34 Z') +
        `<path d="M42,14 Q50,22 58,14" fill="none" stroke="${s}" stroke-width="2.2"/>`);
    case 'sweater':
      return w(P('M30,18 L42,14 Q50,22 58,14 L70,18 L86,40 L90,92 L80,94 L74,48 L72,100 L28,100 L26,48 L20,94 L10,92 L14,40 Z') +
        `<path d="M42,14 Q50,22 58,14" fill="none" stroke="${s}" stroke-width="3"/><path d="M28,94 L72,94" stroke="${s}" stroke-dasharray="2 2"/>` +
        `<path d="M11,88 L20,89 M80,89 L89,88" stroke="${s}" stroke-dasharray="2 2"/>`);
    case 'hoodie':
      return w(P('M30,22 Q34,6 50,6 Q66,6 70,22 L86,40 L90,92 L80,94 L74,50 L72,100 L28,100 L26,50 L20,94 L10,92 L14,40 Z') +
        `<path d="M36,22 Q38,12 50,12 Q62,12 64,22 Q58,30 50,30 Q42,30 36,22 Z" fill="${l}" stroke="${s}"/>` +
        `<path d="M46,30 L45,46 M54,30 L55,46" stroke="${s}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M36,72 L64,72 L68,90 L32,90 Z" fill="none" stroke="${s}"/><path d="M28,94 L72,94" stroke="${s}" stroke-dasharray="2 2"/>`);
    case 'shrug':
      return w(P('M26,30 Q38,22 44,24 Q50,40 56,24 Q62,22 74,30 L90,52 L94,96 L84,98 L76,58 Q70,62 66,58 Q60,52 50,52 Q40,52 34,58 Q30,62 24,58 L16,98 L6,96 L10,52 Z') +
        `<path d="M44,24 Q50,40 56,24" fill="none" stroke="${s}" stroke-width="2.2"/><path d="M34,58 Q50,48 66,58" fill="none" stroke="${s}" stroke-width="2.4"/>` +
        `<path d="M8,90 L17,92 M83,92 L92,90" stroke="${s}" stroke-dasharray="2 2"/><circle cx="50" cy="47" r="2.2" fill="${l}" stroke="${s}" stroke-width=".8"/>`);
    case 'vest':
      return w(P('M34,14 L42,14 L50,40 L58,14 L66,14 Q68,30 78,38 L78,100 L22,100 L22,38 Q32,30 34,14 Z') +
        `<path d="M42,14 L50,40 L58,14" fill="none" stroke="${s}" stroke-width="2.4"/><path d="M22,94 L78,94" stroke="${s}" stroke-dasharray="2 2"/>` +
        `<path d="M38,56 L50,68 L62,56 L50,80 Z" fill="none" stroke="${s}" opacity=".5"/>`);
    case 'blazer':
      return w(P('M28,16 L42,12 L50,48 L58,12 L72,16 L88,100 L74,102 L72,62 L72,106 L28,106 L28,62 L26,102 L12,100 Z') +
        `<path d="M42,12 L50,48 L38,40 L40,28 L34,24 Z M58,12 L50,48 L62,40 L60,28 L66,24 Z" fill="${l}" stroke="${s}"/>` +
        `<path d="M50,48 L50,106" stroke="${s}"/><circle cx="54" cy="64" r="2" fill="${s}"/><circle cx="54" cy="80" r="2" fill="${s}"/>` +
        `<path d="M32,84 L44,84 M56,84 L68,84" stroke="${s}"/>`);
    case 'shorts':
      return w(P('M26,30 L74,30 L82,86 L56,88 L50,56 L44,88 L18,86 Z') + `<path d="M26,38 L74,38" stroke="${s}"/><path d="M50,38 L50,56" stroke="${s}"/>`);
    case 'socks':
      return w(P('M30,14 L50,14 L50,70 Q50,76 56,80 L80,92 Q88,98 82,106 Q78,110 70,108 L36,96 Q28,92 30,82 Z') +
        `<path d="M30,26 L50,26 M30,32 L50,32" stroke="${s}"/><path d="M30,14 L50,14 L50,22 L30,22 Z" fill="${l}" stroke="${s}"/>` +
        `<circle cx="40" cy="50" r="2.4" fill="${l}"/><circle cx="40" cy="64" r="2.4" fill="${l}"/>`);
    case 'cardigan':
      return w(P('M30,18 L42,14 Q50,24 58,14 L70,18 L88,40 L80,50 L72,40 L72,104 L28,104 L28,40 L20,50 L12,40 Z') +
        `<path d="M50,24 L50,104" stroke="${s}"/>` + [40, 56, 72, 88].map(y => `<circle cx="50" cy="${y}" r="2" fill="${s}"/>`).join('') +
        `<path d="M42,14 L50,24 L44,32 L36,20 Z M58,14 L50,24 L56,32 L64,20 Z" fill="${l}" stroke="${s}"/>`);
    case 'blouse':
      return w(P('M30,18 L42,14 L50,22 L58,14 L70,18 L90,44 L80,52 L72,42 L72,104 L28,104 L28,42 L20,52 L10,44 Z') +
        `<path d="M42,14 L50,22 L44,32 L35,18 Z M58,14 L50,22 L56,32 L65,18 Z" fill="#fff" stroke="${s}"/><path d="M50,24 L50,104" stroke="${s}"/>`);
    case 'outer':
      return w(P('M28,16 L42,12 L50,30 L58,12 L72,16 L90,100 L74,102 L72,60 L72,108 L28,108 L28,60 L26,102 L10,100 Z') +
        `<path d="M42,12 L50,30 L40,44 L34,20 Z M58,12 L50,30 L60,44 L66,20 Z" fill="${l}" stroke="${s}"/>` +
        [58, 74, 90].map(y => `<circle cx="44" cy="${y}" r="2" fill="${s}"/><circle cx="56" cy="${y}" r="2" fill="${s}"/>`).join(''));
    case 'cape':
      return w(P('M42,16 L58,16 L60,26 Q84,34 94,98 Q50,108 6,98 Q16,34 40,26 Z') +
        `<rect x="41" y="10" width="18" height="14" rx="3" fill="${c}" stroke="${s}"/><path d="M50,26 L50,104" stroke="${s}"/>` +
        [40, 58, 76].map(y => `<circle cx="53" cy="${y}" r="2.4" fill="${s}"/>`).join(''));
    case 'skirt':
      return w(P('M30,24 L70,24 L84,92 L16,92 Z') + `<path d="M30,32 L70,32" stroke="${s}"/><path d="M42,32 L36,92 M50,32 L50,92 M58,32 L64,92" stroke="${s}" opacity=".6"/>`);
    case 'trousers':
      return w(P('M30,12 L70,12 L80,110 L56,110 L50,46 L44,110 L20,110 Z') + `<path d="M30,20 L70,20" stroke="${s}"/>`);
    case 'bag':
      return w(`<path d="M34,46 Q50,14 66,46" fill="none" stroke="${s}" stroke-width="4"/>` + P('M18,46 L82,46 L86,96 Q86,100 82,100 L18,100 Q14,100 14,96 Z') +
        `<path d="M16,60 L84,60" stroke="${s}"/><rect x="44" y="56" width="12" height="9" rx="2" fill="${l}" stroke="${s}"/>`);
    case 'shoes':
      return w(P('M16,70 L44,70 Q60,72 62,86 L62,92 L14,92 Q10,80 16,70 Z') + P('M46,48 L74,48 Q90,50 92,64 L92,70 L44,70 Q40,58 46,48 Z') +
        `<path d="M20,78 L44,78 M50,56 L74,56" stroke="${s}" stroke-width="2.4" stroke-linecap="round"/>`);
    case 'hat':
      return w(`<ellipse cx="50" cy="62" rx="40" ry="14" fill="${c}" stroke="${s}" stroke-width="1.4"/><path d="M16,62 Q50,76 84,58" fill="none" stroke="${s}"/><circle cx="48" cy="46" r="3" fill="${s}"/>`);
    case 'bralette':
      return w(bra(c, s, l, 26));
    case 'briefs':
      return w(briefs(c, s, l, 40));
    case 'lingerieset':
      return w(bra(c, s, l, 8) + briefs(c, s, l, 62));
    case 'tights':
      return w(`<path d="M32,12 L68,12 L68,30 L62,108 L52,108 L50,42 L48,108 L38,108 L32,30 Z" fill="${c}" opacity=".85" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/><path d="M32,18 L68,18" stroke="${s}"/>`);
    case 'watch':
      return w(`<path d="M40,8 L60,8 L58,34 L42,34 Z M42,86 L58,86 L60,112 L40,112 Z" fill="${c}" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/>` +
        `<path d="M44,16 L56,16 M44,24 L56,24 M44,96 L56,96 M44,104 L56,104" stroke="${s}" opacity=".4"/>` +
        `<circle cx="50" cy="60" r="27" fill="#D9C79F" stroke="${s}" stroke-width="1.4"/><circle cx="50" cy="60" r="22" fill="#FFFDF8" stroke="${s}" stroke-width="1"/>` +
        `<rect x="76" y="56" width="5" height="8" rx="1.5" fill="#D9C79F" stroke="${s}" stroke-width="1"/>` +
        [0, 90, 180, 270].map(d => `<path d="M50,41 L50,45" stroke="${s}" stroke-width="1.6" transform="rotate(${d} 50 60)"/>`).join('') +
        `<path d="M50,60 L50,47 M50,60 L59,64" stroke="${s}" stroke-width="1.8" stroke-linecap="round"/><circle cx="50" cy="60" r="1.8" fill="${s}"/>`);
    case 'jewelry':
      return w(`<path d="M18,14 Q50,78 82,14" fill="none" stroke="${s}" stroke-width="2"/><circle cx="50" cy="66" r="9" fill="${c}" stroke="${s}" stroke-width="1.4"/><circle cx="47" cy="63" r="2.5" fill="#fff" opacity=".8"/>
        <circle cx="30" cy="96" r="7" fill="#F7F4EE" stroke="#CFC8BC"/><circle cx="70" cy="96" r="7" fill="#F7F4EE" stroke="#CFC8BC"/><path d="M30,84 L30,89 M70,84 L70,89" stroke="${s}" stroke-width="1.6"/>`);
    case 'hairacc':
      return w(`<rect x="14" y="50" width="72" height="20" rx="10" fill="${c}" stroke="${s}" stroke-width="1.4"/>` + [24, 36, 50, 64, 76].map(x => `<circle cx="${x}" cy="60" r="4.2" fill="#FBF9F4" stroke="#D9D2C6" stroke-width=".8"/>`).join(''));
    case 'scarf':
      return w(P('M30,12 L70,12 L70,96 L30,96 Z') + `<path d="M30,34 L70,34 M30,58 L70,58 M42,12 L42,96 M58,12 L58,96" stroke="${l}" stroke-width="3" opacity=".7"/>` +
        [33, 38, 43, 48, 53, 58, 63, 68].map(x => `<path d="M${x},96 L${x},108" stroke="${s}" stroke-width="1.6" stroke-linecap="round"/>`).join(''));
    case 'gloves':
      return w(P('M30,104 L30,60 Q30,52 36,52 L36,30 Q36,25 40.5,25 Q45,25 45,30 L45,46 L46,24 Q46,19 50.5,19 Q55,19 55,24 L55,46 L56,28 Q56,23 60.5,23 Q65,23 65,28 L65,62 Q66,66 70,61 L75,55 Q79,51 82,55 Q84,59 80,63 L67,82 L67,104 Z') +
        `<rect x="28" y="96" width="41" height="12" rx="3" fill="${l}" stroke="${s}" stroke-width="1.2"/>`);
    case 'nails':
      return w(`<rect x="41" y="14" width="18" height="38" rx="3" fill="#3A3A40"/><rect x="28" y="50" width="44" height="56" rx="12" fill="${c}" stroke="${s}" stroke-width="1.4"/><path d="M36,60 Q38,80 36,96" stroke="#fff" stroke-width="3" opacity=".55" fill="none" stroke-linecap="round"/>`);
    case 'perfume':
      return w(`<rect x="44" y="14" width="12" height="10" rx="1.5" fill="#C9C3B8"/><rect x="40" y="22" width="20" height="14" rx="3" fill="${l}" stroke="${s}" stroke-width="1.2"/>` +
        `<rect x="22" y="38" width="56" height="62" rx="12" fill="${c}" stroke="${s}" stroke-width="1.4" opacity=".92"/>` +
        `<path d="M30,48 Q32,44 38,44" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/><rect x="36" y="62" width="28" height="16" rx="2" fill="#fff" opacity=".7"/>`);
    case 'bodymist':
      return w(`<rect x="42" y="8" width="16" height="10" rx="2" fill="#C9C3B8"/><path d="M58,12 L64,12" stroke="#C9C3B8" stroke-width="2"/>` +
        `<circle cx="70" cy="9" r="1.4" fill="${s}" opacity=".5"/><circle cx="74" cy="13" r="1.2" fill="${s}" opacity=".4"/><circle cx="70" cy="16" r="1" fill="${s}" opacity=".35"/>` +
        `<path d="M40,22 Q40,18 44,18 L56,18 Q60,18 60,22 L64,30 L64,104 L36,104 L36,30 Z" fill="${c}" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/>` +
        `<rect x="40" y="52" width="20" height="30" rx="2" fill="#fff" opacity=".7"/>`);
    case 'bodycare':
      return w(`<rect x="44" y="8" width="12" height="8" fill="#C9C3B8"/><path d="M50,8 L50,4 L64,4" stroke="#C9C3B8" stroke-width="3" fill="none"/><rect x="40" y="16" width="20" height="10" rx="2" fill="#C9C3B8"/>` +
        `<rect x="32" y="26" width="36" height="80" rx="9" fill="${c}" stroke="${s}" stroke-width="1.4"/><rect x="38" y="50" width="24" height="30" rx="2" fill="#fff" opacity=".7"/>`);
    case 'haircare':
      return w(`<rect x="38" y="10" width="24" height="12" rx="3" fill="#C9C3B8"/><path d="M36,22 L64,22 Q70,30 70,40 L70,104 L30,104 L30,40 Q30,30 36,22 Z" fill="${c}" stroke="${s}" stroke-width="1.4"/>` +
        `<path d="M40,56 Q44,50 48,56 T56,56 T64,56" stroke="#fff" stroke-width="2.4" fill="none" opacity=".8"/><path d="M40,66 Q44,60 48,66 T56,66 T64,66" stroke="#fff" stroke-width="2.4" fill="none" opacity=".6"/>`);
    case 'skincare':
      return w(`<path d="M34,14 L66,14 L62,96 L38,96 Z" fill="${l}" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/><rect x="36" y="96" width="28" height="12" rx="2" fill="#C9C3B8"/><rect x="40" y="40" width="20" height="26" rx="2" fill="#fff" opacity=".75"/><path d="M34,14 L66,14" stroke="${s}" stroke-width="3"/>`);
    case 'beauty':
      return w(`<rect x="38" y="56" width="24" height="46" rx="3" fill="#D7D3CC"/><path d="M40,56 L40,26 Q50,8 60,20 L60,56 Z" fill="${c}" stroke="${s}" stroke-width="1.4"/><rect x="35" y="52" width="30" height="7" rx="2" fill="#C3BDB3"/>`);
    default: // accessory: a bow
      return w(`<g transform="translate(50 54)">${P('M0,0 L-30,-18 L-30,18 Z')}${P('M0,0 L30,-18 L30,18 Z')}${P('M-3,3 L-14,40 L-6,38 L0,5 Z')}${P('M3,3 L14,40 L6,38 L0,5 Z')}<circle r="7" fill="${c}" stroke="${s}" stroke-width="1.4"/></g>`);
  }
}


// lingerie drawings (wireless triangle bralette + briefs), with a little lace scallop edge
function bra(c, s, l, y) {
  const scallop = [24, 31, 38, 45, 55, 62, 69, 76].map(x => `<circle cx="${x}" cy="${y + 40}" r="3.4" fill="${l}" stroke="${s}" stroke-width=".8"/>`).join('');
  return `<path d="M34,${y} L34,${y + 6}" stroke="${s}" stroke-width="1.6"/><path d="M66,${y} L66,${y + 6}" stroke="${s}" stroke-width="1.6"/>
    <path d="M20,${y + 40} L34,${y + 6} L49,${y + 36} Z" fill="${c}" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M51,${y + 36} L66,${y + 6} L80,${y + 40} Z" fill="${c}" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/>
    <rect x="18" y="${y + 38}" width="64" height="9" rx="2" fill="${c}" stroke="${s}" stroke-width="1.2"/>${scallop}
    <circle cx="50" cy="${y + 39}" r="2.4" fill="${l}" stroke="${s}" stroke-width=".8"/>`;
}
function briefs(c, s, l, y) {
  return `<path d="M22,${y} L78,${y} L74,${y + 14} Q62,${y + 18} 56,${y + 34} L44,${y + 34} Q38,${y + 18} 26,${y + 14} Z" fill="${c}" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M22,${y + 4} L78,${y + 4}" stroke="${l}" stroke-width="2.4"/><circle cx="50" cy="${y + 8}" r="2.2" fill="${l}" stroke="${s}" stroke-width=".8"/>`;
}

export const LOGO = `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="20" cy="20" r="19" fill="#DCD2F0"/>
  <g transform="translate(20 21)">
    <path d="M0,0 L-11,-7 L-11,7 Z" fill="#27304A"/><path d="M0,0 L11,-7 L11,7 Z" fill="#27304A"/>
    <path d="M-1.5,1.5 L-5,11 L-2,10 L0,2 Z M1.5,1.5 L5,11 L2,10 L0,2 Z" fill="#27304A"/>
    <circle r="2.8" fill="#BFD5EC" stroke="#27304A" stroke-width="1.2"/>
  </g>
</svg>`;
