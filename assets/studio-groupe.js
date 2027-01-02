/* Le groupe du studio : il lit la grille d'accords et invente sa partie, différente à chaque tour.
   Tout part d'une graine : le même tour du même morceau donne toujours les mêmes notes. */
const Groupe = (() => {
  const T = 12;
  const ORDRE = ['piano', 'contrebasse', 'batterie', 'saxophone', 'guitare', 'trompette', 'vibraphone'];
  const SOLISTES = ['saxophone', 'trompette', 'piano', 'guitare', 'vibraphone', 'contrebasse', 'batterie'];
  const NIVEAUX = ['', 'Calme', 'Balance', 'Solo'];
  /* notes de l'accord, notes jouées par la main gauche d'un pianiste (sans la basse), gamme pour improviser */
  const QUALITES = {
    maj7: { nom: 'Majeur 7', signe: ' maj7', a: [0, 4, 7, 11], v: [4, 7, 11, 2], g: [0, 2, 4, 6, 7, 9, 11] },
    6: { nom: 'Sixte', signe: '6', a: [0, 4, 7, 9], v: [4, 7, 9, 2], g: [0, 2, 4, 5, 7, 9, 11] },
    7: { nom: 'Septième', signe: '7', a: [0, 4, 7, 10], v: [4, 9, 10, 2], g: [0, 2, 4, 5, 7, 9, 10] },
    '7b9': { nom: 'Septième ♭9', signe: '7♭9', a: [0, 4, 7, 10], v: [4, 7, 10, 1], g: [0, 1, 4, 5, 7, 8, 10] },
    sus: { nom: 'Suspendu', signe: '7sus4', a: [0, 5, 7, 10], v: [5, 7, 10, 2], g: [0, 2, 5, 7, 9, 10] },
    m7: { nom: 'Mineur 7', signe: 'm7', a: [0, 3, 7, 10], v: [3, 7, 10, 2], g: [0, 2, 3, 5, 7, 9, 10] },
    m6: { nom: 'Mineur 6', signe: 'm6', a: [0, 3, 7, 9], v: [3, 7, 9, 2], g: [0, 2, 3, 5, 7, 9, 11] },
    m7b5: { nom: 'Demi-diminué', signe: 'm7♭5', a: [0, 3, 6, 10], v: [3, 6, 10, 0], g: [0, 3, 5, 6, 8, 10] },
    dim: { nom: 'Diminué', signe: '°7', a: [0, 3, 6, 9], v: [0, 3, 6, 9], g: [0, 2, 3, 5, 6, 8, 9, 11] }
  };
  const ALLURES = {
    swing: { nom: 'Swing', swing: 70, tempo: [104, 196, 138] },
    bebop: { nom: 'Bebop', swing: 45, tempo: [190, 280, 220] },
    ballade: { nom: 'Ballade', swing: 40, tempo: [48, 88, 66] },
    bossa: { nom: 'Bossa', swing: 0, tempo: [108, 168, 132] },
    modal: { nom: 'Modal', swing: 62, tempo: [96, 176, 132] },
    funk: { nom: 'Jazz-funk', swing: 0, tempo: [80, 120, 98] }
  };
  /* grilles courantes, écrites en demi-tons depuis la tonique ; deux accords dans une mesure : séparés par « + » */
  const GRILLES = {
    blues: ['Blues', '0:7 5:7 0:7 0:7 5:7 5:7 0:7 9:7 2:m7 7:7 0:7 7:7'],
    bluesm: ['Blues mineur', '9:m7 9:m7 9:m7 9:m7 2:m7 2:m7 9:m7 9:m7 5:7 4:7b9 9:m7 4:7b9'],
    deuxcinq: ['Deux-cinq-un', '2:m7 7:7 0:maj7 0:6 2:m7 7:7 0:maj7 9:7'],
    anatole: ['Anatole', '0:6+9:m7 2:m7+7:7 4:m7+9:7 2:m7+7:7 0:7 5:6 2:m7+7:7 0:6+7:7'],
    mineur: ['Mineur', '11:m7b5 4:7b9 9:m6 9:m6 2:m7 11:m7b5+4:7b9 9:m6 4:7b9'],
    modal: ['Modal', '2:m7 2:m7 2:m7 2:m7 3:m7 3:m7 2:m7 2:m7']
  };
  const pc = x => (x % 12 + 12) % 12, borne = (v, a, b) => Math.min(b, Math.max(a, v));
  const lireGrille = (texte, ton = 0) => texte.split(' ').map(b => b.split('+').map(x => { const [f, q] = x.split(':'); return { f: pc(+f + ton), q }; }));
  const grille = (nom, cle = 0) => lireGrille(GRILLES[nom][1], cle * 7);

  /* ---------- hasard rejouable ---------- */
  function hasard(...cles) {
    let h = 2166136261;
    for (const c of cles) for (const x of String(c) + '/') h = Math.imul(h ^ x.charCodeAt(0), 16777619);
    const r = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    r.un = l => l[Math.floor(r() * l.length)];
    r.si = p => r() < p;
    /* choix pondéré : [[poids, valeur], …] */
    r.pese = l => { let x = r() * l.reduce((s, [p]) => s + p, 0); for (const [p, v] of l) if ((x -= p) < 0) return v; return l.at(-1)[1]; };
    return r;
  }

  /* ---------- la grille ---------- */
  const coupe = metre => metre === 5 ? 36 : 24;
  const mesure = (m, k) => m.accords.length ? m.accords[k % m.accords.length] : [];
  function segments(m) {
    const M = m.metre * T, o = [];
    for (let k = 0; k < m.mesures; k++) {
      const l = mesure(m, k), c = coupe(m.metre);
      l.forEach((a, i) => o.push({ ...a, k, i, t: k * M + (i ? c : 0), d: l.length > 1 ? i ? M - c : c : M }));
    }
    return o;
  }
  const auTemps = (segs, t) => { let s = segs[0]; for (const x of segs) { if (x.t > t) break; s = x; } return s; };
  const a = s => QUALITES[s.q].a.map(i => pc(s.f + i)), gamme = s => QUALITES[s.q].g.map(i => pc(s.f + i));
  /* la note d'un ensemble la plus proche d'une hauteur, dans une tessiture */
  function proche(pcs, h, bas, haut, sauf = -1) {
    for (let k = 0; k < 24; k++) for (const s of [k, -k]) { const p = Math.round(h) + s; if (p >= bas && p <= haut && p !== sauf && pcs.includes(pc(p))) return p; }
    return borne(Math.round(h), bas, haut);
  }

  /* ---------- qui joue quoi ---------- */
  const vivants = m => SOLISTES.filter(i => m.pistes[i].bloc);
  function niveau(m, ins, tour = m.tour) {
    const b = m.pistes[ins].bloc;
    if (!b || !m.tourne) return b || 0;
    const l = vivants(m);
    return l[tour % l.length] === ins ? 3 : Math.min(b, 2);
  }
  const soliste = (m, tour = m.tour) => vivants(m).find(i => niveau(m, i, tour) === 3);

  /* ---------- contrebasse ---------- */
  function contrebasse(m, tour, niv, segs, R) {
    const o = [], B = 28, H = 50, n = (t, d, p, v) => o.push({ t, d, p: borne(p, B, 55), v });
    const al = m.allure;
    let avant = 36 + Math.floor(hasard(m.graine, tour)() * 5);
    segs.forEach((s, i) => {
      const r = R(s.k * 2 + s.i), suite = segs[(i + 1) % segs.length], f = proche([s.f], avant * .6 + 15, B, H), q = QUALITES[s.q].a[2], quinte = f + q > H ? f + q - 12 : f + q;
      const cible = proche([suite.f], f, B, H), temps = s.d / T;
      const approche = (sauf = -1) => r.pese([[4, cible - 1], [3, cible + 1], [2, proche([pc(suite.f + 7)], cible, B, H)], [1, proche(gamme(s), cible + 2, B, H, cible)]].filter(([, p]) => p !== sauf && p >= B));
      if (al === 'funk') {
        const motif = r.pese([[4, [[0, 9, 0], [15, 3, 0], [18, 6, 10], [30, 6, 7], [42, 6, -1]]], [3, [[0, 6, 0], [9, 3, 0], [18, 6, 12], [27, 3, 10], [30, 6, 7]]], [2, [[0, 9, 0], [18, 3, 0], [21, 3, 12], [30, 6, 10], [39, 3, 7], [42, 6, -1]]], [niv === 1 ? 9 : 1, [[0, 18, 0], [30, 6, 7], [42, 6, -1]]]]);
        for (const [t, d, x] of motif) if (t < s.d) n(s.t + t, Math.min(d, s.d - t), x < 0 ? borne(cible - 1, B, H) : proche([pc(s.f + (x === 7 ? q : x % 12))], f + (x === 12 ? 12 : x === 10 ? 8 : x ? 5 : 0), B, H), t ? .6 + r() * .12 : .76);
        avant = f;
      } else if (al === 'bossa') {
        for (let t = 0; t < s.d; t += 24) {
          const bout = t + 24 >= s.d, b = (t / 24) % 2 ? quinte : f;
          n(s.t + t, Math.min(18, s.d - t), b, .66);
          if (t + 18 < s.d && (niv > 1 || r.si(.35))) n(s.t + t + 18, 6, bout && r.si(.45) ? approche() : t / 24 % 2 || r.si(.3) ? f : quinte, .48);
        }
        avant = f;
      } else if (niv === 1 || (al === 'ballade' && niv === 2)) {
        /* à deux temps : la basse respire */
        for (let t = 0; t < s.d; t += 24) {
          const reste = s.d - t, d = reste === 36 ? 36 : Math.min(24, reste), b = t ? quinte : f, orne = d >= 24 && t + d >= s.d && r.si(niv === 2 ? .6 : .22);
          n(s.t + t, orne ? d - 12 : d, b, t ? .5 : .6);
          if (orne) { if (niv === 2 && r.si(.4)) { n(s.t + t + d - 12, 6, proche(a(s), (b + cible) / 2, B, H, b), .42); n(s.t + t + d - 6, 6, approche(), .46); } else n(s.t + t + d - 12, 12, approche(), .46); }
          if (reste === 36) break;
        }
        avant = f;
      } else {
        /* basse qui marche : fondamentale, des pas vers l'accord suivant, une note voisine pour y entrer */
        const meme = i && segs[i - 1].f === s.f && segs[i - 1].q === s.q;
        let p = meme && r.si(.55) ? proche(a(s).slice(1), avant, B, H, avant) : f;
        const vers = temps > 2 ? r.pese([[3, 1], [2, -1]]) * (p > 42 ? -1 : p < 33 ? 1 : 1) : 0;
        for (let b = 0; b < temps; b++) {
          if (b) {
            const dernier = b === temps - 1, k = b / temps;
            const ici = p;
            p = dernier ? approche(ici) : proche(b === 2 || r.si(.55) ? a(s) : gamme(s), ici + (cible - ici) * k * .5 + vers * (b === 1 ? 4 : 2), B, H, ici);
            if (p === ici) p = proche(gamme(s), ici + 2, B, H, ici);
          }
          const t = s.t + b * T, v = (b ? .6 : .7) + r() * .06;
          if (b && b < temps - 1 && al !== 'bebop' && r.si(.09)) { n(t, 6, p, v); n(t + 6, 6, p, .36); }
          else if (b === temps - 1 && al !== 'bebop' && r.si(.05)) { n(t, 4, p, v); n(t + 4, 4, proche(a(s), p - 5, B, H), .4); n(t + 8, 4, borne(cible - 1, B, H), .46); }
          else n(t, T, p, v);
        }
        avant = p;
      }
    });
    return o;
  }

  /* ---------- batterie ---------- */
  function batterie(m, tour, niv, segs, R) {
    const o = [], M = m.metre * T, B = m.metre, al = m.allure, n = (t, p, v, d = 6) => o.push({ t, d, p, v: borne(v, .1, 1) });
    /* un roulement court, toujours différent, pour annoncer la suite */
    const relance = (r, de, a_, v) => {
      for (let t = de; t < a_;) {
        const c = r.pese(al === 'funk' ? [[3, [0, 3, 6, 9]], [2, [0, 6, 9]], [2, [3, 6, 9]]] : [[3, [0, 4, 8]], [3, [0, 6]], [al === 'bebop' ? .5 : 1.5, [0, 3, 6, 9]], [1, [6]]]), fut = r.pese([[4, 'claire'], [2, 'tom1'], [2, 'tom2']]);
        c.forEach((x, i) => { if (t + x < a_) n(t + x, i && r.si(.25) ? r.un(['tom1', 'tom2', 'grosse']) : fut, v + (i ? -.08 : .06) + r() * .08, c.length > 2 ? 3 : 6); });
        t += T;
      }
    };
    for (let k = 0; k < m.mesures; k++) {
      const r = R(k), t = k * M, fin = k === m.mesures - 1, quatre = k % 4 === 3, e = r() * .06;
      if (!k && tour && niv > 1) n(0, 'crash', .58);
      if (niv === 3) {
        /* solo : quatre mesures qui tournent, quatre mesures pour lui ; le pied garde le temps */
        for (let b = 1; b < B; b += 2) n(t + b * T, 'pied', .55, 12);
        if (k % 8 >= 4 || m.mesures < 8 || fin) {
          for (let b = 0; b < B; b++) if (r.si(k % 4 === 0 && !b ? .5 : .86)) relance(r, t + b * T, t + (b + 1) * T, .56 + .12 * (k % 4) / 3);
          if (r.si(.7)) n(t, 'grosse', .62);
          continue;
        }
      }
      if (al === 'funk') {
        const plein = niv > 1;
        for (let x = 0; x < M; x += 6) n(t + x, plein && x === M - 6 && (k % 2 || r.si(.2)) ? 'ouvert' : 'charley', (x % 12 ? .38 : .56) + e);
        for (let b = 1; b < B; b += 2) plein ? n(t + b * T, 'claire', .76, 12) : n(t + b * T, 'rim', .56, 12);
        for (const x of r.pese([[3, [0, 18, 27]], [3, [0, 21, 30]], [2, [0, 15, 30]], [1, [0, 9, 30]], [plein ? 0 : 6, [0, 30]]])) if (x < M) n(t + x, 'grosse', .74);
        if (plein) for (const x of [9, 21, 33, 45]) if (x < M && r.si(.32)) n(t + x, 'claire', .2, 3);
        if (plein && (fin || (quatre && r.si(.6)))) relance(r, t + M - (fin ? 24 : 12), t + M, .58);
        continue;
      }
      if (al === 'bossa') {
        for (let x = 0; x < M; x += 6) n(t + x, 'charley', (x % 12 ? .32 : .46) + e);
        const cle = k % 2 ? r.pese([[4, [12, 30]], [1, [12, 24]], [1, [6, 30]]]) : r.pese([[4, [0, 18, 36]], [1, [0, 18, 30]], [1, [6, 18, 36]]]);
        for (const x of cle) if (x < M) n(t + x, 'rim', niv > 1 ? .6 : .44);
        for (let x = 0; x < M; x += 24) { n(t + x, 'grosse', .46); if (niv > 1 && x + 18 < M) n(t + x + 18, 'grosse', .32); }
        if (niv > 1 && (fin || (quatre && r.si(.4)))) relance(r, t + M - 12, t + M, .46);
        continue;
      }
      if (niv === 1 || al === 'ballade') {
        for (let b = 0; b < B; b++) { n(t + b * T, 'balai', (b % 2 ? .6 : .48) + e, 12); if (niv > 1 && r.si(.3)) n(t + b * T + 6, 'balai', .34); }
        for (let b = 1; b < B; b += 2) n(t + b * T, 'pied', .42, 12);
        if (niv > 1 && r.si(.3)) n(t, 'grosse', .3);
        if (niv > 1 && quatre && r.si(.5)) n(t + M - T, 'ride', .36);
        continue;
      }
      /* swing, bebop, modal : la ride chante, la caisse claire et la grosse caisse répondent */
      const v = al === 'bebop' ? .6 : .55, rebond = B === 5 ? [1, 4] : B === 3 ? [1] : [1, 3];
      for (let b = 0; b < B; b++) {
        n(t + b * T, 'ride', v * (b % 2 ? 1.14 : 1) + e);
        if (rebond.includes(b) ? r.si(.9) : r.si(.1)) n(t + b * T + 6, 'ride', v * .8);
        if (b % 2) n(t + b * T, 'pied', .58, 12);
      }
      if (al !== 'bebop' && r.si(.6)) n(t, 'grosse', .32, 12);
      const annonce = fin || (quatre && r.si(.65)), libre = annonce ? M - (fin ? 24 : 12) : M;
      const coups = r.pese([[3, []], [3, [[18, 'claire']]], [2, [[42, 'claire']]], [2, [[30, 'claire']]], [2, [[18, 'grosse']]], [2, [[6, 'claire'], [30, 'grosse']]], [1, [[42, 'grosse']]], [1, [[30, 'claire'], [42, 'claire']]]]);
      for (const [x, p] of coups) if (x < libre) n(t + x, p, (al === 'bebop' ? .6 : .46) + r() * .1);
      if (annonce) relance(r, t + libre, t + M, fin ? .56 : .46);
    }
    return o;
  }

  /* ---------- accords du piano, de la guitare, du vibraphone ---------- */
  function voicing(s, avant, bas, haut, nb, centre) {
    const pcs = QUALITES[s.q].v.map(i => pc(s.f + i)), l = [];
    for (let b = bas; b <= haut - 6; b++) {
      if (!pcs.includes(pc(b))) continue;
      const o = [b];
      for (let p = b + 1; p <= haut && o.length < 4; p++) if (pcs.includes(pc(p))) o.push(p);
      if (o.length < 4 || o[3] - o[2] < 2) continue;
      const v = nb === 4 ? o : nb === 3 ? o.slice(1) : [o[1], o[3]];
      const c = v.reduce((x, y) => x + y, 0) / v.length;
      l.push([avant ? v.reduce((x, p, i) => x + Math.abs(p - (avant[i] ?? p)), 0) + Math.abs(c - centre) * .6 : Math.abs(c - centre), v]);
    }
    return l.sort((x, y) => x[0] - y[0])[0]?.[1] || [];
  }
  const COMP = {
    swing: [[3, [[0, 12], [18, 6]]], [3, [[6, 6], [30, 6]]], [2, [[18, 18]]], [2, [[18, 6], [36, 6]]], [2, [[12, 6], [30, 12]]], [2, [[6, 6]]], [1.5, [[42, 6]]], [1, [[6, 6], [18, 6], [42, 6]]], [1, []]],
    bebop: [[3, [[18, 6]]], [3, [[6, 6]]], [2, [[42, 6]]], [2, [[6, 6], [30, 6]]], [1, [[30, 6], [42, 6]]], [2, []]],
    ballade: [[3, [[0, 36], [36, 12]]], [2, [[0, 24], [24, 24]]], [2, [[12, 24], [36, 12]]], [1, [[6, 30]]]],
    bossa: [[3, [[0, 12], [18, 12], [36, 12]]], [3, [[6, 12], [24, 12], [36, 12]]], [2, [[0, 12], [18, 6], [30, 12]]], [1, [[6, 6], [18, 12], [42, 6]]]],
    modal: [[3, [[0, 30]]], [2, [[6, 18], [36, 12]]], [2, [[18, 24]]], [1, [[0, 6], [18, 6], [30, 12]]], [1, []]],
    funk: [[3, [[6, 3], [9, 3], [21, 3], [33, 3]]], [3, [[6, 3], [18, 3], [30, 3]]], [2, [[9, 3], [21, 3], [33, 3], [45, 3]]], [1, [[0, 3], [18, 6], [42, 3]]]]
  };
  function accompagner(ins, m, tour, niv, segs, R, leger) {
    const o = [], M = m.metre * T, [bas, haut, nb, centre] = { piano: [52, 72, 4, 61], guitare: [50, 72, 3, 60], vibraphone: [60, 82, 2, 70] }[ins];
    const c = centre + Math.round((hasard(m.graine, ins, tour)() - .5) * 5), f = (leger ? .86 : 1) * { piano: .64, guitare: .62, vibraphone: .9 }[ins];   // on accompagne : le soliste passe devant
    let avant = null;
    const poser = (s, t, d, v) => { const x = avant?.s === s.f + s.q ? avant.x : voicing(s, avant?.x, bas, haut, nb, c); avant = { s: s.f + s.q, x }; x.forEach((p, i) => o.push({ t, d, p, v: borne(v * f * (i === x.length - 1 ? 1.08 : 1), .1, 1) })); };
    const pompe = ins === 'guitare' && niv === 2 && m.allure === 'swing';
    if (niv === 1) {
      /* des accords tenus, rejoués seulement quand l'harmonie bouge */
      segs.forEach((s, i) => { if (i && segs[i - 1].f === s.f && segs[i - 1].q === s.q && s.k % 2) return; const r = R(s.k * 2 + s.i), t = s.d >= 36 && ins !== 'piano' && r.si(.5) ? 12 : 0; poser(s, s.t + t, s.d - t, .4 + r() * .05); });
      return o;
    }
    let anticipe = -1;
    for (let k = 0; k < m.mesures; k++) {
      const r = R(k);
      if (pompe) { for (let b = 0; b < m.metre; b++) { const s = auTemps(segs, k * M + b * T); poser(s, k * M + b * T, 9, b % 2 ? .44 : .36); if (b % 2 && r.si(.14)) poser(s, k * M + b * T + 6, 6, .3); } continue; }
      const motif = r.pese(COMP[m.allure]);
      for (const [x, d] of motif) {
        const t = k * M + x;
        if (x >= M || (x < 6 && anticipe === k)) continue;
        /* un accord posé juste avant la barre est déjà celui de la mesure suivante */
        const avance = x === M - 6 && m.allure !== 'funk', s = avance ? auTemps(segs, (t + 6) % (m.mesures * M)) : auTemps(segs, t);
        if (avance) anticipe = k + 1;
        poser(s, t, Math.min(d, M - x), (x % 12 ? .5 : .44) + r() * .07);
      }
    }
    return o;
  }

  /* ---------- souffleurs : tenues puis riffs joués ensemble ---------- */
  const TESSITURE = { saxophone: [49, 72, 60], trompette: [58, 79, 67], vibraphone: [60, 84, 72], guitare: [52, 74, 63], piano: [62, 83, 73], contrebasse: [34, 55, 45] };
  const RIFFS = {
    swing: [[[6, 6], [12, 12], [30, 6]], [[0, 6], [6, 6], [18, 18]], [[18, 6], [24, 6], [30, 12]], [[6, 12], [30, 6], [36, 6]]],
    bebop: [[[6, 6], [18, 6]], [[18, 6], [30, 6]], [[0, 6], [6, 6], [30, 6]]],
    ballade: [[[12, 12], [24, 24]], [[0, 36], [36, 12]]],
    bossa: [[[0, 18], [18, 18]], [[12, 6], [18, 24]], [[6, 12], [18, 6], [30, 12]]],
    modal: [[[0, 12], [18, 24]], [[30, 6], [36, 12]], [[6, 30]]],
    funk: [[[0, 3], [6, 6], [18, 6]], [[6, 3], [9, 3], [18, 6], [30, 6]], [[18, 3], [21, 3], [30, 6], [42, 6]]]
  };
  function souffler(ins, m, tour, niv, segs, R, leger) {
    const o = [], M = m.metre * T, [bas, haut, milieu] = TESSITURE[ins], f = leger ? .84 : 1;
    let p = milieu + (ins === 'trompette' ? 2 : 0);
    if (niv === 1) {
      segs.forEach((s, i) => {
        const r = R(s.k * 2 + s.i), guide = [QUALITES[s.q].a[1], QUALITES[s.q].a[3]].map(x => pc(s.f + x));
        if (s.k % 4 === 3 && s.d > 24) return;                       // on respire
        p = proche(i % 5 ? guide : a(s), p, bas + 4, haut - 4);
        o.push({ t: s.t, d: s.d, p, v: .38 + r() * .06 });
      });
      return o;
    }
    /* le rythme ne dépend pas de l'instrument : saxophone et trompette riffent d'une seule voix */
    const r = hasard(m.graine, tour, 'riff'), A = r.un(RIFFS[m.allure]), B = r.un(RIFFS[m.allure]), forme = r.un([[A, [], A, B], [A, A, A, B], [A, B, A, []], [A, [], B, []]]), pas = r.un([[0, 1, 0, 2], [0, 0, 1, -1], [1, 0, -1, 0]]);
    for (let k = 0; k < m.mesures; k++) forme[k % 4].forEach(([x, d], i) => {
      if (x >= M) return;
      const s = auTemps(segs, k * M + x), l = a(s), base = proche(l, milieu, bas, haut);
      const h = proche(l.concat(pc(s.f + 2)), base + pas[i % 4] * 3, bas, haut);
      o.push({ t: k * M + x, d: Math.min(d, M - x), p: h, v: (x % 12 ? .56 : .5) * f });
    });
    return o;
  }

  /* ---------- solo : des phrases qui visent une note de l'accord sur chaque temps fort ---------- */
  const CELLULES = {
    swing: [[6, [6, 6]], [2, [12]], [1.6, [-6, 6]], [.8, [4, 4, 4]], [.6, [3, 3, 6]]],
    bebop: [[9, [6, 6]], [1, [12]], [1, [-6, 6]], [.7, [4, 4, 4]]],
    ballade: [[3, [12]], [2, [6, 6]], [1.2, [4, 4, 4]], [1, [3, 3, 3, 3]], [1, [-6, 6]]],
    bossa: [[4, [6, 6]], [3, [12]], [2, [-6, 6]]],
    modal: [[4, [6, 6]], [3, [12]], [1.5, [-6, 6]], [.8, [4, 4, 4]]],
    funk: [[3, [3, 3, 6]], [3, [6, 3, 3]], [2, [6, 6]], [2, [-3, 3, 6]], [1, [12]]]
  };
  function solo(ins, m, tour, segs) {
    const o = [], M = m.metre * T, total = m.mesures * M, [bas, haut, milieu] = TESSITURE[ins], r = hasard(m.graine, ins, tour, 'solo'), lent = m.allure === 'ballade';
    let t = r.un([0, 0, 6, 12, 18]), h = milieu + Math.round((r() - .5) * 8), rythme = null;
    while (t < total - T) {
      /* le rythme de la phrase : parfois celui de la précédente, pour que l'oreille s'y retrouve */
      const temps = Math.round((1.2 + r() * (m.allure === 'bebop' ? 2.8 : 1.9)) * m.metre);
      if (!rythme || !r.si(.42)) rythme = Array.from({ length: temps }, () => r.pese(CELLULES[m.allure]));
      const debut = Math.ceil(t / T) * T, att = [];
      let x = debut;
      if (debut - t === 6) att.push([t, 6]);
      for (const c of rythme) for (const d of c) { if (d > 0 && x < total) att.push([x, Math.min(d, total - x)]); x += Math.abs(d); }
      if (att.length < 2) { t = x + T; continue; }
      const fin = att.at(-1);
      fin[1] = Math.min(lent ? 24 : 12, M - fin[0] % M, total - fin[0]);
      if (fin[0] % T && fin[1] > T - fin[0] % T) fin[1] = T - fin[0] % T;
      /* les points d'appui d'abord */
      const appuis = att.map(([q], i) => q % 24 === 0 || i === 0 || i === att.length - 1), hs = [], pente = r.un([1, 1, -1, -1, .3]);
      att.forEach(([q], i) => {
        if (!appuis[i]) return;
        const u = i / (att.length - 1), but = h + pente * 7 * (1 - 2 * Math.abs(u - .5)) * .7 + (r() - .5) * 7 + (milieu - h) * .22;
        h = hs[i] = proche(a(auTemps(segs, q)), but, bas, haut, r.si(.8) ? h : -1);
      });
      /* puis le chemin d'un appui à l'autre : la gamme de l'accord, et un demi-ton pour arriver */
      for (let i = 0, g = 0; i < att.length; i++) {
        if (appuis[i]) { g = i; continue; }
        let s = i; while (!appuis[s]) s++;
        const u = (i - g) / (s - g), dos = Math.sin(Math.PI * u) * 2.5 * (hs[g] <= hs[s] ? 1 : -1), ech = gamme(auTemps(segs, att[i][0]));
        hs[i] = i === s - 1 && r.si(.38) ? borne(hs[s] + (hs[i - 1] > hs[s] ? 1 : -1), bas, haut) : proche(ech, hs[g] + (hs[s] - hs[g]) * u + dos, bas, haut, hs[i - 1]);
        if (hs[i] === hs[i - 1]) hs[i] = proche(ech, hs[i] + 2, bas, haut, hs[i - 1]);
      }
      att.forEach(([q, d], i) => o.push({ t: q, d, p: hs[i], v: borne((q % 12 ? .78 : .7) + (ins === 'contrebasse' || ins === 'saxophone' ? .06 : 0) + (r() - .5) * .14 + (hs[i] - milieu) / 110 - (lent ? .12 : 0), .3, .95) }));
      t = x + r.pese([[3, 12], [3, 18], [2, 30], [1, 48]]) - (r.si(.3) ? 6 : 0);
      t = Math.max(t, fin[0] + fin[1]);
      t = Math.ceil(t / 6) * 6;
    }
    return o;
  }

  /* ---------- une partie entière ---------- */
  function notes(m, ins, tour = m.tour) {
    const niv = niveau(m, ins, tour), segs = segments(m);
    if (!niv || (!segs.length && ins !== 'batterie')) return [];
    const R = k => hasard(m.graine, ins, tour, k), leger = soliste(m, tour) && niv < 3;
    let l;
    if (ins === 'batterie') l = batterie(m, tour, niv, segs, R);
    else if (ins === 'contrebasse') l = niv === 3 ? solo(ins, m, tour, segs) : contrebasse(m, tour, niv, segs, R);
    else if (niv === 3) {
      l = solo(ins, m, tour, segs);
      /* la main gauche du pianiste ponctue son solo */
      if (ins === 'piano') l.push(...accompagner('piano', m, tour, m.allure === 'ballade' ? 1 : 2, segs, R, true).filter(n => n.p < 62).map(n => ({ ...n, v: n.v * .8 })));
    } else if (ins === 'saxophone' || ins === 'trompette') l = souffler(ins, m, tour, niv, segs, R, leger);
    else l = accompagner(ins, m, tour, niv, segs, R, leger);
    const vus = new Set(), total = m.mesures * m.metre * T;
    return l.filter(n => n.t >= 0 && n.t < total && n.d > 0 && !vus.has(n.t + ':' + n.p) && vus.add(n.t + ':' + n.p))
      .map(n => ({ t: n.t, d: Math.min(n.d, total - n.t), p: n.p, v: Math.round(n.v * 100) / 100 })).sort((x, y) => x.t - y.t || (x.p > y.p ? 1 : -1));
  }

  /* ---------- plusieurs tours bout à bout, pour l'export ---------- */
  function derouler(m, tours) {
    const L = m.mesures * m.metre * T, x = { ...m, mesures: m.mesures * tours, pistes: {} };
    for (const [ins, p] of Object.entries(m.pistes)) {
      const l = [];
      for (let k = 0; k < tours; k++) for (const n of p.bloc ? notes(m, ins, m.tour + k) : p.notes) if (n.t < L) l.push({ ...n, t: n.t + k * L });
      x.pistes[ins] = { ...p, bloc: 0, notes: l };
    }
    return x;
  }

  /* ---------- accords qui vont bien à un endroit ---------- */
  function propositions(m, k, i, palette) {
    const t0 = pc(m.cle * 7), l = [[0, 'maj7'], [2, 'm7'], [4, 'm7'], [5, 'maj7'], [7, 7], [9, 'm7'], [11, 'm7b5'], [0, 7], [5, 7], [2, 7], [9, 7], [5, 'm6'], [10, 7]].map(([f, q]) => ({ f: pc(t0 + f), q: String(q) }));
    const ici = mesure(m, k), suite = i < ici.length - 1 ? ici[i + 1] : mesure(m, (k + 1) % m.mesures)[0];
    if (suite) l.push({ f: pc(suite.f + 7), q: '7' });
    const vus = new Set(), note = x => {
      const tons = a(x), commun = palette.length ? tons.filter(p => palette.includes(p)).length : 0;
      return commun * 2 + (suite && pc(x.f - suite.f) === 7 ? 2.5 : 0) + (suite && x.f === suite.f && x.q === suite.q ? -1 : 0) + (tons.filter(p => [0, 2, 4, 5, 7, 9, 11].includes(pc(p - t0))).length - 4) * .5;
    };
    return l.filter(x => !vus.has(x.f + x.q) && vus.add(x.f + x.q)).map(x => [note(x), x]).sort((x, y) => y[0] - x[0]).slice(0, 8).map(x => x[1]);
  }

  const FORMATIONS = ['', 'Seul en scène', 'Duo', 'Trio', 'Quartette', 'Quintette', 'Sextette', 'Septette'];
  return { ORDRE, NIVEAUX, QUALITES, ALLURES, GRILLES, FORMATIONS, TESSITURE, grille, lireGrille, segments, auTemps, mesure, coupe, tons: a, gamme, niveau, soliste, vivants, notes, derouler, propositions, hasard };
})();
