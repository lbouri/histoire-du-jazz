"""Index de la recherche : assets/recherche.js, chargé seulement quand on ouvre la recherche."""
import html
import json
import re


def texte(t):
    return html.unescape(re.sub(r"<[^>]+>", "", t))


def index(chapitres, musiciens, discographie, alias, chapitres_de):
    couleur = {e[0]: e[4] for e in chapitres}
    courants = [[e[0], e[1], f"{e[2]} – {'aujourd’hui' if e[3] == 2026 else e[3]} · {e[5]}", e[4], f"{e[6]} {e[7]}"] for e in chapitres]
    noms = [
        [mu["slug"], mu["nom"], f"{mu['role']} · {mu['dates']}", mu["couleur"], " ".join(chapitres_de[mu["slug"]]),
         [[a["a"], a["t"]] + ([1] if a.get("d") else []) for a in discographie(mu)]]
        for mu in musiciens
    ]
    morceaux = [
        [texte(t), texte(p), e[0]]
        for e in chapitres for joueur in e[12]
        for t, p in re.findall(r"<h4>(.*?)</h4>\s*<p[^>]*>(.*?)</p>", joueur, re.S)
    ]
    # les noms cités qui n'ont pas (encore) leur page mènent à leur courant
    cites = {}
    for e in chapitres:
        for nom in e[11]:
            if nom not in alias:
                cites.setdefault(nom, e[0])
    donnees = {"courants": courants, "noms": noms, "morceaux": morceaux, "cites": list(cites.items()), "couleurs": couleur}
    return "window.JAZZ=" + json.dumps(donnees, ensure_ascii=False, separators=(",", ":")) + ";\n"
