/* Les lumières : les notes tombent vers l'instrument, la touche s'éclaire, on joue.
   « s » est le studio : il prête ses instruments, son clavier et ses étincelles. */
function Lumieres(s) {
  const { $, el, A, P, G, INS } = s, T = A.T, borne = (v, a, b) => Math.min(b, Math.max(a, v));
  const TEINTES = { 0: '#f0c35a', 2: '#e88464', 4: '#f4ecdc', 5: '#9fd0c4', 7: '#d89a63', 9: '#c3aee0', 11: '#a9c878' };
  const CLE = 'jazz-studio-lumieres';
  const toile = $('#rayons'), c = toile.getContext('2d'), scene = $('#pluie');
  let reglage = { ins: 'piano', attend: true, vitesse: .7, simple: true, scores: {} }, j = null;
  try { const x = JSON.parse(localStorage.getItem(CLE)); if (x && typeof x === 'object') { if (INS[x.ins]) reglage.ins = x.ins; reglage.attend = x.attend !== false; reglage.simple = x.simple !== false; if ([.5, .7, 1].includes(x.vitesse)) reglage.vitesse = x.vitesse; if (x.scores && typeof x.scores === 'object') for (const [k, v] of Object.entries(x.scores).slice(0, 200)) if (v >= 0 && v <= 100) reglage.scores[k] = Math.round(v); } } catch { /* réglages de départ */ }
  const retenir = () => { try { localStorage.setItem(CLE, JSON.stringify(reglage)); } catch { /* navigation privée */ } };
  const etoiles = n => n >= 92 ? 3 : n >= 75 ? 2 : n >= 50 ? 1 : 0, dessinEtoiles = n => '★'.repeat(n) + '☆'.repeat(3 - n);

  /* ---------- le choix de l'air ---------- */
  const choix = (nom, l) => `<div class="choix" data-reglage="${nom}">${l.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(reglage[nom]) === String(v)}">${t}</button>`).join('')}</div>`;
  function peindreChoix() {
    const d = $('#lumieres .dedans'), m = s.m, a = Object.values(m.pistes).some(p => p.notes.length);
    d.innerHTML = `<h2>Avec quel instrument ?</h2><div class="puces">${Object.entries(INS).map(([k, i]) => `<button type="button" data-ins="${k}" aria-pressed="${k === reglage.ins}" style="--i:${i.c}"><svg viewBox="0 0 24 24" aria-hidden="true">${i.icone}</svg>${i.nom}</button>`).join('')}</div>`
      + `<h2>Comment ?</h2><div class="reglages-lum">${choix('attend', [[true, 'Il m’attend'], [false, 'En rythme']])}${choix('vitesse', [[.5, 'Très lent'], [.7, 'Lent'], [1, 'Normal']])}${choix('simple', [[true, 'Simple'], [false, 'Toutes les notes']])}</div><h2>Quel air ?</h2>${a ? '<div class="idees airs mien"></div>' : ''}${Object.entries(Airs.GENRES).map(([g, nom]) => `<h3>${nom}</h3><div class="idees airs" data-genre="${g}"></div>`).join('')}`;
    if (a) $('.mien', d).append(carte({ id: '', nom: m.titre || 'Mon morceau', texte: m.pistes[reglage.ins].notes.length ? 'Votre morceau, en lumières.' : 'Pas encore de ' + INS[reglage.ins].nom.toLowerCase() + ' dans ce morceau.' }, !m.pistes[reglage.ins].notes.length));
    for (const x of Airs) $(`[data-genre=${x.genre}]`, d).append(carte(x));
  }
  function carte(x, morte) {
    const n = reglage.scores[x.id + '/' + reglage.ins], b = el('button', { type: 'button', disabled: !!morte }, el('b', { textContent: x.nom }), el('small', { textContent: x.texte }));
    if (x.niveau) b.append(el('span', { className: 'niveau-air', textContent: n == null ? ['', 'Facile', 'Moyen', 'Corsé'][x.niveau] : dessinEtoiles(etoiles(n)) }));
    b.dataset.air = x.id;
    b.addEventListener('click', () => { $('#lumieres').close(); commencer(x.id); });
    return b;
  }
  const ouvrir = () => { if (INS[s.m.actif] && !reglage.connu) reglage.ins = s.m.pistes[s.m.actif].notes.length ? s.m.actif : reglage.ins; peindreChoix(); $('#lumieres').showModal(); };
  $('#lumieres').addEventListener('click', e => {
    const d = $('#lumieres'), b = e.target.closest('button');
    if (e.target === d || b?.classList.contains('fermer')) { d.close(); return; }
    if (b?.dataset.ins) { reglage.ins = b.dataset.ins; reglage.connu = true; }
    else if (b?.dataset.v) { const k = b.parentNode.dataset.reglage, v = b.dataset.v; reglage[k] = k === 'vitesse' ? +v : v === 'true'; }
    else return;
    retenir();
    const h = d.scrollTop, g = $('.puces', d).scrollLeft; peindreChoix(); d.scrollTop = h; $('.puces', d).scrollLeft = g;
  });

  /* ---------- préparer le morceau ---------- */
  function monter(id, ins) {
    const a = Airs.find(x => x.id === id);
    let m;
    if (a) {
      m = s.neuf({ titre: a.nom, tempo: a.tempo, swing: a.swing, metre: a.metre || 4, cle: a.cle || 0, allure: a.allure, accords: G.lireGrille(a.accords), graine: 11 });
      m.mesures = m.accords.length;
      const porteur = ins === 'batterie' ? 'saxophone' : ins;
      for (const k of ['piano', 'contrebasse', 'batterie']) if (k !== porteur) m.pistes[k].bloc = k === 'piano' ? 1 : 2;
      if (porteur === 'piano') m.pistes.guitare.bloc = 1;
      if (porteur === 'contrebasse') m.pistes.piano.bloc = 2;
      for (const k of G.vivants(m)) m.pistes[k].notes = G.notes(m, k);
      m.pistes[porteur].notes = Airs.partie(a, porteur, 'melodie', null, INS[porteur]);
      m.air = a.id; m.chant = porteur;
    } else {
      m = s.relire(JSON.parse(JSON.stringify(s.m)));
      m.titre ||= 'Mon morceau';
      for (const p of Object.values(m.pistes)) { p.muet = false; p.solo = false; }
    }
    m.actif = ins;
    for (const p of Object.values(m.pistes)) p.bloc = 0;
    return m;
  }
  /* en « simple », une note par temps au plus, la plus chantante ; l'ordinateur joue le reste */
  const POIDS = { claire: 5, grosse: 4, tom1: 3, tom2: 3, crash: 3, rim: 3, ride: 2, balai: 2, charley: 1, ouvert: 1, pied: 0, dome: 0 };
  function cibles(m, ins, simple, jouable) {
    const l = A.evenements(m).filter(e => e.ins === ins && jouable(e.n.p));
    if (!simple) return l.filter(e => ins !== 'batterie' || (e.n.v > .3 && e.n.p !== 'pied'));
    const poids = e => ins === 'batterie' ? POIDS[e.n.p] : e.n.p / 100, moments = new Map();
    for (const e of l) if ((ins !== 'batterie' || poids(e)) && !(moments.has(e.n.t) && poids(moments.get(e.n.t)) >= poids(e))) moments.set(e.n.t, e);
    /* les notes posées sur un temps d'abord, puis les autres s'il reste de la place autour */
    const o = [...moments.values()].filter(e => e.n.t % T === 0);
    for (const e of moments.values()) if (e.n.t % T && !o.some(x => Math.abs(x.n.t - e.n.t) < T)) o.push(e);
    o.sort((x, y) => x.a - y.a);
    return o;
  }

  /* ---------- jouer ---------- */
  async function commencer(id, garde = {}) {
    arreterTout();
    Object.assign(reglage, garde);
    retenir();
    const ins = reglage.ins, m = monter(id, ins), total = m.pistes[ins].notes.length;
    if (!total) return;
    m.tempo = borne(Math.round(m.tempo * reglage.vitesse), 30, 280);
    const ps = ins === 'batterie' ? null : m.pistes[ins].notes.map(n => n.p);
    s.entrer(m, ps && [Math.min(...ps), Math.max(...ps)]);
    document.body.classList.add('lumiere');
    const moi = j = { id, ins, m, attend: reglage.attend, simple: reglage.simple, pret: false, tp: -T * m.metre, file: [], bons: 0, parfaits: 0, serie: 0, record: 0, rate: 0, fausses: 0, jugement: null, lieux: new Map() };
    $('.titre-lum', scene).textContent = m.titre;
    $('.fin-lum', scene).hidden = true;
    s.afficher();
    mesurer();
    moi.cibles = cibles(m, ins, moi.simple, p => moi.lieux.has(p)).map(e => ({ a: e.a, d: e.d, p: e.n.p, etat: 0 }));
    /* ce que l'on va jouer soi-même se tait */
    const miens = new Set(moi.cibles.map(x => x.p + '@' + x.a.toFixed(3)));
    const tous = A.evenements(m);
    moi.reste = tous.filter(e => e.ins !== ins || !miens.has(e.n.p + '@' + e.a.toFixed(3)));
    const siens = new Set(moi.reste.filter(e => e.ins === ins).map(e => e.n));
    m.pistes[ins].partition = m.pistes[ins].notes;
    m.pistes[ins].notes = m.pistes[ins].notes.filter(n => siens.has(n));
    tableau();
    A.reveiller();
    await Promise.all(Object.keys(INS).filter(k => k === ins || m.pistes[k].notes.length).map(s.preparer));
    if (j !== moi) return;
    A.reseau(m);
    moi.pret = true;
    partir(0);
  }
  function partir(t) {
    j.pause = false;
    $('#lum-pause').setAttribute('aria-label', 'Pause');
    $('#lum-pause').classList.add('on');
    if (j.attend) { j.tp = t ? t : -T * 2.5; j.pas = j.reste.findIndex(e => e.a >= Math.max(0, t) - 1e-6); if (j.pas < 0) j.pas = j.reste.length; }
    else {
      for (const x of j.cibles) if (x.a >= t - 1e-6) x.etat = 0;
      A.lancer(j.m, t, { boucle: false, metronome: false, decompte: j.m.metre * T, fin: () => { if (j && !j.attend) finir(); } });
    }
    j.avant = performance.now();
    cancelAnimationFrame(j.image);
    j.image = requestAnimationFrame(image);
  }
  function pause() {
    if (!j || !j.pret || j.fini) return;
    if (j.pause) { partir(j.attend ? j.tp : Math.floor(Math.max(0, j.tp) / (j.m.metre * T)) * j.m.metre * T); return; }
    j.pause = true;
    A.arreter();
    $('#lum-pause').setAttribute('aria-label', 'Reprendre');
    $('#lum-pause').classList.remove('on');
  }
  function arreterTout() {
    if (!j) return;
    cancelAnimationFrame(j.image);
    A.arreter();
    c.clearRect(0, 0, toile.width, toile.height);
    j = null;
  }
  function quitter(garder) {
    const x = j;
    if (!x) return;
    arreterTout();
    document.body.classList.remove('lumiere');
    if (garder) { const p = x.m.pistes[x.ins]; p.notes = p.partition; delete p.partition; x.m.tempo = Math.round(x.m.tempo / reglage.vitesse); }
    s.sortir(garder ? x.m : null);
  }

  /* ---------- où tombent les notes ---------- */
  function mesurer() {
    const d = Math.min(2, devicePixelRatio || 1);
    toile.width = innerWidth * d; toile.height = innerHeight * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    if (!j) return;
    j.lieux.clear();
    const genre = INS[j.ins].genre, touches = $('#jeu .touches')?.getBoundingClientRect();
    for (const b of document.querySelectorAll('#jeu [data-p]')) {
      const p = j.ins === 'batterie' ? b.dataset.p : +b.dataset.p, r = b.getBoundingClientRect(), vu = j.lieux.get(p);
      /* sur un manche, la même note existe à plusieurs endroits : on garde la case la plus proche du sillet */
      if (vu && vu.x <= r.left + r.width / 2) continue;
      j.lieux.set(p, { b, x: r.left + r.width / 2, l: touches ? Math.min(r.width, 54) : 30, y: touches ? touches.top - 2 : r.top + r.height / 2, barre: !!touches, noire: genre !== 'futs' && [1, 3, 6, 8, 10].includes(p % 12) });
    }
    j.haut = scene.getBoundingClientRect().top + 58;
  }
  const couleur = p => typeof p === 'string' ? '#d9b98c' : TEINTES[p % 12] || TEINTES[(p + 11) % 12];
  const arrondi = (x, y, l, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, l, h, r) : c.rect(x, y, l, h); };

  function image(t) {
    if (!j) return;
    const dt = Math.min(.1, (t - j.avant) / 1000), sec = A.secondes(j.m);
    j.avant = t;
    if (!j.pause && !j.fini && j.pret) {
      if (j.attend) avancerEnAttendant(dt / sec);
      else if (A.lecture.en) j.tp = A.position().brut;
      for (const x of j.cibles) if (!x.etat && !j.attend && (j.tp - x.a) * sec > .2) { x.etat = -1; j.rate++; j.serie = 0; tableau(); }
    }
    if (j.fini) return;
    dessiner(t, sec);
    j.image = requestAnimationFrame(image);
  }
  /* le temps s'arrête sur la note à jouer */
  function avancerEnAttendant(pas) {
    const suite = j.cibles.find(x => !x.etat), fin = A.longueur(j.m);
    j.tp = Math.min(j.tp + pas, suite ? suite.a : Infinity);
    while (j.pas < j.reste.length && j.reste[j.pas].a <= j.tp + 1e-6) { const e = j.reste[j.pas++]; A.jouer(A.reseau(j.m), e.ins, j.m.pistes[e.ins], e.n.p, e.n.v, A.temps, e.d * A.secondes(j.m)); }
    if (!suite && j.tp >= Math.min(fin, j.cibles.at(-1).a + Math.max(T * 2, j.cibles.at(-1).d))) finir();
  }

  function dessiner(t, sec) {
    const H = 2.3 / sec, haut = j.haut, vise = new Set();
    c.clearRect(0, 0, innerWidth, innerHeight);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    /* les faisceaux : d'où vient chaque note */
    for (const p of new Set(j.cibles.filter(x => x.etat === 0 && x.a - j.tp < H && j.lieux.has(x.p)).map(x => x.p))) {
      const q = j.lieux.get(p), g = c.createLinearGradient(0, haut, 0, q.y);
      g.addColorStop(0, couleur(p) + '00'); g.addColorStop(1, couleur(p) + '2e');
      c.fillStyle = g; c.fillRect(q.x - q.l / 2, haut, q.l, q.y - haut);
    }
    for (const x of j.cibles) {
      const q = j.lieux.get(x.p), avant = x.a - j.tp;
      if (avant > H) break;
      if (!q || x.etat > 0 || -avant > x.d + T * 2) continue;
      const v = (q.y - haut) / H, bas = q.y - avant * v, l = q.barre ? q.noire ? q.l * .92 : q.l * .78 : 30, h = Math.max(q.barre ? 24 : 30, Math.min(x.d, H) * v - 4), teinte = couleur(x.p);
      if (!x.etat && avant * sec < .75) vise.add(q.b);
      c.globalAlpha = x.etat < 0 ? .22 : borne((bas - haut) / 50, .15, 1);
      if (q.barre) {
        const y1 = Math.max(haut, bas - h), y2 = Math.min(q.y, bas);
        if (y2 > y1) {
          c.fillStyle = teinte + '33'; arrondi(q.x - l / 2 - 5, y1 - 5, l + 10, y2 - y1 + 10, 13); c.fill();
          c.fillStyle = q.noire ? '#2b1d12' : teinte; c.strokeStyle = teinte; c.lineWidth = 2;
          arrondi(q.x - l / 2, y1, l, y2 - y1, 9); c.fill(); if (q.noire) c.stroke();
          if (y2 - y1 > 17) nommer(x.p, q.x, y2 - 12, q.noire ? teinte : '#14100c', l);
        }
      } else if (bas <= q.y + 1 || !x.etat) {
        const y = Math.min(bas, q.y), pres = borne(1 - avant * sec / .8, 0, 1);
        c.fillStyle = teinte + '40'; c.beginPath(); c.arc(q.x, y, 21, 0, 6.3); c.fill();
        c.fillStyle = teinte; c.beginPath(); c.arc(q.x, y, 15, 0, 6.3); c.fill();
        if (pres > 0) { c.strokeStyle = teinte; c.lineWidth = 3; c.globalAlpha = pres; c.beginPath(); c.arc(q.x, q.y, 20 + (1 - pres) * 34, 0, 6.3); c.stroke(); c.globalAlpha = 1; }
        if (j.ins !== 'batterie') nommer(x.p, q.x, y, '#14100c', 34);
      }
    }
    c.globalAlpha = 1;
    if (j.jugement && t - j.jugement.t < 600) {
      const g = j.jugement, k = (t - g.t) / 600;
      c.globalAlpha = 1 - k * k; c.fillStyle = g.c; c.font = '600 19px Fr,Georgia,serif';
      c.fillText(g.mot, borne(g.x, 50, innerWidth - 50), g.y - 30 - k * 26); c.globalAlpha = 1;
    }
    for (const q of j.lieux.values()) if (q.b.classList.contains('vise') !== vise.has(q.b)) q.b.classList.toggle('vise', vise.has(q.b));
    /* compte à rebours */
    const depart = !j.attend && !j.pause && j.pret && A.lecture.en && A.temps < A.lecture.depart;
    $('.rebours', scene).textContent = depart ? Math.max(1, Math.ceil((A.lecture.depart - A.temps) / (sec * T))) : '';
    $('.avance i', scene).style.transform = `scaleX(${borne(j.tp / A.longueur(j.m), 0, 1).toFixed(3)})`;
  }
  function nommer(p, x, y, teinte, l) {
    if (typeof p === 'string') return;
    c.fillStyle = teinte; c.font = `600 ${l < 30 ? 11 : 13}px In,system-ui,sans-serif`;
    c.fillText(P.nommer(p, j.m.cle, false), x, y);
  }

  /* ---------- une touche est jouée ---------- */
  function frapper(p) {
    if (!j || !j.pret || j.pause || j.fini) return 0;
    const sec = A.secondes(j.m), tp = j.attend ? j.tp : A.lecture.en ? A.position().brut : j.tp, q = j.lieux.get(p);
    const libres = j.cibles.filter(x => !x.etat), proche = j.attend ? libres[0] : null;
    let x;
    if (j.attend) x = proche && (proche.a - tp) * sec < .45 ? libres.find(y => y.p === p && y.a - proche.a < 1e-6) : null;
    else x = libres.filter(y => y.p === p && Math.abs(y.a - tp) * sec < .2).sort((a, b) => Math.abs(a.a - tp) - Math.abs(b.a - tp))[0];
    if (!x) {
      j.fausses++;
      if (j.attend) { if (proche && (proche.a - tp) * sec < .45) { proche.gene = true; j.serie = 0; } }
      tableau();
      return 0;
    }
    const ecart = (tp - x.a) * sec, parfait = j.attend ? !x.gene : Math.abs(ecart) < .075;
    x.etat = 1; j.bons++; if (parfait) j.parfaits++;
    if (x.gene) j.serie = 0; else j.serie++;
    j.record = Math.max(j.record, j.serie);
    if (q) { j.jugement = { mot: parfait ? j.serie && j.serie % 10 === 0 ? j.serie + ' d’affilée !' : 'Parfait' : j.attend ? 'Oui' : ecart < 0 ? 'Un peu tôt' : 'Un peu tard', c: parfait ? '#f7dfa3' : '#d9c6a5', x: q.x, y: q.y, t: performance.now() }; s.etincelles(q.x, q.y, couleur(p), parfait ? 16 : 7); s.onde(q.x, q.y, couleur(p)); }
    tableau();
    return x.d * sec * .94;
  }
  function tableau() { $('.serie', scene).textContent = j.serie > 1 ? j.serie + ' de suite' : ''; }
  const note = () => { const n = j.cibles.length || 1; return Math.round(100 * (j.attend ? j.parfaits : j.bons - (j.bons - j.parfaits) * .15) / n); };
  function finir() {
    if (!j || j.fini) return;
    j.fini = true;
    A.arreter();
    const n = note(), e = etoiles(n), cle = j.id + '/' + j.ins, mieux = j.id && !(reglage.scores[cle] >= n);
    if (mieux) { reglage.scores[cle] = n; retenir(); }
    c.clearRect(0, 0, innerWidth, innerHeight);
    for (const q of j.lieux.values()) q.b.classList.remove('vise');
    const suite = j.attend ? ['attend', 'Maintenant en rythme'] : reglage.vitesse < 1 ? ['vite', 'Plus vite'] : j.simple ? ['simple', 'Toutes les notes'] : null;
    $('.fin-lum', scene).hidden = false;
    $('.fin-lum', scene).innerHTML = `<p class="etoiles" aria-label="${e} étoile${e > 1 ? 's' : ''} sur 3">${dessinEtoiles(e)}</p><h2>${['On recommence ?', 'C’est bien parti !', 'Très beau !', 'Bravo, magnifique !'][e]}</h2><p>${j.attend ? `${j.parfaits} notes sur ${j.cibles.length} du premier coup` : `${j.bons} notes sur ${j.cibles.length}, dont ${j.parfaits} parfaites`}${j.record > 3 ? ` · ${j.record} de suite` : ''}</p><div><button type="button" class="petit" data-fin="encore">Encore</button>${suite && e ? `<button type="button" class="petit plein" data-fin="${suite[0]}">${suite[1]}</button>` : ''}<button type="button" class="petit" data-fin="autre">Un autre air</button>${j.id ? '<button type="button" class="petit" data-fin="partition">Voir la partition</button>' : ''}</div>`;
    for (let i = 0; i < e * 3; i++) setTimeout(() => s.etincelles(innerWidth * (.2 + Math.random() * .6), innerHeight * (.2 + Math.random() * .25), ['#f0c35a', '#f4ecdc', '#e88464'][i % 3], 22), i * 130);
  }
  scene.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !j) return;
    const f = b.dataset.fin, id = j.id;
    if (b.id === 'lum-fermer') quitter();
    if (b.id === 'lum-pause') pause();
    if (f === 'encore') commencer(id);
    if (f === 'attend') commencer(id, { attend: false });
    if (f === 'vite') commencer(id, { vitesse: reglage.vitesse < .7 ? .7 : 1 });
    if (f === 'simple') commencer(id, { simple: false });
    if (f === 'autre') { quitter(); ouvrir(); }
    if (f === 'partition') quitter(true);
  });
  return { ouvrir, commencer, frapper, pause, quitter, mesurer, get jeu() { return j; }, reglage };
}
