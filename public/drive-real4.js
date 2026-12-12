/* LSP Drive · realism layer 4: photo-scanned ground.
 * Roads, crossings, pavements, parks and grass get real photographed surfaces (Poly Haven, CC0):
 * colour, bumps (normal map) and shine (roughness map). Lane lines and zebra crossings are drawn
 * on a see-through layer just above the asphalt, so they stay crisp while the asphalt is real.
 * Loads after the city is built; until then the city keeps its painted look.
 */
(function () {
  'use strict';
  const R1 = window.LSPDriveReal; if (!R1) return;
  const base = R1.init;
  R1.init = function (ctx) { base(ctx); setTimeout(() => { try { start(ctx); } catch (e) { console.warn('photo ground off', e); } }, 600); };

  function start(C) {
    const T = C.T, loader = new T.TextureLoader(), aniso = Math.min(8, C.renderer.capabilities.getMaxAnisotropy());
    const tex = (file, color) => new Promise((ok) => loader.load('vendor/textures/' + file, (t) => {
      t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso;
      if (color) t.colorSpace = T.SRGBColorSpace;
      ok(t);
    }, undefined, () => ok(null)));
    const set = (name) => Promise.all([tex(name + '_diff.jpg', true), tex(name + '_nor.jpg'), tex(name + '_rough.jpg')]);
    Promise.all([set('asphalt'), set('pavement'), set('grass')]).then(([asphalt, pavement, grass]) => {
      if (!asphalt[0]) return; // files missing: keep the painted look
      // every surface material and mesh the city tagged
      const mats = {}, meshes = {};
      C.scene.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (m && m.userData && m.userData.surface) (meshes[m.userData.surface] = meshes[m.userData.surface] || []).push(o), mats[m.userData.surface] = m;
        if (o.userData.surface) (meshes[o.userData.surface] = meshes[o.userData.surface] || []).push(o), mats[o.userData.surface] = o.material;
      });
      // give a material a photo surface, repeating every `size` units over a plane w × h units big
      const apply = (m, maps, w, h, size, tint, nScale) => {
        if (!m) return;
        const [d, n, r] = maps.map((t) => (t ? t.clone() : null));
        for (const t of [d, n, r]) if (t) { t.repeat.set(w / size, h / size); t.needsUpdate = true; }
        m.map = d; m.normalMap = n; m.roughnessMap = r; m.roughness = 1;
        if (n) m.normalScale.set(nScale, nScale);
        m.color = new T.Color(tint);
        m.needsUpdate = true;
      };
      const S = C.CELL - C.ROAD;
      apply(mats.road, asphalt, 446, C.ROAD, 3.2, '#c9c9c9', 0.9);
      apply(mats.crossing, asphalt, C.ROAD + 0.2, C.ROAD + 0.2, 3.2, '#c9c9c9', 0.9);
      apply(mats.walk, pavement, S, S, 2.6, '#f2f2f2', 0.8);
      apply(mats.park, grass, S - 4, S - 4, 3, '#ffffff', 1);
      apply(mats.grass, grass, C.LAND * 2, C.LAND * 2, 3.5, '#e8f0e0', 1);
      // the rain code tunes how shiny the road is; keep it pointed at the road
      // lane lines and zebra crossings on a see-through layer just above the asphalt
      const lines = C.canvasTex(512, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = 'rgba(236,236,230,0.92)'; g.fillRect(0, 6, w, 3); g.fillRect(0, h - 9, w, 3);
        for (let x = 0; x < w; x += 128) g.fillRect(x, h / 2 - 2.5, 70, 5);
        // a little wear so the paint isn't perfect
        g.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.7})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
      }, [446 / 32, 1]);
      const zebra = C.canvasTex(64, 64, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(236,236,230,0.92)';
        for (let x = 4; x < w; x += 9) { g.fillRect(x, 0, 5, 7); g.fillRect(x, h - 7, 5, 7); g.fillRect(0, x, 7, 5); g.fillRect(w - 7, x, 7, 5); }
        g.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.6})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
      });
      zebra.wrapS = zebra.wrapT = T.ClampToEdgeWrapping;
      const paint = (map) => new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const lineMat = paint(lines), zebraMat = paint(zebra);
      for (const [key, mat] of [['road', lineMat], ['crossing', zebraMat]]) for (const o of meshes[key] || []) {
        const over = new T.Mesh(o.geometry, mat); over.position.copy(o.position); over.position.y += 0.004; over.rotation.copy(o.rotation); over.scale.copy(o.scale);
        over.receiveShadow = true; over.renderOrder = 1; C.scene.add(over);
      }
      R1.photoGround = true;
    });
  }
})();
