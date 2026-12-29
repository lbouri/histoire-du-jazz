"""Vérifie en ligne que les enregistrements et les morceaux Spotify et Deezer existent toujours."""
import json
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = "".join(p.read_text(encoding="utf-8") for p in [ROOT / "index.html", *sorted((ROOT / "musiciens").glob("*.html"))])
AGENT = "histoire-du-jazz-link-check/1.0 (site statique ; verification mensuelle)"


def targets():
    audio = sorted(set(re.findall(r'https://upload\.wikimedia\.org/[^"]+', HTML)))
    spotify = sorted(set(re.findall(r'https://open\.spotify\.com/track/\w{22}', HTML)))
    deezer = sorted(set(re.findall(r'https://www\.deezer\.com/(?:album|track)/\d+', HTML)))
    return (
        audio
        + ["https://open.spotify.com/oembed?url=" + urllib.parse.quote(u, safe="") for u in spotify]
        + ["https://api.deezer.com/oembed?format=json&url=" + urllib.parse.quote(u, safe="") for u in deezer]
    )


def status(url):
    """Code HTTP, et ce que le service annonce (artiste et titre) quand il le dit."""
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": AGENT, **({} if "oembed" in url else {"Range": "bytes=0-1023"})})
            with urllib.request.urlopen(req, timeout=30) as r:
                if "oembed" not in url:
                    return r.status, ""
                data = json.load(r)
                if not data.get("title"):
                    return "absent", ""
                return r.status, f"{data.get('author_name', '')} | {data['title']}"
        except Exception as e:
            error = getattr(e, "code", None) or repr(e)
            wait = (getattr(e, "headers", None) or {}).get("Retry-After", "")
            time.sleep(min(int(wait), 120) if wait.isdigit() else 20 * (attempt + 1))
    return error, ""


if __name__ == "__main__":
    bad = 0
    for url in targets():
        s, name = status(url)
        # 429 : le serveur limite nos requêtes, cela ne dit rien du fichier.
        label = "OK" if s in (200, 206) else "NON VERIFIE" if s == 429 else "KO"
        bad += label == "KO"
        print(label, s, url, name, flush=True)
        time.sleep(6 if "wikimedia" in url else 1)
    sys.exit(1 if bad else 0)
