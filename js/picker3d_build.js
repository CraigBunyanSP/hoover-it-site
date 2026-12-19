// Hoover It! 3D: the litter picker person, built from simple shapes in the game's soft style.
// window.PickerBuild(THREE, look) -> Group with userData {body, legs, arms, head, claw}. look: 'eco' | 'dinner' | 'grandad'
(function () {
function mk(THREE) {
  const cache = {};
  return c => { if (cache[c]) return cache[c]; const col = new THREE.Color(c); if (col.convertSRGBToLinear) col.convertSRGBToLinear(); return (cache[c] = new THREE.MeshLambertMaterial({color: col})); };
}
const LOOKS = {
  // A: Teacher, Ms: long teal cardigan over a white top, lanyard, round glasses, auburn bob, bin bag
  teacherF: {h: 1.42, adult: 1, skin: '#f0c4a4', hair: '#a8492a', hairStyle: 'bob', top: '#2f8f8a', under: '#f4f1ea', legs: '#2d3346', sock: '#2d3346', shoe: '#6b3e22', bib: null, lanyard: '#ff3f97', glasses: '#3b1f5c', bag: '#1d1d22', gloves: null, cardigan: 1, skirt: true},
  // B: Teacher, Mr: shirt and tie with rolled sleeves, chinos, short beard, hi-vis bib for yard duty, bucket
  teacherM: {h: 1.48, adult: 1, skin: '#c98e6a', hair: '#3a2a22', hairStyle: 'short', beard: 1, top: '#bcd7f0', legs: '#b59a72', sock: '#3a2a22', shoe: '#3a2a22', bib: '#c6f13a', tie: '#a3243b', bag: 'bucket', gloves: null},
  // C: Eco club monitor, a P7 kid in a hi-vis eco bib over the school jumper, green bucket hat, bin bag
  eco:      {h: 1.0, skin: '#f1c7a3', hair: '#d9a441', hairStyle: 'short', top: '#1f4fa8', bib: '#c6f13a', legs: '#4a4f5a', legSkin: true, sock: '#e9e6df', shoe: '#2a2326', hat: 'bucket', hatCol: '#3f9a4a', bag: '#1d1d22', gloves: '#3f9a4a'},
  // D: Dinner lady, pink tabard, hair in a bun, yellow rubber gloves, grey bucket
  dinner:   {h: 1.36, adult: 1, skin: '#e9b896', hair: '#8a5a3c', hairStyle: 'bun', top: '#f4f1ea', bib: '#ff7eb6', apron: 1, legs: '#3b3f4a', sock: '#3b3f4a', shoe: '#f4f1ea', bag: 'bucket', gloves: '#ffd23f', skirt: true},
};
function build(THREE, look) {
  const L = LOOKS[look] || LOOKS.eco, M = mk(THREE);
  const part = (geo, c, x, y, z, parent) => { const o = new THREE.Mesh(geo, M(c)); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const root = new THREE.Group(); root.name = 'picker'; const body = new THREE.Group(); root.add(body);
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.075, 0.5, 0); body.add(hip);
    part(new THREE.CylinderGeometry(0.06, 0.055, 0.22, 10), L.legs, 0, -0.1, 0, hip);
    part(new THREE.CylinderGeometry(0.045, 0.042, 0.22, 8), L.legSkin ? L.skin : L.legs, 0, -0.28, 0, hip);
    if (L.welly) part(new THREE.CylinderGeometry(0.058, 0.056, 0.2, 10), L.shoe, 0, -0.36, 0, hip);
    else part(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8), L.sock, 0, -0.4, 0, hip);
    part(new THREE.BoxGeometry(0.1, 0.06, 0.17), L.shoe, 0, -0.46, 0.03, hip);
    legs.push(hip);
  }
  if (L.skirt) part(new THREE.CylinderGeometry(0.15, 0.19, 0.22, 16), L.legs, 0, 0.5, 0, body);
  else part(new THREE.CylinderGeometry(0.15, 0.14, 0.12, 14), L.legs, 0, 0.52, 0, body);
  const torso = part(new THREE.CapsuleGeometry(0.155, L.adult ? 0.3 : 0.22, 6, 14), L.top, 0, L.adult ? 0.79 : 0.75, 0, body); torso.scale.set(1, 1, 0.8);
  if (L.cardigan) { part(new THREE.BoxGeometry(0.07, 0.36, 0.02), L.under, 0, 0.8, 0.125, body); }
  if (L.tie) { part(new THREE.BoxGeometry(0.045, 0.2, 0.02), L.tie, 0, 0.86, L.bib ? 0.11 : 0.128, body); if (L.bib) part(new THREE.BoxGeometry(0.05, 0.06, 0.02), L.tie, 0, 0.965, 0.118, body); }
  if (L.lanyard) { const ly = part(new THREE.TorusGeometry(0.1, 0.006, 6, 20, Math.PI), L.lanyard, 0, 1.0, 0.03, body); ly.rotation.set(-0.35, 0, Math.PI); part(new THREE.BoxGeometry(0.06, 0.08, 0.01), '#ffffff', 0, 0.86, 0.135, body); }
  // tabard / hi-vis bib: front and back panels
  if (L.bib) { const by = L.adult ? 0.79 : 0.74;
    const bibF = part(new THREE.BoxGeometry(0.25, 0.3, 0.02), L.bib, 0, by, 0.125, body);
    const bibB = part(new THREE.BoxGeometry(0.25, 0.3, 0.02), L.bib, 0, by, -0.125, body);
    if (!L.apron) for (const b of [bibF, bibB]) part(new THREE.BoxGeometry(0.255, 0.03, 0.024), '#e8e8e8', 0, -0.06, 0, b);   // reflective stripe
    else part(new THREE.BoxGeometry(0.12, 0.08, 0.01), '#ffffff', 0.04, -0.06, 0.012, bibF); }   // apron pocket
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.19, L.adult ? 0.96 : 0.88, 0); body.add(sh);
    part(new THREE.CapsuleGeometry(0.045, L.adult ? 0.26 : 0.2, 4, 8), L.top, 0, L.adult ? -0.16 : -0.13, 0, sh);
    part(new THREE.SphereGeometry(0.05, 10, 8), L.gloves || L.skin, 0, L.adult ? -0.34 : -0.28, 0, sh);
    arms.push(sh);
  }
  // the litter picker in the right hand: long grey pole, trigger handle, two little jaws
  const pick = new THREE.Group(); pick.position.set(0, L.adult ? -0.34 : -0.28, 0.02); arms[1].add(pick);
  part(new THREE.BoxGeometry(0.03, 0.1, 0.06), '#ff3f97', 0, 0.02, 0.03, pick);    // handle
  const pole = part(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 8), '#9aa3ad', 0, -0.3, 0.06, pick);
  const claw = new THREE.Group(); claw.position.set(0, -0.62, 0.06); pick.add(claw);
  const jaws = [];
  for (const s of [-1, 1]) { const j = new THREE.Group(); j.position.set(s * 0.012, 0, 0); claw.add(j); part(new THREE.BoxGeometry(0.012, 0.07, 0.04), '#3b3f4a', s * 0.012, -0.03, 0, j); jaws.push(j); }
  pick.rotation.x = 0.55;   // pole angled forwards to the ground
  // bag or bucket in the left hand
  if (L.bag === 'bucket') { const b = part(new THREE.CylinderGeometry(0.09, 0.07, 0.15, 14), '#8f969e', 0, L.adult ? -0.46 : -0.4, 0.02, arms[0]); part(new THREE.TorusGeometry(0.08, 0.006, 6, 16, Math.PI), '#5a5f66', 0, 0.08, 0, b); }
  else { const b = part(new THREE.SphereGeometry(0.11, 12, 10), L.bag, 0, L.adult ? -0.48 : -0.42, 0.02, arms[0]); b.scale.set(1, 1.25, 0.9); part(new THREE.CylinderGeometry(0.02, 0.035, 0.06, 8), L.bag, 0, 0.14, 0, b); }
  // head: face parts are named face_* so the game's outline pass leaves them clean
  const hr = L.adult ? 0.13 : 0.15, head = new THREE.Group(); head.position.set(0, L.adult ? 1.13 + 0.0 : 1.03, 0); body.add(head);
  part(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 10), L.skin, 0, -hr - 0.01, 0, head);   // neck
  const skull = part(new THREE.SphereGeometry(hr, 22, 16), L.skin, 0, 0, 0, head); skull.scale.set(0.95, 1.05, 0.95);
  const fz = hr * 0.93, F = (geo, c, x, y, z) => { const o = part(geo, c, x, y, z, head); o.name = 'face_' + c; o.castShadow = false; return o; };
  for (const sd of [-1, 1]) {
    F(new THREE.SphereGeometry(hr * 0.095, 10, 8), '#2a2023', sd * hr * 0.34, hr * 0.08, fz).scale.set(0.85, 1.25, 0.5);    // eyes
    F(new THREE.SphereGeometry(hr * 0.03, 6, 4), '#ffffff', sd * hr * 0.34 + hr * 0.03, hr * 0.13, fz + hr * 0.035);         // eye glint
    const br = F(new THREE.BoxGeometry(hr * 0.26, hr * 0.045, hr * 0.04), L.hair, sd * hr * 0.35, hr * 0.33, fz - hr * 0.06); br.rotation.z = -sd * 0.12;   // eyebrows
    F(new THREE.SphereGeometry(hr * 0.12, 8, 6), '#f0a090', sd * hr * 0.55, -hr * 0.2, fz - hr * 0.14).scale.set(1, 0.6, 0.3);   // soft cheeks
  }
  F(new THREE.SphereGeometry(hr * 0.1, 10, 8), L.skin, 0, -hr * 0.05, fz + hr * 0.04).scale.set(0.9, 0.8, 0.9);   // nose
  const mo = F(new THREE.TorusGeometry(hr * 0.2, hr * 0.03, 6, 14, Math.PI * 0.8), '#8a3b3b', 0, -hr * 0.26, fz - hr * 0.02); mo.rotation.z = Math.PI * 1.1;   // small smile
  if (L.glasses) for (const sd of [-1, 1]) F(new THREE.TorusGeometry(hr * 0.2, hr * 0.025, 6, 18), L.glasses, sd * hr * 0.34, hr * 0.08, fz + hr * 0.06);
  if (L.beard) { const bd = part(new THREE.SphereGeometry(hr * 0.98, 18, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), L.hair, 0, 0, 0.004, head); bd.scale.set(0.97, 1.06, 0.97); mo.position.z += hr * 0.08; mo.position.y -= hr * 0.04; }
  // hair
  const cap = (top, col) => { const o = part(new THREE.SphereGeometry(hr * 1.06, 20, 14, 0, Math.PI * 2, 0, Math.PI * top), col, 0, hr * 0.02, -hr * 0.04, head); return o; };
  if (L.hat === 'bucket') {
    part(new THREE.CylinderGeometry(hr * 0.9, hr, 0.1, 18), L.hatCol, 0, hr * 0.68, 0, head);
    part(new THREE.CylinderGeometry(hr * 1.55, hr * 1.55, 0.015, 24), L.hatCol, 0, hr * 0.36, 0, head);
    const back = part(new THREE.SphereGeometry(hr * 1.04, 16, 10, Math.PI * 0.6, Math.PI * 0.8, Math.PI * 0.3, Math.PI * 0.3), L.hair, 0, 0, 0, head); back.rotation.y = Math.PI;
  } else if (L.hairStyle === 'bob') {
    cap(0.42, L.hair).rotation.x = -0.15;
    for (const sd of [-1, 1]) { const sdp = part(new THREE.CapsuleGeometry(hr * 0.32, hr * 0.7, 4, 10), L.hair, sd * hr * 0.86, -hr * 0.12, -hr * 0.12, head); sdp.scale.set(0.7, 1, 1.1); }
    part(new THREE.SphereGeometry(hr * 0.9, 14, 10), L.hair, 0, -hr * 0.05, -hr * 0.35, head).scale.set(1.1, 1.05, 0.8);
  } else if (L.hairStyle === 'bun') {
    cap(0.4, L.hair).rotation.x = -0.12;
    part(new THREE.SphereGeometry(hr * 0.45, 14, 10), L.hair, 0, hr * 0.75, -hr * 0.6, head);
  } else { cap(0.36, L.hair).rotation.x = -0.18; }
  root.scale.setScalar(L.h);
  root.userData = {body, legs, arms, head, pick, claw, jaws};
  root.traverse(o => { if (o.isMesh && /^face_/.test(o.name)) o.renderOrder = 1; });
  return root;
}
window.PickerBuild = build; window.PickerLooks = Object.keys(LOOKS);
})();
