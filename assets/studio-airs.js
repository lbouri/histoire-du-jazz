/* Les airs : mélodies du domaine public (et quelques-unes écrites pour ce site), avec leurs accords en chiffres.
   Notation : nom, octave, durée (w ronde, h blanche, q noire, e croche, s double, t croche de triolet) ; « . » pointée, « ~ » liée à la suivante. */
const Airs = (() => {
  const SAINTS = 'rq c4q e4q f4q|g4w|rq c4q e4q f4q|g4w|rq c4q e4q f4q|g4h e4h|c4h e4h|d4w|rq e4q e4q d4q|c4h. c4q|e4h g4h|g4q f4h.|rh e4q f4q|g4h e4h|c4h d4h|c4w';
  const CLAIR = 'c4q c4q c4q d4q|e4h d4h|c4q e4q d4q d4q|c4w';
  const VENT = 'e4q e4q e4h|e4q e4q e4h|e4q g4q c4q. d4e|e4w|f4q f4q f4q. f4e|f4q e4q e4q e4e e4e|';
  const RAG = 'e4e c5q e4e c5q e4e c5e~|c5h~ c5e';
  const RIFF = 'g4e a4e c5q a4q g4q|eb4e e4e g4h rq';
  const JACQUES = 'c4q d4q e4q c4q|c4q d4q e4q c4q|e4q f4q g4h|e4q f4q g4h|g4e a4e g4e f4e e4q c4q|g4e a4e g4e f4e e4q c4q|c4q g3q c4h|c4q g3q c4h';
  const MAMAN = 'c4q c4q g4q g4q|a4q a4q g4h|f4q f4q e4q e4q|d4q d4q c4h';
  const MOUTON = 'g4q g4q f4q f4q|e4q e4q d4h';
  const CRUCHE = 'f4q a4q a4h|b4q b4e b4e a4q b4q|';
  const NUIT = 'g4q. a4e g4q|e4h.', CIEL = `a4h a4q|c5q. b4e a4q|${NUIT}`;
  const MARIN = 'e4q f#4q g4q a4q|g4q e4q d4q b3q|a3h a3h', POSE = 'd4q g3q b3q d4q';
  const ELISE = 'e5e d#5e e5e b4e d5e c5e|a4q. c4e e4e a4e', LISE = 'b4q. e4e g#4e b4e|c5q. e4e e5e d#5e';
  const CARMEN = 'g4q g4e g4e f#4q f4q|e4q e4e e4e d#4q d4q|c4t d4t c4t b3e c4e d4q c4q|b3h';
  const GALOP = 'c4h d4e f4e e4e d4e|g4q g4q g4e a4e e4e f4e|d4q d4q d4e f4e e4e d4e|';
  const ROI = 'a3e b3e c4e d4e e4e c4e e4q|d#4e b3e d#4q d4e bb3e d4q|a3e b3e c4e d4e e4e c4e e4e a4e|g4e e4e c4e e4e g4h';
  const GROTTE = 'e4e f#4e g#4e a4e b4e g#4e b4q|c5e g#4e c5q b4e ';
  const MINUIT = 'rq a3e c4e d4q eb4e d4e|c4q a3h rq';
  const METRO = 'e4e g4s a4s rq b4e a4s g4s rq|e4e g4s a4s rq c#5e b4s a4s g4q|e4e g4s a4s rq b4e a4s g4s rq|d4e e4q e4e rh';
  const MATIN = 'a4q. g4e f4q d4q|b4q. a4e g4q f4q|e4q. g4e b4h|a4h g4h|a4q. g4e f4q a4q|g4q. f4e d4q b3q|c4q. d4e e4h';
  const A = [
    { id: 'clair', nom: 'Au clair de la lune', texte: 'Pour commencer en douceur.', genre: 'chanson', niveau: 1, tempo: 112, swing: 60, allure: 'swing',
      air: `${CLAIR}|${CLAIR}|d4q d4q d4q d4q|a3h a3h|d4q c4q b3q a3q|g3w|${CLAIR}`, accords: '0:6 0:6+7:7 0:6+7:7 0:6 0:6 0:6+7:7 0:6+7:7 0:6 7:7 5:6 2:m7+7:7 7:7 0:6 0:6+7:7 0:6+7:7 0:6' },
    { id: 'blues', nom: 'Premier blues', texte: 'Un petit riff, écrit pour ce site.', genre: 'jazz', niveau: 1, tempo: 116, swing: 70, allure: 'swing',
      air: `${RIFF}|${RIFF}|g4e a4e c5q a4q g4q|f4e g4e a4h rq|${RIFF}|d5q b4q g4h|c5q a4q f4h|g4e a4e c5q a4q g4q|c4h rh`, accords: '0:7 0:7 0:7 0:7 5:7 5:7 0:7 0:7 7:7 5:7 0:7 0:7' },
    { id: 'saints', nom: 'When the Saints', texte: 'Le grand air des fanfares de La Nouvelle-Orléans.', genre: 'jazz', niveau: 1, tempo: 152, swing: 70, allure: 'swing',
      air: SAINTS, accords: '0:6 0:6 0:6 0:6 0:6 0:6 0:6 7:7 7:7 0:6 0:7 5:6 5:m6 0:6 2:m7+7:7 0:6' },
    { id: 'joie', nom: 'Ode à la joie', texte: 'Beethoven, 1824, mais ça swingue.', genre: 'classique', niveau: 1, tempo: 132, swing: 65, allure: 'swing',
      air: 'e4q e4q f4q g4q|g4q f4q e4q d4q|c4q c4q d4q e4q|e4q. d4e d4h|e4q e4q f4q g4q|g4q f4q e4q d4q|c4q c4q d4q e4q|d4q. c4e c4h|d4q d4q e4q c4q|d4q e4e f4e e4q c4q|d4q e4e f4e e4q d4q|c4q d4q g3h|e4q e4q f4q g4q|g4q f4q e4q d4q|c4q c4q d4q e4q|d4q. c4e c4h',
      accords: '0:6 7:7 0:6 7:7 0:6 7:7 0:6 7:7+0:6 7:7 7:7 4:7 2:7+7:7 0:6 7:7 0:6 7:7+0:6' },
    { id: 'jacques', nom: 'Frère Jacques', texte: 'Tout le monde la connaît.', genre: 'chanson', niveau: 1, tempo: 126, swing: 65, allure: 'swing',
      air: `${JACQUES}|${JACQUES}`, accords: '0:6 9:m7 0:6 0:6 0:7 5:6+0:6 7:7+0:6 7:7+0:6 0:6 9:m7 0:6 0:6 0:7 5:6+0:6 7:7+0:6 7:7+0:6' },
    { id: 'maman', nom: 'Ah ! vous dirai-je, maman', texte: 'Chanson française du XVIIIᵉ siècle.', genre: 'chanson', niveau: 1, tempo: 120, swing: 65, allure: 'swing',
      air: `${MAMAN}|${MOUTON}|${MOUTON}|${MAMAN}`, accords: '0:6 5:6+0:6 5:6+0:6 7:7+0:6 0:6+5:6 0:6+7:7 0:6+5:6 0:6+7:7 0:6 5:6+0:6 5:6+0:6 7:7+0:6' },
    { id: 'revoir', nom: 'Ce n’est qu’un au revoir', texte: 'Auld Lang Syne, air écossais.', genre: 'chanson', niveau: 1, tempo: 104, swing: 55, allure: 'swing',
      air: 'rh. g3q|c4q. c4e c4q e4q|d4q. c4e d4q e4q|c4q. c4e e4q g4q|a4h. a4q|g4q. e4e e4q c4q|d4q. c4e d4q e4q|c4q. a3e a3q g3q|c4h. a4q|g4q. e4e e4q c4q|d4q. c4e d4q a4q|g4q. e4e e4q g4q|a4h. c5q|g4q. e4e e4q c4q|d4q. c4e d4q e4q|c4q. a3e a3q g3q|c4w',
      accords: '7:7 0:6 7:7 0:7 5:6 0:6 7:7 5:6+7:7 0:6 0:6 7:7 0:7 5:6 0:6 7:7 5:6+7:7 0:6' },
    { id: 'riverside', nom: 'Down by the Riverside', texte: 'Un spiritual que chantait Sister Rosetta Tharpe.', genre: 'jazz', niveau: 2, tempo: 126, swing: 70, allure: 'swing',
      air: 'rh. c4e d4e|e4e g3q a3e c4e c4e c4q|e4q e4e d#4e e4e d4e c4q|d4q d4e c4e d4e c4e a3q|c4q c4e a3e c4s a3s g3e c4e d4e|e4e g3q a3e c4e c4e c4q|e4q d4e d#4e e4s d4s c4e c4e c4e|e4e d4q f4e e4q d4q|c4h. c4e c4e|f4e f4q f4e f4q c4e d4e|e4e e4q e4e e4q c4e c4e|e4e d4q f4e e4q d4q|c4w',
      accords: '0:6 0:6 0:6 7:7 0:6 0:6 0:6 7:7 0:6+0:7 5:6 0:6 7:7 0:6' },
    { id: 'cruche', nom: 'Little Brown Jug', texte: 'Joseph Winner, 1869. Le succès de Glenn Miller en 1939.', genre: 'jazz', niveau: 2, tempo: 168, swing: 70, allure: 'swing',
      air: `e4q g4q g4h|${CRUCHE}c5q d5q e5h|e4q g4q g4h|${CRUCHE}d5q c5q c5h|e5q c5q g4q e4q|${CRUCHE}c5q d5q e5h|e5q c5q g4q e4q|${CRUCHE}d5q c5q c5h`,
      accords: '0:6 5:6 7:7 0:6 0:6 5:6 7:7 0:6 0:6 5:6 7:7 0:6 0:6 5:6 7:7 0:6' },
    { id: 'lomond', nom: 'Loch Lomond', texte: 'Air écossais, que Maxine Sullivan a fait swinguer en 1937.', genre: 'jazz', niveau: 2, tempo: 112, swing: 70, allure: 'swing',
      air: 'rh. g3q|c4q c4e d4e e4q d4e c4e|d4q d4e c4e a3q g3q|c4q c4q c4q e4e g4e|a4h g4q g4q|a4q a4e g4e e4q e4e g4e|f4e e4e d4e c4e a3q g3e a3e|c4q e4e g4e a4q g4e e4e|d4h c4q g3q|c4q c4e d4e e4q d4e c4e|d4e e4e d4e c4e a3q g3e a3e|c4q c4q c4q e4e g4e|a4h g4q g4q|a4q c5e a4e g4q e4e g4e|f4e e4e d4e c4e a3q g3e a3e|c4e c4e e4e g4e a4q g4e e4e|d4h c4h',
      accords: '7:7 0:6+9:m7 2:m7+7:7 0:6 5:6+7:7 5:6+0:6 2:m7+7:7 0:6+5:6 7:7+0:6 0:6+9:m7 2:m7+7:7 0:6 5:6+7:7 5:6+0:6 2:m7+7:7 0:6+5:6 7:7+0:6' },
    { id: 'minuit', nom: 'Blues de minuit', texte: 'Un blues mineur, écrit pour ce site.', genre: 'jazz', niveau: 2, tempo: 92, swing: 68, allure: 'swing',
      air: `${MINUIT}|${MINUIT}|rq d4e f4e g4q ab4e g4e|f4q d4h rq|${MINUIT}|a4q f4q eb4q c4q|b3q d4q g#3h|rq a3e c4e d4q eb4e d4e|a3w`, accords: '9:m7 9:m7 9:m7 9:m7 2:m7 2:m7 9:m7 9:m7 5:7 4:7b9 9:m7 9:m7' },
    { id: 'matin', nom: 'Bossa du matin', texte: 'Douce et droite, écrite pour ce site.', genre: 'jazz', niveau: 2, tempo: 126, swing: 0, allure: 'bossa',
      air: `${MATIN}|e4h c#4h|${MATIN}|c4w`, accords: '2:m7 7:7 0:maj7 0:6 2:m7 7:7 0:maj7 9:7 2:m7 7:7 0:maj7 0:6 2:m7 7:7 0:maj7 0:6' },
    { id: 'susanna', nom: 'Oh! Susanna', texte: 'Stephen Foster, 1848.', genre: 'chanson', niveau: 2, tempo: 144, swing: 60, allure: 'swing',
      air: 'rh. c4e d4e|e4q g4q g4q. a4e|g4q e4q c4q. d4e|e4q e4q d4q c4q|d4h. c4e d4e|e4q g4q g4q. a4e|g4q e4q c4q. d4e|e4q e4q d4q d4q|c4w|f4h f4h|a4q a4h a4q|g4q g4q e4q c4q|d4h. c4e d4e|e4q g4q g4q. a4e|g4q e4q c4q. d4e|e4q e4q d4q d4q|c4w',
      accords: '7:7 0:6 0:6 0:6 7:7 0:6 0:6 0:6+7:7 0:6 5:6 5:6 0:6 7:7 0:6 0:6 0:6+7:7 0:6' },
    { id: 'nuit', nom: 'Douce nuit', texte: 'Franz Xaver Gruber, 1818. Lent, à trois temps.', genre: 'chanson', niveau: 2, tempo: 88, swing: 40, metre: 3, allure: 'ballade',
      air: `${NUIT}|${NUIT}|d5h d5q|b4h.|c5h c5q|g4h.|${CIEL}|${CIEL}|d5h d5q|f5q. d5e b4q|c5h.|e5h.|c5q g4q e4q|g4q. f4e d4q|c4h.|c4h.`,
      accords: '0:6 0:6 0:6 0:6 7:7 7:7 0:6 0:6 5:6 5:6 0:6 0:6 5:6 5:6 0:6 0:6 7:7 7:7 0:6 0:6 0:6 7:7 0:6 0:6' },
    { id: 'marin', nom: 'Drunken Sailor', texte: 'Chant de marins, avec un parfum modal.', genre: 'chanson', niveau: 2, tempo: 144, swing: 60, allure: 'modal',
      air: `e4q e4e e4e e4q e4e e4e|e4q a3q c4q e4q|d4q d4e d4e d4q d4e d4e|${POSE}|e4q e4e e4e e4q e4e e4e|${MARIN}|e4h e4q. e4e|e4q a3q c4q e4q|d4h d4q. d4e|${POSE}|e4h e4q. e4e|${MARIN}`,
      accords: '9:m7 9:m7 7:6 7:6 9:m7 9:m7 7:6+4:m7 9:m7 9:m7 9:m7 7:6 7:6 9:m7 9:m7 7:6+4:m7 9:m7' },
    { id: 'danny', nom: 'Danny Boy', texte: 'L’air de Londonderry, 1855. Bill Evans l’a joué au piano.', genre: 'jazz', niveau: 2, tempo: 72, swing: 30, allure: 'ballade',
      air: 'rh re b3e c4e d4e|e4q. d4e e4e a4e g4e e4e|d4e c4e a3q. c4e e4e f4e|g4q. a4e g4e e4e c4e e4e|d4h re b3e c4e d4e|e4q. d4e e4e a4e g4e e4e|d4e c4e a3q. b3e c4e d4e|e4q. f4e e4e d4e c4e d4e|c4h re g4e a4e b4e|c5q. b4e b4e a4e g4e a4e|g4e e4e c4q. g4e a4e b4e|c5q. b4e b4e a4e g4e e4e|d4h re g4e g4e g4e|e5q. d5e d5e c5e a4e c5e|g4e e4e c4q. b3e c4e d4e|e4e a4e g4e e4e d4e c4e a3e b3e|c4w',
      accords: '7:7 0:6 5:6 0:6+9:m7 2:m7+7:7 0:6 5:6+7:7 0:6+7:7 0:6 0:6+5:6 0:6+7:7 0:6+5:6 2:m7+7:7 0:6+5:6 0:6+7:7 0:6+7:7 0:6' },
    { id: 'metro', nom: 'Funk du métro', texte: 'Sec et droit, écrit pour ce site.', genre: 'jazz', niveau: 3, tempo: 96, swing: 0, cle: 1, allure: 'funk',
      air: `${METRO}|${METRO}|g4e g4e a4q b4q a4e g4e|b4e b4e a4q f#4h|e4e g4s a4s rq b4e a4s g4s rq|d4e e4q e4e rh`, accords: '4:m7 9:7 4:m7 4:m7 4:m7 9:7 4:m7 4:m7 0:maj7 11:7 4:m7 4:m7' },
    { id: 'elise', nom: 'La Lettre à Élise', texte: 'Beethoven, en valse jazz.', genre: 'classique', niveau: 3, tempo: 126, swing: 30, metre: 3, allure: 'swing',
      air: `rh e5e d#5e|${ELISE}|${LISE}|${ELISE}|b4q. e4e c5e b4e|a4q. b4e c5e d5e|e5q. g4e f5e e5e|d5q. f4e e5e d5e|c5q. e4e d5e c5e|b4q. e4e e5e d#5e|${ELISE}|${LISE}|${ELISE}|b4q. e4e c5e b4e|a4h.`,
      accords: '4:7 9:m7 9:m7 4:7 9:m7 9:m7 9:m7 4:7 9:m7 0:maj7 7:7 9:m7 4:7 9:m7 9:m7 4:7 9:m7 9:m7 9:m7 4:7 9:m7' },
    { id: 'carmen', nom: 'Habanera', texte: 'Carmen de Bizet, 1875, sur un rythme latin.', genre: 'classique', niveau: 3, tempo: 116, swing: 0, allure: 'bossa',
      air: `rh a4q g#4q|${CARMEN} a4q g#4q|${CARMEN} a4q g#4q|${CARMEN} c4e b3e g#3q|a3w`, accords: '9:m7 9:m7 4:7 9:m7 4:7 9:m7 4:7 9:m7 4:7 9:m7 4:7 9:m7 4:7 9:m6' },
    { id: 'galop', nom: 'Le galop d’Orphée', texte: 'Offenbach, 1858 : le French cancan.', genre: 'classique', niveau: 3, tempo: 152, swing: 0, allure: 'swing',
      air: `${GALOP}c4e c5e b4e a4e g4e f4e e4e d4e|${GALOP}c4e g4e d4e e4e c4h|${GALOP}c4e c5e b4e a4e g4e f4e e4e d4e|${GALOP}c4e g4e d4e e4e c4h`, accords: '0:6 0:6 7:7 0:6+7:7 0:6 0:6 7:7 0:6 0:6 0:6 7:7 0:6+7:7 0:6 0:6 7:7 0:6' },
    { id: 'roi', nom: 'Le roi de la montagne', texte: 'Grieg, Peer Gynt, 1875.', genre: 'classique', niveau: 3, tempo: 132, swing: 0, allure: 'swing',
      air: `${ROI}|${GROTTE}g#4e b4q|${GROTTE.split('|')[0]}|c5e g#4e c5q b4h|${ROI}|a3q e4q a4h`, accords: '9:m7 11:7+10:7 9:m7 0:6 4:7 4:7 4:7 4:7 9:m7 11:7+10:7 9:m7 0:6 9:m6' },
    { id: 'vent', nom: 'Vive le vent', texte: 'Jingle Bells, James Pierpont, 1857.', genre: 'chanson', niveau: 2, tempo: 160, swing: 60, allure: 'swing',
      air: `${VENT}e4q d4q d4q e4q|d4h g4h|${VENT}g4q g4q f4q d4q|c4w`, accords: '0:6 0:6 0:6 0:7 5:6 0:6 2:7 7:7 0:6 0:6 0:6 0:7 5:6 0:6 7:7 0:6' },
    { id: 'grace', nom: 'Amazing Grace', texte: 'Lent et large, à trois temps.', genre: 'jazz', niveau: 2, tempo: 84, swing: 40, metre: 3, allure: 'ballade',
      air: 'rh g3q|c4h e4e c4e|e4h d4q|c4h a3q|g3h g3q|c4h e4e c4e|e4h d4q|g4h.|g4h e4q|g4h e4e c4e|e4h d4q|c4h a3q|g3h g3q|c4h e4e c4e|e4h d4q|c4h.|c4h.', accords: '0:6 0:6 0:7 5:6 0:6 0:6 9:m7 7:7 7:7 0:6 0:7 5:6 0:6 9:m7 7:7 0:6 0:6' },
    { id: 'chariot', nom: 'Swing Low, Sweet Chariot', texte: 'Un spiritual des années 1860.', genre: 'jazz', niveau: 2, tempo: 76, swing: 50, allure: 'ballade',
      air: 'e4q c4h e4q|c4h c4e a3e g3q|c4e c4e c4e c4e e4e e4e g4q|g4w|a4e g4e e4h g4q|c4h c4e a3e g3q|c4e c4e c4e c4e e4e e4e d4q|c4w', accords: '0:6 5:6+0:6 0:6 7:7 0:7 5:6+0:6 0:6+7:7 0:6' },
    { id: 'green', nom: 'Greensleeves', texte: 'Air anglais du XVIᵉ siècle. John Coltrane l’a repris.', genre: 'jazz', niveau: 2, tempo: 138, swing: 60, metre: 3, allure: 'modal',
      air: 'rh a3q|c4h d4q|e4q. f4e e4q|d4h b3q|g3q. a3e b3q|c4h a3q|a3q. g#3e a3q|b3h g#3q|e3h a3q|c4h d4q|e4q. f4e e4q|d4h b3q|g3q. a3e b3q|c4q. b3e a3q|g#3q. f#3e g#3q|a3h.|a3h rq|g4h.|g4q. f#4e e4q|d4h b3q|g3q. a3e b3q|c4h a3q|a3q. g#3e a3q|b3h g#3q|e3h.|g4h.|g4q. f#4e e4q|d4h b3q|g3q. a3e b3q|c4q. b3e a3q|g#3q. f#3e g#3q|a3h.|a3h.',
      accords: '9:m7 9:m7 9:m7 7:7 7:7 9:m7 9:m7 4:7 4:7 9:m7 9:m7 7:7 7:7 9:m7 4:7 9:m7 9:m7 0:maj7 0:maj7 7:7 7:7 9:m7 9:m7 4:7 4:7 0:maj7 0:maj7 7:7 7:7 9:m7 4:7 9:m7 9:m7' },
    { id: 'entertainer', nom: 'The Entertainer', texte: 'Scott Joplin, 1902. Le ragtime, juste avant le jazz.', genre: 'jazz', niveau: 3, tempo: 138, swing: 0, allure: 'swing',
      air: `rh. d4e d#4e|${RAG} c5e d5e d#5e|e5e c5e d5e e5q b4e d5q|c5h. d4e d#4e|${RAG}~ c5e a4e g4e|f#4e a4e c5e e5q d5e c5e a4e|d5h. d4e d#4e|${RAG} c5e d5e d#5e|e5e c5e d5e e5q b4e d5q|c5h. c5e d5e|e5e c5e d5e e5q c5e d5e c5e|e5e c5e d5e e5q c5e d5e c5e|e5e c5e d5e e5q b4e d5q|c5w`,
      accords: '7:7 0:6+0:7 5:6+0:6 0:6+7:7 0:6 0:6+0:7 5:6+0:6 2:7 7:7 0:6+0:7 5:6+0:6 0:6+7:7 0:6+0:7 0:6+0:7 5:6+5:m6 0:6+7:7 0:6' }
  ];
  const D = { w: 48, h: 24, q: 12, e: 6, s: 3, t: 4 }, L = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function lire(air, metre = 4) {
    const o = [];
    let t = 0, liee = false;
    air.split('|').forEach((b, k) => {
      for (const x of b.trim().split(/\s+/)) {
        const r = x.match(/^(?:r|([a-g])([#b]?)(\d))([whqest])(\.?)(~?)$/);
        if (!r) throw new Error('note illisible : ' + x);
        const d = D[r[4]] * (r[5] ? 1.5 : 1);
        if (r[1]) { const p = 12 * (+r[3] + 1) + L[r[1]] + (r[2] === '#' ? 1 : r[2] ? -1 : 0); if (liee) o.at(-1).d += d; else o.push({ t, d, p, v: .7 }); }
        liee = !!r[6];
        t += d;
      }
      if (t !== (k + 1) * metre * 12) throw new Error('mesure ' + (k + 1) + ' : ' + t);
    });
    return o;
  }
  const LISTE = A.map(a => ({ ...a, notes: lire(a.air, a.metre) })).sort((a, b) => a.niveau - b.niveau);
  const GENRES = { jazz: 'Jazz et blues', chanson: 'Chansons', classique: 'Classique qui swingue' };

  /* ---------- une partie pour chaque instrument ---------- */
  const MILIEU = { piano: 67, vibraphone: 69, trompette: 67, saxophone: 60, guitare: 60, contrebasse: 43 };
  const ROLES = {
    batterie: [['rythme', 'Le rythme']],
    contrebasse: [['basse', 'Ligne de basse'], ['melodie', 'La mélodie']],
    piano: [['melodie', 'La mélodie'], ['accords', 'Les accords']], guitare: [['melodie', 'La mélodie'], ['accords', 'Les accords']],
    saxophone: [['melodie', 'La mélodie'], ['voix', 'Deuxième voix']], trompette: [['melodie', 'La mélodie'], ['voix', 'Deuxième voix']], vibraphone: [['melodie', 'La mélodie'], ['voix', 'Deuxième voix']]
  };
  /* l'octave où l'instrument sonne le mieux */
  function placer(notes, ins, bas, haut) {
    const ps = notes.map(n => n.p), a = Math.min(...ps), b = Math.max(...ps);
    const d = [-36, -24, -12, 0, 12, 24].filter(x => a + x >= bas && b + x <= haut).sort((x, y) => Math.abs((a + b) / 2 + x - MILIEU[ins]) - Math.abs((a + b) / 2 + y - MILIEU[ins]))[0] ?? 0;
    return notes.map(n => ({ ...n, p: n.p + d }));
  }
  /* la deuxième voix suit le chant, une tierce à une sixte plus bas, sur les notes de l'accord */
  function seconde(a, accords) {
    const segs = Groupe.segments({ accords, mesures: accords.length, metre: a.metre || 4 });
    let avant = null;
    return a.notes.map(n => {
      const tons = Groupe.tons(Groupe.auTemps(segs, n.t)), l = [3, 4, 5, 6, 7, 8, 9].map(d => n.p - d).filter(p => tons.includes(p % 12));
      const p = l.sort((x, y) => Math.abs(x - n.p + 4) + Math.abs(x - (avant ?? x)) * .6 - Math.abs(y - n.p + 4) - Math.abs(y - (avant ?? y)) * .6)[0] ?? n.p - 12;
      avant = p;
      return { ...n, p, v: .52 };
    });
  }
  /* m : un morceau neuf au bon tempo ; rend les notes de la partie demandée */
  function partie(a, ins, role, m, { bas, haut }) {
    if (role === 'melodie') return placer(a.notes, ins, bas, haut).map(n => ({ ...n }));
    if (role === 'voix') return placer(seconde(a, m.accords), ins, bas, haut);
    for (const p of Object.values(m.pistes)) p.bloc = 0;
    m.pistes[ins].bloc = 2;
    return Groupe.notes(m, ins);
  }
  return Object.assign(LISTE, { GENRES, ROLES, placer, partie });
})();
