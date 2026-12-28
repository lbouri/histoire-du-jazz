"""Vérifie en ligne que les enregistrements et les morceaux Spotify existent toujours."""
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

HTML = (pathlib.Path(__file__).resolve().parent.parent / "index.html").read_text(encoding="utf-8")
AGENT = "histoire-du-jazz-link-check/1.0 (site statique ; verification mensuelle)"


def targets():
    audio = re.findall(r'https://upload\.wikimedia\.org/[^"]+', HTML)
    tracks = sorted(set(re.findall(r'data-id="(\w{22})"', HTML)))
    oembed = "https://open.spotify.com/oembed?url="
    return audio + [oembed + urllib.parse.quote(f"https://open.spotify.com/track/{t}", safe="") for t in tracks]


def status(url):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": AGENT, "Range": "bytes=0-1023"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.status
        except Exception as e:
            error = getattr(e, "code", None) or repr(e)
            time.sleep(5 * (attempt + 1))
    return error


if __name__ == "__main__":
    bad = 0
    for url in targets():
        s = status(url)
        ok = s in (200, 206)
        bad += not ok
        print("OK " if ok else "KO ", s, url)
        time.sleep(1)
    sys.exit(1 if bad else 0)
