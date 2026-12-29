"""Tests du site, sans accès réseau : les sources audio et Deezer sont simulées."""
import functools
import http.server
import io
import json
import math
import pathlib
import re
import struct
import subprocess
import sys
import threading
import wave

import pytest

ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
HTML = INDEX.read_text(encoding="utf-8")
sys.path.insert(0, str(ROOT / "src"))
from courants import COURANTS  # noqa: E402
from dates import EXPLICATIONS  # noqa: E402
from details import DETAILS  # noqa: E402
from musiciens import ALIAS, MUSICIENS, PAR_SLUG  # noqa: E402

PAGES = {m["slug"]: ROOT / "musiciens" / f"{m['slug']}.html" for m in MUSICIENS}
STYLES = {k: ROOT / "courants" / f"{k}.html" for k in COURANTS}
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
    files = [INDEX, *PAGES.values(), *STYLES.values(), *(ROOT / "assets/pochettes").glob("*.svg")]
    before = {f: f.read_bytes() for f in files}
    subprocess.run([sys.executable, str(ROOT / "src" / "build.py")], check=True)
    assert [f.name for f in files if f.read_bytes() != before[f]] == [], "Lancez python src/build.py puis committez"
    assert {p.stem for p in (ROOT / "musiciens").iterdir()} == set(PAGES), "Page en trop ou manquante"
    assert {p.stem for p in (ROOT / "courants").iterdir()} == set(STYLES)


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
    for name in ("bebop", "voix", "londres"):
        site.click(f'[data-f="{name}"]')
        attendus = re.findall(rf'<li data-g="\w+" data-k="[^"]*\b{name}\b', HTML)
        assert site.locator(".wall li:visible").count() == len(attendus) >= 1
    site.click('[data-f="groupe"]')
    assert site.locator(".wall li:visible").count() == groups.count("groupe")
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
    for link in re.findall(r'(?:href|src)="(?!https?:|#)([^"#?]+)', page):
        assert (PAGES[slug].parent / link).is_file(), link
    assert f'id="{m["chapitre"]}"' in HTML, "Chapitre inconnu"
    assert f'href="musiciens/{slug}.html"' in HTML, "La page n'est pas accessible depuis l'accueil"
    words = len(re.sub(r"<.*?>", " ", " ".join(m["histoire"] + [b for _, b in m["anecdotes"]])).split())
    assert set(DETAILS) == set(PAGES) and page.count("<details") == 1
    dates = [a for a, _ in DETAILS[slug][2]]
    assert len(dates) == len(EXPLICATIONS[slug]) == 4 and dates == sorted(dates)
    assert 60 <= words <= 170, f"{words} mots : la page doit rester courte"


@pytest.mark.parametrize("nom", STYLES)
def test_page_courant(nom):
    page = STYLES[nom].read_text(encoding="utf-8")
    assert "{{" not in page and "None" not in page
    for link in re.findall(r'(?:href|src)="(?!https?:|#)([^"#?]+)', page):
        assert (STYLES[nom].parent / link).is_file(), link
    dates = [d[0] for d in COURANTS[nom][2]]
    assert len(dates) == 4 and dates == sorted(dates)
    assert f'href="courants/{nom}.html"' in HTML


def test_les_lecteurs_d_un_courant(site):
    site.goto(STYLES["hard-bop"].as_uri())
    assert site.evaluate("document.documentElement.scrollWidth <= innerWidth")
    site.locator(".frame").first.scroll_into_view_if_needed()
    site.wait_for_selector('.frame iframe[src*="widget.deezer.com"]')
    site.goto(STYLES["ragtime"].as_uri())
    assert site.locator("audio source").count() >= 1


def test_acces_direct_aux_grands_noms(site):
    link = site.locator('.hero a[href="#musiciens"]')
    assert link.bounding_box()["y"] < site.viewport_size["height"], "Le lien doit être visible sans défiler"
    link.click()
    site.wait_for_function("Math.abs(document.querySelector('#musiciens').getBoundingClientRect().top) < 120", timeout=6000)


def test_la_discographie_defile(site):
    site.goto(PAGES["miles-davis"].as_uri())
    flux = site.locator("#flux")
    flux.scroll_into_view_if_needed()
    albums = site.evaluate("albums")
    assert len(albums) > 20 and [a["a"] for a in albums] == sorted(a["a"] for a in albums)
    start = site.evaluate("but")
    assert albums[start].get("p"), "On commence par l'album phare"
    box = flux.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] * .4
    site.mouse.move(x + 60, y)
    site.mouse.down()
    site.mouse.move(x - 90, y, steps=6)
    site.mouse.up()
    site.wait_for_function("but > %d && Math.abs(pos - but) < .01" % start)
    assert site.inner_text("#d-titre") == albums[site.evaluate("but")]["t"]
    assert site.locator(".pochette").count() <= 13, "Seules les pochettes proches sont dessinées"
    site.click("#d-prec")
    site.wait_for_function("Math.abs(pos - but) < .01")


def test_ecouter_un_album_de_la_discographie(site):
    site.goto(PAGES["miles-davis"].as_uri())
    i = site.evaluate("albums.findIndex(a => a.d && !a.p)")
    site.evaluate(f"aller({i})")
    site.wait_for_function(f"pos === {i}")
    site.click("#d-ecouter")
    site.wait_for_function(f"document.querySelector('#lecteur iframe')?.src.endsWith('/album/' + albums[{i}].d)")
    assert site.evaluate(f"document.querySelector('#e-titre').textContent.startsWith(albums[{i}].t)")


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


# Un mot sur deux lignes donne plusieurs rectangles ; un mot trop large dépasse de son cadre.
MOTS_COUPES = """sel => [...document.querySelectorAll(sel)].filter(e => {
  const t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), cadre = e.getBoundingClientRect().right + 1;
  for (let n; n = t.nextNode();) for (const m of n.data.matchAll(/[^\\s-]+/g)) {
    const r = document.createRange();
    r.setStart(n, m.index);
    r.setEnd(n, m.index + m[0].length);
    const l = [...r.getClientRects()];
    if (new Set(l.map(x => Math.round(x.top))).size > 1 || l.some(x => x.right > cadre)) return true;
  }
  return false;
}).map(e => e.textContent)"""


@pytest.mark.parametrize("width", [320, 360, 375, 390, 430, 768, 821, 1024, 1280])
def test_aucun_nom_n_est_coupe(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 780})
    page.route("http*://**", lambda r: r.abort())
    for fichier in [*PAGES.values(), *STYLES.values()]:
        page.goto(fichier.as_uri())
        page.evaluate("document.fonts.ready")
        assert page.evaluate(MOTS_COUPES, "h1, .suite b") == [], fichier.stem
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), fichier.stem
    page.goto(INDEX.as_uri())
    page.evaluate("document.fonts.ready")
    assert page.evaluate(MOTS_COUPES, ".wall b, .lives .n") == []
    page.close()


def test_les_favoris(site):
    site.goto(PAGES["miles-davis"].as_uri())
    site.click(".who .coeur")
    site.click("#d-coeur")
    assert site.locator('.coeur[aria-pressed="true"]').count() == 2
    site.goto((ROOT / "favoris.html").as_uri())
    assert site.locator("#liste li").count() == 2
    assert site.locator('#liste a[href="https://www.deezer.com/album/262078"]').count() == 1
    assert site.evaluate("document.documentElement.scrollWidth <= innerWidth")
    site.locator("#liste .coeur").first.click()
    site.locator("#liste .coeur").first.click()
    assert site.is_visible("#rien")


def test_les_favoris_ignorent_une_adresse_douteuse(site):
    site.goto((ROOT / "favoris.html").as_uri())
    site.evaluate("""localStorage.setItem('jazz-favoris', JSON.stringify([{k: 'album', id: 'x', t: '<img src=x>', u: 'javascript:alert(1)', d: 'https://exemple.test/'}]))""")
    site.reload()
    assert site.locator("#liste li a").count() == 1
    assert site.get_attribute("#liste li a", "href") == "index.html"
    assert site.inner_text("#liste li a") == "<img src=x>"


@pytest.mark.parametrize("width,height", [(320, 480), (360, 560), (375, 553), (390, 664), (412, 732), (768, 1024), (1024, 600), (1280, 650), (1920, 960)])
def test_l_ecran_d_accueil_tient_en_entier(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    page.goto(INDEX.as_uri())
    page.evaluate("document.fonts.ready")
    boxes = page.evaluate("['.kicker', '.start', '.platine', '.acces', '.outils', '.outils :last-child'].map(s => { const r = document.querySelector('.hero ' + s).getBoundingClientRect(); return [r.top, r.bottom, r.left, r.right]; })")
    coupes = page.evaluate("[...document.querySelectorAll('.acces span, .outils span')].filter(s => s.scrollWidth > s.clientWidth + 1 && getComputedStyle(s).display !== 'inline' || s.getBoundingClientRect().right > s.parentElement.getBoundingClientRect().right).map(s => s.textContent)")
    page.close()
    assert boxes[0][0] >= 0 and boxes[-1][1] <= height - 8, boxes
    assert boxes[-1][3] <= width - 8, boxes
    assert coupes == []


def test_la_fleche_ramene_en_haut(site):
    assert not site.is_visible(".haut")
    for cible in (INDEX, PAGES["miles-davis"], STYLES["bebop"]):
        site.goto(cible.as_uri())
        site.evaluate("scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'})")
        site.wait_for_selector(".haut", state="visible")
        site.wait_for_timeout(300)
        site.click(".haut")
        site.wait_for_function("scrollY === 0", timeout=6000)


def test_le_sommaire(site):
    assert not site.is_visible("#ou")
    site.evaluate("goTo('swing')")
    site.wait_for_function("document.querySelector('#ou span').textContent === 'Swing'", timeout=6000)
    site.click("#ou")
    assert site.locator("#plan li").count() == 20
    site.click('#plan a[href="#londres"]')
    site.wait_for_function("Math.abs(document.querySelector('#londres').getBoundingClientRect().top - 56) < 6", timeout=6000)
    assert not site.is_visible("#plan")
    site.click("#ou")
    site.keyboard.press("Escape")
    assert not site.is_visible("#plan")


def test_les_lecteurs_lointains_sont_decharges(site):
    vers = "document.querySelector('#europe .frame').scrollIntoView({block: 'center', behavior: 'instant'})"
    loin = "scrollTo({top: 0, behavior: 'instant'})"
    site.evaluate(vers)
    site.wait_for_selector("#europe iframe")
    site.evaluate(loin)
    site.wait_for_function("!document.querySelector('#europe iframe')", timeout=6000)
    site.evaluate(vers)
    site.wait_for_selector("#europe iframe")
    # un lecteur dont on s'est servi reste en place
    site.evaluate("document.querySelector('#europe iframe').utilise = true")
    site.evaluate(loin)
    site.wait_for_timeout(700)
    assert site.locator("#europe iframe").count() == 1


def resultats(page, texte):
    page.fill(".recherche input", texte)
    return page.evaluate("[...document.querySelectorAll('.res a')].map(a => a.querySelector('b').textContent)")


def test_la_recherche(site):
    site.click(".outils [data-action=chercher]")
    site.wait_for_selector(".idees a")
    assert site.evaluate("document.activeElement.type") == "search"
    for texte, attendu in {"miles": "Miles Davis", "cecile": "Cécile McLorin Salvant", "coltraine": "John Coltrane", "monck": "Thelonious Monk",
                           "kind of blue": "Kind of Blue", "miles kind": "Kind of Blue", "bossa": "Bossa nova", "take five": "Take Five", "bud powell": "Bud Powell", "e.s.t.": "Esbjörn Svensson Trio (E.S.T.)"}.items():
        assert resultats(site, texte)[0] == attendu, texte
    assert "Louis Armstrong" in resultats(site, "trompette")
    n = len(resultats(site, "1959"))
    site.click(".recherche .encore")
    assert site.locator(".res a").count() > n >= 12
    assert resultats(site, "xyzxyz") == [] and "Rien trouvé" in site.inner_text(".res")
    resultats(site, "sketches of spain")
    site.keyboard.press("Enter")
    site.wait_for_url("**/miles-davis.html#disque-1960-sketchesofspain")
    assert site.inner_text("#d-titre") == "Sketches of Spain"
    # depuis la même page, un autre album
    site.click("nav [data-action=chercher]")
    site.wait_for_selector(".idees a")
    resultats(site, "bitches brew")
    site.keyboard.press("Enter")
    site.wait_for_function("document.querySelector('#d-titre').textContent === 'Bitches Brew'")
    assert not site.is_visible(".recherche")
    assert site.js_errors == []


def test_la_recherche_mene_partout():
    js = (ROOT / "assets/recherche.js").read_text(encoding="utf-8")
    donnees = json.loads(js[len("window.JAZZ="):-2])
    assert {n[0] for n in donnees["noms"]} == set(PAGES)
    assert {c[0] for c in donnees["courants"]} == set(STYLES)
    assert {m[2] for m in donnees["morceaux"]} | {c[1] for c in donnees["cites"]} <= set(STYLES)
    assert all('id="ecoute"' in STYLES[m[2]].read_text(encoding="utf-8") for m in donnees["morceaux"])
    assert sum(len(n[5]) for n in donnees["noms"]) > 1500


def test_surprends_moi(site):
    vus = set()
    site.click(".outils [data-action=surprise]")
    for _ in range(4):
        site.wait_for_url(re.compile(r"/musiciens/[\w-]+\.html$"))
        site.wait_for_load_state()
        vus.add(site.url)
        avant = site.url
        site.click("nav [data-action=surprise]")
        site.wait_for_url(lambda u: u != avant)
    assert len(vus) == 4


def test_l_icone_sur_l_ecran_d_accueil(site):
    fiche = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    assert fiche["display"] == "standalone"
    for i in fiche["icons"]:
        assert (ROOT / i["src"]).read_bytes()[16:24] == struct.pack(">II", *map(int, i["sizes"].split("x")))
    for page in (INDEX, ROOT / "favoris.html", PAGES["miles-davis"], STYLES["bebop"]):
        lien = re.search(r'rel="manifest" href="([^"]+)"', page.read_text(encoding="utf-8"))
        assert (page.parent / lien[1]).exists()
    site.click(".poche")
    assert site.locator(".aide li").count() >= 3
    site.click(".aide .btn")
    assert site.locator(".aide").count() == 0


def test_hors_connexion(browser):
    class Muet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    serveur = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=str(ROOT)))
    threading.Thread(target=serveur.serve_forever, daemon=True).start()
    adresse = f"http://127.0.0.1:{serveur.server_port}/"
    ctx = browser.new_context()
    page = ctx.new_page()
    page.goto(adresse)
    page.evaluate("navigator.serviceWorker.ready")
    page.wait_for_function("navigator.serviceWorker.controller")
    page.goto(adresse + "musiciens/nina-simone.html")
    page.wait_for_load_state()
    serveur.shutdown()
    serveur.server_close()
    page.goto(adresse + "musiciens/nina-simone.html")
    assert page.inner_text("h1") == "Nina Simone"
    assert page.evaluate("getComputedStyle(document.querySelector('nav')).position") == "sticky"
    page.goto(adresse)
    page.click(".outils [data-action=chercher]")
    page.wait_for_selector(".idees a")
    assert resultats(page, "monk")[0] == "Thelonious Monk"
    ctx.close()


WIDGET = """<body style="margin:0"><button style="width:100%;height:100vh">lecture</button><script>
let joue = false;
const dire = () => { document.title = joue; parent.postMessage({action: joue ? 'play' : 'pause'}, '*'); };
if (PARLE) dire();
document.querySelector('button').onclick = () => { joue = !joue; document.title = joue; if (PARLE) dire(); };
</script>"""


@pytest.mark.parametrize("parle", ["true", "false"])
def test_un_seul_son_a_la_fois(site, parle):
    """Que le lecteur Deezer annonce ou non ce qu'il fait, un seul extrait joue."""
    site.route("https://widget.deezer.com/**", lambda r: r.fulfill(body=WIDGET.replace("PARLE", parle), content_type="text/html"))

    def en_lecture():
        return [f.url for f in site.frames if "deezer" in f.url and f.title() == "true"]

    def lancer(i):
        cadre = site.locator("iframe").nth(i)
        cadre.scroll_into_view_if_needed()
        site.wait_for_timeout(600)  # Chrome ignore les clics sur un cadre qui vient de bouger
        cadre.content_frame.locator("button").click()
        site.wait_for_timeout(700)

    site.goto(STYLES["europe"].as_uri())
    for i in range(3):
        site.locator(".frame").nth(i).scroll_into_view_if_needed()
        site.wait_for_function(f"document.querySelectorAll('.frame iframe').length > {i}")
    for i in (0, 1, 2, 0):
        lancer(i)
        assert len(en_lecture()) == 1, (i, en_lecture())

    # sur l'accueil, la musique du site et les lecteurs Deezer se cèdent la place
    site.goto(INDEX.as_uri())
    site.evaluate("document.querySelector('#swing .frame').scrollIntoView({block: 'center', behavior: 'instant'})")
    site.wait_for_selector("#swing iframe")
    site.evaluate("play('maple')")
    site.wait_for_function("!au.paused")
    lancer(0)
    assert site.evaluate("au.paused") and len(en_lecture()) == 1
    site.click("#pp")
    site.wait_for_function("!au.paused")
    site.wait_for_timeout(500)
    assert en_lecture() == []
    assert site.locator("#swing iframe").count() == 1
    assert site.js_errors == []


def test_un_seul_son_entre_les_archives(site):
    site.goto(STYLES["annees-folles"].as_uri())
    assert site.locator("audio").count() == 3
    for i in range(3):
        site.evaluate(f"document.querySelectorAll('audio')[{i}].play()")
        site.wait_for_timeout(300)
        assert site.evaluate("[...document.querySelectorAll('audio')].map(a => !a.paused)") == [k == i for k in range(3)]


def test_le_lecteur_de_l_accueil(site):
    morceaux = site.evaluate("Object.fromEntries(Object.entries(T).map(([k, t]) => [t.title, t.who]))")
    assert len(morceaux) == 16
    assert morceaux[site.inner_text("#ht")] == site.inner_text("#hs")
    assert site.evaluate("au.paused"), "Rien ne démarre sans un geste"
    prevu = site.inner_text("#ht")
    site.click("#hp")
    site.wait_for_function("!au.paused")
    assert site.inner_text("#ht") == prevu and site.get_attribute("#hp", "aria-label") == "Pause"
    assert not site.is_visible("#pp"), "Un seul lecteur à l'écran"
    # le dé change de morceau, sans répéter les derniers
    vus = [prevu]
    for _ in range(6):
        site.click("#de")
        site.wait_for_function("!au.paused")
        vus.append(site.inner_text("#ht"))
    assert len(set(vus)) == 7
    # un morceau fini laisse la place au suivant
    site.evaluate("au.dispatchEvent(new Event('ended'))")
    site.wait_for_function(f"document.querySelector('#ht').textContent !== {json.dumps(vus[-1])} && !au.paused")
    # plus bas dans la page, le même morceau se commande depuis la barre
    site.evaluate("goTo('ragtime')")
    site.wait_for_selector("#pp", state="visible")
    assert site.inner_text("#t") == site.evaluate("document.querySelector('#ht').textContent")
    site.click("#pp")
    site.wait_for_function("au.paused && document.querySelector('#hp').getAttribute('aria-label') === 'Écouter'")
    assert site.js_errors == []


def test_le_lecteur_dit_quand_le_son_est_bloque(browser):
    page = browser.new_page()
    page.route(re.compile("^https?://"), lambda r: r.abort())
    page.goto(INDEX.as_uri())
    page.click("#hp")
    page.wait_for_selector('#hs a[href*="commons.wikimedia.org"]')
    page.close()


def test_les_sources_du_lecteur():
    liste = re.search(r'<details class="sources">(.*?)</details>', HTML, re.S)[1]
    assert "Les 16 morceaux" in liste and len(set(re.findall(r'href="(https://commons[^"]+)"', liste))) == 16


@pytest.mark.parametrize("width,height", [(390, 664), (768, 1024), (900, 700), (1024, 600), (1280, 650), (1440, 900), (1920, 960)])
def test_l_agencement_de_l_accueil(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    page.goto(INDEX.as_uri())
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(200)
    b = page.evaluate("""Object.fromEntries(['.lead', '.start', '.acces', '.outils', '.platine', '.vinyl', 'nav'].map(s => {
        const r = document.querySelector(s).getBoundingClientRect(); return [s, [r.left, r.top, r.right, r.bottom]]; }))""")
    titre = page.evaluate("(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('h1')); return r.getBoundingClientRect().right; })()")
    page.close()
    # une seule colonne : mêmes bords à gauche et à droite
    colonne = [".start", ".acces", ".outils"] + ([".platine"] if width < 900 else [])
    assert len({round(b[k][0]) for k in colonne}) == 1 and max(b[k][2] for k in colonne) - min(b[k][2] for k in colonne) < 2, b
    if width >= 900:
        # la platine : le lecteur sous le disque, sans rien toucher à gauche
        assert b[".platine"][1] >= b[".vinyl"][3] + 10 and b[".platine"][3] <= b["nav"][1], b
        assert b[".vinyl"][1] >= 0 and b[".platine"][0] >= max(b[".acces"][2], titre) + 10, (titre, b)
        assert b[".platine"][0] <= b[".vinyl"][0] + 1 and b[".vinyl"][2] <= b[".platine"][2], b
