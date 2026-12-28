// Wolkenburg – alle Spielwerte an einem Ort. Zahlen hier ändern = Balance ändern.
(function (g) {
  const N = 28;                                   // Baufläche in Feldern
  const L = l => 400 * Math.pow(1.9, l - 1);      // "eine Angriffsbeute" auf Stufe l
  const rund = n => { if (n <= 0) return 0; const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1)); return Math.round(n / p) * p; };

  // s: Größe, hp: Leben, g/h: Kostenfaktor Gold/Holz, max: Anzahl je Burgstufe 1..8
  const geb = {
    burg:     { n: 'Burg', s: 3, hp: 1300, g: 1.8, h: 1.8, max: [1,1,1,1,1,1,1,1], d: 'Das Herz deiner Insel. Jede Stufe schaltet neue Gebäude und mehr Platz frei.' },
    mine:     { n: 'Goldmine', s: 2, hp: 380, g: 0, h: .35, max: [2,3,3,4,5,6,6,7], res: 'g', d: 'Fördert laufend Gold, auch wenn du nicht spielst.' },
    saege:    { n: 'Sägewerk', s: 2, hp: 380, g: .35, h: 0, max: [2,3,3,4,5,6,6,7], res: 'h', d: 'Liefert laufend Holz, auch wenn du nicht spielst.' },
    lager:    { n: 'Lagerhaus', s: 2, hp: 550, g: 0, h: .5, max: [1,1,2,2,3,3,4,4], res: 'gh', d: 'Mehr Platz für Gold und Holz.' },
    kaserne:  { n: 'Kaserne', s: 2, hp: 500, g: 0, h: .7, max: [1,1,1,1,1,1,1,1], d: 'Jede Stufe schaltet eine neue Truppe frei.' },
    camp:     { n: 'Feldlager', s: 3, hp: 450, g: 0, h: .7, max: [1,1,2,2,3,3,4,4], d: 'Mehr Plätze für deine Armee.' },
    schmiede: { n: 'Schmiede', s: 2, hp: 480, g: .6, h: .3, max: [0,1,1,1,1,1,1,1], d: 'Hier machst du deine Truppen stärker.' },
    kessel:   { n: 'Zauberkessel', s: 2, hp: 420, g: .8, h: .2, max: [0,0,1,1,1,1,1,1], d: 'Gibt dir Zauber für Angriff und Verteidigung.' },
    bogen:    { n: 'Bogenturm', s: 2, hp: 440, g: .5, h: .15, max: [1,2,3,4,5,6,7,8], def: 1, d: 'Schnell, trifft Boden und Luft.' },
    kanone:   { n: 'Kanone', s: 2, hp: 500, g: .55, h: .1, max: [1,2,2,3,4,5,6,7], def: 1, d: 'Viel Wucht, aber nur gegen Bodentruppen.' },
    moerser:  { n: 'Mörser', s: 2, hp: 400, g: .7, h: .2, max: [0,0,1,1,2,3,3,4], def: 1, d: 'Trifft ganze Gruppen auf große Entfernung. Nur Boden.' },
    frost:    { n: 'Frostturm', s: 2, hp: 420, g: .7, h: .1, max: [0,0,0,1,1,2,2,3], def: 1, d: 'Verlangsamt alle Gegner in der Nähe des Treffers.' },
    magie:    { n: 'Magierturm', s: 2, hp: 440, g: .8, h: .1, max: [0,0,0,1,2,2,3,4], def: 1, d: 'Feuerbälle mit Flächenschaden, Boden und Luft.' },
    blitz:    { n: 'Blitzturm', s: 2, hp: 480, g: 1.1, h: .1, max: [0,0,0,0,0,1,2,3], def: 1, d: 'Blitze springen auf bis zu vier Gegner über.' },
    mauer:    { n: 'Mauer', s: 1, hp: 330, g: 0, h: .03, max: [25,45,65,90,115,140,170,200], d: 'Hält Angreifer auf. Zum Bauen einfach über die Felder wischen.' },
    weg:      { n: 'Weg', s: 1, deko: 1, fg: 5, max: [150,150,150,150,150,150,150,150], d: 'Pflasterweg zum Verschönern.' },
    baum:     { n: 'Apfelbaum', s: 1, deko: 1, fg: 30, max: [60,60,60,60,60,60,60,60], d: 'Einfach schön.' },
    tanne:    { n: 'Tanne', s: 1, deko: 1, fg: 30, max: [60,60,60,60,60,60,60,60], d: 'Einfach schön.' },
    blumen:   { n: 'Blumenbeet', s: 1, deko: 1, fg: 25, max: [60,60,60,60,60,60,60,60], d: 'Bunt und fröhlich.' },
    laterne:  { n: 'Laterne', s: 1, deko: 1, fg: 60, max: [30,30,30,30,30,30,30,30], d: 'Warmes Licht für deine Wege.' },
    brunnen:  { n: 'Brunnen', s: 2, deko: 1, fg: 600, max: [2,2,3,3,4,4,5,5], d: 'Der Treffpunkt im Dorf.' },
    teich:    { n: 'Teich', s: 2, deko: 1, fg: 900, max: [2,2,3,3,4,4,5,5], d: 'Mit Seerosen.' },
    muehle:   { n: 'Windmühle', s: 2, deko: 1, fg: 4000, max: [0,1,1,2,2,2,3,3], d: 'Dreht sich im Wolkenwind.' }
  };
  const turm = {
    bogen:   { r: 6.5, dmg: 11, cd: .75, v: 14, luft: 1, boden: 1 },
    kanone:  { r: 6, dmg: 22, cd: 1, v: 12, boden: 1 },
    moerser: { r: 9, rmin: 2.5, dmg: 34, cd: 4, v: 5.5, boden: 1, sp: 1.5, bogen: 1 },
    frost:   { r: 5.5, dmg: 5, cd: 1.5, v: 9, luft: 1, boden: 1, sp: 1.3, slow: 2 },
    magie:   { r: 5.5, dmg: 17, cd: 1.3, v: 9, luft: 1, boden: 1, sp: 1.1 },
    blitz:   { r: 6.5, dmg: 58, cd: 2.6, v: 99, luft: 1, boden: 1, kette: 4 }
  };
  // p: Plätze, k: Kaserne-Stufe, ziel: bevorzugtes Ziel
  const trupp = {
    schwert: { n: 'Schwertkämpfer', p: 1, k: 1, hp: 62, dmg: 12, cd: 1, r: .7, v: 2.2, frei: 1, d: 'Kostet nichts. Greift an, was am nächsten steht.' },
    schuetze:{ n: 'Bogenschützin', p: 1, k: 1, hp: 30, dmg: 10, cd: 1, r: 3.6, v: 2.3, d: 'Schießt über Mauern hinweg, hält aber wenig aus.' },
    golem:   { n: 'Steingolem', p: 5, k: 2, hp: 460, dmg: 26, cd: 1.8, r: .8, v: 1.5, ziel: 'def', d: 'Dicker Brocken. Läuft direkt auf Türme zu.' },
    dieb:    { n: 'Dieb', p: 1, k: 2, hp: 42, dmg: 13, cd: .9, r: .7, v: 3.8, ziel: 'res', d: 'Flink. Macht dreifachen Schaden an Minen und Lagern.' },
    bombe:   { n: 'Sprengkobold', p: 2, k: 3, hp: 45, dmg: 32, cd: 1, r: .8, v: 3, ziel: 'mauer', sp: 1.6, opfer: 1, d: 'Sprengt Löcher in Mauern und geht dabei drauf.' },
    magier:  { n: 'Magier', p: 4, k: 4, hp: 105, dmg: 38, cd: 1.4, r: 3.2, v: 2, sp: 1, d: 'Feuerbälle mit Flächenschaden.' },
    ballon:  { n: 'Bombenballon', p: 5, k: 5, hp: 210, dmg: 95, cd: 2.6, r: .6, v: 1.5, ziel: 'def', luft: 1, sp: 1.2, d: 'Fliegt über Mauern und wirft Bomben auf Türme.' },
    heiler:  { n: 'Heilfee', p: 7, k: 6, hp: 260, dmg: 0, heil: 26, cd: 1, r: 3, v: 2, luft: 1, sp: 1.8, d: 'Heilt Bodentruppen im Kampf.' },
    drache:  { n: 'Drache', p: 14, k: 7, hp: 950, dmg: 95, cd: 1.3, r: 2.4, v: 1.9, luft: 1, sp: 1.1, d: 'Fliegt und spuckt Feuer. Teuer, aber eine Wucht.' },
    held:    { n: 'Heldin Runa', p: 0, k: 0, burg: 4, hp: 800, dmg: 55, cd: .9, r: .9, v: 2.4, sp: .8, held: 1, d: 'Ab Burgstufe 4. Kämpft kostenlos mit und steht nach jedem Kampf wieder auf.' }
  };
  const zauber = {
    blitz: { n: 'Blitzschlag', r: 2.2, dmg: 170 },
    heil:  { n: 'Heilregen', r: 3.2, dauer: 7, pro: 26 },
    frost: { n: 'Eiszeit', r: 3.4, dauer: 5 }
  };
  const W = { hp: 1.24, dmg: 1.2, thp: 1.23, tdmg: 1.23 };   // Wachstum je Stufe

  const D = {
    N, L, rund, geb, turm, trupp, zauber, W, MAXB: 8,
    kosten(t, l) { const b = geb[t]; if (b.fg) return { g: b.fg, h: 0 }; const x = L(l); return { g: rund(b.g * x), h: rund(b.h * x) }; },
    hp(t, l) { return Math.round((geb[t].hp || 50) * Math.pow(W.hp, l - 1)); },
    tdmg(t, l) { return turm[t].dmg * Math.pow(W.dmg, l - 1); },
    truppKosten(t, l) { const x = trupp[t]; return x.frei || x.held ? 0 : Math.max(1, Math.round(x.p * 4 * Math.pow(1.6, l - 1))); },
    schmiedeKosten(t, l) { return { g: rund(.75 * L(l)), h: 0 }; },
    rate(l) { return 10 * Math.pow(1.5, l - 1); },           // pro Minute
    mineCap(l) { return Math.round(D.rate(l) * 60); },
    lagerPlatz(l) { return rund(1.6 * L(l)); },
    burgPlatz(l) { return rund(3 * L(l)); },
    campPlatz(l) { return 10 + 2 * (l - 1); },
    zauberZahl(l) { return l < 1 ? 0 : 1 + (l >= 4) + (l >= 7); },
    // Kampagne
    KAMP: 40,
    kampStufe(i) { return 1 + i * 7.6 / 39; },
    biom(i) { return ['wiese', 'herbst', 'wueste', 'schnee', 'vulkan'][Math.min(4, Math.floor(i / 8))]; },
    inselName(i) {
      const a = ['Moos', 'Krähen', 'Kessel', 'Rost', 'Nebel', 'Dornen', 'Gold', 'Sturm', 'Eber', 'Raben', 'Honig', 'Pilz', 'Donner', 'Wurzel', 'Silber', 'Asche', 'Glut', 'Frost', 'Wolfs', 'Drachen'];
      const b = ['nest', 'fels', 'horst', 'hain', 'bruch', 'zahn', 'wacht'];
      return a[(i * 7 + 3) % a.length] + b[(i * 3 + 1) % b.length];
    }
  };

  // Tower-Defense-Karten: Wegpunkte auf einem 12 x 16 Feld
  D.TDW = 12; D.TDH = 16;
  D.td = [
    { n: 'Wiesenpfad', f: 1, biom: 'wiese', w: [[2,-1],[2,3],[9,3],[9,8],[2,8],[2,12],[8,12],[8,16]] },
    { n: 'Doppelschleife', f: 1.2, biom: 'wiese', w: [[10,-1],[10,4],[5,4],[5,2],[1,2],[1,8],[8,8],[8,13],[3,13],[3,16]] },
    { n: 'Herbstwald', f: 1.4, biom: 'herbst', w: [[6,-1],[6,3],[1,3],[1,7],[10,7],[10,11],[4,11],[4,14],[9,14],[9,16]] },
    { n: 'Kurzer Pass', f: 1.2, biom: 'herbst', w: [[1,-1],[1,6],[6,6],[6,3],[10,3],[10,12],[2,12],[2,16]] },
    { n: 'Oasenweg', f: 1.65, biom: 'wueste', w: [[-1,2],[9,2],[9,6],[2,6],[2,10],[9,10],[9,14],[5,14],[5,16]] },
    { n: 'Eisschlucht', f: 1.85, biom: 'schnee', w: [[3,-1],[3,5],[8,5],[8,1],[11,1],[11,9],[1,9],[1,13],[7,13],[7,16]] },
    { n: 'Frostspirale', f: 2.6, biom: 'schnee', w: [[0,-1],[0,14],[11,14],[11,2],[3,2],[3,11],[8,11],[8,5],[6,5]] },
    { n: 'Drachenschlund', f: 1.9, biom: 'vulkan', w: [[6,-1],[6,5],[2,5],[2,9],[9,9],[9,12],[5,12],[5,16]] }
  ];
  D.tdKosten = { bogen: 50, kanone: 65, frost: 70, moerser: 100, magie: 110, blitz: 160 };
  D.tdFrei = { bogen: 1, kanone: 1, frost: 2, moerser: 3, magie: 4, blitz: 6 };   // Burgstufe
  D.TDWELLEN = 12;
  // Endgegner: je Inselwelt einer, immer auf der achten Insel. abk = Sekunden zwischen den Fähigkeiten
  D.boss = [
    { n: 'Borka', t: 'Waldtroll', hp: 1050, dmg: 28, v: 1.5, r: 1.5, cd: 1.7, abk: 7, art: 'stampf', d: 'Stampft auf den Boden und betäubt alle, die nah bei ihm stehen.', tipp: 'Verteile deine Truppen und lass Bogenschützinnen auf Abstand schießen.' },
    { n: 'Kürbold', t: 'Kürbiskönig', hp: 1350, dmg: 30, v: 1.4, r: 1.6, cd: 1.6, abk: 6, art: 'kuerbis', d: 'Schleudert explodierende Kürbisse auf deine Truppen, auch weit weg.', tipp: 'Schick zuerst Golems vor. Die halten die Kürbisse aus.' },
    { n: 'Sirrak', t: 'Sandwurm', hp: 1400, dmg: 32, v: 1.1, r: 1.8, cd: 1.7, abk: 8, art: 'sand', d: 'Gräbt sich ein und bricht mitten unter der größten Gruppe hervor.', tipp: 'Setz deine Truppen an mehreren Stellen ab statt auf einem Haufen.' },
    { n: 'Frostur', t: 'Eisriese', hp: 1500, dmg: 34, v: 1.3, r: 1.7, cd: 1.9, abk: 8, art: 'eis', d: 'Friert mit seinem Atem alle Truppen in der Nähe ein.', tipp: 'Heb dir Truppen für die zweite Welle auf und nutze Heilregen.' },
    { n: 'Ignaros', t: 'Vulkandrache', hp: 1800, dmg: 36, v: 1.8, r: 2.2, cd: 1.7, abk: 7, art: 'feuer', luft: 1, d: 'Fliegt und setzt den Boden unter deinen Truppen in Brand.', tipp: 'Eiszeit hält ihn in der Luft fest. Dann schlag mit allem zu.' }
  ];
  D.bossHp = (w, st) => Math.round(D.boss[w].hp * Math.pow(1.24, st - 1)); D.bossDmg = (w, st) => D.boss[w].dmg * Math.pow(1.2, st - 1);
  // Ausrüstung für Runa: Welt × Platz (0 Waffe, 1 Rüstung, 2 Talisman), Stufe 1–10
  D.ITMAX = 10; D.PLATZ = ['Waffe', 'Rüstung', 'Talisman'];
  D.item = [['Wurzelhammer', 'Rindenpanzer', 'Kleeblatt'], ['Erntesichel', 'Kürbisharnisch', 'Irrlicht'], ['Sandsäbel', 'Skarabäuspanzer', 'Stundenglas'], ['Frostaxt', 'Gletscherplatte', 'Eiskristall'], ['Glutschwert', 'Drachenschuppen', 'Lavaherz']];
  D.itemWert = (w, p, l) => p < 2 ? [15, 25, 35, 45, 60][w] + (l - 1) * [3, 4, 5, 6, 8][w] : [1 + l * .2, 20 + l * 3, 100 + l * 20, 25 + l * 2, 40 + l * 6][w];
  D.itemText = (w, p, l) => { const v = String(Math.round(D.itemWert(w, p, l) * 10) / 10).replace('.', ','); return p === 0 ? `+${v} % Schaden` : p === 1 ? `+${v} % Leben` : [`Heilt sich um ${v} % pro Sekunde`, `Läuft ${v} % schneller`, `+${v} % Schaden an Mauern`, `Türme in ihrer Nähe schießen ${v} % langsamer`, `Trifft im Umkreis, dort +${v} % Schaden`][w]; };
  g.D = D;
})(globalThis);
