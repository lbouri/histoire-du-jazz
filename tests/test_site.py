"""Tests du site, sans accès réseau : les sources audio et Spotify sont simulées."""
import io
import math
import pathlib
import re
import struct
import subprocess
import sys
import wave

import pytest

ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
HTML = INDEX.read_text(encoding="utf-8")
BLOCKED = "default-src 'self' data: blob: 'unsafe-inline'; frame-src 'none'"


def tone(seconds=40, rate=8000):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"".join(struct.pack("<h", int(8000 * math.sin(i / 3))) for i in range(rate * seconds)))
    return buf.getvalue()


WAV = tone()
AT_CHAPTER_1 = "Math.abs(document.querySelector('#racines').getBoundingClientRect().top - 56) < 6"


@pytest.fixture(scope="session")
def browser_type_launch_args(browser_name):
    return {"args": ["--autoplay-policy=no-user-gesture-required"]} if browser_name == "chromium" else {}


@pytest.fixture(params=["mobile", "ordinateur"])
def site(request, browser):
    phone = request.param == "mobile"
    size = {"width": 390, "height": 780} if phone else {"width": 1280, "height": 800}
    ctx = browser.new_context(viewport=size, is_mobile=phone, has_touch=phone)
    page = ctx.new_page()
    page.js_errors = []
    page.on("pageerror", lambda e: page.js_errors.append(str(e)))

    def handle(route):
        url = route.request.url
        if "upload.wikimedia.org" in url:
            route.fulfill(body=WAV, content_type="audio/wav", headers={"Access-Control-Allow-Origin": "*"})
        elif "open.spotify.com/embed" in url:
            route.fulfill(body="<p>lecteur</p>", content_type="text/html")
        elif url.startswith("http"):
            route.abort()
        else:
            route.continue_()

    page.route("**/*", handle)
    page.goto(INDEX.as_uri())
    yield page
    assert page.js_errors == []
    ctx.close()


def test_index_est_a_jour():
    subprocess.run([sys.executable, str(ROOT / "src" / "build.py")], check=True)
    assert INDEX.read_text(encoding="utf-8") == HTML, "Lancez python src/build.py puis committez index.html"


def test_contenu_complet():
    assert HTML.count('class="era"') == 14
    assert len(re.findall(r'data-play="\w+"', HTML)) == 6
    assert len(re.findall(r'class="track spot"', HTML)) == 9
    assert "<!--" not in HTML, "Un repère du modèle n'a pas été remplacé"


def test_chapitres_dans_l_ordre_chronologique():
    years = [int(y) for y in re.findall(r'class="ghost"[^>]*>(\d{4})<', HTML)]
    assert len(years) == 14
    assert years == sorted(years)


def test_liens_internes():
    ids = re.findall(r'\bid="([^"]+)"', HTML)
    assert len(ids) == len(set(ids)), "Identifiant en double"
    assert set(re.findall(r'href="#([^"]+)"', HTML)) <= set(ids)


def test_aucun_debordement(site):
    assert site.evaluate("document.documentElement.scrollWidth <= innerWidth")


def test_le_vinyle_ne_deplace_rien(site):
    top = "document.querySelector('#carte').getBoundingClientRect().top + scrollY"
    before = site.evaluate(top)
    site.evaluate("document.querySelectorAll('.vinyl, #notes').forEach(e => e.remove())")
    assert site.evaluate(top) == before


@pytest.mark.parametrize("width,height", [(360, 640), (390, 780), (768, 1024), (1280, 800)])
def test_le_vinyle_laisse_le_texte_lisible(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    page.goto(INDEX.as_uri())
    page.evaluate("document.fonts.ready.then(layNotes)")
    covered = page.evaluate("""() => {
      const v = document.querySelector('.vinyl').getBoundingClientRect();
      const cx = v.x + v.width / 2, cy = v.y + v.height / 2, range = document.createRange();
      return ['.kicker', '.lead', '.start'].filter(s => {
        range.selectNodeContents(document.querySelector('.hero ' + s));
        return [...range.getClientRects()].some(r => {
          const dx = Math.max(r.left - cx, 0, cx - r.right), dy = Math.max(r.top - cy, 0, cy - r.bottom);
          return Math.hypot(dx, dy) < v.width / 2;
        });
      });
    }""")
    page.close()
    assert covered == []


def test_le_bouton_mene_au_chapitre_1(site):
    # Plusieurs fois de suite : l'adresse contient déjà #racines dès le deuxième clic.
    for _ in range(3):
        site.evaluate("scrollTo({top: 0, behavior: 'instant'})")
        site.wait_for_timeout(300)
        site.click("#start")
        site.wait_for_function(AT_CHAPTER_1, timeout=6000)
    assert site.evaluate("location.hash") == "#racines"


def test_le_bouton_marche_apres_rechargement(site):
    site.goto(INDEX.as_uri() + "?recharge#racines")
    site.wait_for_timeout(600)
    site.evaluate("scrollTo({top: 0, behavior: 'instant'})")
    site.wait_for_timeout(300)
    site.click("#start")
    site.wait_for_function(AT_CHAPTER_1, timeout=6000)


def test_le_bouton_arrive_meme_si_le_defilement_est_coupe(site):
    site.click("#start")
    site.wait_for_function("scrollY > 100")
    site.evaluate("scrollTo({top: scrollY, behavior: 'instant'})")
    site.wait_for_function(AT_CHAPTER_1, timeout=6000)


def test_un_extrait_se_lance_et_se_met_en_pause(site):
    button = site.locator('[data-play="livery"]')
    button.click()
    site.wait_for_function("!au.paused && au.currentTime > 0.2")
    assert site.inner_text("#t") == "Livery Stable Blues"
    button.click()
    site.wait_for_function("au.paused")


def test_le_parcours_enchaine_apres_30_secondes(site):
    site.click("#tour")
    site.wait_for_function("key === 'maple' && au.currentTime > 0.2")
    site.evaluate("au.playbackRate = 16")
    site.wait_for_function("key === 'livery' && !au.paused", timeout=15000)


def test_spotify_s_affiche_au_defilement(site):
    site.wait_for_timeout(600)
    assert site.locator("iframe").count() == 0, "Aucun lecteur ne doit se charger en haut de page"
    site.locator("#swing .frame").scroll_into_view_if_needed()
    site.wait_for_selector("#swing iframe")
    assert "open.spotify.com/embed/track/" in site.get_attribute("#swing iframe", "src")
    assert site.locator("#fusion iframe").count() == 0, "Les lecteurs éloignés doivent attendre"


def test_spotify_met_le_site_en_pause(site):
    site.click('[data-play="stlouis"]')
    site.wait_for_function("!au.paused")
    site.locator("#swing .frame").scroll_into_view_if_needed()
    site.wait_for_selector("#swing iframe")
    assert not site.evaluate("au.paused"), "Afficher le lecteur ne doit pas couper la musique"
    site.click("#swing iframe")
    site.wait_for_function("au.paused")


def test_filtre_des_musiciens(site):
    site.click('[data-f="swing"]')
    assert site.locator(".lives li:visible").count() == 6
    site.click('[data-f="all"]')
    assert site.locator(".lives li:visible").count() == 20


def test_liens_directs_si_les_lecteurs_sont_bloques(browser, tmp_path):
    copy = tmp_path / "index.html"
    meta = f'<head><meta http-equiv="Content-Security-Policy" content="{BLOCKED}">'
    copy.write_text(HTML.replace("<head>", meta, 1), encoding="utf-8")
    page = browser.new_page()
    page.goto(copy.as_uri())
    page.click("#tour")
    page.wait_for_selector('#s a[href*="commons.wikimedia.org"]')
    page.click("#close")
    page.locator("#swing .frame").scroll_into_view_if_needed()
    page.wait_for_selector('#swing a.load[href*="open.spotify.com/track/"]')
    page.close()
