/* Idées de départ : des accompagnements écrits pour ce site, à compléter avec son propre instrument. */
const Idees = (() => {
  const n = (t, d, p, v) => ({ t, d, p, v });
  const QUAL = { 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], d: [0, 3, 6, 10] };

  /* basse « qui marche » : fondamentale, tierce, quinte, puis une note voisine de l'accord suivant */
  function marche(accords) {
    const o = [];
    accords.forEach(([f, q], i) => {
      const suite = accords[(i + 1) % accords.length][0], a = QUAL[q], t = i * 48;
      const ligne = i % 2 ? [f, f + a[2], f + a[1]] : [f, f + a[1], f + a[2]];
      ligne.push(Math.abs(suite - 1 - ligne[2]) < Math.abs(suite + 1 - ligne[2]) ? suite - 1 : suite + 1);
      ligne.forEach((p, k) => o.push(n(t + k * 12, 12, p < 28 ? p + 12 : p, k ? .6 : .72)));
    });
    return o;
  }
  function ride(mesures, v = .55) {
    const o = [];
    for (let m = 0; m < mesures; m++) {
      const t = m * 48;
      for (const [k, f] of [[0, 1], [12, 1.15], [18, .8], [24, 1], [36, 1.15], [42, .8]]) o.push(n(t + k, 6, 'ride', Math.min(1, v * f)));
      o.push(n(t + 12, 12, 'pied', .6), n(t + 36, 12, 'pied', .6));
      if (m % 4 === 3) o.push(n(t + 42, 6, 'claire', .5));
      if (m % 2 === 0) o.push(n(t, 12, 'grosse', .4));
    }
    return o;
  }

  const blues = () => {
    const F = 29, Sib = 34, g = [[F, 7], [Sib, 7], [F, 7], [F, 7], [Sib, 7], [Sib, 7], [F, 7], [38, 7], [31, 'm7'], [36, 7], [F, 7], [36, 7]];
    return { titre: 'Blues du soir', tempo: 126, swing: 70, mesures: 12, cle: -1, gamme: 'blues', actif: 'saxophone', pistes: { contrebasse: marche(g), batterie: ride(12) } };
  };
  const ballade = () => {
    const g = [[50, 'm7'], [43, 7], [48, 'maj7'], [45, 'm7'], [50, 'm7'], [43, 7], [48, 'maj7'], [48, 'maj7']], piano = [], basse = [], bat = [];
    /* les voix bougent le moins possible d'un accord à l'autre */
    const voix = [[60, 65, 69, 76], [59, 65, 69, 76], [59, 64, 67, 74], [60, 64, 67, 72], [60, 65, 69, 76], [59, 65, 69, 76], [59, 64, 67, 74], [57, 64, 67, 74]];
    g.forEach(([f], i) => {
      const t = i * 48, b = f - 12 < 28 ? f : f - 12;
      voix[i].forEach(p => piano.push(n(t, 48, p, .42)));
      basse.push(n(t, 36, b, .55), n(t + 36, 12, b + 7 > 50 ? b - 5 : b + 7, .45));
      for (const k of [0, 12, 24, 36]) bat.push(n(t + k, 12, 'balai', k % 24 ? .62 : .5));
      bat.push(n(t + 12, 12, 'pied', .4), n(t + 36, 12, 'pied', .4));
    });
    return { titre: 'Ballade de minuit', tempo: 66, swing: 40, mesures: 8, cle: 0, gamme: 'majeure', actif: 'trompette', sons: { trompette: 'sourdine' }, pistes: { piano, contrebasse: basse, batterie: bat } };
  };
  const bossa = () => {
    const g = [[38, [57, 60, 65, 69]], [38, [57, 60, 65, 69]], [43, [57, 59, 65, 69]], [43, [57, 59, 65, 69]], [36, [55, 59, 64, 67]], [45, [55, 60, 64, 67]], [38, [57, 60, 65, 69]], [43, [57, 59, 65, 69]]], guitare = [], basse = [], bat = [];
    g.forEach(([f, v], i) => {
      const t = i * 48, q = f + 7 > 50 ? f - 5 : f + 7;
      for (const [k, d] of i % 2 ? [[6, 12], [24, 12], [36, 12]] : [[0, 12], [18, 12], [36, 12]]) v.forEach(p => guitare.push(n(t + k, d, p, .5)));
      basse.push(n(t, 18, f, .68), n(t + 18, 6, q, .5), n(t + 24, 18, q, .66), n(t + 42, 6, f, .48));
      for (let k = 0; k < 48; k += 6) bat.push(n(t + k, 6, 'charley', k % 12 ? .35 : .5));
      for (const k of i % 2 ? [12, 30] : [0, 18, 36]) bat.push(n(t + k, 6, 'rim', .6));
      for (const k of [0, 18, 24, 42]) bat.push(n(t + k, 6, 'grosse', k % 24 ? .35 : .5));
    });
    return { titre: 'Bossa du dimanche', tempo: 132, swing: 0, mesures: 8, cle: 0, gamme: 'majeure', actif: 'vibraphone', pistes: { guitare, contrebasse: basse, batterie: bat } };
  };
  const cinq = () => {
    const bat = [], basse = [], piano = [];
    for (let m = 0; m < 8; m++) {
      const t = m * 60;
      for (const k of [0, 12, 18, 24, 36, 48, 54]) bat.push(n(t + k, 6, 'ride', k % 12 ? .45 : .58));
      bat.push(n(t + 12, 12, 'pied', .55), n(t + 36, 12, 'pied', .55), n(t, 12, 'grosse', .5));
      basse.push(n(t, 36, 38, .7), n(t + 36, 24, m % 2 ? 43 : 45, .6));
      for (const p of [53, 57, 60]) piano.push(n(t + 6, 6, p, .45));
      for (const p of m % 2 ? [53, 58, 62] : [52, 55, 61]) piano.push(n(t + 36, 24, p, .45));
    }
    return { titre: 'Cinq pas dehors', tempo: 160, swing: 65, metre: 5, mesures: 8, cle: -1, gamme: 'bluesm', actif: 'saxophone', pistes: { piano, contrebasse: basse, batterie: bat } };
  };

  return [
    { nom: 'Page blanche', texte: 'Rien. Tout est à vous.', faire: null },
    { nom: 'Blues en fa', texte: 'Contrebasse et batterie tournent, le saxo vous attend.', faire: blues },
    { nom: 'Ballade', texte: 'Piano et balais, trompette bouchée.', faire: ballade },
    { nom: 'Bossa', texte: 'Guitare et rythme léger, vibraphone par-dessus.', faire: bossa },
    { nom: 'À cinq temps', texte: 'Un groove qui boite, pour changer.', faire: cinq }
  ];
})();
