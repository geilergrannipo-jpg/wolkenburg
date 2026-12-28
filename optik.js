// Wolkenburg – Optik: gemalte Oberflächen (Stein, Ziegel, Holz, Laub …), weiche Formen, Licht
(function (g) {
  const T = g.THREE, C = new T.Color(), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), V2 = new T.Vector3();
  const LY = { glatt: 0, stein: 1, dach: 2, holz: 3, planke: 4, laub: 5, fels: 6, metall: 7, leucht: 8, gras: 9, erde: 10, stoff: 11, pflaster: 12 };

  // ---------- Oberflächen malen (grau, 160 = unverändert; Grün-Kanal = Glanz) ----------
  const TS = 256, NL = 13;
  function maleTexturen() {
    const daten = new Uint8Array(TS * TS * 4 * NL), c = document.createElement('canvas'); c.width = c.height = TS; const x = c.getContext('2d', { willReadFrequently: true }); let r = g.zufall(77);
    const grau = v => `rgb(${v},${v},${v})`, um = f => { for (const dx of [-TS, 0, TS]) for (const dy of [-TS, 0, TS]) { x.save(); x.translate(dx, dy); f(); x.restore(); } };
    const flecken = (n, r0, r1, a, h, d) => { for (let i = 0; i < n; i++) { const px = r() * TS, py = r() * TS, q = r0 + r() * (r1 - r0), v = r() < .5 ? h : d; um(() => { const f = x.createRadialGradient(px, py, 0, px, py, q); f.addColorStop(0, `rgba(${v},${v},${v},${a})`); f.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = f; x.fillRect(px - q, py - q, 2 * q, 2 * q); }); } };
    const rr = (a, b, w, h, q) => { x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + w, b, a + w, b + h, q); x.arcTo(a + w, b + h, a, b + h, q); x.arcTo(a, b + h, a, b, q); x.arcTo(a, b, a + w, b, q); x.closePath(); };
    const stein = (a, b, w, h, v, q = 6) => { um(() => { rr(a, b, w, h, q); x.fillStyle = grau(v); x.fill(); x.save(); x.clip(); x.fillStyle = 'rgba(255,255,255,.26)'; x.fillRect(a, b, w, 4); x.fillRect(a, b, 3, h); x.fillStyle = 'rgba(0,0,0,.24)'; x.fillRect(a, b + h - 5, w, 5); x.fillRect(a + w - 3, b, 3, h); x.restore(); }); };
    const mal = {
      glatt() { x.fillStyle = grau(160); x.fillRect(0, 0, TS, TS); flecken(26, 30, 80, .1, 210, 110); },
      stein() { x.fillStyle = grau(98); x.fillRect(0, 0, TS, TS); const H = 64; for (let z = 0; z < 4; z++) { let a = z % 2 ? -34 : 0; const breit = z % 2 ? [82, 60, 114] : [70, 104, 82]; for (const w of breit) { stein(a + 2, z * H + 2, w - 4, H - 4, 146 + r() * 30 | 0, 9); a += w; } } flecken(40, 8, 26, .13, 230, 60); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(0,0,0,.14)'; x.beginPath(); x.arc(r() * TS, r() * TS, 1 + r() * 2.2, 0, 7); x.fill(); } },
      dach() { x.fillStyle = grau(70); x.fillRect(0, 0, TS, TS); const H = TS / 5, W = TS / 5; for (let z = 5; z >= -1; z--) for (let i = -1; i < 6; i++) { const a = (i + (((z % 2) + 2) % 2) * .5) * W, b = z * H, v = 142 + ((i * 7 + z * 13 + 50) % 5) * 9; const zug = () => { x.beginPath(); x.moveTo(a + 1.5, b - 6); x.lineTo(a + W - 1.5, b - 6); x.lineTo(a + W - 1.5, b + H * .62); x.quadraticCurveTo(a + W - 2, b + H + 5, a + W / 2, b + H + 6); x.quadraticCurveTo(a + 2, b + H + 5, a + 1.5, b + H * .62); x.closePath(); }; zug(); const f = x.createLinearGradient(0, b, 0, b + H + 6); f.addColorStop(0, grau(v - 58)); f.addColorStop(.35, grau(v)); f.addColorStop(.86, grau(v + 30)); f.addColorStop(1, grau(v + 6)); x.fillStyle = f; x.fill(); x.strokeStyle = 'rgba(0,0,0,.34)'; x.lineWidth = 2; x.stroke(); } },
      holz() { x.fillStyle = grau(156); x.fillRect(0, 0, TS, TS); for (let i = 0; i < 70; i++) { const y = r() * TS, w = 1 + r() * 3.5, v = r() < .6 ? 0 : 255, a = .06 + r() * .16, am = 2 + r() * 5, ph = r() * 6.28; um(() => { x.strokeStyle = `rgba(${v},${v},${v},${a})`; x.lineWidth = w; x.beginPath(); for (let q = 0; q <= TS; q += 16) x.lineTo(q, y + Math.sin(q / TS * 6.283 + ph) * am); x.stroke(); }); } },
      planke() { const H = TS / 5; for (let z = 0; z < 5; z++) { const v = 138 + r() * 34; x.fillStyle = grau(v | 0); x.fillRect(0, z * H, TS, H); for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(0,0,0,${.05 + r() * .13})`; x.lineWidth = 1 + r() * 2; const y = z * H + r() * H; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + r() * 8 - 4, 170, y + r() * 8 - 4, TS, y); x.stroke(); } x.fillStyle = 'rgba(255,255,255,.24)'; x.fillRect(0, z * H + 3, TS, 3); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, z * H, TS, 3); const a = (z * 97 + 40) % TS; x.fillRect(a, z * H, 3, H); x.fillStyle = 'rgba(0,0,0,.45)'; for (const q of [-8, 11]) { x.beginPath(); x.arc(a + q, z * H + H / 2, 2.6, 0, 7); x.fill(); } } },
      laub() { x.fillStyle = grau(120); x.fillRect(0, 0, TS, TS); for (let i = 0; i < 520; i++) { const a = r() * TS, b = r() * TS, w = r() * 6.28, q = 8 + r() * 9, v = 96 + (i / 520) * 118 + r() * 20 | 0; um(() => { x.save(); x.translate(a, b); x.rotate(w); x.fillStyle = grau(v); x.beginPath(); x.moveTo(-q, 0); x.quadraticCurveTo(0, -q * .72, q, 0); x.quadraticCurveTo(0, q * .72, -q, 0); x.fill(); x.restore(); }); } },
      fels() { x.fillStyle = grau(150); x.fillRect(0, 0, TS, TS); flecken(60, 14, 60, .22, 225, 80); for (let i = 0; i < 20; i++) { let a = r() * TS, b = r() * TS; const pts = [[a, b]]; for (let k = 0; k < 4; k++) pts.push([a += 10 + r() * 26, b += r() * 30 - 15]); for (const [dy, f] of [[0, 'rgba(0,0,0,.3)'], [2.5, 'rgba(255,255,255,.2)']]) um(() => { x.strokeStyle = f; x.lineWidth = 2; x.beginPath(); pts.forEach(p => x.lineTo(p[0], p[1] + dy)); x.stroke(); }); } },
      metall() { x.fillStyle = grau(156); x.fillRect(0, 0, TS, TS); flecken(30, 20, 70, .13, 230, 90); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${r() * .1})`; x.fillRect(r() * TS, r() * TS, 20 + r() * 50, 1.5); } },
      leucht() { x.fillStyle = grau(160); x.fillRect(0, 0, TS, TS); },
      gras() { x.fillStyle = grau(146); x.fillRect(0, 0, TS, TS); flecken(50, 20, 60, .1, 220, 90); for (let i = 0; i < 900; i++) { const a = r() * TS, b = r() * TS, h = 7 + r() * 13, n = r() * 8 - 4, v = 116 + r() * 92 | 0; um(() => { x.strokeStyle = `rgba(${v},${v},${v},.6)`; x.lineWidth = 2.2; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a, b - h * .6, a + n, b - h); x.stroke(); }); } },
      erde() { x.fillStyle = grau(152); x.fillRect(0, 0, TS, TS); flecken(70, 10, 44, .16, 220, 90); for (let i = 0; i < 80; i++) { const a = r() * TS, b = r() * TS, q = 2 + r() * 6; um(() => { x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(a, b + 2, q, q * .7, 0, 0, 7); x.fill(); x.fillStyle = grau(168 + (i * 7) % 34); x.beginPath(); x.ellipse(a, b, q, q * .7, 0, 0, 7); x.fill(); }); } },
      stoff() { x.fillStyle = grau(160); x.fillRect(0, 0, TS, TS); flecken(18, 30, 70, .12, 215, 105); },
      pflaster() { x.fillStyle = grau(104); x.fillRect(0, 0, TS, TS); const n = 5, q = TS / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) stein(i * q + (j % 2 ? q / 2 : 0) + 2.5 + r() * 2, j * q + 2.5 + r() * 2, q - 6 - r() * 4, q - 6 - r() * 4, 140 + r() * 40 | 0, 13); flecken(24, 14, 40, .12, 230, 70); }
    };
    for (const k in LY) { r = g.zufall(100 + LY[k]); x.setTransform(1, 0, 0, 1, 0, 0); mal[k](); daten.set(x.getImageData(0, 0, TS, TS).data, LY[k] * TS * TS * 4); }
    for (let k = 0; k < NL; k++) { const gl = { 7: 235, 1: 26, 12: 20, 2: 60, 6: 14, 3: 26, 4: 26, 11: 14 }[k] || 0; for (let i = 0; i < TS * TS; i++) daten[(k * TS * TS + i) * 4 + 1] = gl; }
    const t = new T.DataArrayTexture(daten, TS, TS, NL); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  const tex = maleTexturen();

  // ---------- Material: Farbe × gemalte Oberfläche + Glanz, Lichtsaum, Leuchten ----------
  const uTex = { value: tex };
  function schmueck(m, boden) {
    m.onBeforeCompile = s => {
      s.uniforms.tex = uTex;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (boden ? 'varying vec2 vUvw;' : 'attribute vec2 uvw; attribute float lay; varying vec2 vUvw; varying float vLay;')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (boden ? 'vUvw = position.xz * .42;' : 'vUvw = uvw; vLay = lay;'));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tex; varying vec2 vUvw;' + (boden ? '' : 'varying float vLay;'))
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (boden ? 'vec4 tx = texture(tex, vec3(vUvw, 9.)); diffuseColor.rgb *= mix(1., tx.r * 1.6, .62); float ly = 9.;' : 'float ly = floor(vLay + .5); vec4 tx = texture(tex, vec3(vUvw, ly)); diffuseColor.rgb *= tx.r * 1.594;'))
        .replace('#include <opaque_fragment>', `vec3 vn = normalize(normal), vv = normalize(vViewPosition);
          #if NUM_DIR_LIGHTS > 0
          vec3 hh = normalize(directionalLights[0].direction + vv); float lit = clamp(dot(reflectedLight.directDiffuse, vec3(.8)) / max(.05, dot(diffuseColor.rgb, vec3(1.))) * 1.6, 0., 1.);
          outgoingLight += tx.g * lit * (pow(max(dot(vn, hh), 0.), 26.) * .75 * mix(vec3(1.), diffuseColor.rgb * 1.8, .5));
          #endif
          ${boden ? '' : 'float ra = 1. - max(dot(vn, vv), 0.); outgoingLight += diffuseColor.rgb * vec3(.75, .95, 1.) * ra * ra * ra * .5; if (ly > 7.5 && ly < 8.5) outgoingLight = mix(outgoingLight, diffuseColor.rgb, .72);'}
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => boden ? 'wb-boden' : 'wb-form'; return m;
  }
  const mat = schmueck(new T.MeshLambertMaterial({ vertexColors: true })), matDS = schmueck(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), matWeiss = schmueck(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xfff0d8, emissiveIntensity: .5 })), matEis = schmueck(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a7fb0, emissiveIntensity: .7 }));

  // ---------- weiche Grundformen: Listen aus Ecken, Normalen, Bildkoordinaten ----------
  const neu = () => ({ p: [], n: [], u: [] });
  const ka = [0, 0, 0], kb = [0, 0, 0];
  function drei(o, a, b, c, na, nb, nc, ua, ub, uc) {
    for (let i = 0; i < 3; i++) { ka[i] = b[i] - a[i]; kb[i] = c[i] - a[i]; } const x = ka[1] * kb[2] - ka[2] * kb[1], y = ka[2] * kb[0] - ka[0] * kb[2], z = ka[0] * kb[1] - ka[1] * kb[0]; if (x * x + y * y + z * z < 1e-14) return;
    if (x * (na[0] + nb[0] + nc[0]) + y * (na[1] + nb[1] + nc[1]) + z * (na[2] + nb[2] + nc[2]) < 0) { o.p.push(...a, ...c, ...b); o.n.push(...na, ...nc, ...nb); o.u.push(...ua, ...uc, ...ub); } else { o.p.push(...a, ...b, ...c); o.n.push(...na, ...nb, ...nc); o.u.push(...ua, ...ub, ...uc); }
  }
  const vier = (o, a, b, c, d, na, nb, nc, nd, ua, ub, uc, ud) => { drei(o, a, b, c, na, nb, nc, ua, ub, uc); drei(o, a, c, d, na, nc, nd, ua, uc, ud); };
  function kasten(w, h, d, laengs, fase) {
    const o = neu(), H = [w / 2, h / 2, d / 2], mi = Math.min(w, h, d), b = fase !== undefined ? fase : mi < .045 ? 0 : Math.min(.05, mi * .2), lang = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
    const uv = (p, ax) => { let u = ax === 0 ? p[2] : p[0], v = ax === 1 ? -p[2] : p[1] + H[1]; if (laengs) { const an = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1]; if (an[0] !== lang && an[1] === lang) [u, v] = [v, u]; } return [u, v]; };
    const P = (s, ax) => [0, 1, 2].map(i => s[i] * (i === ax ? H[i] : H[i] - b)), Nn = (s, ax) => [0, 1, 2].map(i => i === ax ? s[i] : 0);
    for (let ax = 0; ax < 3; ax++) { const e = (ax + 1) % 3, f = (ax + 2) % 3; for (const s of [-1, 1]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const k = [0, 0, 0]; k[ax] = s; k[e] = i; k[f] = j; return k; }), pp = q.map(k => P(k, ax)), nn = Nn(q[0], ax); vier(o, ...pp, nn, nn, nn, nn, ...pp.map(p => uv(p, ax))); } }
    if (b > 0) { for (let c = 0; c < 3; c++) { const a = (c + 1) % 3, e = (c + 2) % 3; for (const i of [-1, 1]) for (const j of [-1, 1]) { const k1 = [0, 0, 0], k2 = [0, 0, 0]; k1[a] = k2[a] = i; k1[e] = k2[e] = j; k1[c] = -1; k2[c] = 1; const A = P(k1, a), B = P(k2, a), Cc = P(k2, e), D = P(k1, e), n1 = Nn(k1, a), n2 = Nn(k1, e); vier(o, A, B, Cc, D, n1, n1, n2, n2, uv(A, a), uv(B, a), uv(Cc, a), uv(D, a)); } } for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const s = [i, j, k]; drei(o, P(s, 0), P(s, 1), P(s, 2), Nn(s, 0), Nn(s, 1), Nn(s, 2), uv(P(s, 0), 0), uv(P(s, 1), 0), uv(P(s, 2), 0)); } }
    return o;
  }
  // Drehkörper: prof = [[r, y, nr, ny], …] mit eigenen Normalen je Punkt
  function dreh(prof, n, a0 = 0) {
    const o = neu(), rm = Math.max(...prof.map(q => q[0])), wdh = Math.max(1, Math.round(rm * 6.283 * .9)); let v = 0;
    for (let i = 0; i < prof.length - 1; i++) { const A = prof[i], B = prof[i + 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 1e-6) continue; const flach = Math.abs(A[3]) > .9 && Math.abs(B[3]) > .9; for (let k = 0; k < n; k++) { const p = [k, k + 1].map(q => { const w = a0 + q / n * Math.PI * 2; return [Math.cos(w), Math.sin(w), q / n * wdh]; }), pt = (X, w) => [X[0] * w[0], X[1], X[0] * w[1]], nm = (X, w) => [X[2] * w[0], X[3], X[2] * w[1]], uv = (X, w, vv) => flach ? [X[0] * w[0], X[0] * w[1]] : [w[2], vv]; vier(o, pt(A, p[0]), pt(A, p[1]), pt(B, p[1]), pt(B, p[0]), nm(A, p[0]), nm(A, p[1]), nm(B, p[1]), nm(B, p[0]), uv(A, p[0], v), uv(A, p[1], v), uv(B, p[1], v + len), uv(B, p[0], v + len)); } v += len; }
    return o;
  }
  function walze(r1, r2, h, n) { const b = Math.min(.05, h * .25, Math.min(r1, r2) * .3), y = -h / 2, k = (r2 - r1) / h, l = Math.hypot(1, k), nr = 1 / l, ny = k / l; return dreh([[0, y, 0, -1], [r2 - b, y, 0, -1], [r2 - k * b, y + b, nr, ny], [r1 + k * b, y + h - b, nr, ny], [r1 - b, y + h, 0, 1], [0, y + h, 0, 1]], n > 7 ? Math.max(n, r1 > .4 || r2 > .4 ? 18 : 12) : Math.max(r1, r2) > .3 ? 14 : Math.max(r1, r2) > .08 ? 9 : n); }
  function haube(r, h, n) { // geschwungenes Dach mit Traufe; Ziegelreihen laufen nach unten
    const y = -h / 2, q = [[1, 0], [.78, .16], [.5, .42], [.25, .7], [.02, 1]].map(([a, b]) => [a * r, y + b * h]), pr = [[0, y - .02, 0, -1], [r * .97, y - .05, 0, -1], [r * 1.02, y - .03, 1, 0]]; q.forEach((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); pr.push([p[0], p[1], dy / l, -dx / l]); }); const o = dreh(pr, n); for (let i = 1; i < o.u.length; i += 2) o.u[i] = -o.u[i]; return o;
  }
  function kegelGlatt(r, h, n) { const l = Math.hypot(r, h); return dreh([[0, -h / 2, 0, -1], [r, -h / 2, 0, -1], [r, -h / 2, h / l, r / l], [0, h / 2, h / l, r / l]], n); }
  const rau = (x, y, z) => Math.sin(x * 7.1 + y * 3.3) * .5 + Math.sin(y * 8.7 + z * 5.1 + 1) * .5 + Math.sin(z * 9.3 - x * 4.7 + 2) * .5;
  function knolle(r, det, beule, flach) { const q0 = new T.IcosahedronGeometry(r, det), a = q0.attributes.position, o = neu(), n = new T.Vector3(), P = [], Nn = []; for (let i = 0; i < a.count; i++) { n.fromBufferAttribute(a, i).normalize(); const k = 1 + rau(n.x, n.y, n.z) * beule; P.push([n.x * r * k, n.y * r * k, n.z * r * k]); Nn.push([n.x, n.y, n.z]); } for (let i = 0; i < a.count; i += 3) { let A = Nn[i], B = Nn[i + 1], D = Nn[i + 2]; if (flach) { const m = [0, 1, 2].map(k => A[k] + B[k] + D[k]), e1 = [0, 1, 2].map(k => P[i + 1][k] - P[i][k]), e2 = [0, 1, 2].map(k => P[i + 2][k] - P[i][k]); let f = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...f) * (f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < 0 ? -1 : 1) || 1; A = B = D = f.map(k => k / l); } const ax = Math.abs(A[0]) > Math.abs(A[1]) && Math.abs(A[0]) > Math.abs(A[2]) ? 0 : Math.abs(A[1]) > Math.abs(A[2]) ? 1 : 2, uv = p => ax === 0 ? [p[2], p[1]] : ax === 1 ? [p[0], p[2]] : [p[0], p[1]]; drei(o, P[i], P[i + 1], P[i + 2], A, B, D, uv(P[i]), uv(P[i + 1]), uv(P[i + 2])); } return o; }
  function platte(w, d, h, rad) { // Platte mit runden Ecken
    const o = neu(), P = []; for (let e = 0; e < 4; e++) { const cx = (e === 0 || e === 3 ? 1 : -1) * (w / 2 - rad), cz = (e < 2 ? 1 : -1) * (d / 2 - rad); for (let i = 0; i <= 4; i++) { const a = e * Math.PI / 2 + i / 4 * Math.PI / 2; P.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad, Math.cos(a), Math.sin(a)]); } } const b = Math.min(.04, h * .6), n = P.length, up = [0, 1, 0]; for (let i = 0; i < n; i++) { const A = P[i], B = P[(i + 1) % n], in1 = [A[0] - A[2] * b, h, A[1] - A[3] * b], in2 = [B[0] - B[2] * b, h, B[1] - B[3] * b], u = p => [p[0], p[2]]; drei(o, [0, h, 0], in1, in2, up, up, up, [0, 0], u(in1), u(in2)); const m1 = [A[0], h - b, A[1]], m2 = [B[0], h - b, B[1]], n1 = [A[2], 0, A[3]], n2 = [B[2], 0, B[3]]; vier(o, in1, in2, m2, m1, up, up, n2, n1, u(in1), u(in2), u(m2), u(m1)); const g1 = [A[0], 0, A[1]], g2 = [B[0], 0, B[1]]; vier(o, m1, m2, g2, g1, n1, n2, n2, n1, u(m1), u(m2), u(g2), u(g1)); } return o;
  }

  // ---------- Farbe → Oberfläche ----------
  const F2L = {}; const reg = (l, s) => s.split(' ').forEach(f => F2L['#' + f] = LY[l]);
  reg('planke', 'c98f56 fff'); reg('stein', 'c3c6bd dfe6ea fbf1dc 8f8a88 77706e dfe2da c9ccc4 d5d8d2 b3b7b0'); reg('dach', 'e2603f d64b37 c03a3f 2b84c4 2270ae 168a80 0f7269 d1417e a3376b 3c3a44'); reg('holz', 'a8693a 7d4a28 c08850 a96f3b 9b5f34 b87a45 6b4a33 7a5132 4b3a3c 2a2226');
  reg('metall', 'ffc531 464b57 35506b 2f333d 4b5160 5d6470 dfe5ea e8eef2 eef3f6 c9d2d9 3b3f4a 5a6070 3d4254 555c73 4d5a70 69788f e79a4b 8c5a1e ffd967 6d737c dfe5ea'); reg('pflaster', 'cfa56c a9aca4 8f9ba6 e2cf9c d8c49b'); reg('laub', '6cbf3f 83d24f 5aa936 2f8a57 399b63 46ad70 e8742c ffab3d c94a2c 4c9a5b 5fb06d 2f7a68 4fae4a'); reg('fels', '8b7f78 77808c 9d928a 8d8f8b a9a59b a09a92 b5aea5 6f6a66 9aa39c 7e8982 80605a 6b4d49'); reg('erde', 'd3a96f c9b388');

  class Bau {
    constructor(fig) { this.p = []; this.c = []; this.n = []; this.u = []; this.l = []; this.fig = fig; this.z = 0; }
    lage(f, o) { if (o.lay) return LY[o.lay]; if (o.hell) return LY.leucht; const l = F2L[f]; if (this.fig) return l === LY.metall || l === LY.holz || l === LY.laub ? l : LY.stoff; return l === undefined ? LY.glatt : l; }
    form(q, f, x, y, z, o = {}) { // q: Form aus Listen
      let b0 = 1e9, b1 = -1e9; for (let i = 1; i < q.p.length; i += 3) { b0 = Math.min(b0, q.p[i]); b1 = Math.max(b1, q.p[i]); } b1 = b1 - b0 || 1; const sx = o.sx || 1, sy = o.sy || 1, sz = o.sz || 1, ly = this.lage(f, o), v = V2, du = (this.z++ * .377) % 1, ver = o.ver === undefined ? .28 : o.ver;
      E.set(o.rx || 0, o.ry || 0, o.rz || 0); Q.setFromEuler(E); C.set(f); const w = q.p.length / 3;
      for (let i = 0; i < w; i++) { v.set(q.p[i * 3] * sx, q.p[i * 3 + 1] * sy, q.p[i * 3 + 2] * sz).applyQuaternion(Q); this.p.push(v.x + x, v.y + y, v.z + z); let s = o.hell ? 1 : 1 - ver + ver * 1.15 * (q.p[i * 3 + 1] - b0) / b1; if (!o.hell) { const h = v.y + y; if (h < .35) s *= .78 + .22 * Math.max(0, h) / .35; } this.c.push(C.r * s, C.g * s, C.b * s); v.set(q.n[i * 3] / sx, q.n[i * 3 + 1] / sy, q.n[i * 3 + 2] / sz).applyQuaternion(Q).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(q.u[i * 2] + du, q.u[i * 2 + 1]); this.l.push(ly); }
      return this;
    }
    add(geo, f, x, y, z, o) { const q0 = geo.index ? geo.toNonIndexed() : geo; if (!q0.attributes.normal) q0.computeVertexNormals(); const p = Array.from(q0.attributes.position.array), n = Array.from(q0.attributes.normal.array), u = []; for (let i = 0; i < p.length; i += 9) { const a = Math.abs(n[i]), b = Math.abs(n[i + 1]), c = Math.abs(n[i + 2]); for (let k = 0; k < 9; k += 3) { const X = p[i + k], Y = p[i + k + 1], Z = p[i + k + 2]; a > b && a > c ? u.push(Z, Y) : b > c ? u.push(X, Z) : u.push(X, Y); } } return this.form({ p, n, u }, f, x, y, z, o); }
    box(w, h, d, f, x, y, z, o = {}) { const l = this.lage(f, o); return this.form(kasten(w, h, d, l === LY.holz, o.fase), f, x, y + h / 2, z, o); }
    cyl(r1, r2, h, n, f, x, y, z, o) { return this.form(walze(r1, r2, h, n), f, x, y + h / 2, z, o); }
    kegel(r, h, n, f, x, y, z, o = {}) { const l = this.lage(f, o); return n < 6 || (o.hell && n < 8) ? this.add(new T.ConeGeometry(r, h, n).toNonIndexed(), f, x, y + h / 2, z, o) : this.form(l === LY.dach || l === LY.laub ? haube(r, h, r > .4 ? 16 : 11) : kegelGlatt(r, h, r > .2 ? 14 : 10), f, x, y + h / 2, z, o); }
    ball(r, f, x, y, z, o = {}) { const l = this.lage(f, o), d = o.d === undefined ? 1 : o.d; return this.form(l === LY.laub ? knolle(r, r > .3 ? 2 : 1, .07, 0) : l === LY.fels ? knolle(r, r > .3 ? 1 : 0, .1, 1) : d === 0 && r > .05 && l === LY.metall ? knolle(r, 0, .05, 1) : knolle(r, r < .12 ? 1 : 2, 0, 0), f, x, y, z, l === LY.laub ? { ver: .5, ...o } : o); }
    kuppel(r, h, f, x, y, z, o) { const q = [[r * .96, 0, 0, -1], [r, 0, 1, 0]]; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; q.push([Math.cos(a) * r, Math.sin(a) * h, Math.cos(a), Math.sin(a)]); } return this.form(dreh(q, 14), f, x, y, z, o); }
    platte(w, d, h, rad, f, x, y, z, o) { return this.form(platte(w, d, h, rad), f, x, y, z, o); }
    sub(t, x, y, z, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < t.p.length; i += 3) { const a = t.p[i], b = t.p[i + 2], d = t.n[i], e = t.n[i + 2]; this.p.push(a * c + b * s + x, t.p[i + 1] + y, -a * s + b * c + z); this.n.push(d * c + e * s, t.n[i + 1], -d * s + e * c); } for (const k of ['c', 'u', 'l']) for (const v of t[k]) this[k].push(v); return this; }
    dach(w, h, d, f, x, y, z, o = {}) { // Satteldach aus zwei dicken Ziegelflächen, First entlang z
      const t = new Bau(this.fig), a = w / 2, l = Math.hypot(a, h) + .1, win = Math.atan2(h, a), k = o.lay || 'dach', di = .075; t.z = this.z;
      for (const s of [-1, 1]) { const q = kasten(l, di, d + .06, 0, .02); for (let i = 0; i < q.u.length; i += 2) { const X = q.p[i / 2 * 3], Z = q.p[i / 2 * 3 + 2]; q.u[i] = Z + s * .3; q.u[i + 1] = X * s; } t.form(q, f, s * (a / 2 + .035), h / 2 + di * .35, 0, { rz: -s * win, lay: k, ver: .1 }); }
      const gi = neu(), e = d / 2 - .06; for (const s of [-1, 1]) { const A = [-a + .06, 0, s * e], B = [a - .06, 0, s * e], Cc = [0, h - .03, s * e], nn = [0, 0, s]; drei(gi, A, B, Cc, nn, nn, nn, [A[0], 0], [B[0], 0], [0, h]); } t.form(gi, o.giebel || (o.lay ? f : '#a8693a'), 0, 0, 0, { lay: o.lay || 'planke' });
      if (!o.lay) t.box(.1, .09, d + .14, '#7d4a28', 0, h - .005, 0); return this.sub(t, x, y, z, o.ry || 0);
    }
    zinnen(r, n, y, f, w = .16) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.box(w * 1.1, .2, w * 1.25, f, Math.cos(a) * r, y, Math.sin(a) * r, { ry: -a }); } return this; }
    // Fachwerk-Ecken und Balken um eine Hauswand
    balken(w, h, d, x, y, z, f = '#7d4a28') { for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(.1, h, .1, f, x + a * w / 2, y, z + b * d / 2); for (const b of [-1, 1]) this.box(w + .08, .09, .08, f, x, y + h - .07, z + b * d / 2); for (const a of [-1, 1]) this.box(.08, .09, d + .08, f, x + a * w / 2, y + h - .07, z); return this; }
    fenster(x, y, z, seite, w = .2, h = .24) { const q = seite ? [.05, w] : [w, .05], r = seite ? [.06, w + .1] : [w + .1, .06]; this.box(r[0], h + .1, r[1], '#7d4a28', x, y - .05, z); const s = seite ? [x + Math.sign(x || 1) * .02, z] : [x, z + Math.sign(z || 1) * .02]; return this.box(q[0], h, q[1], '#ffd76a', s[0], y, s[1], { hell: 1 }); }
    fertig() { const q = new T.BufferGeometry(), a = (n, l, k) => q.setAttribute(n, new T.Float32BufferAttribute(l, k)); a('position', this.p, 3); a('normal', this.n, 3); a('color', this.c, 3); a('uvw', this.u, 2); a('lay', this.l, 1); q.computeBoundingSphere(); return q; }
  }
  g.OPT = { Bau, LY, mat, matDS, matWeiss, matEis, schmueck, neu, drei, vier, rau, tex };
})(globalThis);
