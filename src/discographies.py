"""Récupère les discographies sur MusicBrainz (données libres, CC0) et les écrit dans src/discographies.json.

Usage : python src/discographies.py [« Nom|année de naissance ou de formation;… »]
Une requête par seconde, comme demandé par MusicBrainz : comptez une quinzaine de minutes.
"""
import json
import pathlib
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

from musiciens import MUSICIENS

API = "https://musicbrainz.org/ws/2/"
AGENT = "histoire-du-jazz/1.0 (https://github.com/lbouri/histoire-du-jazz)"
SORTIE = pathlib.Path(__file__).with_name("discographies.json")


def lire(chemin, **params):
    url = API + chemin + "?" + urllib.parse.urlencode(params | {"fmt": "json"})
    for essai in range(10):
        time.sleep(1.3 + 12 * essai)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": AGENT}), timeout=60) as r:
                return json.load(r)
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            erreur = e
    raise erreur


def tout(chemin, cle, **params):
    lot, total = [], 1
    while len(lot) < total:
        page = lire(chemin, limit=100, offset=len(lot), **params)
        total = page[cle[:-1] + "-count"]
        if not page[cle]:
            break
        lot += page[cle]
    return lot


def deezer(rels, genre):
    trouves = []
    for r in rels or []:
        m = re.search(rf"deezer\.com/(?:\w\w/)?{genre}/(\d+)", r.get("url", {}).get("resource", ""))
        if m:
            trouves.append(int(m[1]))
    # le plus petit numéro est en général la page principale
    return min(trouves, default=None)


def artiste(nom, annee):
    trouves = lire("artist", query=f'artist:"{nom}" OR alias:"{nom}"', limit=8)["artists"]
    proches = [a for a in trouves if str(annee) == (a.get("life-span", {}).get("begin") or "")[:4]]
    return (proches or trouves)[0]


def discographie(nom, annee):
    a = artiste(nom, annee)
    fiche = lire("artist/" + a["id"], inc="url-rels")
    albums = {
        g["id"]: {"t": g["title"], "a": int(g["first-release-date"][:4])}
        for g in tout("release-group", "release-groups", artist=a["id"], type="album")
        if g.get("primary-type") == "Album" and not g.get("secondary-types") and (g.get("first-release-date") or "")[:4].isdigit()
    }
    for r in tout("release", "releases", artist=a["id"], type="album", status="official", inc="url-rels+release-groups"):
        g = albums.get(r["release-group"]["id"])
        if g and "d" not in g and (d := deezer(r.get("relations"), "album")):
            g["d"] = d
    return {
        "nom": a["name"], "debut": a.get("life-span", {}).get("begin"), "fin": a.get("life-span", {}).get("end"),
        "mbid": a["id"], "deezer": deezer(fiche.get("relations"), "artist"),
        "albums": sorted(albums.values(), key=lambda x: (x["a"], x["t"])),
    }


if __name__ == "__main__":
    donnees = json.loads(SORTIE.read_text(encoding="utf-8")) if SORTIE.exists() else {}
    # sur GitHub, le travail est partagé en lots
    lot, lots = (int(x) for x in sys.argv[2:4]) if len(sys.argv) > 3 else (0, 1)
    if len(sys.argv) > 1 and sys.argv[1]:
        liste = [x.split("|") for x in sys.argv[1].split(";")]
    else:
        liste = [(m["nom"], re.search(r"\d{4}", m["dates"])[0]) for m in MUSICIENS]
    for nom, annee in liste[lot::lots]:
        try:
            donnees[nom] = d = discographie(nom, annee)
            print(f"{nom} ({annee}) -> {d['nom']} {d['debut']}/{d['fin']} deezer={d['deezer']} albums={len(d['albums'])} avec lien={sum('d' in x for x in d['albums'])}", flush=True)
        except Exception as e:
            print(f"ERREUR {nom} : {e!r}", flush=True)
    SORTIE.write_text(json.dumps(donnees, ensure_ascii=False, indent=0), encoding="utf-8")
