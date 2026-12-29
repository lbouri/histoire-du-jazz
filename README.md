<p align="center">
  <a href="https://lbouri.github.io/histoire-du-jazz/"><img src="assets/banniere.svg" alt="Jazz, un siècle de liberté, à écouter" width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/lbouri/histoire-du-jazz/actions/workflows/ci.yml"><img src="https://github.com/lbouri/histoire-du-jazz/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/lbouri/histoire-du-jazz/actions/workflows/liens.yml"><img src="https://github.com/lbouri/histoire-du-jazz/actions/workflows/liens.yml/badge.svg" alt="Liens"></a>
  <img src="https://img.shields.io/badge/chapitres-20-ff6b3d" alt="20 chapitres">
  <img src="https://img.shields.io/badge/portraits-41-ffb23e" alt="41 portraits">
  <img src="https://img.shields.io/badge/langue-fran%C3%A7ais-7d8cff" alt="Langue : français">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-tous%20droits%20r%C3%A9serv%C3%A9s-e2467a" alt="Licence : tous droits réservés"></a>
</p>

<h3 align="center"><a href="https://lbouri.github.io/histoire-du-jazz/">▶ Ouvrir le site</a></h3>

L'histoire du jazz racontée comme un récit, de 1880 à aujourd'hui, avec la musique à portée de doigt.

<p align="center">
  <img src="assets/demo.gif" alt="Trois pages de musiciens, avec leur album qui tourne en 3D" width="640">
</p>

## Au programme

- **20 chapitres**, des chants de travail à la scène londonienne, et une carte des courants
- **41 portraits**, de Scott Joplin à Samara Joy : un album en 3D à faire tourner, l'essentiel sur une carte, une histoire courte, des anecdotes, et plus de détails pour les curieux
- **De quoi écouter partout** : l'album phare et les titres les plus connus de chacun, en extraits, avec un lien vers toute la discographie
- **28 morceaux** au fil du récit, dont 6 enregistrements de 1916 à 1925 en écoute directe
- Pensé d'abord pour le téléphone, utilisable au clavier, et calme si vous avez réduit les animations

## Modifier le site

`index.html`, `musiciens/` et `assets/pochettes/` sont générés : ne les modifiez pas à la main.

| Fichier | Contenu |
| --- | --- |
| `src/build.py` | Chapitres, dates et morceaux |
| `src/musiciens.py` | Portraits, albums et anecdotes |
| `src/details.py` | « En savoir plus » : suite de l'histoire, dates, artiste sur Deezer |
| `src/pochettes.py` | Dessin des pochettes |
| `src/template.html` | Page d'accueil |
| `src/musicien.html` | Modèle d'une page de musicien |
| `assets/` | Logo, polices, style et script des pages de musiciens |

```sh
python src/build.py
```

Pour ajouter un musicien, copiez une entrée de `src/musiciens.py` et une de `src/details.py`, changez-les, puis relancez la commande. Les identifiants de l'album et de l'artiste sont les nombres à la fin de leur adresse sur deezer.com.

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
- Les autres morceaux restent protégés. Aucun n'est copié dans ce dépôt : ils passent par le lecteur officiel de Deezer.
- Les pochettes du site sont des dessins originaux. Les vraies n'apparaissent que dans ce lecteur.
- Polices Fraunces et Inter, sous licence SIL Open Font (textes dans `assets/polices/`).
