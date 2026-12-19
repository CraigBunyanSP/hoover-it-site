// Tornado, the bagless cylinder hoover, built in code so its parts can change in play.
// Craig 2026-12-19: four looks to pick from (A-D, same basic character: see-through bin with swirling dust,
// face on the bin, lid, side wheels, hose to a floor head). Each star in a round is a power-up that changes the model:
//   power 1 = speed, with bigger, sportier wheels; power 2 = suction reach, with a bigger floor head.
// window.TornadoBuild(THREE, look) -> Group, units match models/tornado.gltf.json (about 1.1 tall, faces +Z).
//   g.userData.setPower(n)  0, 1 or 2 (stacks: 2 keeps the sporty wheels)
//   g.userData.tick(dt, speed)  spins the dust and the wheels
(function () {
  const LOOKS = {
    A: {name: 'Classic', r: 0.3, binH: 0.65, baseH: 0.18, base: '#fa6ba8', band: '#fbf6fb', bin: '#f2c2e6', lid: '#66ebc2', cap: '#b4a8dc', dust: '#8d86a0', fleck: '#d9cfe6', rim: '#ffd23f', face: 'dots', top: 'dome'},
    B: {name: 'Sporty', r: 0.26, binH: 0.78, baseH: 0.2, base: '#ff7a3d', band: '#2c2833', bin: '#2f2c36', binOp: 0.6, lid: '#ffd23f', cap: '#2c2833', dust: '#f1e4d2', fleck: '#ffffff', rim: '#3fd0ff', face: 'brows', top: 'fins'},
    C: {name: 'Chubby', r: 0.36, binH: 0.5, baseH: 0.16, base: '#a98bff', band: '#fff6e8', bin: '#e4d9ff', lid: '#ffb38a', cap: '#ff7eb6', dust: '#8f8aa8', fleck: '#f4eaff', rim: '#ff7eb6', face: 'big', top: 'handle'},
    D: {name: 'Retro', r: 0.3, binH: 0.66, baseH: 0.2, base: '#4fd6c4', band: '#d9dde3', bin: '#d8fff6', lid: '#ff5a5f', cap: '#fbf6fb', dust: '#7f8a8c', fleck: '#e8fffa', rim: '#ff5a5f', face: 'visor', top: 'cone'},
  };
  const TINTS = {amber: {bin: '#5a3a2a', binOp: 0.62}, smoke: {bin: '#2f2c36', binOp: 0.6}, cola: {bin: '#7a2a14', binOp: 0.55}};
  function build(THREE, look, tint) {
    const L = Object.assign({}, LOOKS[look] || LOOKS.A, TINTS[tint] || {}), g = new THREE.Group(); g.name = 'Tornado';
    const col = c => { const k = new THREE.Color(c); k.convertSRGBToLinear(); return k; };
    const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({color: col(c), roughness: 0.55, metalness: 0}, o || {}));
    const add = (geo, m, name, p, parent) => { const o = new THREE.Mesh(geo, m); o.name = name; if (p) o.position.set(p[0], p[1], p[2]); o.castShadow = true; (parent || g).add(o); return o; };
    const r = L.r, bh = L.baseH, binY0 = bh + 0.03, binY1 = binY0 + L.binH;
    const M = {base: mat(L.base), band: mat(L.band), lid: mat(L.lid), cap: mat(L.cap), dust: mat(L.dust, {roughness: 0.9}), fleck: mat(L.fleck, {roughness: 0.9}),
      eye: mat('#140f1c', {roughness: 0.3}), white: mat('#ffffff', {roughness: 0.2}), hose: mat('#4d4558', {roughness: 0.7}), tyre: mat('#26222c', {roughness: 0.8}), alloy: mat('#e9edf2', {roughness: 0.25, metalness: 0.6}), dark: mat('#3a3640', {roughness: 0.7}), caliper: mat('#ff2d3d', {roughness: 0.4}), stripe: mat(L.rim, {roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), rim: mat(L.rim, {roughness: 0.35, metalness: 0.2}),
      grey: mat('#b9b3c6'), cheek: mat('#ff8fb8', {roughness: 0.9}), glow: new THREE.MeshBasicMaterial({color: col('#7ff3ff')}),
      bin: new THREE.MeshStandardMaterial({color: col(L.bin), roughness: 0.15, transparent: true, opacity: L.binOp || 0.36, depthWrite: false})};

    // base, band, bin, lid
    add(new THREE.CylinderGeometry(r * 1.04, r * 1.08, bh, 40), M.base, 't_base', [0, bh / 2 + 0.02, 0]);
    add(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.03, 32), M.hose, 't_skid', [0, 0.008, 0]);
    add(new THREE.TorusGeometry(r * 1.03, 0.022, 10, 40), M.band, 't_band', [0, bh + 0.02, 0]).rotation.x = Math.PI / 2;
    const bin = add(new THREE.CylinderGeometry(r * 0.95, r * 0.95, L.binH, 40, 1, true), M.bin, 'face_bin', [0, (binY0 + binY1) / 2, 0]); bin.castShadow = false;
    add(new THREE.TorusGeometry(r * 0.95, 0.012, 8, 40), M.band, 't_binrim', [0, binY0 + 0.01, 0]).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.09, 40), M.lid, 't_lid', [0, binY1 + 0.03, 0]);

    // the swirl inside: a twisting dust funnel plus flecks orbiting it
    const swirl = new THREE.Group(); swirl.position.y = binY0; g.add(swirl);
    const funH = L.binH * 0.82, fun = add(new THREE.CylinderGeometry(r * 0.62, r * 0.18, funH, 24, 8, true), M.dust, 'face_dust', [0, funH / 2 + 0.02, 0], swirl);
    { const p = fun.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = (y / funH + 0.5) * 2.4, x = p.getX(i), z = p.getZ(i);
        p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a) + Math.sin(y * 14) * 0.012, y, x * Math.sin(a) + z * Math.cos(a)); } fun.geometry.computeVertexNormals(); fun.material.side = THREE.DoubleSide; }
    const flecks = []; for (let i = 0; i < 16; i++) { const f = add(new THREE.IcosahedronGeometry(0.018 + (i % 3) * 0.008, 0), i % 2 ? M.fleck : M.dust, 'face_fleck', null, swirl);
      f.userData = {a: i * 2.4, h: 0.05 + (i * 0.618 % 1) * funH, rr: r * (0.35 + (i * 0.37 % 1) * 0.5)}; flecks.push(f); }

    // top
    if (L.top === 'dome') { add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.06, 32), M.cap, 't_cap', [0, binY1 + 0.1, 0]);
      add(new THREE.SphereGeometry(r * 0.44, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.band, 't_dome', [0, binY1 + 0.12, 0]).scale.y = 0.45; }
    else if (L.top === 'fins') { add(new THREE.CylinderGeometry(r * 0.55, r * 0.7, 0.08, 32), M.cap, 't_cap', [0, binY1 + 0.11, 0]);
      for (let i = 0; i < 6; i++) { const f = add(new THREE.BoxGeometry(0.03, 0.07, r * 0.5), M.lid, 't_fin', [0, binY1 + 0.17, 0]); f.rotation.y = i * Math.PI / 3; f.geometry.translate(0, 0, r * 0.25); } }
    else if (L.top === 'handle') { add(new THREE.CylinderGeometry(r * 0.4, r * 0.45, 0.05, 32), M.cap, 't_cap', [0, binY1 + 0.1, 0]);
      const h = add(new THREE.TorusGeometry(r * 0.42, 0.035, 10, 24, Math.PI), M.cap, 't_handle', [0, binY1 + 0.12, 0]); h.rotation.y = Math.PI / 2; }
    else { add(new THREE.ConeGeometry(r * 0.6, 0.2, 32), M.cap, 't_cap', [0, binY1 + 0.17, 0]); add(new THREE.SphereGeometry(0.05, 16, 10), M.lid, 't_knob', [0, binY1 + 0.29, 0]); }

    // face, on the front of the bin
    const fz = r * 0.95 + 0.012, fy = binY0 + L.binH * 0.62;
    const eye = (x, s) => { const e = add(new THREE.SphereGeometry(0.05 * s, 18, 12), M.eye, 'face_eye', [x, fy, fz]); e.scale.set(0.9, 1.3, 0.45);
      add(new THREE.SphereGeometry(0.016 * s, 10, 8), M.white, 'face_glint', [x + 0.014 * s, fy + 0.03 * s, fz + 0.02]); };
    const smile = (w, y) => { const s = add(new THREE.TorusGeometry(w, 0.011, 8, 20, Math.PI * 0.8), M.eye, 'face_smile', [0, y, fz + 0.005]); s.rotation.z = Math.PI * 1.1; };
    if (L.face === 'dots') { eye(-0.094, 1); eye(0.094, 1); smile(0.06, fy - 0.07); }
    else if (L.face === 'brows') { eye(-0.08, 0.95); eye(0.08, 0.95);
      for (const s of [-1, 1]) { const b = add(new THREE.BoxGeometry(0.08, 0.018, 0.02), M.eye, 'face_brow', [s * 0.085, fy + 0.085, fz + 0.005]); b.rotation.z = -s * 0.28; }
      smile(0.05, fy - 0.07); }
    else if (L.face === 'big') { eye(-0.11, 1.45); eye(0.11, 1.45); smile(0.05, fy - 0.1);
      for (const s of [-1, 1]) { const c = add(new THREE.SphereGeometry(0.035, 12, 8), M.cheek, 'face_cheek', [s * 0.2, fy - 0.07, fz - 0.03]); c.scale.set(1, 0.6, 0.3); } }
    else { const v = add(new THREE.CylinderGeometry(r * 0.99, r * 0.99, 0.13, 40, 1, true, -0.95, 1.9), mat('#2c2833', {roughness: 0.25, side: THREE.DoubleSide}), 't_visor', [0, fy, 0]);
      for (const s of [-1, 1]) { const e = add(new THREE.SphereGeometry(0.04, 16, 10), M.glow, 'face_led', [s * 0.09, fy, r * 0.99 + 0.004]); e.scale.set(1.3, 0.6, 0.35); }
      smile(0.05, fy - 0.11); }

    // hose port on the left, hose down to the floor head out front
    const port = add(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 20), M.cap, 't_port', [-r * 1.0, binY0 + 0.12, 0.06]); port.rotation.z = Math.PI / 2;

    // floor head: small at power 0, big at power 2
    const head = new THREE.Group(); head.position.set(-0.05, 0, r + 0.32); g.add(head);
    const headS = new THREE.Group(), headB = new THREE.Group(); head.add(headS, headB);
    add(new THREE.BoxGeometry(0.42, 0.07, 0.13), M.base, 't_head', [0, 0.04, 0], headS);
    add(new THREE.BoxGeometry(0.36, 0.02, 0.03), M.hose, 't_bristle', [0, 0.01, 0.05], headS);
    { const hb = add(new THREE.BoxGeometry(0.78, 0.1, 0.2), M.base, 't_head', [0, 0.055, 0], headB);
      add(new THREE.BoxGeometry(0.82, 0.04, 0.22), M.band, 't_bumper', [0, 0.02, 0.005], headB);
      add(new THREE.BoxGeometry(0.7, 0.025, 0.04), M.hose, 't_bristle', [0, 0.012, 0.1], headB);
      for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16), M.glow, 'face_intake', [s * 0.26, 0.106, 0.04], headB);
        const w = add(new THREE.BoxGeometry(0.05, 0.13, 0.24), M.rim, 't_jaw', [s * 0.41, 0.065, 0], headB); }
      add(new THREE.BoxGeometry(0.4, 0.03, 0.06), M.rim, 't_stripe', [0, 0.107, -0.04], headB); hb.userData.big = 1; }
    const neck = add(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 16), M.cap, 't_neck', [0, 0.1, -0.06], head);
    const hosePath = (hz) => new THREE.CatmullRomCurve3([new THREE.Vector3(-r * 1.06, binY0 + 0.12, 0.06), new THREE.Vector3(-r * 1.5, binY0 + 0.1, 0.12), new THREE.Vector3(-r * 1.35, 0.32, hz - 0.18), new THREE.Vector3(-0.05, 0.15, hz - 0.08)]);
    let hose = null; const setHose = hz => { if (hose) { g.remove(hose); hose.geometry.dispose(); } hose = add(new THREE.TubeGeometry(hosePath(hz), 32, 0.032, 10), M.hose, 't_hose'); };

    // wheels: two small grey discs, or chunky sporty tyres with coloured spoked rims
    const wheels = [], small = [], sporty = [];
    for (const s of [-1, 1]) {
      const sw = new THREE.Group(); sw.position.set(s * (r * 1.06 + 0.02), 0.11, -r * 0.35); sw.rotation.order = 'ZYX'; sw.rotation.z = Math.PI / 2; g.add(sw); small.push(sw); wheels.push(sw);
      add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 24), M.grey, 't_wheel', null, sw); add(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), M.band, 't_hub', null, sw);
      // sports-car wheel: big alloy rim, thin low-profile slick tyre, star spokes on the outside face, a red brake caliper
      const bw = new THREE.Group(); bw.position.set(s * (r * 1.06 + 0.06), 0.18, -r * 0.3); bw.rotation.order = 'ZYX'; bw.rotation.z = Math.PI / 2; g.add(bw); sporty.push(bw); wheels.push(bw);
      const out = -s;   // local +Y points inward on the right-hand wheel
      const ty = add(new THREE.TorusGeometry(0.152, 0.028, 12, 40), M.tyre, 't_tyre', null, bw); ty.rotation.x = Math.PI / 2; ty.scale.z = 2.3;
      add(new THREE.CylinderGeometry(0.142, 0.142, 0.1, 40, 1, true), M.alloy, 't_rim', null, bw).material.side = THREE.DoubleSide;
      add(new THREE.CylinderGeometry(0.128, 0.128, 0.02, 40), M.dark, 't_wheelwell', [0, out * 0.02, 0], bw);
      const lip = add(new THREE.TorusGeometry(0.138, 0.009, 8, 40), M.rim, 't_lip', [0, out * 0.05, 0], bw); lip.rotation.x = Math.PI / 2;
      for (let i = 0; i < 5; i++) for (const d of [-0.16, 0.16]) { const sp = add(new THREE.BoxGeometry(0.016, 0.016, 0.115), M.alloy, 't_spoke', null, bw); const a = i / 5 * Math.PI * 2 + d;
        sp.position.set(Math.cos(a) * 0.075, out * 0.045, Math.sin(a) * 0.075); sp.rotation.y = -a + Math.PI / 2; }
      add(new THREE.CylinderGeometry(0.034, 0.034, 0.02, 16), M.rim, 't_hubcap', [0, out * 0.05, 0], bw);
      const cal = add(new THREE.BoxGeometry(0.06, 0.03, 0.05), M.caliper, 't_caliper', [0.085, out * 0.028, 0.03], bw); cal.rotation.y = 0.5;
    }
    // go-faster stripes on the base that come with the sporty wheels
    const stripes = new THREE.Group(); g.add(stripes);
    for (const dy of [-0.035, 0.035]) { const st = add(new THREE.CylinderGeometry(r * 1.068 + 0.006, r * 1.068 + 0.006, 0.022, 48, 1, true, -1.2, 2.4), M.stripe, 'face_stripe', [0, bh / 2 + 0.02 + dy, 0], stripes); st.material.side = THREE.DoubleSide; }

    let power = -1;
    function setPower(n) { n = Math.max(0, Math.min(2, n | 0)); if (n === power) return; power = n;
      small.forEach(w => w.visible = n < 1); sporty.forEach(w => w.visible = n >= 1); stripes.visible = n >= 1;
      headS.visible = n < 2; headB.visible = n >= 2; head.position.z = r + (n >= 2 ? 0.36 : 0.32); setHose(head.position.z); }
    setPower(0);
    let spin = 0;
    function tick(dt, speed) { spin += dt * (2.2 + speed * 3.5); swirl.rotation.y = spin;
      for (const f of flecks) { const u = f.userData; f.position.set(Math.cos(u.a + spin * 1.6) * u.rr, u.h + Math.sin(spin * 2 + u.a) * 0.03, Math.sin(u.a + spin * 1.6) * u.rr); }
      for (const w of wheels) w.rotation.y -= dt * speed * 6; }
    g.userData = {setPower, tick, get power() { return power; }, look: look, name: L.name};
    return g;
  }
  window.TornadoBuild = build; window.TornadoLooks = LOOKS; window.TornadoTints = TINTS;
})();
