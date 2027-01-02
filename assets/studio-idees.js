/* Idées de départ : une grille d'accords, une allure et un groupe. La place du soliste est toujours libre. */
const Idees = (() => {
  const G = Groupe;
  const idee = (grille, x) => () => { const accords = Array.isArray(grille) ? G.grille(...grille) : G.lireGrille(grille); return { accords, mesures: accords.length, ...x }; };

  const blues = idee(['blues', -1], { titre: 'Blues du soir', allure: 'swing', tempo: 126, swing: 70, cle: -1, gamme: 'blues', palette: [5, 8, 10, 11, 0, 3], actif: 'saxophone', blocs: { piano: 2, contrebasse: 2, batterie: 2 } });
  const swing = idee('10:maj7 7:m7 0:m7 5:7 2:m7 7:7 0:m7+5:7 10:6', { titre: 'Swing du samedi', allure: 'swing', tempo: 148, swing: 70, cle: -2, gamme: 'majeure', palette: [10, 0, 2, 5, 7], actif: 'saxophone', blocs: { guitare: 2, piano: 2, contrebasse: 2, batterie: 2 } });
  const ballade = idee('2:m7 7:7 0:maj7 9:m7 2:m7 7:7 0:maj7 0:6', { titre: 'Ballade de minuit', allure: 'ballade', tempo: 66, swing: 40, cle: 0, gamme: 'majeure', palette: [0, 2, 4, 7, 9], actif: 'trompette', sons: { trompette: 'sourdine' }, blocs: { piano: 2, contrebasse: 1, batterie: 2 } });
  const bossa = idee('2:m7 2:m7 7:7 7:7 0:maj7 9:m7 2:m7 7:7', { titre: 'Bossa du dimanche', allure: 'bossa', tempo: 132, swing: 0, cle: 0, gamme: 'majeure', palette: [0, 2, 4, 7, 9], actif: 'vibraphone', blocs: { guitare: 2, contrebasse: 2, batterie: 2 } });
  const bebop = idee('10:7 3:7 10:7 10:7 3:7 3:7 10:7 2:m7b5+7:7b9 0:m7 5:7 10:7+7:7 0:m7+5:7', { titre: 'Minuit moins le quart', allure: 'bebop', tempo: 224, swing: 45, cle: -2, gamme: 'blues', palette: [10, 1, 3, 4, 5, 8], actif: 'trompette', blocs: { piano: 2, contrebasse: 2, batterie: 2 } });
  const modal = idee('2:m7 2:m7 2:m7 2:m7 7:sus 7:sus 2:m7 2:m7', { titre: 'Grand ciel', allure: 'modal', tempo: 132, swing: 62, cle: 0, gamme: 'majeure', palette: [2, 5, 7, 9, 0], actif: 'trompette', blocs: { piano: 2, contrebasse: 2, batterie: 2 } });
  const funk = idee('4:m7 9:7 4:m7 9:7 4:m7 9:7 0:maj7 9:7', { titre: 'Trottoir d’en face', allure: 'funk', tempo: 98, swing: 0, cle: 1, gamme: 'bluesm', palette: [4, 7, 9, 11, 2], actif: 'saxophone', blocs: { guitare: 2, contrebasse: 2, batterie: 2 } });
  const cinq = idee('2:m7+9:m7 2:m7+7:m7 2:m7+9:m7 2:m7+7:m7 10:maj7+0:7 2:m7+7:m7 10:maj7+0:7 2:m7+9:m7', { titre: 'Cinq pas dehors', allure: 'swing', metre: 5, tempo: 160, swing: 65, cle: -1, gamme: 'bluesm', palette: [2, 5, 7, 8, 9, 0], actif: 'saxophone', blocs: { piano: 2, contrebasse: 1, batterie: 2 } });

  return [
    { nom: 'Page blanche', texte: 'Rien. Tout est à vous.', faire: null },
    { nom: 'Blues en fa', texte: 'Piano, contrebasse, batterie : le saxo vous attend.', faire: blues },
    { nom: 'Swing', texte: 'Ça marche, ça danse, tout le groupe est là.', faire: swing },
    { nom: 'Ballade', texte: 'Piano et balais, trompette bouchée.', faire: ballade },
    { nom: 'Bossa', texte: 'Guitare et rythme léger, vibraphone par-dessus.', faire: bossa },
    { nom: 'Bebop', texte: 'Très rapide. Accrochez-vous.', faire: bebop },
    { nom: 'Modal', texte: 'Peu d’accords, beaucoup d’espace.', faire: modal },
    { nom: 'Jazz-funk', texte: 'Droit, carré, la basse devant.', faire: funk },
    { nom: 'À cinq temps', texte: 'Un groove qui boite, pour changer.', faire: cinq }
  ];
})();
