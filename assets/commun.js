/* Présent sur toutes les pages : favoris, et flèche pour remonter. */
/* Favoris gardés dans ce navigateur (localStorage) : aucun compte, aucun cookie, rien n'est envoyé. */
const Favoris = {
  cle: 'jazz-favoris',
  lire() {
    try { return JSON.parse(localStorage.getItem(this.cle)) || []; } catch { return []; }
  },
  a(id) { return this.lire().some(f => f.id === id); },
  basculer(f) {
    const l = this.lire(), i = l.findIndex(x => x.id === f.id);
    if (i < 0) l.unshift(f); else l.splice(i, 1);
    try { localStorage.setItem(this.cle, JSON.stringify(l)); } catch { return null; }
    this.maj();
    return i < 0;
  },
  /* un bouton cœur porte ses informations dans data-fav (JSON) */
  maj() {
    const l = new Set(this.lire().map(f => f.id));
    document.querySelectorAll('[data-fav]').forEach(b => {
      const f = JSON.parse(b.dataset.fav), on = l.has(f.id);
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', (on ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + f.t);
    });
    document.querySelectorAll('.nb-fav').forEach(n => { n.textContent = l.size || ''; });
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fav]');
  if (!b) return;
  e.preventDefault();
  if (Favoris.basculer(JSON.parse(b.dataset.fav)) === null) b.title = 'Ce navigateur refuse de garder les favoris.';
});
addEventListener('storage', () => Favoris.maj());
addEventListener('pageshow', () => Favoris.maj());
Favoris.maj();

/* Flèche en bas à droite, dès qu'on a descendu un écran. */
const haut = document.createElement('button');
haut.type = 'button';
haut.className = 'haut';
haut.setAttribute('aria-label', 'Revenir en haut');
haut.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5.500 11.500 12 5l6.500 6.500"/></svg>';
haut.addEventListener('click', () => {
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches, loin = 2.5 * innerHeight;
  /* de très loin, on saute l'essentiel du trajet et on finit en douceur */
  if (scrollY > loin) scrollTo({ top: loin, behavior: 'instant' });
  scrollTo({ top: 0, behavior: calme ? 'auto' : 'smooth' });
});
document.body.append(haut);
const repere = document.createElement('i');
repere.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:90vh;pointer-events:none';
repere.setAttribute('aria-hidden', 'true');
document.body.append(repere);
new IntersectionObserver(([e]) => document.body.classList.toggle('descendu', !e.isIntersecting)).observe(repere);
