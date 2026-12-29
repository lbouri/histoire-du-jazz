/* Album en 3D : tourne seul, se fait glisser au doigt ou à la souris, et aux flèches du clavier. */
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const scene = document.getElementById('scene'), objet = document.getElementById('objet');
let ry = -28, rx = -8, elan = 0, prise = null, visible = true, avant = 0, eclat = '';

function poser() {
  objet.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  /* le reflet force un nouveau dessin : on ne le change que par paliers visibles */
  const e = (.45 + .55 * Math.cos((ry + 40) * Math.PI / 180) ** 2).toFixed(1);
  if (e !== eclat) objet.style.setProperty('--eclat', eclat = e);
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
  scene.classList.toggle('pause', !visible);
  if (visible && !etait) requestAnimationFrame(boucle);
}).observe(scene);
poser();
requestAnimationFrame(boucle);

/* Deux lecteurs dans la même zone : un album de la discographie, ou les titres les plus connus. */
const $ = id => document.getElementById(id);
const zone = $('lecteur'), onglets = [...document.querySelectorAll('.onglets button')];
let choix = onglets[0];
function lecteur() {
  if (!choix) return;
  const f = document.createElement('iframe');
  f.src = choix.dataset.src;
  f.title = 'Lecteur Deezer : ' + choix.textContent;
  f.allow = 'encrypted-media; clipboard-write';
  zone.replaceChildren(f);
}
function choisir(b) {
  choix = b;
  onglets.forEach(x => x.setAttribute('aria-pressed', x === b));
  lecteur();
}
onglets.forEach(b => b.addEventListener('click', () => { if (b !== choix || !zone.firstChild) choisir(b); }));
/* Le lecteur est lourd : on l'attend visible, et la discographie à l'arrêt, pour ne pas la ralentir. */
new IntersectionObserver((es, io) => {
  if (!es[0].isIntersecting) return;
  io.disconnect();
  (function pret() {
    if (saisie || bouge) return setTimeout(pret, 200);
    if (!zone.firstChild) lecteur();
  })();
}, { rootMargin: '60px 0px' }).observe(zone);
document.addEventListener('securitypolicyviolation', e => {
  if (!e.blockedURI.includes('deezer')) return;
  const a = document.createElement('a');
  a.href = choix.dataset.link;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = 'Lecteur bloqué ici · ouvrir dans Deezer ↗';
  zone.replaceChildren(a);
});

/* Discographie : les pochettes passent de gauche à droite, en 3D. Seules les plus proches sont dessinées. */
const flux = $('flux'), albums = JSON.parse($('albums').textContent), VISIBLES = innerWidth < 700 ? 3 : 5;
const phare = Math.max(0, albums.findIndex(a => a.p)), curseur = $('d-curseur');
const pourquoi = $('e-pourquoi').textContent, artiste = document.querySelector('h1').textContent;
const cartes = new Map();
let pos = phare, but = phare, saisie = null, bouge = false, montre = -1;
curseur.max = albums.length - 1;

const lienDe = a => a.d ? 'https://www.deezer.com/album/' + a.d : 'https://www.deezer.com/search/' + encodeURIComponent(artiste + ' ' + a.t);
/* Les variantes de couleur sont peintes une seule fois, en petites images : bien plus léger qu'un filtre. */
const TEINTES = 8, teintes = [], reserve = [];
let base = null;
const image = new Image();
image.onload = () => {
  const t = document.createElement('canvas');
  t.width = t.height = Math.min(480, Math.round(flux.clientHeight * .82 * Math.min(2, devicePixelRatio)));
  const x = t.getContext('2d', { willReadFrequently: true });
  try {
    x.drawImage(image, 0, 0, t.width, t.height);
    base = x.getImageData(0, 0, t.width, t.height);
  } catch { return; }
  for (const c of cartes.values()) habiller(c);
};
image.src = getComputedStyle(flux).getPropertyValue('--img').replace(/^\s*url\(["']?|["']?\)\s*$/g, '').replace(/^\.\.\/assets/, '../assets');
function teinte(k) {
  if (teintes[k]) return teintes[k];
  const t = document.createElement('canvas'), n = new ImageData(new Uint8ClampedArray(base.data), base.width), d = n.data;
  const a = k * 2 * Math.PI / TEINTES, c = Math.cos(a), s = Math.sin(a);
  const m = [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928,
    .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283,
    .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    d[i] = m[0] * r + m[1] * g + m[2] * b;
    d[i + 1] = m[3] * r + m[4] * g + m[5] * b;
    d[i + 2] = m[6] * r + m[7] * g + m[8] * b;
  }
  t.width = t.height = base.width;
  t.getContext('2d').putImageData(n, 0, 0);
  return teintes[k] = `url(${t.toDataURL('image/jpeg', .85)})`;
}
function habiller(c) {
  const a = albums[c.dataset.i], n = c.dataset.i * 7 + a.t.length * 3, art = c.querySelector('i').style, k = a.p ? 0 : (n * 5) % TEINTES;
  art.backgroundImage = base ? teinte(k) : '';
  art.filter = base || !k ? '' : `hue-rotate(${k * 360 / TEINTES}deg)`;
  art.backgroundSize = a.p ? '' : 100 + (n * 29) % 130 + '%';
  art.backgroundPosition = a.p ? '' : `${(n * 31) % 100}% ${(n * 53) % 100}%`;
  art.transform = a.p ? '' : `rotate(${(n % 4) * 90}deg)`;
}
function creer(i) {
  /* on réutilise les pochettes sorties de l'écran au lieu d'en fabriquer de nouvelles */
  let c = reserve.pop();
  if (!c) {
    c = document.createElement('div');
    c.setAttribute('role', 'option');
    c.innerHTML = '<div class="art"><i></i></div><small></small>';
    flux.append(c);
  }
  const a = albums[i];
  c.hidden = false;
  c.className = 'pochette' + (a.p ? ' phare' : '');
  c.setAttribute('aria-label', `${a.t}, ${a.a}`);
  c.querySelector('small').textContent = a.a;
  c.dataset.i = i;
  habiller(c);
  return c;
}
function dessiner() {
  const pas = flux.clientHeight * .5, c0 = Math.round(pos);
  for (const [i, c] of cartes) if (Math.abs(i - pos) > VISIBLES + 1) { c.hidden = true; reserve.push(c); cartes.delete(i); }
  for (let i = Math.max(0, c0 - VISIBLES); i <= Math.min(albums.length - 1, c0 + VISIBLES); i++) {
    if (!cartes.has(i)) cartes.set(i, creer(i));
    const x = i - pos, k = Math.max(-1, Math.min(1, x)), c = cartes.get(i);
    c.style.transform = `perspective(${pas * 5.5}px) translateX(${k * pas * .95 + (x - k) * pas * .5}px) translateZ(${-Math.abs(k) * pas * .6}px) rotateY(${-k * 58}deg)`;
    c.style.zIndex = 100 - Math.round(Math.abs(x) * 10);
    c.style.opacity = Math.max(0, Math.min(1, VISIBLES + .5 - Math.abs(x)));
    c.setAttribute('aria-selected', i === c0);
  }
  if (c0 !== montre) {
    montre = c0;
    const a = albums[c0];
    $('d-titre').textContent = a.t;
    $('d-annee').textContent = a.a + (a.p ? ' · album phare' : '') + ` · ${c0 + 1} sur ${albums.length}`;
    $('d-ecouter').textContent = a.d ? '▶ Écouter cet album' : 'Chercher sur Deezer ↗';
    if (document.activeElement !== curseur || !saisie) curseur.value = c0;
    const slug = location.pathname.split('/').pop().replace('.html', '');
    $('d-coeur').dataset.fav = JSON.stringify({ k: 'album', id: `album:${slug}:${a.a}:${a.t}`, t: a.t, s: `${artiste}, ${a.a}`, u: `musiciens/${slug}.html#${adresseAlbum(a.a, a.t)}`, d: lienDe(a), img: slug });
    Favoris.maj();
    $('d-prec').disabled = !c0;
    $('d-suiv').disabled = c0 === albums.length - 1;
  }
}
let tic = 0;
function glisse(t) {
  if (saisie) { bouge = false; return; }
  const d = but - pos;
  if (calme || Math.abs(d) < .002) { pos = but; dessiner(); bouge = false; return; }
  /* même durée sur un téléphone lent ou rapide */
  pos += d * (1 - Math.exp(-Math.min(120, t - tic) / 85));
  tic = t;
  dessiner();
  requestAnimationFrame(glisse);
}
function aller(i) {
  but = Math.max(0, Math.min(albums.length - 1, Math.round(i)));
  if (!bouge) { bouge = true; tic = performance.now() - 16; requestAnimationFrame(glisse); }
}
function ecouter() {
  const a = albums[but], lien = lienDe(a);
  if (!a.d) { open(lien, '_blank', 'noopener'); return; }
  const an = document.createElement('span');
  an.textContent = a.a;
  $('e-titre').replaceChildren(a.t + ' ', an);
  $('e-pourquoi').textContent = a.p ? pourquoi : '';
  $('e-lien').href = lien;
  let o = $('o-album');
  if (!o) {
    o = Object.assign(document.createElement('button'), { type: 'button', id: 'o-album' });
    o.addEventListener('click', () => choisir(o));
    onglets.unshift(o);
    document.querySelector('.onglets').prepend(o);
  }
  o.textContent = a.p ? 'L’album phare' : a.t;
  o.dataset.src = 'https://widget.deezer.com/widget/dark/album/' + a.d;
  o.dataset.link = lien;
  choisir(o);
  zone.scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'center' });
}
flux.addEventListener('pointerdown', e => {
  saisie = { x: e.clientX, x0: e.clientX, pos, v: 0, t: e.timeStamp };
  flux.setPointerCapture(e.pointerId);
});
flux.addEventListener('pointermove', e => {
  if (!saisie) return;
  const echelle = flux.clientHeight * .38, dt = Math.max(1, e.timeStamp - saisie.t);
  saisie.v = .7 * saisie.v + .3 * (saisie.x - e.clientX) / dt;
  saisie.x = e.clientX;
  saisie.t = e.timeStamp;
  pos = Math.max(-.4, Math.min(albums.length - .6, saisie.pos + (saisie.x0 - e.clientX) / echelle));
  dessiner();
});
flux.addEventListener('pointerup', e => {
  if (!saisie) return;
  const s = saisie, touche = Math.abs(e.clientX - s.x0) < 6;
  saisie = null;
  if (!touche) { aller(pos + Math.max(-6, Math.min(6, s.v * 2.4))); return; }
  const c = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest('.pochette')).find(Boolean);
  if (!c) return aller(pos);
  if (+c.dataset.i === Math.round(pos)) ecouter(); else aller(+c.dataset.i);
});
flux.addEventListener('pointercancel', () => { saisie = null; aller(pos); });
flux.addEventListener('keydown', e => {
  const i = { ArrowLeft: but - 1, ArrowRight: but + 1, Home: 0, End: albums.length - 1 }[e.key];
  if (i !== undefined) { e.preventDefault(); aller(i); }
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ecouter(); }
});
flux.addEventListener('dragstart', e => e.preventDefault());
curseur.addEventListener('input', () => aller(+curseur.value));
$('d-prec').addEventListener('click', () => aller(but - 1));
$('d-suiv').addEventListener('click', () => aller(but + 1));
$('d-ecouter').addEventListener('click', ecouter);
addEventListener('resize', dessiner);
if (albums.length < 2) document.querySelector('.pilote').hidden = true;
dessiner();

/* Une adresse en #disque-1959-kindofblue ouvre la discographie sur cet album. */
function versAlbum() {
  if (!location.hash.startsWith('#disque-')) return;
  const i = albums.findIndex(a => '#' + adresseAlbum(a.a, a.t) === location.hash);
  if (i < 0) return;
  pos = but = i;
  dessiner();
  document.getElementById('discographie').scrollIntoView({ behavior: 'instant', block: 'start' });
}
addEventListener('hashchange', versAlbum);
versAlbum();
