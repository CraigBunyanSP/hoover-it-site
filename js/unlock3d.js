// The unlockable hoovers, built in code like the four starters (Craig 2026-12-19: same process, 4 looks each + star power-ups).
//   window.HoverJetBuild(THREE, look)  floating pod on a glowing air cushion. Power 1 twin jet boosters (speed), power 2 vortex intake (reach)
//   window.SteamBuild(THREE, look)     little steam cleaner with a tank, puffing steam and a hose wand. Power 1 pressure tank (speed), power 2 wide steam wand (reach)
//   window.BarrelBuild(THREE, look)    round smiley barrel with a long hose, seasonal skins. Power 1 long hose + wide floor tool (reach), power 2 rocket wheels (speed)
// Each returns a Group (faces +Z, about 1 unit tall) with userData.setPower(0..2) and userData.tick(dt, speed).
(function () {
  function kit(THREE) {
    const col = c => { const k = new THREE.Color(c); k.convertSRGBToLinear(); return k; };
    const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({color: col(c), roughness: 0.45}, o || {}));
    const glow = (c, o) => new THREE.MeshBasicMaterial(Object.assign({color: col(c)}, o || {}));
    const add = (g) => (geo, m, name, p, parent) => { const o = new THREE.Mesh(geo, m); o.name = name; if (p) o.position.set(p[0], p[1], p[2]); o.castShadow = true; (parent || g).add(o); return o; };
    const addEye = (A, M, x, y, z, s, ry) => { const e = A(new THREE.SphereGeometry(0.045 * s, 18, 12), M.eye, 'face_eye', [x, y, z]); e.scale.set(0.9, 1.25, 0.45); if (ry) e.rotation.y = ry;
      A(new THREE.SphereGeometry(0.014 * s, 10, 8), M.white, 'face_glint', [x + 0.013 * s, y + 0.025 * s, z + 0.018 * Math.cos(ry || 0)]); return e; };
    const smile = (A, M, w, y, z, ry) => { const s = A(new THREE.TorusGeometry(w, 0.01, 8, 20, Math.PI * 0.8), M.eye, 'face_smile', [Math.sin(ry || 0) * z, y, Math.cos(ry || 0) * z]); s.rotation.set(0, ry || 0, Math.PI * 1.1); return s; };
    const hose = (A, M, pts, r) => A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 40, r, 10), M, 'u_hose');
    const base = {eye: mat('#140f1c', {roughness: 0.3}), white: glow('#ffffff'), tyre: mat('#26222c', {roughness: 0.8}), chrome: mat('#e9edf2', {roughness: 0.2, metalness: 0.8}),
      cheek: mat('#ff8fb8', {roughness: 0.9}), add: (o) => new THREE.MeshBasicMaterial(Object.assign({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}, o))};
    return {col, mat, glow, add, addEye, smile, hose, base};
  }
  const wheel = (THREE, A, M, x, y, z, r, w) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.order = 'ZYX'; g.rotation.z = Math.PI / 2;
    A(new THREE.CylinderGeometry(r, r, w, 20), M.tyre, 'u_wheel', null, g); A(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.01, 14), M.hub || M.chrome, 'u_hub', null, g); return g; };

  // ---------------- Hover Jet
  const JET = {
    A: {name: 'Sky', body: '#f4f6fb', panel: '#7cc8f2', visor: '#2a3a5c', eye: '#9ff0ff', glow: '#7ff3ff', nose: '#ffb3c7'},
    B: {name: 'Racer', body: '#ff4d5e', panel: '#f4f6fb', visor: '#1d1820', eye: '#ffef7a', glow: '#ffb020', nose: '#f4f6fb', number: 1},
    C: {name: 'Jelly', body: '#8ff0d0', panel: '#c9a7ff', visor: '#3d2a5c', eye: '#ffffff', glow: '#c9a7ff', nose: '#ff8cc6', jelly: 1},
    D: {name: 'Chrome', body: '#d7dce3', panel: '#ff8a1f', visor: '#1d1820', eye: '#7ff3ff', glow: '#7ff3ff', nose: '#ff8a1f', chrome: 1},
  };
  function hoverJet(THREE, look) {
    const L = JET[look] || JET.A, K = kit(THREE), g = new THREE.Group(); g.name = 'HoverJet'; const A = K.add(g);
    const M = Object.assign({}, K.base, {body: K.mat(L.body, L.chrome ? {roughness: 0.2, metalness: 0.7} : L.jelly ? {roughness: 0.1, transparent: true, opacity: 0.85} : {}),
      panel: K.mat(L.panel), visor: K.mat(L.visor, {roughness: 0.15}), led: K.glow(L.eye), nose: K.mat(L.nose), skirt: K.mat('#2f2c36', {roughness: 0.5}),
      cushion: K.base.add({color: K.col(L.glow), opacity: 0.55}), flame: K.base.add({color: K.col('#7ff3ff'), opacity: 0.85})});
    const pod = new THREE.Group(); g.add(pod);   // everything that bobs
    const cushion = A(new THREE.CylinderGeometry(0.38, 0.42, 0.04, 40), M.cushion, 'face_cushion', [0, 0.03, 0]); cushion.castShadow = false;
    A(new THREE.TorusGeometry(0.36, 0.035, 12, 40), M.skirt, 'u_skirt', [0, 0.13, 0], pod).rotation.x = Math.PI / 2;
    A(new THREE.CylinderGeometry(0.34, 0.3, 0.06, 40), M.panel, 'u_deck', [0, 0.12, 0], pod);
    const shell = A(new THREE.SphereGeometry(0.3, 32, 20), M.body, 'u_shell', [0, 0.42, -0.02], pod); shell.scale.set(0.95, 1.05, 1);
    const vis = A(new THREE.SphereGeometry(0.302, 32, 16, Math.PI / 2 - 0.9, 1.8, 0.9, 0.75), M.visor, 'u_visor', [0, 0.42, -0.02], pod); vis.scale.copy(shell.scale);
    for (const s of [-1, 1]) { const e = A(new THREE.SphereGeometry(0.05, 16, 10), M.led, 'face_eye', [s * 0.09, 0.49, 0.26], pod); e.scale.set(0.9, 1.3, 0.35); e.rotation.y = s * 0.3; }
    A(new THREE.TorusGeometry(0.035, 0.01, 6, 16, Math.PI), M.led, 'face_smile', [0, 0.39, 0.285], pod).rotation.z = Math.PI;
    for (const s of [-1, 1]) A(new THREE.SphereGeometry(0.07, 16, 10), M.panel, 'u_earpod', [s * 0.29, 0.44, -0.02], pod).scale.set(0.5, 1, 1);
    const nose = A(new THREE.CylinderGeometry(0.06, 0.09, 0.2, 20), M.nose, 'u_nose', [0, 0.2, 0.32], pod); nose.rotation.x = Math.PI / 2 + 0.35;
    if (L.number) { A(new THREE.CircleGeometry(0.07, 24), K.mat('#f4f6fb'), 'face_roundel', [0, 0.62, 0.15], pod).rotation.x = -1.0;
      A(new THREE.BoxGeometry(0.018, 0.08, 0.01), M.eye, 'face_num', [0, 0.625, 0.16], pod).rotation.x = -1.0; }
    if (L.chrome) for (const s of [-1, 1]) { const f = A(new THREE.BoxGeometry(0.02, 0.18, 0.16), M.panel, 'u_fin', [s * 0.18, 0.62, -0.2], pod); f.rotation.x = 0.5; f.rotation.z = -s * 0.3; }
    A(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), M.chrome, 'u_antenna', [0.08, 0.76, -0.04], pod).rotation.z = -0.2;
    A(new THREE.SphereGeometry(0.022, 10, 8), M.led, 'face_tip', [0.095, 0.83, -0.04], pod);
    // power 1: twin jet boosters
    const p1 = new THREE.Group(); pod.add(p1); const flames = [];
    for (const s of [-1, 1]) { const b = A(new THREE.CylinderGeometry(0.06, 0.075, 0.24, 18), M.chrome, 'u_booster', [s * 0.28, 0.3, -0.24], p1); b.rotation.x = Math.PI / 2 - 0.3;
      A(new THREE.TorusGeometry(0.07, 0.014, 8, 18), M.panel, 'u_boosterrim', [s * 0.28, 0.27, -0.36], p1).rotation.x = Math.PI / 2 - 0.3;
      const f = A(new THREE.ConeGeometry(0.055, 0.2, 14), M.flame, 'face_flame', [s * 0.28, 0.24, -0.47], p1); f.rotation.x = -Math.PI / 2 - 0.3; f.castShadow = false; flames.push(f); }
    // power 2: vortex intake on the nose, a big glowing turbine mouth
    const p2 = new THREE.Group(); pod.add(p2);
    const mouth = A(new THREE.CylinderGeometry(0.17, 0.11, 0.14, 28, 1, true), M.chrome, 'u_intake', [0, 0.16, 0.42], p2); mouth.rotation.x = Math.PI / 2 + 0.35; mouth.material.side = THREE.DoubleSide;
    const fan = new THREE.Group(); fan.position.set(0, 0.165, 0.4); fan.rotation.x = 0.35; p2.add(fan);
    for (let i = 0; i < 6; i++) { const bl = A(new THREE.BoxGeometry(0.13, 0.012, 0.03), M.panel, 'u_fanblade', null, fan); bl.rotation.z = i * Math.PI / 3; bl.rotation.y = 0.4; }
    const ring = A(new THREE.TorusGeometry(0.17, 0.016, 8, 32), M.cushion, 'face_vortex', [0, 0.18, 0.47], p2); ring.rotation.x = 0.35; ring.castShadow = false;
    let power = -1, t = 0;
    const setPower = n => { n = Math.max(0, Math.min(2, n | 0)); if (n === power) return; power = n; p1.visible = n >= 1; p2.visible = n >= 2; nose.visible = n < 2; };
    const tick = (dt, sp) => { t += dt; pod.position.y = 0.04 + Math.sin(t * 3) * 0.02; cushion.material.opacity = 0.45 + 0.15 * Math.sin(t * 9); cushion.scale.setScalar(1 + 0.03 * Math.sin(t * 9));
      fan.rotation.z += dt * (12 + sp * 6); for (const f of flames) f.scale.y = 0.5 + Math.min(1, sp / 3) * (0.9 + Math.sin(t * 40 + f.position.x * 9) * 0.25); };
    setPower(0); g.userData = {setPower, tick, get power() { return power; }, look, name: L.name}; return g;
  }

  // ---------------- Steam cleaner
  const STEAM = {
    A: {name: 'Minty', body: '#fbf6ec', tank: '#8ff0d0', trim: '#5b5f6a', knob: '#ff8cc6', style: 'plain'},
    B: {name: 'Kettle', body: '#d7dce3', tank: '#ffb3a0', trim: '#2f2c36', knob: '#e2453c', style: 'kettle', chrome: 1},
    C: {name: 'Teapot', body: '#fff2fa', tank: '#9fd8ff', trim: '#4a7ac9', knob: '#ffd23f', style: 'teapot'},
    D: {name: 'Choo-choo', body: '#2f9e6a', tank: '#ffd23f', trim: '#1d1820', knob: '#e2453c', style: 'train'},
  };
  function steam(THREE, look) {
    const L = STEAM[look] || STEAM.A, K = kit(THREE), g = new THREE.Group(); g.name = 'Steam'; const A = K.add(g);
    const M = Object.assign({}, K.base, {body: K.mat(L.body, L.chrome ? {roughness: 0.2, metalness: 0.7} : {}), trim: K.mat(L.trim), knob: K.mat(L.knob),
      tank: new THREE.MeshStandardMaterial({color: K.col(L.tank), roughness: 0.1, transparent: true, opacity: 0.6, depthWrite: false}), water: K.mat('#4fc3f7', {roughness: 0.1}),
      puff: new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 1, transparent: true, opacity: 0.85, depthWrite: false}), hose: K.mat('#5b5f6a', {roughness: 0.7}), dots: K.mat(L.trim)});
    M.hub = M.knob;
    // body: a rounded upright capsule on two big back wheels and a front caster
    const body = A(new THREE.CylinderGeometry(0.24, 0.27, 0.5, 32), M.body, 'u_body', [0, 0.36, 0]);
    A(new THREE.SphereGeometry(0.24, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.body, 'u_top', [0, 0.61, 0]).scale.y = 0.7;
    A(new THREE.TorusGeometry(0.27, 0.02, 8, 32), M.trim, 'u_band', [0, 0.12, 0]).rotation.x = Math.PI / 2;
    // see-through water tank on the side with water sloshing inside
    const tank = A(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 20), M.tank, 'face_tank', [0.22, 0.38, -0.06]); tank.castShadow = false;
    const water = A(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 16), M.water, 'u_water', [0.22, 0.31, -0.06]);
    const wheels = [wheel(THREE, A, M, -0.28, 0.09, -0.12, 0.09, 0.05), wheel(THREE, A, M, 0.3, 0.09, -0.12, 0.09, 0.05)];
    A(new THREE.SphereGeometry(0.04, 12, 8), M.trim, 'u_caster', [0, 0.04, 0.16]);
    // face on the front
    K.addEye(A, M, -0.08, 0.46, 0.235, 1); K.addEye(A, M, 0.08, 0.46, 0.235, 1); K.smile(A, M, 0.045, 0.39, 0.25);
    for (const s of [-1, 1]) A(new THREE.SphereGeometry(0.028, 12, 8), M.cheek, 'face_cheek', [s * 0.15, 0.4, 0.2]).scale.set(1, 0.6, 0.3);
    // look details
    let chimney = [0, 0.78, 0];
    if (L.style === 'plain') A(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16), M.trim, 'u_cap', [0, 0.78, 0]);
    if (L.style === 'kettle') { const h = A(new THREE.TorusGeometry(0.16, 0.025, 10, 24, Math.PI), M.trim, 'u_handle', [0, 0.72, 0]); h.rotation.y = Math.PI / 2;
      A(new THREE.SphereGeometry(0.045, 14, 10), M.knob, 'u_lidknob', [0, 0.8, 0]); const sp = A(new THREE.CylinderGeometry(0.025, 0.045, 0.18, 14), M.body, 'u_spout', [-0.25, 0.56, 0.02]); sp.rotation.z = 0.9; chimney = [-0.33, 0.62, 0.02]; }
    if (L.style === 'teapot') { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; A(new THREE.CircleGeometry(0.025, 5), M.dots, 'face_flower', [Math.sin(a) * 0.272, 0.25 + (i % 2) * 0.12, Math.cos(a) * 0.272]).rotation.y = a; }
      const h = A(new THREE.TorusGeometry(0.1, 0.025, 10, 20, Math.PI * 1.3), M.trim, 'u_handle', [-0.27, 0.42, 0]); h.rotation.set(0, Math.PI / 2, Math.PI * 0.85);
      A(new THREE.SphereGeometry(0.045, 14, 10), M.knob, 'u_lidknob', [0, 0.8, 0]); chimney = [0, 0.82, 0]; }
    if (L.style === 'train') { A(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 16), M.trim, 'u_funnel', [0, 0.82, 0.04]); A(new THREE.CylinderGeometry(0.09, 0.06, 0.04, 16), M.trim, 'u_funneltop', [0, 0.92, 0.04]);
      A(new THREE.BoxGeometry(0.4, 0.06, 0.08), M.knob, 'u_cowcatcher', [0, 0.05, 0.25]).rotation.x = 0.5; A(new THREE.SphereGeometry(0.035, 12, 8), K.glow('#fff4b8'), 'face_lamp', [0, 0.6, 0.2]); chimney = [0, 0.94, 0.04]; }
    // steam puffs
    const puffs = []; for (let i = 0; i < 4; i++) { const p = A(new THREE.SphereGeometry(0.05 + i * 0.012, 12, 8), M.puff, 'face_puff', chimney); p.castShadow = false; p.userData.ph = i / 4; puffs.push(p); }
    // hose to a wand and small floor head in front
    const hs = A(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), M.trim, 'u_port', [-0.2, 0.28, 0.12]); hs.rotation.z = Math.PI / 2;
    let hoseM = null; const head = new THREE.Group(); g.add(head);
    const smallHead = A(new THREE.BoxGeometry(0.26, 0.05, 0.09), M.trim, 'u_head', [0, 0.03, 0], head);
    const setHose = z => { if (hoseM) { g.remove(hoseM); hoseM.geometry.dispose(); } hoseM = K.hose(A, M.hose, [[-0.22, 0.28, 0.12], [-0.38, 0.3, 0.2], [-0.3, 0.2, z - 0.15], [-0.05, 0.07, z - 0.02]], 0.022); };
    // power 1: pressure tank with gauge on the back, steam jets out the bottom
    const p1 = new THREE.Group(); g.add(p1);
    const ptank = A(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 20), M.chrome, 'u_ptank', [0, 0.4, -0.28], p1);
    const gauge = A(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 20), K.mat('#fbf6ec'), 'u_gauge', [0, 0.5, -0.4], p1); gauge.rotation.x = Math.PI / 2;
    const needle = A(new THREE.BoxGeometry(0.008, 0.05, 0.005), M.eye, 'face_needle', [0, 0.5, -0.412], p1); needle.geometry.translate(0, 0.02, 0);
    const jets = []; for (const s of [-1, 1]) { const j = A(new THREE.SphereGeometry(0.05, 10, 8), M.puff, 'face_jetpuff', [s * 0.08, 0.06, -0.4], p1); j.castShadow = false; jets.push(j); }
    // power 2: wide steam wand head with a mist curtain
    const p2 = new THREE.Group(); head.add(p2);
    A(new THREE.BoxGeometry(0.56, 0.06, 0.13), M.knob, 'u_widehead', [0, 0.035, 0], p2); A(new THREE.BoxGeometry(0.6, 0.02, 0.15), M.trim, 'u_wideskid', [0, 0.01, 0], p2);
    const mist = A(new THREE.BoxGeometry(0.56, 0.1, 0.02), K.base.add({color: K.col('#ffffff'), opacity: 0.35}), 'face_mist', [0, 0.06, 0.08], p2); mist.castShadow = false;
    let power = -1, t = 0;
    const setPower = n => { n = Math.max(0, Math.min(2, n | 0)); if (n === power) return; power = n; p1.visible = n >= 1; p2.visible = n >= 2; smallHead.visible = n < 2;
      head.position.set(0, 0, 0.42 + (n >= 2 ? 0.04 : 0)); setHose(head.position.z); };
    const tick = (dt, sp) => { t += dt; for (const p of puffs) { const u = (t * 0.6 + p.userData.ph) % 1; p.position.set(chimney[0] + Math.sin(u * 6) * 0.03, chimney[1] + u * 0.35, chimney[2] - u * 0.1); p.scale.setScalar(0.6 + u * 1.2); p.material.opacity = 0.85 * (1 - u); }
      water.position.y = 0.31 + Math.sin(t * 5) * 0.01; water.rotation.z = Math.sin(t * 4) * 0.08 * Math.min(1, sp);
      needle.rotation.z = -0.8 + Math.sin(t * 2) * 0.2 + Math.min(1, sp / 3) * 1.2; jets.forEach((j, i) => j.scale.setScalar(0.5 + ((t * 3 + i * 0.5) % 1) * Math.min(1.5, sp)));
      mist.material.opacity = 0.25 + 0.15 * Math.sin(t * 12); for (const w of wheels) w.rotation.y -= dt * sp * 9; };
    setPower(0); g.userData = {setPower, tick, get power() { return power; }, look, name: L.name}; return g;
  }

  // ---------------- Round smiley barrel (our own design, seasonal skins)
  const BARREL = {
    A: {name: 'Lilac', body: '#c9b8f2', lid: '#e9e2fb', trim: '#8f7ad6', hose: '#a78bea', skin: 'plain'},
    B: {name: 'Christmas tree', body: '#2f9e6a', lid: '#1f7a50', trim: '#e2453c', hose: '#e2453c', skin: 'xmas'},
    C: {name: 'Pumpkin', body: '#ff8a1f', lid: '#2f9e6a', trim: '#c65d0a', hose: '#5b3a1a', skin: 'pumpkin'},
    D: {name: 'Easter egg', body: '#fff2c9', lid: '#ffb3c7', trim: '#8fd8ff', hose: '#ffb3c7', skin: 'egg'},
  };
  function barrel(THREE, look) {
    const L = BARREL[look] || BARREL.A, K = kit(THREE), g = new THREE.Group(); g.name = 'Barrel'; const A = K.add(g);
    const M = Object.assign({}, K.base, {body: K.mat(L.body), lid: K.mat(L.lid), trim: K.mat(L.trim), hose: K.mat(L.hose, {roughness: 0.6}), hub: K.mat(L.trim)});
    // round barrel body with ribs, lid with a cap, eyes + big smile; the hose comes out of its "nose"
    const bodyGeo = new THREE.CylinderGeometry(0.3, 0.28, 0.5, 36, 6); { const p = bodyGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.12 * (1 - (y / 0.25) ** 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } bodyGeo.computeVertexNormals(); }
    A(bodyGeo, M.body, 'u_body', [0, 0.33, 0]);
    for (const y of [0.18, 0.48]) A(new THREE.TorusGeometry(0.32, 0.015, 8, 40), M.trim, 'u_rib', [0, y, 0]).rotation.x = Math.PI / 2;
    A(new THREE.CylinderGeometry(0.31, 0.3, 0.08, 36), M.lid, 'u_lid', [0, 0.62, 0]);
    if (L.skin !== 'xmas') A(new THREE.SphereGeometry(0.12, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.lid, 'u_cap', [0, 0.66, 0]).scale.y = 0.6;
    K.addEye(A, M, -0.1, 0.42, 0.318, 1.15); K.addEye(A, M, 0.1, 0.42, 0.318, 1.15); K.smile(A, M, 0.08, 0.3, 0.33);
    for (const s of [-1, 1]) A(new THREE.SphereGeometry(0.035, 12, 8), M.cheek, 'face_cheek', [s * 0.2, 0.33, 0.28]).scale.set(1, 0.6, 0.3);
    const port = A(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 16), M.trim, 'u_port', [0, 0.2, 0.33]); port.rotation.x = Math.PI / 2;
    const wheels = [wheel(THREE, A, M, -0.3, 0.07, -0.15, 0.07, 0.05), wheel(THREE, A, M, 0.3, 0.07, -0.15, 0.07, 0.05)];
    // seasonal skins
    if (L.skin === 'xmas') { A(new THREE.ConeGeometry(0.22, 0.34, 28), K.mat('#1f7a50'), 'u_treetop', [0, 0.82, 0]);
      const star = A(new THREE.OctahedronGeometry(0.07), K.glow('#ffd23f'), 'face_star', [0, 1.02, 0]); star.scale.set(1, 1.2, 0.5);
      const bc = ['#e2453c', '#ffd23f', '#8fd8ff', '#ff8cc6']; for (let i = 0; i < 10; i++) { const a = i * 1.3; A(new THREE.SphereGeometry(0.028, 12, 8), K.mat(bc[i % 4], {roughness: 0.2, metalness: 0.3}), 'face_bauble', [Math.sin(a) * 0.33, 0.2 + (i % 4) * 0.09, Math.cos(a) * 0.33]); }
      const tinsel = A(new THREE.TorusGeometry(0.335, 0.012, 6, 40), K.mat('#ffd23f', {metalness: 0.6, roughness: 0.3}), 'u_tinsel', [0, 0.34, 0]); tinsel.rotation.x = Math.PI / 2 + 0.25; }
    if (L.skin === 'pumpkin') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const r = A(new THREE.BoxGeometry(0.02, 0.44, 0.02), M.trim, 'face_groove', [Math.sin(a) * 0.33, 0.33, Math.cos(a) * 0.33]); r.rotation.y = a; if (Math.abs(Math.sin(a)) < 0.4 && Math.cos(a) > 0) r.visible = false; }
      const st = A(new THREE.CylinderGeometry(0.03, 0.045, 0.12, 10), K.mat('#5b3a1a'), 'u_stalk', [0, 0.74, 0]); st.rotation.z = 0.3; A(new THREE.SphereGeometry(0.07, 12, 8), K.mat('#2f9e6a'), 'u_leaf', [0.07, 0.72, 0]).scale.set(1, 0.3, 0.6); }
    if (L.skin === 'egg') { for (const [y, c] of [[0.2, '#8fd8ff'], [0.33, '#ffb3c7'], [0.46, '#b6f0a0']]) { const z = A(new THREE.TorusGeometry(0.325, 0.022, 6, 24, Math.PI * 2), K.mat(c), 'face_zigzag', [0, y, 0]); z.rotation.x = Math.PI / 2; z.scale.z = 0.6; }
      const bow = A(new THREE.TorusKnotGeometry(0.05, 0.015, 40, 6, 2, 3), K.mat('#ff8cc6'), 'u_bow', [0, 0.72, 0]); bow.scale.set(1.4, 0.6, 1); }
    // hose curls round to a floor tool in front
    let hoseM = null; const tool = new THREE.Group(); g.add(tool);
    const small = A(new THREE.BoxGeometry(0.28, 0.05, 0.1), M.trim, 'u_tool', [0, 0.03, 0], tool);
    const setHose = (z, long) => { if (hoseM) { g.remove(hoseM); hoseM.geometry.dispose(); }
      hoseM = K.hose(A, M.hose, long ? [[0, 0.2, 0.37], [0.25, 0.18, 0.5], [0.35, 0.3, 0.75], [0.1, 0.2, z - 0.2], [0, 0.07, z - 0.03]] : [[0, 0.2, 0.37], [0.2, 0.16, 0.45], [0.12, 0.12, z - 0.12], [0, 0.07, z - 0.03]], 0.03);
      const p = hoseM.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const w = Math.sin(i * 0.9) * 0.004; p.setX(i, p.getX(i) + w); } };
    // power 1: long hose and a wide floor tool
    const p1 = new THREE.Group(); tool.add(p1);
    A(new THREE.BoxGeometry(0.58, 0.06, 0.13), M.trim, 'u_widetool', [0, 0.035, 0], p1); A(new THREE.BoxGeometry(0.54, 0.015, 0.03), M.eye, 'u_bristles', [0, 0.008, 0.06], p1);
    // power 2: rocket wheels, chunky back wheels with little boosters
    const p2 = new THREE.Group(); g.add(p2); const flames = [];
    for (const s of [-1, 1]) { const w = wheel(THREE, A, Object.assign({}, M, {hub: K.mat('#ffd23f')}), s * 0.36, 0.12, -0.14, 0.12, 0.08); p2.add(w); wheels.push(w);
      const r = A(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 14), M.chrome, 'u_rocket', [s * 0.2, 0.2, -0.34], p2); r.rotation.x = Math.PI / 2;
      const f = A(new THREE.ConeGeometry(0.04, 0.14, 12), K.base.add({color: K.col('#ffb020'), opacity: 0.85}), 'face_flame', [s * 0.2, 0.2, -0.47], p2); f.rotation.x = -Math.PI / 2; f.castShadow = false; flames.push(f); }
    let power = -1, t = 0;
    const setPower = n => { n = Math.max(0, Math.min(2, n | 0)); if (n === power) return; power = n; p1.visible = n >= 1; small.visible = n < 1; p2.visible = n >= 2;
      wheels[0].visible = wheels[1].visible = n < 2; tool.position.set(0, 0, n >= 1 ? 0.95 : 0.6); setHose(tool.position.z, n >= 1); };
    const tick = (dt, sp) => { t += dt; for (const w of wheels) w.rotation.y -= dt * sp * 10; for (const f of flames) f.scale.y = 0.5 + Math.min(1, sp / 3) * (0.9 + Math.sin(t * 40 + f.position.x * 9) * 0.25); };
    setPower(0); g.userData = {setPower, tick, get power() { return power; }, look, name: L.name}; return g;
  }
  window.HoverJetBuild = hoverJet; window.HoverJetLooks = JET;
  window.SteamBuild = steam; window.SteamLooks = STEAM;
  window.BarrelBuild = barrel; window.BarrelLooks = BARREL;
})();
