/* LSP Drive · new places on the island: the LSP Mega Mall (4 floors, 24 stores, cinema and arcade),
 * LSP High School, Glam Salon (new hairstyles and hair colour) and a street of shops.
 * Also: things you buy come in a box that you carry in your hands; take it home and press E to open it.
 *
 * The outsides are planned with the rest of the island (drive-world.js, through SPECIAL blocks) and
 * built when you get near; the insides use the room system in drive-city.js.
 */
(function () {
  'use strict';
  const W = window.LSPDriveWorld; if (!W) return;
  const TAU = Math.PI * 2;
  let K = null, E = null, A = null; // kit, drive.js context, drive-city api
  const SIGNS = []; // signs to put up once the scene exists

  /* ---------------- shops in the street of shops ---------------- */
  const SHOPS = [
    { key: 'salon', name: 'Glam Salon & Barber', icon: '💇', c: '#ff4d8b', fac: 3 },
    { key: 'bakery', name: 'Sweet Crumbs Bakery', icon: '🥐', c: '#c8873a', fac: 5 },
    { key: 'pharmacy', name: 'CityCare Pharmacy', icon: '💊', c: '#14c79a', fac: 3, cat: 'Beauty & care' },
    { key: 'officehub', name: 'OfficeHub', icon: '🖨️', c: '#2f6bff', fac: 2, cat: 'Books & office' },
    { key: 'volt', name: 'Volt Electronics', icon: '🔌', c: '#ffb31a', fac: 4, cat: 'Electronics' },
    { key: 'boutique', name: 'Trendy Boutique', icon: '👗', c: '#8a5cff', fac: 0, cat: 'Fashion' },
    { key: 'sportpro', name: 'Sport Pro', icon: '⚽', c: '#d61f30', fac: 1, cat: 'Sports' },
    { key: 'toybox', name: 'Toy Box', icon: '🧸', c: '#ff8a3d', fac: 5, cat: 'Toys & games' },
  ];
  const BAKERY = [['🥐', 'Croissant', 3, { hunger: 14 }], ['🍩', 'Donut', 2, { hunger: 10, fun: 4 }], ['🍰', 'Cake slice', 5, { hunger: 18, fun: 6 }], ['🥖', 'Baguette', 4, { hunger: 22 }], ['🧁', 'Cupcake', 3, { hunger: 8, fun: 6 }], ['☕', 'Coffee', 3, { energy: 12 }], ['🥧', 'Apple pie', 5, { hunger: 20 }], ['🍪', 'Cookies', 2, { fun: 5, hunger: 6 }]];

  /* ---------------- the mega mall's stores ---------------- */
  const SUSHI = [['🍣', 'Salmon sushi', 9, { hunger: 30 }], ['🍱', 'Bento box', 12, { hunger: 42 }], ['🍜', 'Ramen', 10, { hunger: 38, energy: 4 }], ['🍵', 'Green tea', 3, { energy: 8 }], ['🥟', 'Dumplings', 7, { hunger: 24 }]];
  const CAFE = [['☕', 'Cappuccino', 4, { energy: 14 }], ['🧇', 'Waffles', 6, { hunger: 22, fun: 4 }], ['🥪', 'Club sandwich', 7, { hunger: 30 }], ['🍹', 'Smoothie', 5, { energy: 10, hunger: 6 }], ['🥞', 'Pancakes', 6, { hunger: 26 }]];
  const ICE = [['🍦', 'Soft serve', 3, { fun: 8, hunger: 5 }], ['🍨', 'Sundae', 6, { fun: 12, hunger: 10 }], ['🧋', 'Bubble tea', 5, { fun: 6, energy: 8 }], ['🍧', 'Shaved ice', 4, { fun: 8 }]];
  const MEGA = [
    [{ n: 'FreshMart', cat: 'Groceries', c: '#14c79a', look: 'shelves' }, { n: 'Pizza Piazza', food: 'pizza', c: '#d61f30', look: 'food' }, { n: 'Sushi Go', menu: SUSHI, c: '#e94b3c', look: 'food' }, { n: 'Burger & Boba', food: 'burger', c: '#ff8a3d', look: 'food' }, { n: 'Café Bloom', menu: CAFE, c: '#6b4a2f', look: 'food' }, { n: 'Home & Living', cat: 'Home', c: '#b5533c', look: 'home' }],
    [{ n: 'LSP Style', cat: 'Fashion', c: '#6a3fa0', look: 'clothes' }, { n: 'Kick Zone', cat: 'Sports', c: '#2f6bff', look: 'shoes' }, { n: 'Glow Beauty', cat: 'Beauty & care', c: '#ff4d8b', look: 'shelves' }, { n: 'Urban Threads', cat: 'Fashion', c: '#16203d', look: 'clothes' }, { n: 'Go Travel', cat: 'Car & travel', c: '#0f7a52', look: 'shelves' }, { n: 'Little Stars', cat: 'Toys & games', c: '#ffb31a', look: 'shelves' }],
    [{ n: 'Phone Hub', cat: 'Phones', c: '#2b3350', look: 'phones' }, { n: 'TechWorld', cat: 'Electronics', c: '#0f7a52', look: 'tv' }, { n: 'PrintPoint', cat: 'Books & office', c: '#2f6bff', look: 'shelves' }, { n: 'GameZone', cat: 'Toys & games', c: '#8a5cff', look: 'tv' }, { n: 'Sound Lab', cat: 'Electronics', c: '#d61f30', look: 'phones' }, { n: 'Page & Pen', cat: 'Books & office', c: '#8b5a33', look: 'shelves' }],
    [{ n: 'LSP Cinema', c: '#16203d', custom: (o) => cinema(o) }, { n: 'Pixel Arcade', c: '#8a5cff', custom: (o) => arcade(o) }, { n: 'Toy Planet', cat: 'Toys & games', c: '#ffb31a', look: 'shelves' }, { n: 'Scoops', menu: ICE, c: '#ff8ab6', look: 'food' }, { n: 'Pet Palace', cat: 'Home', c: '#7cc46a', look: 'home' }, { n: 'Fit Gear', cat: 'Sports', c: '#2f6bff', look: 'shoes' }],
  ];
  const MEGA_FLOORS = ['Food court', 'Fashion & beauty', 'Tech & games', 'Cinema & fun'];

  /* ---------------- outsides (built by drive-world.js when you get near) ---------------- */
  const ens = (name, make) => W.ensureMat(name, make);
  function regMats(T) {
    ens('mallWhite', () => new T.MeshStandardMaterial({ color: '#eef0f2', roughness: 0.55 }));
    ens('gold', () => new T.MeshStandardMaterial({ color: '#d4af37', roughness: 0.25, metalness: 0.85 }));
    ens('track', () => new T.MeshStandardMaterial({ color: '#b5533c', roughness: 0.95 }));
    ens('white', () => new T.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.7 }));
    ens('bus', () => new T.MeshStandardMaterial({ color: '#ffc21a', roughness: 0.45, metalness: 0.2 }));
    ens('flag', () => new T.MeshStandardMaterial({ color: '#2f6bff', roughness: 0.8, side: T.DoubleSide }));
    ens('turf', () => new T.MeshStandardMaterial({ color: '#4f9a44', roughness: 0.95 }));
  }
  // the LSP Mega Mall fills a whole block next to downtown
  W.SPECIAL.set('-1,2', (B) => {
    B.zone = 'plaza'; B.ground = 'concrete';
    const x = B.cx, z = B.cz - 3, w = 50, d = 44;
    B.b.push({ k: 'custom', x, z, w, d, h: 21, col: '#e8eaec', build: mallOutside });
    B.mega = { x, z, w, d };
    for (const tx of [-18, -8, 8, 18]) B.t.push([x + tx, z + d / 2 + 5, 0.9, 0]);
    B.benches = [[x - 13, z + d / 2 + 4.5, 0], [x + 13, z + d / 2 + 4.5, 0]];
    SIGNS.push(['LSP MEGA MALL', x, 23.5, z + d / 2 + 0.8, 24, 3.4, '#16203d', '#ffd23f'], ['24 stores · Cinema · Arcade · Food court', x, 18.6, z + d / 2 + 1.2, 16, 1.4, '#ffffff', '#16203d']);
  });
  function mallOutside(bk, b, B, H) {
    const { x, z, w, d, h } = b, hw = w / 2, hd = d / 2, fz = z + hd;
    // a white box with a glass atrium on the front, a gold band and a big canopy over the doors
    H.box(bk('mallWhite'), x - hw, 0.17, z - hd, x + hw, h, z + hd, 0, null, 1, 0, 0, false, true);
    H.box(bk('fac6'), x - 12, 0.17, fz - 0.4, x + 12, h - 1, fz + 0.3, 'fac', null, 1, 0, 0, false, true);
    for (const sx of [-1, 1]) H.box(bk('fac7'), Math.min(x + sx * hw, x + sx * (hw + 0.3)), 4, z - hd + 6, Math.max(x + sx * hw, x + sx * (hw + 0.3)), h - 3, z + hd - 6, 'fac', null, 1, 0, 0, false, true);
    H.boxC(bk('gold'), x, h - 0.6, z, w + 0.6, 0.8, d + 0.6, 0);
    H.boxC(bk('gold'), x, 6.2, fz + 3, 26, 0.5, 6, 0); H.boxC(bk('white'), x, 5.7, fz + 3, 25.6, 0.5, 5.6, 0);
    for (const cx of [-12, -6, 6, 12]) H.cyl(bk('white'), x + cx, 0.17, fz + 5.6, 0.32, 5.6, 14);
    for (const dx of [-6, -2, 2, 6]) { H.boxC(bk('dark'), x + dx, 0.17, fz + 0.35, 3.2, 3.4, 0.1, 0); H.boxC(bk('shopGlass'), x + dx, 0.4, fz + 0.42, 2.8, 2.9, 0.06, 'face'); }
    // coloured store panels along the front
    const cols = ['awn0', 'awn1', 'awn2', 'awn3', 'awn5', 'awn6'];
    cols.forEach((c, i) => { const px = i < 3 ? x - hw + 3 + i * 3.4 : x + hw - 3 - (i - 3) * 3.4; H.boxC(bk(c), px, 7, fz + 0.15, 2.4, 10, 0.2, 0); });
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) H.boxC(bk('trim'), x + sx * (hw - 0.15), h, z + sz * (hd - 0.15), sx ? 0.3 : w, 1.1, sz ? 0.3 : d, 0);
    for (let q = 0; q < 6; q++) H.boxC(bk('roofGear'), x - 15 + (q % 3) * 15, h, z - 8 + Math.floor(q / 3) * 14, 4, 2, 3, 0);
    // planters along the plaza
    for (const px of [-20, -14, 14, 20]) H.boxC(bk('trim'), x + px, 0.17, fz + 8, 3, 0.7, 1.4, 0);
  }
  // LSP High School: a brick building, a portico, a flag, a sports field and a school bus
  W.SPECIAL.set('-2,3', (B) => { B.zone = 'plaza'; B.ground = 'concrete'; schoolPlan(B, 'LSP High School'); });
  // any school campus: used for LSP High and for the schools out in the suburbs
  function schoolPlan(B, name) {
    const x = B.cx, z = B.z0 + 15, w = 46, d = 18;
    B.b.push({ k: 'custom', x, z, w, d, h: 9.3, col: '#8a4b3c', build: schoolOutside });
    B.b.push({ k: 'custom', x, z: B.z0 + 44, w: 52, d: 24, h: 0.2, col: '#4f9a44', nocol: true, build: fieldOutside });
    B.cols = [[B.x0 + 3, B.z0 + 30.5, B.x0 + B.S - 3, B.z0 + 31.2], [x + 14 - 1.4, z - d / 2 - 9.5, x + 14 + 1.4, z - d / 2 - 9.5 + 11]];
    B.school = { x, z, w, d, name };
    for (const tx of [-21, 21]) B.t.push([x + tx, z - d / 2 - 3, 0.8, 0]);
    SIGNS.push([name.toUpperCase(), x, 11.4, z - d / 2 - 0.8, Math.max(10, name.length * 0.85), 2, '#7a1f1f', '#ffffff']);
  }
  W.makeSchool = schoolPlan;
  function schoolOutside(bk, b, B, H) {
    const { x, z, w, d, h } = b, hw = w / 2, hd = d / 2, fz = z - hd;
    H.box(bk('fac0'), x - hw, 0.17, z - hd, x + hw, h, z + hd, 'fac', null, 1, 0, 0, false, true);
    H.boxC(bk('trim'), x, h - 0.5, z, w + 0.6, 0.6, d + 0.6, 0); H.boxC(bk('roof'), x, h, z, w - 0.3, 0.3, d - 0.3, 0);
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) H.boxC(bk('trim'), x + sx * (hw - 0.15), h, z + sz * (hd - 0.15), sx ? 0.3 : w, 0.9, sz ? 0.3 : d, 0);
    // portico: steps, four columns and a pediment slab
    H.boxC(bk('trim'), x, 0.17, fz - 2.5, 12, 0.35, 5, 0); H.boxC(bk('trim'), x, 0.17, fz - 4.6, 12, 0.18, 1.2, 0);
    for (const cx of [-4.5, -1.5, 1.5, 4.5]) H.cyl(bk('white'), x + cx, 0.52, fz - 4.2, 0.35, 6.3, 12);
    H.boxC(bk('white'), x, 6.8, fz - 2.6, 12.4, 0.8, 5.4, 0);
    H.box(bk('door'), x - 1.6, 0.52, fz - 0.12, x + 1.6, 3.4, fz, 0); H.boxC(bk('hframe'), x, 3.4, fz - 0.1, 3.6, 0.25, 0.2, 0);
    // flagpole
    H.cyl(bk('white'), x - 9, 0.17, fz - 6, 0.08, 10, 8); H.box(bk('flag'), x - 8.92, 8.4, fz - 6.02, x - 6.9, 9.7, fz - 5.98, 0);
    // school bus parked out front
    const bx = x + 14, bz = fz - 9.5;
    H.box(bk('bus'), bx - 1.25, 0.6, bz, bx + 1.25, 3.2, bz + 11, 0); H.box(bk('hglass'), bx - 1.27, 2.0, bz + 1.2, bx + 1.27, 2.8, bz + 9.6, 0);
    H.box(bk('hglass'), bx - 1.1, 1.6, bz - 0.02, bx + 1.1, 2.9, bz + 0.02, 0); H.box(bk('dark'), bx - 1.27, 0.4, bz - 0.1, bx + 1.27, 0.9, bz + 11.1, 0);
    for (const wz of [1.8, 8.6]) for (const sx of [-1, 1]) H.cyl(bk('dark'), bx + sx * 1.28, 0.55, bz + wz, 0.55, 0.01, 10);
  }
  function fieldOutside(bk, b, B, H) {
    const { x, z, w, d } = b;
    H.flat(bk('track'), x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.18, 4);
    H.flat(bk('turf'), x - w / 2 + 3, z - d / 2 + 3, x + w / 2 - 3, z + d / 2 - 3, 0.19, 4);
    const line = (x0, z0, x1, z1) => H.flat(bk('white'), x0, z0, x1, z1, 0.2, 1);
    line(x - w / 2 + 3, z - d / 2 + 3, x + w / 2 - 3, z - d / 2 + 3.2); line(x - w / 2 + 3, z + d / 2 - 3.2, x + w / 2 - 3, z + d / 2 - 3); line(x - w / 2 + 3, z - d / 2 + 3, x - w / 2 + 3.2, z + d / 2 - 3); line(x + w / 2 - 3.2, z - d / 2 + 3, x + w / 2 - 3, z + d / 2 - 3); line(x - 0.1, z - d / 2 + 3, x + 0.1, z + d / 2 - 3);
    for (const sx of [-1, 1]) { const gx = x + sx * (w / 2 - 3.4); H.boxC(bk('white'), gx, 0.2, z - 2.5, 0.12, 2.2, 0.12, 0); H.boxC(bk('white'), gx, 0.2, z + 2.5, 0.12, 2.2, 0.12, 0); H.boxC(bk('white'), gx, 2.3, z, 0.12, 0.12, 5.1, 0); }
    // a fence between the field and the school
    for (let fx = B.x0 + 3; fx < B.x0 + B.S - 3; fx += 2.5) H.boxC(bk('dark'), fx, 0.17, B.z0 + 30.8, 0.08, 1.6, 0.08, 0);
    H.box(bk('dark'), B.x0 + 3, 1.6, B.z0 + 30.76, B.x0 + B.S - 3, 1.68, B.z0 + 30.84, 0);
  }
  // the street of shops: four along each side of the block, flats above
  W.SPECIAL.set('-1,4', (B) => {
    B.zone = 'plaza'; B.ground = 'lawn';
    SHOPS.forEach((sh, i) => {
      const row = i < 4 ? 0 : 1, k = i % 4, s = row === 0 ? -1 : 1, w = 12.4, d = 15;
      const x = B.x0 + 3 + w / 2 + k * 13, z = row === 0 ? B.z0 + 1 + d / 2 : B.z0 + B.S - 1 - d / 2;
      B.b.push({ k: 'custom', x, z, w, d, h: 11.6, s, shop: sh, col: '#c9c7c2', build: shopOutside });
      sh.at = { x, z, w, d, s };
      SIGNS.push([`${sh.icon} ${sh.name}`, x, 5.2, z + s * (d / 2 + 1.05), 9.5, 1.3, sh.c, '#ffffff']);
    });
    for (let k = 0; k < 6; k++) B.t.push([B.x0 + 6 + k * 9.5, B.cz + (k % 2 ? 3 : -3), 0.85, 0]);
  });
  function shopOutside(bk, b, B, H) {
    const { x, z, w, d, h, s } = b, hw = w / 2, hd = d / 2, fz = z + s * hd, BASE = 4.6;
    // shop window on the street side, solid walls round the back, flats above
    H.box(bk('fac' + b.shop.fac), x - hw, 0.17, z - hd, x + hw, h, z + hd, 'fac', null, 1, 0, 0, false, true);
    H.boxC(bk('shopFrame'), x, 0.17, fz + s * 0.06, w + 0.1, BASE + 0.2, 0.3, 0);
    H.boxC(bk('shopGlass'), x - 2.4, 0.6, fz + s * 0.24, w - 6.4, BASE - 1.5, 0.08, 'face');
    H.boxC(bk('dark'), x + hw - 2.2, 0.17, fz + s * 0.24, 2.4, 3.1, 0.06, 0);
    H.boxC(bk('shopGlass'), x + hw - 2.2, 0.3, fz + s * 0.27, 2.0, 2.8, 0.04, 0);
    H.boxC(bk('trim'), x, BASE + 0.2, fz + s * 0.2, w + 0.3, 0.35, 0.5, 0);
    const awn = 'awn' + (['#d61f30', '#14c79a', '#2f6bff', '#ffb31a', '#16203d', '#6a3fa0', '#2f6b4f'].indexOf(nearestAwn(b.shop.c)));
    H.box(bk(awn), x - hw + 0.4, BASE - 0.55, Math.min(fz + s * 0.2, fz + s * 1.6), x + hw - 0.4, BASE - 0.4, Math.max(fz + s * 0.2, fz + s * 1.6), 0);
    H.boxC(bk('roof'), x, h, z, w - 0.3, 0.3, d - 0.3, 0);
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) H.boxC(bk('trim'), x + sx * (hw - 0.15), h, z + sz * (hd - 0.15), sx ? 0.3 : w, 1, sz ? 0.3 : d, 0);
  }
  function nearestAwn(c) {
    const list = ['#d61f30', '#14c79a', '#2f6bff', '#ffb31a', '#16203d', '#6a3fa0', '#2f6b4f'], rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const a = rgb(c); let best = list[0], bd = 1e9; for (const l of list) { const b = rgb(l), dd = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (dd < bd) { bd = dd; best = l; } } return best;
  }

  /* ---------------- insides ---------------- */
  // real models in rooms: if they are on, the simple box stays only as the thing you bump into
  const MOD = () => !!(window.LSPModels && LSPModels.T);
  const hide = (m) => { if (m && MOD()) m.visible = false; return m; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  // sit on a chair, sofa or bench: walk up to it and press E
  function seat(u, v, ry, seatY = 0.46, label = '🪑 Sit down') {
    const fu = u + Math.sin(ry) * 0.55, fv = v + Math.cos(ry) * 0.55;
    A.room({ u: fu, v: fv, r: 0.75, label: () => label, use: () => { const [x, z] = A.w2(u, v); K.activity('sit', '🪑 Sitting (move to get up)', 9999, { energy: 0.12 }, { x, z, face: ry + (A.IN.b.s < 0 ? Math.PI : 0), sit: true, abs: true, seatY }); } });
  }
  // lie on a bed: head at (hu, hv), the body points along ry
  function bed(u, v, ry, label, act) {
    A.room({ u: u + Math.sin(ry) * 1.2, v: v + Math.cos(ry) * 1.2, r: 1.2, label, use: () => { const [x, z] = A.w2(u + Math.sin(ry) * 0.85, v + Math.cos(ry) * 0.85); act({ x, z, face: ry + (A.IN.b.s < 0 ? Math.PI : 0), lie: true, abs: true, bedY: 0.66 }); } });
  }
  // talk to the people who work there
  function talk(u, v, who, lines) { A.room({ u, v, r: 1.5, label: () => `💬 Talk to the ${who}`, use: () => K.say(`🗣️ ${who[0].toUpperCase() + who.slice(1)}: "${pick(lines)}"`, 4200) }); }
  // work a shift there: one shift per game hour, paid at the end (more if you graduated)
  function job(u, v, b, role, base, icon) {
    const S = K.S, ready = () => !S.workAt || K.absMin() - S.workAt >= 60, pay = () => Math.round(base * (S.school && S.school.grad ? 1.25 : 1));
    A.room({ u, v, r: 1.6, label: () => (ready() ? `${icon} Work a shift as ${role} · $${pay()}` : `${icon} You worked recently. Come back in an hour.`), use: () => {
      if (!ready()) return K.say('☕ Take a break first. One shift per game hour.');
      S.workAt = K.absMin(); K.save(); const p = pay(); K.activity('work', `${icon} Working as ${role} at ${b.name || 'work'}`, 12, { energy: -0.6, fun: 0.1 });
      setTimeout(() => { K.receive(p, `${icon} Shift at ${b.name || 'work'}`); K.say(`${icon} Shift done! You earned $${p}.`, 3000); }, 12200); } });
  }
  const LINES = {
    receptionist: ['Welcome! How can I help you today?', 'Rooms are $60 a night. Breakfast is in the restaurant.', 'Lift is just behind me. Enjoy your stay!', 'We are hiring for the front desk, if you need work.'],
    waiter: ['Table for one? Sit anywhere you like.', 'Today\'s special is the pasta. Very good!', 'Order at the counter and we\'ll bring it over.', 'We need waiters for the evening shift, interested?'],
    clerk: ['Hi! Let me know if you need help finding anything.', 'Everything you buy comes boxed. Open it at home.', 'Card or cash? Just kidding, we take both.', 'New stock came in this morning.'],
    stylist: ['Ready for a new look? Have a seat.', 'Short sides would really suit you.', 'We have 12 colours. Pink is very popular this week.', 'Wash and massage is the most relaxing $8 you\'ll spend.'],
    teacher: ['Class starts on the hour. Take a seat!', 'Six classes and you graduate. You can do it.', 'Graduates earn more at every job in town.', 'Don\'t forget the library upstairs.'],
    trainer: ['Warm up first, then hit the weights.', 'Consistency beats intensity!', 'Drink water. Lots of it.', 'Want to work here as a trainer? We\'re hiring.'],
  };
  function cinema(o) {
    const { sd, vc, len, depth, hw, V2, Y0 } = o, T = E.T, u0 = sd * (hw - depth / 2);
    // a dark room with a big glowing screen and rows of red seats
    V2.box(depth - 0.4, 3.8, 0.1, E.M('#0d1020'), u0, Y0 + 1.95, vc - len / 2 + 0.25, A.IN.g, false);
    const scr = V2.box(depth - 1.4, 2.2, 0.06, E.M('#ffffff', { emissive: '#9fc8ff', emissiveIntensity: 1.1 }), u0, Y0 + 2.2, vc - len / 2 + 0.33, A.IN.g, false);
    A.IN.cinema = scr;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { const su = u0 - (depth - 2.2) / 2 + q * ((depth - 2.2) / 3), sv = vc - len / 2 + 2.4 + r * 1.3; V2.box(0.6, 0.45, 0.6, E.M('#a3162a'), su, Y0 + 0.23, sv, A.IN.g, false); V2.box(0.6, 0.6, 0.12, E.M('#a3162a'), su, Y0 + 0.75, sv + 0.28, A.IN.g, false); }
    A.room({ u: o.front - sd * 1.2, v: vc, r: 1.9, label: () => '🎬 Watch a movie · $12', use: () => movie() });
  }
  function movie() {
    const films = [['🦖', 'Dino Island 3'], ['🚀', 'Space Race'], ['🏎️', 'Fast Lane'], ['👻', 'Spooky Manor'], ['🦸', 'Super Squad']];
    K.openUi(`<div class="lf-top"><h3>🎬 LSP Cinema · now showing</h3><span class="pill">${K.fmt$(K.S.cash)}</span><button class="x" data-ui="close">✕</button></div><div class="lf-body"><div class="lf-grid">${films.map(([i, n], k) => `<div class="lf-card"><span class="ic">${i}</span><b>${n}</b><button class="btn primary" data-film="${k}">$12 · Watch</button></div>`).join('')}</div><p class="muted" style="margin-top:8px">🍿 Popcorn included.</p></div>`);
    document.querySelectorAll('#rp-win [data-film]').forEach((b) => (b.onclick = () => { const f = films[+b.dataset.film]; if (!K.pay(12, `🎬 Cinema · ${f[1]}`)) return K.say('You need $12 for a ticket.'); K.closeUi(); K.activity('movie', `Watching ${f[1]} ${f[0]}`, 10, { fun: 3.2, hunger: 0.6 }); }));
  }
  function arcade(o) {
    const { sd, vc, len, depth, hw, V2, Y0 } = o, cols = ['#ff4d8b', '#14c79a', '#2f6bff', '#ffb31a', '#8a5cff', '#ff3b30'];
    for (let q = 0; q < 6; q++) { const u = sd * (hw - 0.8), v = vc - len / 2 + 1.1 + q * ((len - 2.2) / 5); A.solid(1.0, 0.9, 1.9, '#1b1f2e', u, v); V2.box(0.06, 0.55, 0.62, E.M('#05070c', { emissive: cols[q], emissiveIntensity: 1.1 }), u - sd * 0.53, Y0 + 1.45, v, A.IN.g, false); V2.box(0.5, 0.08, 0.7, E.M(cols[(q + 2) % 6], { emissive: cols[(q + 2) % 6], emissiveIntensity: 0.5 }), u - sd * 0.6, Y0 + 1.0, v, A.IN.g, false); }
    A.solid(1.6, 1.0, 1.4, '#ffd23f', sd * (hw - depth + 1.4), vc + len / 2 - 1.2);
    A.room({ u: o.front - sd * 1.2, v: vc, r: 1.9, label: () => '🕹️ Play arcade games · $5', use: () => { if (!K.pay(5, '🕹️ Pixel Arcade')) return K.say('You need $5.'); const sc = Math.floor(200 + Math.random() * 9800); K.activity('arcade', 'Playing arcade games', 8, { fun: 3.5, energy: -0.2 }); setTimeout(() => K.say(`🕹️ High score: ${sc.toLocaleString()}!${sc > 8000 ? ' You won a prize ticket worth $20!' : ''}`, 3500), 8200); if (sc > 8000) setTimeout(() => K.receive(20, '🎟️ Arcade prize'), 8300); } });
  }
  function storeLayout(b) {
    const { hw, hd } = A.IN, V2 = A.IN.V2, Y0 = K.Y0, sh = b.shop, boxes = ['#ff8a3d', '#ffd23f', '#14c79a', '#ff4d8b', '#2f6bff', '#ffffff', '#8a5cff'];
    // shelves along both side walls, a display table, the till at the back
    for (const sx of [-1, 1]) {
      const sm = A.solid(0.7, hd * 2 - 5, 2.2, '#e9edf4', sx * (hw - 0.5), -0.8);
      if (MOD()) { hide(sm); const n = Math.floor((hd * 2 - 5) / 1.12); for (let q = 0; q < n; q++) A.model('wooden_display_shelves_01', sx * (hw - 0.4), -hd + 1.5 + 0.56 + q * 1.12, sx > 0 ? -Math.PI / 2 : Math.PI / 2, { h: 1.9 }); for (let q = 0; q < n * 3; q++) V2.box(0.22, 0.24, 0.2, boxes[(q * 3 + (sx > 0 ? 2 : 0)) % boxes.length], sx * (hw - 0.42), Y0 + 0.5 + (q % 3) * 0.52, -hd + 1.75 + Math.floor(q / 3) * 1.12, A.IN.g, false); }
      else for (let lv = 0; lv < 3; lv++) for (let q = 0; q < 7; q++) V2.box(0.45, 0.38, 0.38, boxes[(q * 3 + lv + (sx > 0 ? 2 : 0)) % boxes.length], sx * (hw - 0.55), Y0 + 0.45 + lv * 0.7, -hd + 2 + q * ((hd * 2 - 6) / 6), A.IN.g, false);
    }
    A.solid(2.4, 1.6, 0.85, '#d9cbb3', 0, 0.6);
    const cat = sh.cat;
    if (cat === 'Books & office') for (const px of [-0.7, 0.7]) { V2.box(0.6, 0.28, 0.48, E.M('#e8eaee', { roughness: 0.4 }), px, Y0 + 1.0, 0.6, A.IN.g, false); V2.box(0.42, 0.02, 0.3, E.M('#ffffff'), px, Y0 + 1.16, 0.75, A.IN.g, false); }
    else if (cat === 'Electronics') for (let q = 0; q < 3; q++) V2.box(1.2, 0.7, 0.05, E.M('#05070c', { emissive: ['#2f6bff', '#14c79a', '#ff8a3d'][q], emissiveIntensity: 0.9 }), -1.6 + q * 1.6, Y0 + 2.3, -hd + 0.2, A.IN.g, false);
    else if (cat === 'Sports') for (let q = 0; q < 5; q++) V2.cyl(0.18, 0.18, 0.36, ['#ffffff', '#ff8a3d', '#2f6bff', '#ffd23f', '#14c79a'][q], -0.8 + q * 0.4, Y0 + 1.05, 0.6, A.IN.g, 12);
    else if (cat === 'Fashion') for (const px of [-1.2, 1.2]) { V2.box(0.06, 0.06, 1.4, E.M('#c9ced6', { metalness: 0.8 }), px, Y0 + 1.7, -2.6, A.IN.g, false); for (let q = 0; q < 5; q++) V2.box(0.5, 0.85, 0.1, boxes[q], px, Y0 + 1.2, -3.2 + q * 0.3, A.IN.g, false); }
    else for (let q = 0; q < 6; q++) V2.box(0.36, 0.36, 0.36, boxes[q], -0.9 + (q % 3) * 0.9, Y0 + 1.06 + Math.floor(q / 3) * 0.38, 0.4 + (q % 2) * 0.3, A.IN.g, false);
    A.solid(3, 0.8, 1.0, sh.c, 0, -hd + 2.2); A.npc(sh.c, 0, -hd + 1.3, 0); A.model('CashRegister_01', 0.8, -hd + 2.2, Math.PI, { y: 1.0, h: 0.42 });
    A.npc(['#2f6bff', '#ff4d8b', '#14c79a'][Math.floor(Math.random() * 3)], -1.6, 2.6, Math.random() * 6).userData.wander = true;
    talk(-1.8, -hd + 3.2, 'clerk', LINES.clerk); job(1.9, -hd + 3.2, b, 'a cashier', 45, '🛒');
    A.room({ u: 0, v: -hd + 3.3, r: 2, label: () => (cat ? `🛍️ Shop at ${sh.name}` : `${sh.icon} Order at ${sh.name}`), use: () => (cat ? A.openStore({ n: sh.name, cat }) : A.menu(`${sh.icon} ${sh.name}`, BAKERY)) });
    if (!cat) { // the bakery's glass counter with cakes
      for (let q = 0; q < 4; q++) V2.cyl(0.25, 0.25, 0.25, ['#f4d7b4', '#7a4a2a', '#ff9fb8', '#fff2c8'][q], -1.2 + q * 0.8, Y0 + 1.2, -hd + 2.2, A.IN.g, 14);
    }
  }
  function salonLayout(b) {
    const { hw, hd } = A.IN, V2 = A.IN.V2, Y0 = K.Y0;
    // three styling chairs with mirrors on the left, two wash basins at the back, reception by the door
    for (let q = 0; q < 3; q++) {
      const v = -hd + 2.2 + q * 2.6, u = -hw + 0.4;
      V2.box(0.05, 1.3, 1.0, E.M('#cfe9f7', { roughness: 0.02, metalness: 0.9, emissive: '#6f8fa8', emissiveIntensity: 0.25 }), u, Y0 + 1.6, v, A.IN.g, false);
      V2.box(0.5, 0.06, 1.2, E.M('#f2efe9', { roughness: 0.2 }), u + 0.3, Y0 + 0.95, v, A.IN.g, false);
      const c1 = A.solid(0.7, 0.7, 0.5, '#16181f', u + 1.5, v), c2 = V2.box(0.15, 0.7, 0.7, E.M('#16181f'), u + 1.85, Y0 + 0.85, v, A.IN.g, false);
      if (MOD()) { hide(c1); hide(c2); A.model('BarberShopChair_01', u + 1.5, v, -Math.PI / 2, { h: 1.3 }); }
      A.npc('#ff4d8b', u + 2.2, v + 0.7, -Math.PI / 2);
      A.room({ u: u + 2.4, v, r: 1.3, label: () => '💇 Get a new hairstyle', use: openSalon });
    }
    for (const u of [1.6, 3.6]) { A.solid(1.0, 0.6, 1.0, '#e9edf4', u, -hd + 0.6); const ch = A.solid(0.7, 1.2, 0.5, '#16181f', u, -hd + 1.6); if (MOD()) { hide(ch); A.model('modern_arm_chair_01', u, -hd + 1.7, Math.PI, { fit: 0.85 }); } }
    A.room({ u: 2.6, v: -hd + 2.6, r: 1.4, label: () => '🧴 Hair wash & head massage · $8', use: () => { if (!K.pay(8, '🧴 Glam Salon · hair wash')) return K.say('You need $8.'); K.activity('wash', 'Relaxing hair wash', 6, { hygiene: 6, fun: 1.5, energy: 1 }); } });
    A.solid(2.2, 0.8, 1.0, '#ff4d8b', 2.6, hd - 3.2); A.npc('#ffffff', 2.6, hd - 4, 0);
    A.room({ u: 2.6, v: hd - 2.3, r: 1.4, label: () => '💅 Manicure · $12', use: () => { if (!K.pay(12, '💅 Glam Salon · manicure')) return K.say('You need $12.'); K.activity('nails', 'Getting your nails done', 6, { fun: 2.2, hygiene: 1.5 }); } });
    const so = A.solid(1.8, 0.7, 0.45, '#8a5cff', 3.8, 0.8); if (MOD()) { hide(so); A.model('sofa_02', 3.8, 0.8, -Math.PI / 2, { fit: 1.8 }); } seat(3.8, 0.4, -Math.PI / 2, 0.45, '🪑 Wait on the sofa'); seat(3.8, 1.2, -Math.PI / 2, 0.45, '🪑 Wait on the sofa');
    A.plant(hw - 0.6, hd - 1.2); A.plant(-hw + 0.7, hd - 1.2);
    talk(1.4, hd - 3.6, 'stylist', LINES.stylist); job(3.6, hd - 3.6, b, "a stylist's assistant", 50, '💇');
    for (let q = 0; q < 8; q++) V2.box(0.16, 0.3, 0.16, ['#ff4d8b', '#ffffff', '#8a5cff', '#14c79a'][q % 4], hw - 0.3, Y0 + 1.2 + Math.floor(q / 4) * 0.5, -1 + (q % 4) * 0.35, A.IN.g, false);
  }
  function schoolLayout(b, f) {
    const { hw, hd } = A.IN, V2 = A.IN.V2, Y0 = K.Y0;
    A.elevator(b, f, -hw + 2.5, -hd + 0.3);
    const wall = (u, v, w, d) => A.solid(w, d, 3.6, '#f1e7d4', u, v);
    const desks = (u0, v0, n, m) => { for (let r = 0; r < m; r++) for (let q = 0; q < n; q++) { const u = u0 + q * 1.5, v = v0 + r * 1.5; const d1 = A.solid(0.9, 0.6, 0.75, '#c8a26a', u, v), d2 = V2.box(0.45, 0.45, 0.45, E.M('#2f6bff'), u, Y0 + 0.23, v + 0.55, A.IN.g, false); if (MOD()) { hide(d1); hide(d2); A.model('SchoolDesk_01', u, v, Math.PI); A.model('SchoolChair_01', u, v + 0.6, Math.PI); } } };
    const board = (u, v, txt) => { A.model('standing_chalkboard_01', u + 2.4, v + 1.2, 0, { h: 1.5 }); V2.box(3.4, 1.4, 0.06, E.M('#1f4a33', { roughness: 0.9 }), u, Y0 + 1.8, v, A.IN.g, false); const s = E.textSprite(txt, '#1f4a33', '#ffffff', 3, 0.5); s.position.set(u, Y0 + 1.85, v + 0.05); A.IN.g.add(s); };
    const S = K.S.school || (K.S.school = { classes: 0, grad: false });
    const take = (subj, icon) => () => {
      if (S.grad && subj !== 'Free study') return K.say('🎓 You already graduated! You can still come for free study.');
      K.activity('class', `${icon} In ${subj} class`, 10, { fun: 0.8, energy: -0.4 });
      setTimeout(() => { S.classes++; K.save(); if (!S.grad && S.classes >= 6) { S.grad = true; K.save(); K.notify('🎓 You graduated from LSP High School! A $300 scholarship has been paid to you.'); K.receive(300, '🎓 Scholarship'); } else if (!S.grad) K.say(`📚 Class done! ${S.classes}/6 classes to graduate.`, 3000); }, 10200);
    };
    if (f === 0) {
      // lobby with reception and lockers, two classrooms down the sides
      A.solid(4, 1, 1.1, '#7a1f1f', 0, hd - 4.5); A.npc('#7a1f1f', 0, hd - 5.3, 0);
      for (let q = 0; q < 10; q++) V2.box(0.55, 1.9, 0.5, E.M(['#2f6bff', '#d61f30'][q % 2], { metalness: 0.3, roughness: 0.5 }), -5 + q * 0.6 + (q >= 5 ? 4.6 : 0), Y0 + 0.95, hd - 0.45, A.IN.g, false);
      wall(-hw / 2 - 0.5, -1.2, 0.2, hd * 2 - 6); wall(hw / 2 + 0.5, -1.2, 0.2, hd * 2 - 6);
      board(-hw + 4.5, -hd + 0.15, 'MATHS  2 + 2 = 4'); desks(-hw + 2.2, -hd + 2.5, 4, 2); A.npc('#5a6472', -hw + 4.5, -hd + 1.0, 0);
      board(hw - 4.5, -hd + 0.15, 'SCIENCE  H₂O = water'); desks(hw - 6.8, -hd + 2.5, 4, 2); A.npc('#0f7a52', hw - 4.5, -hd + 1.0, 0);
      A.room({ u: -hw + 4.5, v: -hd + 6, r: 2, label: () => `📐 Take a Maths class${S.grad ? '' : ` (${S.classes}/6)`}`, use: take('Maths', '📐') });
      A.room({ u: hw - 4.5, v: -hd + 6, r: 2, label: () => `🔬 Take a Science class${S.grad ? '' : ` (${S.classes}/6)`}`, use: take('Science', '🔬') });
      talk(-hw + 4.5, -hd + 2.2, 'teacher', LINES.teacher);
      for (let q = 0; q < 4; q++) seat(-hw + 2.2 + q * 1.5, -hd + 3.1, Math.PI, 0.45, '🪑 Sit at a desk');
      A.room({ u: 0, v: hd - 3.2, r: 1.6, label: () => '🍎 School cafeteria', use: () => A.menu('🍎 Cafeteria', [['🍕', 'Pizza slice', 3, { hunger: 22 }], ['🥪', 'Sandwich', 3, { hunger: 20 }], ['🍎', 'Apple', 1, { hunger: 8 }], ['🥛', 'Milk', 1, { energy: 6 }]]) });
      for (let q = 0; q < 4; q++) A.npc(['#2f6bff', '#ff4d8b', '#14c79a', '#ffb31a'][q], -hw + 2.2 + q * 1.5, -hd + 3.0, Math.PI);
    } else {
      // library, art room and computer lab
      for (let q = 0; q < 4; q++) { A.solid(3.2, 0.6, 2.2, '#8b5a33', -hw + 3.5 + (q % 2) * 4, -hd + 1 + Math.floor(q / 2) * 3.4); for (let k = 0; k < 10; k++) V2.box(0.2, 0.35, 0.3, ['#d61f30', '#2f6bff', '#14c79a', '#ffb31a'][k % 4], -hw + 2.1 + (q % 2) * 4 + k * 0.3, Y0 + 1.2 + (k % 2) * 0.6, -hd + 1.35 + Math.floor(q / 2) * 3.4, A.IN.g, false); }
      A.room({ u: -hw + 5.5, v: -hd + 6, r: 2, label: () => '📖 Read in the library', use: take('Free study', '📖') });
      board(hw - 4.5, -hd + 0.15, 'ART  draw what you see'); desks(hw - 6.8, -hd + 2.5, 4, 2);
      A.room({ u: hw - 4.5, v: -hd + 6, r: 2, label: () => `🎨 Take an Art class${S.grad ? '' : ` (${S.classes}/6)`}`, use: take('Art', '🎨') });
      for (let q = 0; q < 5; q++) { A.solid(1.2, 0.7, 0.75, '#e9edf4', -3 + q * 1.5, hd - 3); V2.box(0.6, 0.4, 0.05, E.M('#05070c', { emissive: '#4f6bd8', emissiveIntensity: 0.9 }), -3 + q * 1.5, Y0 + 1.0, hd - 3.2, A.IN.g, false); }
      A.room({ u: 0, v: hd - 4.6, r: 2, label: () => `💻 Take a Coding class${S.grad ? '' : ` (${S.classes}/6)`}`, use: take('Coding', '💻') });
    }
    A.plant(hw - 0.8, hd - 0.8); A.plant(-hw + 0.8, hd - 0.8);
  }

  /* ---------------- hotels, offices, cafés, restaurants, gyms ---------------- */
  const MENUS = {
    cafe: [['☕', 'Latte', 4, { energy: 14 }], ['🥐', 'Croissant', 3, { hunger: 14 }], ['🧁', 'Muffin', 3, { hunger: 10, fun: 4 }], ['🥪', 'Toastie', 6, { hunger: 26 }], ['🍵', 'Tea', 3, { energy: 8 }], ['🍰', 'Cheesecake', 5, { hunger: 16, fun: 6 }]],
    restaurant: [['🍝', 'Pasta', 12, { hunger: 45 }], ['🥩', 'Steak & chips', 18, { hunger: 60 }], ['🍛', 'Curry & rice', 11, { hunger: 48 }], ['🌮', 'Tacos', 9, { hunger: 36, fun: 4 }], ['🥗', 'Salad', 8, { hunger: 28, hygiene: 2 }], ['🍮', 'Dessert', 6, { fun: 8, hunger: 10 }], ['🥤', 'Soft drink', 3, { energy: 8 }]],
    hotel: [['🍳', 'Full breakfast', 14, { hunger: 55, energy: 6 }], ['🍲', 'Soup of the day', 8, { hunger: 30 }], ['🍷', 'Mocktail', 7, { fun: 10 }], ['🍰', 'Cake', 6, { fun: 6, hunger: 12 }]],
  };
  const tables = (V2, Y0, list, cols, kind) => { if (MOD()) { for (const [u, v] of list) { const t = A.solid(1.1, 1.1, 0.76, cols[0], u, v); hide(t); if (kind === 'cafe') A.model('outdoor_table_chair_set_01', u, v, Math.PI / 2, { fit: 1.7 }); else { A.model('dining_table', u, v, 0, { fit: 1.3 }); A.model('dining_chair_02', u - 0.85, v, Math.PI / 2); A.model('dining_chair_02', u + 0.85, v, -Math.PI / 2); } } return; }
    for (const [u, v] of list) { A.solid(1.1, 1.1, 0.76, cols[0], u, v); for (const [cu, cv] of [[-0.8, 0], [0.8, 0]]) V2.box(0.45, 0.45, 0.45, E.M(cols[1]), u + cu, Y0 + 0.23, v + cv, A.IN.g, false); V2.cyl(0.08, 0.08, 0.14, '#ffffff', u, Y0 + 0.83, v, A.IN.g, 10); } };
  function hotelLayout(b, f) {
    const { hw, hd } = A.IN, V2 = A.IN.V2, Y0 = K.Y0, S = K.S;
    A.elevator(b, f, -hw + 2.5, -hd + 0.3);
    if (f === 0) {
      A.solid(5, 1.1, 1.1, '#6b4a2f', 0, -hd + 3); A.npc('#16203d', -1, -hd + 2.2, 0); A.npc('#16203d', 1.2, -hd + 2.2, 0);
      V2.box(4, 0.08, 0.6, E.M('#d4af37', { metalness: 0.8, roughness: 0.3 }), 0, Y0 + 1.15, -hd + 3, A.IN.g, false);
      talk(-2.2, -hd + 4.2, 'receptionist', LINES.receptionist); job(2.4, -hd + 4.2, b, 'a receptionist', 55, '🛎️');
      A.room({ u: 0, v: -hd + 4.4, r: 2, label: () => (S.hotelRoom === b.id ? `🛎️ Your room is on floor 1 (take the lift)` : '🛎️ Book a room · $60 (sleep and shower)'), use: () => {
        if (S.hotelRoom === b.id) return K.say('🔑 Your room is on floor 1. Take the lift.');
        if (!K.pay(60, `🏨 ${b.name} · one night`)) return K.say('You need $60 for a room.'); S.hotelRoom = b.id; K.save(); K.say(`🔑 Room booked at ${b.name}! Take the lift to floor 1.`, 3500); } });
      for (const [u, v] of [[-hw + 3, 2], [-hw + 3, 5]]) { const s1 = A.solid(2.4, 0.9, 0.45, '#8a5cff', u, v), s2 = A.solid(0.9, 0.9, 0.6, '#8a5cff', u + 1.6, v); if (MOD()) { hide(s1); hide(s2); A.model('sofa_02', u - 0.6, v, Math.PI / 2); A.model('ArmChair_01', u + 1.6, v, -Math.PI / 2); A.model('modern_coffee_table_01', u + 0.5, v, 0, { fit: 1.0 }); A.model('throw_pillows_01', u - 0.75, v, Math.PI / 2, { y: 0.35, fit: 0.9 }); } seat(u - 0.6, v - 0.45, Math.PI / 2, 0.45); seat(u - 0.6, v + 0.45, Math.PI / 2, 0.45); seat(u + 1.6, v, -Math.PI / 2, 0.47); }
      if (MOD()) for (const cv of [-2, 3]) A.model('Chandelier_01', 0, cv, 0, { y: 3.4 - 0.9, h: 0.9, shadow: false });
      V2.box(4, 0.02, 3, E.M('#7a1f1f', { roughness: 0.95 }), 0, Y0 + 0.01, 1, A.IN.g, false);
      tables(V2, Y0, [[hw - 3, 0], [hw - 3, 3], [hw - 3, 6], [hw - 6, 3]], ['#f2efe9', '#16203d']);
      A.room({ u: hw - 4.5, v: hd - 3, r: 2, label: () => '🍽️ Hotel restaurant', use: () => A.menu(`🍽️ ${b.name} restaurant`, MENUS.hotel) });
      if (b.dist === 'Palm Bay' || b.pool) { V2.box(6, 0.05, 3, E.M('#2aa6d6', { roughness: 0.05, metalness: 0.2, emissive: '#0a5a7a', emissiveIntensity: 0.4 }), -hw + 5, Y0 + 0.03, hd - 3, A.IN.g, false); A.room({ u: -hw + 5, v: hd - 3, r: 3, label: () => '🏊 Swim in the pool', use: () => K.activity('swim', '🏊 Swimming', 8, { fun: 2.5, hygiene: 1.5, energy: -0.6 }) }); }
      for (const [u, v] of [[hw - 1, -hd + 1], [-hw + 1, hd - 1], [hw - 1, hd - 1]]) A.plant(u, v);
    } else {
      // your room: a proper double bed, bedside tables and lamps, a TV, an armchair, and a bathroom
      const mine = () => S.hotelRoom === b.id, bx = 2.2, bz = -hd + 0.2;
      A.solid(2.0, 2.1, 0.55, '#f2f2ee', bx, bz + 1.05).visible = !MOD();
      if (MOD()) { A.model('old_bed_frame', bx - 0.47, bz + 1.0, 0, { h: 1.0 }); A.model('old_bed_frame', bx + 0.47, bz + 1.0, 0, { h: 1.0 }); }
      V2.box(1.86, 0.22, 1.92, E.M('#ffffff', { roughness: 0.9 }), bx, Y0 + 0.5, bz + 1.06, A.IN.g, false);
      V2.box(1.9, 0.08, 1.3, E.M('#2f4f7a', { roughness: 0.95 }), bx, Y0 + 0.64, bz + 1.4, A.IN.g, false);
      for (const px of [-0.45, 0.45]) V2.box(0.62, 0.14, 0.36, E.M('#f7f5ef', { roughness: 0.95 }), bx + px, Y0 + 0.69, bz + 0.35, A.IN.g, false);
      for (const sx of [-1, 1]) { A.model('side_table_01', bx + sx * 1.35, bz + 0.35, 0, { fit: 0.5 }); A.model('ceramic_vase_01', bx + sx * 1.35, bz + 0.35, 0, { y: 0.45, h: 0.3 }); }
      bed(bx, bz + 0.3, 0, () => (mine() ? '😴 Sleep in your room' : '🔒 Book a room at reception first'), (spot) => (mine() ? K.activity('sleep', '😴 Sleeping in your hotel room', 14, { energy: 6, fun: 0.3 }, spot) : K.say('🔒 Book a room at reception on the ground floor first.')));
      A.model('Television_01', bx, 2.6, Math.PI, { y: 0.55, fit: 0.7 }); A.model('drawer_cabinet', bx, 3.0, Math.PI, { h: 0.55, fit: 1.2 });
      A.model('modern_arm_chair_01', bx + 2.4, 1.6, -Math.PI * 0.75, { fit: 0.85 }); seat(bx + 2.4, 1.6, -Math.PI * 0.75, 0.47);
      // bathroom: a wall, a toilet, a basin and mirror, a glass shower
      const bu = -3.4; A.solid(0.15, 4.6, 3.0, '#f4f4f0', bu + 1.9, -hd + 2.3); V2.box(3.8, 0.02, 4.6, E.M('#d9dde2', { roughness: 0.3 }), bu, Y0 + 0.02, -hd + 2.3, A.IN.g, false);
      fixtures(bu - 0.9, -hd + 0.45, bu + 0.9, -hd + 0.45, bu, -hd + 3.6, mine);
      A.plant(hw - 0.8, hd - 0.8);
    }
  }
  function officeLayout(b, f) {
    const { hw, hd } = A.IN, V2 = A.IN.V2, Y0 = K.Y0, S = K.S;
    A.elevator(b, f, -hw + 2.5, -hd + 0.3);
    if (f === 0) {
      A.solid(4, 1, 1.1, '#e9edf4', 0, -hd + 3.2); A.npc('#16203d', 0, -hd + 2.4, 0);
      for (const u of [-2.4, 2.4]) A.solid(0.25, 1.6, 1, '#c9ced6', u, 1);
      for (const [u, v] of [[hw - 3, 2], [hw - 3, 5]]) A.solid(2.4, 0.9, 0.45, '#2b3350', u, v);
      const sg = E.textSprite(`🏢 ${b.name}`, '#16203d', '#ffffff', 5, 0.7); sg.position.set(0, Y0 + 2.6, -hd + 0.3); A.IN.g.add(sg);
      A.room({ u: 0, v: -hd + 4.4, r: 2, label: () => '💼 Reception: jobs here', use: () => K.say(`💼 ${b.name} is hiring! Take the lift to an office floor and work a shift at a free desk.`, 4000) });
      for (const [u, v] of [[hw - 1, -hd + 1], [-hw + 1, hd - 1], [hw - 1, hd - 1]]) A.plant(u, v);
    } else {
      // open-plan office: rows of desks with screens, people at work, a meeting table
      const cols = Math.max(2, Math.floor((hw * 2 - 4) / 2.6)), rows = Math.max(2, Math.floor((hd * 2 - 6) / 3));
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const u = -hw + 2.4 + c * 2.6, v = -hd + 3.2 + r * 3; if (u < -hw + 4 && v < -hd + 4) continue;
        const dk = A.solid(1.6, 0.8, 0.75, '#e9edf4', u, v); if (MOD()) { hide(dk); A.model('metal_office_desk', u, v, Math.PI, { s: 0.85 }); if ((r + c) % 2) A.model('classic_laptop', u + 0.4, v, Math.PI, { y: 0.67, fit: 0.42 }); }
        V2.box(0.7, 0.42, 0.04, E.M('#05070c', { emissive: '#4f6bd8', emissiveIntensity: 0.8 }), u - 0.2, Y0 + 0.92, v - 0.2, A.IN.g, false);
        V2.box(0.5, 0.5, 0.5, E.M('#16181f'), u, Y0 + 0.25, v + 0.7, A.IN.g, false);
        if ((r + c) % 3) A.npc(['#2f6bff', '#5a6472', '#ffffff', '#16203d'][(r + c) % 4], u, v + 0.9, Math.PI); else seat(u, v + 0.75, Math.PI, 0.45, '🪑 Sit at the desk');
      }
      A.solid(3.6, 1.6, 0.75, '#6b4a2f', hw - 3, hd - 3);
      const ready = () => !S.workAt || K.absMin() - S.workAt >= 60, pay = () => Math.round(70 * (S.school && S.school.grad ? 1.4 : 1));
      A.room({ u: -hw + 4.5, v: hd - 2.4, r: 2, label: () => (ready() ? `💼 Work a shift · earn $${pay()}` : '💼 You worked recently. Come back in an hour.'), use: () => {
        if (!ready()) return K.say('☕ Take a break. You can work another shift in an hour (game time).');
        S.workAt = K.absMin(); K.save(); const p = pay(); K.activity('work', `💼 Working at ${b.name}`, 12, { energy: -0.7, fun: -0.2 }); setTimeout(() => K.receive(p, `💼 Shift at ${b.name}`), 12200); } });
      A.solid(0.5, 0.5, 1.2, '#2f6bff', hw - 0.6, -hd + 3); A.room({ u: hw - 1.6, v: -hd + 3, r: 1.3, label: () => '🥤 Water cooler', use: () => K.activity('drink', 'Having a drink of water', 2, { energy: 3 }) });
    }
  }
  // a white toilet, a basin with a mirror, and a glass shower, built from smooth shapes
  function fixtures(tu, tv, su, sv, shu, shv, mine) {
    const T = E.T, V2 = A.IN.V2, Y0 = K.Y0, white = E.M('#f7f7f5', { roughness: 0.15, metalness: 0.05 }), chrome = E.M('#d9dde2', { roughness: 0.15, metalness: 0.9 }), g = A.IN.g;
    const lathe = (pts, x, y, z) => { const m = new T.Mesh(new T.LatheGeometry(pts.map(([r, h]) => new T.Vector2(r, h)), 24), white); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    lathe([[0.001, 0], [0.13, 0], [0.12, 0.2], [0.17, 0.36], [0.2, 0.42], [0.19, 0.44], [0.001, 0.44]], tu, Y0, tv + 0.1).scale.set(1, 1, 1.25);
    V2.box(0.42, 0.38, 0.18, white, tu, Y0 + 0.6, tv - 0.15, g, false); V2.box(0.4, 0.03, 0.48, white, tu, Y0 + 0.455, tv + 0.12, g, false);
    A.IN.cols.push([tu - 0.25, tv - 0.3, tu + 0.25, tv + 0.4]);
    A.room({ u: tu, v: tv + 0.9, r: 0.9, label: () => (mine() ? '🚽 Use the toilet' : '🔒 Book a room first'), use: () => { if (!mine()) return K.say('🔒 Book a room first.'); const [x, z] = A.w2(tu, tv + 0.25); K.activity('toilet', 'Using the toilet', 3, { hygiene: 4 }, { x, z, face: (A.IN.b.s < 0 ? Math.PI : 0), sit: true, abs: true, seatY: 0.45 }); } });
    lathe([[0.06, 0], [0.06, 0.62], [0.1, 0.7], [0.28, 0.8], [0.3, 0.86], [0.001, 0.86]], su, Y0, sv + 0.12);
    V2.cyl(0.015, 0.015, 0.18, chrome, su, Y0 + 0.95, sv - 0.1, g, 8); V2.box(0.6, 0.8, 0.03, E.M('#cfe9f7', { roughness: 0.02, metalness: 0.95 }), su, Y0 + 1.5, sv - 0.33, g, false);
    A.IN.cols.push([su - 0.3, sv - 0.2, su + 0.3, sv + 0.42]);
    A.room({ u: su, v: sv + 0.9, r: 0.9, label: () => '🧼 Wash your hands', use: () => K.activity('wash', 'Washing your hands', 2, { hygiene: 3 }) });
    // shower: a tray, two glass walls, a head
    V2.box(1.1, 0.08, 1.1, white, shu, Y0 + 0.04, shv, g, false);
    const glass = new T.MeshPhysicalMaterial({ color: '#dff1fa', roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.35, metalness: 0 });
    V2.box(1.1, 2.0, 0.03, glass, shu, Y0 + 1.04, shv + 0.55, g, false); V2.box(0.03, 2.0, 1.1, glass, shu + 0.55, Y0 + 1.04, shv, g, false);
    V2.cyl(0.11, 0.11, 0.03, chrome, shu - 0.3, Y0 + 2.1, shv - 0.3, g, 16);
    A.room({ u: shu, v: shv, r: 1.0, label: () => (mine() ? '🚿 Take a shower' : '🔒 Book a room first'), use: () => (mine() ? K.activity('shower', '🚿 Showering', 5, { hygiene: 16 }) : K.say('🔒 Book a room first.')) });
  }
  function eatLayout(b) {
    const { hw, hd } = A.IN, V2 = A.IN.V2, Y0 = K.Y0, cafe = b.type === 'isl-cafe';
    A.solid(Math.min(6, hw * 1.2), 1, 1.05, cafe ? '#6b4a2f' : '#16203d', 0, -hd + 2.2); A.npc(cafe ? '#6b4a2f' : '#ffffff', 0, -hd + 1.3, 0);
    for (let q = 0; q < 4; q++) V2.cyl(0.18, 0.18, 0.3, ['#f4d7b4', '#7a4a2a', '#ff9fb8', '#fff2c8'][q], -1.2 + q * 0.8, Y0 + 1.2, -hd + 2.2, A.IN.g, 12);
    const spots = []; for (let u = -hw + 2.2; u < hw - 1.5; u += 3) for (let v = -hd + 5.5; v < hd - 1.8; v += 2.8) spots.push([u, v]);
    tables(V2, Y0, spots.slice(0, 14), cafe ? ['#c8a26a', '#2f6b4f'] : ['#f2efe9', '#7a1f1f'], cafe ? 'cafe' : 'rest');
    spots.slice(0, 14).forEach(([u, v], k) => { if (k % 2 === 0) A.npc(['#2f6bff', '#ff4d8b', '#14c79a', '#ffb31a'][k % 4], u - 0.8, v, Math.PI / 2); });
    A.room({ u: 0, v: -hd + 3.4, r: 2, label: () => `${cafe ? '☕' : '🍽️'} Order at ${b.name}`, use: () => A.menu(`${cafe ? '☕' : '🍽️'} ${b.name}`, MENUS[cafe ? 'cafe' : 'restaurant']) });
    talk(-2.4, -hd + 3.4, 'waiter', LINES.waiter); job(2.6, -hd + 3.4, b, cafe ? 'a barista' : 'a waiter', 50, cafe ? '☕' : '🍽️');
    // the kitchen behind the counter: cookers, a microwave, a cabinet and a chef
    for (const ku of [-hw + 1.2, -hw + 2]) A.model('electric_stove', ku, -hd + 0.45, 0, { h: 0.9 });
    A.model('drawer_cabinet', hw - 1.2, -hd + 0.4, 0, { h: 1.9 }); A.model('vintage_microwave', -hw + 3.2, -hd + 0.45, 0, { y: 0.9, fit: 0.55 });
    A.solid(1.4, 0.6, 0.9, '#c9ced6', -hw + 3.2, -hd + 0.45); A.npc('#ffffff', -hw + 2, -hd + 1.3, Math.PI, '#ffffff');
    for (const [u, v] of spots.slice(0, 14)) { seat(u - 0.85, v, Math.PI / 2, 0.47); seat(u + 0.85, v, -Math.PI / 2, 0.47); }
    A.plant(hw - 0.8, hd - 0.8); A.plant(-hw + 0.8, hd - 0.8);
  }
  function gymLayout(b) {
    const { hw, hd } = A.IN, V2 = A.IN.V2, Y0 = K.Y0;
    for (let q = 0; q < Math.min(6, Math.floor((hw * 2 - 3) / 1.6)); q++) { const u = -hw + 1.8 + q * 1.6; A.solid(0.9, 1.9, 0.3, '#16181f', u, -hd + 2); V2.box(0.8, 0.5, 0.06, E.M('#05070c', { emissive: '#14c79a', emissiveIntensity: 0.7 }), u, Y0 + 1.4, -hd + 1.1, A.IN.g, false); }
    for (let q = 0; q < 3; q++) { const v = 0 + q * 2.6; A.solid(0.6, 1.8, 0.45, '#2b2f36', hw - 3, v); V2.cyl(0.25, 0.25, 0.06, '#16181f', hw - 3.7, Y0 + 1.2, v, A.IN.g, 14); V2.cyl(0.25, 0.25, 0.06, '#16181f', hw - 2.3, Y0 + 1.2, v, A.IN.g, 14); }
    V2.box(0.05, 2, hd * 1.2, E.M('#cfe9f7', { roughness: 0.02, metalness: 0.9 }), -hw + 0.1, Y0 + 1.4, 1, A.IN.g, false);
    for (let q = 0; q < 3; q++) A.npc(['#d61f30', '#2f6bff', '#16203d'][q], -hw + 1.8 + q * 1.6, -hd + 2.9, Math.PI);
    talk(-hw + 1.8, -hd + 3.6, 'trainer', LINES.trainer); job(-hw + 4, hd - 2, b, 'a personal trainer', 55, '🏋️');
    A.room({ u: 0, v: -hd + 3.6, r: 2.2, label: () => '🏋️ Work out · $5', use: () => { if (!K.pay(5, `🏋️ ${b.name}`)) return K.say('You need $5.'); K.activity('gym', '🏋️ Working out', 10, { fun: 1.5, energy: -0.8, hygiene: -0.6 }); } });
    A.room({ u: hw - 3, v: hd - 2, r: 1.6, label: () => '🥤 Protein shake · $4', use: () => A.menu('🥤 Shake bar', [['🥤', 'Protein shake', 4, { hunger: 18, energy: 8 }], ['🍌', 'Banana', 1, { hunger: 8 }]]) });
  }

  /* ---------------- hairstyles ---------------- */
  const STYLES = [['short', 'Classic short', 15], ['buzz', 'Buzz cut', 10], ['long', 'Long hair', 30], ['pony', 'Ponytail', 25], ['bun', 'Top bun', 25], ['afro', 'Afro', 35], ['mohawk', 'Mohawk', 30], ['spiky', 'Spiky', 20], ['curly', 'Curly', 30], ['bald', 'Shaved', 10]];
  const COLORS = [['#1b1210', 'Black'], ['#3a2416', 'Dark brown'], ['#6b4a2f', 'Brown'], ['#c8a26a', 'Blonde'], ['#e8d9b0', 'Platinum'], ['#a8432a', 'Ginger'], ['#d61f30', 'Red'], ['#2f6bff', 'Blue'], ['#ff4d8b', 'Pink'], ['#8a5cff', 'Purple'], ['#14c79a', 'Mint'], ['#9aa0a8', 'Silver']];
  function look() { return K.S.look || null; }
  function applyLook(m, L) {
    if (m && m.userData.real && L) { const key = 'r' + L.style + L.color; if (m.userData.lookKey !== key) { m.userData.lookKey = key; m.userData.real.setHair(L.style, L.color); } return; }
    const hair = m && m.userData.hair; if (!hair || !L) return;
    const T = E.T, key = L.style + L.color; if (m.userData.lookKey === key) return; m.userData.lookKey = key;
    if (!hair.userData.own) { hair.material = new T.MeshStandardMaterial({ color: L.color, roughness: 0.85 }); hair.userData.own = true; }
    hair.material.color.set(L.color);
    for (const c of hair.children.slice()) { hair.remove(c); c.geometry.dispose(); }
    const s0 = hair.userData.base || 1, y0 = hair.userData.y0 || 1.79; hair.visible = L.style !== 'bald'; hair.scale.setScalar(s0); hair.position.y = y0;
    const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => { const p = new T.Mesh(geo, hair.material); p.position.set(x, y, z); p.scale.set(sx, sy, sz); p.rotation.x = rx; p.castShadow = true; hair.add(p); return p; };
    switch (L.style) {
      case 'buzz': hair.scale.set(0.99 * s0, 0.82 * s0, 0.99 * s0); hair.position.y = y0 - 0.012; break;
      case 'long': add(new T.BoxGeometry(0.4, 0.42, 0.12), 0, -0.18, -0.15); add(new T.BoxGeometry(0.08, 0.34, 0.2), -0.19, -0.14, -0.04); add(new T.BoxGeometry(0.08, 0.34, 0.2), 0.19, -0.14, -0.04); break;
      case 'pony': add(new T.CylinderGeometry(0.05, 0.035, 0.32, 8), 0, -0.1, -0.24, 1, 1, 1, 0.5); add(new T.SphereGeometry(0.05, 8, 6), 0, 0.04, -0.21); break;
      case 'bun': add(new T.SphereGeometry(0.1, 12, 8), 0, 0.17, -0.06); break;
      case 'afro': { const g = new T.IcosahedronGeometry(0.27, 2), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const f = 1 + (Math.sin(q.getX(k) * 61) * Math.sin(q.getY(k) * 53) * Math.sin(q.getZ(k) * 47)) * 0.07; q.setXYZ(k, q.getX(k) * f, q.getY(k) * f, q.getZ(k) * f); } g.computeVertexNormals(); add(g, 0, 0.13, -0.09); break; }
      case 'mohawk': hair.scale.set(0.98 * s0, 0.7 * s0, 0.98 * s0); add(new T.BoxGeometry(0.06, 0.16, 0.34), 0, 0.17, -0.02); break;
      case 'spiky': for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; add(new T.ConeGeometry(0.045, 0.14, 6), Math.cos(a) * 0.1, 0.15, Math.sin(a) * 0.1 - 0.02); } add(new T.ConeGeometry(0.05, 0.16, 6), 0, 0.2, 0); break;
      case 'curly': for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; add(new T.SphereGeometry(0.075, 8, 6), Math.cos(a) * 0.17, 0.05 + (k % 2) * 0.05, Math.sin(a) * 0.17 - 0.02); } add(new T.SphereGeometry(0.1, 8, 6), 0, 0.15, 0); break;
      default: break;
    }
  }
  function openSalon() {
    const cur = look() || { style: 'short', color: '#2b1b12' }, pick = { style: cur.style, color: cur.color };
    const F = E.getF();
    const draw = () => {
      const st = STYLES.find((s) => s[0] === pick.style), price = (pick.style !== cur.style ? st[2] : 0) + (pick.color !== cur.color ? 10 : 0);
      K.openUi(`<div class="lf-top"><h3>💇 Glam Salon & Barber</h3><span class="pill">${K.fmt$(K.S.cash)}</span><button class="x" data-ui="close" data-sx="1">✕</button></div><div class="lf-body" style="max-width:520px">
        <p class="muted" style="margin:0 0 8px">Pick a style and a colour. You can see it on yourself right away.</p>
        <b>Hairstyle</b><div class="rp-cats" style="flex-wrap:wrap;margin:6px 0 12px">${STYLES.map(([id, n, p]) => `<button data-hs="${id}" class="${pick.style === id ? 'on' : ''}">${n} · $${p}</button>`).join('')}</div>
        <b>Colour</b> <span class="muted">(+$10)</span><div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px">${COLORS.map(([c, n]) => `<button data-hc="${c}" title="${n}" style="width:34px;height:34px;border-radius:50%;border:3px solid ${pick.color === c ? '#16203d' : '#fff'};background:${c};box-shadow:0 1px 4px #0003;cursor:pointer"></button>`).join('')}</div>
        <button class="btn gold" data-book="1" ${price === 0 ? 'disabled' : ''}>${price === 0 ? 'That is your current look' : `Get this look · $${price}`}</button></div>`);
      applyLook(F.m, pick);
      document.querySelectorAll('#rp-win [data-hs]').forEach((b) => (b.onclick = () => { pick.style = b.dataset.hs; draw(); }));
      document.querySelectorAll('#rp-win [data-hc]').forEach((b) => (b.onclick = () => { pick.color = b.dataset.hc; draw(); }));
      const x = document.querySelector('#rp-win [data-sx]'); if (x) x.addEventListener('click', () => applyLook(F.m, look() || cur));
      document.querySelector('#rp-win [data-book]').onclick = () => {
        if (!K.pay(price, `💇 Glam Salon · ${st[1]}`)) { K.say(`You need $${price}.`); return; }
        K.closeUi(); K.S.look = { style: pick.style, color: pick.color }; K.save();
        K.activity('hair', '💇 Getting your new look', 5, { fun: 2, hygiene: 2 });
        setTimeout(() => K.notify(`💇 Looking great! New hairstyle: ${st[1]}.`), 5100);
      };
    };
    draw();
  }

  /* ---------------- boxes: carry them home, press E, open them ---------------- */
  const BOX = { held: null, obj: null, open: [], decor: [] };
  function boxMesh(T, s = 1) {
    const g = new T.Group(), card = E.M('#b88a55', { roughness: 0.9 }), tape = E.M('#d9c49a', { roughness: 0.6 });
    const body = new T.Mesh(new T.BoxGeometry(0.62 * s, 0.46 * s, 0.5 * s), card); body.position.y = 0.23 * s; body.castShadow = true; g.add(body);
    const t1 = new T.Mesh(new T.BoxGeometry(0.64 * s, 0.02, 0.12 * s), tape); t1.position.y = 0.465 * s; g.add(t1);
    const lab = new T.Mesh(new T.BoxGeometry(0.18 * s, 0.12 * s, 0.01), E.M('#ffffff')); lab.position.set(0.12 * s, 0.25 * s, 0.252 * s); g.add(lab);
    g.userData.body = body; return g;
  }
  // a small 3D model of the thing in the box
  function itemModel(p) {
    const T = E.T, g = new T.Group(), id = p.id, n = p.name.toLowerCase(), b = (w, h, d, c, x, y, z, o) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), typeof c === 'string' ? E.M(c, o) : c); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    const cy = (r1, r2, h, c, x, y, z, seg = 16) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg), E.M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    if (/print/.test(n)) { b(0.5, 0.22, 0.4, '#e9ebef', 0, 0.11, 0, { roughness: 0.4 }); b(0.44, 0.04, 0.12, '#2b2f36', 0, 0.21, 0.08); b(0.34, 0.01, 0.26, '#ffffff', 0, 0.25, -0.12); b(0.1, 0.03, 0.06, '#14c79a', 0.17, 0.225, 0.15, { emissive: '#14c79a', emissiveIntensity: 0.8 }); b(0.36, 0.06, 0.1, '#cfd3da', 0, 0.06, 0.24); }
    else if (id === 'pc' || /laptop/.test(n)) { b(0.42, 0.02, 0.3, '#b9bec7', 0, 0.02, 0, { metalness: 0.7, roughness: 0.3 }); const s = b(0.42, 0.28, 0.015, '#b9bec7', 0, 0.16, -0.15, { metalness: 0.7, roughness: 0.3 }); s.rotation.x = -0.25; const sc = b(0.38, 0.24, 0.005, '#0b0f1c', 0, 0.16, -0.14, { emissive: '#4f6bd8', emissiveIntensity: 0.9 }); sc.rotation.x = -0.25; }
    else if (/tv/.test(n)) { b(1.3, 0.76, 0.05, '#0b0d12', 0, 0.62, 0, { emissive: '#2f6bff', emissiveIntensity: 0.6 }); b(0.4, 0.04, 0.22, '#2b2f36', 0, 0.02, 0); b(0.06, 0.22, 0.04, '#2b2f36', 0, 0.14, 0); }
    else if (/console/.test(n)) { b(0.36, 0.08, 0.28, '#16181f', 0, 0.04, 0); b(0.16, 0.04, 0.09, '#2b2f36', 0.3, 0.02, 0.1); }
    else if (/head|buds/.test(n)) { const t = new T.Mesh(new T.TorusGeometry(0.12, 0.018, 8, 20, Math.PI), E.M('#16181f')); t.position.y = 0.16; g.add(t); cy(0.06, 0.06, 0.04, '#16181f', -0.12, 0.05, 0).rotation.z = Math.PI / 2; cy(0.06, 0.06, 0.04, '#16181f', 0.12, 0.05, 0).rotation.z = Math.PI / 2; }
    else if (/speaker/.test(n)) cy(0.09, 0.09, 0.26, '#2b3350', 0, 0.13, 0);
    else if (/drone/.test(n)) { b(0.16, 0.05, 0.16, '#e9ebef', 0, 0.06, 0); for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) { b(0.16, 0.015, 0.02, '#2b2f36', x / 2, 0.06, z / 2).rotation.y = Math.atan2(x, z) + Math.PI / 2; cy(0.06, 0.06, 0.005, '#9aa0a8', x, 0.08, z); } }
    else if (/chair/.test(n)) { b(0.48, 0.08, 0.46, '#16181f', 0, 0.48, 0); b(0.46, 0.5, 0.06, '#16181f', 0, 0.8, -0.2); cy(0.03, 0.03, 0.4, '#9aa0a8', 0, 0.24, 0); b(0.5, 0.03, 0.05, '#2b2f36', 0, 0.03, 0); b(0.05, 0.03, 0.5, '#2b2f36', 0, 0.03, 0); }
    else if (/lamp/.test(n)) { cy(0.08, 0.1, 0.02, '#2b2f36', 0, 0.01, 0); cy(0.012, 0.012, 0.36, '#2b2f36', 0, 0.19, 0); const sh = cy(0.04, 0.09, 0.1, '#ffd23f', 0.04, 0.38, 0); sh.rotation.z = -0.5; }
    else if (/watch|tablet|camera|phone|calc/.test(n)) b(0.16, 0.03, 0.22, '#16181f', 0, 0.015, 0, { roughness: 0.2 });
    else if (/ball|football|basket/.test(n)) { const s = new T.Mesh(new T.SphereGeometry(0.11, 16, 12), E.M('#ff8a3d')); s.position.y = 0.11; g.add(s); }
    else if (/book|novel|comic|note/.test(n)) b(0.16, 0.04, 0.22, ['#d61f30', '#2f6bff', '#14c79a', '#ffb31a'][id.length % 4], 0, 0.02, 0);
    else { b(0.3, 0.3, 0.3, '#ffffff', 0, 0.15, 0, { roughness: 0.5 }); const s = E.textSprite(p.icon, 'rgba(0,0,0,0)', '#000', 0.4, 0.4); s.position.y = 0.55; g.add(s); }
    return g;
  }
  const atHome = () => { const S = K.S, F = E.getF(); if (S.home == null) return true; const h = K.curHouse(); return h && K.insideB(h, F.x, F.z); };
  function boxTick(dt) {
    const S = K.S, F = E.getF(); if (!F || !F.m) return;
    const n = (S.boxes || []).length, foot = E.G.mode === 'foot';
    if (n && !BOX.held) { BOX.held = new E.T.Group(); F.m.add(BOX.held); }
    if (BOX.held) {
      const want = foot ? Math.min(3, n) : 0;
      while (BOX.held.children.length < want) { const m = boxMesh(E.T, 1); m.position.set(0, BOX.held.children.length * 0.47, 0); BOX.held.add(m); }
      while (BOX.held.children.length > want) BOX.held.remove(BOX.held.children[BOX.held.children.length - 1]);
      BOX.held.position.set(0, 0.98, 0.42); BOX.held.visible = want > 0;
    }
    if (!BOX.obj) BOX.obj = K.obj({ x: 0, z: 0, r: 2.2, when: () => (K.S.boxes || []).length > 0 && E.G.mode === 'foot' && atHome() && !BOX.busy, label: () => { const p = K.PRODUCTS.find((q) => q.id === K.S.boxes[0].pid); return `📦 Open the box: ${p ? p.icon + ' ' + p.name : 'parcel'}${K.S.boxes.length > 1 ? ` (+${K.S.boxes.length - 1} more)` : ''}`; }, use: openBox }, 0, 0);
    BOX.obj.x = F.x; BOX.obj.z = F.z;
    // the open animation: flaps fold back, the thing rises out of the box and turns
    for (let i = BOX.open.length - 1; i >= 0; i--) {
      const o = BOX.open[i]; o.t += dt; const t = o.t;
      o.flaps.forEach((f, k) => (f.rotation[k < 2 ? 'x' : 'z'] = [1, -1, -1, 1][k] * Math.min(1, t * 2.2) * 2.1));
      o.item.position.y = 0.05 + Math.min(1, Math.max(0, (t - 0.4) / 0.8)) * 0.55; o.item.rotation.y += dt * 2.4;
      if (t > 0.5 && !o.puffed) { o.puffed = true; for (let k = 0; k < 14; k++) E.puff(o.g.position.x, 0.8, o.g.position.z, ['#ffd23f', '#ff4d8b', '#14c79a', '#2f6bff'][k % 4], 0.25, 0.9, (Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.2, 1); }
      if (t > 2.6) { // the box goes, the thing stays on the floor
        o.g.remove(o.boxG); o.item.position.y = o.p.furni ? 0.05 : 0.17; o.item.rotation.y = o.h;
        BOX.open.splice(i, 1);
        if (o.p.furni) { E.scene.remove(o.g); } else { K.S.decor = K.S.decor || []; K.S.decor.push({ pid: o.p.id, x: o.g.position.x, z: o.g.position.z, h: o.h }); if (K.S.decor.length > 30) K.S.decor.shift(); K.save(); BOX.decor.push(o.g); }
        BOX.busy = false;
      }
    }
  }
  function openBox() {
    const S = K.S, F = E.getF(), it = (S.boxes || []).shift(); if (!it) return; const p = K.PRODUCTS.find((q) => q.id === it.pid); if (!p) return;
    BOX.busy = true;
    const T = E.T, g = new T.Group(), x = F.x + Math.sin(F.h) * 1.3, z = F.z + Math.cos(F.h) * 1.3; g.position.set(x, 0.17, z); E.scene.add(g);
    const boxG = boxMesh(T, 1.15); g.add(boxG); boxG.userData.body.material = E.M('#b88a55', { roughness: 0.9 });
    // four flaps hinged on the top edges
    const flaps = []; const fm = E.M('#a87a48', { roughness: 0.9 });
    for (const [px, pz, w, d] of [[0, 0.2875, 0.713, 0.28], [0, -0.2875, 0.713, 0.28], [0.3565, 0, 0.28, 0.575], [-0.3565, 0, 0.28, 0.575]]) {
      const pivot = new T.Group(); pivot.position.set(px, 0.53, pz); boxG.add(pivot);
      const f = new T.Mesh(new T.BoxGeometry(w, 0.01, d), fm); f.position.set(px ? -Math.sign(px) * w / 2 : 0, 0, pz ? -Math.sign(pz) * d / 2 : 0); pivot.add(f); flaps.push(pivot);
    }
    const item = itemModel(p); item.position.y = 0.05; g.add(item);
    const h = F.h + Math.PI; BOX.open.push({ g, boxG, flaps, item, p, t: 0, h });
    K.giveItem(p); K.save(); K.hud();
    E.sfx && E.sfx('pop');
    K.say(`📦 You opened it: ${p.icon} ${p.name}!${p.furni ? (S.home != null ? ' It is set up in your house now.' : '') : ' It is in 📱 My stuff, and on the floor here.'}`, 3500);
  }
  function showDecor() {
    for (const g of BOX.decor) E.scene.remove(g); BOX.decor = [];
    for (const d of K.S.decor || []) { const p = K.PRODUCTS.find((q) => q.id === d.pid); if (!p) continue; const g = new E.T.Group(); g.position.set(d.x, 0.17, d.z); const m = itemModel(p); m.position.y = 0.17 - 0.17; m.rotation.y = d.h; g.add(m); E.scene.add(g); BOX.decor.push(g); }
  }

  /* ---------------- emotes: wave, dance, cheer… (G or the 😀 button) ---------------- */
  const EMOTES = [['wave', '👋', 'Wave'], ['dance', '💃', 'Dance'], ['cheer', '🙌', 'Cheer'], ['clap', '👏', 'Clap'], ['point', '👉', 'Point'], ['phone', '📞', 'Phone call'], ['thumbs', '👍', 'Thumbs up'], ['sit', '🧘', 'Sit on the ground']];
  const EMO = { on: null, t: 0, el: null };
  function emoteMenu(show) {
    if (!EMO.el) {
      const el = document.createElement('div'); el.id = 'rp-emotes';
      el.style.cssText = 'position:absolute;left:50%;bottom:120px;transform:translateX(-50%);display:none;gap:8px;flex-wrap:wrap;justify-content:center;max-width:460px;z-index:30;background:rgba(22,32,61,.85);padding:10px;border-radius:16px';
      el.innerHTML = EMOTES.map(([k, i, n]) => `<button data-emo="${k}" style="border:0;border-radius:12px;padding:8px 10px;background:#fff;font:600 13px system-ui;cursor:pointer">${i} ${n}</button>`).join('');
      (document.querySelector('#s-drive') || document.body).appendChild(el); EMO.el = el;
      el.querySelectorAll('[data-emo]').forEach((b) => (b.onclick = () => { startEmote(b.dataset.emo); emoteMenu(false); }));
    }
    EMO.el.style.display = show ? 'flex' : 'none';
  }
  function startEmote(k) { if (E.G.mode !== 'foot') return; K.stopAct && K.stopAct(); EMO.on = k; EMO.t = 0; const F = E.getF(); EMO.at = [F.x, F.z]; }
  function emoteFrame(dt) {
    const F = E.getF(); if (!EMO.on || !F || !F.m) return; EMO.t += dt;
    const u = F.m.userData, t = EMO.t, a = u.arms, l = u.legs;
    if (Math.hypot(F.x - EMO.at[0], F.z - EMO.at[1]) > 0.3 || E.G.mode !== 'foot' || (EMO.on !== 'dance' && EMO.on !== 'sit' && EMO.on !== 'phone' && t > 4)) { EMO.on = null; a[0].rotation.z = a[1].rotation.z = 0; u.anim = null; return; }
    const s = Math.sin(t * 8);
    // realistic people play real moves
    if (u.real) { u.anim = { wave: 'Celebration', dance: 'Dance_Loop', cheer: 'Celebration', clap: 'Celebration', point: 'Interact', phone: 'Idle_TalkingPhone_Loop', thumbs: 'Yes', sit: 'GroundSit_Idle_Loop' }[EMO.on]; return; }
    switch (EMO.on) {
      case 'wave': a[1].rotation.x = -2.7; a[1].rotation.z = -0.35 + s * 0.35; break;
      case 'dance': a[0].rotation.x = -1.6 + Math.sin(t * 6) * 1.2; a[1].rotation.x = -1.6 - Math.sin(t * 6) * 1.2; l[0].rotation.x = Math.max(0, Math.sin(t * 6)) * -0.6; l[1].rotation.x = Math.max(0, -Math.sin(t * 6)) * -0.6; F.m.position.y += Math.abs(Math.sin(t * 6)) * 0.08; F.m.rotation.y = F.h + Math.sin(t * 3) * 0.5; break;
      case 'cheer': a[0].rotation.x = a[1].rotation.x = -2.9; a[0].rotation.z = 0.3; a[1].rotation.z = -0.3; F.m.position.y += Math.abs(Math.sin(t * 5)) * 0.12; break;
      case 'clap': a[0].rotation.x = a[1].rotation.x = -1.25; a[0].rotation.z = 0.25 + s * 0.2; a[1].rotation.z = -0.25 - s * 0.2; break;
      case 'point': a[1].rotation.x = -1.6; break;
      case 'phone': a[1].rotation.x = -2.5; a[1].rotation.z = 0.55; break;
      case 'thumbs': a[1].rotation.x = -1.3; a[1].rotation.z = -0.15; break;
      case 'sit': l[0].rotation.x = l[1].rotation.x = -1.5; a[0].rotation.x = a[1].rotation.x = 0.35; F.m.position.y -= 0.82; break;
    }
  }

  /* ---------------- plug in ---------------- */
  const PLACES = {
    build(kit) {
      K = kit; E = kit.E; A = window.LSPDriveCity && LSPDriveCity.api; if (!A) return;
      const T = E.T; regMats(T);
      A.addType('megamall', { name: 'LSP Mega Mall', icon: '🛍️', wall: '#f7f4ee', floor: '#ece7de', trim: '#d4af37' }, (b, f) => A.LAYOUT.mall(b, f));
      A.addType('school', { name: 'LSP High School', icon: '🏫', wall: '#f1e7d4', floor: '#c8a26a', trim: '#7a1f1f' }, schoolLayout);
      A.addType('salon', { name: 'Glam Salon & Barber', icon: '💇', wall: '#fff0f5', floor: '#e9e4f5', trim: '#ff4d8b' }, salonLayout);
      for (const sh of SHOPS) if (sh.key !== 'salon') A.addType(sh.key, { name: sh.name, icon: sh.icon, wall: '#f6f7fa', floor: '#e3e6ec', trim: sh.c }, storeLayout);
      A.addType('isl-hotel', { name: 'Hotel', icon: '🏨', wall: '#f7f1e6', floor: '#c9b48a', trim: '#d4af37' }, hotelLayout);
      A.addType('isl-office', { name: 'Office', icon: '🏢', wall: '#f2f4f7', floor: '#9aa3b5', trim: '#2f6bff' }, officeLayout);
      A.addType('isl-cafe', { name: 'Café', icon: '☕', wall: '#f6ede0', floor: '#b08a5f', trim: '#6b4a2f' }, eatLayout);
      A.addType('isl-restaurant', { name: 'Restaurant', icon: '🍽️', wall: '#f3e7e1', floor: '#7a4a2a', trim: '#7a1f1f' }, eatLayout);
      A.addType('isl-gym', { name: 'Gym', icon: '🏋️', wall: '#e9ecef', floor: '#3a3f47', trim: '#14c79a' }, gymLayout);
      A.addType('shopgen', { name: 'Shop', icon: '🛍️', wall: '#f6f7fa', floor: '#e3e6ec', trim: '#2f6bff' }, storeLayout);
      let n = 0;
      for (const B of W.blocks.values()) {
        if (B.school && B.school.name !== 'LSP High School') { const m = B.school; A.addPlace({ id: 'school-' + B.bi + '_' + B.bj, type: 'school', name: m.name, x: m.x, z: m.z, w: m.w, d: m.d, h: 9.3, s: -1, floors: 2, floorNames: ['Ground floor', 'First floor'] }); n++; }
        for (const t of B.b) if (t.enter) {
          const e = t.enter, kind = e.kind, floors = kind === 'hotel' ? 2 : kind === 'office' ? Math.min(4, Math.max(2, Math.floor(t.h / 7))) : 1;
          const base = { id: `${kind}-${B.bi}_${B.bj}_${Math.round(t.x)}`, name: e.name, dist: e.dist, x: t.x, z: t.z, w: t.w, d: t.d, h: t.h, s: t.faceZ, floors, place: kind === 'hotel' || kind === 'office' || kind === 'gym' };
          if (kind === 'shop') A.addPlace({ ...base, type: 'shopgen', shop: { name: e.name, icon: e.icon, c: '#2f6bff', cat: e.cat }, place: false });
          else A.addPlace({ ...base, type: 'isl-' + kind, floorNames: floors > 1 ? Array.from({ length: floors }, (_, i) => (i ? `Floor ${i}` : 'Lobby')) : undefined });
          n++;
        }
      }
      W.enterable = n;
      // the buildings: where their doors are and how big the rooms are
      const mb = W.blocks.get('-1,2'), sb = W.blocks.get('-2,3'), rb = W.blocks.get('-1,4');
      if (mb && mb.mega) { const m = mb.mega; A.addPlace({ id: 'mega', type: 'megamall', name: 'LSP Mega Mall', x: m.x, z: m.z, w: m.w, d: m.d, h: 21, s: 1, floors: 4, stores: MEGA, floorNames: MEGA_FLOORS, dirText: 'LSP MEGA MALL · G: Food court · 1: Fashion & beauty · 2: Tech & games · 3: Cinema & fun' }); }
      if (sb && sb.school) { const m = sb.school; A.addPlace({ id: 'school', type: 'school', x: m.x, z: m.z, w: m.w, d: m.d, h: 9.3, s: -1, floors: 2, floorNames: ['Ground floor', 'First floor'] }); }
      if (rb) for (const sh of SHOPS) if (sh.at) { const a = sh.at; A.addPlace({ id: 'shop-' + sh.key, type: sh.key, name: sh.name, shop: sh, x: a.x, z: a.z, w: a.w, d: a.d, h: 11.6, s: a.s, floors: 1, doorX: a.x + a.w / 2 - 2.2 }); }
      for (const [txt, x, y, z, w, h, bg, fg] of SIGNS) { const s = E.textSprite(txt, bg, fg, w, h); s.position.set(x, y, z); E.scene.add(s); }
      showDecor();
      // emotes: a button by the phone, and the G key
      const hudEl = document.querySelector('#s-drive .hud');
      if (hudEl && !document.querySelector('#rp-emo-btn')) { hudEl.insertAdjacentHTML('beforeend', '<button class="hudpill" id="rp-emo-btn" title="Emotes (G)">😀</button>'); document.querySelector('#rp-emo-btn').onclick = () => emoteMenu(!(EMO.el && EMO.el.style.display === 'flex')); }
      addEventListener('keydown', (e) => { if (e.code === 'KeyG' && window.LSPG && LSPG.isActive && LSPG.isActive('s-drive') && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) emoteMenu(!(EMO.el && EMO.el.style.display === 'flex')); });
    },
    tick(dt) { if (!K || !A) return; try { boxTick(dt); } catch (e) { console.error('boxes', e); } },
    frame() {
      if (!K) return; const F = E.getF();
      if (F && F.m) { const L = look(); if (L) applyLook(F.m, L); }
      if (F && F.m && BOX.held && BOX.held.visible) { const u = F.m.userData; if (u.arms) { u.arms[0].rotation.x = -1.15; u.arms[1].rotation.x = -1.15; } }
      try { emoteFrame(1 / 60); } catch (e) {}
      if (A && A.IN.cinema && A.IN.b) { const t = performance.now() / 700; A.IN.cinema.material.emissive.setHSL((t * 0.05) % 1, 0.5, 0.55 + Math.sin(t * 3) * 0.08); }
    },
  };
  const hook = () => (window.LSPDriveRP && window.LSPDriveCity ? window.LSPDriveRP.ext(PLACES) : setTimeout(hook, 50)); hook();
  window.LSPDrivePlaces = { emote: (k) => startEmote(k), EMOTES, BOX, openBox, applyLook, openSalon: () => openSalon(), SHOPS, MEGA, _kit: () => K };
})();
