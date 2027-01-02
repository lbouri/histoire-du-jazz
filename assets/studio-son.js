/* Le son du studio : vraies prises d'instruments (CC0), pistes, salle, lecture et métronome.
   Le même graphe sert à l'écoute et à l'export audio. */
const SonStudio = (() => {
  const T = 12;                       // douze pas par temps : doubles croches et triolets tombent juste
  const MONO = { saxophone: 1, trompette: 1, contrebasse: 1 };
  const LACHER = { piano: .28, vibraphone: .6, contrebasse: .14, guitare: .2, saxophone: .1, trompette: .09 };
  const EGAL = { grosse: 1, claire: .95, rim: 1.35, tom1: .8, tom2: .8, charley: 1.9, ouvert: 1.1, pied: 1.3, ride: 1.5, dome: .8, crash: .62, balai: 1.2 };
  const NIVEAU = { piano: .9, contrebasse: 1.25, guitare: .9, saxophone: 1.55, trompette: 1.1, vibraphone: .95, batterie: 1.35 };
  const SALLES = { sec: null, studio: [.5, .1], club: [1.1, .2], salle: [2.8, .32] };
  const sons = JSON.parse(document.getElementById('sons').textContent);
  let ctx, direct, actuelle;
  const banques = {}, attentes = {};

  function contexte() {
    if (!ctx) {
      /* sur iPhone, le son doit sortir même quand le bouton silence est actif */
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* ancien navigateur */ }
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    }
    return ctx;
  }
  const reveiller = () => contexte().state === 'running' ? Promise.resolve() : ctx.resume();

  function charger(nom) {
    return attentes[nom] ||= (async () => {
      const r = await fetch(sons[nom].u);
      if (!r.ok) throw new Error(r.status);
      const b = await contexte().decodeAudioData(await r.arrayBuffer());
      /* le MP3 peut ajouter un petit silence selon le navigateur : on le mesure sur la première attaque */
      const d = b.getChannelData(0), fin = Math.floor(b.sampleRate * .3);
      let i = 0;
      while (i < fin && Math.abs(d[i]) < .01) i++;
      const retard = i < fin ? i / b.sampleRate - sons[nom].d : 0;
      return banques[nom] = { b, p: sons[nom].p.map(([k, t, l]) => ({ k, t: Math.max(0, t + retard), l })) };
    })().catch(e => { delete attentes[nom]; throw e; });
  }
  const banque = (ins, piste) => ins === 'trompette' && piste?.son === 'sourdine' ? 'sourdine' : ins;

  function echo(c, [duree]) {
    const n = Math.floor(c.sampleRate * duree), b = c.createBuffer(2, n, c.sampleRate);
    for (let v = 0; v < 2; v++) {
      const d = b.getChannelData(v);
      let bas = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        bas += ((Math.random() * 2 - 1) - bas) * (.75 - .6 * t);   // les aigus s'éteignent d'abord
        d[i] = bas * (1 - t) ** 2.6 * (i < c.sampleRate * .012 ? i / (c.sampleRate * .012) : 1);
      }
    }
    return b;
  }

  /* pistes → salle → niveau général → limiteur */
  function graphe(c, m) {
    const maitre = c.createGain(), limite = c.createDynamicsCompressor(), retour = c.createGain(), conv = c.createConvolver(), coupe = c.createBiquadFilter(), voies = {};
    limite.threshold.value = -12; limite.ratio.value = 5; limite.attack.value = .004; limite.release.value = .18;
    coupe.type = 'highpass'; coupe.frequency.value = 180;
    coupe.connect(conv); conv.connect(retour); retour.connect(maitre); maitre.connect(limite);
    /* tout le groupe ensemble : les crêtes s'arrondissent au lieu de saturer */
    const moitie = c.createGain(), rond = c.createWaveShaper();
    moitie.gain.value = .5;
    rond.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i / 2048 - 1) * 2, a = Math.abs(x); return a < .75 ? x : Math.sign(x) * (.75 + .23 * Math.tanh((a - .75) / .23)); });
    limite.connect(moitie); moitie.connect(rond); rond.connect(c.destination);
    const g = {
      c, maitre, limite,
      voie(ins) {
        if (voies[ins]) return voies[ins].g;
        const n = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), env = c.createGain();
        n.connect(pan); pan.connect(maitre); pan.connect(env); env.connect(coupe);
        env.gain.value = ins === 'contrebasse' ? .35 : 1;
        voies[ins] = { g: n, pan };
        return n;
      },
      regler(m) {
        maitre.gain.value = m.volume * 1.5;
        if (g.salle !== m.ambiance) {
          const s = SALLES[m.ambiance];
          if (s) conv.buffer = echo(c, s);
          retour.gain.value = s ? s[1] * 4 : 0;
          g.salle = m.ambiance;
        }
        const solo = Object.values(m.pistes).some(p => p.solo);
        for (const [ins, p] of Object.entries(m.pistes)) {
          g.voie(ins).gain.value = (solo ? p.solo : !p.muet) ? p.vol * NIVEAU[ins] : 0;
          if (voies[ins].pan.pan) voies[ins].pan.pan.value = p.pan;
        }
      }
    };
    g.regler(m);
    return g;
  }

  /* une note : rend de quoi l'arrêter */
  function jouer(g, ins, piste, p, v, quand, duree) {
    const bq = banques[banque(ins, piste)];
    if (!bq) return null;
    const c = g.c, s = c.createBufferSource(), e = c.createGain(), t = Math.max(quand, c.currentTime);
    let prise, gain, sortie = e;
    s.buffer = bq.b;
    if (ins === 'batterie') {
      prise = bq.p.find(x => x.k === p + (v > .66 ? '+' : '-'));
      if (!prise) return null;
      gain = EGAL[p] * (v > .66 ? .55 + .5 * v : .5 + .9 * v);
      s.playbackRate.value = 1 + (Math.random() - .5) * .015;
    } else {
      prise = bq.p.reduce((a, b) => Math.abs(b.k - p) < Math.abs(a.k - p) ? b : a);
      s.playbackRate.value = 2 ** ((p - prise.k) / 12);
      gain = .18 + .95 * v ** 1.6;
      /* jouer doux n'est pas seulement moins fort : c'est aussi plus sombre */
      sortie = c.createBiquadFilter();
      sortie.type = 'lowpass';
      sortie.frequency.value = Math.min(c.sampleRate * .45, 900 + 1500 * 2 ** ((p - 60) / 24) + 15000 * v * v);
      sortie.Q.value = .3;
      sortie.connect(e);
    }
    s.connect(sortie);
    e.connect(g.voie(ins));
    e.gain.setValueAtTime(MONO[ins] && ins !== 'contrebasse' ? 0 : gain, t);
    if (MONO[ins] && ins !== 'contrebasse') e.gain.linearRampToValueAtTime(gain, t + .022);
    const max = prise.l / s.playbackRate.value;
    s.start(t, prise.t, prise.l);
    const arreter = (q = c.currentTime, r = LACHER[ins] || .08) => {
      q = Math.max(q, t + .03);
      if (q >= t + max) return;
      e.gain.cancelScheduledValues(q);
      e.gain.setValueAtTime(gain, q);
      e.gain.setTargetAtTime(0, q, r / 3.2);
      s.stop(q + r * 1.8);
    };
    if (ins === 'batterie') {
      if (/charley|pied/.test(p)) g.ouvert?.arreter(t, .05);
      if (p === 'ouvert') g.ouvert = { arreter };
    } else if (duree != null) arreter(t + duree);
    return { arreter, fin: t + max };
  }

  function clic(g, quand, fort) {
    const o = g.c.createOscillator(), e = g.c.createGain();
    o.frequency.value = fort ? 1760 : 1175;
    e.gain.setValueAtTime(fort ? .32 : .2, quand);
    e.gain.exponentialRampToValueAtTime(.001, quand + .05);
    o.connect(e); e.connect(g.limite);
    o.start(quand); o.stop(quand + .06);
  }

  /* le swing : la deuxième croche arrive plus tard ; les triolets, eux, ne bougent pas */
  const moitie = s => T / 2 + s / 100 * 2;
  const swinguer = (t, s) => { const b = Math.floor(t / T) * T, r = t - b, k = moitie(s); return b + (r <= 6 ? r * k / 6 : k + (r - 6) * (T - k) / 6); };
  const droit = (t, s) => { const b = Math.floor(t / T) * T, r = t - b, k = moitie(s); return b + (r <= k ? r * 6 / k : 6 + (r - k) * 6 / (T - k)); };
  const place = (n, s) => n.t % 3 ? n.t : swinguer(n.t, s);
  const secondes = m => 60 / m.tempo / T;
  const longueur = m => m.mesures * m.metre * T;

  /* une piste confiée au groupe change à chaque tour : on demande la partie du tour voulu */
  function evenements(m, tour = m.tour) {
    const l = [], max = longueur(m);
    for (const [ins, p] of Object.entries(m.pistes)) {
      const notes = (p.bloc && tour !== m.tour ? Groupe.notes(m, ins, tour) : p.notes).filter(n => n.t < max).sort((a, b) => a.t - b.t);
      notes.forEach((n, i) => {
        let d = n.d;
        /* un souffleur ne joue qu'une note à la fois */
        if (MONO[ins]) { const s = notes.slice(i + 1, i + 9).find(x => x.t > n.t); if (s) d = Math.min(d, s.t - n.t); }
        const a = place(n, m.swing), fin = (n.t + d) % 3 ? n.t + d : swinguer(n.t + d, m.swing);
        l.push({ ins, n, a, d: Math.max(1, fin - a) });
      });
    }
    return l.sort((x, y) => x.a - y.a);
  }

  /* ---------- lecture ---------- */
  const lecture = { en: false };
  function lancer(m, de, { boucle, metronome, decompte = 0, bout = longueur(m), fin }) {
    arreter();
    const g = reseau(m), L = Object.assign(lecture, { en: true, m, boucle, metronome, bout, tus: null, tour: -1, fin, origine: ctx.currentTime + .09 + decompte * secondes(m), base: de, pas: de, liste: evenements(m), premier: m.tour, no: m.tour, sale: false, file: [], voix: [] });
    L.depart = L.origine;
    for (let t = 0; t < decompte; t += T) clic(g, ctx.currentTime + .09 + t * secondes(m), t % (m.metre * T) === 0);
    L.horloge = setInterval(avancer, 25);
    avancer();
  }
  const quand = t => lecture.origine + (t - lecture.base) * secondes(lecture.m);
  function avancer() {
    const L = lecture, g = actuelle, total = L.bout;
    if (!L.en) return;
    if (L.sale) { L.liste = evenements(L.m, L.no); L.sale = false; }
    const vise = L.base + (ctx.currentTime + .14 - L.origine) / secondes(L.m);
    while (L.pas < vise) {
      const tour = Math.floor(L.pas / total) * total, bout = Math.min(vise, tour + total), a = L.pas - tour, b = bout - tour;
      if (tour !== L.tour) {
        L.tour = tour; L.tus = null;
        const no = L.premier + Math.round(tour / total);
        if (no !== L.no) { L.no = no; L.liste = evenements(L.m, no); }
      }
      if (tour > 0 && !L.boucle) { if (quand(tour) <= ctx.currentTime) { arreter(); L.fin?.(); } return; }
      for (const e of L.liste) {
        if (e.a < a - 1e-6) continue;
        if (e.a >= b - 1e-6) break;
        if (L.tus?.has(e.n)) continue;          // déjà entendue : on vient de la jouer
        const q = quand(tour + e.a), d = e.d * secondes(L.m);
        const voix = jouer(g, e.ins, L.m.pistes[e.ins], e.n.p, e.n.v, q, d);
        if (voix) { L.file.push({ q, e, d }); L.voix.push({ q, d, voix }); }
      }
      for (let t = Math.ceil((a - 1e-6) / T) * T; t < b - 1e-6; t += T) if (L.metronome) clic(g, quand(tour + t), t % (L.m.metre * T) === 0);
      L.pas = bout;
    }
    L.voix = L.voix.filter(f => f.q + f.d + 1 > ctx.currentTime);
    if (L.file.length > 400) L.file.splice(0, 200);
  }
  /* changer le tempo en cours de route sans sauter */
  function rebaser(changer) {
    if (lecture.en) {
      const L = lecture, t = Math.max(L.base, L.base + (ctx.currentTime - L.origine) / secondes(L.m));
      if (ctx.currentTime > L.origine) { L.base = t; L.origine = ctx.currentTime; }
    }
    changer();
    lecture.sale = true;
  }
  function arreter() {
    clearInterval(lecture.horloge);
    if (lecture.en && ctx) for (const f of lecture.voix) f.voix.arreter(ctx.currentTime, .08);
    lecture.en = false;
    lecture.file = [];
    lecture.voix = [];
  }
  /* position entendue maintenant, en pas écrits (sans swing) */
  function position() {
    const L = lecture, brut = L.base + (ctx.currentTime - (ctx.outputLatency || 0) - L.origine) / secondes(L.m), total = L.bout;
    return { brut, t: droit(Math.max(0, brut) % total, L.m.swing) };
  }

  function reseau(m) {
    contexte();
    actuelle ||= graphe(ctx, m);
    actuelle.regler(m);
    return actuelle;
  }

  /* ---------- export ---------- */
  async function rendre(m) {
    await Promise.all(Object.entries(m.pistes).filter(([, p]) => p.notes.length).map(([i, p]) => charger(banque(i, p))));
    const l = evenements(m), s = secondes(m), bout = Math.max(T, ...l.map(e => e.a + e.d)) * s + 2.2;
    const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(bout * 44100), 44100), g = graphe(c, m);
    for (const e of l) jouer(g, e.ins, m.pistes[e.ins], e.n.p, e.n.v, .02 + e.a * s, e.d * s);
    return c.startRendering();
  }
  function wav(b) {
    const n = b.length, v = new DataView(new ArrayBuffer(44 + n * 4)), g = b.getChannelData(0), d = b.getChannelData(1);
    const mot = (p, t) => [...t].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
    mot(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); mot(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
    v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); mot(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0, p = 44; i < n; i++, p += 4) {
      v.setInt16(p, Math.max(-1, Math.min(1, g[i])) * 32767, true);
      v.setInt16(p + 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
    }
    return new Blob([v], { type: 'audio/wav' });
  }
  const PROG = { piano: 0, vibraphone: 11, guitare: 26, contrebasse: 32, trompette: 56, saxophone: 66 };
  const FUTS = { grosse: 36, rim: 37, claire: 38, tom2: 43, charley: 42, pied: 44, ouvert: 46, tom1: 50, crash: 49, ride: 51, dome: 53, balai: 39 };
  function midi(m) {
    const K = 40, var7 = n => { const o = [n & 127]; while (n >>= 7) o.unshift(n & 127 | 128); return o; };
    const piste = ev => {
      let t = 0;
      const o = ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]).flatMap(([q, , ...x]) => { const d = var7(q - t); t = q; return [...d, ...x]; }).concat(0, 255, 47, 0);
      return [77, 84, 114, 107, o.length >>> 24, o.length >> 16 & 255, o.length >> 8 & 255, o.length & 255, ...o];
    };
    const u = Math.round(6e7 / m.tempo), ps = [piste([[0, 0, 255, 81, 3, u >> 16, u >> 8 & 255, u & 255], [0, 0, 255, 88, 4, m.metre, 2, 24, 8]])];
    let canal = 0;
    for (const [ins, p] of Object.entries(m.pistes)) {
      if (!p.notes.length) continue;
      const bat = ins === 'batterie', c = bat ? 9 : canal++, ev = bat ? [] : [[0, 0, 192 | c, ins === 'trompette' && p.son ? 59 : PROG[ins]]];
      for (const n of p.notes) {
        const h = bat ? FUTS[n.p] : n.p;
        ev.push([n.t * K, 2, 144 | c, h, Math.max(1, Math.round(n.v * 127))], [(n.t + n.d) * K - 2, 1, 128 | c, h, 0]);
      }
      ps.push(piste(ev));
    }
    return new Blob([new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6, 0, 1, 0, ps.length, 480 >> 8, 480 & 255, ...ps.flat()])], { type: 'audio/midi' });
  }

  return { T, MONO, charger, banque, banques, contexte, reveiller, reseau, jouer, lancer, arreter, rebaser, position, lecture, longueur, secondes, swinguer, droit, evenements, rendre, wav, midi, get temps() { return ctx ? ctx.currentTime : 0; } };
})();
