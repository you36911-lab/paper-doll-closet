// 3D paper doll: a soft, figure-like doll built from simple rounded shapes.
// Loaded only when someone opens the 3D view.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DEFAULT_OUTFIT, lighter, darker } from './art.js';

const SKIN = '#F3DCCB';
const HAIR = '#2B2422';
const HEAD_Y = 2.2;
const HEAD_R = 0.37;
const Z_SQUASH = 0.78; // bodies are a bit flatter front-to-back than round

const matCache = new Map();
function mat(hex, opts = {}) {
  const key = hex + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.78, metalness: 0, ...opts }));
  }
  return matCache.get(key);
}
const mesh = (geo, m, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(...pos);
  o.rotation.set(...rot);
  o.scale.set(...scale);
  o.castShadow = true;
  return o;
};
const lathe = (pts, m, seg = 48) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);

// Body profile (radius, height) from hips to neck.
const TORSO = [[0.0, 0.98], [0.17, 0.99], [0.225, 1.08], [0.215, 1.22], [0.18, 1.36], [0.19, 1.48], [0.235, 1.62], [0.235, 1.7], [0.19, 1.76], [0.08, 1.8], [0.0, 1.81]];
const grow = (pts, d, fromY = -1, toY = 9) => pts.filter(([, y]) => y >= fromY && y <= toY).map(([r, y]) => [r + d, y]);

// Arms hang slightly outward.
const ARM = { len: 0.5, r: 0.052, tilt: 0.16, center: [0.305, 1.39] };
function limb(side, radius, len, m) {
  const g = new THREE.CapsuleGeometry(radius, len, 6, 16);
  return mesh(g, m, [side * ARM.center[0], ARM.center[1], 0], [0, 0, side * ARM.tilt]);
}

function buildDoll(outfit, face) {
  const o = { ...DEFAULT_OUTFIT, ...outfit };
  const extra = o.extra || { type: 'none' };
  const g = new THREE.Group();
  const skin = mat(SKIN);
  const hair = mat(HAIR, { roughness: 0.55 });
  const hasCape = o.outer && o.outer.type === 'cape';
  const coat = o.outer && o.outer.type !== 'none' ? o.outer : null;

  // ---- legs (with tights colour mixed in)
  let legHex = SKIN;
  if (o.legs && o.legs.type === 'sheer') legHex = mixHex(SKIN, o.legs.color, 0.55);
  if (o.legs && o.legs.type === 'opaque') legHex = o.legs.color;
  const legMat = mat(legHex);
  [-1, 1].forEach(s => {
    g.add(mesh(new THREE.CapsuleGeometry(0.083, 0.86, 6, 16), legMat, [s * 0.125, 0.56, 0]));
  });
  if (o.legs && o.legs.type === 'socks') {
    [-1, 1].forEach(s => g.add(mesh(new THREE.CylinderGeometry(0.09, 0.087, 0.38, 24), mat(o.legs.color), [s * 0.125, 0.3, 0])));
  }

  // ---- shoes
  const shoe = mat(o.shoes.color, { roughness: 0.45 });
  [-1, 1].forEach(s => {
    if (o.shoes.type === 'boots') {
      g.add(mesh(new THREE.CylinderGeometry(0.1, 0.095, 0.5, 24), shoe, [s * 0.125, 0.34, 0]));
    }
    const foot = mesh(new THREE.SphereGeometry(1, 24, 16), shoe, [s * 0.13, 0.06, 0.045], [0, s * -0.12, 0], [0.095, 0.065, 0.16]);
    g.add(foot);
    if (o.shoes.type === 'maryjanes') {
      g.add(mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 24, Math.PI), shoe, [s * 0.13, 0.08, 0.06], [0, Math.PI / 2, 0], [1, 1, 0.9]));
    }
    if (o.shoes.type === 'loafers') {
      g.add(mesh(new THREE.BoxGeometry(0.11, 0.012, 0.03), mat(lighter(o.shoes.color, 0.35)), [s * 0.13, 0.115, 0.12], [0.3, s * -0.12, 0]));
    }
  });

  // ---- torso + neck + head
  const torso = lathe(TORSO, mat('#EDE8E0'));
  torso.scale.z = Z_SQUASH;
  g.add(torso);
  g.add(mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.2, 16), skin, [0, 1.86, 0]));
  g.add(mesh(new THREE.SphereGeometry(HEAD_R, 40, 32), skin, [0, HEAD_Y, 0], [0, 0, 0], [1, 1.04, 0.96]));

  // face: painted onto a thin shell over the head, like a doll's printed face
  g.add(faceShell(face));

  // hair: back volume, long hair down the back, bangs, front strands
  const hairSide = mat(HAIR, { roughness: 0.5, side: THREE.DoubleSide });
  // back of the head + crown with a centre-part hairline
  g.add(mesh(new THREE.SphereGeometry(HEAD_R + 0.03, 40, 32, Math.PI * 0.82, Math.PI * 1.36, 0, Math.PI * 0.58), hairSide, [0, HEAD_Y + 0.015, -0.01], [0, 0, 0], [1.04, 1.05, 1.0]));
  g.add(mesh(hairCap(HEAD_R + 0.03), hairSide, [0, HEAD_Y, 0], [0, 0, 0], [1.04, 1.04, 1.0]));
  // long wavy hair: wide, flat locks that come out from under the crown and fall in waves
  const strands = [];
  for (let i = 0; i < 13; i++) strands.push({ a: Math.PI * (1.08 + (i / 12) * 0.84), len: 0.86 + ((i * 5) % 3) * 0.03, w: 0.07, phase: i * 0.25 });
  [-1, 1].forEach(side => {
    strands.push({ a: Math.PI / 2 + side * Math.PI * 0.36, len: 0.7, w: 0.06, phase: 0.2, front: true });
    strands.push({ a: Math.PI / 2 + side * Math.PI * 0.45, len: 0.78, w: 0.07, phase: 0.5 });
    strands.push({ a: Math.PI / 2 + side * Math.PI * 0.55, len: 0.84, w: 0.07, phase: 0.8 });
  });
  strands.forEach(st => g.add(wavyStrand(st, hairSide)));

  // ---- arms + hands (hidden under a cape)
  if (!hasCape) {
    [-1, 1].forEach(s => g.add(limb(s, ARM.r, ARM.len, skin)));
    const handMat = extra.type === 'gloves' ? mat(extra.color) : skin;
    [-1, 1].forEach(s => g.add(mesh(new THREE.SphereGeometry(0.064, 20, 16), handMat, [s * 0.355, 1.08, 0])));
  }

  // ---- bottom
  const b = o.bottom;
  if (b && b.type !== 'none') {
    const bm = mat(b.color, { side: THREE.DoubleSide });
    if (b.type === 'wide') {
      const hip = lathe([[0.225, 1.12], [0.24, 0.98], [0.26, 0.9]], bm); hip.scale.z = 0.85; g.add(hip);
      [-1, 1].forEach(s => g.add(mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.86, 28, 1, true), bm, [s * 0.13, 0.5, 0])));
    } else {
      const geo = new THREE.CylinderGeometry(0.228, 0.36, 0.34, b.type === 'pleated' ? 32 : 48, 4, true);
      if (b.type === 'pleated') {
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
          const ang = Math.atan2(x, z);
          const seg = Math.round((ang / (Math.PI * 2)) * 32);
          const t = (0.17 - y) / 0.34; // 0 at top, 1 at hem
          const k = 1 + (seg % 2 === 0 ? 0.055 : -0.02) * t;
          pos.setX(i, x * k); pos.setZ(i, z * k);
        }
        geo.computeVertexNormals();
      }
      const skirt = mesh(geo, b.type === 'pleated' ? mat(b.color, { side: THREE.DoubleSide, flatShading: true }) : bm, [0, 0.99, 0], [0, 0, 0], [1, 1, 0.86]);
      g.add(skirt);
    }
    g.add(mesh(new THREE.TorusGeometry(0.228, 0.018, 8, 40), mat(darker(b.color, 0.12)), [0, 1.155, 0], [Math.PI / 2, 0, 0], [1, Z_SQUASH * 1.08, 1]));
  }

  // ---- top
  const t = o.top;
  if (t && t.type !== 'none') {
    const isVest = t.type === 'vest';
    const bodyColor = isVest ? '#F7F5F0' : t.color;
    const tm = mat(bodyColor);
    const shirt = lathe(grow(TORSO, 0.022, 1.12), tm); shirt.scale.z = Z_SQUASH; g.add(shirt);
    if (!hasCape) [-1, 1].forEach(s => { const l = limb(s, 0.066, 0.36, tm); l.position.y += 0.08; l.position.x += s * 0.012; g.add(l); });
    if (isVest) {
      const vest = lathe(grow(TORSO, 0.04, 1.13, 1.7), mat(t.color)); vest.scale.z = Z_SQUASH; g.add(vest);
      g.add(mesh(new THREE.ConeGeometry(0.075, 0.2, 3), mat('#F7F5F0'), [0, 1.62, 0.2], [Math.PI, 0, 0], [1, 1, 0.3]));
    }
    if (t.type === 'cardigan' || t.type === 'blouse' || isVest) {
      const collarCol = t.type === 'cardigan' ? lighter(t.color, 0.35) : '#FBFAF7';
      [-1, 1].forEach(s => g.add(mesh(new THREE.BoxGeometry(0.13, 0.075, 0.018), mat(collarCol), [s * 0.06, 1.745, 0.165], [-0.35, 0, s * -0.55])));
    }
    if (t.type === 'cardigan') {
      [1.62, 1.51, 1.4, 1.29].forEach(y => g.add(mesh(new THREE.SphereGeometry(0.014, 10, 8), mat(darker(t.color, 0.35)), [0, y, radiusAt(y) * Z_SQUASH + 0.028])));
    }
    if (t.type === 'sweater') {
      g.add(mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 24), mat(darker(t.color, 0.08)), [0, 1.79, 0.005], [Math.PI / 2, 0, 0]));
    }
    if (t.type === 'sweater' || t.type === 'cardigan') {
      g.add(mesh(new THREE.TorusGeometry(0.235, 0.02, 8, 40), mat(darker(t.color, 0.08)), [0, 1.14, 0], [Math.PI / 2, 0, 0], [1, Z_SQUASH * 1.05, 1]));
    }
  }

  // ---- outerwear
  if (coat) {
    const cm = mat(coat.color, { side: THREE.DoubleSide });
    const btn = mat(darker(coat.color, 0.5), { roughness: 0.4 });
    if (coat.type === 'cape') {
      const cape = lathe([[0.09, 1.86], [0.2, 1.8], [0.3, 1.7], [0.4, 1.45], [0.5, 1.15], [0.56, 0.98], [0.555, 0.96]], cm, 56);
      cape.scale.z = 0.8; g.add(cape);
      g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.13, 32, 1, true), cm, [0, 1.9, 0]));
      [1.66, 1.48, 1.3, 1.12].forEach(y => g.add(mesh(new THREE.SphereGeometry(0.022, 12, 10), btn, [0.02, y, capeZ(y) + 0.012])));
      [-1, 1].forEach(s => g.add(mesh(new THREE.BoxGeometry(0.15, 0.045, 0.02), cm, [s * 0.26, 1.18, 0.38], [0.2, s * 0.5, 0])));
    } else if (coat.type === 'tweed') {
      const jk = lathe([[0.12, 1.83], [0.23, 1.77], [0.27, 1.7], [0.27, 1.5], [0.27, 1.25], [0.28, 1.14], [0.27, 1.13]], cm);
      jk.scale.z = Z_SQUASH * 1.02; g.add(jk);
      if (!hasCape) [-1, 1].forEach(s => { const l = limb(s, 0.074, 0.4, cm); l.position.y += 0.05; l.position.x += s * 0.014; g.add(l); });
      const trim = mat(lighter(coat.color, 0.6));
      g.add(mesh(new THREE.TorusGeometry(0.275, 0.014, 8, 40), trim, [0, 1.135, 0], [Math.PI / 2, 0, 0], [1, Z_SQUASH * 1.05, 1]));
      g.add(mesh(new THREE.TorusGeometry(0.13, 0.014, 8, 32), trim, [0, 1.81, 0.02], [Math.PI / 2 - 0.2, 0, 0]));
      [1.58, 1.42, 1.26].forEach(y => [-1, 1].forEach(s => g.add(mesh(new THREE.SphereGeometry(0.016, 10, 8), mat('#D9C27A', { roughness: 0.3, metalness: 0.5 }), [s * 0.05, y, 0.27 * Z_SQUASH + 0.02]))));
    } else {
      const tc = lathe([[0.12, 1.84], [0.24, 1.77], [0.27, 1.68], [0.3, 1.4], [0.37, 1.0], [0.43, 0.68], [0.42, 0.66]], cm);
      tc.scale.z = 0.82; g.add(tc);
      if (!hasCape) [-1, 1].forEach(s => { const l = limb(s, 0.074, 0.4, cm); l.position.y += 0.05; l.position.x += s * 0.014; g.add(l); });
      [-1, 1].forEach(s => g.add(mesh(new THREE.BoxGeometry(0.15, 0.09, 0.02), cm, [s * 0.07, 1.75, 0.18], [-0.35, 0, s * -0.6])));
      [1.5, 1.3, 1.1].forEach(y => [-1, 1].forEach(s => g.add(mesh(new THREE.SphereGeometry(0.018, 10, 8), btn, [s * 0.06, y, trapezeZ(y) + 0.01]))));
    }
  }

  // ---- scarf
  if (extra.type === 'scarf') {
    const sm = mat(extra.color);
    g.add(mesh(new THREE.TorusGeometry(0.11, 0.045, 12, 32), sm, [0, 1.84, 0.01], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.08, 0.3, 0.035), sm, [0.06, 1.66, 0.2], [0.1, 0, 0.08]));
  }

  // ---- bag
  if (o.bag && o.bag.type !== 'none') {
    const bm = mat(o.bag.color, { roughness: 0.5 });
    const strap = mat(darker(o.bag.color, 0.25), { roughness: 0.5 });
    if (o.bag.type === 'tophandle' && !hasCape) {
      g.add(mesh(new THREE.BoxGeometry(0.22, 0.16, 0.08), bm, [0.4, 0.92, 0.03]));
      g.add(mesh(new THREE.TorusGeometry(0.06, 0.01, 8, 20, Math.PI), strap, [0.4, 1.0, 0.03]));
      g.add(mesh(new THREE.BoxGeometry(0.222, 0.05, 0.082), mat(darker(o.bag.color, 0.08)), [0.4, 0.97, 0.03]));
    } else {
      const sx = hasCape ? 0.56 : 0.34;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.2, 1.78, 0), new THREE.Vector3(0.05, 1.55, hasCape ? 0.38 : 0.2),
        new THREE.Vector3(-0.25, 1.2, hasCape ? 0.42 : 0.18), new THREE.Vector3(-sx, 1.05, 0.06),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.01, 6, false), strap));
      g.add(mesh(new THREE.BoxGeometry(0.06, 0.13, 0.19), bm, [-sx - 0.03, 0.98, 0.05]));
    }
  }

  // ---- hats + ribbon
  if (o.hat && o.hat.type === 'beret') {
    const hm = mat(o.hat.color);
    g.add(mesh(new THREE.SphereGeometry(0.4, 32, 20), hm, [0.03, HEAD_Y + 0.3, -0.02], [0.08, 0, -0.22], [1, 0.32, 1]));
    g.add(mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.05, 8), hm, [-0.02, HEAD_Y + 0.43, -0.02], [0, 0, -0.22]));
  } else if (o.hat && o.hat.type === 'bucket') {
    const hm = mat(o.hat.color, { roughness: 1, side: THREE.DoubleSide });
    g.add(mesh(new THREE.SphereGeometry(0.45, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), hm, [0, HEAD_Y + 0.13, -0.01], [0.06, 0, 0], [1, 0.92, 1]));
    g.add(mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.11, 40, 1, true), hm, [0, HEAD_Y + 0.09, 0.0], [0.06, 0, 0]));
  }
  if (o.hat && o.hat.type === 'balaclava') {
    const hm = mat(o.hat.color, { roughness: 1, side: THREE.DoubleSide });
    const R = 0.49, open = 0.93, face = 0.312; // hood radius, where the round part ends (angle from the front), face opening
    const er = R * Math.sin(open), ez = R * Math.cos(open);
    const hood = new THREE.Group();
    hood.add(mesh(new THREE.SphereGeometry(R, 56, 36, 0, Math.PI * 2, open, Math.PI - open), hm, [0, 0, 0], [Math.PI / 2, 0, 0]));
    // the front curves in to hug the face
    const front = lathe([[er, ez], [er - 0.03, ez + 0.022], [face + 0.02, ez + 0.022], [face, ez + 0.005], [face - 0.004, ez - 0.09]], hm, 56);
    front.rotation.x = Math.PI / 2; front.castShadow = true;
    hood.add(front);
    hood.add(mesh(new THREE.TorusGeometry(face + 0.012, 0.02, 12, 56), mat(darker(o.hat.color, 0.1), { roughness: 1 }), [0, 0, ez + 0.016]));
    hood.position.set(0, HEAD_Y, -0.01);
    hood.scale.set(1, 1.07, 1);
    hood.rotation.x = 0.06;
    g.add(hood);
    const neck = lathe([[0.35, HEAD_Y - 0.375], [0.28, HEAD_Y - 0.405], [0.25, HEAD_Y - 0.435], [0.27, HEAD_Y - 0.47], [0.31, HEAD_Y - 0.52]], hm);
    neck.scale.z = 0.92; neck.castShadow = true;
    g.add(neck);
  }
  if (extra.type === 'ribbon') {
    const rm = mat(extra.color, { roughness: 0.45 });
    const rib = new THREE.Group();
    [-1, 1].forEach(s => rib.add(mesh(new THREE.ConeGeometry(0.06, 0.12, 16), rm, [s * 0.06, 0, 0], [0, 0, s * Math.PI / 2], [1, 1, 0.45])));
    rib.add(mesh(new THREE.SphereGeometry(0.025, 12, 10), rm));
    [-1, 1].forEach(s => rib.add(mesh(new THREE.BoxGeometry(0.025, 0.09, 0.012), rm, [s * 0.02, -0.06, 0], [0, 0, s * 0.3])));
    rib.position.set(0.25, HEAD_Y + 0.25, 0.15);
    rib.rotation.set(-0.3, 0.6, 0.45);
    g.add(rib);
  }
  return g;
}


// ---- hair helpers -------------------------------------------------------------
// A cap over the crown whose lower edge is a hairline: highest at the centre part,
// sweeping down toward the temples, and covering the back fully.
function hairCap(R) {
  const SEG_P = 96, SEG_T = 18;
  const pos = [], idx = [];
  const front = Math.PI / 2;
  const edge = phi => {
    let d = Math.abs(((phi - front + Math.PI * 3) % (Math.PI * 2)) - Math.PI); // 0 at the front centre
    d = Math.min(d, Math.PI);
    if (d <= 1.5) return 0.86 + 0.6 * Math.pow(d / 1.5, 0.8); // peak at the part, then down to the temples
    return 1.46 + ((Math.min(d, 1.95) - 1.5) / 0.45) * 0.34;     // smoothly further down at the sides/back
  };
  for (let i = 0; i <= SEG_P; i++) {
    const phi = (i / SEG_P) * Math.PI * 2;
    const tMax = edge(phi);
    for (let j = 0; j <= SEG_T; j++) {
      const th = (j / SEG_T) * tMax;
      pos.push(-R * Math.cos(phi) * Math.sin(th), R * Math.cos(th), R * Math.sin(phi) * Math.sin(th));
    }
  }
  for (let i = 0; i < SEG_P; i++) for (let j = 0; j < SEG_T; j++) {
    const a = i * (SEG_T + 1) + j, b = (i + 1) * (SEG_T + 1) + j;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// One wavy lock: starts under the crown, falls in big soft S-waves, flat like a hair sheet,
// and tapers to a point.
function wavyStrand({ a, len, w, phase, front = false }, material) {
  const pts = [];
  const R0 = HEAD_R + 0.045;
  // 1) root: lies on the head, from near the crown down to ear level
  const th0 = front ? 0.95 : 0.3, th1 = Math.PI / 2 - 0.08;
  const ROOT = 8;
  for (let i = 0; i <= ROOT; i++) {
    const th = th0 + (th1 - th0) * (i / ROOT);
    pts.push(new THREE.Vector3(-Math.cos(a) * Math.sin(th) * R0 * 1.04, HEAD_Y + Math.cos(th) * R0 * 1.04, Math.sin(a) * Math.sin(th) * R0 * 0.98));
  }
  // 2) the rest falls down, waves growing gently from the ears to the ends
  const N = 18;
  const y0 = pts[pts.length - 1].y, r0 = Math.hypot(pts[pts.length - 1].x, pts[pts.length - 1].z);
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const y = y0 - t * len;
    const s = Math.min(1, Math.max(0, (t - 0.05) / 0.5));
    const amp = s * s * (3 - 2 * s); // smooth ramp
    const bt = Math.min(1, t / 0.45), bs = bt * bt * (3 - 2 * bt);
    const base = r0 + (0.44 - r0) * bs - (front ? 0.05 * t : 0);
    const sway = Math.sin(t * Math.PI * 3.4 + phase) * 0.08 * amp;
    const depth = Math.cos(t * Math.PI * 3.4 + phase) * 0.03 * amp;
    const rr = base + depth;
    const ang = a + sway / rr;
    pts.push(new THREE.Vector3(-Math.cos(ang) * rr, y, Math.sin(ang) * rr * (front ? 0.95 : 0.88)));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const TUB = 64, RAD = 12;
  const geo = new THREE.TubeGeometry(curve, TUB, w, RAD, false);
  const p = geo.attributes.position;
  const v = new THREE.Vector3(), n = new THREE.Vector3(), tg = new THREE.Vector3();
  for (let i = 0; i <= TUB; i++) {
    const t = i / TUB;
    const c = curve.getPointAt(t);
    n.set(c.x, 0, c.z).normalize();          // outward from the body
    tg.set(-n.z, 0, n.x);                     // around the body
    const k = t < 0.72 ? 1 : 1 - Math.pow((t - 0.72) / 0.28, 1.5) * 0.95;
    for (let j = 0; j <= RAD; j++) {
      const idx = i * (RAD + 1) + j;
      v.set(p.getX(idx) - c.x, p.getY(idx) - c.y, p.getZ(idx) - c.z);
      const on = v.dot(n), ot = v.dot(tg);
      const rest = v.clone().sub(n.clone().multiplyScalar(on)).sub(tg.clone().multiplyScalar(ot));
      const out = n.clone().multiplyScalar(on * 0.45 * k).add(tg.clone().multiplyScalar(ot * 1.5 * k)).add(rest.multiplyScalar(k));
      p.setXYZ(idx, c.x + out.x, c.y + out.y, c.z + out.z);
    }
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  return m;
}

// ---- painted face ---------------------------------------------------------
const FACE = { phiStart: Math.PI / 2 - 0.95, phiLength: 1.9, thetaStart: 0.95, thetaLength: 1.25 };
function faceShell(face) {
  const R = HEAD_R + 0.0025;
  const H = 640, W = Math.round(H * FACE.phiLength / FACE.thetaLength);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  // head-space (x right, dy up from head centre) -> canvas pixels
  const P = (x, dy) => {
    const th = Math.acos(Math.max(-1, Math.min(1, dy / R)));
    const ph = Math.acos(Math.max(-1, Math.min(1, -x / (R * Math.sin(th)))));
    return [((ph - FACE.phiStart) / FACE.phiLength) * W, ((th - FACE.thetaStart) / FACE.thetaLength) * H];
  };
  const k = W / (FACE.phiLength * R); // pixels per unit
  const eye = face.eye, blush = face.blush || '#EBA3B4', lip = face.lip || '#D98A9A';
  const ink = '#2B2422';

  // blush: soft round glow
  [-1, 1].forEach(s => {
    const [cx, cy] = P(s * 0.19, -0.125);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 0.075 * k);
    const col = new THREE.Color(blush);
    const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
    g.addColorStop(0, `rgba(${rgb},0.55)`);
    g.addColorStop(0.6, `rgba(${rgb},0.28)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1.25, 0.8); ctx.translate(-cx, -cy);
    ctx.beginPath(); ctx.arc(cx, cy, 0.075 * k, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });

  [-1, 1].forEach(s => {
    const [ex, ey] = P(s * 0.13, -0.045); // centre of the lash line
    const w = 0.058 * k;
    if (eye) {
      const col = new THREE.Color(eye);
      const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
      // upper lid: starts at the lash line, fades out toward the brow
      const up = ctx.createLinearGradient(0, ey + w * 0.4, 0, ey - w * 1.45);
      up.addColorStop(0, `rgba(${rgb},0.85)`); up.addColorStop(0.22, `rgba(${rgb},0.55)`); up.addColorStop(0.5, `rgba(${rgb},0.2)`); up.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = up;
      ctx.beginPath();
      ctx.moveTo(ex - w * 1.15, ey - w * 0.05);
      ctx.quadraticCurveTo(ex, ey + w * 0.95, ex + w * 1.15, ey - w * 0.05);
      ctx.bezierCurveTo(ex + w * 1.1, ey - w * 1.45, ex - w * 1.1, ey - w * 1.45, ex - w * 1.15, ey - w * 0.05);
      ctx.fill();
      // lower lash line: always glitter, a pale shimmer base with sparkles
      const light = new THREE.Color(eye).lerp(new THREE.Color('#ffffff'), 0.5);
      const lrgb = `${Math.round(light.r * 255)},${Math.round(light.g * 255)},${Math.round(light.b * 255)}`;
      ctx.fillStyle = `rgba(${lrgb},0.55)`;
      ctx.beginPath();
      ctx.moveTo(ex - w * 0.85, ey + w * 0.2);
      ctx.quadraticCurveTo(ex, ey + w * 0.85, ex + w * 0.95, ey + w * 0.12);
      ctx.quadraticCurveTo(ex + w * 0.2, ey + w * 1.35, ex - w * 0.85, ey + w * 0.2);
      ctx.fill();
      let seed = s > 0 ? 1234567 : 7654321;
      const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      for (let i = 0; i < 40; i++) {
        const u = -0.95 + (i / 39) * 1.9 + (rnd() - 0.5) * 0.06;      // spread evenly along the lid
        const lash = 0.425 * (1 - u * u);                              // where the lash line is
        const px = ex + u * w, py = ey + w * (lash + 0.1 + rnd() * 0.22);
        const r = (0.0022 + rnd() * 0.0028) * k;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.95)' : `rgba(${lrgb},0.95)`;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      }
      // one little star sparkle
      const sx = ex + s * w * 0.25, sy = ey + w * 0.62, sr = 0.014 * k;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr); ctx.lineTo(sx + sr * 0.2, sy - sr * 0.2); ctx.lineTo(sx + sr, sy); ctx.lineTo(sx + sr * 0.2, sy + sr * 0.2);
      ctx.lineTo(sx, sy + sr); ctx.lineTo(sx - sr * 0.2, sy + sr * 0.2); ctx.lineTo(sx - sr, sy); ctx.lineTo(sx - sr * 0.2, sy - sr * 0.2); ctx.fill();
    }
    // closed eye: soft downward curve + a little lash flick at the outer corner
    ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineWidth = 0.013 * k;
    ctx.beginPath();
    ctx.moveTo(ex - w, ey); ctx.quadraticCurveTo(ex, ey + w * 0.85, ex + w, ey); ctx.stroke();
    ctx.lineWidth = 0.009 * k;
    ctx.beginPath();
    ctx.moveTo(ex + s * w, ey); ctx.lineTo(ex + s * w * 1.28, ey - w * 0.32); ctx.stroke();
  });

  // brows: thin, soft and straight
  ctx.strokeStyle = face.brow || '#6E5549'; ctx.lineCap = 'round'; ctx.globalAlpha = 0.9;
  [-1, 1].forEach(s => {
    const [bx0, by0] = P(s * 0.205, 0.035), [bx1, by1] = P(s * 0.06, 0.05), [bcx, bcy] = P(s * 0.13, 0.062);
    ctx.lineWidth = 0.014 * k;
    ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.quadraticCurveTo(bcx, bcy, bx1, by1); ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // lips: soft lens shape with a gentle centre line
  const [mx, my] = P(0, -0.205);
  const lw = 0.056 * k;
  ctx.fillStyle = lip;
  ctx.beginPath();
  ctx.moveTo(mx - lw, my); ctx.quadraticCurveTo(mx, my - lw * 0.55, mx + lw, my);
  ctx.quadraticCurveTo(mx, my + lw * 0.85, mx - lw, my); ctx.fill();
  ctx.strokeStyle = new THREE.Color(lip).multiplyScalar(0.8).getStyle();
  ctx.lineWidth = 0.004 * k;
  ctx.beginPath(); ctx.moveTo(mx - lw * 0.8, my + lw * 0.02); ctx.quadraticCurveTo(mx, my + lw * 0.2, mx + lw * 0.8, my + lw * 0.02); ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40, FACE.phiStart, FACE.phiLength, FACE.thetaStart, FACE.thetaLength), m);
  shell.position.set(0, HEAD_Y, 0);
  shell.scale.set(1, 1.04, 0.96);
  return shell;
}

function radiusAt(y) {
  for (let i = 1; i < TORSO.length; i++) {
    const [r0, y0] = TORSO[i - 1], [r1, y1] = TORSO[i];
    if (y >= y0 && y <= y1) return r0 + (r1 - r0) * ((y - y0) / (y1 - y0)) + 0.022;
  }
  return 0.2;
}
const capeZ = y => (0.3 + (1.7 - y) * 0.36) * 0.8;
const trapezeZ = y => (0.27 + (1.68 - y) * 0.16) * 0.82;

function mixHex(a, b, t) {
  const pa = new THREE.Color(a), pb = new THREE.Color(b);
  return '#' + pa.lerp(pb, t).getHexString();
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grd = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(39,48,74,0.28)');
  grd.addColorStop(1, 'rgba(39,48,74,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function mount3D(container, outfit, face = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.innerHTML = '';
  container.append(renderer.domElement);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 1.55, 6.4);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xE6DCCD, 1.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(2.5, 4, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xDCD2F0, 0.8);
  rim.position.set(-3, 2.5, -3);
  scene.add(rim);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.06, 64), mat('#EFE7DA', { roughness: 0.9 }));
  base.position.y = -0.03;
  scene.add(base);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  scene.add(shadow);

  let doll = buildDoll(outfit, face);
  scene.add(doll);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.4, 0);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minDistance = 3.2;
  controls.maxDistance = 8.5;
  controls.minPolarAngle = 0.95;
  controls.maxPolarAngle = 1.75;
  controls.autoRotate = false; // stays facing front; drag to turn
  controls.rotateSpeed = 0.8;
  controls.update();
  const VIEWS = {
    body: { target: [0, 1.4, 0], dist: 6.4, y: 1.55, min: 3.2 },
    face: { target: [0, 2.12, 0], dist: 2.1, y: 2.18, min: 1.4 },
  };

  const resize = () => {
    const w = container.clientWidth || 300, h = container.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  let running = true;
  const loop = () => {
    if (!running) return;
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  loop();

  return {
    update(nextOutfit, nextFace = {}) {
      scene.remove(doll);
      disposeTree(doll);
      doll = buildDoll(nextOutfit, nextFace);
      scene.add(doll);
    },
    focus(name) {
      const v = VIEWS[name] || VIEWS.body;
      controls.minDistance = v.min;
      controls.target.set(...v.target);
      camera.position.set(0, v.y, v.dist);
      controls.update();
    },
    setAngle(rad) { controls.autoRotate = false; const d = camera.position.distanceTo(controls.target); camera.position.set(Math.sin(rad) * d, camera.position.y, Math.cos(rad) * d); controls.update(); renderer.render(scene, camera); },
    dispose() {
      running = false;
      ro.disconnect();
      controls.dispose();
      disposeTree(scene);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

function disposeTree(obj) {
  obj.traverse(o => { if (o.geometry) o.geometry.dispose(); });
}
