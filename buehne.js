// Wolkenburg – Bühne: Kamera, 3D-Darstellung, Effekte, Töne
(function (g) {
  const T = g.THREE, M = g.MOD, D = g.D, $ = i => document.getElementById(i);
  const ren = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true, powerPreference: 'high-performance' });
  ren.setClearColor(0, 0); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
  const sz = new T.Scene(), kam = new T.PerspectiveCamera(32, 1, 1, 260);
  const hemi = new T.HemisphereLight('#cfe6ff', '#a98f62', 1.55), sonne = new T.DirectionalLight('#ffe6b4', 3.1);
  sonne.position.set(-20, 30, 13); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); Object.assign(sonne.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 80 }); sonne.shadow.bias = -.0012; sonne.shadow.normalBias = .03; sz.add(hemi, sonne);
  const welt = new T.Group(); sz.add(welt);
  const ov = $('ov'), cx = ov.getContext('2d');
  const S = { ox: 0, oz: 0, luft: 2.4, W: 1, H: 1 };
  const cam = { x: 0, z: 0, d: 40, yaw: Math.PI / 4, p: .86, zx: 0, zz: 0, zd: 40, min: 13, max: 75, gr: 18 };
  let feinheit = 2; function groesse() { const w = innerWidth, h = innerHeight, r = Math.min(2, devicePixelRatio || 1); S.W = w; S.H = h; ren.setPixelRatio(Math.min(r, feinheit)); ren.setSize(w, h, false); ov.width = w * r; ov.height = h * r; cx.setTransform(r, 0, 0, r, 0, 0); kam.aspect = w / h; kam.updateProjectionMatrix(); }
  addEventListener('resize', groesse); groesse();
  // Ruckelt es auf dem Gerät, wird das Bild etwas gröber gerechnet statt langsamer
  let lahm = 0, bilderZahl = 0; function regler(dt) { if (++bilderZahl < 60 || dt >= .1) return; lahm = Math.max(0, lahm + (dt > .045 ? 1 : -1.5)); if (lahm > 45 && feinheit > 1) { feinheit = feinheit > 1.5 ? 1.5 : feinheit > 1.2 ? 1.2 : 1; lahm = 0; bilderZahl = 0; groesse(); } }
  function kamera(dt) {
    cam.zx = Math.max(-cam.gr, Math.min(cam.gr, cam.zx)); cam.zz = Math.max(-cam.gr, Math.min(cam.gr, cam.zz)); cam.zd = Math.max(cam.min, Math.min(cam.max, cam.zd));
    const k = 1 - Math.pow(.00001, dt); cam.x += (cam.zx - cam.x) * k; cam.z += (cam.zz - cam.z) * k; cam.d += (cam.zd - cam.d) * k; setze();
  }
  function setze() { const c = Math.cos(cam.p); kam.position.set(cam.x + Math.sin(cam.yaw) * c * cam.d, Math.sin(cam.p) * cam.d, cam.z + Math.cos(cam.yaw) * c * cam.d); kam.lookAt(cam.x, 0, cam.z); kam.updateMatrixWorld(); }
  const v = new T.Vector3(), ray = new T.Raycaster(), eb = new T.Plane(new T.Vector3(0, 1, 0), 0), ndc = new T.Vector2();
  const schirm = (x, y, z) => { v.set(x, y, z).project(kam); return [(v.x + 1) / 2 * S.W, (1 - v.y) / 2 * S.H]; };
  const strahl = (px, py) => { ndc.set(px / S.W * 2 - 1, 1 - py / S.H * 2); ray.setFromCamera(ndc, kam); return ray; };
  const boden = (px, py) => { strahl(px, py); const q = ray.ray.intersectPlane(eb, v); return q ? [q.x - S.ox, q.z - S.oz] : [0, 0]; };  // in Feldern
  // Kamera so setzen, dass ein Rechteck (Welt) zwischen den Leisten sichtbar ist
  function passe(hx, hz, oben, unten, faktor = 1) { cam.zx = cam.x = 0; cam.zz = cam.z = 0; cam.zd = cam.d = 8; const pts = [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]; for (let i = 0; i < 120; i++) { setze(); const q = pts.map(p => schirm(p[0], 0, p[1])), xs = q.map(a => a[0]), ys = q.map(a => a[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); if (w < S.W - 12 && h < S.H - oben - unten) break; cam.d *= 1.03; } cam.max = cam.d * 1.15; cam.d *= faktor; setze(); for (let i = 0; i < 6; i++) { const q = pts.map(p => schirm(p[0], 0, p[1])), ys = q.map(a => a[1]), m = (Math.max(...ys) + Math.min(...ys)) / 2, soll = oben + (S.H - oben - unten) / 2, f = (m - soll) * cam.d * .0009; cam.x += Math.sin(cam.yaw) * f; cam.z += Math.cos(cam.yaw) * f; setze(); } cam.zx = cam.x; cam.zz = cam.z; cam.zd = cam.d; }

  // Himmel und Wolken
  const wgeo = new T.IcosahedronGeometry(1, 2); { const a = wgeo.attributes.position, n = wgeo.attributes.normal, f = [], o = new T.Color('#8fb9dc'), h = new T.Color('#ffffff'), c = new T.Color(); for (let i = 0; i < a.count; i++) { const l = Math.hypot(a.getX(i), a.getY(i), a.getZ(i)), y = a.getY(i) / l; n.setXYZ(i, a.getX(i) / l, y, a.getZ(i) / l); c.copy(o).lerp(h, Math.min(1, Math.max(0, y * .75 + .5))); f.push(c.r, c.g, c.b); } wgeo.setAttribute('color', new T.Float32BufferAttribute(f, 3)); }
  const wolken = new T.InstancedMesh(wgeo, new T.MeshLambertMaterial({ vertexColors: true, emissive: '#a9cfe8', emissiveIntensity: .28 }), 154); wolken.frustumCulled = false; sz.add(wolken);
  const wd = []; { const r = g.zufall(4); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + r(), d = 28 + r() * 26, y = -6 - r() * 12, k = 1 + r() * .5; for (let j = 0; j < 7; j++) { const q = 1 - Math.abs(j - 3) / 4.4; wd.push([a, d, y, (j - 3) * 1.25 * k + r() * .5, q * .7 * k + (j % 2) * .25, (r() - .5) * 1.7, (.75 + q * 1.35 + r() * .35) * k]); } } }
  const m4 = new T.Matrix4(), qq = new T.Quaternion(), sk = new T.Vector3(), ps = new T.Vector3(), eu = new T.Euler(), col = new T.Color();
  function wolkenZug(t) { wd.forEach((w, i) => { const a = w[0] + t * .006, c = Math.cos(a), s = Math.sin(a); ps.set(c * w[1] - s * w[3], w[2] + w[4], s * w[1] + c * w[3] + w[5]); m4.compose(ps, qq.identity(), sk.set(w[6] * 1.15, w[6] * .82, w[6])); wolken.setMatrixAt(i, m4); }); wolken.instanceMatrix.needsUpdate = true; } wolkenZug(0);
  function himmel(b) { const h = M.BIOM[b].himmel; $('himmel').style.background = `radial-gradient(circle at 12% 4%, #fffbe6dd 0, #fff1b866 9%, #fff1b800 34%), linear-gradient(${h[0]},${h[1]} 55%,${h[2]})`; }
  // kleine Inseln in der Ferne
  const fern = new T.Group(); for (const [x, y, z, s] of [[-34, -7, -20, 1], [24, -10, -36, .8], [38, -12, 16, .9], [-22, -14, 34, .7]]) { const q = M.insel('wiese', 5, 4.5, { seed: x + 60, tief: .5, natur: 14, nmin: .1 }); q.position.set(x, y, z); q.scale.setScalar(s); fern.add(q); } sz.add(fern);

  // Mauern
  const mt = M.mauerTeile().map((q, i) => { const m = new T.InstancedMesh(q, M.mat, i % 2 ? 1000 : 520); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, col); m.count = 0; sz.add(m); return m; });
  function mauern(liste) { const map = new Map(), n = [0, 0, 0, 0]; for (const b of liste) map.set(b.x + ',' + b.y, b); const dazu = (a, f) => { if (n[a] >= (a % 2 ? 1000 : 520)) return; mt[a].setMatrixAt(n[a], m4); mt[a].setColorAt(n[a]++, col.set(f)); }; for (const b of liste) { const st = b.l < 3 ? 0 : 2, f = M.WALLF[Math.min(9, b.l - 1)]; m4.makeTranslation(b.x + .5 + S.ox, 0, b.y + .5 + S.oz); dazu(st, f); for (const [dx, dy] of [[1, 0], [0, 1]]) if (map.has((b.x + dx) + ',' + (b.y + dy))) { m4.makeRotationY(dy ? Math.PI / 2 : 0); m4.setPosition(b.x + .5 + dx / 2 + S.ox, 0, b.y + .5 + dy / 2 + S.oz); dazu(st + 1, f); } } mt.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); }
  // Gras verschwindet, wo etwas gebaut ist
  let halmKey = ''; const nullM = new T.Matrix4().makeScale(0, 0, 0);
  function halme(grp, liste, key) { if (!grp || !grp.userData.halme) return; let k = key + S.ox; for (const b of liste) k += b.t[0] + b.x + ',' + b.y + ';'; if (k === halmKey) return; halmKey = k; const voll = new Set(); for (const b of liste) { const s = b.s || (D.geb[b.t] || { s: 1 }).s; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) voll.add((b.x + i) + ',' + (b.y + j)); } for (const { im, l } of grp.userData.halme) { l.forEach((o, i) => { if (voll.has(Math.floor(o[0] - S.ox) + ',' + Math.floor(o[1] - S.oz))) im.setMatrixAt(i, nullM); else { m4.compose(ps.set(o[0], 0, o[1]), qq.setFromEuler(eu.set(0, o[3], 0)), sk.setScalar(o[2])); im.setMatrixAt(i, m4); } }); im.instanceMatrix.needsUpdate = true; } }

  // weicher Schatten, der Häuser und Figuren am Boden verankert
  const fleck = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), d = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i - 31.5) / 32, v = Math.abs(j - 31.5) / 32, q = Math.pow(Math.pow(u, 3.4) + Math.pow(v, 3.4), 1 / 3.4), a = Math.max(0, Math.min(1, (1 - q) / .34)); d.data[(i + j * 64) * 4 + 3] = a * a * (3 - 2 * a) * 255; } x.putImageData(d, 0, 0); return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: '#17320f', transparent: true, opacity: .42, depthWrite: false }); })(), fleckG = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const anker = (grp, w, y) => { const m = new T.Mesh(fleckG, fleck); m.scale.set(w, 1, w); m.position.y = y; m.renderOrder = -1; grp.add(m); };
  function gebMesh(t, l, ohne) {
    const o = M.geb(t, l), grp = new T.Group(), m = new T.Mesh(o.geo, M.mat); m.castShadow = m.receiveShadow = true; grp.add(m); let k = null;
    if (o.kopf) { k = new T.Mesh(o.kopf, t === 'muehle' ? M.matDS : M.mat); k.position.set(0, o.ky, o.kz || 0); k.castShadow = true; grp.add(k); k.rotation.y = .6; } const gr = (D.geb[t] || { s: 2 }).s; if (!ohne && t !== 'weg') anker(grp, gr > 1 ? gr * 1.3 : 1.15, .02); return { grp, m, k, dreh: o.dreh, h: o.h };
  }
  function figMesh(t, r, ohne) { const o = M.fig(t, r), grp = new T.Group(), m = new T.Mesh(o.geo, M.mat); m.castShadow = true; grp.add(m); let fl = null; if (o.fl) { fl = [1, -1].map(s => { const w = new T.Mesh(o.fl, M.matDS); w.scale.x = s; w.castShadow = true; grp.add(w); return w; }); } if (!ohne && !fl && t !== 'ballon') anker(grp, t === 'golem' ? 1.7 : .85, .025); return { grp, m, fl, h: o.h }; }

  // Teilchen, Geschosse, Ringe
  const NP = 420, tm = new T.InstancedMesh(new T.IcosahedronGeometry(.62, 1), new T.MeshLambertMaterial({ emissive: '#fff', emissiveIntensity: .12 }), NP); tm.frustumCulled = false; tm.setColorAt(0, col); sz.add(tm); const teil = [];
  function funken(x, y, z, n, farben, kraft = 2, gr = .14) { for (let i = 0; i < n; i++) { if (teil.length >= NP) teil.shift(); const a = Math.random() * 6.283, k = kraft * (.4 + Math.random() * .8); teil.push({ x, y, z, vx: Math.cos(a) * k, vz: Math.sin(a) * k, vy: kraft * (.7 + Math.random()), s: gr * (.6 + Math.random() * .8), t: 0, T: .5 + Math.random() * .45, c: new T.Color(farben[i % farben.length]) }); } }
  const GE = { pfeil: [new T.BoxGeometry(.06, .06, .6), '#f4e2bd'], kugel: [new T.IcosahedronGeometry(.17, 1), '#2b2b33'], feuer: [new T.IcosahedronGeometry(.19, 1), '#ff8a2a'], eis: [new T.OctahedronGeometry(.2), '#a7e6ff'] }, gm = {};
  for (const k in GE) { gm[k] = new T.InstancedMesh(GE[k][0], k === 'feuer' || k === 'eis' ? new T.MeshBasicMaterial({ color: GE[k][1] }) : new T.MeshLambertMaterial({ color: GE[k][1] }), 160); gm[k].frustumCulled = false; gm[k].count = 0; sz.add(gm[k]); }
  const ringG = new T.RingGeometry(.82, 1, 36).rotateX(-Math.PI / 2), scheibeG = new T.CircleGeometry(1, 36).rotateX(-Math.PI / 2), ringe = [];
  function ring(x, z, r, f, T0 = .35, scheibe) { const m = new T.Mesh(scheibe ? scheibeG : ringG, new T.MeshBasicMaterial({ color: f, transparent: true, opacity: .8, depthWrite: false })); m.position.set(x, .12, z); m.userData = { t: 0, T: T0, r, scheibe }; sz.add(m); ringe.push(m); return m; }
  const texte = [], ketten = [];
  const text = (x, y, z, s, f = '#fff', gr = 17) => { if (texte.length > 40) texte.shift(); texte.push({ x, y, z, s, f, gr, t: 0 }); };
  function effekte(dt, schuesse, zeit) {
    for (let i = teil.length - 1; i >= 0; i--) { const p = teil[i]; p.t += dt; if (p.t > p.T) { teil.splice(i, 1); continue; } p.vy -= 9 * dt; p.x += p.vx * dt; p.y = Math.max(.05, p.y + p.vy * dt); p.z += p.vz * dt; }
    teil.forEach((p, i) => { const s = p.s * (1 - p.t / p.T); m4.compose(ps.set(p.x, p.y, p.z), qq.setFromEuler(eu.set(p.t * 5, p.t * 7, 0)), sk.setScalar(s)); tm.setMatrixAt(i, m4); tm.setColorAt(i, p.c); }); tm.count = teil.length; tm.instanceMatrix.needsUpdate = true; tm.instanceColor.needsUpdate = true;
    const n = { pfeil: 0, kugel: 0, feuer: 0, eis: 0 };
    for (const s of schuesse) { const f = Math.min(1, Math.max(0, (zeit - s.t0) / s.T)), hz = s.zu ? (s.zu.luft ? S.luft + .4 : .5) : .5, b = s.bogen ? 4.5 : s.art === 'pfeil' ? .6 : .3; const x = s.x + (s.tx - s.x) * f, z = s.y + (s.ty - s.y) * f, y = s.h0 + (hz - s.h0) * f + Math.sin(f * Math.PI) * b; if (n[s.art] >= 160) continue; eu.set(-Math.cos(f * Math.PI) * b * .5 + .1, Math.atan2(s.tx - s.x, s.ty - s.y), 0, 'YXZ'); m4.compose(ps.set(x + S.ox, y, z + S.oz), qq.setFromEuler(eu), sk.setScalar(1)); eu.order = 'XYZ'; gm[s.art].setMatrixAt(n[s.art]++, m4); }
    for (const k in gm) { gm[k].count = n[k]; gm[k].instanceMatrix.needsUpdate = true; }
    for (let i = ringe.length - 1; i >= 0; i--) { const m = ringe[i], u = m.userData; u.t += dt; const f = u.t / u.T; if (f >= 1) { sz.remove(m); m.material.dispose(); ringe.splice(i, 1); continue; } if (u.scheibe) { m.scale.setScalar(u.r); m.material.opacity = .3 * Math.min(1, (1 - f) * 5) + .06 * Math.sin(u.t * 9); } else { m.scale.setScalar(u.r * (.3 + .7 * Math.sqrt(f))); m.material.opacity = .85 * (1 - f); } }
  }
  function leereEffekte() { teil.length = texte.length = ketten.length = 0; for (const m of ringe) { sz.remove(m); m.material.dispose(); } ringe.length = 0; }

  // Bildchen für die Knöpfe
  const IC = {};
  function bilder() {
    const c = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(176, 176, false); r.setClearColor(0, 0); const s = new T.Scene(), k = new T.PerspectiveCamera(24, 1, .1, 50); s.add(new T.HemisphereLight('#eaf4ff', '#c9a884', 1.9)); const l = new T.DirectionalLight('#fff0d0', 3); l.position.set(-3, 6, 5); s.add(l);
    const bx = new T.Box3(), mi = new T.Vector3(), si = new T.Vector3();
    const mach = (key, o, yaw) => { o.grp.rotation.y = yaw; s.add(o.grp); bx.setFromObject(o.grp); bx.getCenter(mi); bx.getSize(si); const d = Math.max(si.y * 1.05, Math.hypot(si.x, si.z) * .78) * 2.3; k.position.set(mi.x, mi.y + d * .42, mi.z + d * .9); k.lookAt(mi); r.render(s, k); IC[key] = c.toDataURL(); s.remove(o.grp); };
    for (const t in D.geb) for (const lv of D.geb[t].deko ? [1] : [1, 3, 5, 7]) mach(t + lv, gebMesh(t, lv, 1), t === 'mauer' ? .6 : .55); for (const t in D.trupp) mach(t, figMesh(t, 0, 1), .5); r.dispose(); r.forceContextLoss();
  }
  const bild = (t, l) => D.trupp[t] ? IC[t] : IC[t + (D.geb[t].deko ? 1 : l < 3 ? 1 : l < 5 ? 3 : l < 7 ? 5 : 7)];

  // Töne
  let ac = null, stumm = false, letzte = {};
  const ton = (f, d, art = 'triangle', l = .12, f2) => { if (!ac || stumm) return; const o = ac.createOscillator(), q = ac.createGain(), t = ac.currentTime; o.type = art; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); q.gain.setValueAtTime(l, t); q.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(q).connect(ac.destination); o.start(t); o.stop(t + d); };
  let rausch = null; const krach = (d, l, f) => { if (!ac || stumm) return; if (!rausch) { rausch = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = rausch.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), q = ac.createGain(), b = ac.createBiquadFilter(), t = ac.currentTime; s.buffer = rausch; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(80, t + d); q.gain.setValueAtTime(l, t); q.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(q).connect(ac.destination); s.start(t, Math.random() * .5, d); };
  const KL = { klick: () => ton(620, .06, 'triangle', .07), muenze: () => { ton(990, .08, 'square', .035); setTimeout(() => ton(1320, .16, 'square', .035), 70); }, bau: () => { krach(.12, .16, 900); ton(210, .12, 'triangle', .16, 120); setTimeout(() => ton(520, .16, 'triangle', .1), 110); }, stufe: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => ton(f, .2, 'triangle', .1), i * 75)), pfeil: () => ton(900, .05, 'triangle', .025, 400), wumms: () => { krach(.4, .26, 700); ton(110, .3, 'sine', .22, 40); }, puff: () => krach(.12, .08, 1400), hieb: () => krach(.05, .05, 2600), setz: () => ton(330, .09, 'triangle', .09, 500), blitz: () => { krach(.18, .12, 5000); ton(1400, .12, 'sawtooth', .03, 200); }, stern: () => { ton(784, .12, 'triangle', .12); setTimeout(() => ton(1175, .3, 'triangle', .12), 110); }, sieg: () => [523, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => ton(f, .3, 'triangle', .12), [0, 130, 260, 390, 560][i])), pech: () => [392, 330, 262].forEach((f, i) => setTimeout(() => ton(f, .35, 'triangle', .1), i * 200)), horn: () => { ton(220, .5, 'sawtooth', .05); ton(330, .5, 'sawtooth', .04); }, nein: () => ton(180, .14, 'square', .04) };
  const klang = (k, pause = 45) => { const n = performance.now(); if (n - (letzte[k] || 0) < pause) return; letzte[k] = n; KL[k] && KL[k](); };
  addEventListener('pointerdown', () => { try { ac = ac || new (g.AudioContext || g.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } }, true);

  g.BU = { T, ren, sz, kam, welt, ov, cx, S, cam, kamera, setze, schirm, strahl, boden, passe, wolkenZug, himmel, mauern, halme, regler, gebMesh, figMesh, funken, ring, text, texte, ketten, effekte, leereEffekte, bilder, bild, IC, klang, stumm: x => stumm = x };
})(globalThis);
