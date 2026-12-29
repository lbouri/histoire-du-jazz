/* Le site s'ouvre comme une application : la page la plus fraîche d'abord, la copie gardée si le réseau manque. */
const VERSION = '/*VERSION*/', FIXE = 'jazz-' + VERSION, PAGES = 'jazz-pages';
const BASE = /*BASE*/[];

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
