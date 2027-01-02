<p align="center">
  <a href="https://lbouri.github.io/histoire-du-jazz/"><img src="assets/banniere.svg" alt="Jazz, un siècle de liberté, à écouter" width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/lbouri/histoire-du-jazz/actions/workflows/ci.yml"><img src="https://github.com/lbouri/histoire-du-jazz/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/lbouri/histoire-du-jazz/actions/workflows/liens.yml"><img src="https://github.com/lbouri/histoire-du-jazz/actions/workflows/liens.yml/badge.svg" alt="Liens"></a>
  <img src="https://img.shields.io/badge/chapitres-20-ff6b3d" alt="20 chapitres">
  <img src="https://img.shields.io/badge/portraits-62-ffb23e" alt="62 portraits">
  <img src="https://img.shields.io/badge/langue-fran%C3%A7ais-7d8cff" alt="Langue : français">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-tous%20droits%20r%C3%A9serv%C3%A9s-e2467a" alt="Licence : tous droits réservés"></a>
</p>

<h3 align="center"><a href="https://lbouri.github.io/histoire-du-jazz/">▶ Ouvrir le site</a></h3>

L'histoire du jazz racontée comme un récit, de 1880 à aujourd'hui, avec la musique à portée de doigt.

<p align="center">
  <img src="assets/demo.gif" alt="Trois pages de musiciens, avec leur album qui tourne en 3D" width="640">
</p>

## Au programme

- **20 chapitres** à lire d'une traite, puis **une page par courant** : contexte, comment le reconnaître, dates, disques, anecdotes
- **62 portraits**, de Scott Joplin à Samara Joy : un album en 3D à faire tourner, une histoire courte, et « En savoir plus » pour les curieux
- **La discographie en 3D** : les albums passent de gauche à droite, on touche, on écoute
- **Des favoris** gardés dans le navigateur, sans compte ni cookie
- **Un lecteur dès l'accueil** : seize enregistrements de 1913 à 1925, en entier, et un dé pour en changer au hasard
- **Le studio** : piano, contrebasse, batterie, saxophone, guitare, trompette et vibraphone à jouer du bout des doigts ; chaque note s'écrit sur la partition, les pistes se superposent, et le morceau se garde, s'imprime ou se partage (fichier, PDF, lien, WAV, MIDI). Un groupe l'accompagne : il suit une grille d'accords modifiable, et chaque instrument (calme, balance ou solo) invente une partie différente à chaque tour. Chaque ligne de la partition peut se vider ou se remplir avec un air connu, qui a une partie pour chaque instrument. Le mode lumières fait tomber les notes d'un air connu (domaine public) vers l'instrument choisi : il attend le joueur ou avance en rythme. Un mode facile, optionnel, permet de jouer sans rien savoir : un style, un groupe qui tourne, des pastilles qui vont toutes ensemble
- **Une recherche** par nom, album, année ou instrument, qui pardonne les fautes de frappe, et « Surprends-moi » pour un musicien au hasard
- **Une icône sur l'écran d'accueil** : le site s'ouvre comme une application, et les pages déjà lues restent lisibles sans connexion
- **Un sommaire flottant** sur l'accueil et une flèche pour remonter sur toutes les pages
- **28 morceaux** au fil du récit, dont 6 enregistrements de 1916 à 1925 en écoute directe ; un seul son à la fois
- Pensé d'abord pour le téléphone, utilisable au clavier, et calme si vous avez réduit les animations

## Modifier le site

`index.html`, `studio.html`, `favoris.html`, `musiciens/`, `courants/`, `assets/pochettes/`, `assets/recherche.js`, `manifest.webmanifest` et `sw.js` sont générés : ne les modifiez pas à la main.

| Fichier | Contenu |
| --- | --- |
| `src/build.py` | Chapitres, dates et morceaux |
| `src/musiciens.py` | Portraits, albums et anecdotes |
| `src/details.py`, `src/dates.py` | « En savoir plus » : suite de l'histoire, dates expliquées, artiste sur Deezer |
| `src/courants.py` | Pages des courants |
| `src/discographies.json` | Discographies, récupérées sur MusicBrainz par `src/discographies.py` |
| `src/pochettes.py` | Dessin des pochettes |
| `src/template.html` | Page d'accueil |
| `src/musicien.html`, `src/courant.html`, `src/favoris.html` | Modèles des autres pages |
| `src/index_recherche.py`, `assets/chercher.js` | Recherche, « Surprends-moi » et installation |
| `src/studio.html`, `assets/studio*` | Le studio : lumières (`studio-airs.js` : airs du domaine public et parties par instrument, `studio-lumieres.js` : le jeu), son, partition, instruments, groupe (`studio-groupe.js` : accords et parties inventées), idées de départ |
| `outils/sons.py` | Prépare `assets/sons/` à partir de prises CC0 (VCSL, VSCO 2 CE, Virtuosity Drums, Emily Guitar, Swirly Drums) |
| `src/sw.js` | Copie gardée pour le hors connexion |
| `assets/` | Logo, polices, style et script des pages de musiciens |

```sh
python src/build.py
```

Pour ajouter un musicien, copiez une entrée dans `src/musiciens.py`, `src/details.py` et `src/dates.py`, changez-les, puis relancez la commande. Les identifiants de l'album et de l'artiste sont les nombres à la fin de leur adresse sur deezer.com.

## Tester

```sh
pip install -r requirements-dev.txt
playwright install chromium
pytest
```

Les tests tournent à chaque push, sur mobile et ordinateur, avec un réseau simulé. Le workflow « Liens » vérifie chaque mois que les morceaux et les albums existent toujours en ligne. Il se lance aussi à la main depuis l'onglet Actions.

## Publier

Dans **Settings → Pages**, choisir **Deploy from a branch**, puis `main` et `/ (root)`.

## Licence, droits et crédits

- **Code, textes et dessins : © 2026 Laurent Bouri, tous droits réservés.** Vous pouvez consulter le dépôt et partager le site, mais pas réutiliser son contenu sans accord. Détails dans [LICENSE](LICENSE).
- Les 6 enregistrements anciens sont signalés comme étant dans le domaine public aux États-Unis et sont diffusés par Wikimedia Commons, dont la page est liée sous chaque morceau. Les règles peuvent différer dans d'autres pays.
- Les discographies viennent de [MusicBrainz](https://musicbrainz.org) (données CC0). Elles montrent surtout les albums studio parus du vivant des musiciens.
- Les autres morceaux restent protégés. Aucun n'est copié dans ce dépôt : ils passent par le lecteur officiel de Deezer.
- Les pochettes du site sont des dessins originaux. Les vraies n'apparaissent que dans ce lecteur.
- Polices Fraunces et Inter, sous licence SIL Open Font (textes dans `assets/polices/`). Les signes de la partition viennent de Bravura (Steinberg, même licence), réduite et renommée « Portee ».
- Sons du studio : VCSL et VSCO 2 CE (Versilian Studios), Virtuosity Drums, Emily Guitar et Swirly Drums (Karoryfer), tous offerts en CC0.
