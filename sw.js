/* Le site s'ouvre comme une application : la page la plus fraîche d'abord, la copie gardée si le réseau manque. */
const VERSION = '35aad7657c', FIXE = 'jazz-' + VERSION, PAGES = 'jazz-pages';
const BASE = ["index.html", "favoris.html", "studio.html", "assets/chercher.css?v=cd4dc3b5", "assets/chercher.js?v=81de8eac", "assets/commun.css?v=50bac0d9", "assets/commun.js?v=4316ac46", "assets/courant.js?v=8b51eca9", "assets/musicien.css?v=6417d52f", "assets/musicien.js?v=1afecfdf", "assets/recherche.js?v=b848ea0c", "assets/studio-airs.js?v=65e368db", "assets/studio-groupe.js?v=238b6ad8", "assets/studio-idees.js?v=407536d0", "assets/studio-lumieres.js?v=347621af", "assets/studio-partition.js?v=8e66c7a3", "assets/studio-son.js?v=7281d87e", "assets/studio.css?v=9e6c85a7", "assets/studio.js?v=28c5ea43", "assets/polices/polices.css", "assets/logo.svg", "assets/icone-192.png", "assets/polices/fraunces-latin-400-italic.woff2", "assets/polices/fraunces-latin-600-normal.woff2", "assets/polices/fraunces-latin-900-normal.woff2", "assets/polices/inter-latin-400-normal.woff2", "assets/polices/inter-latin-600-normal.woff2", "assets/polices/portee.woff2"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(FIXE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(l => Promise.all(l.filter(k => k.startsWith('jazz-') && k !== FIXE && k !== PAGES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
async function page(requete) {
  const adresse = new URL(requete.url), c = await caches.open(PAGES);
  adresse.search = adresse.hash = '';
  if (adresse.pathname.endsWith('/')) adresse.pathname += 'index.html';
  try {
    const r = await fetch(requete);
    if (r.ok) await c.put(adresse.href, r.clone());
    return r;
  } catch (erreur) {
    const garde = await caches.match(adresse.href) || await caches.match(new URL('index.html', self.registration.scope).href);
    if (garde) return garde;
    throw erreur;
  }
}
async function fichier(requete) {
  const c = await caches.open(FIXE), garde = await caches.match(requete);
  /* un fichier avec ?v= ne change jamais ; un autre est rafraîchi en arrière-plan */
  const frais = () => fetch(requete).then(r => { if (r.status === 200) c.put(requete, r.clone()); return r; });
  if (!garde) return frais().catch(async erreur => {
    const ancien = await caches.match(requete, { ignoreSearch: true });
    if (ancien) return ancien;
    throw erreur;
  });
  if (!new URL(requete.url).searchParams.has('v')) frais().catch(() => {});
  return garde;
}
self.addEventListener('fetch', e => {
  const r = e.request;
  /* Deezer, Wikimedia et tout le reste passent sans qu'on y touche */
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope) || r.headers.has('range')) return;
  e.respondWith(r.mode === 'navigate' ? page(r) : fichier(r));
});
