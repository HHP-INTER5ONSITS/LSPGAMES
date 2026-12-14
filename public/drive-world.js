/* LSP Drive · the rest of the island (5 km across).
 * Downtown, the off-road park and the airport sit in the middle (drive.js). Around them this file
 * lays out the rest of the road grid and fills every block for its district: midtown towers, mid-rise
 * streets with shops, suburbs of houses with gardens, an industrial zone with warehouses, farms,
 * a forest, a beach town, parks and car parks, a palm-lined coast and a sandy beach all round.
 *
 * Everything is planned up front from a fixed seed (so the town is the same for everyone and the
 * map and walls are known), but the 3D meshes are only built for the part of the island around you
 * and thrown away behind you, a few blocks per frame, so a 5 km island runs in a browser.
 * Far away, each chunk is drawn as a cheap block model until you get close.
 */
(function () {
  'use strict';
  const W = (window.LSPDriveWorld = { ready: false, SPECIAL: new Map(), blocks: new Map(), places: [] });
  let C, T, scene, touch = false;
  const CH = 4; // blocks per chunk side
  const TAU = Math.PI * 2;

  /* ---------- small helpers ---------- */
  function hash(a, b, c) { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hex = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
  const pickR = (r, a) => a[Math.floor(r() * a.length)];

  /* ---------- a fast geometry builder: boxes, quads and prisms straight into arrays ---------- */
  class Bucket {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.col = false; }
    get count() { return this.p.length / 3; }
    vert(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); if (c) { this.col = true; this.c.push(c[0], c[1], c[2]); } else this.c.push(1, 1, 1); }
    quad(a, b, c, d, n, uv, col) { // a b c d counter-clockwise seen from the normal side
      const k = this.count;
      this.vert(a[0], a[1], a[2], n[0], n[1], n[2], uv[0], uv[1], col); this.vert(b[0], b[1], b[2], n[0], n[1], n[2], uv[2], uv[3], col);
      this.vert(c[0], c[1], c[2], n[0], n[1], n[2], uv[4], uv[5], col); this.vert(d[0], d[1], d[2], n[0], n[1], n[2], uv[6], uv[7], col);
      this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    tri(a, b, c, n, uv, col) { const k = this.count; this.vert(a[0], a[1], a[2], n[0], n[1], n[2], uv[0], uv[1], col); this.vert(b[0], b[1], b[2], n[0], n[1], n[2], uv[2], uv[3], col); this.vert(c[0], c[1], c[2], n[0], n[1], n[2], uv[4], uv[5], col); this.i.push(k, k + 1, k + 2); }
    geo() {
      if (!this.p.length) return null;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
      if (this.col) g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
      g.computeBoundingSphere(); g.computeBoundingBox(); return g;
    }
  }
  // uv modes: fac = facade atlas (20 m x 14 m), w = world scale s (origin ox, oz), sid = siding, 0 = none
  function uvSide(m, along, y, s) { if (m === 'fac') return [along / 20, y / 14]; if (m === 'sid') return [along / 4, y / 2.4]; if (m === 'w') return [along / s, y / s]; return [0, 0]; }
  function box(b, x0, y0, z0, x1, y1, z1, m, col, s = 1, ox = 0, oz = 0, noTop, noBottom) {
    const S = m === 'face' ? (al, y) => [al > 0 ? 1 : 0, y > y0 ? 1 : 0] : (al, y) => uvSide(m, al, y, s);
    // +x
    let a0 = S(0, y0), a1 = S(z1 - z0, y1);
    b.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [a0[0], a0[1], a1[0], a0[1], a1[0], a1[1], a0[0], a1[1]], col);
    a1 = S(z1 - z0, y1); b.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [a0[0], a0[1], a1[0], a0[1], a1[0], a1[1], a0[0], a1[1]], col);
    a1 = S(x1 - x0, y1); b.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [a0[0], a0[1], a1[0], a0[1], a1[0], a1[1], a0[0], a1[1]], col);
    b.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [a0[0], a0[1], a1[0], a0[1], a1[0], a1[1], a0[0], a1[1]], col);
    let t;
    if (m === 'w') t = [(x0 - ox) / s, (z1 - oz) / s, (x1 - ox) / s, (z1 - oz) / s, (x1 - ox) / s, (z0 - oz) / s, (x0 - ox) / s, (z0 - oz) / s];
    else if (m === 'fac') t = [0.01, 0.995, 0.01, 0.995, 0.01, 0.995, 0.01, 0.995];
    else t = [0, 0, 1, 0, 1, 1, 0, 1];
    if (!noTop) b.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], t, col);
    if (!noBottom && y0 > 0.3) b.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], t, col);
  }
  const boxC = (b, x, y, z, w, h, d, m, col, s, ox, oz) => box(b, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, m, col, s, ox, oz);
  function flat(b, x0, z0, x1, z1, y, s = 1, ox = 0, oz = 0, col) { b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [(x0 - ox) / s, (z1 - oz) / s, (x1 - ox) / s, (z1 - oz) / s, (x1 - ox) / s, (z0 - oz) / s, (x0 - ox) / s, (z0 - oz) / s], col); }
  // a gable roof over x0..x1 / z0..z1 starting at height y, ridge along x when alongX
  function gable(roof, wall, x0, z0, x1, z1, y, alongX, rise, o, wcol) {
    const nrm = (a, b2, c) => { const ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; return [nx / l, ny / l, nz / l]; };
    if (alongX) {
      const zm = (z0 + z1) / 2, L = x1 - x0 + o * 2, half = (z1 - z0) / 2 + o, sl = Math.hypot(half, rise), yt = y + rise, ye = y - o * rise / half * 0.5;
      const A = [x0 - o, ye, z1 + o], B = [x1 + o, ye, z1 + o], Cc = [x1 + o, yt, zm], D = [x0 - o, yt, zm];
      roof.quad(A, B, Cc, D, nrm(A, B, Cc), [0, 0, L / 2.5, 0, L / 2.5, sl / 2.5, 0, sl / 2.5]);
      const A2 = [x1 + o, ye, z0 - o], B2 = [x0 - o, ye, z0 - o], C2 = [x0 - o, yt, zm], D2 = [x1 + o, yt, zm];
      roof.quad(A2, B2, C2, D2, nrm(A2, B2, C2), [0, 0, L / 2.5, 0, L / 2.5, sl / 2.5, 0, sl / 2.5]);
      wall.tri([x1, y, z1], [x1, y, z0], [x1, yt - 0.05, zm], [1, 0, 0], [0, y / 2.4, (z1 - z0) / 4, y / 2.4, (z1 - z0) / 8, yt / 2.4], wcol);
      wall.tri([x0, y, z0], [x0, y, z1], [x0, yt - 0.05, zm], [-1, 0, 0], [0, y / 2.4, (z1 - z0) / 4, y / 2.4, (z1 - z0) / 8, yt / 2.4], wcol);
    } else {
      const xm = (x0 + x1) / 2, L = z1 - z0 + o * 2, half = (x1 - x0) / 2 + o, sl = Math.hypot(half, rise), yt = y + rise, ye = y - o * rise / half * 0.5;
      const A = [x1 + o, ye, z1 + o], B = [x1 + o, ye, z0 - o], Cc = [xm, yt, z0 - o], D = [xm, yt, z1 + o];
      roof.quad(A, B, Cc, D, nrm(A, B, Cc), [0, 0, L / 2.5, 0, L / 2.5, sl / 2.5, 0, sl / 2.5]);
      const A2 = [x0 - o, ye, z0 - o], B2 = [x0 - o, ye, z1 + o], C2 = [xm, yt, z1 + o], D2 = [xm, yt, z0 - o];
      roof.quad(A2, B2, C2, D2, nrm(A2, B2, C2), [0, 0, L / 2.5, 0, L / 2.5, sl / 2.5, 0, sl / 2.5]);
      wall.tri([x0, y, z1], [x1, y, z1], [xm, yt - 0.05, z1], [0, 0, 1], [0, y / 2.4, (x1 - x0) / 4, y / 2.4, (x1 - x0) / 8, yt / 2.4], wcol);
      wall.tri([x1, y, z0], [x0, y, z0], [xm, yt - 0.05, z0], [0, 0, -1], [0, y / 2.4, (x1 - x0) / 4, y / 2.4, (x1 - x0) / 8, yt / 2.4], wcol);
    }
  }
  function cyl(b, x, y0, z, r, h, seg, col, s = 3) {
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * TAU, a1 = ((k + 1) / seg) * TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), am = (a0 + a1) / 2;
      b.quad([x + c1 * r, y0, z + s1 * r], [x + c0 * r, y0, z + s0 * r], [x + c0 * r, y0 + h, z + s0 * r], [x + c1 * r, y0 + h, z + s1 * r], [Math.cos(am), 0, Math.sin(am)], [(a1 * r) / s, y0 / s, (a0 * r) / s, y0 / s, (a0 * r) / s, (y0 + h) / s, (a1 * r) / s, (y0 + h) / s], col);
      b.tri([x, y0 + h, z], [x + c1 * r, y0 + h, z + s1 * r], [x + c0 * r, y0 + h, z + s0 * r], [0, 1, 0], [0, 0, 0, 0, 0, 0], col);
    }
  }

  /* ---------- realistic trees: trunks with branches and crowns made of leaf cards ---------- */
  let TREEKIT = null;
  W.treeKit = function (T_, canvasTex) {
    if (TREEKIT) return TREEKIT; const Tq = T_; if (!T) T = T_;
    const leafTex = (pine) => canvasTex(512, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h); const R = rng(pine ? 77 : 55);
      // twigs first, then hundreds of leaves, thick in the middle and ragged at the edge
      g.strokeStyle = '#4a3524'; g.lineWidth = 3; for (let k = 0; k < 9; k++) { const a = R() * TAU; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); g.stroke(); }
      const n = pine ? 2600 : 1500;
      for (let k = 0; k < n; k++) {
        const a = R() * TAU, r = Math.pow(R(), 0.6) * 236, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r * (pine ? 0.85 : 1);
        const hue = pine ? 120 + R() * 25 : 78 + R() * 45, l = (pine ? 16 : 22) + R() * (pine ? 16 : 26) - (r / 236) * 4;
        g.save(); g.translate(x, y); g.rotate(pine ? a + Math.PI / 2 + (R() - 0.5) * 0.6 : R() * TAU);
        g.fillStyle = `hsl(${hue},${pine ? 35 : 45 + R() * 15}%,${l}%)`;
        if (pine) g.fillRect(-1, -7, 2.2, 14); else { g.beginPath(); g.ellipse(0, 0, 9 + R() * 5, 4 + R() * 2.5, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,230,.12)'; g.beginPath(); g.ellipse(-2, -1, 4, 1.5, 0, 0, TAU); g.fill(); }
        g.restore();
      }
    });
    const crown = (cy, rad, n, size, seed, flatY) => {
      const b = new Bucket(), R = rng(seed);
      for (let k = 0; k < n; k++) {
        const u = R() * 2 - 1, a = R() * TAU, rr = rad * (0.45 + R() * 0.55), cxk = Math.sqrt(1 - u * u) * Math.cos(a) * rr, czk = Math.sqrt(1 - u * u) * Math.sin(a) * rr, cyk = cy + u * rr * (flatY || 0.75);
        const yaw = R() * TAU, pitch = (R() - 0.5) * 1.6, s2 = size * (0.8 + R() * 0.4), ex = [Math.cos(yaw) * s2 / 2, 0, -Math.sin(yaw) * s2 / 2], ey = [Math.sin(yaw) * Math.sin(pitch) * s2 / 2, Math.cos(pitch) * s2 / 2, Math.cos(yaw) * Math.sin(pitch) * s2 / 2];
        const P = (sx, sy) => [cxk + ex[0] * sx + ey[0] * sy, cyk + ex[1] * sx + ey[1] * sy, czk + ex[2] * sx + ey[2] * sy];
        const v = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], k0 = b.count;
        v.forEach((q, i) => { let nx = q[0], ny = q[1] - cy + rad * 0.35, nz = q[2]; const l = Math.hypot(nx, ny, nz) || 1; b.vert(q[0], q[1], q[2], nx / l, ny / l, nz / l, [0, 1, 1, 0][i], [0, 0, 1, 1][i]); });
        b.i.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3);
      }
      return b.geo();
    };
    const tr = (g, x, y, z, rx = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; };
    const mergeG = (list) => { const b = new Bucket(); for (const geo of list) { const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, idx = geo.index, k = b.count; for (let i = 0; i < p.count; i++) b.vert(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), u ? u.getX(i) : 0, u ? u.getY(i) : 0); if (idx) for (let i = 0; i < idx.count; i++) b.i.push(k + idx.getX(i)); else for (let i = 0; i < p.count; i++) b.i.push(k + i); } return b.geo(); };
    const trunk = mergeG([tr(new Tq.CylinderGeometry(0.13, 0.24, 3.4, 8), 0, 1.7, 0), tr(new Tq.CylinderGeometry(0.05, 0.09, 1.6, 6), 0.4, 3.1, 0, 0, -0.7), tr(new Tq.CylinderGeometry(0.05, 0.09, 1.5, 6), -0.35, 3.3, 0.1, 0.3, 0.75), tr(new Tq.CylinderGeometry(0.05, 0.08, 1.4, 6), 0.05, 3.2, -0.4, -0.75, 0)]);
    const leafMat = new Tq.MeshStandardMaterial({ map: leafTex(false), alphaTest: 0.42, side: Tq.DoubleSide, roughness: 0.82 });
    const pineMat = new Tq.MeshStandardMaterial({ map: leafTex(true), alphaTest: 0.42, side: Tq.DoubleSide, roughness: 0.9 });
    // pine: tiers of drooping cards round a straight trunk
    const pb = new Bucket(), R = rng(9);
    for (let t = 0; t < 7; t++) { const y = 1.9 + t * 0.95, r = 2.6 - t * 0.33; for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + t * 0.4 + R() * 0.3, c = Math.cos(a), sn = Math.sin(a), droop = 0.4; const v = [[-sn * r * 0.5, y + 0.35, c * r * 0.5], [sn * r * 0.5, y + 0.35, -c * r * 0.5], [c * r + sn * r * 0.75, y - r * droop, sn * r - c * r * 0.75], [c * r - sn * r * 0.75, y - r * droop, sn * r + c * r * 0.75]]; const k0 = pb.count; v.forEach((q, i) => { const l = Math.hypot(q[0], 0.6, q[2]) || 1; pb.vert(q[0], q[1], q[2], q[0] / l, 0.6 / l, q[2] / l, [0.5 - 0.45, 0.5 + 0.45, 1, 0][i], [0.5, 0.5, 1, 1][i]); }); pb.i.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3); } }
    { const y = 8.6, k0 = pb.count; for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI, c = Math.cos(a) * 0.5, sn = Math.sin(a) * 0.5, k1 = pb.count; [[-c, 7.6, -sn], [c, 7.6, sn], [c, y + 0.6, sn], [-c, y + 0.6, -sn]].forEach((q, i) => pb.vert(q[0], q[1], q[2], 0, 1, 0, [0.3, 0.7, 0.7, 0.3][i], [0.3, 0.3, 0.7, 0.7][i])); pb.i.push(k1, k1 + 1, k1 + 2, k1, k1 + 2, k1 + 3); } }
    TREEKIT = { trunk, crown: crown(3.9, 1.7, 22, 2.5, 3), crown2: crown(3.6, 1.45, 18, 2.2, 8, 0.65), leafMat, pine: pb.geo(), pineT: tr(new Tq.CylinderGeometry(0.12, 0.26, 8.6, 8), 0, 4.3, 0), pineMat, trunkMat: new Tq.MeshStandardMaterial({ color: '#5b4330', roughness: 0.95 }) };
    return TREEKIT;
  };

  /* ---------- districts ---------- */
  const ZCOL = { city: '#c3c8d0', mid: '#c9cdd3', sub: '#9cc58a', park: '#6aa857', lot: '#9aa0a8', ind: '#b9b4a8', farm: '#c8b46a', forest: '#3f7d3a', beach: '#d9d2bd', coast: '#86c07a', plaza: '#cfd2d6' };
  function zoneOf(cx, cz, r) {
    const d = Math.hypot(cx - 50, cz - 60), edge = Math.max(Math.abs(cx), Math.abs(cz)), q = r();
    if (edge > 2300) return q < 0.7 ? 'coast' : 'park';
    if (cx < -1250 && cz < -700) return q < 0.88 ? 'forest' : 'park';
    if (cz > 1250 && cx < -450) return q < 0.82 ? 'farm' : 'forest';
    if (cz > 1100 && cx >= -450) return q < 0.72 ? 'ind' : q < 0.86 ? 'lot' : 'park';
    if (cx > 1650) return q < 0.72 ? 'beach' : q < 0.86 ? 'park' : 'sub';
    if (d < 640) return q < 0.07 ? 'park' : q < 0.11 ? 'lot' : 'city';
    if (d < 1050) return q < 0.07 ? 'park' : q < 0.1 ? 'lot' : q < 0.32 ? 'sub' : 'mid';
    return q < 0.08 ? 'park' : q < 0.13 ? 'mid' : 'sub';
  }
  // every part of the island has a name; you see it on road banners and when you drive in
  function districtOf(x, z) {
    if (x > -223 && x < 332 && z > -223 && z < 472) return 'LSP City Centre';
    const d = Math.hypot(x - 50, z - 60);
    if (x < -1250 && z < -700) return 'Whispering Pines';
    if (z > 1250 && x < -450) return 'Green Acres';
    if (z > 1100 && x >= -450) return 'Port District';
    if (x > 1650) return 'Palm Bay';
    if (d < 640) return 'Midtown';
    if (d < 1050) return 'Uptown';
    return x < 0 ? (z < 0 ? 'Oakwood' : 'Westbrook') : z < 0 ? 'Sunnyvale' : 'Riverside';
  }
  W.districtOf = districtOf;
  const DCOL = { 'LSP City Centre': '#d61f30', Midtown: '#2f6bff', Uptown: '#6a3fa0', 'Whispering Pines': '#2f6b4f', 'Green Acres': '#8a6a1f', 'Port District': '#5a6472', 'Palm Bay': '#0f9bb5', Oakwood: '#7a5a3c', Westbrook: '#14a06e', Sunnyvale: '#e08a00', Riverside: '#1f6fbf' };
  // the important buildings you can walk into, named after where they are
  const ENTER_NAMES = {
    hotel: ['Grand Hotel', 'Plaza Hotel', 'Suites', 'Inn', 'Royal Hotel', 'Skyline Hotel'],
    office: ['Nova Corp', 'Bluepeak Tech', 'Summit Finance', 'Orbit Media', 'Atlas Insurance', 'Pixel Labs', 'Harbor Logistics', 'Zenith Bank HQ', 'Maple Law', 'Brightside Energy'],
    cafe: ['Bean There Café', 'Morning Brew', 'Daily Grind', 'The Cosy Cup', 'Latte Lane'],
    restaurant: ['Mama Rosa\'s', 'Golden Dragon', 'Taco Fiesta', 'Steak House', 'Curry Palace', 'Ocean Grill', 'Burger Barn'],
    gym: ['Iron Gym', 'FitLife', 'Power House Gym', 'Flex Studio'],
    shop: [['Electronics', '🔌', 'Gadget World'], ['Fashion', '👗', 'Style Avenue'], ['Sports', '⚽', 'Sports Direct'], ['Toys & games', '🧸', 'Toy Town'], ['Books & office', '📚', 'Book Nook'], ['Home', '🛋️', 'Home Plus'], ['Beauty & care', '💄', 'Beauty Bar'], ['Groceries', '🛒', 'Corner Market'], ['Car & travel', '🧳', 'Travel Hub']],
  };
  function planEnter(B, r2) {
    const towers = B.b.filter((b) => b.k === 'tower'); if (!towers.length) return;
    const z = B.zone, chance = z === 'city' ? 0.5 : z === 'beach' ? 0.6 : 0.35;
    if (r2() > chance) return;
    const b = towers[Math.floor(r2() * towers.length)], dist = districtOf(B.cx, B.cz), q = r2();
    let kind = z === 'beach' ? (q < 0.55 ? 'hotel' : q < 0.8 ? 'restaurant' : 'cafe') : q < 0.34 ? 'shop' : q < 0.56 ? 'office' : q < 0.7 ? 'hotel' : q < 0.82 ? 'cafe' : q < 0.94 ? 'restaurant' : 'gym';
    if (kind === 'office' && b.h < 15) kind = 'shop';
    b.shop = true;
    if (kind === 'shop') { const [cat, icon, n] = ENTER_NAMES.shop[Math.floor(r2() * ENTER_NAMES.shop.length)]; b.enter = { kind, cat, icon, name: `${n} ${dist}` }; }
    else { const list = ENTER_NAMES[kind], n = list[Math.floor(r2() * list.length)]; b.enter = { kind, icon: { hotel: '🏨', office: '🏢', cafe: '☕', restaurant: '🍽️', gym: '🏋️' }[kind], name: kind === 'hotel' ? `${dist} ${n}` : kind === 'office' ? n : `${n}` }; }
    b.enter.dist = dist;
  }
  const HOUSE_COL = ['#f3efe6', '#e8e2d2', '#dfe7ee', '#c9d7e3', '#f0dcc2', '#d8e4d0', '#e9d3cf', '#bfc9d3', '#f6f1dc', '#d3c4ad', '#a9b9c9', '#e3e0d8'];
  const CAR_COL = ['#f2f3f5', '#c9ccd3', '#15171c', '#8a1c22', '#1f4e8c', '#5a6472', '#7d5a3c', '#2f6b4f', '#e3d3b4', '#b8bcc4', '#2b2f36'];

  /* ---------- plan one block ---------- */
  function planBlock(bi, bj) {
    const { RX, CELL, ROAD, HALF } = C, S = CELL - ROAD, x0 = RX(bi) + HALF, z0 = RX(bj) + HALF, cx = x0 + S / 2, cz = z0 + S / 2;
    const r = rng(Math.floor(hash(bi, bj, 7) * 4294967296));
    const B = { bi, bj, x0, z0, S, cx, cz, zone: zoneOf(cx, cz, r), b: [], t: [], cars: [], walk: true, lamps: true, ground: null, paths: [] };
    const sp = W.SPECIAL.get(bi + ',' + bj);
    if (sp) { sp(B, r, C); return B; }
    const r2 = rng(Math.floor(hash(bi, bj, 11) * 4294967296));
    B.district = districtOf(cx, cz);
    // now and then a block of the suburbs is a school
    if (B.zone === 'sub' && W.makeSchool && r2() < 0.03) { B.zone = 'plaza'; B.ground = 'concrete'; W.makeSchool(B, `${B.district} School`); return B; }
    const d = Math.hypot(cx - 50, cz - 60), z = B.zone;
    if (z === 'park' || z === 'coast') {
      B.ground = 'lawn';
      B.paths.push([cx - 1.6, z0 + 2, cx + 1.6, z0 + S - 2], [x0 + 2, cz - 1.6, x0 + S - 2, cz + 1.6]);
      const n = z === 'coast' ? 10 : 22;
      for (let k = 0; k < n; k++) { const tx = x0 + 5 + r() * (S - 10), tz = z0 + 5 + r() * (S - 10); if (Math.abs(tx - cx) < 3.5 || Math.abs(tz - cz) < 3.5) continue; B.t.push([tx, tz, 0.8 + r() * 0.6, z === 'coast' || B.cx > 1650 ? 2 : r() < 0.25 ? 1 : 0]); }
      if (z === 'park' && r() < 0.45) B.pond = [cx + (r() < 0.5 ? -1 : 1) * 13, cz + (r() < 0.5 ? -1 : 1) * 13, 7 + r() * 3];
      B.benches = [[cx + 4, cz + 8, 0], [cx - 4, cz - 8, Math.PI], [cx + 8, cz - 4, Math.PI / 2]];
    } else if (z === 'lot') {
      B.ground = 'asphalt';
      for (let row = 0; row < 4; row++) for (let k = 0; k < 9; k++) if (r() < 0.55) B.cars.push([x0 + 6 + k * 5.6, z0 + 8 + row * 13.5, row % 2 ? Math.PI : 0, pickR(r, CAR_COL)]);
      B.b.push({ k: 'kiosk', x: x0 + S - 6, z: z0 + 5, w: 6, d: 4, h: 3, s: 3 });
    } else if (z === 'city' || z === 'mid' || z === 'beach') {
      const n = z === 'city' ? 2 : r() < 0.5 ? 2 : 3, L = S / n;
      for (let lx = 0; lx < n; lx++) for (let lz = 0; lz < n; lz++) {
        if (n === 3 && lx === 1 && lz === 1) { B.t.push([cx, cz, 1, 0]); continue; } // a courtyard
        const px = x0 + L / 2 + lx * L, pz = z0 + L / 2 + lz * L, w = L - 6 - r() * 3, dd = L - 6 - r() * 3;
        let h, s;
        if (z === 'city') { h = 14 + 46 * Math.exp(-((d - 200) * (d - 200)) / (330 * 330)) * (0.4 + r() * 0.9) + r() * 8; s = h > 34 ? pickR(r, [6, 7, 2, 4, 0]) : pickR(r, [0, 1, 2, 3, 4, 5]); }
        else if (z === 'beach') { h = 4.6 + (3 + Math.floor(r() * 5)) * 3.5; s = pickR(r, [3, 5, 3, 2]); }
        else { h = 4.6 + (2 + Math.floor(r() * 5)) * 3.5; s = pickR(r, [0, 1, 0, 5, 3, 2, 1]); }
        h = Math.max(8, Math.round(h / 3.5) * 3.5 + 1.1);
        B.b.push({ k: 'tower', x: px, z: pz, w, d: dd, h, s, shop: z !== 'beach' && r() < 0.8, balc: (z === 'beach' || s === 3 || s === 5) && r() < 0.7, seed: r(), faceZ: lz === 0 ? -1 : 1 });
        if (r() < 0.4) B.t.push([px + (r() < 0.5 ? -1 : 1) * (w / 2 + 2.3), pz + (r() - 0.5) * 8, 0.75, z === 'beach' ? 2 : 0]);
      }
      planEnter(B, r2);
    } else if (z === 'sub') {
      B.ground = 'lawn';
      // two rows of three plots, each house faces its own street
      for (let row = 0; row < 2; row++) for (let k = 0; k < 3; k++) {
        const pw = (S - 6) / 3, px = x0 + 3 + pw / 2 + k * pw, front = row === 0 ? z0 + 3 : z0 + S - 3, dir = row === 0 ? 1 : -1;
        const w = 9 + r() * 3, dd = 8 + r() * 2.5, fl = r() < 0.55 ? 2 : 1, set = 6 + r() * 2;
        const hz = front + dir * (set + dd / 2);
        const garage = r() < 0.5 ? (r() < 0.5 ? -1 : 1) : 0;
        B.b.push({ k: 'house', x: px, z: hz, w, d: dd, h: fl * 3, fl, dir, col: pickR(r, HOUSE_COL), roof: r() < 0.55 ? 'clay' : 'grey', garage, seed: r(), chimney: r() < 0.4 });
        if (garage) { B.paths.push([px + garage * (w / 2 + 1.6) - 1.6, Math.min(front, hz - dir * dd / 2), px + garage * (w / 2 + 1.6) + 1.6, Math.max(front, hz - dir * dd / 2)]); if (r() < 0.6) B.cars.push([px + garage * (w / 2 + 1.6), front + dir * 3.2, dir > 0 ? 0 : Math.PI, pickR(r, CAR_COL)]); }
        else B.paths.push([px - 0.8, Math.min(front, hz - dir * dd / 2), px + 0.8, Math.max(front, hz - dir * dd / 2)]);
        for (let q = 0; q < 2; q++) if (r() < 0.6) B.t.push([px + (r() - 0.5) * (pw - 4), hz + dir * (dd / 2 + 4 + r() * 6), 0.7 + r() * 0.5, r() < 0.2 ? 1 : 0]);
        if (r() < 0.5) B.t.push([px + (r() < 0.5 ? -1 : 1) * (w / 2 + 1.2), front + dir * 2.2, 0.6, 0]);
        B.hedges = B.hedges || []; if (k < 2) B.hedges.push([px + pw / 2, z0 + S / 2 + (row ? 2 : -2), px + pw / 2, row ? z0 + S - 9 : z0 + 9]);
      }
      B.hedges.push([x0 + 4, cz, x0 + S - 4, cz]);
    } else if (z === 'ind') {
      B.ground = 'concrete';
      const two = r() < 0.5;
      if (two) for (const side of [-1, 1]) B.b.push({ k: 'shed', x: cx + side * 13.5, z: cz - 4, w: 23, d: 34, h: 8 + r() * 4, col: pickR(r, ['#b9c0c8', '#8fa0b0', '#c8b9a0', '#9fb7a2']) });
      else B.b.push({ k: 'shed', x: cx, z: cz - 6, w: 44, d: 32, h: 10 + r() * 4, col: pickR(r, ['#b9c0c8', '#8fa0b0', '#c8b9a0', '#d0d4d8']) });
      for (let k = 0; k < 6; k++) if (r() < 0.7) B.b.push({ k: 'container', x: x0 + 6 + k * 7.6, z: z0 + S - 7 - (r() < 0.3 ? 2.6 : 0), w: 2.5, d: 6.1, h: 2.6 * (r() < 0.4 ? 2 : 1), col: pickR(r, ['#c0392b', '#2e86c1', '#1e8449', '#d68910', '#7d3c98', '#5d6d7e']) });
      if (r() < 0.35) B.b.push({ k: 'silo', x: x0 + S - 6, z: z0 + 6, w: 7, d: 7, h: 16 + r() * 8 });
      B.lamps = false;
    } else if (z === 'farm') {
      B.walk = false; B.lamps = false; B.ground = 'field';
      B.crop = pickR(r, [[0.55, 0.75, 0.32], [0.86, 0.75, 0.38], [0.42, 0.62, 0.3], [0.7, 0.55, 0.35]]);
      if (r() < 0.35) { B.b.push({ k: 'barn', x: x0 + 12, z: z0 + 12, w: 14, d: 10, h: 6 }); B.b.push({ k: 'silo', x: x0 + 24, z: z0 + 9, w: 5, d: 5, h: 12 }); }
      for (let k = 0; k < 10; k++) B.t.push([x0 + 1 + r() * (S - 2), z0 + (r() < 0.5 ? 1 : S - 1), 0.9 + r() * 0.4, 0]);
    } else if (z === 'forest') {
      B.walk = false; B.lamps = false; B.ground = 'forest';
      for (let k = 0; k < 60; k++) B.t.push([x0 + 2 + r() * (S - 4), z0 + 2 + r() * (S - 4), 0.9 + r() * 0.8, r() < 0.7 ? 1 : 0]);
    }
    return B;
  }

  /* ---------- build: plan the island, colliders, global pieces ---------- */
  const CHUNKS = new Map();
  let MAT = null, GEO = null, NEARR = 520, FARR = 1700;
  W.build = function (ctx) {
    C = ctx; T = ctx.T; scene = ctx.scene; touch = window.LSPG && LSPG.isTouch && LSPG.isTouch();
    if (touch) { NEARR = 360; FARR = 1000; }
    const { RX, CORE, GI0, GI1, CITY_Z1, PARK_X0, addCol } = C;
    const inCore = (x0, z0, x1, z1) => x1 > -223 && x0 < CORE.x1 && z1 > -223 && z0 < CORE.z1 + 2;
    W.inCore = inCore;
    for (let bi = GI0; bi < GI1; bi++) for (let bj = GI0; bj < GI1; bj++) {
      const x0 = RX(bi) + C.HALF, z0 = RX(bj) + C.HALF, S = C.CELL - C.ROAD;
      if (inCore(x0, z0, x0 + S, z0 + S)) continue;
      const B = planBlock(bi, bj); W.blocks.set(bi + ',' + bj, B);
      for (const b of B.b) if (!b.nocol) addCol(b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2);
      if (B.cols) for (const c of B.cols) addCol(...c);
      for (const t of B.t) if (t[3] !== 2 || true) addCol(t[0] - 0.35, t[1] - 0.35, t[0] + 0.35, t[1] + 0.35);
      for (const c of B.cars) addCol(c[0] - 1, c[1] - 2.2, c[0] + 1, c[1] + 2.2);
      if (B.pond) { const [px, pz, pr] = B.pond; addCol(px - pr * 0.8, pz - pr * 0.8, px + pr * 0.8, pz + pr * 0.8); }
      const ci = Math.floor((bi - GI0) / CH), cj = Math.floor((bj - GI0) / CH), key = ci + ',' + cj;
      let ch = CHUNKS.get(key); if (!ch) CHUNKS.set(key, (ch = { ci, cj, blocks: [], near: null, far: null, job: null }));
      ch.blocks.push(B);
    }
    // every chunk also owns its road nodes, and the coast palms on its stretch of shore
    for (let ci = 0; ci * CH + GI0 <= GI1; ci++) for (let cj = 0; cj * CH + GI0 <= GI1; cj++) { const key = ci + ',' + cj; if (!CHUNKS.has(key)) CHUNKS.set(key, { ci, cj, blocks: [], near: null, far: null, job: null }); }
    for (const ch of CHUNKS.values()) {
      ch.i0 = ch.ci * CH + GI0; ch.j0 = ch.cj * CH + GI0; ch.ox = RX(ch.i0); ch.oz = RX(ch.j0);
      ch.cx = ch.ox + (CH * C.CELL) / 2; ch.cz = ch.oz + (CH * C.CELL) / 2;
      ch.palms = [];
    }
    const L = C.LAND, edge = RX(GI1) + C.HALF;
    for (let a = -L + 6; a < L - 6; a += 11) for (const [x, z] of [[a, -(edge + 26)], [a, edge + 26], [-(edge + 26), a], [edge + 26, a]]) {
      if (Math.abs(x) > L - 4 || Math.abs(z) > L - 4) continue;
      const ch = CHUNKS.get(Math.floor((Math.min(GI1, Math.max(GI0, (x + 216) / 72)) - GI0) / CH) + ',' + Math.floor((Math.min(GI1, Math.max(GI0, (z + 216) / 72)) - GI0) / CH));
      if (ch) { const jx = x + (hash(a | 0, z | 0, 3) - 0.5) * 6, jz = z + (hash(x | 0, a | 0, 5) - 0.5) * 6; ch.palms.push([jx, jz, 0.9 + hash(a | 0, 1, 2) * 0.4, 2]); addCol(jx - 0.35, jz - 0.35, jx + 0.35, jz + 0.35); }
    }
    makeMaterials(); makeShared(); beach(); mountains();
    if (C.WORLD && C.WORLD.lamps && C.WORLD.lamps.length && window.LSPModels && LSPModels.T) {
      const H1 = [], H2 = [], B1 = []; C.WORLD.lamps.forEach(([x, z, r], i) => { const sx = Math.cos(r) * 1.6, sz = -Math.sin(r) * 1.6; if (i % 4 === 0) (i % 8 ? H1 : H2).push([x + sx, 0.16, z + sz, r]); else if (i % 4 === 2) B1.push([x - sx, 0.16, z - sz, r + Math.PI, 0.8]); });
      const dg = new T.Group(); scene.add(dg); LSPModels.instanced('fire_hydrant@0', dg, H1); LSPModels.instanced('fire_hydrant@1', dg, H2); LSPModels.instanced('metal_trash_can@1', dg, B1);
    }
    if (C.WORLD && C.WORLD.lamps && C.WORLD.lamps.length) { const L2 = C.WORLD.lamps, im = new T.InstancedMesh(GEO.pool, MAT.pool, L2.length), m4 = new T.Matrix4(); L2.forEach(([x, z, r], i) => { m4.makeTranslation(x + Math.sin(r) * 2.0, 0.2, z + Math.cos(r) * 2.0); im.setMatrixAt(i, m4); }); im.renderOrder = 2; im.computeBoundingSphere(); scene.add(im); }
    W.ready = true;
  };

  /* ---------- materials ---------- */
  function makeMaterials() {
    const S = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));
    MAT = {
      trim: S('#d8d4cc', { roughness: 0.8 }), roof: S('#6c717a'), roofGear: S('#8d939b', { roughness: 0.6, metalness: 0.3 }),
      shopFrame: S('#2b3036', { roughness: 0.5, metalness: 0.4 }), balc: S('#c7cbd2', { roughness: 0.6, metalness: 0.3 }),
      walk: S('#b9bec7', { roughness: 0.95 }), lawn: S('#6ea85a', { roughness: 1 }), road: S('#3d4046', { roughness: 0.92 }), asphalt: S('#4a4d53', { roughness: 0.92 }),
      concrete: S('#a9a9a4', { roughness: 0.95 }), field: S('#a07a4a', { roughness: 1, vertexColors: true }), forest: S('#3d5f2e', { roughness: 1 }),
      siding: S('#ffffff', { vertexColors: true, roughness: 0.8 }), roofclay: S('#b0553a', { roughness: 0.8 }), roofgrey: S('#5d6166', { roughness: 0.85 }),
      hglass: S('#25323e', { metalness: 0.6, roughness: 0.08, emissive: '#ffcf8a', emissiveIntensity: 0 }), hframe: S('#f2f2ee', { roughness: 0.6 }), door: S('#5e3f2a', { roughness: 0.7 }), garage: S('#e6e6e1', { roughness: 0.6 }),
      dark: S('#26292e', { roughness: 0.7 }), metal: S('#ffffff', { vertexColors: true, roughness: 0.6, metalness: 0.1 }), hedge: S('#2f5528', { roughness: 0.95 }),
      water: S('#2f6f8f', { roughness: 0.05, metalness: 0.4 }), sand: S('#e3cf9e', { roughness: 1 }), path: S('#cfc6b4', { roughness: 0.95 }),
      chimney: S('#8a5a46'), wood: S('#7a5a3c'), container: S('#ffffff', { vertexColors: true, roughness: 0.6, metalness: 0.4 }),
      far: S('#ffffff', { vertexColors: true, roughness: 0.9 }), gantry: S('#7d8590', { roughness: 0.5, metalness: 0.6 }),
    };
    MAT.ao = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      map: C.canvasTex(4, 64, (g) => { const gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); }) });
    MAT.ao.map.wrapS = MAT.ao.map.wrapT = T.ClampToEdgeWrapping;
    MAT.pool = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      map: C.canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,150,0.85)'); r.addColorStop(0.45, 'rgba(255,190,120,0.35)'); r.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }) });
    MAT.pool.map.wrapS = MAT.pool.map.wrapT = T.ClampToEdgeWrapping;
    MAT.shopGlass = null; scene.traverse((o) => { if (o.material && o.material.name === 'shopGlass') MAT.shopGlass = o.material; });
    if (!MAT.shopGlass) MAT.shopGlass = S('#6a7f95', { metalness: 0.4, roughness: 0.1 });
    MAT.awn = ['#d61f30', '#14c79a', '#2f6bff', '#ffb31a', '#16203d', '#6a3fa0', '#2f6b4f'].map((c) => S(c, { roughness: 0.8 }));
    MAT.lines = new T.MeshStandardMaterial({ transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      map: C.canvasTex(512, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(236,236,230,0.92)'; g.fillRect(0, 6, w, 3); g.fillRect(0, h - 9, w, 3); for (let x = 0; x < w; x += 128) g.fillRect(x, h / 2 - 2.5, 70, 5); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.7})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }) });
    MAT.lines.map.wrapT = T.ClampToEdgeWrapping;
    MAT.bays = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.6,
      map: C.canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(240,240,236,.9)'; g.fillRect(0, 0, 3, h); g.fillRect(0, h - 3, w, 3); }) });
    // the facades: photo walls with windows that reflect the sky and light up at night
    MAT.fac = [];
    for (let i = 0; i < 8; i++) MAT.fac.push(S(['#8a4b3c', '#4a3530', '#9a9384', '#c9c7c2', '#55575b', '#c8b394', '#4f7290', '#3c5552'][i], { roughness: 1, metalness: i >= 6 ? 0.5 : 0, emissive: '#ffffff', emissiveIntensity: 0 }));
    const loader = new T.TextureLoader(), aniso = Math.min(8, C.renderer.capabilities.getMaxAnisotropy());
    const load = (f, srgb, cb) => loader.load('vendor/textures/' + f, (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; cb(t); }, undefined, () => {});
    const setMap = (m, key, t, col) => { m[key] = t; if (col) m.color.set(col); m.needsUpdate = true; };
    // downtown's six palettes use the same photo walls (its geometry has the same 20 m x 14 m mapping)
    const DT = [5, 2, 3, 0, 6, 1], FM = MAT.fac.map((m) => [m]);
    if (C.pal) C.pal.forEach((p, i) => { if (p.mat && DT[i] != null) FM[DT[i]].push(p.mat); });
    W.downtownFacades = 0;
    const each = (i, fn) => { for (const m of FM[i]) { fn(m); m.needsUpdate = true; } };
    load('facade_rm.png', false, (t) => { for (let i = 0; i < 6; i++) each(i, (m) => { m.roughnessMap = t; m.metalnessMap = t; m.metalness = 1; m.roughness = 1; }); });
    load('facade_em.png', true, (t) => { for (let i = 0; i < 6; i++) each(i, (m) => { m.emissiveMap = t; m.emissive = new T.Color('#ffffff'); }); });
    for (let i = 0; i < 6; i++) load(`facade_${i}.jpg`, true, (t) => { each(i, (m) => { m.map = t; m.color.set('#ffffff'); }); W.downtownFacades++; });
    for (const g of [0, 1]) {
      load(`facade_glass${g}.jpg`, true, (t) => each(6 + g, (m) => { m.map = t; m.color.set('#ffffff'); }));
      load(`facade_glass${g}_rm.png`, false, (t) => each(6 + g, (m) => { m.roughnessMap = t; m.metalnessMap = t; m.metalness = 1; m.roughness = 1; }));
      load(`facade_glass${g}_em.png`, true, (t) => each(6 + g, (m) => { m.emissiveMap = t; m.emissive = new T.Color('#ffffff'); }));
    }
    load('asphalt_diff.jpg', true, (t) => { setMap(MAT.road, 'map', t, '#c9c9c9'); const t2 = t.clone(); t2.needsUpdate = true; setMap(MAT.asphalt, 'map', t2, '#b5b5b5'); });
    load('asphalt_nor.jpg', false, (t) => { setMap(MAT.road, 'normalMap', t); MAT.road.normalScale.set(0.9, 0.9); });
    load('asphalt_rough.jpg', false, (t) => { setMap(MAT.road, 'roughnessMap', t); MAT.road.roughness = 1; });
    load('pavement_diff.jpg', true, (t) => setMap(MAT.walk, 'map', t, '#f2f2f2'));
    load('pavement_nor.jpg', false, (t) => { setMap(MAT.walk, 'normalMap', t); MAT.walk.normalScale.set(0.8, 0.8); });
    load('grass_diff.jpg', true, (t) => { setMap(MAT.lawn, 'map', t, '#eef6e2'); const t2 = t.clone(); t2.needsUpdate = true; setMap(MAT.forest, 'map', t2, '#7f9a6a'); });
    load('grass_nor.jpg', false, (t) => setMap(MAT.lawn, 'normalMap', t));
    load('siding_diff.jpg', true, (t) => setMap(MAT.siding, 'map', t));
    load('roof_clay_diff.jpg', true, (t) => setMap(MAT.roofclay, 'map', t, '#ffffff'));
    load('roof_clay_nor.jpg', false, (t) => setMap(MAT.roofclay, 'normalMap', t));
    load('roof_grey_diff.jpg', true, (t) => setMap(MAT.roofgrey, 'map', t, '#ffffff'));
    load('roof_grey_nor.jpg', false, (t) => setMap(MAT.roofgrey, 'normalMap', t));
    load('metal_wall_diff.jpg', true, (t) => setMap(MAT.metal, 'map', t));
    load('metal_wall_nor.jpg', false, (t) => setMap(MAT.metal, 'normalMap', t));
    load('soil_diff.jpg', true, (t) => setMap(MAT.field, 'map', t, '#ffffff'));
    load('sand_diff.jpg', true, (t) => setMap(MAT.sand, 'map', t, '#ffffff'));
    load('sand_nor.jpg', false, (t) => setMap(MAT.sand, 'normalMap', t));
    load('pavement_diff.jpg', true, (t) => setMap(MAT.concrete, 'map', t, '#d8d6d0'));
  }

  /* ---------- shared instanced shapes: trees, palms, pines, lamps, parked cars ---------- */
  function makeShared() {
    const merge = (list) => { const b = new Bucket(); for (const [geo, col] of list) { const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, idx = geo.index, k = b.count; for (let i = 0; i < p.count; i++) b.vert(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), u ? u.getX(i) : 0, u ? u.getY(i) : 0, col); if (idx) for (let i = 0; i < idx.count; i++) b.i.push(k + idx.getX(i)); else for (let i = 0; i < p.count; i++) b.i.push(k + i); } return b.geo(); };
    const tr = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
    GEO = {};
    GEO.trunk = tr(new T.CylinderGeometry(0.16, 0.26, 2.6, 7), 0, 1.3, 0);
    GEO.leaf = merge([[0, 3.6, 0, 1.7], [1, 3.2, 0.3, 1.2], [-0.9, 3.3, -0.4, 1.25], [0.2, 4.6, -0.2, 1.15], [-0.3, 3.1, 1, 1.05], [0.5, 3.9, -1, 1.0]].map(([x, y, z, r]) => [tr(new T.IcosahedronGeometry(r, 1), x, y, z), null]));
    GEO.pineT = tr(new T.CylinderGeometry(0.14, 0.24, 3, 6), 0, 1.5, 0);
    GEO.pine = merge([[2.2, 3.2, 2.2], [1.8, 2.8, 4], [1.3, 2.4, 5.6], [0.8, 2, 7]].map(([r, h, y]) => [tr(new T.ConeGeometry(r, h, 8), 0, y, 0), null]));
    // palm: a leaning trunk and drooping fronds
    const pt = []; for (let k = 0; k < 5; k++) { const y = k * 1.6; pt.push([tr(new T.CylinderGeometry(0.17 - k * 0.012, 0.2 - k * 0.012, 1.7, 7), Math.pow(k / 5, 2) * 0.9, y + 0.85, 0, 0, 0, -0.05 - k * 0.04), null]); }
    GEO.palmT = merge(pt);
    const fr = [];
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * TAU + (k % 2) * 0.2, lift = 0.25 + (k % 3) * 0.18;
      for (let sgm = 0; sgm < 4; sgm++) { const len = 1.05, wd = 0.62 - sgm * 0.12, g = new T.BoxGeometry(wd, 0.03, len); g.translate(0, 0, len / 2); g.rotateX(lift + sgm * 0.32); const zOff = [0, 0.98, 1.88, 2.62][sgm], yOff = -[0, 0.22 + lift * 0.1, 0.62, 1.18][sgm]; g.translate(0, yOff, zOff); g.rotateY(a); g.translate(0.9, 8.15, 0); fr.push([g, null]); }
    }
    fr.push([tr(new T.SphereGeometry(0.38, 8, 6), 0.9, 8.05, 0), null]);
    for (let k = 0; k < 4; k++) fr.push([tr(new T.SphereGeometry(0.16, 6, 5), 0.9 + Math.cos(k * 1.6) * 0.3, 7.75, Math.sin(k * 1.6) * 0.3), null]);
    GEO.palm = merge(fr);
    const pole = tr(new T.CylinderGeometry(0.09, 0.13, 7, 6), 0, 3.5, 0), arm = tr(new T.BoxGeometry(0.12, 0.12, 2.2), 0, 6.9, 1.0);
    GEO.lampPole = merge([[pole, null], [arm, null]]); GEO.lampHead = tr(new T.BoxGeometry(0.5, 0.18, 0.8), 0, 6.8, 2.0);
    GEO.pool = new T.PlaneGeometry(13, 13); GEO.pool.rotateX(-Math.PI / 2);
    // a simple parked car: body + cabin, and the dark bits (glass, wheels, bumpers)
    GEO.carBody = merge([[tr(new T.BoxGeometry(1.8, 0.62, 4.3), 0, 0.62, 0), null], [tr(new T.BoxGeometry(1.62, 0.55, 2.3), 0, 1.2, -0.2), null]]);
    const wh = []; for (const [x, z] of [[-0.82, 1.35], [0.82, 1.35], [-0.82, -1.35], [0.82, -1.35]]) wh.push([tr(new T.CylinderGeometry(0.34, 0.34, 0.26, 12), x, 0.34, z, 0, 0, Math.PI / 2), null]);
    wh.push([tr(new T.BoxGeometry(1.66, 0.46, 2.32), 0, 1.22, -0.2), null], [tr(new T.BoxGeometry(1.84, 0.2, 0.25), 0, 0.42, 2.18), null], [tr(new T.BoxGeometry(1.84, 0.2, 0.25), 0, 0.42, -2.18), null]);
    GEO.carDark = merge(wh);
    // with the game's real car shapes, parked cars look like the ones on the road
    if (C.carBody && C.TBODY) { const tb = C.TBODY.sedan, CB = C.carBody(tb); GEO.carBody = CB.body; GEO.carRoof = CB.roof; GEO.carGlass = CB.glass;
      const ws = []; for (const sz of [1, -1]) for (const sx of [-1, 1]) ws.push([tr(new T.CylinderGeometry(tb.wr, tb.wr, tb.ww, 14), sx * (tb.W / 2 - tb.ww / 2 + 0.03), tb.wr, sz * (tb.L / 2 - tb.wr - 0.32), 0, 0, Math.PI / 2), null]);
      GEO.carDark = merge(ws); GEO.real = true; }
    GEO.bench = merge([[tr(new T.BoxGeometry(1.8, 0.08, 0.5), 0, 0.48, 0), null], [tr(new T.BoxGeometry(1.8, 0.45, 0.07), 0, 0.75, -0.24), null], [tr(new T.BoxGeometry(0.08, 0.48, 0.45), -0.8, 0.24, 0), null], [tr(new T.BoxGeometry(0.08, 0.48, 0.45), 0.8, 0.24, 0), null]]);
    const S = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));
    MAT.trunk = S('#5b4330', { roughness: 0.95 }); MAT.leaf = S('#ffffff', { roughness: 0.85 }); MAT.pine = S('#ffffff', { roughness: 0.9, flatShading: true });
    const TK = W.treeKit(T, C.canvasTex);
    if (TK) { GEO.trunk = TK.trunk; GEO.leaf = TK.crown; GEO.pineT = TK.pineT; GEO.pine = TK.pine; MAT.trunk = TK.trunkMat; MAT.leaf = TK.leafMat; MAT.pine = TK.pineMat; }
    MAT.palmT = S('#8a7358', { roughness: 0.95 }); MAT.palm = S('#4f8a3a', { roughness: 0.8, side: T.DoubleSide });
    MAT.lampPole = S('#5a6070', { metalness: 0.5, roughness: 0.5 }); MAT.lampHead = S('#fffbe6', { emissive: '#fff1c2', emissiveIntensity: 0.6 });
    MAT.carBody = new T.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }); MAT.carDark = S('#17181c', { roughness: 0.95 });
    MAT.carGlass = S('#1a2633', { metalness: 0.6, roughness: 0.05 });
    MAT.bench = S('#7a5a3c', { roughness: 0.8 });
  }

  /* ---------- the beach all the way round, and far mountains past the sea ---------- */
  function beach() {
    const L = C.LAND, O = 120, b = new Bucket(), drop = -O / 55;
    const s = 15;
    // four sloping strips, mitred at the corners
    const strips = [
      [[-L - O, drop, -L - O], [L + O, drop, -L - O], [L, -0.02, -L], [-L, -0.02, -L]],
      [[L, -0.02, L], [L + O, drop, L + O], [-L - O, drop, L + O], [-L, -0.02, L]],
      [[-L, -0.02, -L], [-L, -0.02, L], [-L - O, drop, L + O], [-L - O, drop, -L - O]],
      [[L + O, drop, -L - O], [L + O, drop, L + O], [L, -0.02, L], [L, -0.02, -L]],
    ];
    for (const q of strips) {
      const [a, b2, c, d] = q, ux = (p) => [p[0] / s, p[2] / s];
      const e1 = [b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n); n = n.map((v) => v / l); if (n[1] < 0) n = n.map((v) => -v);
      const uv = [...ux(a), ...ux(b2), ...ux(c), ...ux(d)];
      // make sure the winding faces up
      const cr = (b2[0] - a[0]) * (c[2] - a[2]) - (b2[2] - a[2]) * (c[0] - a[0]);
      if (cr < 0) b.quad(a, b2, c, d, n, uv); else b.quad(d, c, b2, a, n, [uv[6], uv[7], uv[4], uv[5], uv[2], uv[3], uv[0], uv[1]]);
    }
    const m = new T.Mesh(b.geo(), MAT.sand); m.receiveShadow = true; m.userData.surface = 'sand'; scene.add(m);
    // a foam line where the waves come in
    const fb = new Bucket(), wl = L + 0.6 * 55, fw = 1.6;
    for (const [x0, z0, x1, z1] of [[-wl, -wl - fw, wl, -wl + fw], [-wl, wl - fw, wl, wl + fw], [-wl - fw, -wl, -wl + fw, wl], [wl - fw, -wl, wl + fw, wl]]) flat(fb, x0, z0, x1, z1, -0.57, 1);
    W.foam = new T.Mesh(fb.geo(), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false })); scene.add(W.foam);
  }
  // far mountains on the mainland across the sea: a painted ring that follows the camera, like the sky,
  // so they never get closer and never get lost in the fog. Open towards the holiday islands (+z).
  function mountains() {
    const w = 4096, h = 512;
    const tex = C.canvasTex(w, h, (g) => {
      g.clearRect(0, 0, w, h);
      const R = rng(1234), layers = [[0.95, 0.42, 7], [0.84, 0.32, 11], [0.72, 0.22, 17]];
      for (const [lum, top, oct] of layers) {
        const ph = []; for (let k = 0; k < 6; k++) ph.push([R() * TAU, 1 + k * 1.9 + R(), 0.55 / (k + 1)]);
        const v = Math.round(lum * 255); g.fillStyle = `rgb(${v},${v},${Math.min(255, v + 8)})`; g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 4) {
          const u = x / w; let y = 0; for (const [p, f, a] of ph) y += Math.sin(u * TAU * f * oct / 4 + p) * a;
          y = Math.abs(y); const open = Math.min(1, Math.min(u, 1 - u) / 0.11); // fade out towards +z
          const hh = (0.06 + top * (0.35 + 0.65 * y)) * open * open; g.lineTo(x, h - (0.155 + hh) * h);
        }
        g.lineTo(w, h); g.closePath(); g.fill();
        // snow on the far peaks
        if (lum > 0.9) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, w, h * 0.55); g.globalCompositeOperation = 'source-over'; }
      }
    });
    tex.wrapS = T.RepeatWrapping; tex.wrapT = T.ClampToEdgeWrapping;
    W.mtnMat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, side: T.BackSide, color: '#9fb1c6' });
    const g = new T.CylinderGeometry(860, 860, 260, 96, 1, true); g.translate(0, 130 - 40, 0);
    const m = new T.Mesh(g, W.mtnMat); m.renderOrder = -9; m.frustumCulled = false; scene.add(m); W.mtn = m;
  }

  /* ---------- building one chunk's meshes (spread over several frames) ---------- */
  function* nearJob(ch) {
    const k = {}; const bk = (name) => k[name] || (k[name] = new Bucket());
    const trees = [[], [], []], lamps = [], cars = [], benches = [], PR = {}; const prop = (n, x, y, z, r = 0, s2 = 1) => (PR[n] || (PR[n] = [])).push([x, y, z, r, s2]);
    const { RX, HALF, ROAD, CELL, okNode } = C;
    // roads and crossings owned by this chunk
    const isDown = (i, j) => i >= 0 && i <= 6 && j >= 0 && j <= 6;
    const road = bk('road'), lines = bk('lines');
    for (let i = ch.i0; i < ch.i0 + CH; i++) for (let j = ch.j0; j < ch.j0 + CH; j++) {
      if (!okNode(i, j)) continue;
      const x = RX(i), z = RX(j);
      if (!isDown(i, j)) flat(road, x - HALF - 0.1, z - HALF - 0.1, x + HALF + 0.1, z + HALF + 0.1, 0.016, 3.2, ch.ox, ch.oz);
      if (okNode(i + 1, j) && !(isDown(i, j) && isDown(i + 1, j))) {
        const a = x + HALF, b2 = RX(i + 1) - HALF; flat(road, a, z - HALF, b2, z + HALF, 0.01, 3.2, ch.ox, ch.oz);
        lines.quad([a, 0.03, z + HALF], [b2, 0.03, z + HALF], [b2, 0.03, z - HALF], [a, 0.03, z - HALF], [0, 1, 0], [(a - ch.ox) / 32, 0, (b2 - ch.ox) / 32, 0, (b2 - ch.ox) / 32, 1, (a - ch.ox) / 32, 1]);
      }
      if (okNode(i, j + 1) && !(isDown(i, j) && isDown(i, j + 1))) {
        const a = z + HALF, b2 = RX(j + 1) - HALF; flat(road, x - HALF, a, x + HALF, b2, 0.012, 3.2, ch.ox, ch.oz);
        lines.quad([x - HALF, 0.03, a], [x - HALF, 0.03, b2], [x + HALF, 0.03, b2], [x + HALF, 0.03, a], [0, 1, 0], [(a - ch.oz) / 32, 0, (b2 - ch.oz) / 32, 0, (b2 - ch.oz) / 32, 1, (a - ch.oz) / 32, 1]);
      }
    }
    yield;
    for (const B of ch.blocks) {
      const { x0, z0, S, cx, cz } = B;
      if (B.walk) {
        box(bk('walk'), x0, 0, z0, x0 + S, 0.16, z0 + S, 'w', null, 2.6, x0, z0, false, true);
        if (B.lamps) for (let t = 9; t < S; t += 20) lamps.push([x0 + t, z0 + 1, 0], [x0 + t, z0 + S - 1, Math.PI], [x0 + 1, z0 + t, Math.PI / 2], [x0 + S - 1, z0 + t, -Math.PI / 2]);
        // real street furniture: a fire hydrant, bins, benches, planters and a utility box
        const hr = hash(B.bi, B.bj, 21);
        prop('fire_hydrant@' + (hr < 0.5 ? 0 : 1), x0 + 1.3, 0.16, z0 + 4.5, Math.PI / 2);
        prop('metal_trash_can@1', x0 + S / 2 + 4, 0.16, z0 + 0.9, Math.PI, 0.8); prop('metal_trash_can@1', x0 + S / 2 - 4, 0.16, z0 + S - 0.9, 0, 0.8);
        if (B.zone === 'city' || B.zone === 'mid' || B.zone === 'beach' || B.zone === 'plaza') {
          prop('painted_wooden_bench', x0 + S / 2 - 6, 0.16, z0 + 1.2, Math.PI); prop('painted_wooden_bench', x0 + S / 2 + 6, 0.16, z0 + S - 1.2, 0);
          prop('planter_box_01', x0 + 1.0, 0.16, z0 + S / 2 + 5, Math.PI / 2, 1.2); prop('planter_box_01', x0 + S - 1.0, 0.16, z0 + S / 2 - 5, -Math.PI / 2, 1.2);
        }
        if (hr > 0.6) prop('utility_box_01', x0 + S - 1.0, 0.16, z0 + 6, -Math.PI / 2);
        for (const o of B.b) if (o.k === 'tower' && !o.enter) { prop('exterior_aircon_unit@0', o.x - o.w * 0.2, 0.16 + o.h * (o.h > 34 ? 1 : 1) + 0.3, o.z + o.d * 0.1, 0, 1.4); prop('exterior_aircon_unit@2', o.x + o.w * 0.15, 0.46 + o.h, o.z - o.d * 0.15, Math.PI / 2, 1.4); }
      }
      const inner = (y, key, s) => flat(bk(key), x0 + 3, z0 + 3, x0 + S - 3, z0 + S - 3, y, s, x0, z0);
      if (B.ground === 'lawn') inner(0.165, 'lawn', 3.5);
      else if (B.ground === 'asphalt') { inner(0.165, 'asphalt', 3.2); for (let row = 0; row < 4; row++) for (let q = 0; q <= 9; q++) flat(bk('bays'), x0 + 3.2 + q * 5.6, z0 + 5.5 + row * 13.5, x0 + 3.2 + q * 5.6 + 5.6, z0 + 10.5 + row * 13.5, 0.18, 5.6, x0 + 3.2 + q * 5.6, z0 + 5.5 + row * 13.5); }
      else if (B.ground === 'concrete') inner(0.165, 'concrete', 4);
      else if (B.ground === 'field') { const c = B.crop; for (let s2 = 0; s2 < 10; s2++) { const t = s2 / 10, col = s2 % 2 ? c : [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]; flat(bk('field'), x0 + 2, z0 + 2 + t * (S - 4), x0 + S - 2, z0 + 2 + (t + 0.1) * (S - 4), 0.02, 6, x0, z0, col); } }
      else if (B.ground === 'forest') flat(bk('forest'), x0 - 0.5, z0 - 0.5, x0 + S + 0.5, z0 + S + 0.5, 0.0, 4, x0, z0);
      for (const p of B.paths) flat(bk('path'), p[0], p[1], p[2], p[3], 0.175, 2.6, x0, z0);
      if (B.pond) { const [px, pz, pr] = B.pond, b2 = bk('water'); for (let s2 = 0; s2 < 16; s2++) { const a0 = (s2 / 16) * TAU, a1 = ((s2 + 1) / 16) * TAU; b2.tri([px, 0.19, pz], [px + Math.cos(a1) * pr, 0.19, pz + Math.sin(a1) * pr], [px + Math.cos(a0) * pr, 0.19, pz + Math.sin(a0) * pr], [0, 1, 0], [0, 0, 0, 0, 0, 0]); } }
      if (B.hedges) for (const [ax, az, bx2, bz2] of B.hedges) box(bk('hedge'), Math.min(ax, bx2) - 0.32, 0.16, Math.min(az, bz2) - 0.32, Math.max(ax, bx2) + 0.32, 1.05, Math.max(az, bz2) + 0.32, 0);
      if (B.benches) for (const be of B.benches) benches.push(be);
      for (const t of B.t) trees[t[3]].push(t);
      for (const c of B.cars) { if (B.zone === 'sub' && hash(c[0] | 0, c[1] | 0, 9) < 0.3) prop('covered_car', c[0], 0.17, c[1], c[2]); else cars.push(c); }
      for (const b of B.b) buildThing(b, bk, B);
      yield;
    }
    for (const p of ch.palms) trees[2].push(p);
    // banners over the road where one part of the island meets the next
    const gant = bk('gantry'); const banners = [];
    for (let i = ch.i0; i < ch.i0 + CH; i++) for (let j = ch.j0; j < ch.j0 + CH; j++) {
      if (!okNode(i, j)) continue;
      for (const [di, dj] of [[1, 0], [0, 1]]) {
        if (!okNode(i + di, j + dj)) continue;
        const ax = RX(i), az = RX(j), bx = RX(i + di), bz = RX(j + dj), mx = (ax + bx) / 2, mz = (az + bz) / 2;
        const A1 = districtOf(ax - dj * 30 - di * 20, az - di * 30 - dj * 20), B1 = districtOf(bx + di * 20, bz + dj * 20);
        const Ad = districtOf(mx - di * 30, mz - dj * 30), Bd = districtOf(mx + di * 30, mz + dj * 30);
        if (Ad === Bd) continue;
        // poles each side of the road, a beam across, and a board facing each way
        const px = dj ? HALF + 0.6 : 0, pz = di ? HALF + 0.6 : 0;
        for (const sgn of [-1, 1]) cyl(gant, mx + sgn * px, 0, mz + sgn * pz, 0.18, 7.2, 8);
        if (di) box(gant, mx - 0.15, 6.4, mz - HALF - 0.6, mx + 0.15, 6.8, mz + HALF + 0.6, 0); else box(gant, mx - HALF - 0.6, 6.4, mz - 0.15, mx + HALF + 0.6, 6.8, mz + 0.15, 0);
        banners.push([mx, mz, di, Ad, Bd]);
      }
    }
    // turn the buckets into meshes
    const g = new T.Group(); g.name = 'chunk'; g.userData.k = ch.ci + ',' + ch.cj;
    for (const B of ch.blocks) if (B._signs) { for (const [t, x, y, z, c] of B._signs) { const sp = C.textSprite(t, c, '#ffffff', Math.min(9, 2 + t.length * 0.38), 1.25); sp.position.set(x, y, z); sp.userData.own = true; g.add(sp); } B._signs = null; }
    for (const [mx, mz, di, Ad, Bd] of banners) {
      // a board seen by drivers going each way: "Welcome to" where they are heading
      for (const [sgn, to, from] of [[1, Ad, Bd], [-1, Bd, Ad]]) {
        const m = new T.Mesh(GEO.board || (GEO.board = new T.PlaneGeometry(10.5, 2.1)), boardMat(to, from));
        m.position.set(mx + (di ? sgn * 0.17 : 0), 5.3, mz + (di ? 0 : sgn * 0.17));
        m.rotation.y = di ? (sgn > 0 ? Math.PI / 2 : -Math.PI / 2) : sgn > 0 ? 0 : Math.PI; g.add(m);
      }
    }
    const matOf = (name) => { if (name.startsWith('fac')) return MAT.fac[+name.slice(3)]; if (name.startsWith('awn')) return MAT.awn[+name.slice(3)]; return MAT[name]; };
    const noShadow = new Set(['road', 'lines', 'walk', 'lawn', 'asphalt', 'bays', 'concrete', 'field', 'forest', 'path', 'water', 'shopGlass', 'ao', 'track', 'turf', 'white']);
    for (const name in k) { const geo = k[name].geo(); if (!geo) continue; const m = new T.Mesh(geo, matOf(name)); m.receiveShadow = true; m.castShadow = !noShadow.has(name); if (name === 'lines' || name === 'bays' || name === 'ao') m.renderOrder = 1; if (name === 'road') m.userData.surface = 'road'; if (name === 'shopGlass' || name === 'shopFrame' || name.startsWith('awn')) m.userData.streetLevel = true; g.add(m); }
    yield;
    const inst = (geo, mat, list, place, color) => {
      if (!list.length) return; const im = new T.InstancedMesh(geo, mat, list.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), c = new T.Color();
      list.forEach((it, i) => { place(it, v, e, sc, i); q.setFromEuler(e); m4.compose(v, q, sc); im.setMatrixAt(i, m4); if (color) im.setColorAt(i, color(it, c, i)); });
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); return im;
    };
    const treeP = (it, v, e, sc, i) => { v.set(it[0], 0.16, it[1]); e.set(0, hash(it[0] | 0, it[1] | 0, 1) * 6.28, 0); sc.setScalar(it[2]); };
    const leafC = (it, c) => c.setHSL(0.2 + hash(it[0] | 0, it[1] | 0, 2) * 0.1, 0.35, 0.6 + hash(it[1] | 0, it[0] | 0, 3) * 0.3);
    inst(GEO.trunk, MAT.trunk, trees[0], treeP); inst(GEO.leaf, MAT.leaf, trees[0], treeP, leafC);
    inst(GEO.pineT, MAT.trunk, trees[1], treeP); inst(GEO.pine, MAT.pine, trees[1], treeP, (it, c) => c.setHSL(0.28 + hash(it[0] | 0, it[1] | 0, 4) * 0.06, 0.25, 0.65 + hash(it[1] | 0, it[0] | 0, 5) * 0.3));
    inst(GEO.palmT, MAT.palmT, trees[2], treeP); inst(GEO.palm, MAT.palm, trees[2], treeP);
    const lampP = (it, v, e, sc) => { v.set(it[0], 0.16, it[1]); e.set(0, it[2], 0); sc.setScalar(1); };
    inst(GEO.lampPole, MAT.lampPole, lamps, lampP); const lh = inst(GEO.lampHead, MAT.lampHead, lamps, lampP); if (lh) lh.castShadow = false;
    const lp = inst(GEO.pool, MAT.pool, lamps, (it, v, e, sc) => { v.set(it[0] + Math.sin(it[2]) * 2.6, 0.2, it[1] + Math.cos(it[2]) * 2.6); e.set(0, 0, 0); sc.setScalar(1); }); if (lp) { lp.castShadow = false; lp.receiveShadow = false; lp.renderOrder = 2; }
    const carP = (it, v, e, sc) => { v.set(it[0], 0.17, it[1]); e.set(0, it[2], 0); sc.setScalar(1); };
    inst(GEO.carBody, MAT.carBody, cars, carP, (it, c) => c.set(it[3])); inst(GEO.carDark, MAT.carDark, cars, carP);
    if (GEO.real) { inst(GEO.carRoof, MAT.carBody, cars, carP, (it, c) => c.set(it[3])); inst(GEO.carGlass, MAT.carGlass, cars, carP); }
    inst(GEO.bench, MAT.bench, benches, (it, v, e, sc) => { v.set(it[0], 0.17, it[1]); e.set(0, it[2], 0); sc.setScalar(1); });
    if (window.LSPModels && LSPModels.T) for (const n in PR) LSPModels.instanced(n, g, PR[n]);
    return g;
  }

  // a soft dark band on the ground round a building, like the shadow real walls make
  function aoRing(bk, x0, z0, x1, z1, y = 0.182, wd = 1.8) {
    const a = bk('ao');
    a.quad([x0 - wd, y, z0 - wd], [x0 - wd, y, z1 + wd], [x0, y, z1], [x0, y, z0], [0, 1, 0], [0.5, 1, 0.5, 1, 0.5, 0, 0.5, 0]);
    a.quad([x1, y, z0], [x1, y, z1], [x1 + wd, y, z1 + wd], [x1 + wd, y, z0 - wd], [0, 1, 0], [0.5, 0, 0.5, 0, 0.5, 1, 0.5, 1]);
    a.quad([x0 - wd, y, z1 + wd], [x1 + wd, y, z1 + wd], [x1, y, z1], [x0, y, z1], [0, 1, 0], [0.5, 1, 0.5, 1, 0.5, 0, 0.5, 0]);
    a.quad([x0, y, z0], [x1, y, z0], [x1 + wd, y, z0 - wd], [x0 - wd, y, z0 - wd], [0, 1, 0], [0.5, 0, 0.5, 0, 0.5, 1, 0.5, 1]);
  }
  // one building or object into the buckets
  function buildThing(b, bk, B) {
    const { x, z, w, d, h } = b, hw = w / 2, hd = d / 2;
    if (b.k !== 'container' && b.k !== 'silo' && !b.nocol && w > 3) aoRing(bk, x - hw, z - hd, x + hw, z + hd, b.k === 'house' ? 0.172 : 0.182, b.k === 'house' ? 1.2 : 1.8);
    if (b.k === 'tower') {
      const BASE = 4.6, r = rng(Math.floor(b.seed * 1e9)), tall = h > 34, mid = h > 20, fk = 'fac' + b.s;
      let y = 0.16;
      if (b.shop) {
        const sg = bk('shopGlass'), sf = bk('shopFrame');
        boxC(sg, x, y + 0.4, z, w - 0.5, BASE - 1.4, d - 0.5, 'face');
        boxC(sf, x, y, z, w, 0.4, d, 0); boxC(sf, x, y + BASE - 1, z, w, 1, d, 0);
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) boxC(sf, x + sx * (hw - 0.25), y, z + sz * (hd - 0.25), 0.5, BASE, 0.5, 0);
        for (let q = -2; q <= 2; q++) { boxC(sf, x + q * w / 6, y + 0.4, z, 0.12, BASE - 1.4, d + 0.02, 0); boxC(sf, x, y + 0.4, z + q * d / 6, w + 0.02, BASE - 1.4, 0.12, 0); }
        const ak = 'awn' + Math.floor(r() * 7), aw = bk(ak), az = z + b.faceZ * (hd + 0.7);
        box(aw, x - w * 0.4, y + BASE - 1.35, Math.min(az, az + 0.01) - 0.8, x + w * 0.4, y + BASE - 1.2, Math.max(az, az) + 0.8, 0);
        y += BASE;
      }
      const tiers = tall ? [[1, 0.62], [0.82, 0.86], [0.64, 1]] : mid && r() < 0.5 ? [[1, 0.8], [0.84, 1]] : [[1, 1]];
      let pw = w, pd = d;
      for (const [kk, upto] of tiers) {
        const tw = w * kk, td = d * kk, top = 0.16 + h * upto;
        box(bk(fk), x - tw / 2, y, z - td / 2, x + tw / 2, top, z + td / 2, 'fac', null, 1, 0, 0, false, true);
        if (b.s < 6) for (let ly = y + 7; ly < top - 2; ly += 10.5) boxC(bk('trim'), x, ly, z, tw + 0.3, 0.22, td + 0.3, 0);
        boxC(bk('trim'), x, top - 0.45, z, tw + 0.6, 0.45, td + 0.6, 0);
        if (kk < 1) boxC(bk('trim'), x, y, z, pw, 0.4, pd, 0);
        pw = tw; pd = td; y = top;
      }
      boxC(bk('roof'), x, y, z, pw - 0.3, 0.3, pd - 0.3, 0);
      if (b.enter) { // a proper entrance: canopy, frame and glass doors, and the name over it
        const fz = z + b.faceZ * hd;
        box(bk('shopFrame'), x - 2.1, 0.16, Math.min(fz, fz + b.faceZ * 0.35), x + 2.1, 3.4, Math.max(fz, fz + b.faceZ * 0.35), 0);
        box(bk('shopGlass'), x - 1.7, 0.2, Math.min(fz + b.faceZ * 0.35, fz + b.faceZ * 0.4), x + 1.7, 3.0, Math.max(fz + b.faceZ * 0.35, fz + b.faceZ * 0.4), 'face');
        box(bk('trim'), x - 3, 3.45, Math.min(fz, fz + b.faceZ * 2.6), x + 3, 3.7, Math.max(fz, fz + b.faceZ * 2.6), 0);
        B._signs = B._signs || []; B._signs.push([`${b.enter.icon} ${b.enter.name}`, x, 4.75, fz + b.faceZ * 2.7, DCOL[b.enter.dist] || '#16203d']);
      }
      for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) boxC(bk('trim'), x + sx * (pw / 2 - 0.15), y, z + sz * (pd / 2 - 0.15), sx ? 0.3 : pw, 1.1, sz ? 0.3 : pd, 0);
      for (let q = 0; q < 1 + Math.floor(r() * 3); q++) boxC(bk('roofGear'), x + (r() - 0.5) * (pw - 5), y + 0.3, z + (r() - 0.5) * (pd - 5), 2.2, 1.3, 1.6, 0);
      if (tall) cyl(bk('roofGear'), x - pw * 0.25, y, z + pd * 0.25, 0.12, 9, 5);
      else if (r() < 0.4) { cyl(bk('wood'), x + pw * 0.22, y + 1.9, z - pd * 0.2, 1.3, 2.6, 10); for (const [lx, lz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) boxC(bk('roofGear'), x + pw * 0.22 + lx, y, z - pd * 0.2 + lz, 0.15, 1.9, 0.15, 0); }
      if (b.balc) for (let by = (b.shop ? 4.76 : 0.16) + 3.5; by < h * tiers[0][1] - 3; by += 3.5) for (const bxo of [-0.25, 0.25]) for (const side of [-1, 1]) { const bz = z + side * (hd + 0.55); boxC(bk('balc'), x + bxo * w, by, bz, 3.2, 0.16, 1.1, 0); boxC(bk('balc'), x + bxo * w, by + 0.16, bz + side * 0.5, 3.2, 0.9, 0.06, 0); }
    } else if (b.k === 'house') {
      const r = rng(Math.floor(b.seed * 1e9)), col = hex(b.col), wall = bk('siding'), y0 = 0.17, H = b.fl * 3, dir = b.dir;
      box(wall, x - hw, y0, z - hd, x + hw, y0 + H, z + hd, 'sid', col, 1, 0, 0, true, true);
      // the roof runs along the wider side; a little overhang
      const alongX = w >= d, rise = (alongX ? d : w) * 0.32;
      gable(bk(b.roof === 'clay' ? 'roofclay' : 'roofgrey'), wall, x - hw, z - hd, x + hw, z + hd, y0 + H, alongX, rise, 0.45, col);
      box(bk('trim'), x - hw - 0.08, y0, z - hd - 0.08, x + hw + 0.08, y0 + 0.5, z + hd + 0.08, 0); // plinth
      if (b.chimney) boxC(bk('chimney'), x + hw * 0.5, y0 + H, z - hd * 0.3, 0.8, rise + 1.2, 0.8, 0);
      // windows: front, back and sides, each a frame with glass set into it
      const win = (wx, wy, wz, axisX, ww = 1.25, wh = 1.35, front) => {
        const f = bk('hframe'), gl = bk('hglass'), t = 0.07;
        if (axisX) { const s = wz > z ? 1 : -1; box(f, wx - ww / 2 - 0.1, wy - 0.1, Math.min(wz, wz + s * t), wx + ww / 2 + 0.1, wy + wh + 0.1, Math.max(wz, wz + s * t), 0); box(gl, wx - ww / 2, wy, Math.min(wz + s * t, wz + s * (t + 0.02)), wx + ww / 2, wy + wh, Math.max(wz + s * t, wz + s * (t + 0.02)), 0); if (front) { boxC(f, wx, wy + wh * 0.5 - 0.03, wz + s * (t + 0.03), ww, 0.06, 0.02, 0); boxC(f, wx, wy, wz + s * (t + 0.03), 0.06, wh, 0.02, 0); boxC(f, wx, wy - 0.16, wz + s * 0.12, ww + 0.3, 0.06, 0.24, 0); } }
        else { const s = wx > x ? 1 : -1; box(f, Math.min(wx, wx + s * t), wy - 0.1, wz - ww / 2 - 0.1, Math.max(wx, wx + s * t), wy + wh + 0.1, wz + ww / 2 + 0.1, 0); box(gl, Math.min(wx + s * t, wx + s * (t + 0.02)), wy, wz - ww / 2, Math.max(wx + s * t, wx + s * (t + 0.02)), wy + wh, wz + ww / 2, 0); }
      };
      const fz = z + dir * hd, bz = z - dir * hd;
      for (let f = 0; f < b.fl; f++) {
        const wy = y0 + f * 3 + 0.95, n = Math.max(2, Math.floor(w / 3.4));
        for (let q = 0; q < n; q++) {
          const wx = x - hw + (w / n) * (q + 0.5);
          if (f === 0 && Math.abs(wx - x) < 1.2) continue; // the door goes here
          if (f === 0 && b.garage && Math.sign(wx - x) === b.garage && Math.abs(wx - x) > hw - 3.4) continue;
          win(wx, wy, fz, true, 1.25, 1.35, true); if (r() < 0.8) win(wx, wy, bz, true);
        }
        for (const sx of [-1, 1]) for (let q = 0; q < Math.max(1, Math.floor(d / 4.5)); q++) if (r() < 0.75) win(x + sx * hw, wy, z - hd + (d / Math.max(1, Math.floor(d / 4.5))) * (q + 0.5), false, 1.0, 1.25);
      }
      // front door with a little porch and steps
      box(bk('door'), x - 0.55, y0, Math.min(fz, fz + dir * 0.08), x + 0.55, y0 + 2.2, Math.max(fz, fz + dir * 0.08), 0);
      box(bk('hframe'), x - 0.7, y0, Math.min(fz, fz + dir * 0.05), x + 0.7, y0 + 2.35, Math.max(fz, fz + dir * 0.05), 0);
      box(bk('trim'), x - 1.4, 0.16, Math.min(fz, fz + dir * 1.5), x + 1.4, y0 + 0.2, Math.max(fz, fz + dir * 1.5), 0);
      if (b.fl === 1 || r() < 0.5) { box(bk('trim'), x - 1.5, y0 + 2.6, Math.min(fz, fz + dir * 1.6), x + 1.5, y0 + 2.75, Math.max(fz, fz + dir * 1.6), 0); for (const sx of [-1.35, 1.35]) boxC(bk('hframe'), x + sx, y0, fz + dir * 1.45, 0.14, 2.6, 0.14, 0); }
      if (b.garage) { const gx = x + b.garage * (hw - 1.9); box(bk('garage'), gx - 1.45, y0, Math.min(fz, fz + dir * 0.08), gx + 1.45, y0 + 2.3, Math.max(fz, fz + dir * 0.08), 0); for (let q = 1; q < 4; q++) boxC(bk('hframe'), gx, y0 + q * 0.58, fz + dir * 0.1, 2.9, 0.04, 0.02, 0); }
    } else if (b.k === 'shed') {
      const col = hex(b.col), m = bk('metal');
      box(m, x - hw, 0.17, z - hd, x + hw, h, z + hd, 'w', col, 2.7, 0, 0, true, true);
      // a low-pitched roof and loading doors
      gable(bk('roof'), m, x - hw, z - hd, x + hw, z + hd, h, false, 1.6, 0.4, col);
      for (let q = 0; q < Math.floor(w / 9); q++) { const dx = x - hw + 4.5 + q * 9; box(bk('dark'), dx - 2, 0.17, z + hd, dx + 2, 4.6, z + hd + 0.08, 0); boxC(bk('trim'), dx, 4.6, z + hd + 0.4, 4.8, 0.2, 0.8, 0); }
      box(bk('trim'), x - hw - 0.1, 0.17, z - hd - 0.1, x + hw + 0.1, 0.9, z + hd + 0.1, 0);
    } else if (b.k === 'container') {
      const col = hex(b.col), m = bk('container');
      for (let s = 0; s < h / 2.6 - 0.01; s++) box(m, x - hw, 0.17 + s * 2.6, z - hd, x + hw, 0.17 + (s + 1) * 2.6 - 0.02, z + hd, 'w', s ? col.map((v) => v * 0.85) : col, 2.7);
    } else if (b.k === 'silo') {
      cyl(bk('metal'), x, 0.17, z, w / 2, h, 14, hex('#d8dce0'), 2.7); cyl(bk('roof'), x, h + 0.17, z, w / 2 + 0.2, 0.6, 14);
    } else if (b.k === 'barn') {
      const col = hex('#9b2f25'), wall = bk('siding');
      box(wall, x - hw, 0.02, z - hd, x + hw, h, z + hd, 'sid', col, 1, 0, 0, true, true);
      gable(bk('roofgrey'), wall, x - hw, z - hd, x + hw, z + hd, h, true, 3.2, 0.5, col);
      box(bk('hframe'), x - 2, 0.02, z + hd, x + 2, 4.2, z + hd + 0.08, 0);
    } else if (b.k === 'kiosk') {
      box(bk('fac3'), x - hw, 0.17, z - hd, x + hw, h, z + hd, 'fac', null, 1, 0, 0, true, true); boxC(bk('roof'), x, h, z, w + 0.6, 0.3, d + 0.6, 0);
    } else if (b.k === 'custom' && b.build) b.build(bk, b, B, { box, boxC, flat, gable, cyl, hex });
  }

  const BOARDS = new Map();
  function boardMat(to, from) {
    const k = to + '|' + from; if (BOARDS.has(k)) return BOARDS.get(k);
    const tex = C.canvasTex(1024, 205, (g, w, h) => {
      g.fillStyle = DCOL[to] || '#16203d'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(8, 8, w - 16, 4); g.fillRect(8, h - 12, w - 16, 4);
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = '700 34px system-ui, sans-serif'; g.fillText('WELCOME TO', w / 2, 58);
      g.font = '900 78px system-ui, sans-serif'; g.fillText(to.toUpperCase(), w / 2, 136);
      g.font = '600 28px system-ui, sans-serif'; g.globalAlpha = 0.85; g.fillText(`Leaving ${from}`, w / 2, 182);
    });
    const m = new T.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.15 }); BOARDS.set(k, m); return m;
  }

  /* ---------- real grass: clumps of blades on the lawns around you ---------- */
  const GRASS = { mesh: null, at: null, n: 0 };
  function grassInit() {
    const tex = C.canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h); const R = rng(4);
      for (let k = 0; k < 70; k++) {
        const x = 10 + R() * (w - 20), top = h * (0.25 + R() * 0.45), bend = (R() - 0.5) * 60, wd = 3 + R() * 4, hue = 75 + R() * 35, l = 24 + R() * 20;
        const gr = g.createLinearGradient(0, h, 0, top); gr.addColorStop(0, `hsl(${hue},40%,${l * 0.8}%)`); gr.addColorStop(1, `hsl(${hue - 10},50%,${l + 12}%)`); g.fillStyle = gr;
        g.beginPath(); g.moveTo(x - wd, h); g.quadraticCurveTo(x - wd * 0.3 + bend * 0.4, (h + top) / 2, x + bend, top); g.quadraticCurveTo(x + wd * 0.3 + bend * 0.4, (h + top) / 2, x + wd, h); g.closePath(); g.fill();
      }
    });
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
    const b = new Bucket();
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI, c = Math.cos(a) * 0.32, sn = Math.sin(a) * 0.32, k0 = b.count; [[-c, 0, -sn, 0, 0], [c, 0, sn, 1, 0], [c, 0.3, sn, 1, 1], [-c, 0.3, -sn, 0, 1]].forEach(([x, y, z, u, v]) => b.vert(x, y, z, 0, 1, 0, u, v)); b.i.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3, k0, k0 + 2, k0 + 1, k0, k0 + 3, k0 + 2); } // both sides, both lit from above
    const mat = new T.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.9 });
    // the blades sway a little in the wind
    mat.onBeforeCompile = (sh) => { sh.uniforms.uT = GRASS.uT = { value: 0 }; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);\n#else\nvec3 ip = vec3(0.0);\n#endif\ntransformed.x += sin(uT * 1.7 + ip.x * 0.35 + ip.z * 0.2) * 0.05 * position.y / 0.3;'); };
    const MAX = touch ? 2500 : 7000;
    GRASS.mesh = new T.InstancedMesh(b.geo(), mat, MAX); GRASS.mesh.count = 0; GRASS.mesh.frustumCulled = false; GRASS.mesh.receiveShadow = true; GRASS.max = MAX; scene.add(GRASS.mesh);
  }
  function lawnAt(x, z) {
    const bi = Math.floor((x + 216 - 7) / 72), bj = Math.floor((z + 216 - 7) / 72), B = W.blocks.get(bi + ',' + bj); if (!B) return 0;
    if (x < B.x0 + 3.2 || x > B.x0 + B.S - 3.2 || z < B.z0 + 3.2 || z > B.z0 + B.S - 3.2) return 0;
    if (B.ground !== 'lawn' && B.zone !== 'forest') return 0;
    for (const o of B.b) if (Math.abs(x - o.x) < o.w / 2 + 0.6 && Math.abs(z - o.z) < o.d / 2 + 0.6) return 0;
    for (const p of B.paths) if (x > p[0] - 0.3 && x < p[2] + 0.3 && z > p[1] - 0.3 && z < p[3] + 0.3) return 0;
    if (B.pond && Math.hypot(x - B.pond[0], z - B.pond[1]) < B.pond[2] + 0.5) return 0;
    return B.zone === 'forest' ? 0.02 : 0.165;
  }
  function grassUpdate(px, pz) {
    if (!GRASS.mesh) grassInit();
    if (GRASS.at && Math.hypot(px - GRASS.at[0], pz - GRASS.at[1]) < 7) return;
    GRASS.at = [px, pz]; const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), c = new T.Color(), R = 34;
    let n = 0;
    for (let k = 0; k < GRASS.max * 3 && n < GRASS.max; k++) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * R, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
      if (r > R * 0.6 && Math.random() > (R - r) / (R * 0.4)) continue; // thinner towards the edge, so it fades out
      const y = lawnAt(x, z); if (!y) continue;
      const s2 = 0.55 + Math.random() * 0.5; v.set(x, y, z); e.set(0, Math.random() * 6.28, 0); q.setFromEuler(e); sc.set(s2, s2 * (0.8 + Math.random() * 0.5), s2);
      m4.compose(v, q, sc); GRASS.mesh.setMatrixAt(n, m4); GRASS.mesh.setColorAt(n, c.setHSL(0.22 + Math.random() * 0.06, 0.3, 0.85 + Math.random() * 0.15)); n++;
    }
    GRASS.mesh.count = n; GRASS.mesh.instanceMatrix.needsUpdate = true; if (GRASS.mesh.instanceColor) GRASS.mesh.instanceColor.needsUpdate = true;
  }

  /* ---------- the cheap far version of a chunk ---------- */
  const FARCOL = ['#8a4b3c', '#4a3530', '#9a9384', '#c9c7c2', '#55575b', '#c8b394', '#4f7290', '#3c5552'];
  function farMesh(ch) {
    const b = new Bucket(), { RX, HALF, okNode } = C, roadC = hex('#45484e'), green = hex('#3e6b35');
    for (let i = ch.i0; i < ch.i0 + CH; i++) for (let j = ch.j0; j < ch.j0 + CH; j++) {
      if (!okNode(i, j)) continue; const x = RX(i), z = RX(j), down = (a, c) => a >= 0 && a <= 6 && c >= 0 && c <= 6;
      if (okNode(i + 1, j) && !(down(i, j) && down(i + 1, j))) flat(b, x - HALF, z - HALF, RX(i + 1) + HALF, z + HALF, 0.01, 1, 0, 0, roadC);
      if (okNode(i, j + 1) && !(down(i, j) && down(i, j + 1))) flat(b, x - HALF, z - HALF, x + HALF, RX(j + 1) + HALF, 0.012, 1, 0, 0, roadC);
    }
    for (const B of ch.blocks) {
      if (B.zone === 'forest') box(b, B.x0 + 2, 0, B.z0 + 2, B.x0 + B.S - 2, 9, B.z0 + B.S - 2, 0, green);
      for (const o of B.b) {
        const c = o.k === 'house' ? hex(o.col) : o.k === 'tower' ? hex(FARCOL[o.s]) : o.k === 'kiosk' ? hex('#c9c7c2') : hex(o.col || '#b9c0c8');
        box(b, o.x - o.w / 2, 0, o.z - o.d / 2, o.x + o.w / 2, o.h + (o.k === 'house' ? 2 : 0), o.z + o.d / 2, 0, c);
      }
    }
    const geo = b.geo(); if (!geo) return null;
    const m = new T.Mesh(geo, MAT.far); m.matrixAutoUpdate = false; m.updateMatrix(); return m;
  }

  /* ---------- streaming ---------- */
  let building = null, frameN = 0;
  W.update = function (px, pz, dt, camera) {
    if (!W.ready) return; frameN++;
    // what's close enough to need real meshes, and what to drop
    if (frameN % 10 === 0 || !W._order) {
      const list = [];
      for (const ch of CHUNKS.values()) {
        const dx = Math.max(0, Math.abs(px - ch.cx) - 144), dz = Math.max(0, Math.abs(pz - ch.cz) - 144), d = Math.hypot(dx, dz); ch.d = d;
        if (ch.near && d > NEARR + 220) { disposeGroup(ch.near); ch.near = null; if (ch.far) ch.far.visible = true; }
        if (ch.far && d > FARR + 300) { scene.remove(ch.far); ch.far.geometry.dispose(); ch.far = null; }
        if (!ch.near && d < NEARR) list.push(ch);
      }
      list.sort((a, b) => a.d - b.d); W._order = list;
      for (const ch of CHUNKS.values()) if (!ch.far && ch.d < FARR && (ch.blocks.length || true)) { ch.far = farMesh(ch); if (ch.far) { scene.add(ch.far); ch.far.visible = !ch.near; } }
    }
    // work on one chunk at a time, a slice per frame
    const t0 = performance.now();
    while (performance.now() - t0 < (touch ? 4 : 7)) {
      if (!building) { const next = W._order && W._order.find((c) => !c.near && !c.job); if (!next) break; building = next; next.job = nearJob(next); }
      const r = building.job.next();
      if (r.done) { const g = r.value; scene.add(g); building.near = g; building.job = null; if (building.far) building.far.visible = false; W._order = W._order.filter((c) => c !== building); building = null; }
    }
    if (frameN % 15 === 0) grassUpdate(px, pz);
    if (GRASS.uT) GRASS.uT.value = performance.now() / 1000;
    if (frameN % 20 === 0) {
      const dname = districtOf(px, pz);
      if (dname !== W.curDistrict) { const first = !W.curDistrict; W.curDistrict = dname; if (!first) showDistrict(dname); }
    }
    // windows light up at night, far mountains sit in the haze
    const rp = window.LSPDriveRP, day = rp && rp.dayF != null ? rp.dayF : 1, R = window.LSPDriveReal && LSPDriveReal.R, wet = R ? Math.min(1, R.rain || 0) : 0;
    const glow = Math.max(0, Math.min(1, (0.55 - day) * 2.5)) + wet * 0.25;
    for (const m of MAT.fac) m.emissiveIntensity = glow * 1.15;
    MAT.hglass.emissiveIntensity = glow * 0.55;
    MAT.lampHead.emissiveIntensity = 0.6 + glow * 2.4;
    const pool = Math.max(0, Math.min(1, (0.5 - day) * 3)); MAT.pool.opacity = pool * 0.9; MAT.pool.visible = pool > 0.02;
    // wet streets shine in the rain
    MAT.road.roughness = 1 - wet * 0.55; MAT.walk.roughness = 0.95 - wet * 0.45; MAT.asphalt.roughness = 0.92 - wet * 0.5;
    if (scene.fog) W.mtnMat.color.copy(scene.fog.color).multiplyScalar(day < 0.3 ? 0.8 : 1);
    if (camera && W.mtn) W.mtn.position.set(camera.position.x, camera.position.y, camera.position.z);
    if (W.foam) W.foam.material.opacity = 0.4 + Math.sin(performance.now() / 900) * 0.15;
  };
  // test hook: build everything around a spot right now
  W.flush = (x, z) => { W._order = null; frameN = 9; for (let k = 0; k < 4000; k++) { W.update(x, z, 0.016); if (!building && !(W._order && W._order.length)) break; } return W.stats(); };
  function disposeGroup(g) { scene.remove(g); g.traverse((o) => { if (o.userData.shared) { if (o.isInstancedMesh) o.dispose(); return; } if (o.isSprite) { if (o.userData.own) { o.material.map && o.material.map.dispose(); o.material.dispose(); } return; } if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose && o.dispose(); }); }
  // how tall is whatever is standing here (for helicopters and jets flying low)
  W.heightAt = (x, z) => {
    const bi = Math.floor((x + 216 - 7) / 72), bj = Math.floor((z + 216 - 7) / 72), B = W.blocks.get(bi + ',' + bj); if (!B) return 0;
    let h = 0; for (const b of B.b) if (!b.nocol && Math.abs(x - b.x) < b.w / 2 + 1 && Math.abs(z - b.z) < b.d / 2 + 1) h = Math.max(h, (b.h || 0) + (b.k === 'house' ? 3 : 1)); return h;
  };

  function showDistrict(name) {
    let el = document.querySelector('#d-district');
    if (!el) { el = document.createElement('div'); el.id = 'd-district'; el.style.cssText = 'position:fixed;right:22px;bottom:150px;z-index:40;pointer-events:none;text-align:right;font-family:system-ui,sans-serif;transition:opacity .6s, transform .6s;opacity:0;transform:translateY(10px)'; document.body.appendChild(el); }
    el.innerHTML = `<div style="font:600 13px system-ui;letter-spacing:.2em;color:#fff;text-shadow:0 2px 6px #000a">NOW ENTERING</div><div style="font:900 34px system-ui;color:#fff;text-shadow:0 3px 10px #000b;border-right:6px solid ${DCOL[name] || '#fff'};padding-right:12px">${name}</div>`;
    el.style.opacity = '1'; el.style.transform = 'translateY(0)'; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(10px)'; }, 3200);
  }

  /* ---------- the map ---------- */
  W.drawMap = function (g, X, Z) {
    const { RX, HALF, okNode, GI0, GI1 } = C;
    for (const B of W.blocks.values()) {
      g.fillStyle = ZCOL[B.zone] || '#c3c8d0'; g.fillRect(X(B.x0 + B.S), Z(B.z0 + B.S), B.S, B.S);
      g.fillStyle = B.zone === 'sub' ? '#c9b8a0' : B.zone === 'farm' ? '#9c6b3c' : '#9aa2b0';
      for (const o of B.b) g.fillRect(X(o.x + o.w / 2), Z(o.z + o.d / 2), o.w, o.d);
      if (B.pond) { g.fillStyle = '#4d9bd1'; g.beginPath(); g.arc(X(B.pond[0]), Z(B.pond[1]), B.pond[2], 0, TAU); g.fill(); }
    }
    g.fillStyle = '#4d525b';
    const down = (a, c) => a >= 0 && a <= 6 && c >= 0 && c <= 6;
    for (let i = GI0; i <= GI1; i++) for (let j = GI0; j <= GI1; j++) {
      if (!okNode(i, j)) continue; const x = RX(i), z = RX(j);
      if (okNode(i + 1, j) && !(down(i, j) && down(i + 1, j))) g.fillRect(X(RX(i + 1) + HALF), Z(z + HALF), C.CELL + HALF * 2, HALF * 2);
      if (okNode(i, j + 1) && !(down(i, j) && down(i, j + 1))) g.fillRect(X(x + HALF), Z(RX(j + 1) + HALF), HALF * 2, C.CELL + HALF * 2);
    }
  };
  W.ensureMat = (name, make) => (MAT[name] || (MAT[name] = make()));
  W.mapCanvas = () => C && C.WORLD && C.WORLD.map ? C.WORLD.map : null;
  W.zoneAt = (x, z) => { const bi = Math.floor((x + 216 - 7) / 72), bj = Math.floor((z + 216 - 7) / 72), B = W.blocks.get(bi + ',' + bj); return B ? B.zone : null; };
  W.stats = () => { let near = 0, far = 0; for (const ch of CHUNKS.values()) { if (ch.near) near++; if (ch.far && ch.far.visible) far++; } return { near, far, chunks: CHUNKS.size, blocks: W.blocks.size }; };
})();
