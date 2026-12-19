// Sooky, the robot vacuum, built in code so its parts can change in play (Craig 2026-12-19: same process as the others).
// Same character in every look: a flat round robot with a bumper, LED eyes on the front, a little antenna and a side brush.
// Sooky is cordless and fast, but its battery runs down. Each star in a round is a power-up that shows on the model:
//   power 1 = a bigger battery, with a glowing battery pack on top (battery lasts 50% longer)
//   power 2 = suction reach, with twin long side brushes sweeping in from both sides
// window.SookyBuild(THREE, look) -> Group, units match models/sooky_c.gltf.json (about 0.72 wide, faces +Z).
//   g.userData.setPower(n) 0..2, g.userData.tick(dt, speed)
(function () {
  const LOOKS = {
    A: {name: 'Classic', top: '#f2f3ef', accent: '#3fd8a2', bumper: '#2b2733', led: '#3fd8a2', under: '#c9cdd0', style: 'plain'},
    B: {name: 'Ladybird', top: '#e8323c', accent: '#1d1820', bumper: '#1d1820', led: '#fff6c8', under: '#2f2c36', style: 'spots'},
    C: {name: 'Puck', top: '#34303c', accent: '#ff3f97', bumper: '#1d1820', led: '#ff3f97', under: '#26222c', style: 'stripe'},
    D: {name: 'Saucer', top: '#d7dce3', accent: '#a98bff', bumper: '#5b5f6a', led: '#7ff3ff', under: '#9aa0aa', style: 'saucer'},
  };
  function build(THREE, look) {
    const L = LOOKS[look] || LOOKS.A, g = new THREE.Group(); g.name = 'Sooky';
    const col = c => { const k = new THREE.Color(c); k.convertSRGBToLinear(); return k; };
    const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({color: col(c), roughness: 0.4}, o || {}));
    const add = (geo, m, name, p, parent) => { const o = new THREE.Mesh(geo, m); o.name = name; if (p) o.position.set(p[0], p[1], p[2]); o.castShadow = true; (parent || g).add(o); return o; };
    const glow = c => new THREE.MeshBasicMaterial({color: col(c)});
    const M = {top: mat(L.top, L.style === 'saucer' ? {roughness: 0.25, metalness: 0.6} : {}), accent: mat(L.accent), bumper: mat(L.bumper, {roughness: 0.6}), under: mat(L.under, {roughness: 0.7}),
      led: glow(L.led), dark: mat('#1d1820', {roughness: 0.5}), brush: mat('#2b2733', {roughness: 0.9}), bristle: mat(L.accent, {roughness: 0.8}),
      white: new THREE.MeshBasicMaterial({color: 0xffffff}), cell: new THREE.MeshBasicMaterial({color: col('#7dff9a')}), chrome: mat('#e9edf2', {roughness: 0.2, metalness: 0.8}),
      glass: new THREE.MeshStandardMaterial({color: col('#cfefff'), roughness: 0.05, transparent: true, opacity: 0.4, depthWrite: false})};
    const R = 0.36;
    add(new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.02, 40), M.under, 's_under', [0, 0.012, 0]);
    add(new THREE.CylinderGeometry(R, R, 0.1, 48), M.top, 's_body', [0, 0.08, 0]);
    const bump = add(new THREE.CylinderGeometry(R + 0.008, R + 0.008, 0.05, 48, 1, true, -1.35, 2.7), M.bumper, 's_bumper', [0, 0.085, 0]); bump.material.side = THREE.DoubleSide;
    add(new THREE.TorusGeometry(R - 0.005, 0.01, 8, 48), M.accent, 's_trim', [0, 0.13, 0]).rotation.x = Math.PI / 2;
    // top
    if (L.style === 'saucer') { add(new THREE.SphereGeometry(0.17, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.glass, 'face_dome', [0, 0.13, -0.02]);
      add(new THREE.CylinderGeometry(0.17, 0.18, 0.02, 32), M.accent, 's_domering', [0, 0.135, -0.02]);
      add(new THREE.SphereGeometry(0.05, 14, 10), M.accent, 's_pilot', [0, 0.17, -0.02]); }
    else { add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 36), M.accent, 's_lid', [0, 0.14, -0.02]); add(new THREE.SphereGeometry(0.15, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.top, 's_cap', [0, 0.145, -0.02]).scale.y = 0.35; }
    if (L.style === 'spots') for (const [x, z, r] of [[-0.22, 0.1, 0.05], [0.24, 0.06, 0.045], [-0.18, -0.2, 0.045], [0.2, -0.2, 0.05]]) add(new THREE.CylinderGeometry(r, r, 0.012, 20), M.dark, 's_spot', [x, 0.13, z]);
    if (L.style === 'stripe') for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.035, 0.01, R * 1.1), M.accent, 's_stripe', [s * 0.05, 0.134, -0.12]);
    // LED eyes on the front of the bumper, plus a little smile bar
    const ez = R + 0.012;
    for (const s of [-1, 1]) { const e = add(new THREE.BoxGeometry(0.05, 0.024, 0.012), M.led, 'face_led', null); e.position.set(Math.sin(s * 0.2) * ez, 0.1, Math.cos(s * 0.2) * ez); e.rotation.y = s * 0.2;
      // big glowing eyes on the top, near the front, so the face reads from above
      const top = add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 20), M.led, 'face_eye', [s * 0.085, 0.136, 0.24]); top.scale.set(0.8, 1, 1.25);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 10), M.white, 'face_glint', [s * 0.085 + 0.012, 0.138, 0.26]); }
    { const sm = add(new THREE.TorusGeometry(0.035, 0.008, 6, 16, Math.PI), M.led, 'face_smile', [0, 0.137, 0.3]); sm.rotation.x = -Math.PI / 2; sm.rotation.z = Math.PI; }
    // antenna (two for the ladybird)
    const ants = L.style === 'spots' ? [-0.06, 0.06] : [0.08];
    for (const x of ants) { const a = add(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 8), M.chrome, 's_antenna', [x, 0.24, 0.06]); a.rotation.z = -x * 2; a.rotation.x = 0.25;
      add(new THREE.SphereGeometry(0.022, 12, 8), M.accent, 's_antennatip', [x + x * 0.35, 0.33, 0.085]); }
    if (L.style === 'saucer') for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add(new THREE.SphereGeometry(0.014, 8, 6), M.led, 'face_rimlight', [Math.sin(a) * (R + 0.004), 0.055, Math.cos(a) * (R + 0.004)]); }
    // side brush: one at power 0, front left
    const brushes = [];
    const mkBrush = (x, z, len, parent) => { const b = new THREE.Group(); b.position.set(x, 0.015, z); parent.add(b); brushes.push(b);
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), M.brush, 's_brushhub', null, b);
      for (let i = 0; i < 3; i++) { const br = add(new THREE.BoxGeometry(len, 0.006, 0.01), M.bristle, 's_bristle', null, b); br.geometry.translate(len / 2, 0, 0); br.rotation.y = i * Math.PI * 2 / 3; } return b; };
    const p0 = new THREE.Group(); g.add(p0); mkBrush(-0.22, 0.24, 0.13, p0);
    // power 2: twin long side brushes
    const p2 = new THREE.Group(); g.add(p2); for (const s of [-1, 1]) mkBrush(s * 0.27, 0.22, 0.22, p2);
    // power 1: battery pack on top with three glowing cells and a bolt
    const p1 = new THREE.Group(); p1.position.set(0, 0.16, -0.2); g.add(p1);
    add(new THREE.BoxGeometry(0.26, 0.06, 0.1), M.dark, 's_pack', [0, 0.02, 0], p1);
    const cells = []; for (let i = 0; i < 3; i++) cells.push(add(new THREE.BoxGeometry(0.06, 0.03, 0.08), M.cell, 'face_cell', [-0.08 + i * 0.08, 0.052, 0], p1));
    add(new THREE.BoxGeometry(0.03, 0.03, 0.04), M.chrome, 's_terminal', [0.145, 0.02, 0], p1);

    let power = -1;
    function setPower(n) { n = Math.max(0, Math.min(2, n | 0)); if (n === power) return; power = n; p1.visible = n >= 1; p2.visible = n >= 2; p0.visible = n < 2; }
    setPower(0);
    let t = 0;
    function tick(dt, speed) { t += dt; for (const b of brushes) b.rotation.y += dt * (10 + speed * 4) * (b.position.x > 0 ? -1 : 1);
      cells.forEach((c, i) => { c.scale.y = 0.7 + 0.3 * Math.max(0, Math.sin(t * 4 - i)); }); }
    g.userData = {setPower, tick, get power() { return power; }, look, name: L.name};
    return g;
  }
  window.SookyBuild = build; window.SookyLooks = LOOKS;
})();
