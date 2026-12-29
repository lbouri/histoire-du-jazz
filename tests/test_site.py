"""Tests du site, sans accès réseau : les sources audio et Deezer sont simulées."""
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
sys.path.insert(0, str(ROOT / "src"))
from details import DETAILS  # noqa: E402
from musiciens import ALIAS, MUSICIENS, PAR_SLUG  # noqa: E402

PAGES = {m["slug"]: ROOT / "musiciens" / f"{m['slug']}.html" for m in MUSICIENS}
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
        elif "widget.deezer.com" in url:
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


def test_pages_generees_a_jour():
    files = [INDEX, *PAGES.values(), *(ROOT / "assets/pochettes").glob("*.svg")]
    before = {f: f.read_bytes() for f in files}
    subprocess.run([sys.executable, str(ROOT / "src" / "build.py")], check=True)
    assert [f.name for f in files if f.read_bytes() != before[f]] == [], "Lancez python src/build.py puis committez"
    assert {p.stem for p in (ROOT / "musiciens").iterdir()} == set(PAGES), "Page en trop ou manquante"


def test_contenu_complet():
    assert HTML.count('class="era"') == 20
    assert len(re.findall(r'data-play="\w+"', HTML)) == 6
    assert len(re.findall(r'class="track spot"', HTML)) == 22
    assert "<!--" not in HTML, "Un repère du modèle n'a pas été remplacé"


def test_un_seul_service_d_ecoute():
    assert "spotify" not in "".join(p.read_text(encoding="utf-8") for p in [INDEX, *PAGES.values()]).lower()


def test_chapitres_dans_l_ordre_chronologique():
    years = [int(y) for y in re.findall(r'class="ghost"[^>]*>(\d{4})<', HTML)]
    assert len(years) == 20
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


def test_apres_le_bouton_on_peut_remonter_aussitot(site):
    # Sans geste détectable, comme en touchant la barre d'état d'un iPhone.
    for _ in range(3):
        site.click("#start")
        site.wait_for_function(AT_CHAPTER_1, timeout=6000)
        site.evaluate("scrollTo({top: 0, behavior: 'instant'})")
        site.wait_for_timeout(700)
        assert site.evaluate("scrollY") < 100


def test_le_bouton_suit_une_mise_en_page_tardive(site):
    site.click("#start")
    site.wait_for_function(AT_CHAPTER_1, timeout=6000)
    site.evaluate("document.querySelector('#carte').style.paddingTop = '300px'")
    site.wait_for_timeout(400)
    assert site.evaluate(AT_CHAPTER_1)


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


def test_le_lecteur_s_affiche_au_defilement(site):
    site.wait_for_timeout(600)
    assert site.locator("iframe").count() == 0, "Aucun lecteur ne doit se charger en haut de page"
    site.locator("#swing .frame").scroll_into_view_if_needed()
    site.wait_for_selector("#swing iframe")
    assert "widget.deezer.com/widget/dark/track/" in site.get_attribute("#swing iframe", "src")
    assert site.locator("#fusion iframe").count() == 0, "Les lecteurs éloignés doivent attendre"


def test_le_lecteur_met_le_site_en_pause(site):
    site.click('[data-play="stlouis"]')
    site.wait_for_function("!au.paused")
    site.locator("#swing .frame").scroll_into_view_if_needed()
    site.wait_for_selector("#swing iframe")
    assert not site.evaluate("au.paused"), "Afficher le lecteur ne doit pas couper la musique"
    site.click("#swing iframe")
    site.wait_for_function("au.paused")


def test_filtre_des_musiciens(site):
    groups = [m["groupe"] for m in MUSICIENS]
    for name in ("swing", "recent", "groupe"):
        site.click(f'[data-f="{name}"]')
        assert site.locator(".wall li:visible").count() == groups.count(name)
    assert not site.is_visible("#croisements"), "La frise des vies ne concerne pas les groupes"
    site.click('[data-f="all"]')
    assert site.locator(".wall li:visible").count() == len(MUSICIENS)
    assert site.locator(".lives li:visible").count() == len(MUSICIENS) - groups.count("groupe")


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
    page.wait_for_selector('#swing a.load[href*="www.deezer.com/track/"]')
    page.locator("#londres .frame").first.scroll_into_view_if_needed()
    page.wait_for_selector('#londres a.load[href*="www.deezer.com/track/"]')
    page.close()


@pytest.mark.parametrize("slug", PAGES)
def test_page_musicien(slug):
    page, m = PAGES[slug].read_text(encoding="utf-8"), PAR_SLUG[slug]
    assert "{{" not in page
    for link in re.findall(r'(?:href|src)="(?!https?:|#)([^"#]+)', page):
        assert (PAGES[slug].parent / link).is_file(), link
    assert f'id="{m["chapitre"]}"' in HTML, "Chapitre inconnu"
    assert f'href="musiciens/{slug}.html"' in HTML, "La page n'est pas accessible depuis l'accueil"
    words = len(re.sub(r"<.*?>", " ", " ".join(m["histoire"] + [b for _, b in m["anecdotes"]])).split())
    assert set(DETAILS) == set(PAGES) and page.count("<details") == 1
    dates = [a for a, _ in DETAILS[slug][2]]
    assert len(dates) == 4 and dates == sorted(dates)
    assert 60 <= words <= 170, f"{words} mots : la page doit rester courte"


def test_liens_vers_les_musiciens():
    assert set(ALIAS.values()) <= set(PAGES)
    assert set(re.findall(r'href="musiciens/([\w-]+)\.html"', HTML)) == set(PAGES)


def test_l_album_tourne_et_se_fait_glisser(site):
    site.goto(PAGES["miles-davis"].as_uri())
    assert site.evaluate("document.documentElement.scrollWidth <= innerWidth")
    before = site.evaluate("ry")
    site.wait_for_function("b => ry > b + 2", arg=before)
    site.locator("#scene").scroll_into_view_if_needed()
    box = site.locator("#scene").bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    before = site.evaluate("ry")
    site.mouse.move(x, y)
    site.mouse.down()
    site.mouse.move(x - 120, y, steps=5)
    assert site.evaluate("ry") < before - 40
    site.mouse.up()


def test_l_album_reste_immobile_sans_animation(browser):
    page = browser.new_page(reduced_motion="reduce")
    page.goto(PAGES["miles-davis"].as_uri())
    page.wait_for_timeout(500)
    assert page.evaluate("ry") == -28
    page.close()


def test_le_lecteur_de_l_album_se_charge(site):
    site.goto(PAGES["lisa-ekdahl"].as_uri())
    site.locator("#lecteur").scroll_into_view_if_needed()
    site.wait_for_selector("#lecteur iframe")
    assert site.get_attribute("#lecteur iframe", "src").endswith("/album/76597072")
    site.click(".onglets button:nth-child(2)")
    assert site.get_attribute("#lecteur iframe", "src").endswith("/artist/1054/top_tracks")
    assert site.locator("#lecteur iframe").count() == 1


def test_en_savoir_plus_s_ouvre(site):
    site.goto(PAGES["lisa-ekdahl"].as_uri())
    assert not site.is_visible(".plus ol")
    site.click(".plus summary")
    assert site.locator(".plus ol li:visible").count() == 4
    assert site.evaluate("document.documentElement.scrollWidth <= innerWidth")


@pytest.mark.parametrize("width", [320, 390, 768, 1024])
def test_les_noms_longs_ne_debordent_pas(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 780})
    for slug in ("original-dixieland-jass-band", "jazz-messengers", "django-reinhardt", "wynton-marsalis"):
        page.goto(PAGES[slug].as_uri())
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('h1').scrollWidth <= document.querySelector('h1').clientWidth"), slug
    page.close()
