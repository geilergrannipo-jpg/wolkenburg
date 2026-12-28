// Wolkenburg – Kampfregeln ohne Grafik: Insel-Kämpfe (Angriff + Überfall), Tower Defense, Insel-Generator
(function (g) {
  const D = g.D, N = D.N, M = 4, F = N + 2 * M;
  const zufall = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const rectDist = (x, y, b) => { const dx = Math.max(b.x - x, 0, x - b.x - b.s), dy = Math.max(b.y - y, 0, y - b.y - b.s); return Math.hypot(dx, dy); };

  // ---------- Insel-Kampf ----------
  class Kampf {
    // geb: [{t,l,x,y}], beute {g,h}, wellen (nur Überfall): [[{t,l,x,y,dt}]]
    constructor({ geb, beute, wellen, zeit = 180, boss = null }) {
      this.t = 0; this.zeit = zeit; this.ev = []; this.u = []; this.schuss = []; this.zonen = []; this.id = 1;
      this.wellen = wellen || null; this.welle = -1; this.naechste = 2; this.q = [];
      this.beute = beute || { g: 0, h: 0 }; this.geholt = { g: 0, h: 0 };
      this.b = geb.filter(b => !D.geb[b.t].deko).map((b, i) => {
        const d = D.geb[b.t], hp = D.hp(b.t, b.l);
        return { i, ref: b, t: b.t, l: b.l, x: b.x, y: b.y, s: d.s, cx: b.x + d.s / 2, cy: b.y + d.s / 2, hp, max: hp, cd: Math.random(), def: !!d.def, res: d.res, ziel: null, eis: 0 };
      });
      this.occ = new Int16Array(F * F);
      for (const b of this.b) this.setOcc(b, b.i + 1);
      this.feuer = []; this.boss = null;
      if (boss) { const bu = this.b.find(b => b.t === 'burg'), w = D.boss[boss.w], hp = D.bossHp(boss.w, boss.st), s = 1.4, x = bu.cx + 2.4, y = bu.cy + 2.4; this.boss = { i: -1, t: 'boss', w: boss.w, d: w, l: 1, s, x: x - s / 2, y: y - s / 2, cx: x, cy: y, hx: x, hy: y, hp, max: hp, dmg: D.bossDmg(boss.w, boss.st), cd: 1, fk: 4, def: true, ziel: null, eis: 0, dir: .78, luft: !!w.luft }; this.b.push(this.boss); }
      this.zaehl = this.b.filter(b => b.t !== 'mauer'); this.kaputt = 0; this.sterne = 0; this.burgWeg = false;
      const gw = { burg: 3, lager: 3, mine: 1 }, hw = { burg: 3, lager: 3, saege: 1 };
      let gs = 0, hs = 0; for (const b of this.b) { gs += gw[b.t] || 0; hs += hw[b.t] || 0; }
      for (const b of this.b) { b.lg = (gw[b.t] || 0) / (gs || 1); b.lh = (hw[b.t] || 0) / (hs || 1); }
      this.ende = null;
    }
    setOcc(b, v) { for (let y = b.y; y < b.y + b.s; y++) for (let x = b.x; x < b.x + b.s; x++) this.occ[(y + M) * F + x + M] = v; }
    darfSetzen(x, y) {
      if (x < -M + .5 || y < -M + .5 || x > N + M - .5 || y > N + M - .5 || Math.pow(Math.abs(x - N / 2) / (N / 2 + 5.2), 5) + Math.pow(Math.abs(y - N / 2) / (N / 2 + 5.2), 5) > .68) return false; // nicht über den Inselrand
      for (const b of this.b) if (b.hp > 0 && b.t !== 'mauer' && rectDist(x, y, b) < 1.6) return false;
      for (const b of this.b) if (b.hp > 0 && b.t === 'mauer' && rectDist(x, y, b) < .9) return false;
      return true;
    }
    setze(t, l, x, y) {
      const d = D.trupp[t], hp = d.hp * Math.pow(D.W.thp, l - 1);
      const u = { id: this.id++, t, l, d, x, y, ox: (Math.random() - .5) * .55, oy: (Math.random() - .5) * .55, hp, max: hp, dmg: d.dmg * Math.pow(D.W.tdmg, l - 1), heil: (d.heil || 0) * Math.pow(D.W.tdmg, l - 1), cd: .3, luft: !!d.luft, ziel: null, weg: null, wi: 0, slow: 0, eis: 0, dir: 0, geht: false, warte: 0 };
      this.u.push(u); this.ev.push({ e: 'neu', u }); return u;
    }
    // Runas Ausrüstung: aus = [[Welt, Stufe] | null, …] für Waffe, Rüstung, Talisman
    ruesteAus(u, aus) { const [a, r, t] = aus || []; if (a) u.dmg *= 1 + D.itemWert(a[0], 0, a[1]) / 100; if (r) { const f = 1 + D.itemWert(r[0], 1, r[1]) / 100; u.hp *= f; u.max *= f; } if (t) { const v = D.itemWert(t[0], 2, t[1]) / 100; if (t[0] === 0) u.regen = v; else if (t[0] === 1) u.tf = 1 + v; else if (t[0] === 2) u.mb = 1 + v; else if (t[0] === 3) { u.kalt = 1 - v; this.kalt = u; } else u.glut = 1 + v; } }
    waehleZiel(u) {
      let best = null, bd = 1e9; const pref = u.d.ziel;
      const pr = b => pref === 'def' ? b.def : pref === 'res' ? !!b.res : pref === 'mauer' ? b.t === 'mauer' : false;
      if (pref) for (const b of this.b) if (b.hp > 0 && pr(b)) { const d = rectDist(u.x, u.y, b); if (d < bd) { bd = d; best = b; } }
      if (!best) for (const b of this.b) if (b.hp > 0 && b.t !== 'mauer') { const d = rectDist(u.x, u.y, b) + (b.t === 'burg' ? -.5 : 0); if (d < bd) { bd = d; best = b; } }
      u.ziel = best; u.weg = null; u.wi = 0; u.block = null;
      if (best && !u.luft && best !== this.boss) u.weg = this.pfad(u, best);
    }
    pfad(u, ziel) {
      const occ = this.occ, cl = v => Math.max(0, Math.min(F - 1, v | 0));
      const sx = cl(Math.floor(u.x + M)), sy = cl(Math.floor(u.y + M)), start = sy * F + sx;
      const G = pfG, P = pfP; G.fill(1e9); G[start] = 0; P[start] = -1;
      const heap = [[0, start]]; const r = Math.max(u.d.r, .72); let end = -1;
      const h = (x, y) => Math.max(0, rectDist(x - M + .5, y - M + .5, ziel) - r);
      while (heap.length) {
        // Binärheap
        const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; const t = heap[i]; heap[i] = heap[c]; heap[c] = t; i = c; } }
        const c = top[1], cx = c % F, cy = (c / F) | 0, gc = G[c];
        if (top[0] > gc + h(cx, cy) + 1e-6) continue;
        if (h(cx, cy) <= 0 && (occ[c] === 0 || c === start)) { end = c; break; }
        for (let k = 0; k < 8; k++) {
          const nx = cx + DX[k], ny = cy + DY[k]; if (nx < 0 || ny < 0 || nx >= F || ny >= F) continue;
          const n = ny * F + nx; let cost = k < 4 ? 1 : 1.414;
          if (k > 3 && (occ[cy * F + nx] || occ[ny * F + cx] || occ[n])) continue;
          const o = occ[n]; if (o) { const b = this.b[o - 1]; if (b === ziel) cost += 2; else cost += b.t === 'mauer' ? 7 : 14; }
          const ng = gc + cost; if (ng < G[n]) { G[n] = ng; P[n] = c; let i = heap.length; heap.push([ng + h(nx, ny), n]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const t = heap[i]; heap[i] = heap[p]; heap[p] = t; i = p; } }
        }
      }
      if (end < 0) return [];
      const w = []; for (let c = end; c !== -1 && c !== start; c = P[c]) w.push(c); return w.reverse();
    }
    schadenB(b, dmg) {
      if (b.hp <= 0) return; b.hp -= dmg; b.getroffen = this.t;
      if (b.hp <= 0) {
        b.hp = 0; if (b.t !== 'boss') this.setOcc(b, 0); this.ev.push({ e: 'bweg', b });
        if (b.t !== 'mauer') {
          this.kaputt++; const g = Math.round(this.beute.g * b.lg), h = Math.round(this.beute.h * b.lh);
          if (g || h) { this.geholt.g += g; this.geholt.h += h; this.ev.push({ e: 'beute', b, g, h }); }
          if (b.t === 'burg') this.burgWeg = true;
          this.pruefeSterne();
        }
      }
    }
    get prozent() { return Math.floor(this.kaputt / this.zaehl.length * 100); }
    pruefeSterne() { const s = (this.prozent >= 50) + this.burgWeg + (this.kaputt === this.zaehl.length); if (s > this.sterne) { this.sterne = s; this.ev.push({ e: 'stern', n: s }); } }
    schadenU(u, dmg) { if (u.hp <= 0) return; u.hp -= dmg; u.getroffen = this.t; if (u.hp <= 0) { u.hp = 0; this.ev.push({ e: 'uweg', u }); } }
    zaubere(k, x, y) {
      const z = D.zauber[k], st = this.zstufe || 1, abwehr = !!this.wellen, f = Math.pow(1.22, st - 1);
      this.ev.push({ e: 'zauber', k, x, y, r: z.r });
      if (k === 'blitz') {
        if (abwehr) { for (const u of this.u) if (u.hp > 0 && Math.hypot(u.x - x, u.y - y) < z.r) this.schadenU(u, z.dmg * f); }
        else for (const b of this.b) if (b.hp > 0 && rectDist(x, y, b) < z.r - .4) this.schadenB(b, z.dmg * f * 1.6);
      } else if (k === 'heil') this.zonen.push({ x, y, r: z.r, bis: this.t + z.dauer, pro: z.pro * f });
      else {
        if (abwehr) { for (const u of this.u) if (Math.hypot(u.x - x, u.y - y) < z.r) u.eis = this.t + z.dauer; }
        else for (const b of this.b) if (b.def && rectDist(x, y, b) < z.r - .4) b.eis = this.t + z.dauer;
      }
    }
    schiesse(s) { s.t0 = this.t; s.T = Math.max(.05, Math.hypot(s.tx - s.x, s.ty - s.y) / s.v); this.schuss.push(s); this.ev.push({ e: 'schuss', s }); }
    step(dt) {
      if (this.ende) return; this.t += dt; const t = this.t;
      // Wellen
      if (this.wellen) {
        if (this.welle < this.wellen.length - 1 && (t >= this.naechste || (this.welle >= 0 && !this.q.length && !this.u.some(u => u.hp > 0) && this.naechste > t + 3 && (this.naechste = t + 3, false)))) {
          this.welle++; this.naechste = t + 45; for (const x of this.wellen[this.welle]) this.q.push({ ...x, at: t + x.dt }); this.q.sort((a, b) => a.at - b.at); this.ev.push({ e: 'welle', n: this.welle + 1 });
        }
        while (this.q.length && this.q[0].at <= t) { const x = this.q.shift(); this.setze(x.t, x.l, x.x, x.y); }
      }
      for (const z of this.zonen) if (z.bis > t) {
        if (this.wellen) { for (const b of this.b) if (b.hp > 0 && rectDist(z.x, z.y, b) < z.r - .4) b.hp = Math.min(b.max, b.hp + z.pro * dt * 2.2); }
        else for (const u of this.u) if (u.hp > 0 && Math.hypot(u.x - z.x, u.y - z.y) < z.r) u.hp = Math.min(u.max, u.hp + z.pro * dt);
      }
      for (const u of this.u) if (u.hp > 0) this.einheit(u, dt);
      for (const b of this.b) if (b.def && b.hp > 0) b.t === 'boss' ? this.bossZug(b, dt) : this.verteidige(b, dt);
      for (let i = this.feuer.length - 1; i >= 0; i--) { const f = this.feuer[i]; if (f.bis < t) { this.feuer.splice(i, 1); continue; } for (const u of this.u) if (u.hp > 0 && !u.luft && Math.hypot(u.x - f.x, u.y - f.y) < f.r) this.schadenU(u, f.dmg * dt); }
      for (let i = this.schuss.length - 1; i >= 0; i--) {
        const s = this.schuss[i]; if (s.zu && s.zu.hp > 0) { s.tx = s.zu.x; s.ty = s.zu.y; }
        if (t - s.t0 >= s.T) { this.schuss.splice(i, 1); this.treffer(s); }
      }
      if (this.u.length > 40 && !(this.tick = (this.tick | 0) + 1 & 127)) this.u = this.u.filter(u => u.hp > 0);
      this.pruefeEnde();
    }
    // Endgegner: bewacht die Burg, geht auf Truppen los und setzt regelmäßig seine Fähigkeit ein
    bossZug(b, dt) {
      const t = this.t, w = b.d; b.cd -= dt; b.geht = false; if (b.eis > t) return; b.fk -= dt; const weit = (u, r) => Math.hypot(u.x - b.cx, u.y - b.cy) < r, leb = this.u.filter(u => u.hp > 0), nah = leb.filter(u => Math.hypot(u.x - b.hx, u.y - b.hy) < 9.5);
      const an = (x, y) => { b.cx = x; b.cy = y; b.x = x - b.s / 2; b.y = y - b.s / 2; }, treff = (x, y, r, dmg, eis) => { for (const u of leb) if (Math.hypot(u.x - x, u.y - y) < r) { this.schadenU(u, dmg); if (eis) u.eis = Math.max(u.eis, t + eis); } };
      if (b.fk <= 0 && nah.length) {
        let ok = 1; const e = { e: 'bossk', b, art: w.art, x: b.cx, y: b.cy, r: 2.7 };
        if (w.art === 'stampf') { if (nah.some(u => weit(u, 2.7))) treff(b.cx, b.cy, 2.7, b.dmg * .8, 1.4); else ok = 0; }
        else if (w.art === 'eis') { if (nah.some(u => weit(u, 3.4))) { e.r = 3.6; treff(b.cx, b.cy, 3.6, b.dmg * .5, 2.4); } else ok = 0; }
        else if (w.art === 'kuerbis') for (let i = 0; i < 3; i++) { const u = nah[Math.floor(Math.random() * nah.length)]; this.schiesse({ x: b.cx, y: b.cy, h0: 2.2, tx: u.x + (Math.random() - .5) * 1.2, ty: u.y + (Math.random() - .5) * 1.2, v: 5.5, zu: null, dmg: b.dmg * .75, sp: 1.4, luft: 1, boden: 1, bogen: 1, art: 'kuerbis' }); }
        else { let best = nah[0], bn = -1; for (const u of nah) { const n = nah.filter(o => Math.hypot(o.x - u.x, o.y - u.y) < 2.2).length; if (n > bn) { bn = n; best = u; } }
          if (w.art === 'sand') { e.vx = b.cx; e.vy = b.cy; e.x = best.x; e.y = best.y; e.r = 2.2; an(best.x, best.y); treff(b.cx, b.cy, 2.2, b.dmg * 1.1, .8); b.cd = 1; }
          else { e.pl = []; for (let i = 0; i < 3; i++) { const u = i ? nah[Math.floor(Math.random() * nah.length)] : best, f = { x: u.x, y: u.y, r: 1.5, bis: t + 4, dmg: b.dmg * .45 }; this.feuer.push(f); e.pl.push([f.x, f.y]); } } }
        if (ok) { b.fk = w.abk; b.faehig = t; this.ev.push(e); for (const u of nah) if (weit(u, 4) && !u.d.opfer && !u.d.heil) { u.ziel = b; u.weg = null; } return; } b.fk = .5;
      }
      let z = null, bd = 1e9; for (const u of nah) { const d = Math.hypot(u.x - b.cx, u.y - b.cy); if (d < bd) { bd = d; z = u; } }
      const lauf = (x, y) => { const dx = x - b.cx, dy = y - b.cy, d = Math.hypot(dx, dy); if (d < .1) return; const q = Math.min(1, w.v * dt / d); an(b.cx + dx * q, b.cy + dy * q); b.dir = Math.atan2(dx, dy); b.geht = true; };
      if (!z) return lauf(b.hx, b.hy); if (bd > w.r) return lauf(z.x, z.y); b.dir = Math.atan2(z.x - b.cx, z.y - b.cy); if (b.cd > 0) return; b.cd = w.cd; b.schlag = t; this.ev.push({ e: 'bossh', b, x: z.x, y: z.y });
      for (const u of leb) { const d = Math.hypot(u.x - z.x, u.y - z.y); if (u === z || d < 1.1) { this.schadenU(u, b.dmg * (u === z ? 1 : .5)); if (!u.d.opfer && !u.d.heil) { u.ziel = b; u.weg = null; } } }
    }
    treffer(s) {
      if (s.aufB) {
        this.ev.push({ e: 'treffer', x: s.tx, y: s.ty, art: s.art, r: s.sp || 0, hoch: 0 });
        if (s.sp) { for (const b of this.b) if (b.hp > 0 && (b === s.aufB || rectDist(s.tx, s.ty, b) < s.sp)) this.schadenB(b, s.dmg * (b === s.aufB ? 1 : .6) * (s.mauerX && b.t === 'mauer' ? s.mauerX : 1)); }
        else this.schadenB(s.aufB, s.dmg);
      } else {
        this.ev.push({ e: 'treffer', x: s.tx, y: s.ty, art: s.art, r: s.sp || 0, hoch: s.zu && s.zu.luft ? 1 : 0 });
        if (s.sp) { for (const u of this.u) if (u.hp > 0 && (u.luft ? s.luft : s.boden) && Math.hypot(u.x - s.tx, u.y - s.ty) < s.sp) { this.schadenU(u, s.dmg); if (s.slow) u.slow = this.t + s.slow; } }
        else if (s.zu) this.schadenU(s.zu, s.dmg);
      }
    }
    einheit(u, dt) {
      const t = this.t; u.cd -= dt; u.geht = false; if (u.eis > t) return;
      const sp = u.d.v * (u.tf || 1) * (u.slow > t ? .5 : 1) * dt; if (u.regen) u.hp = Math.min(u.max, u.hp + u.max * u.regen * dt); const bo = this.boss; if (bo && bo.hp > 0 && u.ziel !== bo && !u.d.opfer && !u.d.heil && rectDist(u.x, u.y, bo) < u.d.r + 1) { u.ziel = bo; u.weg = null; }
      if (u.d.heil) return this.heile(u, sp);
      if (!u.ziel || u.ziel.hp <= 0) { if (u.warte > 0) { u.warte -= dt; return; } this.waehleZiel(u); if (!u.ziel) return; }
      const z = u.ziel, dz = rectDist(u.x, u.y, z);
      if (dz <= u.d.r) return this.schlage(u, z);
      if (u.luft || z === bo || !u.weg || u.wi >= u.weg.length) { // Luftlinie
        const dx = z.cx - u.x, dy = z.cy - u.y, d = Math.hypot(dx, dy) || 1; u.x += dx / d * sp; u.y += dy / d * sp; u.dir = Math.atan2(dx, dy); u.geht = true; return;
      }
      const c = u.weg[u.wi], o = this.occ[c];
      if (o) { const b = this.b[o - 1]; if (rectDist(u.x, u.y, b) <= Math.max(u.d.r > 2 ? 1.2 : u.d.r, .7)) return this.schlage(u, b); }
      const tx = c % F - M + .5 + u.ox, ty = ((c / F) | 0) - M + .5 + u.oy, dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
      if (d < .15 + sp) u.wi++; if (d > .001) { const q = Math.min(1, sp / d); u.x += dx * q; u.y += dy * q; u.dir = Math.atan2(dx, dy); u.geht = true; }
    }
    heile(u, sp) {
      let best = null, bs = 1e9; for (const o of this.u) if (o.hp > 0 && !o.luft) { const s = Math.hypot(o.x - u.x, o.y - u.y) * .4 + (o.hp / o.max) * 12 - (o.d.p || 4) * .5; if (s < bs) { bs = s; best = o; } }
      if (!best) return; const dx = best.x - u.x, dy = best.y - u.y, d = Math.hypot(dx, dy);
      if (d > u.d.r * .7) { u.x += dx / d * sp; u.y += dy / d * sp; u.geht = true; u.dir = Math.atan2(dx, dy); }
      if (d < u.d.r && u.cd <= 0) { u.cd = 1; u.schlag = this.t; this.ev.push({ e: 'heil', x: best.x, y: best.y, von: u }); for (const o of this.u) if (o.hp > 0 && !o.luft && Math.hypot(o.x - best.x, o.y - best.y) < u.d.sp) o.hp = Math.min(o.max, o.hp + u.heil); }
    }
    schlage(u, b) {
      u.dir = Math.atan2(b.cx - u.x, b.cy - u.y); if (u.cd > 0) return; u.cd = u.d.cd * (u.slow > this.t ? 1.5 : 1); u.schlag = this.t;
      let dmg = u.dmg; if (u.t === 'dieb' && b.res) dmg *= 3; if (u.mb && b.t === 'mauer') dmg *= u.mb;
      const px = Math.max(b.x + .2, Math.min(b.x + b.s - .2, u.x)), py = Math.max(b.y + .2, Math.min(b.y + b.s - .2, u.y));
      if (u.d.opfer) { this.ev.push({ e: 'treffer', x: px, y: py, art: 'bombe', r: u.d.sp, hoch: 0 }); for (const w of this.b) if (w.hp > 0 && rectDist(px, py, w) < u.d.sp) this.schadenB(w, dmg * (w.t === 'mauer' ? 14 : 1)); this.schadenU(u, 1e9); return; }
      if (u.d.r > 1.5 || u.t === 'ballon') this.schiesse({ x: u.x, y: u.y, h0: u.luft ? 2.4 : .7, tx: px, ty: py, v: u.t === 'ballon' ? 1.5 : u.t === 'schuetze' ? 13 : 9, aufB: b, dmg, sp: u.d.sp, art: u.t === 'schuetze' ? 'pfeil' : u.t === 'ballon' ? 'kugel' : 'feuer' });
      else { this.ev.push({ e: 'hieb', x: px, y: py, u }); if (u.d.sp) { for (const w of this.b) if (w.hp > 0 && rectDist(px, py, w) < u.d.sp * (u.glut ? 1.7 : 1)) this.schadenB(w, dmg * (w === b ? 1 : .5 * (u.glut || 1))); } else this.schadenB(b, dmg); }
    }
    verteidige(b, dt) {
      b.cd -= this.kalt && this.kalt.hp > 0 && Math.hypot(this.kalt.x - b.cx, this.kalt.y - b.cy) < 5 ? dt * this.kalt.kalt : dt; if (b.eis > this.t) return; const w = D.turm[b.t];
      const gut = u => { if (!u || u.hp <= 0 || !(u.luft ? w.luft : w.boden)) return false; const d = Math.hypot(u.x - b.cx, u.y - b.cy); return d <= w.r + .3 && d >= (w.rmin || 0); };
      if (!gut(b.ziel)) { b.ziel = null; let bd = 1e9; for (const u of this.u) if (gut(u)) { const d = Math.hypot(u.x - b.cx, u.y - b.cy); if (d < bd) { bd = d; b.ziel = u; } } }
      if (!b.ziel) return; b.dir = Math.atan2(b.ziel.x - b.cx, b.ziel.y - b.cy); if (b.cd > 0) return; b.cd = w.cd; b.schlag = this.t;
      const dmg = D.tdmg(b.t, b.l);
      if (w.kette) { let a = b.ziel, k = dmg; const hit = [], pts = [[b.cx, b.cy, 2.6]]; for (let i = 0; i < w.kette && a; i++) { hit.push(a); pts.push([a.x, a.y, a.luft ? 2.4 : .5]); this.schadenU(a, k); k *= .75; let n = null, nd = 3; for (const u of this.u) if (u.hp > 0 && !hit.includes(u)) { const d = Math.hypot(u.x - a.x, u.y - a.y); if (d < nd) { nd = d; n = u; } } a = n; } this.ev.push({ e: 'kette', pts }); return; }
      this.schiesse({ x: b.cx, y: b.cy, h0: 1.7, tx: b.ziel.x, ty: b.ziel.y, v: w.v, zu: w.bogen ? null : b.ziel, dmg, sp: w.sp, slow: w.slow, luft: w.luft, boden: w.boden, bogen: w.bogen, art: { bogen: 'pfeil', kanone: 'kugel', moerser: 'kugel', frost: 'eis', magie: 'feuer' }[b.t] });
    }
    pruefeEnde() {
      const leben = this.u.some(u => u.hp > 0 && !u.d.heil);
      if (this.wellen) {
        if (this.burgWeg) this.ende = 'verloren';
        else if (this.welle >= this.wellen.length - 1 && !this.q.length && !leben) this.ende = 'gewonnen';
        else if (this.t > 420) this.ende = 'gewonnen';
      } else if (this.kaputt === this.zaehl.length || this.t >= this.zeit || (this.leer && !leben && !this.schuss.length)) this.ende = this.sterne ? 'gewonnen' : 'verloren';
    }
  }
  const pfG = new Float32Array(F * F), pfP = new Int32Array(F * F), DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];

  // ---------- Computer-Insel erzeugen ----------
  function insel(stufe, seed) {
    const r = zufall(seed * 7919 + 13), c = Math.max(1, Math.min(8, Math.floor(stufe))), frac = Math.max(0, stufe - c), out = [], occ = new Uint8Array(N * N);
    const lv = () => Math.max(1, Math.floor(stufe) + (r() < frac ? 1 : 0) - (r() < .25 ? 1 : 0));
    const mx = N / 2 + Math.floor(r() * 5 - 2), my = N / 2 + Math.floor(r() * 5 - 2);
    const frei = (x, y, s, p) => { if (x < 1 || y < 1 || x + s > N - 1 || y + s > N - 1) return false; for (let j = y - p; j < y + s + p; j++) for (let i = x - p; i < x + s + p; i++) if (i >= 0 && j >= 0 && i < N && j < N && occ[j * N + i]) return false; return true; };
    const leg = (t, x, y, l) => { const s = D.geb[t].s; out.push({ t, l: l || lv(), x, y }); for (let j = y; j < y + s; j++) for (let i = x; i < x + s; i++) occ[j * N + i] = 1; };
    const platz = (t, rmin, p) => { const s = D.geb[t].s; let b = null, bd = 1e9; for (let y = 1; y < N - s; y++) for (let x = 1; x < N - s; x++) { const d = Math.max(Math.abs(x + s / 2 - mx), Math.abs(y + s / 2 - my)) + r() * 2.2; if (d >= rmin && d < bd && frei(x, y, s, p)) { bd = d; b = [x, y]; } } if (b) leg(t, b[0], b[1]); return !!b; };
    let mauern = Math.floor(D.geb.mauer.max[c - 1] * (.75 + .25 * r()));
    const ring = (x0, y0, x1, y1) => { const f = []; for (let x = x0; x <= x1; x++) f.push([x, y0], [x, y1]); for (let y = y0 + 1; y < y1; y++) f.push([x0, y], [x1, y]); const tore = f.length > mauern ? 1 : 0; for (const [x, y] of f) { if (mauern <= 0) break; if (x < 0 || y < 0 || x >= N || y >= N || occ[y * N + x]) continue; if (tore && r() < 1 - mauern / f.length * .98) continue; leg('mauer', x, y, Math.max(1, Math.floor(stufe) - (r() < .3 ? 1 : 0))); mauern--; } };
    const box = () => { let a = [99, 99, -1, -1]; for (const b of out) if (b.t !== 'mauer') { const s = D.geb[b.t].s; a = [Math.min(a[0], b.x), Math.min(a[1], b.y), Math.max(a[2], b.x + s - 1), Math.max(a[3], b.y + s - 1)]; } return [a[0] - 1, a[1] - 1, a[2] + 1, a[3] + 1]; };
    leg('burg', mx - 2, my - 2, Math.max(1, Math.round(stufe)));
    const def = []; for (const t in D.turm) { let n = D.geb[t].max[c - 1]; if (frac > .5 && n && r() < .5) n++; if (stufe < 1.35 && t === 'kanone') n = stufe < 1.1 ? 0 : 1; for (let i = 0; i < n; i++) def.push(t); }
    def.sort(() => r() - .5); def.sort((a, b) => 'moerser magie blitz'.includes(b) - 'moerser magie blitz'.includes(a));
    const innen = def.splice(0, Math.floor(def.length * .35)); for (let i = 0; i < Math.ceil(D.geb.lager.max[c - 1] / 2); i++) innen.push('lager');
    for (const t of innen) platz(t, 0, r() < .5 ? 0 : 1);
    ring(...box());
    for (const t of def) platz(t, 0, 1);
    for (let i = 0; i < Math.floor(D.geb.lager.max[c - 1] / 2); i++) platz('lager', 0, 1);
    if (mauern > 30) ring(...box());
    const rest = ['kaserne']; if (c > 1) rest.push('schmiede'); if (c > 2) rest.push('kessel');
    for (let i = 0; i < D.geb.mine.max[c - 1] * .7; i++) rest.push('mine', 'saege'); for (let i = 0; i < D.geb.camp.max[c - 1]; i++) rest.push('camp');
    rest.sort(() => r() - .5); for (const t of rest) platz(t, 0, r() < .4 ? 0 : 1) || platz(t, 0, 0);
    return out;
  }
  const beute = (stufe, f) => ({ g: D.rund(D.L(stufe) * f), h: D.rund(D.L(stufe) * f) });

  // ---------- Überfälle auf das eigene Dorf ----------
  function ueberfall(n, seed = 0) {
    const r = zufall(n * 331 + 7 + seed), st = 1 + (n - 1) / 5, wellen = [], pool = ['schwert', 'schwert', 'schuetze'];
    if (n > 2) pool.push('dieb', 'golem'); if (n > 6) pool.push('bombe', 'golem'); if (n > 10) pool.push('magier', 'golem'); if (n > 15) pool.push('ballon'); if (n > 21) pool.push('heiler', 'magier'); if (n > 27) pool.push('drache');
    for (let w = 0; w < 3; w++) {
      let budget = Math.round((2.5 + n * 1.75) * (.7 + .35 * w)); const liste = [], seiten = 1 + (n > 4) + (n > 12), start = Math.floor(r() * 4);
      while (budget > 0) {
        let t = pool[Math.floor(r() * pool.length)]; if (D.trupp[t].p > budget) t = 'schwert'; budget -= D.trupp[t].p;
        const s = (start + w + Math.floor(r() * seiten)) % 4, a = N / 2 + (r() - .5) * 8, k = [[a, -2.5], [N + 2.5, a], [a, N + 2.5], [-2.5, a]][s];
        liste.push({ t, l: Math.max(1, Math.floor(st + r() * .99 - .3)), x: k[0], y: k[1], dt: liste.length * .35 });
      }
      wellen.push(liste);
    }
    return { wellen, lohn: beute(Math.max(1, Math.min(8.5, st)), .9) };
  }

  // ---------- Dorf sinnvoll anordnen: Burg in die Mitte, Türme rundum verteilt, Mauerringe, Rest außen ----------
  function ordne(geb) {
    const S2 = [12, 9, 16, 6, 19, 3, 22, 0, 25], occ = new Set(), neuB = new Map(), key = (x, y) => x + ',' + y;
    const frei = (x, y, s) => { if (x < 0 || y < 0 || x + s > N || y + s > N) return false; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) if (occ.has(key(x + i, y + j))) return false; return true; };
    const leg = (b, x, y) => { const s = D.geb[b.t].s; neuB.set(b, [x, y]); for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) occ.add(key(x + i, y + j)); };
    const alle = t => geb.filter(b => b.t === t).sort((a, b) => b.l - a.l);
    leg(alle('burg')[0], 12, 12);
    // Mauerringe laufen in den Gassen zwischen den Bauplätzen
    const kreis = r => { const [a, e] = [[11, 15], [8, 18], [5, 21], [2, 24]][r], f = []; for (let i = 0; i <= (e - a) / 2; i++) for (const [x, y] of [[a + i, a], [e - i, a], [a + i, e], [e - i, e], [a, a + i], [a, e - i], [e, a + i], [e, e - i]]) if (!f.some(q => q[0] === x && q[1] === y)) f.push([x, y]); return f; };
    const mauern = alle('mauer'), m = mauern.length, wahl = m >= 192 ? [1, 2, 3] : m >= 168 ? [2, 3, 0] : m >= 144 ? [1, 3, 0] : m >= 120 ? [1, 2, 0] : m >= 104 ? [1, 2] : m >= 80 ? [2, 0] : m >= 56 && m < 64 ? [1, 0] : m >= 64 ? [2] : m >= 40 ? [1] : [0], plan = [];
    for (const r of wahl) plan.push(...kreis(r)); for (const r of [0, 1, 2, 3]) if (!wahl.includes(r)) plan.push(...kreis(r)); const mz = plan.slice(0, m); for (const [x, y] of mz) occ.add(key(x, y));
    // Bauplätze ringweise, immer gegenüberliegend gefüllt
    const plaetze = []; for (const x of S2) for (const y of S2) if (x !== 12 || y !== 12) { const ring = Math.max(S2.indexOf(x) + 1 >> 1, S2.indexOf(y) + 1 >> 1), w = Math.atan2(y + 1 - 13.5, x + 1 - 13.5); plaetze.push({ x, y, ring, w }); }
    const folge = []; for (let r = 1; r < 5; r++) { const l = plaetze.filter(p => p.ring === r).sort((a, b) => a.w - b.w), n = l.length, off = []; let bits = Math.log2(n) | 0; for (let i = 0; i < n * 2; i++) { let v = 0, b = 1 << bits; for (let k = 0; k <= bits; k++) if (i >> k & 1) v += b >> k; const q = Math.floor(v / (2 << bits) * n); if (!off.includes(q)) off.push(q); } for (let i = 0; i < n; i++) if (!off.includes(i)) off.push(i); for (const i of off) folge.push(l[i]); }
    const setz = b => { const s = D.geb[b.t].s; if (s === 2) for (const p of folge) if (frei(p.x, p.y, 2)) return leg(b, p.x, p.y); let best = null, bd = 1e9; for (let y = 0; y <= N - s; y++) for (let x = 0; x <= N - s; x++) if (frei(x, y, s)) { const d = Math.hypot(x + s / 2 - 13.5, y + s / 2 - 13.5) + (s === 3 && frei(x - 1, y - 1, 5) ? -2 : 0); if (d < bd) { bd = d; best = [x, y]; } } if (best) leg(b, best[0], best[1]); };
    const tuerme = ['moerser', 'blitz', 'magie', 'bogen', 'frost', 'kanone'].map(alle), reihe = []; for (const l of tuerme) reihe.push(...l);
    for (const t of ['lager', 'kessel', 'schmiede', 'kaserne', 'mine', 'saege']) reihe.push(...alle(t));
    for (const b of reihe) setz(b); for (const b of alle('camp')) setz(b);
    // Deko: außerhalb bleibt sie stehen, in der Mitte rückt sie an freie Plätze
    let a0 = 99, a1 = -1; for (const [b, [x, y]] of neuB) { a0 = Math.min(a0, x, y); a1 = Math.max(a1, x + D.geb[b.t].s - 1, y + D.geb[b.t].s - 1); } const drin = (x, y) => x >= a0 - 1 && y >= a0 - 1 && x <= a1 + 1 && y <= a1 + 1, dek = geb.filter(b => D.geb[b.t].deko), rest = [];
    for (const b of dek) if (b.t !== 'weg' && !drin(b.x, b.y) && frei(b.x, b.y, D.geb[b.t].s)) leg(b, b.x, b.y); else rest.push(b);
    for (const b of rest.filter(b => D.geb[b.t].s > 1)) setz(b);
    const gassen = [], aussen = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!occ.has(key(x, y))) { const d = Math.max(Math.abs(x - 13), Math.abs(y - 13)); (drin(x, y) ? gassen : aussen).push([x, y, d + Math.abs(Math.min(Math.abs(x - 13), Math.abs(y - 13))) * .02]); }
    gassen.sort((a, b) => a[2] - b[2]); const r = zufall(5); aussen.forEach(q => q[2] += r() * 5); aussen.sort((a, b) => a[2] - b[2]);
    const nimm = (l, b) => { while (l.length) { const [x, y] = l.shift(); if (frei(x, y, 1)) { leg(b, x, y); return true; } } return false; };
    for (const b of rest.filter(b => b.t === 'weg')) nimm(gassen, b) || nimm(aussen, b);
    for (const b of rest.filter(b => D.geb[b.t].s === 1 && b.t !== 'weg')) { const zuerst = b.t === 'baum' || b.t === 'tanne' ? [aussen, gassen] : [gassen, aussen]; nimm(zuerst[0], b) || nimm(zuerst[1], b); }
    mauern.forEach((b, i) => { if (mz[i]) neuB.set(b, mz[i]); });
    if (neuB.size !== geb.length) return null; return neuB;
  }

  // Überfall ohne Bild durchrechnen (während du nicht da warst)
  function rechne(geb, n, seed) { const K = new Kampf({ geb, wellen: ueberfall(n, seed).wellen }); let i = 0; while (!K.ende && i++ < 13000) { K.step(1 / 30); K.ev.length = 0; } return K.ende === 'gewonnen'; }

  // ---------- Tower Defense ----------
  const TDG = { // Gegner: Leben, Tempo, Münzen
    schwert: { hp: 46, v: 1.25, m: 6 }, dieb: { hp: 30, v: 2.3, m: 6 }, golem: { hp: 190, v: .8, m: 16 }, magier: { hp: 85, v: 1.15, m: 10 },
    ballon: { hp: 80, v: 1.1, m: 12, luft: 1 }, held: { hp: 800, v: .8, m: 90, boss: 1 }, drache: { hp: 900, v: .85, m: 120, luft: 1, boss: 1 }
  };
  class TD {
    constructor(karte, stufen, endlos) {
      this.k = D.td[karte]; this.nr = karte; this.st = stufen; this.endlos = endlos; this.t = 0; this.ev = []; this.g = []; this.tu = []; this.schuss = []; this.q = []; this.id = 1;
      this.muenz = 160 + karte * 8; this.leben = 20; this.welle = 0; this.laeuft = false; this.ende = null;
      const w = this.k.w.map(p => [p[0] + .5, p[1] + .5]); this.seg = []; let sum = 0; this.wegF = new Set();
      for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i], len = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); this.seg.push({ a, b, len, von: sum }); sum += len; const n = len; for (let j = 0; j <= n; j++) this.wegF.add(Math.floor(a[0] + (b[0] - a[0]) * j / n) + ',' + Math.floor(a[1] + (b[1] - a[1]) * j / n)); }
      this.len = sum;
    }
    pos(d) { let s = this.seg[this.seg.length - 1]; for (const q of this.seg) if (d < q.von + q.len) { s = q; break; } const f = Math.min(1, (d - s.von) / s.len); return [s.a[0] + (s.b[0] - s.a[0]) * f, s.a[1] + (s.b[1] - s.a[1]) * f, Math.atan2(s.b[0] - s.a[0], s.b[1] - s.a[1])]; }
    frei(x, y) { return x >= 0 && y >= 0 && x < D.TDW && y < D.TDH && !this.wegF.has(x + ',' + y) && !this.tu.some(t => t.x === x && t.y === y); }
    baue(t, x, y) { const k = D.tdKosten[t]; if (this.muenz < k || !this.frei(x, y)) return null; this.muenz -= k; const o = { t, x, y, cx: x + .5, cy: y + .5, l: 1, cd: 0, wert: k, ziel: null, dir: 0 }; this.tu.push(o); this.ev.push({ e: 'tneu', o }); return o; }
    upKosten(o) { return o.l >= 4 ? 0 : Math.round(D.tdKosten[o.t] * (.5 + o.l * .45)); }
    up(o) { const k = this.upKosten(o); if (!k || this.muenz < k) return false; this.muenz -= k; o.wert += k; o.l++; this.ev.push({ e: 'tup', o }); return true; }
    verkaufe(o) { this.muenz += Math.round(o.wert * .7); this.tu.splice(this.tu.indexOf(o), 1); this.ev.push({ e: 'tweg', o }); }
    werte(o) { const w = D.turm[o.t], vs = this.st[o.t] || 1; return { r: Math.min(5, w.r * .5) + (o.l - 1) * .3 + (o.t === 'moerser' ? .8 : 0), rmin: o.t === 'moerser' ? 1 : 0, dmg: w.dmg * Math.pow(1.62, o.l - 1) * (1 + .13 * (vs - 1)), cd: w.cd * (o.t === 'moerser' ? .65 : 1), sp: w.sp, slow: w.slow, luft: w.luft, boden: w.boden, kette: w.kette, v: w.v }; }
    vorschau(w) { // Zusammensetzung einer Welle
      const r = zufall(w * 97 + this.nr * 1009), l = []; const n = 6 + Math.floor(w * 1.1);
      if (w % 5 === 0) { l.push([w % 10 === 0 ? 'drache' : 'held', 1 + Math.floor(w / 20)]); l.push(['schwert', Math.floor(n * .7)]); }
      else { const m = ['schwert', 'dieb', 'golem', 'ballon', 'magier'].filter((t, i) => w >= [1, 2, 3, 4, 7][i]); const a = w === 1 ? 'schwert' : w < 5 ? m[m.length - 1] : m[Math.floor(r() * m.length)]; const f = { schwert: 1, dieb: 1.2, golem: .45, ballon: .7, magier: .8 }; l.push([a, Math.max(2, Math.round(n * f[a]))]); if (w > 5) { const b = m[Math.floor(r() * m.length)]; if (b !== a) l.push([b, Math.max(2, Math.round(n * f[b] * .5))]); } }
      return l;
    }
    starte() {
      if (this.laeuft || this.ende) return; this.welle++; this.laeuft = true; let dt = .3; const f = Math.pow(1.165, this.welle - 1) * this.k.f * (this.welle > 12 ? Math.pow(1.05, this.welle - 12) : 1);
      for (const [t, n] of this.vorschau(this.welle)) for (let i = 0; i < n; i++) { this.q.push({ t, at: this.t + dt, f }); dt += t === 'dieb' ? .45 : t === 'golem' ? 1.3 : .8; }
      this.ev.push({ e: 'welle', n: this.welle });
    }
    tot(e) { e.hp = 0; this.muenz += e.d.m; this.ev.push({ e: 'gweg', g: e }); }
    schaden(e, dmg) { if (e.hp <= 0) return; e.hp -= dmg; e.getroffen = this.t; if (e.hp <= 0) this.tot(e); }
    step(dt) {
      if (this.ende) return; this.t += dt; const t = this.t;
      while (this.q.length && this.q[0].at <= t) { const q = this.q.shift(), d = TDG[q.t], hp = d.hp * q.f; const e = { id: this.id++, t: q.t, d, hp, max: hp, weg: 0, slow: 0, eis: 0, x: 0, y: 0, dir: 0, luft: !!d.luft, off: (Math.random() - .5) * .35, geht: true }; [e.x, e.y] = this.pos(0); this.g.push(e); this.ev.push({ e: 'gneu', g: e }); }
      for (const e of this.g) if (e.hp > 0) {
        if (e.eis > t) continue; e.weg += e.d.v * (e.slow > t ? .55 : 1) * dt; const [x, y, r] = this.pos(e.weg); e.x = x + Math.cos(r) * e.off; e.y = y - Math.sin(r) * e.off; e.dir = r;
        if (e.weg >= this.len) { e.hp = 0; this.leben = Math.max(0, this.leben - (e.d.boss ? 5 : 1)); this.ev.push({ e: 'durch', g: e }); if (this.leben <= 0) { this.ende = 'verloren'; return; } }
      }
      this.g = this.g.filter(e => e.hp > 0);
      for (const o of this.tu) {
        o.cd -= dt; if (o.cd > 0) continue; const w = this.werte(o); let z = null, bw = -1;
        for (const e of this.g) if (e.hp > 0 && (e.luft ? w.luft : w.boden)) { const d = Math.hypot(e.x - o.cx, e.y - o.cy); if (d <= w.r && d >= w.rmin && e.weg + (w.slow && e.slow > t ? -50 : 0) > bw - (w.slow ? 100 : 0)) { bw = e.weg + (w.slow && e.slow > t ? -50 : 0); z = e; } }
        if (!z) continue; o.cd = w.cd; o.schlag = t; o.dir = Math.atan2(z.x - o.cx, z.y - o.cy);
        if (w.kette) { let a = z, k = w.dmg; const hit = [], pts = [[o.cx, o.cy, 1.9]]; for (let i = 0; i < w.kette && a; i++) { hit.push(a); pts.push([a.x, a.y, a.luft ? 1.6 : .4]); this.schaden(a, k); k *= .75; let n = null, nd = 2.2; for (const u of this.g) if (u.hp > 0 && !hit.includes(u)) { const d = Math.hypot(u.x - a.x, u.y - a.y); if (d < nd) { nd = d; n = u; } } a = n; } this.ev.push({ e: 'kette', pts }); continue; }
        const moe = o.t === 'moerser'; let tx = z.x, ty = z.y; if (moe) { const p = this.pos(Math.min(this.len, z.weg + z.d.v * .7)); tx = p[0]; ty = p[1]; }
        const s = { x: o.cx, y: o.cy, h0: 1.2, tx, ty, zu: moe ? null : z, dmg: w.dmg, sp: w.sp && w.sp * .85, slow: w.slow, luft: w.luft, boden: w.boden, bogen: moe, t0: t, T: moe ? .8 : Math.max(.05, Math.hypot(tx - o.cx, ty - o.cy) / w.v), art: { bogen: 'pfeil', kanone: 'kugel', moerser: 'kugel', frost: 'eis', magie: 'feuer' }[o.t] };
        this.schuss.push(s); this.ev.push({ e: 'schuss', s });
      }
      for (let i = this.schuss.length - 1; i >= 0; i--) {
        const s = this.schuss[i]; if (s.zu && s.zu.hp > 0) { s.tx = s.zu.x; s.ty = s.zu.y; } if (t - s.t0 < s.T) continue; this.schuss.splice(i, 1);
        this.ev.push({ e: 'treffer', x: s.tx, y: s.ty, art: s.art, r: s.sp || 0, hoch: s.zu && s.zu.luft ? 1 : 0 });
        if (s.sp) { for (const e of this.g) if (e.hp > 0 && (e.luft ? s.luft : s.boden) && Math.hypot(e.x - s.tx, e.y - s.ty) < s.sp) { this.schaden(e, s.dmg); if (s.slow) e.slow = t + s.slow; } } else if (s.zu) this.schaden(s.zu, s.dmg);
      }
      if (this.laeuft && !this.q.length && !this.g.some(e => e.hp > 0)) {
        this.laeuft = false; this.muenz += 20 + this.welle * 4; this.ev.push({ e: 'wfertig', n: this.welle }); if (!this.endlos && this.welle >= D.TDWELLEN) this.ende = 'gewonnen';
      }
    }
    get sterne() { return this.ende !== 'gewonnen' ? 0 : this.leben >= 18 ? 3 : this.leben >= 10 ? 2 : 1; }
  }
  Object.assign(g, { Kampf, TD, insel, beute, ueberfall, ordne, rechne, zufall, KM: M, rectDist });
})(globalThis);
