/* LSP Drive · helicopters and air traffic.
 * The LSP Heliport (just north of downtown): rent or buy a private helicopter and fly it anywhere:
 * take off straight up, hover, land on the ground or on a rooftop. Plus life in the sky: airliners
 * landing at and leaving the city airport, private jets crossing the island, and news and police
 * helicopters circling over the city.
 */
(function () {
  'use strict';
  const W = window.LSPDriveWorld; if (!W) return;
  const TAU = Math.PI * 2, L = window.LSPG;
  let K = null, E = null, T = null;
  const H = { fly: null, heli: null, pads: [], desk: null, sky: [], heliPos: null, ui: null };

  /* ---------- the heliport: a block north of downtown ---------- */
  W.SPECIAL.set('2,-2', (B) => {
    B.zone = 'plaza'; B.ground = 'concrete';
    const tx = B.x0 + 10, tz = B.cz;
    B.b.push({ k: 'custom', x: tx, z: tz, w: 12, d: 18, h: 6, col: '#c9d3dd', build: terminal });
    B.b.push({ k: 'custom', x: B.x0 + 40, z: B.z0 + 15, w: 0.1, d: 0.1, h: 0.1, nocol: true, build: pad });
    B.b.push({ k: 'custom', x: B.x0 + 40, z: B.z0 + 43, w: 0.1, d: 0.1, h: 0.1, nocol: true, build: pad });
    H.pads = [[B.x0 + 40, B.z0 + 15], [B.x0 + 40, B.z0 + 43]]; H.desk = [tx + 6 + 1.6, tz];
    B.lamps = true;
  });
  function terminal(bk, b, B, h) {
    const { x, z, w, d } = b;
    h.box(bk('fac6'), x - w / 2, 0.17, z - d / 2, x + w / 2, 6, z + d / 2, 'fac', null, 1, 0, 0, false, true);
    h.boxC(bk('trim'), x, 6, z, w + 0.6, 0.5, d + 0.6, 0);
    h.boxC(bk('trim'), x + w / 2 + 1.6, 3.4, z, 3.2, 0.25, 6, 0);
    h.box(bk('dark'), x + w / 2, 0.17, z - 1.5, x + w / 2 + 0.08, 3, z + 1.5, 0);
  }
  function pad(bk, b, B, h) {
    const { x, z } = b, w = bk('white'), c = bk('dark');
    // a dark round pad with a white ring and a big H
    for (let s = 0; s < 32; s++) { const a0 = (s / 32) * TAU, a1 = ((s + 1) / 32) * TAU; c.tri([x, 0.2, z], [x + Math.cos(a1) * 10, 0.2, z + Math.sin(a1) * 10], [x + Math.cos(a0) * 10, 0.2, z + Math.sin(a0) * 10], [0, 1, 0], [0, 0, 0, 0, 0, 0]); }
    for (let s = 0; s < 48; s++) { const a0 = (s / 48) * TAU, a1 = ((s + 1) / 48) * TAU, r0 = 8.6, r1 = 9.2; w.quad([x + Math.cos(a0) * r0, 0.21, z + Math.sin(a0) * r0], [x + Math.cos(a1) * r0, 0.21, z + Math.sin(a1) * r0], [x + Math.cos(a1) * r1, 0.21, z + Math.sin(a1) * r1], [x + Math.cos(a0) * r1, 0.21, z + Math.sin(a0) * r1], [0, 1, 0], [0, 0, 0, 0, 0, 0, 0, 0]); }
    h.flat(w, x - 2.6, z - 3.2, x - 1.6, z + 3.2, 0.215, 1); h.flat(w, x + 1.6, z - 3.2, x + 2.6, z + 3.2, 0.215, 1); h.flat(w, x - 1.6, z - 0.5, x + 1.6, z + 0.5, 0.215, 1);
  }

  /* ---------- models ---------- */
  const MS = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.4, metalness: 0.3 }, o));
  function makeHeli(body = '#f2f2f2', stripe = '#2f6bff') {
    const g = new T.Group(), bm = new T.MeshPhysicalMaterial({ color: body, metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }), sm = MS(stripe), dark = MS('#1b1d22', { roughness: 0.6 }), glass = MS('#1a2a3a', { metalness: 0.7, roughness: 0.05, transparent: true, opacity: 0.85 });
    const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, parent = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = true; parent.add(o); return o; };
    add(new T.SphereGeometry(1.25, 24, 16), bm, 0, 1.65, 0, 0, 0, 0, 1, 0.95, 1.9);
    add(new T.SphereGeometry(1.2, 24, 16), glass, 0, 1.85, 1.15, 0, 0, 0, 0.92, 0.78, 1.05);
    add(new T.BoxGeometry(2.42, 0.22, 3.4), sm, 0, 1.35, -0.2);
    add(new T.CylinderGeometry(0.2, 0.42, 6, 12), bm, 0, 1.95, -4.4, Math.PI / 2);
    add(new T.BoxGeometry(0.12, 1.5, 1.0), bm, 0, 2.6, -7.2, -0.3);
    add(new T.BoxGeometry(1.8, 0.08, 0.5), bm, 0, 1.95, -6.5);
    for (const sx of [-1, 1]) { add(new T.CylinderGeometry(0.06, 0.06, 3.8, 8), dark, sx * 0.95, 0.12, 0.1, Math.PI / 2); for (const sz of [-0.9, 1.0]) add(new T.CylinderGeometry(0.05, 0.05, 0.9, 6), dark, sx * 0.8, 0.5, sz, 0, 0, sx * 0.35); }
    add(new T.CylinderGeometry(0.12, 0.16, 0.6, 10), dark, 0, 3.0, -0.1);
    const rotor = new T.Group(); rotor.position.set(0, 3.3, -0.1); g.add(rotor);
    for (let k = 0; k < 4; k++) add(new T.BoxGeometry(0.34, 0.04, 5.8), dark, 0, 0, 0, 0, (k / 4) * Math.PI, 0, 1, 1, 1, rotor).geometry.translate(0, 0, 0);
    add(new T.CylinderGeometry(0.22, 0.22, 0.14, 12), dark, 0, 0, 0, 0, 0, 0, 1, 1, 1, rotor);
    const tail = new T.Group(); tail.position.set(0.18, 2.75, -7.35); g.add(tail);
    for (let k = 0; k < 2; k++) add(new T.BoxGeometry(0.04, 1.5, 0.16), dark, 0, 0, 0, (k / 2) * Math.PI, 0, 0, 1, 1, 1, tail);
    const beacon = add(new T.SphereGeometry(0.09, 8, 6), new T.MeshBasicMaterial({ color: '#ff3b30' }), 0, 0.68, -2.2);
    // a blurred disc that shows when the rotor spins fast
    const disc = new T.Mesh(new T.CircleGeometry(2.95, 40), new T.MeshBasicMaterial({ color: '#1b1d22', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); disc.rotation.x = -Math.PI / 2; disc.position.set(0, 3.32, -0.1); disc.userData.noAO = true; g.add(disc);
    g.userData = { rotor, tail, beacon, disc };
    return g;
  }
  function makeAirliner() {
    const g = new T.Group(), white = MS('#f4f5f7', { metalness: 0.4, roughness: 0.35 }), blue = MS('#1f4e8c'), grey = MS('#9aa3b5', { metalness: 0.7 }), win = MS('#16203d', { roughness: 0.2 });
    const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    add(new T.CylinderGeometry(2, 2, 30, 20), white, 0, 0, 0, Math.PI / 2);
    add(new T.SphereGeometry(2, 20, 14, 0, TAU, 0, Math.PI / 2), white, 0, 0, 15, Math.PI / 2);
    add(new T.ConeGeometry(2, 7, 20), white, 0, 0.3, -18.5, -Math.PI / 2);
    add(new T.BoxGeometry(4.05, 0.5, 26), blue, 0, -0.6, 0);
    add(new T.BoxGeometry(4.02, 0.35, 24), win, 0, 0.6, 1);
    const wing = new T.BoxGeometry(34, 0.35, 5.5); add(wing, white, 0, -0.9, 1, 0, 0, 0);
    add(new T.BoxGeometry(12, 0.25, 3), white, 0, 0.4, -18, 0, 0, 0);
    add(new T.BoxGeometry(0.35, 6.5, 4.5), blue, 0, 3.5, -18.5, 0.25);
    for (const sx of [-7, 7]) add(new T.CylinderGeometry(1, 1.1, 4.2, 14), grey, sx, -1.9, 2.8, Math.PI / 2);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function makeBizJet() {
    const g = new T.Group(), white = MS('#f7f7f5', { metalness: 0.5, roughness: 0.3 }), gold = MS('#d4af37', { metalness: 0.8, roughness: 0.25 }), grey = MS('#6c717a', { metalness: 0.6 });
    const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    add(new T.CylinderGeometry(1.05, 1.05, 13, 16), white, 0, 0, 0, Math.PI / 2);
    add(new T.ConeGeometry(1.05, 3.4, 16), white, 0, 0, 8.2, Math.PI / 2);
    add(new T.ConeGeometry(1.05, 3, 16), white, 0, 0.2, -8, -Math.PI / 2);
    add(new T.BoxGeometry(14, 0.2, 2.6), white, 0, -0.5, 0.8);
    add(new T.BoxGeometry(2.12, 0.18, 11), gold, 0, -0.1, 0);
    add(new T.BoxGeometry(0.2, 3, 2.2), white, 0, 1.7, -8.4, 0.35); add(new T.BoxGeometry(5, 0.15, 1.3), white, 0, 3.1, -9);
    for (const sx of [-1.6, 1.6]) add(new T.CylinderGeometry(0.5, 0.55, 2.6, 12), grey, sx, 0.5, -5.3, Math.PI / 2);
    return g;
  }

  /* ---------- life in the sky ---------- */
  function sky() {
    const add = (m, k) => { E.scene.add(m); const o = { m, ...k }; H.sky.push(o); return o; };
    // an airliner landing on the city runway and taking off again, round and round
    add(makeAirliner(), { kind: 'airport', t: 0 });
    // airliners crossing high, private jets lower
    add(makeAirliner(), { kind: 'line', a: 0.7, r: 2600, y: 520, sp: 85, t: 0 });
    add(makeAirliner(), { kind: 'line', a: 2.4, r: 2600, y: 600, sp: 80, t: 0.5 });
    add(makeBizJet(), { kind: 'circle', cx: 0, cz: 0, r: 1700, y: 260, sp: 70, t: 0 });
    add(makeBizJet(), { kind: 'circle', cx: -400, cz: 600, r: 1100, y: 210, sp: -62, t: 2 });
    // helicopters circling: news and police
    add(makeHeli('#d61f30', '#ffffff'), { kind: 'heli', cx: 20, cz: -40, r: 160, y: 120, sp: 18, t: 0 });
    add(makeHeli('#16203d', '#2f6bff'), { kind: 'heli', cx: -460, cz: -330, r: 240, y: 150, sp: -22, t: 1 });
    add(makeHeli('#f2f2f2', '#14c79a'), { kind: 'heli', cx: 1900, cz: -300, r: 300, y: 100, sp: 20, t: 3 });
  }
  function tickSky(dt) {
    for (const o of H.sky) {
      o.t += dt; const m = o.m;
      if (o.kind === 'line') { // straight across the island, then round again
        const L2 = o.r * 2, d = ((o.t * o.sp) % L2) - o.r, ca = Math.cos(o.a), sa = Math.sin(o.a);
        m.position.set(ca * d, o.y, sa * d); m.rotation.set(0, Math.atan2(ca, sa), 0);
      } else if (o.kind === 'circle' || o.kind === 'heli') {
        const a = (o.t * o.sp) / o.r; m.position.set(o.cx + Math.cos(a) * o.r, o.y + Math.sin(o.t * 0.3) * 6, o.cz + Math.sin(a) * o.r);
        const dir = Math.sign(o.sp); m.rotation.set(o.kind === 'heli' ? 0.12 : 0, Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir), -dir * (o.kind === 'heli' ? 0.12 : 0.25), 'YXZ');
        if (m.userData.rotor) { m.userData.rotor.rotation.y += dt * 28; m.userData.tail.rotation.x += dt * 40; m.userData.disc.material.opacity = 0.18; m.userData.beacon.visible = Math.floor(o.t * 2) % 2 === 0; }
      } else if (o.kind === 'airport') { // land from the west, roll out, wait, take off to the west
        const cyc = o.t % 120, rz = 430;
        if (cyc < 50) { const k = cyc / 50, x = -2800 + k * 2620, y = Math.max(0, 300 * (1 - k)); m.visible = true; m.position.set(x, y + 3.6, rz); m.rotation.set(-0.06 * (y > 0 ? 1 : 0), Math.PI / 2, 0, 'YXZ'); }
        else if (cyc < 62) { const k = (cyc - 50) / 12, x = -180 + (1 - (1 - k) * (1 - k)) * 330; m.position.set(x, 3.6, rz); m.rotation.set(0, Math.PI / 2, 0); }
        else if (cyc < 78) { m.position.set(150, 3.6, rz); m.rotation.set(0, -Math.PI / 2, 0); }
        else { const k = (cyc - 78) / 42, x = 150 - k * k * 3200, y = Math.max(0, (150 - x - 280) * 0.13); m.position.set(x, y + 3.6, rz); m.rotation.set(y > 0 ? -0.12 : 0, -Math.PI / 2, 0, 'YXZ'); }
      }
    }
  }

  /* ---------- flying your own helicopter ---------- */
  const tallAt = (x, z) => {
    let h = W.heightAt ? W.heightAt(x, z) : 0;
    for (const b of E.CITY_BLDGS || []) if (Math.abs(x - b.x) < b.w / 2 + 0.5 && Math.abs(z - b.z) < b.d / 2 + 0.5) h = Math.max(h, b.h);
    return h;
  };
  const onLand = (x, z) => Math.abs(x) < 2470 && Math.abs(z) < 2470;
  function deskUi() {
    const own = K.S.heli && K.S.heli.own;
    K.openUi(`<div class="lf-top"><h3>🚁 LSP Heliport</h3><span class="pill">${K.fmt$(K.S.cash)}</span><button class="x" data-ui="close">✕</button></div><div class="lf-body" style="max-width:460px"><div class="lf-card"><span class="ic">🚁</span><b>LSP Sky Ranger</b><p>A private helicopter. Take off straight up, fly anywhere on the island and land on the ground or on a rooftop.</p><p class="muted">W/S forward and back · A/D turn · Space up · X down · E get out (on the ground)</p>
      ${own ? `<button class="btn primary" data-hfly>Fly my helicopter</button>` : `<button class="btn primary" data-hrent>Rent for a flight · $300</button> <button class="btn gold" data-hbuy>Buy it · $150,000</button>`}</div></div>`);
    const q = (s) => document.querySelector('#rp-win ' + s);
    if (q('[data-hfly]')) q('[data-hfly]').onclick = () => { K.closeUi(); start(); };
    if (q('[data-hrent]')) q('[data-hrent]').onclick = () => { if (!K.pay(300, '🚁 Helicopter rental')) return K.say('You need $300.'); K.S.heli = { rent: true }; K.save(); K.closeUi(); start(); };
    if (q('[data-hbuy]')) q('[data-hbuy]').onclick = () => { if (!K.pay(150000, '🚁 LSP Sky Ranger')) return K.say('You need $150,000.'); K.S.heli = { own: true }; K.save(); K.closeUi(); K.notify('🚁 You own a helicopter! It waits wherever you land it.'); start(); };
  }
  function parked() { if (!H.pads.length) H.pads = [[-36, -339], [-36, -311]]; const s = K.S.heli; return s && s.own && s.x != null ? [s.x, s.z, s.h || 0] : [H.pads[0][0], H.pads[0][1], 0]; }
  function start(here) {
    const F = E.getF(); if (E.G.mode !== 'foot') return; K.stopAct && K.stopAct();
    const [x, z, h] = here ? [F.x + Math.sin(F.h) * 6, F.z + Math.cos(F.h) * 6, F.h] : parked(); H.heli.position.set(x, 0.2, z); H.heli.rotation.set(0, h, 0); H.heli.visible = true;
    H.fly = { x, y: 0.2, z, h, vx: 0, vz: 0, vy: 0, spool: 0, ground: true, pitch: 0, roll: 0 };
    F.m.visible = false; hud(true);
    K.say('🚁 Engine starting… hold Space to lift off. W/S forward and back · A/D turn · X down.', 5000);
  }
  function stop(crashMsg) {
    const f = H.fly, F = E.getF(); H.fly = null; F.m.visible = true; hud(false); F.vx = F.vz = 0;
    if (crashMsg) {
      E.wreckFx && E.wreckFx(f.x, f.z); L && L.sfx && L.sfx('explode'); E.G.shake = 1;
      const own = K.S.heli && K.S.heli.own; if (own) { K.pay(Math.min(4000, Math.max(0, K.S.cash)), '🛠️ Helicopter repair'); K.S.heli.x = null; } else K.S.heli = null;
      F.x = H.pads[0][0] - 14; F.z = H.pads[0][1]; F.h = 0; H.heli.position.set(H.pads[0][0], 0.2, H.pads[0][1]); H.heli.visible = !!own;
      K.notify(`${crashMsg} ${own ? 'Your helicopter was repaired and taken back to the heliport ($4,000).' : 'The rental company took the helicopter back.'}`); K.save(); return;
    }
    F.x = f.x + Math.cos(f.h) * 3.2; F.z = f.z - Math.sin(f.h) * 3.2; F.h = f.h;
    if (K.S.heli && K.S.heli.own) { Object.assign(K.S.heli, { x: f.x, z: f.z, h: f.h }); H.heli.visible = true; }
    else { K.S.heli = null; H.heli.visible = false; K.say('🚁 Rental returned. Thanks for flying!'); }
    K.save();
  }
  function tickFly(dt) {
    const f = H.fly, Kk = E.K, TIN = E.TIN;
    const fw = (Kk.KeyW || Kk.ArrowUp || TIN.gas ? 1 : 0) - (Kk.KeyS || Kk.ArrowDown || TIN.brake ? 1 : 0), st = (Kk.KeyD || Kk.ArrowRight || TIN.right ? 1 : 0) - (Kk.KeyA || Kk.ArrowLeft || TIN.left ? 1 : 0);
    const up = Kk.Space || Kk.KeyQ || H.up, dn = Kk.KeyX || Kk.KeyZ || H.down;
    f.spool = Math.min(1, f.spool + dt * 0.5);
    const lift = f.spool > 0.6;
    // vertical: climb, sink or hover; you can only lift off once the rotor is up to speed
    const wantVy = !lift ? (f.ground ? 0 : -6) : up ? 9 : dn ? -7 : 0;
    f.vy += (wantVy - f.vy) * Math.min(1, dt * 1.8);
    if (!f.ground) {
      f.h -= st * 1.15 * dt;
      const fx = Math.sin(f.h), fz = Math.cos(f.h), want = fw > 0 ? 52 : fw < 0 ? -14 : 0, cur = f.vx * fx + f.vz * fz;
      const nf = cur + (want - cur) * Math.min(1, dt * (fw ? 0.55 : 0.9)), side = -f.vx * fz + f.vz * fx, ns = side * Math.max(0, 1 - dt * 2.2);
      f.vx = fx * nf - fz * ns; f.vz = fz * nf + fx * ns;
      f.pitch += ((fw * 0.22 + nf * 0.002) - f.pitch) * Math.min(1, dt * 2.5); f.roll += (st * 0.25 - f.roll) * Math.min(1, dt * 2.5);
    } else { f.vx *= Math.max(0, 1 - dt * 4); f.vz *= Math.max(0, 1 - dt * 4); f.pitch *= 0.9; f.roll *= 0.9; if (lift && st) f.h -= st * 0.6 * dt; }
    f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt; if (f.y > 700) { f.y = 700; f.vy = Math.min(0, f.vy); }
    f.x = Math.max(-3200, Math.min(3200, f.x)); f.z = Math.max(-3200, Math.min(3200, f.z));
    // the ground, rooftops, and walls
    const top = onLand(f.x, f.z) ? Math.max(E.ground ? E.ground(f.x, f.z) : 0, tallAt(f.x, f.z)) : -0.6, hs = Math.hypot(f.vx, f.vz);
    if (f.y < top - 0.8 && !f.ground) return stop('💥 You flew into a building!');
    if (f.y <= top + 0.2) {
      if (!f.ground && f.vy < -0.5) {
        if (!onLand(f.x, f.z)) return stop('🌊 Splash! You came down in the sea.');
        if (f.vy < -7.5 || hs > 16) return stop('💥 Hard landing! Come down slowly next time.');
        K.say(top > 1 ? '🏙️ Rooftop landing! Fly down to the ground to get out.' : '🛬 Nice landing! Press E to get out.', 3000);
      }
      if (!onLand(f.x, f.z)) return stop('🌊 Splash! You came down in the sea.');
      f.y = top + 0.2; f.vy = Math.max(0, f.vy); f.ground = true; f.top = top;
    } else if (f.y > top + 0.8) f.ground = false;
    const m = H.heli; m.position.set(f.x, f.y, f.z); m.rotation.set(f.pitch, f.h, -f.roll, 'YXZ');
    const u = m.userData; u.rotor.rotation.y += dt * 30 * f.spool; u.tail.rotation.x += dt * 45 * f.spool; u.disc.material.opacity = 0.2 * f.spool; u.beacon.visible = Math.floor(performance.now() / 500) % 2 === 0;
    const F = E.getF(); F.x = f.x; F.z = f.z;
    if (H.ui) H.ui.read.textContent = `${Math.round(hs * 3.6)} km/h · ${Math.round((f.y - 0.2) * 3.28)} ft${f.ground ? (f.top > 1 ? ' · on a rooftop' : ' · landed (E to get out)') : ''}`;
  }
  function hud(on) {
    if (!H.ui) {
      const el = document.createElement('div'); el.id = 'heli-hud';
      el.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:30;display:none;flex-direction:column;align-items:center;gap:8px;pointer-events:none;font-family:system-ui,sans-serif';
      el.innerHTML = '<div data-r style="background:rgba(22,32,61,.82);color:#fff;padding:8px 14px;border-radius:12px;font:700 15px system-ui">🚁</div><div style="color:#fff;text-shadow:0 1px 4px #000a;font:600 13px system-ui">Space up · X down · W/S forward/back · A/D turn</div><div style="display:flex;gap:10px;pointer-events:auto"><button data-u style="width:56px;height:56px;border-radius:50%;border:0;font-size:24px;background:#fff">▲</button><button data-d style="width:56px;height:56px;border-radius:50%;border:0;font-size:24px;background:#fff">▼</button></div>';
      document.body.appendChild(el); H.ui = { el, read: el.querySelector('[data-r]') };
      const bind = (b, k) => { const on2 = (e) => { e.preventDefault(); H[k] = true; }, off = () => (H[k] = false); b.addEventListener('pointerdown', on2); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); };
      bind(el.querySelector('[data-u]'), 'up'); bind(el.querySelector('[data-d]'), 'down');
    }
    H.ui.el.style.display = on ? 'flex' : 'none'; H.up = H.down = false;
  }

  /* ---------- plug in ---------- */
  const HELI = {
    build(kit) {
      K = kit; E = kit.E; T = E.T;
      W.ensureMat('white', () => new T.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.7 }));
      H.heli = makeHeli('#16181f', '#d4af37'); E.scene.add(H.heli);
      const [x, z, h] = parked(); H.heli.position.set(x, 0.2, z); H.heli.rotation.y = h; H.heli.visible = true;
      // a second helicopter on the other pad, just for looks
      const deco = makeHeli('#f2f2f2', '#2f6bff'); if (H.pads[1]) deco.position.set(H.pads[1][0], 0.2, H.pads[1][1]); deco.rotation.y = Math.PI / 2; E.scene.add(deco);
      if (H.desk) { K.obj({ x: H.desk[0], z: H.desk[1], r: 2.6, when: () => !H.fly && E.G.mode === 'foot', label: () => '🚁 Helicopter desk: rent, buy or fly', use: deskUi }, 0, 0); K.places.push({ name: 'LSP Heliport', icon: '🚁', x: H.desk[0] + 2, z: H.desk[1] }); const s = E.textSprite('🚁 LSP HELIPORT', '#16203d', '#ffd23f', 8, 1.3); s.position.set(H.desk[0] - 2, 7.6, H.desk[1]); E.scene.add(s); }
      const o1 = K.obj({ x: 0, z: 0, r: 5, when: () => { if (H.fly || E.G.mode !== 'foot' || !(K.S.heli && K.S.heli.own) || !H.heli.visible) return false; o1.x = H.heli.position.x; o1.z = H.heli.position.z; return true; }, label: () => '🚁 Fly your helicopter', use: start }, 0, 0);
      const o2 = K.obj({ x: 0, z: 0, r: 8, when: () => { if (!H.fly || !H.fly.ground || H.fly.top > 1) return false; o2.x = H.fly.x; o2.z = H.fly.z; return true; }, label: () => '🚁 Get out of the helicopter', use: () => stop() }, 0, 0);
      sky();
    },
    tick(dt) { if (!K) return; tickSky(dt); if (H.fly) tickFly(dt); },
    blocked: () => !!H.fly,
    noCol: () => !!H.fly,
    foot(F) { if (H.fly) { F.y = H.fly.y; return true; } return false; },
    cam(camera, dt) {
      if (!H.fly) return false;
      const f = H.fly, fx = Math.sin(f.h), fz = Math.cos(f.h), D = HELI.d || (HELI.d = {});
      const want = { x: f.x - fx * 17, y: f.y + 6.5, z: f.z - fz * 17 };
      if (!D.cp) D.cp = { ...want }; const k = Math.min(1, dt * 3); for (const a of ['x', 'y', 'z']) D.cp[a] += (want[a] - D.cp[a]) * k;
      camera.position.set(D.cp.x, Math.max(D.cp.y, 1.5), D.cp.z); camera.lookAt(f.x + fx * 8, f.y + 1.5, f.z + fz * 8); return true;
    },
    leave() { if (H.fly) stop(); },
    frame() {},
  };
  const hook = () => (window.LSPDriveRP ? window.LSPDriveRP.ext(HELI) : setTimeout(hook, 50)); hook();
  window.LSPDriveHeli = { H, start: (here) => start(here), stop: () => stop() };
})();
