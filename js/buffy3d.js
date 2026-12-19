// Buffy, the floor polisher, built in code so its parts can change in play (Craig 2026-12-19: same process as Tornado and Bumble).
// Same character in every look: a round spinning polish pad, a dome motor with a dark visor band and glowing eyes, a handle behind.
// Each star in a round is a power-up that shows on the model:
//   power 1 = speed, with a glowing glide skirt and twin thrusters at the back
//   power 2 = polishing reach, with a much bigger pad and a spinning brush ring
// window.BuffyBuild(THREE, look) -> Group, units match models/buffy_c.gltf.json (about 1.0 tall, faces +Z).
//   g.userData.setPower(n) 0..2, g.userData.tick(dt, speed)
(function () {
  const LOOKS = {
    A: {name: 'Classic', body: '#f2c230', body2: '#c99a1d', visor: '#2b2733', eye: '#7ff5ff', pad: '#3a3a44', pole: '#b9bcc4', knob: '#e24a68', top: 'dome'},
    B: {name: 'Diner', body: '#8fe3c9', body2: '#e9edf2', visor: '#2b2733', eye: '#ffef7a', pad: '#f4f1ea', pole: '#e9edf2', knob: '#ff4d5e', top: 'chrome', chrome: 1},
    C: {name: 'Bubblegum', body: '#ff8cc6', body2: '#c9a7ff', visor: '#4a2a5c', eye: '#ffffff', pad: '#fff2fa', pole: '#c9a7ff', knob: '#ffd23f', top: 'bubble', cheeks: 1},
    D: {name: 'Hazard', body: '#ff8a1f', body2: '#2f2c36', visor: '#1d1820', eye: '#ffd23f', pad: '#2f2c36', pole: '#2f2c36', knob: '#ffd23f', top: 'beacon', stripes: 1},
  };
  function build(THREE, look) {
    const L = LOOKS[look] || LOOKS.A, g = new THREE.Group(); g.name = 'Buffy'; let beacon = null;
    const col = c => { const k = new THREE.Color(c); k.convertSRGBToLinear(); return k; };
    const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({color: col(c), roughness: 0.5}, o || {}));
    const add = (geo, m, name, p, parent) => { const o = new THREE.Mesh(geo, m); o.name = name; if (p) o.position.set(p[0], p[1], p[2]); o.castShadow = true; (parent || g).add(o); return o; };
    const glowM = c => new THREE.MeshBasicMaterial({color: col(c)});
    const M = {body: mat(L.body), body2: mat(L.body2, L.chrome ? {roughness: 0.2, metalness: 0.7} : {}), visor: mat(L.visor, {roughness: 0.2}), eye: glowM(L.eye),
      pad: mat(L.pad, {roughness: 0.8}), pole: mat(L.pole, {roughness: 0.3, metalness: 0.4}), knob: mat(L.knob, {roughness: 0.35}), dark: mat('#26222c', {roughness: 0.7}),
      chrome: mat('#e9edf2', {roughness: 0.2, metalness: 0.8}), stripe: mat('#1d1820'), cheek: mat('#ff6fa8', {roughness: 0.9}),
      glide: new THREE.MeshBasicMaterial({color: col('#7ff3ff'), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending}),
      bristle: mat('#ff3f97', {roughness: 0.8}), flame: new THREE.MeshBasicMaterial({color: col('#7ff3ff'), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending})};

    // the pad spins underneath; at power 2 a bigger pad and brush ring take over
    const padG = new THREE.Group(); g.add(padG);
    const padS = add(new THREE.CylinderGeometry(0.31, 0.3, 0.04, 40), M.pad, 'f_pad', [0, 0.02, 0], padG);
    const padB = new THREE.Group(); padG.add(padB);
    add(new THREE.CylinderGeometry(0.46, 0.45, 0.04, 48), M.pad, 'f_bigpad', [0, 0.02, 0], padB);
    for (let i = 0; i < 24; i++) { const b = add(new THREE.BoxGeometry(0.05, 0.035, 0.02), M.bristle, 'f_bristle', null, padB); const a = i / 24 * Math.PI * 2; b.position.set(Math.cos(a) * 0.47, 0.018, Math.sin(a) * 0.47); b.rotation.y = -a; }
    for (let i = 0; i < 3; i++) { const sw = add(new THREE.BoxGeometry(0.36, 0.006, 0.03), M.chrome, 'face_swirl', [0, 0.042, 0], padB); sw.rotation.y = i * Math.PI / 3; }
    // body: skirt, shell, visor band with eyes, dome
    add(new THREE.CylinderGeometry(0.3, 0.31, 0.1, 40), M.body, 'f_skirt', [0, 0.09, 0]);
    add(new THREE.CylinderGeometry(0.31, 0.31, 0.02, 40), M.body2, 'f_rim', [0, 0.145, 0]);
    if (L.stripes) for (let i = 0; i < 10; i++) { const s = add(new THREE.BoxGeometry(0.06, 0.07, 0.012), M.stripe, 'f_hazard', null); const a = i / 10 * Math.PI * 2;
      s.position.set(Math.sin(a) * 0.307, 0.09, Math.cos(a) * 0.307); s.rotation.set(0, a, 0.6); }
    add(new THREE.CylinderGeometry(0.22, 0.24, 0.12, 36), M.body, 'f_shell', [0, 0.21, 0]);
    add(new THREE.CylinderGeometry(0.225, 0.225, 0.1, 36), M.visor, 'f_visor', [0, 0.285, 0]);
    const eyeY = 0.285, eyeZ = 0.226;
    for (const s of [-1, 1]) { const e = add(new THREE.SphereGeometry(0.042, 16, 10), M.eye, 'face_eye', [s * 0.085, eyeY, eyeZ]); e.scale.set(1, 1.25, 0.35); }
    if (L.cheeks) for (const s of [-1, 1]) { const c = add(new THREE.SphereGeometry(0.028, 12, 8), M.cheek, 'face_cheek', [s * 0.16, 0.22, 0.2]); c.scale.set(1, 0.6, 0.3); }
    if (L.top === 'dome') add(new THREE.SphereGeometry(0.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.body, 'f_dome', [0, 0.335, 0]).scale.y = 0.6;
    else if (L.top === 'chrome') { add(new THREE.SphereGeometry(0.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.chrome, 'f_dome', [0, 0.335, 0]).scale.y = 0.55;
      for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.2 - i * 0.05, 0.008, 6, 32), M.body, 'f_ring', [0, 0.34 + i * 0.03, 0]).rotation.x = Math.PI / 2; }
    else if (L.top === 'bubble') { add(new THREE.SphereGeometry(0.19, 28, 16), new THREE.MeshStandardMaterial({color: col('#ffd6ef'), roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false}), 'face_bubble', [0, 0.38, 0]).scale.y = 0.75;
      add(new THREE.SphereGeometry(0.06, 14, 10), M.knob, 'f_gum', [0, 0.36, 0]); }
    else { add(new THREE.CylinderGeometry(0.18, 0.2, 0.06, 32), M.body2, 'f_dome', [0, 0.365, 0]); add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), M.dark, 'f_beaconbase', [0, 0.41, 0]);
      const bc = add(new THREE.SphereGeometry(0.055, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glowM('#ffb020'), 'face_beacon', [0, 0.425, 0]); bc.scale.y = 1.4; beacon = bc; }
    // handle behind: yoke, pole, T-bar with grips; cord wrapped on two hooks
    add(new THREE.BoxGeometry(0.16, 0.06, 0.08), M.body2, 'f_yoke', [0, 0.2, -0.26]);
    const pv = new THREE.Vector3(0, 0.22, -0.28), top = new THREE.Vector3(0, 1.0, -0.48), dir = top.clone().sub(pv);
    const pole = add(new THREE.CylinderGeometry(0.022, 0.025, dir.length(), 14), M.pole, 'f_pole'); pole.position.copy(pv).addScaledVector(dir, 0.5); pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const tb = add(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 12), M.pole, 'f_tbar', [top.x, top.y, top.z]); tb.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.03, 0.03, 0.09, 12), M.knob, 'f_grip', [s * 0.15, top.y, top.z], null).rotation.z = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const c = add(new THREE.TorusGeometry(0.045, 0.012, 6, 16), M.knob, 'f_cordwrap', null); c.position.copy(pv).addScaledVector(dir, 0.35 + i * 0.06); c.quaternion.copy(pole.quaternion); c.rotateX(Math.PI / 2); }
    // rear transport wheels
    for (const s of [-1, 1]) { const w = add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), M.dark, 'f_wheel', [s * 0.12, 0.05, -0.28]); w.rotation.z = Math.PI / 2; }

    // power 1: glowing glide skirt round the base and twin thrusters at the back
    const p1 = new THREE.Group(); g.add(p1);
    const ring = add(new THREE.TorusGeometry(0.33, 0.018, 10, 48), M.glide, 'face_glide', [0, 0.05, 0], p1); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
    const flames = [];
    for (const s of [-1, 1]) { const th = add(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 16), M.chrome, 'f_thruster', [s * 0.2, 0.2, -0.22], p1); th.rotation.x = Math.PI / 2;
      add(new THREE.TorusGeometry(0.045, 0.01, 6, 16), M.knob, 'f_thrustrim', [s * 0.2, 0.2, -0.29], p1);
      const f = add(new THREE.ConeGeometry(0.035, 0.14, 12), M.flame, 'face_flame', [s * 0.2, 0.2, -0.36], p1); f.rotation.x = -Math.PI / 2; f.castShadow = false; flames.push(f); }

    let power = -1;
    function setPower(n) { n = Math.max(0, Math.min(2, n | 0)); if (n === power) return; power = n; p1.visible = n >= 1; padS.visible = n < 2; padB.visible = n >= 2; ring.scale.setScalar(n >= 2 ? 1.45 : 1); }
    setPower(0);
    let t = 0;
    function tick(dt, speed) { t += dt; padG.rotation.y += dt * (6 + speed * 4); ring.material.opacity = 0.4 + 0.2 * Math.sin(t * 6);
      for (const f of flames) f.scale.y = 0.5 + Math.min(1, speed / 2.5) * (0.9 + Math.sin(t * 40 + f.position.x * 9) * 0.25);
      if (beacon) beacon.rotation.y += dt * 8; }
    g.userData = {setPower, tick, get power() { return power; }, look, name: L.name};
    return g;
  }
  window.BuffyBuild = build; window.BuffyLooks = LOOKS;
})();
