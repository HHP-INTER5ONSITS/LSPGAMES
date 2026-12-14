/* LSP Drive · real 3D models (Poly Haven, CC0): sofas, chairs, desks, shelves, plants, barber chairs,
 * laptops, a chandelier, fire hydrants, bins, benches, a covered car and more. Each model is a small
 * compressed .glb in vendor/models. They load in the background; anything placed before its model
 * has arrived shows up a moment later. Copies share their geometry and materials, and street props
 * are drawn as instanced meshes, so hundreds of them cost very little.
 */
(function () {
  'use strict';
  const M = (window.LSPModels = { T: null, lib: new Map(), wait: new Map(), ok: false });
  let loader = null, T = null;
  const SPLIT = new Set(['fire_hydrant', 'metal_trash_can', 'exterior_aircon_unit']);
  const ALL = ['sofa_02', 'ArmChair_01', 'modern_arm_chair_01', 'modern_coffee_table_01', 'dining_table', 'dining_chair_02', 'metal_office_desk', 'SchoolDesk_01', 'SchoolChair_01', 'potted_plant_04', 'potted_plant_01', 'television_02', 'steel_frame_shelves_01', 'wooden_display_shelves_01', 'CashRegister_01', 'BarberShopChair_01', 'bar_chair_round_01', 'Chandelier_01', 'standing_chalkboard_01', 'classic_laptop', 'fire_hydrant', 'metal_trash_can', 'painted_wooden_bench', 'planter_box_01', 'utility_box_01', 'outdoor_table_chair_set_01', 'covered_car', 'exterior_aircon_unit'];

  function init(T_) {
    if (loader) return loader; T = M.T = T_;
    loader = Promise.all([import('./vendor/addons/loaders/GLTFLoader.js'), import('./vendor/addons/libs/meshopt_decoder.module.js')]).then(([gl, mo]) => {
      const l = new gl.GLTFLoader(); l.setMeshoptDecoder(mo.MeshoptDecoder); return l;
    }).catch((e) => { console.warn('models off', e); return null; });
    return loader;
  }
  // load one model; centre it on x/z with its base at y = 0
  function load(name) {
    if (M.lib.has(name)) return Promise.resolve(M.lib.get(name));
    if (name.includes('@')) return load(name.split('@')[0]).then(() => M.lib.get(name) || null);
    if (M.wait.has(name)) return M.wait.get(name);
    const p = loader.then((l) => new Promise((res) => {
      if (!l) return res(null);
      l.load('vendor/models/' + name + '.glb', (g) => {
        const root = g.scene; root.updateMatrixWorld(true);
        const bb = new T.Box3().setFromObject(root), c = bb.getCenter(new T.Vector3());
        const wrap = new T.Group(); root.position.set(-c.x, -bb.min.y, -c.z); wrap.add(root);
        root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material.envMapIntensity = 1; } } });
        wrap.userData.size = bb.getSize(new T.Vector3());
        // one flat list of parts (geometry + material + local matrix) for instancing
        wrap.updateMatrixWorld(true); const parts = []; wrap.traverse((o) => { if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, m: o.matrixWorld.clone() }); });
        wrap.userData.parts = parts;
        M.lib.set(name, wrap);
        // models that hold several versions side by side (two hydrants, two bins…) become name@0, name@1, …
        if (parts.length > 1 && SPLIT.has(name)) parts.forEach((p, i) => {
          const m = new T.Mesh(p.geo, p.mat); m.applyMatrix4(p.m); m.castShadow = m.receiveShadow = true; const g2 = new T.Group(); g2.add(m); g2.updateMatrixWorld(true);
          const b2 = new T.Box3().setFromObject(g2), c2 = b2.getCenter(new T.Vector3()); m.position.x -= c2.x; m.position.z -= c2.z; m.position.y -= b2.min.y; g2.updateMatrixWorld(true);
          g2.userData.size = b2.getSize(new T.Vector3()); g2.userData.parts = [{ geo: p.geo, mat: p.mat, m: m.matrixWorld.clone() }]; M.lib.set(name + '@' + i, g2);
        });
        res(wrap);
      }, undefined, () => res(null));
    }));
    M.wait.set(name, p); return p;
  }
  M.start = (T_) => { init(T_); ALL.forEach((n) => load(n)); M.ok = true; return Promise.all(ALL.map((n) => M.wait.get(n))); };
  M.has = (name) => M.lib.has(name);
  M.size = (name) => (M.lib.has(name) ? M.lib.get(name).userData.size : null);
  // put a copy in a parent group; `fit` scales it so its longest side matches, `h` matches the height
  M.place = (name, parent, x, y, z, ry = 0, opt = {}) => {
    const holder = new T.Group(); holder.position.set(x, y, z); holder.rotation.y = ry; parent.add(holder);
    const put = (tpl) => {
      if (!tpl || !holder.parent) return; const c = tpl.clone(true), sz = tpl.userData.size;
      let s = opt.s || 1; if (opt.fit) s = opt.fit / Math.max(sz.x, sz.z); if (opt.h) s = opt.h / sz.y;
      c.scale.setScalar(s); c.traverse((o) => { if (o.isMesh) { o.userData.shared = true; o.castShadow = opt.shadow !== false; } }); holder.add(c);
    };
    if (M.lib.has(name)) put(M.lib.get(name)); else if (loader) load(name).then(put);
    return holder;
  };
  // many copies at once as instanced meshes: list of [x, y, z, rotY, scale]
  M.instanced = (name, parent, list) => {
    const g = new T.Group(); parent.add(g);
    const build = (tpl) => {
      if (!tpl || !list.length || !g.parent) return; const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), out = new T.Matrix4();
      for (const p of tpl.userData.parts) {
        const im = new T.InstancedMesh(p.geo, p.mat, list.length);
        list.forEach(([x, y, z, ry = 0, s = 1], i) => { q.setFromEuler(e.set(0, ry, 0)); m4.compose(v.set(x, y, z), q, sc.set(s, s, s)); out.multiplyMatrices(m4, p.m); im.setMatrixAt(i, out); });
        im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.shared = true; g.add(im);
      }
    };
    if (M.lib.has(name)) build(M.lib.get(name)); else if (loader) load(name).then(build);
    return g;
  };
})();
