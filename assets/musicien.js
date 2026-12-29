/* Album en 3D : tourne seul, se fait glisser au doigt ou à la souris, et aux flèches du clavier. */
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const scene = document.getElementById('scene'), objet = document.getElementById('objet');
let ry = -28, rx = -8, elan = 0, prise = null, visible = true, avant = 0;

function poser() {
  objet.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  objet.style.setProperty('--eclat', (.45 + .55 * Math.cos((ry + 40) * Math.PI / 180) ** 2).toFixed(2));
}
function boucle(t) {
  if (!visible) return;
  const dt = Math.min(50, t - avant);
  avant = t;
  if (!prise) {
    ry += elan * dt + (calme ? 0 : .018 * dt);
    elan *= .95;
    rx += (-8 - rx) * .03;
    poser();
  }
  requestAnimationFrame(boucle);
}
scene.addEventListener('pointerdown', e => {
  prise = { x: e.clientX, y: e.clientY };
  elan = 0;
  scene.setPointerCapture(e.pointerId);
});
scene.addEventListener('pointermove', e => {
  if (!prise) return;
  const dx = e.clientX - prise.x, dy = e.clientY - prise.y;
  ry += dx * .5;
  rx = Math.max(-40, Math.min(35, rx - dy * .25));
  elan = dx * .022;
  prise = { x: e.clientX, y: e.clientY };
  poser();
});
['pointerup', 'pointercancel'].forEach(n => scene.addEventListener(n, () => { prise = null; }));
scene.addEventListener('keydown', e => {
  const pas = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
  if (pas) { e.preventDefault(); ry += pas; poser(); }
});
new IntersectionObserver(([e]) => {
  const etait = visible;
  visible = e.isIntersecting;
  if (visible && !etait) requestAnimationFrame(boucle);
}).observe(scene);
poser();
requestAnimationFrame(boucle);

/* Deux lecteurs dans la même zone : l'album phare et les titres les plus connus. Chargés à l'approche. */
const zone = document.getElementById('lecteur'), onglets = [...document.querySelectorAll('.onglets button')];
let choix = onglets[0];
function lecteur() {
  const f = document.createElement('iframe');
  f.src = choix.dataset.src;
  f.title = 'Lecteur Deezer : ' + choix.textContent;
  f.allow = 'encrypted-media; clipboard-write';
  zone.replaceChildren(f);
}
onglets.forEach(b => b.addEventListener('click', () => {
  if (b === choix && zone.firstChild) return;
  choix = b;
  onglets.forEach(x => x.setAttribute('aria-pressed', x === b));
  lecteur();
}));
new IntersectionObserver((es, io) => {
  if (!es[0].isIntersecting) return;
  io.disconnect();
  if (!zone.firstChild) lecteur();
}, { rootMargin: '300px 0px' }).observe(zone);
document.addEventListener('securitypolicyviolation', e => {
  if (!e.blockedURI.includes('deezer')) return;
  const a = document.createElement('a');
  a.href = choix.dataset.link;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = 'Lecteur bloqué ici · ouvrir dans Deezer ↗';
  zone.replaceChildren(a);
});
