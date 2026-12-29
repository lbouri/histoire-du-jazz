/* Lecteurs Deezer des pages de courants : chargés à l'approche, remplacés par un lien s'ils sont bloqués. */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  io.unobserve(e.target);
  const s = e.target.closest('.spot'), f = document.createElement('iframe');
  f.src = s.dataset.src;
  f.title = 'Lecteur Deezer : ' + s.dataset.title;
  f.allow = 'encrypted-media; clipboard-write';
  e.target.replaceChildren(f);
}), { rootMargin: '250px 0px' });
document.querySelectorAll('.frame').forEach(f => io.observe(f));
document.addEventListener('securitypolicyviolation', e => {
  if (!e.blockedURI.includes('deezer')) return;
  document.querySelectorAll('.frame iframe').forEach(f => {
    const a = document.createElement('a');
    a.href = f.closest('.spot').dataset.link;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Lecteur bloqué ici · ouvrir dans Deezer ↗';
    f.replaceWith(a);
  });
});
