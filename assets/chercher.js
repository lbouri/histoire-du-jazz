/* Présent sur toutes les pages : recherche, « Surprends-moi » et installation sur l'écran d'accueil. */
(() => {
  const ici = document.currentScript, base = new URL('../', ici.src).href;
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const el = (nom, props = {}, ...enfants) => { const e = Object.assign(document.createElement(nom), props); e.append(...enfants); return e; };
  /* l'index ne se charge qu'à la première utilisation */
  let attente;
  const charger = () => attente ||= new Promise((ok, non) => {
    const s = el('script', { src: ici.dataset.index, onload: () => ok(window.JAZZ) });
    s.onerror = () => { attente = null; s.remove(); non(); };
    document.head.append(s);
  });

  const simple = t => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/œ/g, 'oe').replace(/['’.]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  window.adresseAlbum = (annee, titre) => 'disque-' + annee + '-' + simple(titre).replace(/[^a-z0-9]+/g, '');

  /* ---------- recherche ---------- */
  let boite, champ, liste, fiches;
  function preparer(J) {
    const nomCourant = Object.fromEntries(J.courants.map(c => [c[0], c[1]]));
    const f = [];
    for (const [id, t, s, c, dans] of J.noms) f.push({ k: 'Musiciens et groupes', t, s, c, img: id, u: `musiciens/${id}.html`, cle: simple(t), plus: simple(s + ' ' + dans.split(' ').map(x => nomCourant[x]).join(' ')) });
    for (const [id, t, s, c, dans] of J.courants) f.push({ k: 'Courants', t, s, c, u: `courants/${id}.html`, cle: simple(t), plus: simple(s + ' ' + dans) });
    for (const [t, s, id] of J.morceaux) f.push({ k: 'Morceaux à écouter', t, s, c: J.couleurs[id], u: `courants/${id}.html#ecoute`, cle: simple(t), plus: simple(s) });
    for (const [slug, nom, , c, , albums] of J.noms) for (const [a, t, d] of albums) f.push({ k: 'Albums', t, s: `${nom} · ${a}`, c, u: `musiciens/${slug}.html#${adresseAlbum(a, t)}`, cle: simple(t) + ' ' + a, plus: simple(nom), ecoute: d });
    for (const [nom, id] of J.cites) f.push({ k: 'Aussi cités', t: nom, s: 'Dans le chapitre ' + nomCourant[id], c: J.couleurs[id], u: `courants/${id}.html`, cle: simple(nom), plus: '' });
    f.push({ k: 'Sur ce site', t: 'Le studio', s: 'Jouer, écrire et composer', c: '#d9a441', u: 'studio.html', cle: 'studio composer partition creer jouer instruments', plus: 'le musique piano batterie saxophone contrebasse guitare trompette vibraphone' });
    return f;
  }
  /* 0 : rien ; plus la note est haute, mieux c'est */
  function note(f, mots, tout) {
    let n = 0, titre = 0;
    for (const m of mots) {
      const dansCle = (' ' + f.cle).includes(' ' + m) ? 3 : m.length > 2 && f.cle.includes(m) ? 1 : 0;
      const dansPlus = (' ' + f.plus).includes(' ' + m) ? 1 : 0;
      if (!dansCle && !dansPlus) return 0;
      titre += !!dansCle;
      n += dansCle || dansPlus;
    }
    /* un album ou un morceau doit répondre par son titre, pas seulement par le nom du musicien */
    if (!titre && f.k !== 'Morceaux à écouter') return f.k === 'Musiciens et groupes' && mots.join('').length > 2 ? 1 : 0;
    if (f.cle === tout) n += 9; else if (f.cle.startsWith(tout)) n += 4;
    n += { 'Musiciens et groupes': 6, Courants: 6, 'Sur ce site': 6, 'Aussi cités': -2 }[f.k] || 0;
    return n + (f.ecoute ? .2 : 0) + 1 / f.cle.length;
  }
  function distance(a, b) {
    let l = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const n = [i];
      for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, l[j] + 1, l[j - 1] + (a[i - 1] !== b[j - 1]));
      l = n;
    }
    return l[b.length];
  }
  /* faute de frappe : « monck », « coltraine »… */
  function presque(mots) {
    return fiches.filter(f => f.k !== 'Albums').map(f => {
      let n = 0;
      for (const m of mots) {
        const d = Math.min(...f.cle.split(' ').map(x => distance(m, x)));
        if (d > (m.length > 6 ? 2 : m.length > 3 ? 1 : 0)) return null;
        n += d;
      }
      return [n, f];
    }).filter(Boolean).sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => x[1]);
  }
  function ligne(f) {
    const a = el('a', { href: base + f.u, className: 'r' });
    a.style.setProperty('--c', f.c);
    a.append(f.img ? el('img', { src: `${base}assets/pochettes/${f.img}.svg`, alt: '', width: 44, height: 44 }) : el('i', { className: f.k === 'Albums' ? 'disque' : 'pastille' }));
    a.append(el('span', {}, el('b', { textContent: f.t }), el('small', { textContent: f.s })));
    if (f.ecoute) a.append(el('em', { textContent: '▶', title: 'À écouter sur le site' }));
    return a;
  }
  function groupe(nom, fs, max) {
    const s = el('section', {}, el('h3', { textContent: nom }), ...fs.slice(0, max).map(ligne));
    if (fs.length > max) {
      const b = el('button', { type: 'button', className: 'encore', textContent: `Voir les ${fs.length - max} autres` });
      b.addEventListener('click', () => { const l = fs.slice(max).map(ligne); b.replaceWith(...l); l[0].focus(); });
      s.append(b);
    }
    return s;
  }
  function accueil() {
    const c = el('p', { className: 'idees' });
    for (const f of fiches.filter(f => f.k === 'Courants')) {
      const a = el('a', { href: base + f.u, textContent: f.t });
      a.style.setProperty('--c', f.c);
      c.append(a);
    }
    const e = el('p', { className: 'idees' });
    for (const t of ['Kind of Blue', 'Paris', '1959', 'trompette', 'Take Five']) {
      const b = el('button', { type: 'button', textContent: t });
      b.addEventListener('click', () => { champ.value = t; chercher(); });
      e.append(b);
    }
    return [el('h3', { textContent: 'Essayez' }), e, el('h3', { textContent: 'Ou partez d’un courant' }), c];
  }
  const statut = t => { boite.querySelector('[role=status]').textContent = t; };
  function chercher() {
    if (!fiches) return;
    const tout = simple(champ.value), mots = tout.split(' ').filter(Boolean);
    liste.scrollTop = 0;
    if (!mots.length) { liste.replaceChildren(...accueil()); statut(''); return; }
    const notes = fiches.map(f => [note(f, mots, tout), f]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]);
    if (!notes.length) {
      const p = presque(mots);
      liste.replaceChildren(p.length ? groupe('Vouliez-vous dire…', p, 6) : el('p', { className: 'vide', textContent: 'Rien trouvé. Essayez un nom, un titre d’album ou une année.' }));
      statut(p.length ? p.length + ' propositions' : 'Aucun résultat');
      return;
    }
    const g = new Map();
    for (const [n, f] of notes) { if (!g.has(f.k)) g.set(f.k, []); g.get(f.k).push(f); }
    /* la famille qui contient la meilleure réponse passe en premier */
    liste.replaceChildren(...[...g].map(([k, fs]) => groupe(k, fs, k === 'Albums' ? 12 : 6)));
    statut(notes.length + (notes.length > 1 ? ' résultats' : ' résultat'));
  }
  function ouvrir() {
    if (!boite) {
      boite = el('dialog', { className: 'recherche' });
      boite.setAttribute('aria-label', 'Rechercher dans le site');
      boite.innerHTML = '<form role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/></svg><input type="search" placeholder="Un nom, un album, une année…" aria-label="Rechercher un musicien, un album ou un courant" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button type="button" class="fermer" aria-label="Fermer la recherche">✕</button></form><p class="sr" role="status"></p><div class="res"></div>';
      champ = boite.querySelector('input');
      liste = boite.querySelector('.res');
      champ.addEventListener('input', chercher);
      boite.querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (champ.value.trim()) liste.querySelector('a')?.click(); });
      boite.querySelector('.fermer').addEventListener('click', () => boite.close());
      boite.addEventListener('click', e => { if (e.target === boite || e.target.closest('a')) boite.close(); });
      boite.addEventListener('close', () => document.documentElement.classList.remove('fige'));
      boite.addEventListener('keydown', e => {
        const s = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (!s) return;
        const l = [champ, ...liste.querySelectorAll('a')], i = l.indexOf(document.activeElement);
        e.preventDefault();
        l[Math.max(0, Math.min(l.length - 1, i + s))].focus();
      });
      /* au-dessus du clavier du téléphone */
      const v = window.visualViewport, place = () => { boite.style.height = innerWidth < 700 && v.height < innerHeight - 80 ? v.height + 'px' : ''; };
      v?.addEventListener('resize', place);
      document.body.append(boite);
    }
    boite.showModal();
    document.documentElement.classList.add('fige');
    champ.focus();
    champ.select();
    if (fiches) { if (!liste.childElementCount) chercher(); return; }
    liste.replaceChildren(el('p', { className: 'vide', textContent: 'Un instant…' }));
    charger().then(J => { fiches = preparer(J); chercher(); }, () => liste.replaceChildren(el('p', { className: 'vide', textContent: 'La recherche n’a pas pu se charger. Vérifiez la connexion, puis réessayez.' })));
  }

  /* ---------- surprise ---------- */
  let tirage = false;
  async function surprise(b) {
    if (tirage) return;
    tirage = true;
    b?.classList.add('tire');
    let J;
    try { J = await charger(); } catch { tirage = false; b?.classList.remove('tire'); return; }
    /* on ne retombe pas sur la page ouverte, ni sur les derniers tirages */
    let vus = [];
    try { vus = JSON.parse(sessionStorage.getItem('jazz-tirages')) || []; } catch { /* sans mémoire, tant pis */ }
    const page = location.pathname.split('/').pop().replace('.html', '');
    const urne = J.noms.filter(n => n[0] !== page && !vus.includes(n[0]));
    const [slug] = urne[Math.floor(Math.random() * urne.length)];
    try { sessionStorage.setItem('jazz-tirages', JSON.stringify([slug, ...vus].slice(0, 30))); } catch { /* idem */ }
    const etiquette = b?.querySelector('span'), avant = etiquette?.textContent;
    if (etiquette && !calme) for (let i = 0; i < 9; i++) {
      etiquette.textContent = J.noms[Math.floor(Math.random() * J.noms.length)][1];
      await new Promise(r => setTimeout(r, 45 + i * 9));
    }
    location.href = `${base}musiciens/${slug}.html`;
    setTimeout(() => { tirage = false; b?.classList.remove('tire'); if (etiquette) etiquette.textContent = avant; }, 900);
  }

  /* ---------- installation ---------- */
  let invite = null;
  const installe = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
  const etat = () => document.documentElement.classList.toggle('installe', installe());
  etat();
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; });
  addEventListener('appinstalled', () => { invite = null; document.documentElement.classList.add('installe'); });
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(navigator.userAgent);
  async function installer() {
    if (invite) { const p = invite; invite = null; p.prompt(); return; }
    const etapes = iphone ? ['Ouvrez cette page dans Safari.', 'Touchez le bouton Menu (•••), puis « Partager ». Selon vos réglages, le bouton Partager est parfois visible directement.', 'Faites défiler et touchez « Sur l’écran d’accueil ».', 'Laissez « Ouvrir comme app web » activé, puis touchez « Ajouter ».']
      : android ? ['Ouvrez le menu ⋮ de votre navigateur.', 'Touchez « Ajouter à l’écran d’accueil » ou « Installer l’application ».', 'Confirmez : l’icône rejoint les autres.']
        : ['Dans Chrome ou Edge, cliquez sur l’icône d’installation, à droite de l’adresse.', 'Dans Safari sur Mac : menu Fichier, puis « Ajouter au Dock ».', 'Sur un téléphone, ouvrez ce site et touchez ce même bouton.'];
    const d = el('dialog', { className: 'recherche aide' });
    d.setAttribute('aria-label', 'Mettre le site sur l’écran d’accueil');
    const f = el('button', { type: 'button', className: 'btn main', textContent: 'Compris' });
    f.addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => d.remove());
    d.append(el('img', { src: base + 'assets/icone-192.png', alt: '', width: 72, height: 72 }), el('h2', { textContent: 'Le jazz à portée de pouce' }), el('ol', {}, ...etapes.map(textContent => el('li', { textContent }))));
    if (iphone) d.append(el('p', { className: 'petit', textContent: 'Vos favoris de Safari ne suivent pas toujours dans l’appli : les deux gardent leur propre liste.' }));
    d.append(f);
    document.body.append(d);
    d.showModal();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    e.preventDefault();
    ({ chercher: ouvrir, surprise, installer })[b.dataset.action](b);
  });
  addEventListener('keydown', e => {
    if (e.key !== '/' && !((e.ctrlKey || e.metaKey) && e.key === 'k')) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    ouvrir();
  });
  /* raccourcis de l'icône sur le téléphone */
  if (location.hash === '#surprise') surprise(); else if (location.hash === '#chercher') ouvrir();

  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === '127.0.0.1') navigator.serviceWorker?.register(base + 'sw.js').catch(() => {});
})();
