/* Le studio : jouer, écrire, superposer, réécouter. Tout reste dans ce navigateur. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const A = SonStudio, P = Partition, G = Groupe, T = A.T, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const borne = (v, a, b) => Math.min(b, Math.max(a, v));
  const el = (nom, props = {}, ...enfants) => { const e = Object.assign(document.createElement(nom), props); e.append(...enfants); return e; };

  /* ---------- instruments ---------- */
  const INS = {
    piano: { nom: 'Piano', c: '#f4ecdc', bas: 36, haut: 84, vue: 60, genre: 'clavier', accords: true, icone: '<path d="M3 5h18v14H3zM9 5v14M15 5v14"/><path class="p" d="M7.500 5h3v8h-3zM13.500 5h3v8h-3z"/>' },
    contrebasse: { nom: 'Contrebasse', c: '#cf8a58', bas: 28, haut: 55, genre: 'cordes', cordes: [43, 38, 33, 28], icone: '<path d="M12 2v9M10 3.500h4M12 9c-3 0-4.500 1.500-4.500 3.500S9 15 8 16.500 6.500 22 12 22s5-4 4-5.500-.500-2 .500-4S15 9 12 9zM10 17.500h4"/>' },
    batterie: { nom: 'Batterie', c: '#d9b98c', genre: 'futs', icone: '<path d="M4 10v7c0 1.700 3.600 3 8 3s8-1.300 8-3v-7"/><ellipse cx="12" cy="10" rx="8" ry="3"/><path d="M3 2l7 6M21 2l-7 6"/>' },
    saxophone: { nom: 'Saxophone', c: '#e8b04a', bas: 44, haut: 76, vue: 55, genre: 'vent', icone: '<path d="M6 3l4 1.500 1.500 10.500c.300 2.500 1 4 3 4s2.500-1.500 2.500-3.500l-.500-3.500 4-2c.500 2 .500 4 0 6.500-.700 3.500-2.500 5.500-6 5.500-4 0-5.500-2.500-6-6L7 6.500 5 5z"/>' },
    guitare: { nom: 'Guitare', c: '#e27d5f', bas: 40, haut: 76, genre: 'cordes', cordes: [64, 59, 55, 50, 45, 40], frettes: true, accords: true, icone: '<path d="M20 2l2 2-7.500 7.500M13 9c-1.500-1.500-3.500-1-4.500.500S7 11 5.500 11.500C2.500 12.500 2 16 4.500 19s6 3 7.500 0c.700-1.500.500-2.500 2-3.500s2-3 .500-4.500z"/><circle cx="9.500" cy="15" r="1.800"/>' },
    trompette: { nom: 'Trompette', c: '#f5d98b', bas: 52, haut: 83, vue: 60, genre: 'vent', icone: '<path d="M2 10h13l6-4v11l-6-4H2zM8 10V5M11 10V5M14 10V5M6 13c0 4 1 5 4 5h3c2 0 3-1.500 3-4"/>' },
    vibraphone: { nom: 'Vibraphone', c: '#9fc9bf', bas: 53, haut: 89, vue: 60, genre: 'clavier', lames: true, accords: true, icone: '<path d="M4 4v16M9 5v14M14 6v12M19 7v10M2 9l20 1M2 15l20-1"/>' }
  };
  const FUTS = {
    crash: ['Crash', 26, 25, 18, 'cym'], ouvert: ['Ouvert', 9, 24, 14, 'cym'], tom1: ['Tom aigu', 46.5, 25, 16, 'fut'], ride: ['Ride', 70, 27, 23, 'cym'], dome: ['Dôme', 70, 27, 7, 'dome'], balai: ['Balais', 92, 25, 12, 'petit'],
    charley: ['Charley', 9, 74, 16, 'cym'], claire: ['Caisse claire', 29, 74, 18, 'fut'], rim: ['Rim', 42.5, 76, 8, 'petit'], grosse: ['Grosse caisse', 56.5, 74, 18, 'fut gros'], tom2: ['Tom basse', 76, 74, 18, 'fut'], pied: ['Pied', 92, 74, 11, 'petit']
  };
  const ACCORDS = { '': ['Note seule', [0]], maj7: ['Majeur 7', [0, 4, 7, 11]], 7: ['Septième', [0, 4, 7, 10]], m7: ['Mineur 7', [0, 3, 7, 10]], 9: ['Neuvième', [0, 4, 10, 14]], m9: ['Mineur 9', [0, 3, 10, 14]], 6: ['Sixte', [0, 4, 7, 9]], m7b5: ['Mineur 7 ♭5', [0, 3, 6, 10]], dim: ['Diminué', [0, 3, 6, 9]] };
  const GAMMES = { '': ['Aide'], majeure: ['Gamme de la tonalité', [0, 2, 4, 5, 7, 9, 11]], blues: ['Blues', [0, 3, 5, 6, 7, 10]], bluesm: ['Blues mineur', [9, 0, 2, 3, 4, 7]], penta: ['Pentatonique', [0, 2, 4, 7, 9]] };
  const TONS = [[0, 'Do majeur, la mineur'], [1, 'Sol majeur, mi mineur'], [2, 'Ré majeur, si mineur'], [3, 'La majeur, fa♯ mineur'], [4, 'Mi majeur, do♯ mineur'], [5, 'Si majeur, sol♯ mineur'], [-1, 'Fa majeur, ré mineur'], [-2, 'Si♭ majeur, sol mineur'], [-3, 'Mi♭ majeur, do mineur'], [-4, 'La♭ majeur, fa mineur'], [-5, 'Ré♭ majeur, si♭ mineur'], [-6, 'Sol♭ majeur, mi♭ mineur']];
  const TEMPOS = [[60, 'Très lent'], [88, 'Ballade'], [120, 'Medium'], [168, 'Medium swing'], [212, 'Up-tempo'], [999, 'Bebop']];

  /* ---------- morceau ---------- */
  function neuf(base = {}) {
    const m = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), titre: '', tempo: 120, swing: 60, metre: 4, mesures: 8, cle: 0, gamme: '', ambiance: 'club', volume: .8, papier: 'nuit', noms: false, style: '', palette: [], accords: [], allure: 'swing', tourne: false, air: '', chant: '', graine: Math.floor(Math.random() * 1e6), tour: 0, zoom: innerWidth < 700 ? 1 : 1.15, actif: 'piano', pistes: {} };
    for (const [k, i] of Object.entries(INS)) m.pistes[k] = { vol: .85, pan: { piano: -.15, guitare: .25, vibraphone: .3, saxophone: .05, trompette: -.05 }[k] || 0, muet: false, solo: false, c: i.c, son: '', bloc: 0, notes: [] };
    return Object.assign(m, base);
  }
  /* tout ce qui vient d'un lien ou de la mémoire du navigateur est relu et borné, champ par champ */
  function relire(x) {
    const m = neuf(), nb = (v, a, b, d) => Number.isFinite(+v) && v !== null ? borne(+v, a, b) : d, un = (v, l, d) => l.includes(v) ? v : d;
    if (!x || typeof x !== 'object') return m;
    if (/^[a-z0-9]{6,20}$/.test(x.id)) m.id = x.id;
    m.titre = String(x.titre ?? '').slice(0, 60);
    m.tempo = Math.round(nb(x.tempo, 40, 280, 120));
    m.swing = nb(x.swing, 0, 100, 60);
    m.metre = un(x.metre, [3, 4, 5], 4);
    m.mesures = Math.round(nb(x.mesures, 1, 64, 8));
    m.cle = Math.round(nb(x.cle, -6, 5, 0));
    m.gamme = un(x.gamme, Object.keys(GAMMES), '');
    m.ambiance = un(x.ambiance, ['sec', 'studio', 'club', 'salle'], 'club');
    m.volume = nb(x.volume, 0, 1, .8);
    m.papier = un(x.papier, ['nuit', 'creme'], 'nuit');
    m.zoom = nb(x.zoom, .6, 2.4, m.zoom);
    m.noms = !!x.noms;
    m.style = Idees.some(i => i.nom === x.style) ? x.style : '';
    m.palette = Array.isArray(x.palette) ? [...new Set(x.palette.filter(p => Number.isInteger(p) && p >= 0 && p < 12))] : [];
    if (m.palette.length < 5) m.palette = [];
    m.actif = un(x.actif, Object.keys(INS), 'piano');
    m.accords = (Array.isArray(x.accords) ? x.accords.slice(0, 64) : []).map(b => (Array.isArray(b) ? b.slice(0, 2) : []).filter(c => Number.isInteger(c?.f) && c.f >= 0 && c.f < 12 && Object.hasOwn(G.QUALITES, c.q)).map(c => ({ f: c.f, q: String(c.q) }))).filter(b => b.length);
    m.allure = un(x.allure, Object.keys(G.ALLURES), 'swing');
    m.tourne = !!x.tourne;
    m.air = un(x.air, Airs.map(a => a.id), '');
    m.chant = un(x.chant, Object.keys(INS), '');
    m.graine = Math.round(nb(x.graine, 0, 1e6, m.graine));
    m.tour = Math.round(nb(x.tour, 0, 1e6, 0));
    let reste = 6000;
    for (const k of Object.keys(INS)) {
      const a = x.pistes?.[k], p = m.pistes[k];
      if (!a || typeof a !== 'object') continue;
      p.vol = nb(a.vol, 0, 1.2, p.vol); p.pan = nb(a.pan, -1, 1, p.pan); p.muet = !!a.muet; p.solo = !!a.solo;
      if (/^#[0-9a-f]{6}$/i.test(a.c)) p.c = a.c;
      p.son = k === 'trompette' && a.son === 'sourdine' ? 'sourdine' : '';
      p.bloc = un(a.bloc, [0, 1, 2, 3], 0);
      for (const n of !p.bloc && Array.isArray(a.notes) ? a.notes : []) {
        if (reste-- <= 0) break;
        const h = k === 'batterie' ? un(n?.p, Object.keys(FUTS), null) : Number.isInteger(n?.p) && n.p >= INS[k].bas && n.p <= INS[k].haut ? n.p : null;
        if (h === null || !Number.isInteger(n.t) || n.t < 0 || n.t >= 64 * 60) continue;
        p.notes.push({ t: n.t, d: Math.round(nb(n.d, 1, 240, 12)), p: h, v: nb(n.v, .05, 1, .6) });
      }
    }
    /* les parties du groupe ne voyagent pas : elles se réinventent à l'identique */
    for (const k of G.vivants(m)) m.pistes[k].notes = G.notes(m, k);
    return m;
  }

  const CLE = 'jazz-compositions';
  let biblio = [], m, passe = [], futur = [], curseur = 0, choix = null, ecrire = true, duree = 12, pointe = false, triolet = false, superposer = false, enreg = false, boucle = false, metro = false, intensite = .6, accord = '', dernier = null, vue = '', lumiere = null, facile = false, prise = null;
  function lireBiblio() {
    try { const b = JSON.parse(localStorage.getItem(CLE)); biblio = Array.isArray(b?.liste) ? b.liste.slice(0, 60).map(relire) : []; return biblio.find(x => x.id === b.courant); } catch { return null; }
  }
  const aDesNotes = x => Object.values(x.pistes).some(p => p.notes.length);
  let minuteur;
  function garder() { clearTimeout(minuteur); minuteur = setTimeout(sauver, 300); }
  function sauver() {
    clearTimeout(minuteur);
    if (lumiere) return;
    const i = biblio.findIndex(x => x.id === m.id);
    if (i >= 0) biblio[i] = m; else if (aDesNotes(m) || m.titre) biblio.unshift(m);
    try { localStorage.setItem(CLE, JSON.stringify({ courant: m.id, liste: biblio })); } catch { dire('Plus de place dans ce navigateur : effacez un ancien morceau.'); }
  }
  /* fermer la page juste après une note ne doit pas la perdre */
  addEventListener('pagehide', () => sauver());
  document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });
  let parle;
  function dire(t, long = 2600, geste) {
    const o = $('#mot');
    o.textContent = t;
    if (geste) { const b = el('button', { type: 'button', textContent: geste[0] }); b.addEventListener('click', () => { o.classList.remove('vu'); geste[1](); }); o.append(b); }
    o.classList.add('vu'); clearTimeout(parle); parle = setTimeout(() => o.classList.remove('vu'), long);
  }

  /* ---------- annuler, rétablir ---------- */
  const MEMOIRE = ['mesures', 'accords', 'allure', 'tourne', 'graine', 'tour', 'swing'];
  /* ajouter un air peut aussi changer le tempo, la mesure et le titre : ceux-là ne reviennent qu'avec lui */
  const CADRE = ['tempo', 'metre', 'cle', 'titre', 'air', 'chant'];
  const photo = cadre => JSON.stringify({ e: cadre ? CADRE.map(k => m[k]) : null, n: Object.fromEntries(Object.entries(m.pistes).map(([k, p]) => [k, [p.bloc, p.bloc ? [] : p.notes]])), m: MEMOIRE.map(k => m[k]), c: curseur });
  function avantChange(cadre) { passe.push(photo(cadre === true)); if (passe.length > 80) passe.shift(); futur = []; }
  function revenir(de, vers) {
    if (!de.length) return;
    const x = JSON.parse(de.pop());
    vers.push(photo(!!x.e));
    if (A.lecture.en && (x.m[0] !== m.mesures || x.e)) stop();
    if (x.e) CADRE.forEach((k, i) => { m[k] = x.e[i]; });
    for (const k of Object.keys(INS)) [m.pistes[k].bloc, m.pistes[k].notes] = x.n[k];
    MEMOIRE.forEach((k, i) => { m[k] = x.m[i]; });
    curseur = x.c; dernier = null; signature = '';
    choisir(null);
    change();
    if (vue || x.e) afficherJeu();
  }

  /* ---------- partition à l'écran ---------- */
  const scene = $('#scene'), vitre = $('#partition'), feuille = $('#feuille');
  let rep, index = {};
  const ech = () => 5 * m.zoom / (m.metre === 5 ? 1.05 : 1);
  const visibles = () => Object.keys(INS).filter(k => k === m.actif || m.pistes[k].notes.length);
  const pas = () => triolet ? 4 : Math.round(duree * (pointe ? 1.5 : 1));
  const grille = () => triolet ? 4 : duree >= 12 ? 12 : duree;

  /* le groupe réécrit ses parties dès que la grille, les blocs ou le tour changent */
  let signature = '', segs = [];
  function accorderGroupe() {
    const l = G.vivants(m), s = JSON.stringify([m.id, m.accords, m.allure, m.tourne, m.graine, m.tour, m.mesures, m.metre, l.map(k => k + m.pistes[k].bloc)]);
    if (s === signature) return;
    signature = s;
    segs = G.segments(m);
    for (const k of l) m.pistes[k].notes = G.notes(m, k);
    if (choix && m.pistes[choix.ins].bloc) choisir(null);
  }
  /* toucher à une partie du groupe, c'est la prendre à son compte : elle ne varie plus */
  function reprendre(ins) {
    const p = m.pistes[ins];
    if (!p.bloc) return;
    p.bloc = 0;
    dire('À vous : la partie de ' + INS[ins].nom.toLowerCase() + ' ne varie plus.');
  }
  const lireAccords = () => segs.map(s => { const t = P.accord(s, m.cle), x = s.i ? rep.x(s.t) - 6 : s.k * rep.L; return `<button type="button" class="accord" data-k="${s.k}" data-i="${s.i}" data-t="${s.t}" style="left:${x.toFixed(1)}px;max-width:${(rep.L / (s.d < m.metre * T ? 2 : 1) - 4).toFixed(0)}px" aria-label="Mesure ${s.k + 1} : ${t}. Changer l’accord">${t}</button>`; }).join('');

  function dessiner() {
    accorderGroupe();
    P.options.noms = m.noms || facile;
    P.options.couleurs = facile ? couleursNotes() : null;
    rep = P.repere(m, ech());
    const lt = P.largeurTete(m), lg = m.mesures * rep.L + 2, ins = visibles();
    feuille.style.width = lt + lg + 40 + 'px';
    feuille.style.setProperty('--lt', lt + 'px');
    let h = `<div class="regle"><i class="coin"></i><div style="width:${lg}px">${Array.from({ length: m.mesures }, (_, k) => `<span style="left:${(k * rep.L).toFixed(1)}px">${k + 1}</span>`).join('')}${lireAccords()}</div></div>`;
    feuille.classList.toggle('grille', segs.length > 0);
    for (const k of ins) {
      const H = P.hauteur(k), p = m.pistes[k], solo = Object.values(m.pistes).some(x => x.solo);
      h += `<div class="rang${k === m.actif ? ' actif' : ''}${(solo ? !p.solo : p.muet) ? ' muet' : ''}" data-ins="${k}" style="--i:${p.c};height:${H}px"><div class="tete"><div class="nom"><button type="button" data-aller="${k}">${INS[k].nom}</button><button type="button" data-ligne="${k}" aria-label="${INS[k].nom} : ajouter un air, vider la ligne">⋯</button></div><svg width="${lt}" height="${H}" aria-hidden="true">${P.tete(m, k)}</svg></div><svg class="portee" width="${lg}" height="${H}" role="img" aria-label="${INS[k].nom}, ${p.notes.length} notes">${P.rangee(m, k, ech())}</svg>${!p.notes.length && aDesNotes(m) && !enreg ? `<button type="button" class="remplir" data-ligne="${k}">+ Ajouter un air</button>` : ''}</div>`;
    }
    feuille.innerHTML = h + '<i class="tetelecture"></i>';
    index = {};
    for (const r of $$('.rang', feuille)) {
      const x = index[r.dataset.ins] = new Map();
      for (const g of $$('.n:not(.suite)', r)) x.set(+g.dataset.t, x.has(+g.dataset.t) ? [...x.get(+g.dataset.t), g] : [g]);
    }
    feuille.classList.toggle('creme', m.papier === 'creme');
    scene.classList.toggle('creme', m.papier === 'creme');
    $('#vide').hidden = aDesNotes(m) || enreg || facile;
    placerCurseur();
    marquerChoix();
    marquerAccord();
  }
  function placerCurseur() {
    $$('.curseur', feuille).forEach(c => c.remove());
    const r = $(`.rang[data-ins="${m.actif}"]`, feuille);
    if (!r || !ecrire || facile || A.lecture.en || curseur >= A.longueur(m)) return;
    const c = el('i', { className: 'curseur' });
    c.style.left = P.largeurTete(m) + rep.x(curseur) - 5 + 'px';
    c.style.width = Math.max(14, Math.min(pas(), m.metre * T - curseur % (m.metre * T)) * ech() - 3) + 'px';
    r.append(c);
  }
  function voir(t, doux = true) {
    const x = P.largeurTete(m) + rep.x(Math.min(t, A.longueur(m) - 1)), a = vitre.scrollLeft, l = vitre.clientWidth;
    if (x < a + P.largeurTete(m) + 10 || x > a + l * .82) vitre.scrollTo({ left: Math.max(0, x - l * .45), behavior: doux && !calme ? 'smooth' : 'instant' });
    const r = $(`.rang[data-ins="${m.actif}"]`, feuille);
    if (r && (r.offsetTop < vitre.scrollTop + (segs.length ? 46 : 16) || r.offsetTop + r.offsetHeight > vitre.scrollTop + vitre.clientHeight)) vitre.scrollTo({ top: r.offsetTop - (segs.length ? 50 : 20), behavior: 'instant', left: undefined });
  }
  function change() {
    A.lecture.sale = true;
    dessiner();
    etats();
    garder();
  }

  /* ---------- écrire ---------- */
  function rallonger(t) {
    const M = m.metre * T;
    while (t >= A.longueur(m) && m.mesures < 64) m.mesures = Math.min(64, m.mesures + 4);
    return t < m.mesures * M;
  }
  function poser(ins, p, t, d, v) {
    const l = m.pistes[ins].notes;
    /* un souffleur ou une corde de basse : une seule note au même moment */
    const i = l.findIndex(n => n.t === t && (n.p === p || A.MONO[ins]));
    if (i >= 0) l.splice(i, 1);
    const n = { t, d, p, v: Math.round(v * 100) / 100 };
    l.push(n);
    l.sort((a, b) => a.t - b.t || (a.p > b.p ? 1 : -1));
    return n;
  }
  function inscrire(ins, hauteurs, src) {
    const maintenant = performance.now();
    if ((enreg || facile) && A.lecture.en) {
      const { brut } = A.position(), g = facile || grille() > 6 ? 6 : grille();
      if (brut < -g) return null;
      const total = A.longueur(m), t = Math.round(A.droit(Math.max(0, brut), m.swing) / g) * g, tt = t >= total ? (boucle ? t % total : null) : t;
      if (tt === null) return null;
      if (facile) nouvellePrise(ins, tt); else reprendre(ins);
      const notes = hauteurs.map(p => poser(ins, p, tt, g, intensite));
      notes.forEach(n => (A.lecture.tus ||= new Set()).add(n));
      change();
      return { notes, t: tt, t0: brut, g };
    }
    const ensemble = superposer || (dernier && dernier.ins === ins && !A.MONO[ins] && maintenant - dernier.quand < 90);
    const t = ensemble && dernier ? dernier.t : curseur;
    if (!rallonger(t)) { dire('64 mesures : la partition est pleine.'); return null; }
    if (!(ensemble && dernier)) avantChange();
    reprendre(ins);
    const notes = hauteurs.map(p => poser(ins, p, t, pas(), intensite));
    dernier = { ins, t, quand: ensemble && dernier ? dernier.quand : maintenant };
    curseur = superposer ? t : t + pas();
    rallonger(curseur);
    change();
    voir(t);
    return { notes, t, src };
  }

  /* ---------- jouer ---------- */
  const tenues = new Map(), voixSeule = {};
  function presser(id, ins, p, depuis) {
    A.reveiller();
    const piste = m.pistes[ins], g = A.reseau(m), hs = ins === 'batterie' ? [p] : ACCORDS[INS[ins].accords && !facile && !lumiere ? accord : ''][1].map(i => p + i).filter(h => h <= INS[ins].haut);
    if (!A.banques[A.banque(ins, piste)]) preparer(ins);
    if (A.MONO[ins]) voixSeule[ins]?.arreter(A.temps, .05);
    const voix = hs.map(h => A.jouer(g, ins, piste, h, lumiere ? .78 : intensite, A.temps, null)).filter(Boolean);
    if (A.MONO[ins]) voixSeule[ins] = voix[0];
    hs.forEach((h, i) => allumer(ins, h, 0, i ? null : depuis));
    const ecrit = !lumiere && (facile ? A.lecture.en : ecrire || enreg) ? inscrire(ins, hs, depuis) : null;
    tenues.set(id, { ins, hs, voix, t0: A.temps, ecrit });
    /* en lumières, la note tient sa durée écrite, même si le doigt s'en va */
    if (lumiere) tenues.get(id).dure = lumieres.frapper(p);
    else if (ecrit) envoler(ins, ecrit, depuis);
    else if (depuis) { const r = depuis.getBoundingClientRect(); etincelles(r.left + r.width / 2, r.top + r.height * .6, piste.c, 8); }
  }
  function relacher(id) {
    const x = tenues.get(id);
    if (!x) return;
    tenues.delete(id);
    x.hs.forEach(h => eteindre(x.ins, h));
    if (x.ins !== 'batterie') {
      /* une touche effleurée donne quand même une vraie note */
      const mini = x.dure || enreg || (facile && A.lecture.en) ? x.dure || .16 : Math.min(1.1, pas() * A.secondes(m));
      x.voix.forEach(v => v.arreter(Math.max(A.temps, x.t0 + mini)));
      if (x.ecrit?.g && A.lecture.en) {
        const fin = Math.round(A.droit(Math.max(0, A.position().brut), m.swing) / x.ecrit.g) * x.ecrit.g, debut = Math.round(A.droit(Math.max(0, x.ecrit.t0), m.swing) / x.ecrit.g) * x.ecrit.g;
        x.ecrit.notes.forEach(n => { n.d = Math.max(x.ecrit.g, fin - debut); });
        change();
      }
    }
  }
  function preparer(ins) {
    const nom = A.banque(ins, m.pistes[ins]);
    if (A.banques[nom]) return Promise.resolve();
    document.body.dataset.charge = nom;
    return A.charger(nom).then(() => { delete document.body.dataset.charge; }, () => { delete document.body.dataset.charge; dire('Le son de cet instrument ne s’est pas chargé. Vérifiez la connexion, puis réessayez.'); });
  }

  const touches = (ins, p) => ins === m.actif ? $$(`#jeu [data-p="${p}"]`) : [];
  function allumer(ins, p, ms = 0, celle) {
    const l = celle ? [celle] : touches(ins, p).slice(0, 1);
    for (const t of l) {
      t.classList.add('on');
      if (t.dataset.corde) vibrer(+t.dataset.corde, t);
      if (ms) setTimeout(() => t.classList.remove('on'), ms);
    }
    if (ins === m.actif && INS[ins].genre === 'vent') doigter(ins, p);
  }
  function eteindre(ins, p) { touches(ins, p).forEach(t => t.classList.remove('on')); }

  /* ---------- lecture ---------- */
  async function lire(avecEnreg = false) {
    A.reveiller();
    const qui = Object.entries(m.pistes).filter(([k, p]) => p.notes.length || (avecEnreg && k === m.actif)).map(([k]) => k);
    if (!qui.length) { if (facile) ouvrirListe(); else dire('Jouez d’abord quelques notes.'); return; }
    choisir(null);
    $('#lire').classList.add('attente');
    await Promise.all([...new Set([...qui, ...(facile ? [m.actif] : [])])].map(preparer));
    $('#lire').classList.remove('attente');
    const fin = Math.max(...qui.flatMap(k => m.pistes[k].notes.map(n => n.t + n.d)), 0), M = m.metre * T;
    let de = Math.floor((avecEnreg ? curseur : curseur >= Math.min(fin, A.longueur(m)) ? 0 : curseur) / M) * M;
    if (de >= A.longueur(m)) de = 0;
    enreg = avecEnreg;
    /* réécouter, c'est déjà un autre tour */
    if (!enreg && G.vivants(m).length && entendu === m.id + m.tour) { m.tour++; accorderGroupe(); if (vue) afficherJeu(); }
    entendu = m.id + m.tour;
    if (enreg) avantChange();
    curseurAvant = de;
    /* hors boucle, on s'arrête après la dernière mesure écrite */
    A.lancer(m, de, { boucle: boucle || facile, bout: enreg || facile ? A.longueur(m) : Math.min(A.longueur(m), Math.ceil(fin / M) * M), metronome: metro || enreg, decompte: enreg ? M : 0, fin: stop });
    document.body.classList.add('lecture');
    prise = null;
    dernier = null;
    dessiner();
    etats();
    if (facile && !vue) conseil();
    requestAnimationFrame(suivre);
  }
  let curseurAvant = 0, entendu = '';
  function stop() {
    const t = A.lecture.en ? Math.max(0, A.position().t) : 0, faisait = enreg;
    A.arreter();
    enreg = false;
    A.lecture.tus = null;
    document.body.classList.remove('lecture');
    $('#compte').textContent = '';
    curseur = faisait ? Math.ceil(t / T) * T : curseurAvant;
    if (curseur >= A.longueur(m)) curseur = 0;
    $$('.vive').forEach(g => g.classList.remove('vive'));
    dessiner();
    etats();
    garder();
    if (facile) conseil();
  }
  function suivre() {
    const L = A.lecture;
    if (!L.en) return;
    const { brut, t } = A.position(), tl = $('.tetelecture', feuille), lt = P.largeurTete(m), x = lt + rep.x(brut < 0 ? L.base : t);
    $('#compte').textContent = '';
    if (enreg && A.temps < L.depart) $('#compte').textContent = Math.max(1, m.metre - Math.ceil((L.depart - A.temps) / (A.secondes(m) * T)) + 1);
    const tour = L.premier + Math.floor(Math.max(0, brut) / L.bout);
    if (tour !== m.tour && G.vivants(m).length) { m.tour = tour; entendu = m.id + tour; dessiner(); if (vue === 'groupe') afficherJeu(); requestAnimationFrame(suivre); return; }
    if (facile) eclairer(Math.floor(t / (m.metre * T)), t);
    marquerAccord(t);
    if (tl) tl.style.transform = `translateX(${x.toFixed(1)}px)`;
    const l = vitre.clientWidth, but = Math.max(0, x - lt - (l - lt) * .38);
    if (Math.abs(vitre.scrollLeft - but) > l * 1.2) vitre.scrollLeft = but; else vitre.scrollLeft += (but - vitre.scrollLeft) * (calme ? 1 : .14);
    const frappes = new Set();
    while (L.file.length && L.file[0].q <= A.temps) {
      const { e, d } = L.file.shift(), ms = Math.max(110, d * 1000 - 30);
      for (const g of index[e.ins]?.get(e.n.t) || []) {
        g.classList.add('vive');
        setTimeout(() => g.classList.remove('vive'), ms);
        if (e.n.v > .3) { const r = g.getBoundingClientRect(), v = vitre.getBoundingClientRect(); if (r.left > v.left + lt && r.right < v.right && r.top > v.top - 10 && r.bottom < v.bottom + 20) etincelles(r.left + 12, r.top + r.height / 2, m.pistes[e.ins].c, 3 + Math.round(e.n.v * 4)); }
      }
      if (e.ins === m.actif && !tenues.size) allumer(e.ins, e.n.p, Math.min(ms, 420));
      frappes.add(e.ins);
    }
    if (vue === 'groupe') frappes.forEach(battre);
    requestAnimationFrame(suivre);
  }

  /* ---------- choisir et modifier une note ---------- */
  function choisir(c) {
    choix = c;
    $('#retouche').hidden = !c;
    scene.classList.toggle('choisie', !!c);
    if (c) {
      const n = m.pistes[c.ins].notes[c.i], b = c.ins === 'batterie';
      $('#r-nom').textContent = b ? FUTS[n.p][0] : P.nommer(n.p, m.cle);
      $$('#retouche [data-r=haut],#retouche [data-r=bas]').forEach(x => { x.hidden = b; });
      intensite = n.v;
      triolet = n.d % 3 !== 0;
      pointe = !triolet && [36, 18, 9].includes(n.d);
      const d = pointe ? n.d / 1.5 : n.d;
      if ([48, 24, 12, 6, 3].includes(d)) duree = d;
      etats();
    }
    marquerChoix();
  }
  function marquerChoix() {
    $$('.choisie', feuille).forEach(g => g.classList.remove('choisie'));
    if (!choix) return;
    $$(`.rang[data-ins="${choix.ins}"] .n`, feuille).filter(g => g.dataset.i.split(',').includes(String(choix.i))).forEach(g => g.classList.add('choisie'));
  }
  function retoucher(f, son = true) {
    if (!choix) return false;
    const l = m.pistes[choix.ins].notes, n = l[choix.i];
    avantChange();
    reprendre(choix.ins);
    f(n, l);
    l.sort((a, b) => a.t - b.t || (a.p > b.p ? 1 : -1));
    const i = l.indexOf(n), ins = choix.ins;
    choix = i >= 0 ? { ins, i } : null;
    change();
    choisir(choix);
    if (son && choix) ecouter(ins, n);
    return true;
  }
  function ecouter(ins, n) { A.reveiller(); preparer(ins).then(() => A.jouer(A.reseau(m), ins, m.pistes[ins], n.p, n.v, A.temps, Math.min(1, n.d * A.secondes(m)))); allumer(ins, n.p, 260); }

  vitre.addEventListener('click', e => {
    const ligne = e.target.closest('[data-ligne]');
    if (ligne) { ouvrirLigne(ligne.dataset.ligne); return; }
    const aller = e.target.closest('[data-aller]');
    if (aller) { vue = ''; activer(aller.dataset.aller); return; }
    const ac = e.target.closest('.accord');
    if (ac) { ouvrirAccord(+ac.dataset.k, +ac.dataset.i); return; }
    const r = e.target.closest('.rang');
    if (!r) { const g = e.target.closest('.regle div'); if (g && !A.lecture.en) { curseur = Math.floor(rep.t(e.clientX - g.getBoundingClientRect().left) / (m.metre * T)) * m.metre * T; choisir(null); placerCurseur(); } return; }
    const ins = r.dataset.ins, g = e.target.closest('.n');
    if (A.lecture.en) return;
    if (g) {
      const y = e.clientY - r.getBoundingClientRect().top, ys = g.dataset.y.split(',').map(Number), k = ys.reduce((a, v, i) => Math.abs(v - y) < Math.abs(ys[a] - y) ? i : a, 0);
      if (ins !== m.actif) activer(ins, true);
      choisir({ ins, i: +g.dataset.i.split(',')[k] });
      ecouter(ins, m.pistes[ins].notes[choix.i]);
      return;
    }
    const s = e.target.closest('.portee');
    if (!s) return;
    const t = rep.t(e.clientX - s.getBoundingClientRect().left + 4);
    curseur = Math.floor(t / grille() + .15) * grille();
    dernier = null;
    choisir(null);
    if (ins !== m.actif) activer(ins, true); else { placerCurseur(); etats(); }
  });
  $('#retouche').addEventListener('click', e => {
    const b = e.target.closest('[data-r]');
    if (!b || !choix) return;
    const i = INS[choix.ins], g = grille();
    ({
      haut: () => retoucher(n => { n.p = Math.min(i.haut, n.p + 1); }),
      bas: () => retoucher(n => { n.p = Math.max(i.bas, n.p - 1); }),
      avant: () => retoucher(n => { n.t = Math.max(0, n.t - g); }, false),
      apres: () => retoucher(n => { rallonger(n.t + g); n.t = Math.min(A.longueur(m) - 1, n.t + g); }, false),
      sup: () => retoucher((n, l) => { l.splice(l.indexOf(n), 1); }, false),
      fin: () => choisir(null)
    })[b.dataset.r]();
  });

  /* ---------- surfaces de jeu ---------- */
  const jeu = $('#jeu'), vues = {};
  const noire = p => [1, 3, 6, 8, 10].includes(p % 12);
  function dansGamme(p) { const g = GAMMES[m.gamme][1]; return g ? g.includes(((p - m.cle * 7) % 12 + 12) % 12) : false; }
  const tonique = p => ((p - m.cle * 7) % 12 + 12) % 12 === (m.gamme === 'bluesm' ? 9 : 0);
  const marque = p => m.gamme && dansGamme(p) ? tonique(p) ? ' bonne tonique' : ' bonne' : '';

  function activer(ins, ici = false) {
    relacherTout();
    m.actif = ins;
    /* chaque piste reprend là où elle s'arrête : un nouvel instrument se pose donc dès le début */
    if (!ici && !A.lecture.en) curseur = m.pistes[ins].bloc ? 0 : Math.max(0, ...m.pistes[ins].notes.map(n => n.t + n.d));
    if (!ici && !A.lecture.en && !facile) rallonger(curseur);
    dernier = null;
    if (choix && choix.ins !== ins) choisir(null);
    afficherJeu();
    dessiner();
    voir(curseur, false);
    etats();
    montrerOnglet();
    garder();
    preparer(ins);
  }
  function montrerOnglet() {
    const z = $('#instruments'), b = $('[aria-selected=true]', z);
    if (b) z.scrollLeft = b.offsetLeft - z.offsetLeft - (z.clientWidth - b.offsetWidth) / 2;
  }
  function afficherJeu() {
    const ins = m.actif, i = INS[ins], L = jeu.clientWidth || innerWidth, c = m.pistes[ins].c;
    jeu.style.setProperty('--i', c);
    if (vue && !lumiere) { vue === 'groupe' ? afficherGroupe() : afficherAccord(); return; }
    jeu.className = i.genre + (i.lames ? ' lames' : '') + ' ' + ins;
    let tete = '', corps = '';
    if (facile && !lumiere) { afficherFacile(ins, i); return; }
    const voulu = lumiere?.etendue;
    if (i.genre === 'clavier' || i.genre === 'vent') {
      const place = i.genre === 'vent' && !(voulu && L < 600) ? L - (L < 600 ? 104 : 250) : L, n = voulu ? Math.max(8, Array.from({ length: voulu[1] - voulu[0] + 1 }, (_, k) => voulu[0] + k).filter(p => !noire(p)).length + noire(voulu[0]) + noire(voulu[1])) : borne(Math.floor(place / (L < 600 ? i.genre === 'vent' ? 44 : 39 : i.genre === 'vent' ? 56 : 48)), 6, 29);
      let de = voulu ? voulu[0] : vues[ins] ?? i.vue;
      while (noire(de)) de--;
      const blanches = [];
      for (let p = de; blanches.length < n && p <= i.haut; p++) if (!noire(p)) blanches.push(p);
      for (let p = blanches[0] - 1; blanches.length < n && p >= i.bas; p--) if (!noire(p)) blanches.unshift(p);
      vues[ins] = blanches[0];
      const k = blanches.length, a = blanches[0], b = blanches.at(-1);
      tete = decaler(P.nommer(a, m.cle), P.nommer(b, m.cle), a > i.bas + (noire(i.bas) ? 1 : 0), b < i.haut - (noire(i.haut) ? 1 : 0));
      corps = blanches.map((p, j) => bouton(p, `blanche${marque(p)}`, `left:${j * 100 / k}%;width:${100 / k}%`)).join('');
      const w = (i.genre === 'vent' ? 74 : 62) / k;
      for (let p = Math.max(i.bas, a - 1); p < b; p++) if (noire(p)) corps += bouton(p, `noire${marque(p)}`, `left:${Math.max(w / 2, blanches.indexOf(p + 1) * 100 / k).toFixed(3)}%;width:${w}%`);
      corps = `<div class="touches">${corps}</div>`;
      if (i.genre === 'vent') corps = `<div class="doigte" id="doigte" aria-hidden="true">${ins === 'saxophone' ? DOIGTE_SAX : DOIGTE_TROMPETTE}</div>` + corps;
    } else if (i.genre === 'cordes') {
      const n = borne(Math.floor((L - 24) / (L < 600 ? 46 : 62)), 6, 13), max = 13 - n, couvre = d => voulu ? Array.from({ length: voulu[1] - voulu[0] + 1 }, (_, k) => voulu[0] + k).filter(p => i.cordes.some(v => p >= v + d && p < v + d + n)).length : 0;
      const de = voulu ? Array.from({ length: max + 1 }, (_, d) => d).reduce((a, d) => couvre(d) > couvre(a) ? d : a, 0) : borne(vues[ins] ?? 0, 0, max);
      vues[ins] = de;
      tete = decaler(de ? 'Case ' + de : 'À vide', 'case ' + (de + n - 1), de > 0, de < max);
      corps = `<div class="manche" style="--n:${n}">` + Array.from({ length: n }, (_, j) => `<i class="case${de + j === 0 ? ' sillet' : ''}${[3, 5, 7, 9].includes(de + j) ? ' repere' : de + j === 12 ? ' repere deux' : ''}" style="left:${j * 100 / n}%;width:${100 / n}%"><small>${de + j || ''}</small></i>`).join('')
        + i.cordes.map((vide, s) => `<div class="corde" style="--s:${s};--ns:${i.cordes.length}">${Array.from({ length: n }, (_, j) => { const p = vide + de + j; return p <= i.haut ? bouton(p, `fret${marque(p)}`, '', `data-corde="${s}" data-x="${(j + .5) / n}"`) : '<span></span>'; }).join('')}</div>`).join('') + '<canvas id="cordes" aria-hidden="true"></canvas></div>';
    } else {
      tete = '<span class="vue">Touchez les fûts et les cymbales</span>';
      corps = `<div class="kit">${Object.entries(FUTS).map(([k, [nom, x, y, w, g]]) => `<button type="button" tabindex="-1" class="${g}" data-p="${k}" style="left:${x}%;top:${y}%;width:${w}%" aria-label="${nom}"><span>${nom}</span></button>`).join('')}</div>`;
    }
    const options = (o, v) => Object.entries(o).map(([k, [nom]]) => `<option value="${k}"${k === String(v) ? ' selected' : ''}>${nom}</option>`).join('');
    jeu.innerHTML = `<div class="jeu-tete">${tete}${i.accords ? `<select id="accord" aria-label="Jouer une note ou un accord">${options(ACCORDS, accord)}</select>` : ''}${ins === 'trompette' ? `<select id="son" aria-label="Son de la trompette"><option value="">Ouverte</option><option value="sourdine"${m.pistes.trompette.son ? ' selected' : ''}>Avec sourdine</option></select>` : ''}${i.genre === 'futs' ? '' : `<select id="gamme" aria-label="Montrer les notes qui sonnent bien">${options(GAMMES, m.gamme)}</select>`}</div><div class="corps">${corps}</div>`;
    if (i.genre === 'cordes') preparerCordes(i.cordes.length);
  }
  const bouton = (p, k, style, plus = '') => `<button type="button" tabindex="-1" class="${k}" data-p="${p}" style="${style}" ${plus} aria-label="${P.nommer(p, m.cle)}"><span>${P.nommer(p, m.cle, p % 12 === 0)}</span></button>`;
  const decaler = (a, b, g, d) => `<div class="decaler"><button type="button" data-oct="-1" aria-label="Plus grave"${g ? '' : ' disabled'}>◀</button><span class="vue">${a} – ${b}</span><button type="button" data-oct="1" aria-label="Plus aigu"${d ? '' : ' disabled'}>▶</button></div>`;
  function glisserVue(s) {
    const i = INS[m.actif];
    vues[m.actif] = i.genre === 'cordes' ? vues[m.actif] + s * 3 : borne(vues[m.actif] + s * 12, i.bas, i.haut - 12);
    afficherJeu();
  }
  jeu.addEventListener('click', e => {
    const o = e.target.closest('[data-oct]');
    if (o) glisserVue(+o.dataset.oct);
    /* lecteurs d'écran : un clic sans pointeur */
    const t = e.target.closest('[data-p]');
    if (t && e.detail === 0) { presser('clic', m.actif, valeur(t), t); setTimeout(() => relacher('clic'), 200); }
  });
  jeu.addEventListener('change', e => {
    if (e.target.id === 'accord') accord = e.target.value;
    if (e.target.id === 'gamme') { m.gamme = e.target.value; afficherJeu(); garder(); }
    if (e.target.id === 'son') { m.pistes.trompette.son = e.target.value; garder(); preparer('trompette'); }
  });
  const valeur = t => m.actif === 'batterie' ? t.dataset.p : +t.dataset.p;
  const sous = e => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('#jeu [data-p]'); return t || null; };
  const doigts = new Map();
  jeu.addEventListener('pointerdown', e => {
    const t = e.target.closest('[data-p]');
    if (!t || e.button > 0) return;
    e.preventDefault();
    if (t.hasPointerCapture?.(e.pointerId)) t.releasePointerCapture(e.pointerId);
    doigts.set(e.pointerId, t);
    presser(e.pointerId, m.actif, valeur(t), t);
  });
  addEventListener('pointermove', e => {
    if (!doigts.has(e.pointerId)) return;
    const t = sous(e);
    if (t === doigts.get(e.pointerId)) return;
    relacher(e.pointerId);
    doigts.set(e.pointerId, t);
    if (t) presser(e.pointerId, m.actif, valeur(t), t);
  });
  for (const f of ['pointerup', 'pointercancel']) addEventListener(f, e => { if (doigts.delete(e.pointerId)) relacher(e.pointerId); });
  jeu.addEventListener('contextmenu', e => e.preventDefault());
  function relacherTout() { [...tenues.keys()].forEach(relacher); doigts.clear(); }
  addEventListener('blur', relacherTout);

  /* doigtés réels : saxophone ténor et trompette sont des instruments en si♭ */
  const DOIGTE_SAX = '<svg viewBox="0 0 80 150"><path class="corps-sax" d="M8 16c8-9 22-10 27 2l12 82c2 16 5 24 12 24s8-7 7-17l-2-20c5-1 9-4 12-8 4 14 4 30 1 44-3 14-9 22-20 22-14 0-21-10-24-30L22 30c-1-7-6-8-11-6z"/></svg><div><i data-k="oct"></i><i data-k="1"></i><i data-k="2"></i><i data-k="3"></i><hr><i data-k="4"></i><i data-k="5"></i><i data-k="6"></i></div><b></b>';
  const DOIGTE_TROMPETTE = '<svg viewBox="0 0 150 70"><path class="corps-sax" d="M2 30h98c14 0 26-8 40-22v52c-14-14-26-22-40-22H2zM44 38c-4 12 2 22 14 22h28c12 0 18-10 14-22h-6c2 8 0 15-8 15H58c-8 0-10-7-8-15z"/></svg><div><i data-k="1"></i><i data-k="2"></i><i data-k="3"></i></div><b></b>';
  const SAX = { 58: ['123456', 'Si♭ grave'], 59: ['123456', 'Si grave'], 60: ['123456', 'Do grave'], 61: ['123456', 'Do♯ grave'], 62: ['123456'], 63: ['123456', 'Mi♭'], 64: ['12345'], 65: ['1234'], 66: ['1235'], 67: ['123'], 68: ['123', 'Sol♯'], 69: ['12'], 70: ['1', 'Si♭'], 71: ['1'], 72: ['2'], 73: [''] };
  const PISTONS = { 54: '123', 55: '13', 56: '23', 57: '12', 58: '1', 59: '2', 60: '', 61: '123', 62: '13', 63: '23', 64: '12', 65: '1', 66: '2', 67: '', 68: '23', 69: '12', 70: '1', 71: '2', 72: '', 73: '12', 74: '1', 75: '2', 76: '', 77: '1', 78: '2', 79: '', 80: '23', 81: '12', 82: '1', 83: '2', 84: '' };
  function doigter(ins, p) {
    const d = $('#doigte');
    if (!d) return;
    let cles, mot = '';
    if (ins === 'saxophone') {
      const e = p + 14, haut = e > 73;
      [cles, mot = ''] = e > 85 ? ['', 'Clés de paume'] : SAX[haut ? e - 12 : e] || [''];
      cles = (haut ? 'o' : '') + cles;
    } else { cles = PISTONS[p + 2] ?? ''; mot = cles ? '' : 'À vide'; }
    $$('i', d).forEach(i => i.classList.toggle('on', i.dataset.k === 'oct' ? cles[0] === 'o' : cles.includes(i.dataset.k)));
    $('b', d).textContent = mot;
  }

  /* cordes qui vibrent */
  let cordes = [], toile, pinceau, enVibration = false;
  function preparerCordes(n) {
    toile = $('#cordes');
    const r = toile.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    toile.width = r.width * d; toile.height = r.height * d;
    pinceau = toile.getContext('2d');
    pinceau.setTransform(d, 0, 0, d, 0, 0);
    cordes = Array.from({ length: n }, (_, s) => ({ y: (s + .5) / n * r.height, e: m.actif === 'contrebasse' ? 2 + s * .9 : .9 + s * .42, a: 0, x: 0, t: 0 }));
    tracerCordes(0);
  }
  function vibrer(s, t) {
    const c = cordes[s];
    if (!c) return;
    Object.assign(c, { a: calme ? 0 : m.actif === 'contrebasse' ? 7 : 4.5, x: +t.dataset.x, t: performance.now() });
    if (!enVibration) { enVibration = true; requestAnimationFrame(tracerCordes); }
  }
  function tracerCordes(t) {
    if (!pinceau || !toile.isConnected) { enVibration = false; return; }
    const r = toile.getBoundingClientRect();
    let vit = false;
    pinceau.clearRect(0, 0, r.width, r.height);
    for (const c of cordes) {
      const age = (t - c.t) / 1000, a = c.a * Math.exp(-age * 3.2), x0 = c.x * r.width, o = Math.sin(age * 95) * a;
      if (a > .15) vit = true;
      pinceau.beginPath();
      pinceau.moveTo(0, c.y);
      pinceau.lineTo(a > .15 ? x0 : r.width, c.y);
      if (a > .15) pinceau.quadraticCurveTo((x0 + r.width) / 2, c.y + o * 2, r.width, c.y);
      pinceau.lineWidth = c.e;
      pinceau.strokeStyle = a > .15 ? m.pistes[m.actif].c : '#cdbf9f';
      pinceau.shadowColor = m.pistes[m.actif].c;
      pinceau.shadowBlur = a * 2.5;
      pinceau.stroke();
    }
    enVibration = vit;
    if (vit) requestAnimationFrame(tracerCordes);
  }

  /* ---------- lumière : étincelles, ondes, notes qui s'envolent ---------- */
  const ciel = $('#eclats'), c2 = ciel.getContext('2d');
  let grains = [], anime = false;
  function tailleCiel() { const d = Math.min(2, devicePixelRatio || 1); ciel.width = innerWidth * d; ciel.height = innerHeight * d; c2.setTransform(d, 0, 0, d, 0, 0); }
  function animer() { if (!anime) { anime = true; requestAnimationFrame(briller); } }
  function etincelles(x, y, c, n) {
    if (calme) return;
    for (let i = 0; i < n && grains.length < 260; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 130; grains.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, t: 0, l: .35 + Math.random() * .4, c, r: .8 + Math.random() * 1.8 }); }
    animer();
  }
  const onde = (x, y, c) => { if (!calme) { grains.push({ onde: true, x, y, t: 0, l: .5, c }); animer(); } };
  function envoler(ins, ecrit, depuis) {
    const g = (index[ins]?.get(ecrit.t) || [])[0];
    if (!g) return;
    g.classList.add('neuve');
    if (calme) return;
    /* la partition défile peut-être : on vise la note au moment d'arriver */
    const a = depuis ? depuis.getBoundingClientRect() : jeu.getBoundingClientRect(), x0 = a.left + a.width / 2, y0 = a.top + a.height * .4;
    etincelles(x0, y0, m.pistes[ins].c, 6);
    grains.push({ vol: true, x0, y0, x: x0, y: y0, cible: () => (index[ins]?.get(ecrit.t) || [])[0]?.getBoundingClientRect(), t: 0, l: .3, c: m.pistes[ins].c });
    animer();
  }
  let avantT = 0;
  function briller(t) {
    const dt = Math.min(.04, (t - avantT) / 1000 || .016);
    avantT = t;
    c2.clearRect(0, 0, innerWidth, innerHeight);
    c2.globalCompositeOperation = 'lighter';
    const nes = [];
    grains = grains.filter(g => {
      g.t += dt;
      const k = g.t / g.l;
      if (k >= 1) { if (g.vol) nes.push(g); return false; }
      c2.fillStyle = c2.strokeStyle = g.c;
      if (g.vol) {
        const r = g.cible(), q = k * k * (3 - 2 * k);
        if (!r) return false;
        g.x1 = r.left + 12; g.y1 = r.top + r.height / 2;
        const mx = (g.x0 + g.x1) / 2, my = Math.min(g.y0, g.y1) - 46, x = (1 - q) ** 2 * g.x0 + 2 * (1 - q) * q * mx + q * q * g.x1, y = (1 - q) ** 2 * g.y0 + 2 * (1 - q) * q * my + q * q * g.y1;
        c2.globalAlpha = .9; c2.lineWidth = 3; c2.beginPath(); c2.moveTo(g.x, g.y); c2.lineTo(x, y); c2.stroke();
        c2.beginPath(); c2.arc(x, y, 5, 0, 6.3); c2.fill();
        c2.globalAlpha = .25; c2.beginPath(); c2.arc(x, y, 12, 0, 6.3); c2.fill();
        if (Math.random() < .8) nes.push({ x, y, vx: (Math.random() - .5) * 40, vy: (Math.random() - .5) * 40, t: 0, l: .35, c: g.c, r: 1.3 });
        g.x = x; g.y = y;
      } else if (g.onde) { c2.globalAlpha = (1 - k) * .8; c2.lineWidth = 2; c2.beginPath(); c2.arc(g.x, g.y, 6 + k * 30, 0, 6.3); c2.stroke(); }
      else { g.vy += 240 * dt; g.x += g.vx * dt; g.y += g.vy * dt; c2.globalAlpha = 1 - k; c2.beginPath(); c2.arc(g.x, g.y, g.r, 0, 6.3); c2.fill(); }
      return true;
    });
    for (const g of nes) if (g.vol && g.x1) { onde(g.x1, g.y1, g.c); etincelles(g.x1, g.y1, g.c, 10); } else if (!g.vol) grains.push(g);
    c2.globalAlpha = 1;
    c2.globalCompositeOperation = 'source-over';
    anime = grains.length > 0;
    if (anime) requestAnimationFrame(briller); else c2.clearRect(0, 0, innerWidth, innerHeight);
  }

  /* ---------- commandes ---------- */
  function etats() {
    $('#instruments').replaceChildren(...Object.entries(INS).map(([k, i]) => {
      const p = m.pistes[k], b = el('button', { type: 'button', innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true">${i.icone}</svg><span>${i.nom}</span>` });
      b.style.setProperty('--i', p.c);
      b.dataset.ins = k;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', !vue && k === m.actif);
      b.classList.toggle('plein', p.notes.length > 0);
      b.classList.toggle('vivant', p.bloc > 0);
      b.classList.toggle('muet', p.muet);
      return b;
    }));
    const gr = el('button', { type: 'button', className: 'tous', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="4" width="4.500" height="4.500" rx="1.200"/><rect class="p" x="9.800" y="4" width="4.500" height="4.500" rx="1.200"/><rect x="16" y="4" width="4.500" height="4.500" rx="1.200"/><rect class="p" x="3.500" y="10" width="4.500" height="4.500" rx="1.200"/><rect x="9.800" y="10" width="4.500" height="4.500" rx="1.200"/><rect x="16" y="10" width="4.500" height="4.500" rx="1.200"/><rect x="3.500" y="16" width="4.500" height="4.500" rx="1.200"/><rect x="9.800" y="16" width="4.500" height="4.500" rx="1.200"/><rect class="p" x="16" y="16" width="4.500" height="4.500" rx="1.200"/></svg><span>Le groupe</span>' });
    gr.dataset.groupe = '';
    gr.setAttribute('role', 'tab');
    gr.setAttribute('aria-selected', !!vue);
    const lu = el('button', { type: 'button', className: 'tous', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20.500h18M7 20.500v-5M12 20.500v-5M17 20.500v-5"/><rect class="p" x="5" y="8" width="4" height="5" rx="1.300"/><rect class="p" x="10" y="3" width="4" height="7" rx="1.300"/><rect class="p" x="15" y="6.500" width="4" height="5" rx="1.300"/></svg><span>Lumières</span>' });
    lu.dataset.lumieres = '';
    lu.setAttribute('aria-haspopup', 'dialog');
    $('#instruments').prepend(gr, lu);
    $('#tempo b').textContent = m.tempo;
    $('#tempo small').textContent = TEMPOS.find(x => m.tempo < x[0])[1];
    $('#lire').classList.toggle('on', A.lecture.en && !enreg);
    $('#lire').setAttribute('aria-label', A.lecture.en ? 'Arrêter' : 'Écouter');
    const pr = (s, v) => $(s).setAttribute('aria-pressed', !!v);
    pr('#enregistrer', enreg); pr('#boucle', boucle); pr('#metro', metro); pr('#ecrire', ecrire); pr('#point', pointe); pr('#triolet', triolet); pr('#superposer', superposer);
    $('#ecrire span').textContent = ecrire ? 'J’écris' : 'Je joue';
    $$('[data-d]').forEach(b => b.setAttribute('aria-checked', !triolet && +b.dataset.d === duree));
    $('#annuler').disabled = !passe.length;
    $('#retablir').disabled = !futur.length;
    $('#intensite').value = Math.round(intensite * 100);
    $('#nuance').textContent = P.NUANCES.reduce((a, b) => Math.abs(b[0] - intensite) < Math.abs(a[0] - intensite) ? b : a)[1];
    $('#titre').value !== m.titre && ($('#titre').value = m.titre);
    document.title = (m.titre || 'Le studio') + ' · Composez votre jazz';
    $('#g-tempo').value = m.tempo; $('#o-tempo').textContent = m.tempo;
    $('#g-swing').value = m.swing; $('#o-swing').textContent = m.swing < 10 ? 'droit' : m.swing < 50 ? 'léger' : m.swing < 85 ? 'bien balancé' : 'ternaire';
    $('#o-mesures').textContent = m.mesures + (m.mesures > 1 ? ' mesures' : ' mesure');
    $('#g-volume').value = Math.round(m.volume * 100);
    $('#g-ambiance').value = m.ambiance;
    $('#g-cle').value = m.cle;
    $('#g-noms').checked = m.noms;
    $('#b-style b').textContent = m.style || 'Choisir';
    $('#b-mode').setAttribute('aria-pressed', facile);
    $$('#g-metre button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === m.metre));
    $$('#g-papier button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === m.papier));
  }
  function mixage() {
    $('#mixage').replaceChildren(...Object.entries(INS).map(([k, i]) => {
      const p = m.pistes[k], li = el('li'), c = el('input', { type: 'color', value: p.c }), v = el('input', { type: 'range', min: 0, max: 120, value: p.vol * 100 }), mu = el('button', { type: 'button', textContent: 'M', title: 'Couper' }), so = el('button', { type: 'button', textContent: 'S', title: 'Entendre seul' });
      c.setAttribute('aria-label', 'Couleur : ' + i.nom);
      v.setAttribute('aria-label', 'Volume : ' + i.nom);
      mu.setAttribute('aria-label', 'Couper : ' + i.nom); mu.setAttribute('aria-pressed', p.muet);
      so.setAttribute('aria-label', 'Entendre seul : ' + i.nom); so.setAttribute('aria-pressed', p.solo);
      c.addEventListener('input', () => { p.c = c.value; if (k === m.actif) jeu.style.setProperty('--i', p.c); dessiner(); etats(); garder(); });
      v.addEventListener('input', () => { p.vol = v.value / 100; A.reseau(m); garder(); });
      mu.addEventListener('click', () => { p.muet = !p.muet; A.reseau(m); mixage(); change(); });
      so.addEventListener('click', () => { p.solo = !p.solo; A.reseau(m); mixage(); change(); });
      li.append(c, el('span', { textContent: i.nom }), v, mu, so);
      return li;
    }));
  }

  const clic = (s, f) => $(s).addEventListener('click', f);
  $('#instruments').addEventListener('click', e => { if (e.target.closest('[data-lumieres]')) { ouvrirLumieres(); return; } if (e.target.closest('[data-groupe]')) { montrer('groupe'); return; } const b = e.target.closest('[data-ins]'); if (b && (vue || b.dataset.ins !== m.actif)) { const ici = b.dataset.ins === m.actif; vue = ''; activer(b.dataset.ins, ici); } });
  clic('#lire', () => A.lecture.en ? stop() : lire());
  clic('#enregistrer', () => A.lecture.en ? stop() : lire(true));
  clic('#debut', () => { if (A.lecture.en) { stop(); } curseur = 0; dernier = null; choisir(null); placerCurseur(); vitre.scrollTo({ left: 0, behavior: calme ? 'instant' : 'smooth' }); });
  clic('#boucle', () => { boucle = !boucle; A.lecture.boucle = boucle; etats(); });
  clic('#metro', () => { metro = !metro; A.lecture.metronome = metro || enreg; etats(); });
  clic('#annuler', () => revenir(passe, futur));
  clic('#retablir', () => revenir(futur, passe));
  clic('#ecrire', () => { ecrire = !ecrire; choisir(null); etats(); placerCurseur(); dire(ecrire ? 'Chaque note jouée s’écrit sur la partition.' : 'Jouez librement : rien ne s’écrit.'); });
  const surNote = () => choix && retoucher(n => { n.d = pas(); });
  $('.durees').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; duree = +b.dataset.d; triolet = false; if (duree === 48 || duree === 3) pointe = false; etats(); surNote() || placerCurseur(); });
  clic('#point', () => { pointe = !pointe && duree !== 48 && duree !== 3; triolet = false; etats(); surNote() || placerCurseur(); });
  clic('#triolet', () => { triolet = !triolet; pointe = false; if (!triolet && !choix) curseur = Math.round(curseur / 3) * 3; etats(); surNote() || placerCurseur(); });
  clic('#silence', () => { choisir(null); dernier = null; curseur += pas(); if (!rallonger(curseur)) curseur -= pas(); change(); voir(curseur); });
  clic('#superposer', () => { superposer = !superposer; if (!superposer && dernier) curseur = dernier.t + pas(); dernier = null; etats(); placerCurseur(); dire(superposer ? 'Les notes s’empilent au même endroit.' : 'Les notes se suivent.'); });
  clic('#effacer', () => {
    if (choix) { retoucher((n, l) => { l.splice(l.indexOf(n), 1); }, false); return; }
    const l = m.pistes[m.actif].notes, t = Math.max(-1, ...l.filter(n => n.t < curseur).map(n => n.t));
    if (t < 0) { dire('Rien à effacer avant le curseur.'); return; }
    avantChange();
    reprendre(m.actif);
    m.pistes[m.actif].notes = l.filter(n => n.t !== t);
    curseur = t; dernier = null;
    change(); voir(t);
  });
  $('#intensite').addEventListener('input', e => { intensite = e.target.value / 100; if (choix) m.pistes[choix.ins].notes[choix.i].v = intensite; etats(); });
  $('#intensite').addEventListener('change', () => { if (choix) { const n = m.pistes[choix.ins].notes[choix.i]; reprendre(choix.ins); change(); ecouter(choix.ins, n); } });
  for (const b of $$('[data-zoom]')) b.addEventListener('click', () => { m.zoom = borne(m.zoom * (b.dataset.zoom > 0 ? 1.2 : 1 / 1.2), .6, 2.4); dessiner(); voir(curseur, false); garder(); });
  const tempo = v => { A.rebaser(() => { m.tempo = borne(Math.round(v), 40, 280); }); etats(); garder(); };
  for (const b of $$('[data-tempo]')) b.addEventListener('click', () => tempo(m.tempo + +b.dataset.tempo));
  $('#tempo').addEventListener('click', () => panneau(true));
  $('#g-tempo').addEventListener('input', e => tempo(+e.target.value));
  $('#g-swing').addEventListener('input', e => { m.swing = +e.target.value; A.lecture.sale = true; etats(); garder(); });
  let coups = [];
  clic('#battre', () => { const t = performance.now(); if (t - coups.at(-1) > 2200) coups = []; coups.push(t); coups = coups.slice(-6); if (coups.length > 2) tempo(60000 * (coups.length - 1) / (t - coups[0])); else dire('Continuez à taper en rythme…'); });
  $('#g-metre').addEventListener('click', e => { const v = +e.target.dataset.v; if (!v || v === m.metre) return; if (A.lecture.en) stop(); m.metre = v; change(); });
  for (const b of $$('[data-mes]')) b.addEventListener('click', () => {
    const v = borne(m.mesures + +b.dataset.mes, 1, 64), M = m.metre * T;
    if (v < m.mesures && Object.values(m.pistes).some(p => p.notes.some(n => n.t >= v * M))) { dire('La dernière mesure contient des notes : effacez-les d’abord.'); return; }
    if (A.lecture.en) stop();
    avantChange(); m.mesures = v; curseur = Math.min(curseur, v * M - T); change();
  });
  $('#g-volume').addEventListener('input', e => { m.volume = e.target.value / 100; A.reseau(m); garder(); });
  $('#g-ambiance').addEventListener('change', e => { m.ambiance = e.target.value; A.reseau(m); garder(); });
  $('#g-cle').append(...TONS.map(([v, t]) => el('option', { value: v, textContent: t })));
  $('#g-cle').addEventListener('change', e => { m.cle = +e.target.value; afficherJeu(); change(); });
  $('#g-papier').addEventListener('click', e => { if (e.target.dataset.v) { m.papier = e.target.dataset.v; change(); } });
  $('#titre').addEventListener('input', e => { m.titre = e.target.value; document.title = (m.titre || 'Le studio') + ' · Composez votre jazz'; garder(); });
  $('#g-noms').addEventListener('change', e => { m.noms = e.target.checked; change(); });
  function panneau(v) { document.body.classList.toggle('panneau', v); $('#b-reglages').setAttribute('aria-expanded', v); setTimeout(() => { afficherJeu(); }, 30); }
  clic('#b-reglages', () => panneau(!document.body.classList.contains('panneau')));
  clic('#reglages .fermer', () => panneau(false));

  /* ---------- partager, exporter ---------- */
  const base64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const octets = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function passer(b, F) {
    const l = new Blob([b]).stream().pipeThrough(F).getReader(), o = [];
    let n = 0;
    for (;;) {
      const { done, value } = await l.read();
      if (done) break;
      if ((n += value.length) > 2e6) throw new Error('trop gros');
      o.push(value);
    }
    return new Uint8Array(await new Blob(o).arrayBuffer());
  }
  async function lien() {
    const x = { ...m, id: undefined, zoom: undefined, pistes: Object.fromEntries(Object.entries(m.pistes).filter(([, p]) => p.notes.length || p.bloc).map(([k, p]) => [k, p.bloc ? { ...p, notes: [] } : p])) }, b = new TextEncoder().encode(JSON.stringify(x));
    const z = window.CompressionStream ? 'z' + base64Long(await passer(b, new CompressionStream('deflate-raw'))) : 'j' + base64Long(b);
    return location.origin + location.pathname + '#m=' + z;
  }
  const base64Long = b => { let s = ''; for (let i = 0; i < b.length; i += 3000) s += base64(b.slice(i, i + 3000)); return s; };
  async function depuisLien() {
    const x = location.hash.match(/^#m=([zj])([\w-]+)$/);
    if (!x) return null;
    try {
      const b = octets(x[2]);
      if (b.length > 2e5) return null;
      const t = x[1] === 'z' ? await passer(b, new DecompressionStream('deflate-raw')) : b;
      const r = relire(JSON.parse(new TextDecoder().decode(t)));
      r.id = neuf().id;
      return r;
    } catch { dire('Ce lien est abîmé : le morceau n’a pas pu être lu.'); return null; }
  }
  const nomFichier = ext => (m.titre || 'Mon morceau').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 50) + '.' + ext;
  async function donner(blob, nom) {
    const f = window.File ? new File([blob], nom, { type: blob.type }) : null;
    if (f && /iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: m.titre || 'Mon morceau' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = el('a', { href: URL.createObjectURL(blob), download: nom });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  const seulement = f => () => aDesNotes(m) ? f() : direIci('La partition est encore blanche.');
  /* un message reste visible au-dessus d'une fenêtre ouverte */
  const direIci = (t, l) => { const d = $('dialog[open]'); (d || document.body).append($('#mot')); dire(t, l); };
  clic('#x-lien', seulement(async () => {
    const u = await lien();
    try { await navigator.clipboard.writeText(u); direIci('Lien copié. Celui qui l’ouvre reçoit une copie du morceau.'); } catch { prompt('Copiez ce lien :', u); }
  }));
  clic('#x-wav', seulement(async () => {
    const b = $('#x-wav'), s = $('span', b), t = s.textContent;
    b.disabled = true; s.textContent = 'Préparation du son…';
    try { await donner(A.wav(await A.rendre(deroule())), nomFichier('wav')); } catch { direIci('Le son n’a pas pu être préparé.'); }
    b.disabled = false; s.textContent = t;
  }));
  clic('#x-midi', seulement(() => donner(A.midi(deroule()), nomFichier('mid'))));
  clic('#x-pdf', seulement(() => {
    P.options.noms = $('#x-noms').checked; P.options.couleurs = null;
    const h = el('header', {}, el('h1', { textContent: m.titre || 'Sans titre' }), el('p', { textContent: `♩ = ${m.tempo}${m.swing > 9 ? ' · swing' : ''}` }));
    $('#impression').replaceChildren(h);
    $('#impression').insertAdjacentHTML('beforeend', P.imprimer(m, $('#x-quoi').value) + '<footer>Composé dans Le studio · lbouri.github.io/histoire-du-jazz</footer>');
    dessiner();
    print();
  }));
  let sur = 0;
  clic('#x-vider', () => {
    if (!aDesNotes(m)) return;
    if (Date.now() - sur > 4000) { sur = Date.now(); dire('Touchez encore une fois pour tout effacer.'); return; }
    if (A.lecture.en) stop();
    avantChange();
    for (const p of Object.values(m.pistes)) { p.notes = []; p.bloc = 0; }
    m.tourne = false; curseur = 0; dernier = null; sur = 0;
    choisir(null); change(); if (vue) afficherJeu(); dire('Effacé. La flèche « Annuler » peut encore tout ramener.');
  });
  if (navigator.requestMIDIAccess) {
    $('#x-clavier').hidden = false;
    clic('#x-clavier', async () => {
      try {
        const acces = await navigator.requestMIDIAccess(), brancher = () => { let n = 0; for (const e of acces.inputs.values()) { n++; e.onmidimessage = recevoir; } return n; };
        acces.onstatechange = brancher;
        dire(brancher() ? 'Clavier MIDI branché : jouez !' : 'Aucun clavier MIDI trouvé. Branchez-le, il sera reconnu.');
      } catch { dire('Le navigateur a refusé l’accès au clavier MIDI.'); }
    });
  }
  function recevoir({ data: [s, h, v] }) {
    const k = s & 240, id = 'midi' + h;
    if (k === 144 && v) {
      const i = INS[m.actif], futs = { 36: 'grosse', 38: 'claire', 37: 'rim', 42: 'charley', 46: 'ouvert', 51: 'ride', 49: 'crash', 50: 'tom1', 43: 'tom2', 44: 'pied', 53: 'dome' }, p = m.actif === 'batterie' ? futs[h] : h >= i.bas && h <= i.haut ? h : null;
      if (p == null) return;
      intensite = Math.max(.1, v / 127);
      presser(id, m.actif, p, touches(m.actif, p)[0]);
    } else if (k === 128 || k === 144) relacher(id);
  }

  /* ---------- mes morceaux ---------- */
  function ouvrirMorceau(x) {
    if (A.lecture.en) stop();
    sauver();
    m = x; passe = []; futur = []; signature = ''; entendu = ''; if (vue === 'accord') vue = 'groupe'; curseur = 0; dernier = null; choix = null;
    $('#retouche').hidden = true;
    for (const k of Object.keys(vues)) delete vues[k];
    accorderGroupe(); afficherJeu(); mixage(); change();
    montrerOnglet();
    vitre.scrollTo(0, 0);
    voir(0, false);
    if (A.contexte().state) A.reseau(m);
    preparer(m.actif);
  }
  function listeMorceaux() {
    $('#idees').replaceChildren(...Idees.map((i, k) => {
      const b = el('button', { type: 'button' }, el('b', { textContent: i.nom }), el('small', { textContent: i.texte }));
      if (facile && !i.faire) b.hidden = true;
      b.addEventListener('click', () => {
        const d = i.faire?.(), x = neuf({ style: i.faire ? i.nom : '' });
        if (d) {
          const { blocs, sons, ...r } = d;
          Object.assign(x, r);
          for (const [q, n] of Object.entries(blocs)) x.pistes[q].bloc = n;
          for (const [q, s] of Object.entries(sons || {})) x.pistes[q].son = s;
        }
        $('#morceaux').close();
        vue = '';
        ouvrirMorceau(x);
        if (d && !facile) { boucle = true; etats(); }
        if (d && facile) { boucle = false; lire(); }
        else if (d) dire('À vous : touchez ▶ pour écouter, puis ajoutez votre ' + INS[x.actif].nom.toLowerCase() + '.', 4200);
      });
      b.dataset.idee = k;
      return b;
    }));
    const l = biblio.filter(aDesNotes);
    $('#liste').replaceChildren(...(l.length ? l.map(x => {
      const o = el('button', { type: 'button', className: 'ouvrir' }, el('b', { textContent: x.titre || 'Sans titre' }), el('small', { textContent: `${Object.keys(INS).filter(k => x.pistes[k].notes.length).map(k => INS[k].nom).join(', ')} · ♩ ${x.tempo}` })), s = el('button', { type: 'button', className: 'sup', textContent: '✕' });
      if (x.id === m.id) o.setAttribute('aria-current', 'true');
      s.setAttribute('aria-label', 'Supprimer ' + (x.titre || 'Sans titre'));
      o.addEventListener('click', () => { $('#morceaux').close(); if (x.id !== m.id) ouvrirMorceau(x); });
      let arme = false;
      s.addEventListener('click', () => {
        if (!arme) { arme = true; s.textContent = 'Supprimer ?'; setTimeout(() => { arme = false; s.textContent = '✕'; }, 3500); return; }
        biblio = biblio.filter(y => y.id !== x.id);
        if (x.id === m.id) ouvrirMorceau(neuf());
        garder(); listeMorceaux();
      });
      return el('li', {}, o, s);
    }) : [el('li', { className: 'rien', textContent: 'Vos morceaux se gardent ici tout seuls, dans ce navigateur.' })]));
  }
  const ouvrirListe = () => {
    if (facile && A.lecture.en) stop();
    const i = biblio.findIndex(x => x.id === m.id); if (i < 0 && aDesNotes(m)) biblio.unshift(m); listeMorceaux(); $('#morceaux').showModal(); };
  clic('#b-morceaux', ouvrirListe);
  clic('#b-idee', ouvrirListe);
  clic('#b-debute', () => changerMode(true));
  clic('#b-mode', () => changerMode(!facile));
  clic('#b-style', ouvrirListe);
  clic('#morceaux .fermer', () => $('#morceaux').close());
  $('#morceaux').addEventListener('click', e => { if (e.target.id === 'morceaux') e.target.close(); });

  /* ---------- garder, rouvrir, imprimer ---------- */
  function ouvrirGarder() {
    if (A.lecture.en) stop();
    $('#garde-ou').textContent = aDesNotes(m) ? `« ${m.titre || 'Sans titre'} » est déjà gardé dans ce navigateur, à chaque note. Pour être tranquille, téléchargez aussi une sauvegarde : un navigateur peut faire le ménage.` : 'Dès la première note, le morceau se garde tout seul dans ce navigateur.';
    const l = Object.keys(INS).filter(k => m.pistes[k].notes.length);
    $('#x-quoi').replaceChildren(el('option', { value: '', textContent: 'Tout le groupe' }), ...l.map(k => el('option', { value: k, textContent: INS[k].nom + ' seul' + (/e$/.test(INS[k].nom) && k !== 'vibraphone' && k !== 'saxophone' ? 'e' : '') })));
    $('#x-noms').checked = m.noms || facile;
    $('.tours').hidden = !G.vivants(m).length;
    apercu();
    $('#garder').showModal();
  }
  function apercu() {
    const avant = { ...P.options };
    Object.assign(P.options, { noms: $('#x-noms').checked, couleurs: null });
    $('#apercu').innerHTML = aDesNotes(m) ? P.imprimer(m, $('#x-quoi').value).split('</svg>')[0] + '</svg>' : '';
    Object.assign(P.options, avant);
  }
  $('#x-quoi').addEventListener('change', apercu);
  $('#x-noms').addEventListener('change', apercu);
  clic('#b-garder', ouvrirGarder);
  clic('#garder .fermer', () => $('#garder').close());
  $('#garder').addEventListener('click', e => { if (e.target.id === 'garder') e.target.close(); });
  $('#garder').addEventListener('close', () => document.body.append($('#mot')));
  clic('#x-fichier', seulement(() => donner(new Blob([JSON.stringify({ studio: 1, ...m }, null, 1)], { type: 'application/json' }), nomFichier('jazz.json'))));
  clic('#x-ouvrir', () => $('#fichier').click());
  $('#fichier').addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      if (f.size > 3e6) throw new Error('trop gros');
      const x = JSON.parse(await f.text());
      if (!x?.pistes) throw new Error('autre fichier');
      const r = relire(x);
      r.id = neuf().id;
      $('#garder').close();
      ouvrirMorceau(r);
      dire('« ' + (r.titre || 'Sans titre') + ' » est rouvert.');
    } catch { direIci('Ce fichier n’est pas une sauvegarde du studio.'); }
  });

  /* ---------- mode facile ----------
     On choisit un style, le groupe tourne en boucle, et l'on tape des pastilles : toutes vont ensemble.
     Ce qui est joué s'écrit ; rejouer une mesure la remplace. */
  const TEINTES = ['#f0c35a', '#e88464', '#f4ecdc', '#9fd0c4', '#d89a63', '#c3aee0', '#a9c878'];
  const DEPART = { piano: 60, contrebasse: 33, saxophone: 53, guitare: 55, trompette: 58, vibraphone: 62 };
  const palette = () => m.palette.length ? m.palette : [0, 2, 4, 7, 9].map(x => ((x + m.cle * 7) % 12 + 12) % 12);
  function couleursNotes() { const o = {}; palette().forEach((p, i) => { o[p] = TEINTES[i % 7]; }); return o; }
  function pastilles(ins) {
    const i = INS[ins], l = [], ps = palette();
    for (let p = DEPART[ins]; p <= i.haut && l.length < 10; p++) if (ps.includes(p % 12)) l.push(p);
    for (let p = DEPART[ins] - 1; p >= i.bas && l.length < 10; p--) if (ps.includes(p % 12)) l.unshift(p);
    return l;
  }
  function afficherFacile(ins, i) {
    const c = couleursNotes();
    jeu.className = 'facile ' + i.genre + ' ' + ins;
    const corps = i.genre === 'futs'
      ? `<div class="kit">${Object.entries(FUTS).map(([k, [nom, x, y, w, g]]) => `<button type="button" tabindex="-1" class="${g}" data-p="${k}" style="left:${x}%;top:${y}%;width:${w}%" aria-label="${nom}"><span>${nom}</span></button>`).join('')}</div>`
      : `<div class="pastilles">${pastilles(ins).map((p, j) => `<button type="button" tabindex="-1" data-p="${p}" style="--t:${c[p % 12]};--r:${j < 5 ? 2 : 1}" aria-label="${P.nommer(p, m.cle)}"><span>${P.nommer(p, m.cle, false)}</span></button>`).join('')}</div>`;
    jeu.innerHTML = `<div class="jeu-tete"><p class="conseil" id="conseil"></p><button type="button" class="petit" id="phrase"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="3.500" width="17" height="17" rx="4.500"/><circle class="p" cx="8.500" cy="8.500" r="1.600"/><circle class="p" cx="12" cy="12" r="1.600"/><circle class="p" cx="15.500" cy="15.500" r="1.600"/></svg>Une phrase</button><button type="button" class="petit" id="refaire">Retirer</button></div><div class="corps">${corps}</div>`;
    mesureEclairee = -1;
    eclairer(0);
    conseil();
    $('#phrase').addEventListener('click', phrase);
    $('#refaire').addEventListener('click', () => { if (!passe.length) { dire('Rien à retirer.'); return; } revenir(passe, futur); prise = null; conseil(); });
  }
  function conseil() {
    const c = $('#conseil');
    if (!c) return;
    const mien = m.pistes[m.actif].notes.length && passe.length;
    c.textContent = !aDesNotes(m) ? 'Choisissez un style.' : A.lecture.en ? (m.actif === 'batterie' ? 'Tapez en rythme !' : mien ? 'Ça s’écrit. Rejouez pour remplacer.' : 'Tapez ce qui brille !') : mien ? '▶ pour réécouter et continuer.' : '▶ et le groupe démarre.';
  }
  /* les pastilles de l'accord du moment brillent */
  let mesureEclairee = -1;
  function eclairer(k, t = k * m.metre * T) {
    const la = segs.length && k >= 0 ? G.auTemps(segs, t) : null, cle = la ? la.t : k;
    if (cle === mesureEclairee) return;
    mesureEclairee = cle;
    const M = m.metre * T, dans = (ins, fin) => m.pistes[ins].notes.filter(n => n.t >= k * M && n.t < k * M + fin).map(n => n.p % 12);
    const guide = ['piano', 'guitare'].filter(x => x !== m.actif).flatMap(x => dans(x, M)), notes = new Set(la ? G.tons(la) : guide.length ? guide : m.actif === 'contrebasse' ? [] : dans('contrebasse', M * .7));
    /* si l'accord n'a aucune note commune avec les pastilles, la note de base du style convient toujours */
    if (!palette().some(p => notes.has(p))) notes.add(palette()[0]);
    $$('#jeu .pastilles [data-p]').forEach(b => b.classList.toggle('brille', notes.has(+b.dataset.p % 12)));
  }
  /* une prise par tour de boucle : « Retirer » enlève la dernière ; une mesure rejouée remplace l'ancienne */
  function nouvellePrise(ins, t) {
    const tour = A.lecture.tour, M = m.metre * T, k = Math.floor(t / M);
    if (!prise || prise.tour !== tour || prise.ins !== ins) { avantChange(); reprendre(ins); prise = { tour, ins, mesures: new Set() }; }
    if (ins !== 'batterie' && !prise.mesures.has(k)) m.pistes[ins].notes = m.pistes[ins].notes.filter(n => Math.floor(n.t / M) !== k || (A.lecture.tus && A.lecture.tus.has(n)));
    prise.mesures.add(k);
    setTimeout(conseil);
  }
  /* le dé écrit deux mesures : un rythme de la famille du style, des notes de l'accord sur les temps forts */
  const RYTHMES = [[[0, 12], [12, 6], [18, 18], [42, 6]], [[6, 6], [12, 12], [30, 6], [36, 12]], [[0, 18], [18, 6], [24, 12]], [[0, 6], [6, 6], [12, 12], [30, 18]], [[12, 6], [18, 6], [24, 24]], [[0, 24], [30, 6], [36, 6], [42, 6]]];
  function phrase() {
    const ins = m.actif, M = m.metre * T, hasard = l => l[Math.floor(Math.random() * l.length)];
    if (!aDesNotes(m)) { ouvrirListe(); return; }
    avantChange();
    reprendre(ins);
    prise = null;
    const blocs = Array.from({ length: Math.ceil(m.mesures / 2) }, (_, k) => k * 2), libre = blocs.find(k => !m.pistes[ins].notes.some(n => n.t >= k * M && n.t < (k + 2) * M)), de = ins === 'batterie' ? hasard(blocs) : libre ?? hasard(blocs);
    if (ins === 'batterie') {
      const t = Math.min(m.mesures, de + 2) * M - 24;
      m.pistes.batterie.notes = m.pistes.batterie.notes.filter(n => n.t < t || n.t >= t + 24 || n.p === 'grosse');
      for (let k = 0; k < 24; k += hasard([3, 3, 6])) poser('batterie', hasard(['claire', 'tom1', 'tom2', 'claire']), t + k, 3, .5 + Math.random() * .3);
      poser('batterie', 'crash', (t + 24) % A.longueur(m), 12, .7);
    } else {
      const l = pastilles(ins);
      let j = 3 + Math.floor(Math.random() * 4);
      m.pistes[ins].notes = m.pistes[ins].notes.filter(n => n.t < de * M || n.t >= (de + 2) * M);
      for (let k = de; k < Math.min(de + 2, m.mesures); k++) {
        mesureEclairee = -1; eclairer(k);
        const forts = l.map((p, i) => $(`#jeu .pastilles [data-p="${p}"]`).classList.contains('brille') ? i : -1).filter(i => i >= 0);
        for (const [t, d] of hasard(RYTHMES)) {
          if (t >= M) continue;
          j = borne(j + hasard([-2, -1, -1, 1, 1, 2]), 0, l.length - 1);
          if (t % 24 === 0 && forts.length) j = forts.reduce((a, b) => Math.abs(b - j) < Math.abs(a - j) ? b : a);
          poser(ins, l[j], k * M + t, Math.min(d, M - t), .5 + Math.random() * .25);
        }
      }
    }
    mesureEclairee = -1;
    change();
    for (const g of $$(`.rang[data-ins="${ins}"] .n`)) if (+g.dataset.t >= de * M && +g.dataset.t < (de + 2) * M) { g.classList.add('neuve'); const r = g.getBoundingClientRect(); if (r.right < innerWidth && r.left > 0) etincelles(r.left + 10, r.top + r.height / 2, m.pistes[ins].c, 5); }
    conseil();
    if (!A.lecture.en) { curseur = de * M; lire(); }
  }

  /* ---------- le groupe ----------
     Un bloc par instrument : calme, balance ou solo. On allume, on éteint, même pendant que ça joue. */
  const deroule = () => G.vivants(m).length ? G.derouler(m, Math.max(1, Math.min(+$('#x-tours').value, Math.floor(360 / (A.longueur(m) * A.secondes(m))) || 1))) : m;
  function montrer(v) {
    relacherTout();
    vue = v;
    choisir(null);
    afficherJeu(); etats(); montrerOnglet();
  }
  const DE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="3.500" width="17" height="17" rx="4.500"/><circle class="p" cx="8.500" cy="8.500" r="1.600"/><circle class="p" cx="12" cy="12" r="1.600"/><circle class="p" cx="15.500" cy="15.500" r="1.600"/></svg>';
  function formation() {
    const n = Object.values(m.pistes).filter(p => p.notes.length || p.bloc).length, s = G.soliste(m);
    return !n ? 'Touchez un bloc : il joue.' : G.FORMATIONS[n] + (s ? ' · solo de ' + INS[s].nom.toLowerCase() : '');
  }
  const nomGrille = () => { const s = JSON.stringify(m.accords); return Object.keys(G.GRILLES).find(k => JSON.stringify(G.grille(k, m.cle)) === s) || ''; };
  function afficherGroupe() {
    jeu.className = 'groupe';
    const g = nomGrille(), opt = (l, v) => l.map(([k, nom]) => `<option value="${k}"${k === v ? ' selected' : ''}>${nom}</option>`).join('');
    const choixLibres = facile ? '' : `<select id="g-allure" aria-label="Façon de jouer">${opt(Object.entries(G.ALLURES).map(([k, x]) => [k, x.nom]), m.allure)}</select><select id="g-grille" aria-label="Grille d’accords">${opt([...(g ? [] : [['', m.accords.length ? 'Ma grille' : 'Accords…']]), ...Object.entries(G.GRILLES).map(([k, [nom]]) => [k, nom]), ...(m.accords.length ? [['-', 'Sans accords']] : [])], g)}</select>`;
    const ligne = n => `<b class="niveau">${G.NIVEAUX[n]}</b>` + G.ORDRE.map(k => { const p = m.pistes[k], on = G.niveau(m, k) === n; return `<button type="button" class="bloc n${n}${on ? ' on' : ''}" data-bloc="${n}" data-de="${k}" style="--i:${p.c}" aria-pressed="${on}" aria-label="${INS[k].nom} : ${G.NIVEAUX[n].toLowerCase()}">${'<i></i>'.repeat(n + 1)}</button>`; }).join('');
    jeu.innerHTML = `<div class="jeu-tete">${choixLibres}<p class="conseil">${formation()}</p><button type="button" class="petit" id="tourner" aria-pressed="${m.tourne}" title="À chaque tour, le solo passe au suivant"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/></svg><span>Chacun son tour</span></button><button type="button" class="petit" id="surprise" aria-label="${facile ? 'Surprise : un autre groupe' : 'Une autre version'}">${DE}</button></div>`
      + `<div class="corps"><div class="blocs"><b></b>${G.ORDRE.map(k => `<button type="button" class="qui${!m.pistes[k].bloc && m.pistes[k].notes.length ? ' moi' : ''}" data-qui="${k}" style="--i:${m.pistes[k].c}" aria-label="Jouer : ${INS[k].nom}"><svg viewBox="0 0 24 24" aria-hidden="true">${INS[k].icone}</svg><span>${!m.pistes[k].bloc && m.pistes[k].notes.length ? 'Vous' : INS[k].nom}</span></button>`).join('')}${ligne(3)}${ligne(2)}${ligne(1)}</div></div>`;
  }
  /* un bloc bat quand son instrument joue */
  function battre(ins) {
    const b = calme ? null : $(`#jeu .bloc.on[data-de="${ins}"]`);
    b?.animate([{ filter: 'brightness(1.5)', transform: 'scale(1.05)' }, { filter: 'none', transform: 'none' }], { duration: 220, easing: 'ease-out' });
  }
  let arme = '';
  function poserBloc(ins, n) {
    const p = m.pistes[ins], ici = G.niveau(m, ins);
    if (!p.bloc && p.notes.length && arme !== ins) { arme = ins; setTimeout(() => { arme = ''; }, 4000); dire('Vous avez écrit ici. Touchez encore pour laisser la place au groupe.'); return; }
    arme = '';
    avantChange();
    if (n === 3) { m.tourne = false; for (const x of Object.values(m.pistes)) if (x.bloc === 3) x.bloc = 2; }
    if (ici === n) { p.bloc = 0; p.notes = []; } else { p.bloc = n; p.muet = false; }
    if (!G.vivants(m).length) m.tourne = false;
    if (p.bloc && ins !== 'batterie' && !m.accords.length) { m.accords = G.grille('deuxcinq', m.cle); dire('Une grille d’accords est posée : touchez un accord, en haut, pour le changer.', 4200); }
    if (!facile && p.bloc) boucle = true;
    suiteGroupe(p.bloc > 0);
  }
  function suiteGroupe(demarrer) {
    prise = null;
    for (const k of G.vivants(m)) preparer(k);
    A.reseau(m);
    change(); mixage(); afficherJeu();
    if (demarrer && facile && !A.lecture.en) lire();
  }
  function surprendre() {
    const au = l => l[Math.floor(Math.random() * l.length)], libre = k => m.pistes[k].bloc || !m.pistes[k].notes.length;
    avantChange();
    if (facile) {
      for (const k of G.ORDRE) if (libre(k)) { m.pistes[k].bloc = 0; m.pistes[k].notes = []; }
      const mettre = (k, n) => { if (libre(k)) m.pistes[k].bloc = n; };
      mettre('contrebasse', au([1, 2, 2])); mettre('batterie', au([1, 2, 2]));
      mettre(au(['piano', 'guitare']), au([1, 2, 2]));
      const s = au(['saxophone', 'trompette', 'vibraphone', 'guitare', 'piano']);
      mettre(s, 3);
      if (Math.random() < .5) { const k = au(['saxophone', 'trompette', 'vibraphone']); if (k !== s) mettre(k, au([1, 2])); }
      m.tourne = false;
      if (!m.accords.length) m.accords = G.grille(au(Object.keys(G.GRILLES)), m.cle);
    }
    m.graine = Math.floor(Math.random() * 1e6);
    suiteGroupe(true);
  }
  function changerGrille(v) {
    if (A.lecture.en) stop();
    avantChange();
    if (v === '-') { m.accords = []; for (const k of G.vivants(m)) if (k !== 'batterie') { m.pistes[k].bloc = 0; m.pistes[k].notes = []; } }
    else if (G.GRILLES[v]) {
      m.accords = G.grille(v, m.cle);
      /* sans notes à vous, le morceau prend la longueur de la grille */
      if (!Object.values(m.pistes).some(p => !p.bloc && p.notes.length)) m.mesures = m.accords.length;
    }
    curseur = 0;
    suiteGroupe(false);
  }
  function changerAllure(v) {
    const x = G.ALLURES[v], [a, b, c] = x.tempo;
    avantChange();
    A.rebaser(() => { m.allure = v; m.swing = x.swing; if (m.tempo < a || m.tempo > b) m.tempo = c; });
    suiteGroupe(false);
  }

  /* ---------- changer un accord ---------- */
  let ici = { k: 0, i: 0 };
  const accordIci = () => { const l = G.mesure(m, ici.k); return l[Math.min(ici.i, l.length - 1)]; };
  function ouvrirAccord(k, i) { ici = { k, i }; montrer('accord'); }
  function marquerAccord(t) {
    const la = t != null && A.lecture.en && segs.length ? G.auTemps(segs, t).t : -1;
    for (const b of feuille.querySelectorAll('.accord')) {
      b.classList.toggle('la', +b.dataset.t === la);
      b.classList.toggle('choisi', vue === 'accord' && +b.dataset.k === ici.k && +b.dataset.i === ici.i);
    }
  }
  function afficherAccord() {
    const x = accordIci();
    if (!x) { vue = 'groupe'; afficherGroupe(); return; }
    const deux = G.mesure(m, ici.k).length > 1, titre = f => P.nommer(60 + f, m.cle, false);
    jeu.className = 'accords';
    const tete = `<div class="jeu-tete"><div class="decaler"><button type="button" data-vers="-1" aria-label="Accord précédent">◀</button><span class="vue">Mesure ${ici.k + 1}${deux ? ', ' + (ici.i ? 'fin' : 'début') : ''}</span><button type="button" data-vers="1" aria-label="Accord suivant">▶</button></div>${facile ? '' : `<button type="button" class="petit" id="deux" aria-pressed="${deux}">2 accords</button>`}<button type="button" class="petit plein" id="fini">Terminé</button></div>`;
    jeu.innerHTML = tete + '<div class="corps">' + (facile
      ? `<div class="propositions">${G.propositions(m, ici.k, ici.i, palette()).concat(x).filter((c, i, l) => l.findIndex(y => y.f === c.f && y.q === c.q) === i).slice(-8).map(c => `<button type="button" data-f="${c.f}" data-q="${c.q}" aria-pressed="${c.f === x.f && c.q === x.q}">${P.accord(c, m.cle)}</button>`).join('')}</div>`
      : `<div class="chiffrage"><div class="fonds">${Array.from({ length: 12 }, (_, f) => `<button type="button" data-f="${f}" aria-pressed="${f === x.f}">${titre(f)}</button>`).join('')}</div><div class="qualites">${Object.entries(G.QUALITES).map(([q, { nom }]) => `<button type="button" data-q="${q}" aria-pressed="${q === x.q}" aria-label="${nom}">${nom}</button>`).join('')}</div></div>`) + '</div>';
    marquerAccord();
    const b = $(`.accord[data-k="${ici.k}"][data-i="${ici.i}"]`, feuille);
    if (b && !A.lecture.en) { const g = P.largeurTete(m) + b.offsetLeft; if (g < vitre.scrollLeft + P.largeurTete(m) || g > vitre.scrollLeft + vitre.clientWidth - 90) vitre.scrollTo({ left: Math.max(0, g - vitre.clientWidth * .4), behavior: calme ? 'instant' : 'smooth' }); }
  }
  /* la grille se répète ; dès qu'on la retouche, chaque mesure devient la sienne */
  function etalerGrille() { const l = m.accords.length; m.accords = Array.from({ length: Math.max(l, m.mesures) }, (_, k) => m.accords[k % l].map(c => ({ ...c }))); }
  function changerAccord(f, q) {
    const x = accordIci();
    avantChange();
    etalerGrille();
    Object.assign(m.accords[ici.k][ici.i], { f: f ?? x.f, q: q ?? x.q });
    change(); afficherJeu();
    if (A.lecture.en) return;
    /* hors lecture, on entend l'accord choisi */
    const y = accordIci();
    A.reveiller();
    preparer('piano').then(() => { const g = A.reseau(m), t = A.temps + .02; [36 + y.f, ...G.QUALITES[y.q].a.map(i => 60 + (y.f + i) % 12)].forEach(p => A.jouer(g, 'piano', m.pistes.piano, p, .5, t, 1.1)); });
  }
  jeu.addEventListener('change', e => {
    if (e.target.id === 'g-allure') changerAllure(e.target.value);
    if (e.target.id === 'g-grille') changerGrille(e.target.value);
  });
  jeu.addEventListener('click', e => {
    if (!vue) return;
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.bloc) poserBloc(d.de, +d.bloc);
    else if (d.qui) { vue = ''; activer(d.qui, d.qui === m.actif); }
    else if (b.id === 'surprise') surprendre();
    else if (b.id === 'tourner') {
      if (!m.tourne && G.vivants(m).length < 2) { dire('Il faut au moins deux instruments du groupe.'); return; }
      avantChange(); m.tourne = !m.tourne; if (!m.tourne) for (const p of Object.values(m.pistes)) p.bloc = Math.min(p.bloc, 2);
      suiteGroupe(m.tourne);
      if (m.tourne) dire('À chaque tour, le solo passe au musicien suivant.');
    } else if (b.id === 'fini') montrer('groupe');
    else if (b.id === 'deux') {
      avantChange(); etalerGrille();
      const l = m.accords[ici.k];
      if (l.length > 1) l.splice(ici.i ? 0 : 1, 1); else l.push({ ...l[0] });
      ici.i = l.length - 1;
      change(); afficherJeu();
    } else if (d.vers) {
      const n = segs.findIndex(s => s.k === ici.k && s.i === ici.i), s = segs[(n + +d.vers + segs.length) % segs.length];
      ici = { k: s.k, i: s.i }; afficherAccord();
    } else if (d.f || d.q) changerAccord(d.f ? +d.f : null, d.q);
  });
  function changerMode(v) {
    if (A.lecture.en) stop();
    facile = v;
    try { localStorage.setItem('jazz-studio-facile', v ? '1' : ''); } catch { /* tant pis, on choisira de nouveau */ }
    document.body.classList.toggle('facile', v);
    superposer = false; enreg = false; choisir(null); dernier = null;
    if (!v || !aDesNotes(m)) vue = '';
    if (v) intensite = .7;
    afficherJeu(); dessiner(); etats();
    if (v && !aDesNotes(m)) ouvrirListe();
    else dire(v ? 'Mode facile : toutes les notes vont ensemble.' : 'Mode libre : tous les outils sont là.');
  }

  /* ---------- une ligne : la remplir avec un air, la vider ----------
     Chaque air a une partie pour chaque instrument ; l'air déjà posé ailleurs est proposé en premier. */
  let ligne = '', role = '';
  const ecrites = sauf => Object.entries(m.pistes).some(([k, p]) => k !== sauf && p.notes.length && !p.bloc);
  const rolesDe = (ins, a) => { const l = Airs.ROLES[ins]; return a && m.air === a.id && m.chant && m.chant !== ins && m.pistes[m.chant].notes.length ? [...l].sort((x, y) => (x[0] === 'melodie') - (y[0] === 'melodie')) : l; };
  function ouvrirLigne(ins) {
    relacherTout();
    if (ins !== m.actif || vue) { vue = ''; activer(ins); }
    ligne = ins; role = Airs.ROLES[ins][0][0];
    peindreLigne();
    $('#ligne').showModal();
    $('#ligne').scrollTop = 0;
  }
  function peindreLigne() {
    const d = $('#ligne .dedans'), p = m.pistes[ligne], i = INS[ligne], l = Airs.ROLES[ligne], suite = Airs.find(a => a.id === m.air && ecrites(ligne)), autres = ecrites(ligne);
    const carte = (a, r, mot) => {
      const non = autres && (a.metre || 4) !== m.metre, b = el('button', { type: 'button', disabled: non }, el('b', { textContent: mot || a.nom }), el('small', { textContent: non ? 'À ' + (a.metre || 4) + ' temps : ne va pas avec ce morceau.' : mot ? a.nom : a.texte }));
      b.dataset.air = a.id;
      b.addEventListener('click', () => { $('#ligne').close(); remplir(ligne, a, r); });
      return b;
    };
    d.style.setProperty('--i', p.c);
    d.innerHTML = `<h2 id="ligne-nom"><svg viewBox="0 0 24 24" aria-hidden="true">${i.icone}</svg>${i.nom}</h2><div class="gestes"><button type="button" class="petit" id="l-vider"${p.notes.length ? '' : ' disabled'}>Vider la ligne</button><button type="button" class="petit" id="l-muet" aria-pressed="${p.muet}" aria-label="Couper le son">Muet</button><button type="button" class="petit" id="l-solo" aria-pressed="${p.solo}" aria-label="Entendre seul">Solo</button></div>`;
    if (suite) d.append(el('h3', { textContent: 'La suite de « ' + suite.nom + ' »' }), el('div', { className: 'idees airs suite' }, ...rolesDe(ligne, suite).map(([r, mot]) => carte(suite, r, mot))));
    d.append(el('h3', { textContent: suite ? 'Un autre air' : 'Ajouter un air' }));
    if (l.length > 1) { const c = el('div', { className: 'choix' }); c.innerHTML = l.map(([r, mot]) => `<button type="button" data-role="${r}" aria-pressed="${r === role}">${mot}</button>`).join(''); d.append(c); }
    if (p.notes.length) d.append(el('p', { className: 'petitmot', textContent: 'L’air remplacera les notes de cette ligne.' }));
    for (const [g, nom] of Object.entries(Airs.GENRES)) d.append(el('h4', { textContent: nom }), el('div', { className: 'idees airs' }, ...Airs.filter(a => a.genre === g && a !== suite).map(a => carte(a, role))));
  }
  $('#ligne').addEventListener('click', e => {
    const d = $('#ligne'), b = e.target.closest('button'), p = m.pistes[ligne];
    if (e.target === d || b?.classList.contains('fermer')) { d.close(); return; }
    if (b?.dataset.role) { role = b.dataset.role; const y = d.scrollTop; peindreLigne(); d.scrollTop = y; }
    if (b?.id === 'l-vider') { d.close(); viderLigne(ligne); }
    if (b?.id === 'l-muet' || b?.id === 'l-solo') { const k = b.id === 'l-muet' ? 'muet' : 'solo'; p[k] = !p[k]; A.reseau(m); change(); mixage(); b.setAttribute('aria-pressed', p[k]); }
  });
  const ANNULER = ['Annuler', () => revenir(passe, futur)];
  function viderLigne(ins) {
    const p = m.pistes[ins];
    avantChange(true);
    p.notes = []; p.bloc = 0;
    if (m.chant === ins) m.chant = '';
    if (!aDesNotes(m)) { m.air = ''; if (A.lecture.en) stop(); }
    if (!G.vivants(m).length) m.tourne = false;
    if (!A.lecture.en) curseur = 0;
    dernier = null; prise = null;
    choisir(null); change(); afficherJeu();
    dire('Ligne vidée : ' + INS[ins].nom.toLowerCase() + '.', 5000, ANNULER);
  }
  function remplir(ins, a, r) {
    const accords = G.lireGrille(a.accords), p = m.pistes[ins], seul = !ecrites(ins);
    avantChange(true);
    if (A.lecture.en) stop();
    if (seul) {
      /* rien d'autre n'est écrit : l'air apporte son tempo, sa mesure et ses accords ; le groupe suivra */
      const ancien = Airs.find(x => x.id === m.air);
      Object.assign(m, { metre: a.metre || 4, tempo: a.tempo, swing: a.swing, cle: a.cle || 0, allure: a.allure, accords, mesures: accords.length, style: '', palette: [] });
      if (!m.titre || m.titre === ancien?.nom) m.titre = a.nom;
      m.air = a.id; m.chant = '';
    }
    const grille = m.air === a.id && m.accords.length ? m.accords : accords, mesures = Math.max(accords.length, seul ? 0 : m.mesures);
    p.bloc = 0; p.muet = false;
    p.notes = Airs.partie(a, ins, r, neuf({ metre: m.metre, allure: a.allure, accords: grille, mesures: accords.length, graine: m.graine, cle: m.cle }), INS[ins]);
    m.mesures = Math.min(64, mesures);
    if (r === 'melodie' && m.air === a.id) m.chant = ins; else if (m.chant === ins) m.chant = '';
    curseur = 0; dernier = null; prise = null;
    choisir(null); preparer(ins); A.reseau(m);
    change(); afficherJeu();
    vitre.scrollTo({ left: 0, behavior: calme ? 'instant' : 'smooth' });
    dire(a.nom + ', ' + Airs.ROLES[ins].find(x => x[0] === r)[1].toLowerCase() + ' : c’est écrit.', 5000, ANNULER);
    if (facile) lire();
  }
  clic('#b-remplir', () => ouvrirLigne(m.actif));

  /* ---------- les lumières : le studio prête ses instruments, puis reprend son morceau ---------- */
  const lumieres = Lumieres({
    $, el, A, P, G, INS, neuf, relire, preparer, etincelles, onde,
    get m() { return lumiere ? lumiere.avant : m; },
    entrer(x, etendue) { relacherTout(); if (!lumiere) { sauver(); lumiere = { avant: m, vues: { ...vues } }; } lumiere.etendue = etendue; m = x; },
    afficher() { afficherJeu(); },
    sortir(x) {
      relacherTout();
      const l = lumiere;
      lumiere = null;
      m = l.avant;
      for (const k of Object.keys(vues)) delete vues[k];
      Object.assign(vues, l.vues);
      if (x) { vue = ''; ouvrirMorceau(x); } else { A.reseau(m); afficherJeu(); dessiner(); etats(); montrerOnglet(); }
    }
  });
  function ouvrirLumieres() { if (A.lecture.en) stop(); relacherTout(); lumieres.ouvrir(); }
  clic('#b-lumieres', ouvrirLumieres);

  /* ---------- clavier de l'ordinateur ---------- */
  const CLAVIER = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'KeyP', 'Semicolon'];
  const BATTERIE = { KeyA: 'grosse', KeyS: 'claire', KeyD: 'rim', KeyF: 'charley', KeyG: 'ouvert', KeyH: 'ride', KeyJ: 'tom1', KeyK: 'tom2', KeyL: 'crash', KeyB: 'balai', KeyP: 'pied' };
  addEventListener('keydown', e => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' || $('dialog[open]')) return;
    if (lumiere && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === 'Escape') { lumieres.quitter(); return; }
      if (e.code === 'Space') { if (!e.target.closest('.fin-lum')) { e.preventDefault(); if (!e.repeat) lumieres.pause(); } return; }
      if (/^(Backspace|Delete|Arrow|Digit)/.test(e.code)) return;
    } else if (lumiere) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? revenir(futur, passe) : revenir(passe, futur); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); A.lecture.en ? stop() : lire(); return; }
    if (e.key === 'Escape') { choix ? choisir(null) : panneau(false); return; }
    if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); $('#effacer').click(); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (e.target.type === 'range') return;
      e.preventDefault();
      if (choix) { $(`[data-r=${e.key === 'ArrowLeft' ? 'avant' : 'apres'}]`).click(); return; }
      curseur = borne(curseur + (e.key === 'ArrowLeft' ? -grille() : grille()), 0, A.longueur(m) - 1); dernier = null; placerCurseur(); voir(curseur); return;
    }
    if (choix && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); $(`[data-r=${e.key === 'ArrowUp' ? 'haut' : 'bas'}]`).click(); return; }
    if (facile && !lumiere) {
      const k = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'].indexOf(e.code), b = $$('#jeu [data-p]')[k], id = 'clavier' + e.code;
      if (b && !e.repeat && !tenues.has(id)) presser(id, m.actif, valeur(b), b);
      if (m.actif !== 'batterie') return;
    } else if (/^Digit[1-5]$/.test(e.code)) { $$('[data-d]')[+e.code[5] - 1].click(); return; }
    const id = 'clavier' + e.code;
    if (e.repeat || tenues.has(id)) return;
    let p = null;
    if (m.actif === 'batterie') p = BATTERIE[e.code];
    else { const k = CLAVIER.indexOf(e.code), i = INS[m.actif]; if (k >= 0) { const d = i.genre === 'cordes' ? i.bas : vues[m.actif]; p = Math.ceil(d / 12) * 12 + k; if (p > i.haut) p -= 12; if (p < i.bas) p = null; } }
    if (p != null) { e.preventDefault(); presser(id, m.actif, p, touches(m.actif, p)[0]); }
  });
  addEventListener('keyup', e => relacher('clavier' + e.code));

  /* ---------- départ ---------- */
  const memoire = lireBiblio();
  m = memoire || neuf();
  try { facile = localStorage.getItem('jazz-studio-facile') === '1'; } catch { /* mode libre */ }
  document.body.classList.toggle('facile', facile);
  if (facile) intensite = .7;
  tailleCiel();
  afficherJeu(); mixage(); dessiner(); etats(); montrerOnglet();
  let largeur = innerWidth;
  addEventListener('resize', () => { tailleCiel(); if (innerWidth !== largeur) { largeur = innerWidth; } afficherJeu(); if (lumiere) lumieres.mesurer(); });
  document.fonts?.ready.then(() => dessiner());
  depuisLien().then(x => {
    if (!x) return;
    history.replaceState(null, '', location.pathname);
    ouvrirMorceau(x);
    dire('Morceau reçu. C’est votre copie : modifiez-la librement.', 4200);
  });
  preparer(m.actif);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (lumiere) { if (!lumieres.jeu?.pause) lumieres.pause(); } else if (A.lecture.en) stop(); });
  /* prise pour les tests */
  window.Studio = { get m() { return m; }, get vue() { return vue; }, deroule, lumieres, get curseur() { return curseur; }, relire, neuf, lien, eclairer };
})();
