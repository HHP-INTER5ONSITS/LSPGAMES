/* LSP Drive · realistic people.
 * Real human bodies (Quaternius Universal Base Characters, CC0) with real motion-captured style
 * animations (Quaternius Universal Animation Library 1 & 2, CC0): idle, walk, jog, sprint, sit,
 * carry, phone call, dance, cheer, aim and more. Clothes are fitted to each body as skinned layers
 * (shirt or T-shirt, trousers or shorts, shoes), so they move with the body; skin tone, hair style,
 * hair colour and clothes colours come from what the game asks for.
 *
 * Every person the game makes (drive.js person()) is registered here. Until the models have loaded,
 * people use the old simple shapes; then each one is swapped for a real person in place. The game
 * still moves people around and poses their (now invisible) arm and leg pivots; this file reads
 * those poses and the speed they move at, and picks the right animation.
 */
(function () {
  'use strict';
  const P = (window.LSPPeople = { ready: false, pending: new Set(), live: new Set() });
  let T = null, SU = null, TPL = {}, CLIPS = new Map(), HAIR = {}, FABRIC = null;
  const BONES = {
    shirt: ['spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r'],
    sleeves: ['lowerarm_l', 'lowerarm_r'],
    pants: ['pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'],
    shorts: ['pelvis', 'thigh_l', 'thigh_r'],
    shoes: ['foot_l', 'foot_r', 'ball_l', 'ball_r', 'ball_leaf_l', 'ball_leaf_r'],
  };
  const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  P.start = function (T_) {
    if (P.loading) return P.loading; T = T_;
    P.loading = Promise.all([import('./vendor/addons/loaders/GLTFLoader.js'), import('./vendor/addons/libs/meshopt_decoder.module.js'), import('./vendor/addons/utils/SkeletonUtils.js')]).then(async ([gl, mo, su]) => {
      SU = su; const L = new gl.GLTFLoader(); L.setMeshoptDecoder(mo.MeshoptDecoder);
      const ld = (f) => new Promise((res, rej) => L.load('vendor/people/' + f, res, undefined, rej));
      const [bm, bf, a1, a2, ...hs] = await Promise.all(['body_m.glb', 'body_f.glb', 'anims_1.glb', 'anims_2.glb', 'hair_simpleparted.glb', 'hair_buzzed.glb', 'hair_long.glb', 'hair_buns.glb', 'hair_buzzedfemale.glb', 'hair_beard.glb'].map(ld));
      for (const c of [...a1.animations, ...a2.animations]) CLIPS.set(c.name, c);
      ['simpleparted', 'buzzed', 'long', 'buns', 'buzzedfemale', 'beard'].forEach((k, i) => { let m = null; hs[i].scene.updateMatrixWorld(true); hs[i].scene.traverse((o) => { if (o.isMesh && !m) m = o; }); HAIR[k] = m; });
      FABRIC = fabricNormal();
      TPL.m = template(bm.scene, 'm'); TPL.f = template(bf.scene, 'f');
      P.ready = true;
      for (const g of P.pending) try { realize(g); } catch (e) { console.warn('person', e); }
      P.pending.clear();
    }).catch((e) => console.warn('realistic people off', e));
    return P.loading;
  };

  // a little woven-cloth bump so clothes don't look like paint
  function fabricNormal() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), img = g.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const i = (y * 128 + x) * 4, wx = Math.sin(x * 0.8) * 0.5, wy = Math.sin(y * 0.8) * 0.5, n = (Math.random() - 0.5) * 0.25; img.data[i] = 128 + (wx + n) * 40; img.data[i + 1] = 128 + (wy + n) * 40; img.data[i + 2] = 255; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(40, 40); return t;
  }

  // clothes: a copy of the body's skin, only where the chosen bones hold it, pushed out a little
  function layer(body, names, thick, mat) {
    const geo = body.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, idx = geo.index;
    const set = new Set(names), bones = body.skeleton.bones, inc = new Uint8Array(pos.count);
    geo.computeBoundingBox(); const unit = (geo.boundingBox.max.y - geo.boundingBox.min.y) / 1.8, off = thick * unit;
    for (let i = 0; i < pos.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (set.has(bones[si.getComponent(i, k)].name)) w += sw.getComponent(i, k); inc[i] = w > 0.5 ? 1 : 0; }
    // positions are stored compressed (16-bit, -1…1); work in floats so pushing out can't overflow
    const g2 = geo.clone(), f = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const k = inc[i] ? off : 0; f[i * 3] = pos.getX(i) + nor.getX(i) * k; f[i * 3 + 1] = pos.getY(i) + nor.getY(i) * k; f[i * 3 + 2] = pos.getZ(i) + nor.getZ(i) * k; }
    g2.setAttribute('position', new T.BufferAttribute(f, 3));
    const keep = []; for (let t = 0; t < idx.count; t += 3) { const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2); if (inc[a] && inc[b] && inc[c]) keep.push(a, b, c); }
    g2.setIndex(keep); g2.computeBoundingSphere();
    const m = new T.SkinnedMesh(g2, mat); m.name = 'cloth'; m.castShadow = true; m.receiveShadow = true; m.bind(body.skeleton, body.bindMatrix); m.frustumCulled = false; return m;
  }
  function template(scene, sex) {
    let body = null, eyes = null, brows = null;
    scene.traverse((o) => { if (o.isSkinnedMesh) { if (/Superhero|SuperHero/.test(o.name)) body = o; else if (/Eye/.test(o.name) && !/brow/i.test(o.name)) eyes = o; else if (/brow/i.test(o.name)) brows = o; } });
    body.material.roughness = 0.62; body.material.metalness = 0;
    const cloth = (c, r = 0.9) => new T.MeshStandardMaterial({ color: c, roughness: r, normalMap: FABRIC, normalScale: new T.Vector2(0.35, 0.35) });
    const parent = body.parent, out = { scene, body, sex, layers: {} };
    const add = (key, names, th, mat) => { const m = layer(body, names, th, mat); m.visible = false; parent.add(m); out.layers[key] = m; };
    add('tee', BONES.shirt, 0.006, cloth('#2f6bff')); add('long', BONES.shirt.concat(BONES.sleeves), 0.007, cloth('#2f6bff'));
    add('jacket', BONES.shirt.concat(BONES.sleeves), 0.016, cloth('#2b2f36', 0.75));
    add('pants', BONES.pants, 0.007, cloth('#2d3a5c')); add('shorts', BONES.shorts, 0.008, cloth('#2d3a5c'));
    add('shoes', BONES.shoes, 0.011, new T.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.45 }));
    // hair and a beard ride on the head bone
    scene.updateMatrixWorld(true); const head = body.skeleton.bones.find((b) => b.name === 'Head'); out.head = head;
    const inv = new T.Matrix4().copy(head.matrixWorld).invert();
    out.hair = {};
    for (const k in HAIR) { const src = HAIR[k]; if (!src) continue; const h = new T.Mesh(src.geometry, src.material.clone()); h.matrixAutoUpdate = false; h.matrix.copy(inv).multiply(src.matrixWorld); h.castShadow = true; h.visible = false; h.name = 'hair_' + k; head.add(h); out.hair[k] = h; }
    // a cap for people who wear one, sitting on top of the hair
    const hb = new T.Box3().setFromObject(HAIR.simpleparted || head); const top = new T.Vector3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2).applyMatrix4(inv);
    out.capAt = top; out.headScale = new T.Vector3().setFromMatrixScale(head.matrixWorld);
    // how tall the body stands, for scaling to the game's 1.8 m people
    body.computeBoundingBox && body.computeBoundingBox(); const bb = new T.Box3().setFromObject(scene, true); out.height = bb.max.y - bb.min.y || 1.8; out.minY = bb.min.y;
    return out;
  }

  /* ---------- turning a game person into a real one ---------- */
  const SKINREF = [232, 192, 162];
  const OUTFITS = { m: [['tee', 'pants'], ['long', 'pants'], ['jacket', 'pants'], ['tee', 'shorts'], ['long', 'pants']], f: [['tee', 'pants'], ['long', 'pants'], ['tee', 'shorts'], ['jacket', 'pants'], ['long', 'shorts']] };
  const HAIRS = { m: ['simpleparted', 'buzzed', 'simpleparted', 'buzzed'], f: ['long', 'buns', 'long', 'buzzedfemale'] };
  const HAIRCOL = ['#1b1210', '#2b1b12', '#4a2f1d', '#6b4a2f', '#a07040', '#151515', '#3a2a22', '#c8a26a'];
  P.register = (g, o) => { g.userData.look = o; if (P.ready) realize(g); else P.pending.add(g); };
  function realize(g) {
    if (g.userData.real) return; const o = g.userData.look || {}, seed = hash(String(o.shirt) + o.skin + o.pants + o.hat + (o.n || '')), sex = o.sex || (seed % 2 ? 'f' : 'm'), tp = TPL[sex]; if (!tp) return;
    // hide the old shapes (but keep the arm and leg pivots the game still moves)
    g.traverse((c) => { if (c.isMesh) c.visible = false; });
    const model = SU.clone(tp.scene); let body = null; const L = {}, H = {};
    model.traverse((c) => { if (c.isSkinnedMesh) { c.frustumCulled = false; c.castShadow = true; if (/Superhero|SuperHero/.test(c.name)) body = c; } if (c.name && c.name.startsWith('hair_')) H[c.name.slice(5)] = c; });
    // clones keep the template order of layers: tee, long, jacket, pants, shorts, shoes
    const layerKeys = Object.keys(tp.layers); let li = 0; model.traverse((c) => { if (c.name === 'cloth') L[layerKeys[li++]] = c; });
    const sk = new T.Color(o.skin || '#f1c27d'), tint = new T.Color(Math.min(0.94, (sk.r * 255) / SKINREF[0] * 0.9), Math.min(0.9, (sk.g * 255) / SKINREF[1] * 0.88), Math.min(0.88, (sk.b * 255) / SKINREF[2] * 0.86));
    body.material = body.material.clone(); body.material.color.copy(tint);
    const [top, bot] = OUTFITS[sex][seed % OUTFITS[sex].length];
    for (const k in L) L[k].visible = false;
    const use = (k, col) => { const m = L[k]; if (!m) return; m.visible = true; m.material = m.material.clone(); if (col) m.material.color.set(col); };
    use(top, top === 'jacket' ? ['#2b2f36', '#4a3a2a', '#1f3a5c', '#5a1f22'][seed % 4] : o.shirt); use(bot, o.pants); use('shoes', ['#1b1d22', '#f2f2f2', '#5b4330', '#2b2f36', '#8a1c22'][seed % 5]);
    const real = { model, body, L, H, sex, seed, mixer: new T.AnimationMixer(model), acts: {}, cur: null, last: performance.now(), lastPos: null, speed: 0, frame: -1 };
    const hairCol = o.hairColor || HAIRCOL[seed % HAIRCOL.length];
    real.setHair = (style, col) => {
      const map = { short: 'simpleparted', buzz: 'buzzed', long: 'long', pony: 'long', bun: 'buns', afro: 'buns', mohawk: 'buzzed', spiky: 'simpleparted', curly: 'buns', bald: null };
      const k = style in map ? map[style] : style; for (const h in H) if (h !== 'beard') H[h].visible = h === k;
      for (const h in H) { H[h].material = H[h].material.clone(); H[h].material.color.set(col || hairCol); }
    };
    real.setHair(HAIRS[sex][seed % HAIRS[sex].length], hairCol);
    if (sex === 'm' && H.beard) H.beard.visible = seed % 5 === 0;
    if (o.hat) { const hm = new T.MeshStandardMaterial({ color: o.hat, roughness: 0.6 }), head = model.getObjectByName('Head'), s = 1 / tp.headScale.y;
      const cap = new T.Mesh(new T.CylinderGeometry(0.115 * s, 0.12 * s, 0.075 * s, 20), hm); cap.position.copy(tp.capAt); cap.position.y -= 0.06 * s; head.add(cap);
      const brim = new T.Mesh(new T.BoxGeometry(0.2 * s, 0.012 * s, 0.11 * s), hm); brim.position.copy(tp.capAt); brim.position.y -= 0.09 * s; brim.position.z += 0.1 * s; head.add(brim);
      for (const h in H) if (h !== 'beard') H[h].visible = false; }
    const tall = (sex === 'm' ? 1.78 : 1.67) * (0.96 + (seed % 9) * 0.01); model.scale.setScalar(tall / tp.height); if (sex === 'm') { model.scale.x *= 0.93; model.scale.z *= 0.95; } model.position.y = -tp.minY * (tall / tp.height);
    g.add(model); g.userData.real = real; P.live.add(g);
    real.idle = ['Idle_Loop', 'Idle_LookAround_Loop', 'Idle_Loop', 'Idle_FoldArms_Loop', 'Idle_Talking_Loop'][seed % 5];
    body.onBeforeRender = (r) => { const f = r.info.render.frame; if (real.frame === f) return; real.frame = f; tick(g, real); };
  }

  /* ---------- choosing and playing the animation ---------- */
  function play(real, name, fade = 0.25, once = false) {
    if (real.cur === name) return real.acts[name]; const clip = CLIPS.get(name); if (!clip) return null;
    const a = real.acts[name] || (real.acts[name] = real.mixer.clipAction(clip));
    a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.setEffectiveTimeScale(1);
    if (once) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(T.LoopRepeat, Infinity);
    const prev = real.cur && real.acts[real.cur]; if (prev) prev.crossFadeTo(a, fade, false); a.play(); real.cur = name; return a;
  }
  function tick(g, real) {
    const now = performance.now(), dt = Math.min(0.1, (now - real.last) / 1000); real.last = now; if (dt <= 0) return;
    const e = g.matrixWorld.elements, px = e[12], pz = e[14];
    if (real.lastPos) { const d = Math.hypot(px - real.lastPos[0], pz - real.lastPos[1]) / dt; real.speed += (Math.min(d, 12) - real.speed) * Math.min(1, dt * 8); }
    real.lastPos = [px, pz];
    const u = g.userData, legs = u.legs, arms = u.arms, sp = real.speed;
    let want = u.anim || null, ts = 1, once = false;
    if (!want) {
      if (g.rotation.x < -1) { want = 'IdleToLay'; once = true; }
      else if (legs && legs[0].rotation.x < -1.2 && legs[1].rotation.x < -1.2) want = 'Sitting_Idle_Loop';
      else if (arms && arms[0].rotation.x < -0.9 && arms[0].rotation.x > -1.45 && arms[1].rotation.x < -0.9 && arms[1].rotation.x > -1.45) { want = 'Walk_Carry_Loop'; ts = sp > 0.3 ? Math.max(0.6, sp / 1.3) : 0.0001; }
      else if (arms && arms[1].rotation.x < -1.25 && arms[1].rotation.x > -1.9 && arms[0].rotation.x > -0.6) want = sp > 0.5 ? 'Jog_Fwd_Loop' : 'Pistol_Aim_Neutral';
      else if (sp > 6.2) { want = 'Sprint_Loop'; ts = Math.min(1.4, sp / 7); }
      else if (sp > 2.8) { want = 'Jog_Fwd_Loop'; ts = Math.min(1.5, sp / 3.6); }
      else if (sp > 0.25) { want = 'Walk_Loop'; ts = Math.max(0.55, Math.min(1.6, sp / 1.35)); }
      else want = real.idle;
    }
    // lying down: the game tips the whole person over; undo that and let the lie-down move do it
    real.model.rotation.x = g.rotation.x < -1 ? -g.rotation.x : 0;
    const a = play(real, want, 0.25, once); if (a) a.setEffectiveTimeScale(ts);
    real.mixer.update(dt);
  }

  // the game asks for a specific move (emotes): 'Dance_Loop', 'Celebration', … or null to stop
  P.anim = (g, name) => { if (g && g.userData) g.userData.anim = name; };
})();
