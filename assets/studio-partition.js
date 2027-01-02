/* La partition du studio : des notes (pas, durée, hauteur) vers de la vraie notation, en SVG. */
const Partition = (() => {
  const S = 8, T = 12;                 // interligne ; pas par temps
  const options = { noms: false, couleurs: null };   // aides du mode facile et de l'impression
  const MARGE = 20, FIN = 8;           // espace avant et après les notes d'une mesure
  const TETES = { ronde: '\uE0A2', blanche: '\uE0A3', noire: '\uE0A4', croix: '\uE0A9', losange: '\uE0DB', balai: '\uE0CF' };
  const ALT = { '-1': '\uE260', 0: '\uE261', 1: '\uE262' };
  const VALEURS = { 48: [0, 0], 36: [1, 1], 24: [1, 0], 18: [2, 1], 12: [2, 0], 9: [3, 1], 6: [3, 0], 3: [4, 0] };
  const NUANCES = [[.25, '\uE52B'], [.4, '\uE520'], [.6, '\uE52D'], [.8, '\uE522'], [1, '\uE52F']];
  /* dec : ces instruments s'écrivent une octave au-dessus de ce qu'on entend (le petit 8 sous la clé) */
  const PORTEES = {
    piano: [{ cle: 'sol', bas: 30, min: 60 }, { cle: 'fa', bas: 18, max: 59 }],
    contrebasse: [{ cle: 'fa8', bas: 18, dec: 12 }],
    guitare: [{ cle: 'sol8', bas: 30, dec: 12 }],
    saxophone: [{ cle: 'sol8', bas: 30, dec: 12 }],
    trompette: [{ cle: 'sol', bas: 30 }],
    vibraphone: [{ cle: 'sol', bas: 30 }],
    batterie: [{ cle: 'perc', bas: 30, fixe: true }]
  };
  const CLES = { sol: ['\uE050', 2], sol8: ['\uE052', 2], fa: ['\uE062', 6], fa8: ['\uE064', 6], perc: ['\uE069', 4] };
  const FUTS = { grosse: [31], claire: [35], rim: [35, 'croix'], tom1: [37], tom2: [33], charley: [39, 'croix'], ouvert: [39, 'croix', 'o'], pied: [29, 'croix'], ride: [38, 'croix'], dome: [38, 'losange'], crash: [40, 'croix'], balai: [35, 'balai'] };
  const DIESES = [38, 35, 39, 36, 33, 37, 34], BEMOLS = [34, 37, 33, 36, 32, 35, 31];
  const LETTRES = [0, 2, 4, 5, 7, 9, 11];
  const HAUT = { simple: 104, double: 184 };

  /* ---------- orthographe des notes ---------- */
  function armure(k) {
    const a = {};
    for (let i = 0; i < Math.abs(k); i++) a[(k > 0 ? DIESES : BEMOLS)[i] % 7] = Math.sign(k);
    return a;
  }
  function epeler(midi, k) {
    const pc = (midi % 12 + 12) % 12, arm = armure(k);
    let l = LETTRES.findIndex((n, i) => (n + (arm[i] || 0) + 12) % 12 === pc), alt;
    if (l >= 0) alt = arm[l] || 0;
    else {
      const nat = LETTRES.indexOf(pc);
      if (nat >= 0) [l, alt] = [nat, 0];
      else {
        const diese = k > 0 || (k === 0 && (pc === 1 || pc === 6));
        l = LETTRES.indexOf(diese ? pc - 1 : pc + 1);
        alt = diese ? 1 : -1;
      }
    }
    return { d: Math.round((midi - alt - LETTRES[l]) / 12 - 1) * 7 + l, alt };
  }
  const NOMS = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  const nommer = (midi, k = 0, octave = true) => { const e = epeler(midi, k); return NOMS[(e.d % 7 + 7) % 7] + ({ '-1': '♭', 1: '♯' }[e.alt] || '') + (octave ? Math.floor(e.d / 7) - 1 : ''); };

  const accord = (x, k = 0) => nommer(60 + x.f, k, false) + Groupe.QUALITES[x.q].signe;

  /* ---------- rythme ---------- */
  function decouper(a, b, deb, tri, silence) {
    const o = [];
    while (a < b) {
      const r = a - deb, bt = Math.floor(r / T);
      if (tri.has(bt)) {
        const l = Math.min(b, deb + (bt + 1) * T) - a;
        o.push(l === T ? { t: a, d: T, v: 2 } : l % 4 ? { t: a, d: l, v: 3 } : { t: a, d: l, v: l === 8 ? 2 : 3, tri: true });
        a += l;
        continue;
      }
      let lim = b;
      for (let k = bt + 1; deb + k * T < b; k++) if (tri.has(k)) { lim = deb + k * T; break; }
      const d = [48, 36, 24, 18, 12, 9, 6, 3].find(x => a + x <= lim && (silence
        ? x === 24 ? r % 24 === 0 : x === 12 ? r % 12 === 0 : x === 6 ? r % 6 === 0 : x === 3
        : x === 48 ? r === 0 : x === 12 || x === 6 ? r % 6 === 0 : x === 3 || r % 12 === 0)) || Math.min(3, lim - a);
      o.push({ t: a, d, v: (VALEURS[d] || [4, 0])[0], pt: (VALEURS[d] || [4, 0])[1] });
      a += d;
    }
    return o;
  }
  /* regroupe les notes d'une portée en accords, avec leur durée écrite */
  function accords(notes, portee, batterie) {
    const g = new Map();
    notes.forEach((n, i) => {
      if (!batterie && ((portee.min && n.p < portee.min) || (portee.max && n.p > portee.max))) return;
      if (!g.has(n.t)) g.set(n.t, { t: n.t, d: 0, n: [] });
      const a = g.get(n.t);
      a.n.push({ ...n, i });
      a.d = Math.max(a.d, n.d);
    });
    const l = [...g.values()].sort((a, b) => a.t - b.t);
    l.forEach((a, i) => {
      const suite = l[i + 1]?.t ?? Infinity;
      /* un coup de batterie occupe la place jusqu'au suivant, dans son temps */
      if (batterie) a.d = Math.min(suite, (Math.floor(a.t / T) + 1) * T) - a.t;
      else a.d = Math.min(a.d, suite - a.t);
    });
    return l;
  }

  const signe = (c, x, y, k = '') => `<text class="g ${k}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${c}</text>`;
  const trait = (x1, y1, x2, y2, l = 1.1, k = '') => `<path class="${k}" stroke-width="${l}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;

  /* ---------- une portée, mesure par mesure ---------- */
  function portee(m, ins, p, yb, x, de, a, ech) {
    const M = m.metre * T, bat = ins === 'batterie', y = d => yb - (d - p.bas) * S / 2, arm = armure(m.cle);
    let o = '', lignes = '';
    const largeur = x(a * M) - x(de * M);
    for (let i = 0; i < 5; i++) lignes += `M${(x(de * M) - MARGE).toFixed(1)} ${yb - i * S}h${largeur.toFixed(1)}`;
    o += `<path class="lignes" d="${lignes}"/>`;
    const acc = accords(m.pistes[ins].notes, p, bat);
    let nuance = .6, montree = .6;
    for (let k = de; k < a; k++) {
      const deb = k * M, fin = deb + M, ici = acc.filter(g => g.t < fin && g.t + g.d > deb), xb = x(fin) - MARGE;
      o += trait(xb, yb, xb, yb - 4 * S, k === m.mesures - 1 ? 3 : 1, 'barre');
      if (!ici.length) { o += `<text class="g pause" x="${((x(deb) + xb) / 2 - 6).toFixed(1)}" y="${yb - 3 * S}">\uE4E3</text>`; continue; }
      const tri = new Set();
      for (const g of ici) {
        if (g.t >= deb && g.t % 3) tri.add(Math.floor((g.t - deb) / T));
        if (g.t + g.d <= fin && (g.t + g.d) % 3) tri.add(Math.floor((g.t + g.d - 1 - deb) / T));
      }
      /* silences dans les trous, puis notes */
      const pieces = [];
      let c = deb;
      for (const g of ici) {
        const s = Math.max(g.t, deb), f = Math.min(g.t + g.d, fin);
        if (s > c) pieces.push(...decouper(c, s, deb, tri, true).map(q => ({ ...q, silence: true })));
        const morceaux = decouper(s, f, deb, tri, false);
        morceaux.forEach((q, i) => pieces.push({ ...q, g, suite: s > g.t || i > 0, lie: i < morceaux.length - 1 || g.t + g.d > fin }));
        c = f;
      }
      if (c < fin) pieces.push(...decouper(c, fin, deb, tri, true).map(q => ({ ...q, silence: true })));

      const vues = {};
      for (const q of pieces) {
        q.x = x(q.t);
        if (q.silence) continue;
        q.h = q.g.n.map(n => {
          if (bat) { const [d, tete, rond] = FUTS[n.p]; return { d, tete, rond, n }; }
          const e = epeler(n.p + (p.dec || 0), m.cle), vu = vues[e.d] ?? arm[(e.d % 7 + 7) % 7] ?? 0;
          const alt = !q.suite && vu !== e.alt ? e.alt : null;
          if (!q.suite) vues[e.d] = e.alt;
          return { d: e.d, alt, n };
        }).sort((a, b) => a.d - b.d);
        const bas = q.h[0].d, haut = q.h.at(-1).d, milieu = p.bas + 4;
        q.sens = bat ? 1 : haut - milieu > milieu - bas ? -1 : milieu - bas > haut - milieu ? 1 : -1;
      }
      /* ligatures : les croches voisines d'un même temps */
      const ligs = [];
      for (const q of pieces) {
        if (q.silence || q.v < 3) { ligs.courante = null; continue; }
        const b = Math.floor((q.t - deb) / T);
        if (ligs.courante && ligs.courante.b === b) ligs.courante.push(q);
        else { ligs.courante = [q]; ligs.courante.b = b; ligs.push(ligs.courante); }
      }
      for (const l of ligs) {
        if (l.length < 2) continue;
        const s = bat ? 1 : l.reduce((t, q) => t + (q.h[0].d + q.h.at(-1).d) / 2 - p.bas - 4, 0) > 0 ? -1 : 1;
        const bout = s > 0 ? Math.min(...l.map(q => y(q.h.at(-1).d))) - 3.2 * S : Math.max(...l.map(q => y(q.h[0].d))) + 3.2 * S;
        for (const q of l) { q.sens = s; q.bout = bout; q.lig = l; }
      }
      for (const q of pieces) {
        if (q.silence) {
          const c = ['\uE4E3', '\uE4E4', '\uE4E5', '\uE4E6', '\uE4E7'][q.v];
          o += signe(c, q.x, yb - (q.v === 0 ? 3 : 2) * S, 'pause');
          continue;
        }
        o += note(q, y, yb, p, ech, m.cle);
        if (!q.suite && !bat && !options.noms) {
          const v = NUANCES.reduce((a, b) => Math.abs(b[0] - q.g.n[0].v) < Math.abs(a[0] - q.g.n[0].v) ? b : a);
          if (v[0] !== nuance && Math.abs(q.g.n[0].v - montree) > .09) {
            montree = q.g.n[0].v; o += signe(v[1], q.x - 3, yb + (p.cle.startsWith('fa') ? 4.3 : 4.1) * S, 'nuance'); nuance = v[0]; }
        }
      }
      for (const l of ligs) {
        if (l.length < 2) continue;
        const s = l[0].sens, px = q => q.x + (s > 0 ? 9 : .6), yy = l[0].bout, e = 3.6 * s;
        let d = `M${px(l[0]).toFixed(1)} ${yy}H${(px(l.at(-1)) + .6).toFixed(1)}v${e}H${px(l[0]).toFixed(1)}z`;
        l.forEach((q, i) => {
          if (q.v !== 4) return;
          const n = l[i + 1]?.v === 4 ? px(l[i + 1]) : l[i - 1]?.v === 4 ? null : i ? px(q) - 9 : px(q) + 9;
          if (n != null) d += `M${px(q).toFixed(1)} ${yy + 6 * s}H${n.toFixed(1)}v${e}H${px(q).toFixed(1)}z`;
        });
        o += `<path class="lig" d="${d}"/>`;
      }
      for (const b of tri) {
        const l = pieces.filter(q => q.tri && Math.floor((q.t - deb) / T) === b);
        if (!l.length) continue;
        const ns = l.filter(q => !q.silence), h = Math.min(yb - 4 * S, ...ns.map(q => q.sens > 0 ? q.bout ?? y(q.h.at(-1).d) - 3.5 * S : y(q.h.at(-1).d))) - 7;
        o += signe('\uE883', (x(deb + b * T) + x(deb + b * T + 8)) / 2 + 1, h, 'trio');
      }
    }
    return o;
  }

  function note(q, y, yb, p, ech, arm) {
    const { h, sens } = q, g = q.g, tx = q.x, type = q.v === 0 ? 'ronde' : q.v === 1 ? 'blanche' : 'noire';
    const teinte = options.couleurs && !p.fixe ? options.couleurs[h.at(-1).n.p % 12] : '';
    let o = `<g${teinte ? ` style="color:${teinte}"` : ''} class="n${q.suite ? ' suite' : ''}" data-i="${h.map(k => k.n.i)}" data-y="${h.map(k => y(k.d).toFixed(0))}" data-t="${g.t}"><rect class="zone" x="${(tx - 8).toFixed(1)}" y="${(y(h.at(-1).d) - 16).toFixed(1)}" width="${Math.max(26, Math.min(34, q.d * ech)).toFixed(1)}" height="${(y(h[0].d) - y(h.at(-1).d) + 32).toFixed(1)}"/>`;
    /* deux têtes voisines ne tiennent pas l'une sur l'autre : on en décale une */
    let avant = -9, decale = false, droite = 0, col = 0, dernier = -99;
    for (const k of sens > 0 ? h : [...h].reverse()) {
      decale = Math.abs(k.d - avant) === 1 && !decale;
      avant = k.d;
      k.dx = decale ? 9.4 * sens : 0;
      droite = Math.max(droite, k.dx);
    }
    for (const k of [...h].reverse()) {
      if (k.alt == null) continue;
      col = dernier - k.d < 6 && dernier > -90 ? col + 1 : 0;
      dernier = k.d;
      k.ax = tx - 11 - col * 8 - (sens < 0 && h.some(z => z.dx < 0) ? 9 : 0);
    }
    for (let d = p.bas + 10; d <= h.at(-1).d; d += 2) o += trait(tx - 3.5, y(d), tx + 13, y(d), 1.2, 'suppl');
    for (let d = p.bas - 2; d >= h[0].d; d -= 2) o += trait(tx - 3.5, y(d), tx + 13, y(d), 1.2, 'suppl');
    for (const k of h) {
      const yy = y(k.d);
      if (k.alt != null) o += signe(ALT[k.alt], k.ax, yy);
      o += signe(TETES[k.tete] || TETES[type], tx + k.dx, yy, 'tete');
      if (q.pt) o += `<circle cx="${(tx + droite + 14).toFixed(1)}" cy="${((k.d - p.bas) % 2 ? yy : yy - S / 2).toFixed(1)}" r="1.700"/>`;
      if (k.rond) o += `<circle class="creux" cx="${(tx + 4.7).toFixed(1)}" cy="${(yy - 9).toFixed(1)}" r="2.700"/>`;
      if (q.lie) {
        const x2 = tx + Math.max(20, q.d * ech) - 2 + (q.t + q.d === g.t + g.d ? 0 : 0), s = sens > 0 ? 1 : -1, y0 = yy + 6 * s;
        o += `<path class="liaison" d="M${(tx + 7).toFixed(1)} ${y0.toFixed(1)}Q${((tx + 7 + x2) / 2).toFixed(1)} ${(y0 + 7 * s).toFixed(1)} ${x2.toFixed(1)} ${y0.toFixed(1)}"/>`;
      }
    }
    /* une aide pour lire : le nom de la note la plus haute, sous la portée */
    if (options.noms && !q.suite && !p.fixe) o += `<text class="nom-note" x="${(tx + 4.7).toFixed(1)}" y="${Math.max(yb + 25, y(h[0].d) + 18).toFixed(1)}">${nommer(h.at(-1).n.p, arm, false)}</text>`;
    if (q.v > 0) {
      const sx = tx + (sens > 0 ? 8.9 : .6), dep = sens > 0 ? y(h[0].d) - 1 : y(h.at(-1).d) + 1;
      const bout = q.bout ?? (sens > 0 ? Math.min(y(h.at(-1).d) - 3.5 * S, yb - 2 * S) : Math.max(y(h[0].d) + 3.5 * S, yb - 2 * S));
      o += trait(sx, dep, sx, bout, 1.1, 'hampe');
      if (q.v > 2 && !q.lig) o += signe(q.v === 3 ? (sens > 0 ? '\uE240' : '\uE241') : (sens > 0 ? '\uE242' : '\uE243'), sx - .5, bout);
    }
    return o + '</g>';
  }

  /* ---------- clé, armure et chiffrage ---------- */
  function entete(m, ins, p, yb, metre = true) {
    const [c, l] = CLES[p.cle], fa = p.cle.startsWith('fa');
    let o = signe(c, 4, yb - l * S / 2), x = 32;
    if (!p.fixe) {
      for (let i = 0; i < Math.abs(m.cle); i++, x += 7) o += signe(ALT[Math.sign(m.cle)], x, yb - ((m.cle > 0 ? DIESES : BEMOLS)[i] - (fa ? 14 : 0) - p.bas) * S / 2);
    }
    if (metre) { o += signe(String.fromCharCode(0xE080 + m.metre), x + 3, yb - 3 * S) + signe('\uE084', x + 3, yb - S); x += 18; }
    return { o, l: x + 6 };
  }
  const largeurTete = m => 32 + Math.abs(m.cle) * 7 + 24;
  const hauteur = ins => PORTEES[ins].length > 1 ? HAUT.double : HAUT.simple;
  const bases = ins => PORTEES[ins].map((_, i) => 68 + i * 78);
  function repere(m, ech) {
    const M = m.metre * T, L = M * ech + MARGE + FIN;
    return { L, x: t => { const k = Math.floor(t / M); return k * L + MARGE + (t - k * M) * ech; }, t: px => { const k = Math.max(0, Math.floor(px / L)); return Math.max(k * M, Math.min((k + 1) * M - 1e-3, k * M + (px - k * L - MARGE) / ech)); } };
  }

  /* la rangée d'un instrument à l'écran */
  function rangee(m, ins, ech) {
    const r = repere(m, ech);
    return PORTEES[ins].map((p, i) => portee(m, ins, p, bases(ins)[i], r.x, 0, m.mesures, ech)).join('');
  }
  function tete(m, ins) {
    const ys = bases(ins);
    return PORTEES[ins].map((p, i) => `<path class="lignes" d="${[0, 1, 2, 3, 4].map(k => `M0 ${ys[i] - k * S}h${largeurTete(m)}`).join('')}"/>` + entete(m, ins, p, ys[i]).o).join('') + (ys.length > 1 ? trait(1, ys[0] - 4 * S, 1, ys[1], 2.5, 'barre') : '');
  }

  /* la page imprimée : des systèmes de quelques mesures, toutes les pistes l'une sous l'autre */
  function imprimer(m, seule = '', largeur = 1000) {
    const qui = Object.keys(m.pistes).filter(i => m.pistes[i].notes.length && (!seule || i === seule)), M = m.metre * T, o = [];
    const dernier = Math.ceil(Math.max(1, ...qui.flatMap(i => m.pistes[i].notes.map(n => n.t + n.d))) / M), bout = Math.min(m.mesures, dernier);
    const fin = { ...m, mesures: bout };
    for (let a = 0; a < bout; a += 4) {
      const b = Math.min(bout, a + 4), lt = largeurTete(m) + 4, ech = ((largeur - lt) / 4 - MARGE - FIN) / M, r = repere(m, ech);
      const grille = m.accords?.length, haut = grille ? 20 : 0;
      let y = haut, g = '';
      if (grille) for (const s of Groupe.segments(fin)) if (s.k >= a && s.k < b) g += `<text class="chiffre" x="${(lt - a * r.L + r.x(s.t) - (s.i ? 0 : 12)).toFixed(1)}" y="16">${accord(s, m.cle)}</text>`;
      for (const ins of qui) {
        g += `<g transform="translate(0 ${y})"><text class="nom" x="0" y="22">${a ? '' : NOMS_INS[ins]}</text>`;
        PORTEES[ins].forEach((p, i) => {
          const yb = bases(ins)[i];
          g += `<path class="lignes" d="${[0, 1, 2, 3, 4].map(k => `M0 ${yb - k * S}h${lt}`).join('')}"/>` + entete(m, ins, p, yb, !a).o + `<g transform="translate(${lt - a * r.L} 0)">${portee(fin, ins, p, yb, r.x, a, b, ech)}</g>`;
        });
        g += '</g>';
        y += hauteur(ins) - 6;
      }
      o.push(`<svg viewBox="0 0 ${largeur} ${y + 10}" class="systeme" role="img" aria-label="Mesures ${a + 1} à ${b}">${g}<path class="barre" stroke-width="1.500" d="M.800 ${36 + haut}V${y - 30}"/></svg>`);
    }
    return o.join('');
  }
  const NOMS_INS = { piano: 'Piano', contrebasse: 'Contrebasse', batterie: 'Batterie', saxophone: 'Saxophone ténor', guitare: 'Guitare', trompette: 'Trompette', vibraphone: 'Vibraphone' };

  return { S, options, NOMS_INS, FUTS, NUANCES, epeler, nommer, accord, repere, rangee, tete, hauteur, bases, largeurTete, imprimer, decouper, accords };
})();
