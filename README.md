# Jazz, un siècle de liberté

Un site d'une page qui raconte l'histoire du jazz, des racines à aujourd'hui, avec des extraits à écouter.

**[Voir le site](https://lbouri.github.io/histoire-du-jazz/)**

- 14 chapitres, une carte des courants et une frise de 20 musiciens
- 6 enregistrements de 1916 à 1925, en extraits de 30 secondes ou en entier
- 9 morceaux plus récents via le lecteur officiel de Spotify, chargé quand on arrive à son niveau
- Aucune dépendance : tout le site tient dans `index.html`

## Modifier le site

Ne modifiez pas `index.html` à la main : il est généré.

| Fichier | Contenu |
| --- | --- |
| `src/build.py` | Textes, dates, musiciens et morceaux |
| `src/template.html` | Mise en page, styles et scripts |
| `src/fonts/` | Polices intégrées à la page |

```sh
python src/build.py
```

## Tester

```sh
pip install -r requirements-dev.txt
playwright install chromium
pytest
```

Les tests tournent à chaque push. Ils vérifient que `index.html` est à jour, que les liens internes existent, et que la lecture, le parcours et les filtres fonctionnent sur mobile et ordinateur. Le réseau y est simulé.

Un second workflow, « Liens », vérifie chaque mois que les morceaux existent toujours en ligne. Il se lance aussi à la main depuis l'onglet Actions.

## Publier

Dans **Settings → Pages**, choisir **Deploy from a branch**, puis `main` et `/ (root)`.

## Droits et crédits

- Les 6 enregistrements anciens sont signalés comme étant dans le domaine public aux États-Unis et sont diffusés par Wikimedia Commons, dont la page est liée sous chaque morceau. Les règles peuvent différer dans d'autres pays.
- Les morceaux récents restent protégés. Aucun n'est copié dans ce dépôt.
- Polices Fraunces et Inter, sous licence SIL Open Font (textes dans `src/fonts/`).
