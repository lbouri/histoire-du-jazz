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
