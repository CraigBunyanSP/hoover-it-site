// Bumble, the upright with the balloon bag, built in code so its parts can change in play.
// Craig 2026-12-19: four looks of the same character, with a light in the base and a base that clearly points
// forward, after the 1970s upright reference (low wide floor unit, long handle, cloth bag).
// Each star in a round is a power-up that shows on the model:
//   power 1 = suction reach, with a spinning beater-bar nose and side brushes
//   power 2 = speed, with a chrome turbo motor, exhausts and twin spotlights
// window.BumbleBuild(THREE, look) -> Group, units match models/bumble_a.gltf.json (about 1.4 tall, faces +Z).
//   g.userData.setPower(n) 0..2, g.userData.setFill(f) 0..1 swells the bag, g.userData.tick(dt, speed)
(function () {
  const LOOKS = {
    A: {name: 'Classic', base: '#2f86b8', hood: '#58b4e8', trim: '#f4f1ea', pole: '#2f86b8', bag: '#f0973a', grip: '#2a2a33', eyes: 'round', nose: 'round', hump: 'dome'},
    B: {name: 'Seventies', base: '#c8803a', hood: '#e8a95a', trim: '#f3e6c8', pole: '#f3e6c8', bag: '#d9a441', grip: '#7a4a24', eyes: 'sleepy', nose: 'wedge', hump: 'vents', chrome: 1},
    C: {name: 'Teal window', base: '#1fa39a', hood: '#43c7bb', trim: '#f4f1ea', pole: '#cfd6dc', bag: '#f2b632', grip: '#2a2a33', eyes: 'round', nose: 'wedge', hump: 'window'},
    D: {name: 'Rocket', base: '#e2453c', hood: '#ff6b5e', trim: '#fff6e8', pole: '#fff6e8', bag: '#ffd23f', grip: '#2a2a33', eyes: 'brows', nose: 'point', hump: 'fins', chrome: 1},
  };
  let BEAM = null;
  function beamTex(THREE) { if (BEAM) return BEAM; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); BEAM = new THREE.CanvasTexture(c); return BEAM; }
  function build(THREE, look) {
    const L = LOOKS[look] || LOOKS.A, g = new THREE.Group(); g.name = 'Bumble';
    const col = c => { const k = new THREE.Color(c); k.convertSRGBToLinear(); return k; };
    const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({color: col(c), roughness: 0.55}, o || {}));
    const add = (geo, m, name, p, parent) => { const o = new THREE.Mesh(geo, m); o.name = name; if (p) o.position.set(p[0], p[1], p[2]); o.castShadow = true; (parent || g).add(o); return o; };
    const M = {base: mat(L.base), hood: mat(L.hood), trim: mat(L.trim), pole: mat(L.pole), bag: mat(L.bag, {roughness: 0.75}), grip: mat(L.grip),
      eye: mat('#140f1c', {roughness: 0.3}), white: mat('#ffffff', {roughness: 0.2}), tyre: mat('#26222c', {roughness: 0.8}), chrome: mat('#e9edf2', {roughness: 0.2, metalness: 0.8}),
      lens: new THREE.MeshBasicMaterial({color: col('#fff4b8')}), bristle: mat('#3a3640', {roughness: 0.9}), roller: mat('#ff3f97', {roughness: 0.5}),
      beam: new THREE.MeshBasicMaterial({color: col('#fff1a8'), map: beamTex(THREE), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending}),
      glass: new THREE.MeshStandardMaterial({color: col('#2f2c36'), roughness: 0.15, transparent: true, opacity: 0.55, depthWrite: false}), dust: mat('#cfc6b8', {roughness: 0.9})};

    // floor unit: a top-view outline with a rounded tail and a tapered nose, so it points where it goes
    const W = 0.27, nose = L.nose === 'point' ? 0.42 : L.nose === 'wedge' ? 0.36 : 0.3, tail = -0.26;
    const sh = new THREE.Shape(); sh.moveTo(-W, tail + 0.08); sh.quadraticCurveTo(-W, tail, -W + 0.08, tail); sh.lineTo(W - 0.08, tail); sh.quadraticCurveTo(W, tail, W, tail + 0.08);
    if (L.nose === 'round') { sh.lineTo(W, nose - 0.12); sh.quadraticCurveTo(W, nose, 0, nose); sh.quadraticCurveTo(-W, nose, -W, nose - 0.12); }
    else if (L.nose === 'wedge') { sh.lineTo(W, nose - 0.16); sh.quadraticCurveTo(W * 0.9, nose, W * 0.45, nose); sh.lineTo(-W * 0.45, nose); sh.quadraticCurveTo(-W * 0.9, nose, -W, nose - 0.16); }
    else { sh.lineTo(W, 0.08); sh.quadraticCurveTo(W * 0.6, nose - 0.02, 0, nose); sh.quadraticCurveTo(-W * 0.6, nose - 0.02, -W, 0.08); }
    sh.closePath();
    const ext = (s, h, bev) => { const geo = new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 16}); geo.rotateX(Math.PI / 2); return geo; };   // shape y -> +z (nose forward), extrusion hangs down
    const base = add(ext(sh, 0.07, 0.025), M.base, 'b_base', [0, 0.12, 0]);
    const skirt = add(ext(sh, 0.02, 0.01), M.trim, 'b_bumper', [0, 0.055, 0]); skirt.geometry.scale(1.06, 1, 1.05);
    // hood over the front half, a bit narrower: the face goes on it
    const hood = add(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.hood, 'b_hood', [0, 0.13, 0.06]); hood.scale.set(W * 0.86, 0.11, nose * 0.78);
    // headlight in the nose, and a soft beam on the floor ahead
    const lampZ = nose - 0.02;
    const lampRim = add(new THREE.CylinderGeometry(0.055, 0.06, 0.04, 24), M.trim, 'b_lamprim', [0, 0.1, lampZ]); lampRim.rotation.x = Math.PI / 2;
    add(new THREE.CircleGeometry(0.044, 24), M.lens, 'face_lamp', [0, 0.1, lampZ + 0.021]);
    const beamGeo = new THREE.CircleGeometry(1, 24, -Math.PI / 2 - 0.42, 0.84); beamGeo.rotateX(-Math.PI / 2);
    const beam = add(beamGeo, M.beam, 'face_beam', [0, 0.012, lampZ - 0.05]); beam.scale.setScalar(0.75); beam.castShadow = false; beam.renderOrder = 2;
    // face: eyes on the hood, looking forward over the lamp
    const ey = 0.2, ez = nose * 0.55;
    for (const s of [-1, 1]) {
      const e = add(new THREE.SphereGeometry(0.058, 18, 12), M.eye, 'face_eye', [s * 0.1, ey, ez]); e.scale.set(1, L.eyes === 'sleepy' ? 0.7 : 1.15, 0.5); e.rotation.x = -0.6;
      add(new THREE.SphereGeometry(0.013, 10, 8), M.white, 'face_glint', [s * 0.1 + 0.016, ey + 0.028, ez + 0.022]);
      if (L.eyes === 'sleepy') { const lid = add(new THREE.SphereGeometry(0.062, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.hood, 'face_lid', [s * 0.1, ey + 0.002, ez]); lid.scale.set(1, 0.7, 0.6); lid.rotation.x = -0.6; }
      if (L.eyes === 'brows') { const b = add(new THREE.BoxGeometry(0.075, 0.016, 0.02), M.eye, 'face_brow', [s * 0.1, ey + 0.07, ez - 0.035]); b.rotation.set(-0.6, 0, -s * 0.3); }
    }
    // motor hump at the back
    const hump = new THREE.Group(); hump.position.set(0, 0.12, -0.12); g.add(hump);
    if (L.hump === 'window') { const w = add(new THREE.CylinderGeometry(0.15, 0.17, 0.12, 28), M.base, 'b_hump', [0, 0.06, 0], hump);
      add(new THREE.CylinderGeometry(0.12, 0.12, 0.125, 28), M.glass, 'face_window', [0, 0.065, 0.025], hump).scale.z = 0.8;
      const d = add(new THREE.TorusKnotGeometry(0.05, 0.012, 60, 6, 2, 3), M.dust, 'face_swirl', [0, 0.07, 0.02], hump); d.rotation.x = Math.PI / 2; hump.userData.swirl = d; }
    else { const h = add(new THREE.SphereGeometry(0.16, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.base, 'b_hump', null, hump); h.scale.set(1, 0.9, 1.1);
      if (L.hump === 'vents') for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.2 - i * 0.03, 0.012, 0.018), M.grip, 'b_vent', [0, 0.04 + i * 0.03, -0.12 + i * 0.008], hump);
      if (L.hump === 'fins') for (const s of [-1, 1]) { const f = add(new THREE.BoxGeometry(0.02, 0.12, 0.16), M.trim, 'b_fin', [s * 0.17, 0.05, -0.1], hump); f.rotation.x = 0.4; } }
    if (L.chrome) { const st = add(new THREE.BoxGeometry(0.03, 0.012, nose + 0.2), M.chrome, 'b_strip', [0, 0.235, nose * 0.4 - 0.12]); st.rotation.x = -0.18; }
    // rear wheels
    const wheels = [];
    for (const s of [-1, 1]) { const w = add(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20), M.tyre, 'b_wheel', [s * (W + 0.01), 0.06, tail + 0.07]); w.rotation.z = Math.PI / 2; w.rotation.order = 'ZYX'; wheels.push(w);
      add(new THREE.CylinderGeometry(0.025, 0.025, 0.045, 12), M.trim, 'b_hub', null, w); }
    // handle: pivots at the back, long pole up and back, loop grip on top
    const pivot = new THREE.Vector3(0, 0.22, -0.2), top = new THREE.Vector3(0, 1.36, -0.62), dir = top.clone().sub(pivot), len = dir.length();
    add(new THREE.SphereGeometry(0.05, 16, 10), M.trim, 'b_pivot', [pivot.x, pivot.y, pivot.z]);
    const pole = add(new THREE.CylinderGeometry(0.022, 0.026, len, 14), M.pole, 'b_pole'); pole.position.copy(pivot).addScaledVector(dir, 0.5); pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const grip = add(new THREE.TorusGeometry(0.07, 0.018, 10, 24), M.grip, 'b_grip'); grip.position.copy(top).addScaledVector(dir.clone().normalize(), 0.06); grip.quaternion.copy(pole.quaternion);
    // balloon bag hangs off the front of the pole and swells as it fills
    const bagAt = pivot.clone().addScaledVector(dir, 0.58), bagG = new THREE.Group(); bagG.position.copy(bagAt); g.add(bagG);
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 14), M.trim, 'b_collar', [0, 0.02, -0.06], bagG);
    const bag = add(new THREE.SphereGeometry(0.2, 28, 18), M.bag, 'b_bag', [0, -0.12, -0.12], bagG); bag.scale.set(1, 1.2, 0.9);
    add(new THREE.TorusGeometry(0.03, 0.008, 6, 16), M.trim, 'b_tie', [0, 0.11, -0.12], bagG).rotation.x = Math.PI / 2;
    const setFill = f => { const k = 0.6 + 0.6 * Math.max(0, Math.min(1, f)); bag.scale.set(k, k * 1.2, k * 0.9); bag.position.set(0, -0.12 * k - 0.02, -0.12 - 0.06 * (k - 0.6)); };

    // power 1: beater bar nose, a pink roller with spiral bristles that spins, plus two side brushes
    const p1 = new THREE.Group(); g.add(p1);
    const bar = new THREE.Group(); bar.position.set(0, 0.035, nose + 0.06); p1.add(bar);
    const housing = add(new THREE.BoxGeometry(W * 2 + 0.16, 0.05, 0.11), M.trim, 'b_barhood', [0, 0.02, -0.01], bar);
    const roller = new THREE.Group(); roller.position.set(0, 0.0, 0.05); bar.add(roller);
    add(new THREE.CylinderGeometry(0.035, 0.035, W * 2 + 0.1, 16), M.roller, 'b_roller', null, roller).rotation.z = Math.PI / 2;
    for (let i = 0; i < 12; i++) { const b = add(new THREE.BoxGeometry(0.03, 0.012, 0.075), M.bristle, 'b_bristle', null, roller); const a = i * 0.9; b.position.set(-W - 0.03 + i * (W * 2 + 0.06) / 11, Math.cos(a) * 0.04, Math.sin(a) * 0.04); b.rotation.x = -a; }
    const sideBr = [];
    for (const s of [-1, 1]) { const sb = new THREE.Group(); sb.position.set(s * (W + 0.1), 0.012, nose - 0.02); p1.add(sb); sideBr.push(sb);
      for (let i = 0; i < 6; i++) { const b = add(new THREE.BoxGeometry(0.11, 0.008, 0.012), M.bristle, 'b_sidebrush', null, sb); b.rotation.y = i * Math.PI / 3; b.geometry.translate(0.055, 0, 0); }
      add(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12), M.roller, 'b_brushhub', null, sb); }

    // power 2: chrome turbo motor with twin exhausts, and two spotlights beside the headlamp
    const p2 = new THREE.Group(); g.add(p2);
    const turbo = add(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 24), M.chrome, 'b_turbo', [0, 0.29, -0.13], p2);
    for (let i = 0; i < 6; i++) add(new THREE.TorusGeometry(0.115 - i * 0.002, 0.008, 6, 24), M.chrome, 'b_turbofin', [0, 0.25 + i * 0.018, -0.13], p2).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { const ex = add(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 14), M.chrome, 'b_exhaust', [s * 0.2, 0.17, -0.25], p2); ex.rotation.x = -1.0;
      add(new THREE.CircleGeometry(0.022, 14), M.eye, 'face_exhaust', [s * 0.2, 0.225, -0.345], p2).rotation.x = Math.PI - 1.0 - Math.PI / 2;
      const sp = add(new THREE.CylinderGeometry(0.04, 0.045, 0.05, 20), M.chrome, 'b_spot', [s * 0.15, 0.11, nose - 0.06], p2); sp.rotation.x = Math.PI / 2;
      add(new THREE.CircleGeometry(0.032, 20), M.lens, 'face_spot', [s * 0.15, 0.11, nose - 0.034], p2); }
    const flames = [];
    for (const s of [-1, 1]) { const f = add(new THREE.ConeGeometry(0.03, 0.12, 12), new THREE.MeshBasicMaterial({color: col('#7ff3ff'), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending}), 'face_flame', [s * 0.2, 0.25, -0.39], p2); f.rotation.x = -1.0 - Math.PI / 2 + Math.PI; f.castShadow = false; flames.push(f); }

    let power = -1;
    function setPower(n) { n = Math.max(0, Math.min(2, n | 0)); if (n === power) return; power = n; p1.visible = n >= 1; p2.visible = n >= 2;
      beam.scale.setScalar(n >= 2 ? 1.05 : 0.75); beam.material.opacity = n >= 2 ? 0.65 : 0.5; }
    setPower(0); setFill(0);
    let t = 0;
    function tick(dt, speed) { t += dt; roller.rotation.x += dt * (8 + speed * 6); for (const b of sideBr) b.rotation.y += dt * 9 * (b.position.x > 0 ? -1 : 1);
      for (const w of wheels) w.rotation.y -= dt * speed * 10; if (hump.userData.swirl) hump.userData.swirl.rotation.z += dt * (3 + speed * 3);
      for (const f of flames) { f.scale.y = 0.6 + Math.min(1, speed / 3) * (0.8 + Math.sin(t * 40 + f.position.x * 9) * 0.25); } }
    g.userData = {setPower, setFill, tick, get power() { return power; }, look, name: L.name};
    return g;
  }
  window.BumbleBuild = build; window.BumbleLooks = LOOKS;
})();
