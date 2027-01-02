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
    site.click(".poche[data-action]")
    assert site.locator(".aide li").count() >= 3
    site.click(".aide .btn")
    site.locator(".aide").wait_for(state="detached", timeout=3000)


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


# ---------- le studio ----------

@pytest.fixture(scope="session")
def serveur():
    class Muet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=str(ROOT)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_port}/"
    s.shutdown()


@pytest.fixture(params=[(390, 664, True), (1280, 800, False)], ids=["telephone", "ordinateur"])
def studio(request, browser, serveur):
    w, h, tactile = request.param
    ctx = browser.new_context(viewport={"width": w, "height": h}, has_touch=tactile)
    page = ctx.new_page()
    page.erreurs = []
    page.on("pageerror", lambda e: page.erreurs.append(str(e)))
    page.goto(serveur + "studio.html")
    page.wait_for_function("SonStudio.banques.piano", timeout=15000)
    yield page
    assert page.erreurs == []
    ctx.close()


def notes(page, ins):
    return page.evaluate(f"Studio.m.pistes.{ins}.notes.map(n => [n.t, n.d, n.p])")


def toucher(page, *hauteurs, pause=120):
    for h in hauteurs:
        page.click(f'#jeu [data-p="{h}"]')
        page.wait_for_timeout(pause)


def instrument(page, nom):
    page.click(f"#instruments [data-ins={nom}]")
    page.wait_for_function(f"Studio.m.actif === '{nom}' && SonStudio.banques.{nom}", timeout=15000)


def test_studio_ecrire_et_superposer(studio):
    assert studio.is_visible("#vide") and studio.locator(".portee .n").count() == 0
    toucher(studio, 60, 64)
    studio.click("[data-d='6']")
    toucher(studio, 67, 70)
    assert notes(studio, "piano") == [[0, 12, 60], [12, 12, 64], [24, 6, 67], [30, 6, 70]]
    assert not studio.is_visible("#vide") and studio.locator(".portee .n").count() == 4
    # un autre instrument se pose par-dessus, dès le début
    instrument(studio, "contrebasse")
    studio.click("[data-d='24']")
    studio.locator('#jeu [data-p="33"]').first.click()
    instrument(studio, "batterie")
    studio.click("[data-d='12']")
    studio.click('#jeu [data-p="ride"]', position={"x": 12, "y": 40})
    studio.wait_for_timeout(120)
    toucher(studio, "claire")
    instrument(studio, "saxophone")
    toucher(studio, 57)
    assert notes(studio, "contrebasse") == [[0, 24, 33]]
    assert notes(studio, "batterie") == [[0, 12, "ride"], [12, 12, "claire"]]
    assert notes(studio, "saxophone") == [[0, 12, 57]]
    assert studio.locator(".rang").count() == 4
    # on revient au piano : il continue là où il s'était arrêté
    instrument(studio, "piano")
    toucher(studio, 72)
    assert notes(studio, "piano")[-1] == [36, 12, 72]
    for attendu in (4, 5, 4):
        studio.click("#annuler" if attendu == 4 else "#retablir")
        assert len(notes(studio, "piano")) == attendu


def test_studio_valeurs_accords_et_silences(studio):
    studio.click("#point")
    toucher(studio, 60)
    studio.click("#triolet")
    toucher(studio, 62, 64, 65)
    assert notes(studio, "piano") == [[0, 18, 60], [18, 4, 62], [22, 4, 64], [26, 4, 65]]
    studio.click("#triolet")
    studio.click("#effacer")
    assert len(notes(studio, "piano")) == 3
    studio.evaluate("document.querySelector('#debut').click()")
    studio.click("[data-d='24']")
    studio.click("#silence")
    assert studio.evaluate("Studio.curseur") == 24
    studio.click("#superposer")
    toucher(studio, 60, 64, 67)
    assert [n[2] for n in notes(studio, "piano") if n[0] == 24] == [60, 64, 67]
    studio.click("#superposer")
    assert studio.evaluate("Studio.curseur") == 48
    # un accord de jazz d'un seul doigt
    studio.select_option("#accord", "m7")
    toucher(studio, 62)
    assert [n[2] for n in notes(studio, "piano") if n[0] == 48] == [62, 65, 69, 72]
    # un souffleur ne joue qu'une note à la fois
    instrument(studio, "trompette")
    studio.click("#superposer")
    toucher(studio, 62, 64)
    assert [n[2] for n in notes(studio, "trompette")] == [64]


def test_studio_modifier_une_note(studio):
    toucher(studio, 60, 64)
    studio.wait_for_timeout(700)
    studio.locator(".portee .n").nth(1).click()
    assert studio.inner_text("#r-nom") == "Mi3"
    studio.click("[data-r=haut]")
    studio.click("[data-d='24']")
    studio.click("[data-r=apres]")
    assert notes(studio, "piano") == [[0, 12, 60], [24, 24, 65]]
    studio.fill("#intensite", "90")
    studio.evaluate("document.querySelector('#intensite').dispatchEvent(new Event('change'))")
    assert studio.evaluate("Studio.m.pistes.piano.notes[1].v") == .9
    studio.click("[data-r=sup]")
    assert notes(studio, "piano") == [[0, 12, 60]] and not studio.is_visible("#retouche")
    # jouer sans écrire
    studio.click("#ecrire")
    toucher(studio, 67)
    assert len(notes(studio, "piano")) == 1


def test_studio_lecture(studio):
    toucher(studio, 60, 64, 67, 72)
    studio.evaluate("Studio.m.tempo = 240")
    studio.click("#lire")
    studio.wait_for_selector(".n.vive")
    assert studio.get_attribute("#lire", "aria-label") == "Arrêter"
    studio.wait_for_function("!SonStudio.lecture.en", timeout=6000)
    assert studio.get_attribute("#lire", "aria-label") == "Écouter"
    # en boucle, elle ne s'arrête que si on le demande
    studio.evaluate("document.querySelector('#boucle').click()")
    studio.click("#lire")
    studio.wait_for_timeout(2600)
    assert studio.evaluate("SonStudio.lecture.en")
    studio.click("#lire")
    assert not studio.evaluate("SonStudio.lecture.en")


def test_studio_enregistrer_en_jouant(studio):
    """Une mesure de décompte, puis chaque note jouée se pose sur le temps le plus proche."""
    studio.evaluate("Studio.m.tempo = 80; Studio.m.swing = 0")
    studio.click("#enregistrer")
    studio.wait_for_function("document.querySelector('#compte').textContent !== ''")
    studio.evaluate("""() => new Promise(fini => {
        const touche = p => { const b = document.querySelector(`#jeu [data-p="${p}"]`), r = b.getBoundingClientRect(), o = {bubbles: true, pointerId: 5, clientX: r.x + 5, clientY: r.bottom - 8, button: 0};
            b.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => dispatchEvent(new PointerEvent('pointerup', o)), 200); };
        const suite = [[12, 60], [24, 64], [36, 67]];
        (function voir() {
            const t = SonStudio.position().brut;
            if (suite.length && t >= suite[0][0]) touche(suite.shift()[1]);
            if (suite.length) requestAnimationFrame(voir); else setTimeout(fini, 400);
        })();
    })""")
    studio.click("#enregistrer")
    ecrit = notes(studio, "piano")
    assert [n[2] for n in ecrit] == [60, 64, 67], ecrit
    assert all(abs(n[0] - a) <= 6 for n, a in zip(ecrit, (12, 24, 36))), ecrit
    assert not studio.evaluate("SonStudio.lecture.en")


def test_studio_garde_partage_et_exporte(studio, serveur):
    studio.fill("#titre", "Essai d’été")
    toucher(studio, 60, 67)
    studio.wait_for_timeout(500)
    lien = studio.evaluate("Studio.lien()")
    studio.reload()
    assert studio.input_value("#titre") == "Essai d’été" and len(notes(studio, "piano")) == 2
    autre = studio.context.browser.new_context()
    page = autre.new_page()
    page.goto(lien)
    page.wait_for_function("Studio.m.titre === 'Essai d’été'")
    assert notes(page, "piano") == [[0, 12, 60], [12, 12, 67]] and "#" not in page.url
    autre.close()
    midi = bytes(studio.evaluate("SonStudio.midi(Studio.m).arrayBuffer().then(b => [...new Uint8Array(b)])"))
    assert midi[:4] == b"MThd" and midi.count(b"MTrk") == 2 and bytes([0x90, 60]) in midi
    # une page blanche ne s'exporte pas, elle le dit
    studio.evaluate("document.querySelector('#x-vider').click(); document.querySelector('#x-vider').click()")
    assert notes(studio, "piano") == []
    studio.evaluate("document.querySelector('#x-wav').click()")
    assert "blanche" in studio.inner_text("#mot")


def test_studio_ne_croit_pas_n_importe_quel_lien(studio):
    m = studio.evaluate("""Studio.relire({titre: '<img src=x onerror=alert(1)>', tempo: 1e9, mesures: 'x', metre: 7, cle: 99, id: '../../x', pistes: {
        piano: {c: 'red;background:url(x)', vol: 50, notes: [{t: 0, d: 12, p: 60, v: 9}, {t: -4, d: 1, p: 60, v: 1}, {t: 0, d: 12, p: 999, v: 1}, null, {t: 1.5, d: 2, p: 61}]}, batterie: {notes: [{t: 0, d: 6, p: '__proto__', v: 1}]}, inconnu: {notes: []}}})""")
    assert (m["tempo"], m["mesures"], m["metre"], m["cle"]) == (280, 8, 4, 5)
    assert m["pistes"]["piano"]["c"] == "#f4ecdc" and m["pistes"]["piano"]["vol"] == 1.2
    assert m["pistes"]["piano"]["notes"] == [{"t": 0, "d": 12, "p": 60, "v": 1}] and m["pistes"]["batterie"]["notes"] == []
    assert "inconnu" not in m["pistes"] and "/" not in m["id"]


def test_studio_les_idees(studio):
    for i in range(1, 9):
        studio.click("#b-morceaux")
        studio.click(f"[data-idee='{i}']")
        studio.wait_for_timeout(150)
        # tout ce qui est écrit est jouable et tient dans la partition
        perdu = studio.evaluate("""() => { const r = Studio.relire(JSON.parse(JSON.stringify(Studio.m)));
            return Object.keys(r.pistes).filter(k => r.pistes[k].notes.length !== Studio.m.pistes[k].notes.length || Studio.m.pistes[k].notes.some(n => n.t + n.d > SonStudio.longueur(Studio.m))); }""")
        assert perdu == [], i
        assert studio.evaluate("Studio.m.pistes[Studio.m.actif].notes.length") == 0, "La place du soliste est libre"


def test_studio_les_mesures_sont_justes(studio):
    """Quel que soit le rythme, chaque mesure écrite contient exactement ses temps."""
    fautes = studio.evaluate("""() => {
        let graine = 7; const h = n => (graine = graine * 16807 % 2147483647) % n, fautes = [];
        for (let essai = 0; essai < 400; essai++) {
            const M = [36, 48, 60][h(3)], tri = new Set([0, 1, 2, 3, 4].filter(() => h(3) === 0 )), bornes = [0];
            while (bornes.at(-1) < M) { const b = Math.floor(bornes.at(-1) / 12); bornes.push(Math.min(M, bornes.at(-1) + (tri.has(b) ? 4 : [3, 6, 9, 12, 24][h(5)]))); }
            const propres = bornes.filter(x => x % 3 === 0 || (x % 4 === 0 && tri.has(Math.floor(x / 12))));
            for (let i = 0; i + 1 < propres.length; i++) for (const s of [true, false]) {
                const q = Partition.decouper(propres[i], propres[i + 1], 0, tri, s), somme = q.reduce((a, x) => a + x.d, 0);
                if (somme !== propres[i + 1] - propres[i] || q.some(x => x.d <= 0)) fautes.push([propres[i], propres[i + 1], [...tri], q.map(x => x.d)]);
            }
        }
        return fautes.slice(0, 3);
    }""")
    assert fautes == []


def test_studio_sonne_juste(studio):
    """On calcule le son de chaque instrument, puis on mesure la hauteur et le niveau obtenus."""
    import numpy as np

    for ins, hauteurs in {"piano": (48, 62, 77), "contrebasse": (30, 40, 52), "guitare": (43, 59, 71), "saxophone": (47, 58, 69), "trompette": (55, 66, 79), "vibraphone": (55, 68, 82)}.items():
        son = studio.evaluate("""async ([ins, ps]) => { const m = Studio.neuf(); m.tempo = 60; m.ambiance = 'sec'; m.swing = 0;
            m.pistes[ins].notes = ps.map((p, i) => ({t: i * 24, d: 12, p, v: .7}));
            const b = await SonStudio.rendre(m); return Array.from(b.getChannelData(0)).map(x => Math.round(x * 1e4)); }""", [ins, list(hauteurs)])
        x = np.array(son) / 1e4
        assert .05 < abs(x).max() <= 1.0, ins
        for i, p in enumerate(hauteurs):
            y = x[int((i * 2 + .12) * 44100):int((i * 2 + .8) * 44100)]
            n = 1 << 19
            s = abs(np.fft.rfft(y * np.hanning(len(y)), n))
            f = 440 * 2 ** ((p - 69) / 12)
            zone = np.arange(int(f / 1.055 * n / 44100), int(f * 1.055 * n / 44100) + 1)
            k = zone[np.argmax(s[zone])]
            cents = 1200 * np.log2(k * 44100 / n / f)
            assert abs(cents) < 25, (ins, p, round(float(cents), 1))
            # c'est bien la fondamentale qu'on entend, pas un bruit
            assert s[k] > 8 * np.median(s[: int(4000 * n / 44100)]), (ins, p)


@pytest.mark.parametrize("width,height", [(320, 568), (360, 560), (390, 664), (430, 800), (664, 390), (820, 1180), (1280, 720), (1920, 1000)])
def test_studio_tient_a_l_ecran(browser, serveur, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    page.goto(serveur + "studio.html")
    page.evaluate("document.fonts.ready")
    for ins in ("piano", "contrebasse", "batterie", "saxophone", "guitare", "trompette", "vibraphone"):
        page.evaluate(f"document.querySelector('#instruments [data-ins={ins}]').click()")
        mesure = page.evaluate("""() => {
            const r = e => e.getBoundingClientRect(), j = r(document.querySelector('#jeu')), t = [...document.querySelectorAll('#jeu [data-p]')].map(r);
            return { page: document.documentElement.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight + 1, scene: r(document.querySelector('#scene')).height, lire: r(document.querySelector('#lire')).right <= innerWidth,
                annuler: r(document.querySelector('#annuler')).right <= innerWidth || innerWidth < 360, dehors: t.filter(k => k.left < -1 || k.right > innerWidth + 1 || k.bottom > innerHeight + 1 || k.top < j.top - 1).length, petites: t.filter(k => k.width < 20 || k.height < 20).length, n: t.length }; }""")
        assert mesure["page"] and mesure["lire"] and mesure["dehors"] == 0 and mesure["n"] >= 10, (ins, mesure)
        assert mesure["scene"] >= 118, (ins, mesure)
        assert page.evaluate("(() => { const r = document.querySelector('#instruments [aria-selected=true]').getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; })()"), ins
    page.close()


def test_studio_mode_facile(studio):
    """Un style, le groupe part en boucle, et chaque pastille touchée s'écrit."""
    assert studio.is_visible(".notes") and studio.locator("dialog[open]").count() == 0, "Rien ne s'impose au musicien"
    studio.click("#b-debute")
    studio.click("#idees button:has-text('Blues en fa')")
    studio.wait_for_function("SonStudio.lecture.en && SonStudio.lecture.pas > 12", timeout=15000)
    assert not studio.is_visible(".notes") and studio.locator(".pastilles button").count() == 10
    # toutes les pastilles sont dans la gamme du style
    assert studio.evaluate("[...document.querySelectorAll('.pastilles [data-p]')].every(b => Studio.m.palette.includes(b.dataset.p % 12))")
    studio.wait_for_selector(".pastilles .brille")
    studio.locator(".pastilles button").nth(4).click()
    studio.wait_for_timeout(400)
    studio.locator(".pastilles button").nth(6).click()
    n = len(notes(studio, "saxophone"))
    assert n == 2 and all(t % 6 == 0 for t, _, _ in notes(studio, "saxophone"))
    assert studio.locator(".nom-note").count() > 0
    studio.click("#refaire")
    assert notes(studio, "saxophone") == []
    # la boucle continue, et le dé écrit une phrase dans la gamme
    assert studio.evaluate("SonStudio.lecture.en")
    studio.click("#phrase")
    ecrit = notes(studio, "saxophone")
    assert len(ecrit) >= 4 and {p % 12 for _, _, p in ecrit} <= {5, 8, 10, 11, 0, 3}
    studio.click("#lire")
    # le choix est retenu, et l'on revient à tous les outils quand on veut
    studio.reload()
    assert studio.locator(".pastilles button").count() == 10 and len(notes(studio, "saxophone")) == len(ecrit)
    studio.click("#b-mode")
    assert studio.is_visible(".notes") and studio.locator(".pastilles").count() == 0


def test_studio_facile_guide_chaque_mesure(studio):
    """Dans chaque style, à chaque mesure, au moins une pastille brille."""
    studio.evaluate("localStorage.setItem('jazz-studio-facile', '1')")
    studio.reload()
    for i in range(1, 9):
        studio.click("#b-style")
        studio.click(f"[data-idee='{i}']")
        studio.wait_for_function("SonStudio.lecture.en", timeout=15000)
        studio.click("#lire")
        muettes = studio.evaluate("""() => Array.from({length: Studio.m.mesures}, (_, k) => k).filter(k => { Studio.eclairer(-2); Studio.eclairer(k); return !document.querySelector('.pastilles .brille'); })""")
        assert muettes == [], (i, muettes)


def test_studio_sauvegarde_et_impression(studio):
    studio.fill("#titre", "Nuit blanche")
    toucher(studio, 60, 63, 67)
    instrument(studio, "contrebasse")
    studio.locator('#jeu [data-p="33"]').first.click()
    studio.click("#b-garder")
    assert studio.locator("#apercu svg .n").count() == 4
    with studio.expect_download() as d:
        studio.click("#x-fichier")
    assert d.value.suggested_filename.replace("_", " ") == "Nuit blanche.jazz.json"
    chemin = d.value.path()
    # imprimer un seul instrument, avec le nom des notes
    studio.evaluate("void (window.print = () => { window.imprime = (window.imprime || 0) + 1; })")
    studio.select_option("#x-quoi", "piano")
    studio.evaluate("document.querySelector('#x-noms').checked = true")
    studio.click("#x-pdf")
    assert studio.evaluate("imprime") == 1
    assert studio.evaluate("[...document.querySelectorAll('#impression .nom-note')].map(t => t.textContent)") == ["Do", "Mi♭", "Sol"]
    assert studio.evaluate("document.querySelector('#impression h1').textContent") == "Nuit blanche"
    studio.click("#garder .fermer")
    # on efface tout, puis on rouvre la sauvegarde
    studio.evaluate("document.querySelector('#x-vider').click(); document.querySelector('#x-vider').click()")
    assert notes(studio, "piano") == []
    studio.set_input_files("#fichier", files=[{"name": "x.json", "mimeType": "application/json", "buffer": pathlib.Path(chemin).read_bytes()}])
    studio.wait_for_function("Studio.m.pistes.piano.notes.length === 3")
    assert len(notes(studio, "contrebasse")) == 1
    studio.set_input_files("#fichier", files=[{"name": "y.json", "mimeType": "application/json", "buffer": b"{}"}])
    studio.wait_for_function("document.querySelector('#mot').textContent.includes('pas une sauvegarde')")
    assert len(notes(studio, "piano")) == 3


def test_le_studio_se_trouve_depuis_l_accueil(site):
    assert site.is_visible('.hero a[href="studio.html"]')
    site.click(".outils [data-action=chercher]")
    site.wait_for_selector(".idees a")
    assert resultats(site, "composer")[0] == "Le studio"


def idee(page, nom):
    page.click("#b-morceaux")
    page.click(f"#idees button:has-text('{nom}')")


def test_groupe_juste_dans_toutes_les_grilles(studio):
    """Chaque partie reste dans la tessiture de l'instrument, suit la grille et change à chaque tour."""
    fautes = studio.evaluate("""() => {
        const G = Groupe, lim = {piano: [36, 84], contrebasse: [28, 55], saxophone: [44, 76], guitare: [40, 76], trompette: [52, 83], vibraphone: [53, 89]}, o = new Set();
        for (const allure of Object.keys(G.ALLURES)) for (const nom of Object.keys(G.GRILLES)) for (const metre of [3, 4, 5]) for (const niv of [1, 2, 3]) {
            const m = Studio.neuf({allure, metre, graine: 7, cle: -1, accords: G.grille(nom, -1)}), q = allure + ' ' + nom + ' ' + metre + ' ' + niv + ' ';
            m.mesures = m.accords.length;
            for (const k of G.ORDRE) m.pistes[k].bloc = niv;
            const segs = G.segments(m), M = metre * 12;
            for (const k of G.ORDRE) {
                const l = G.notes(m, k, 0), s = JSON.stringify(l);
                if (!l.length) o.add(q + k + ' : vide');
                if (s !== JSON.stringify(G.notes(m, k, 0))) o.add(q + k + ' : ne se rejoue pas');
                if (niv > 1 && [1, 2, 3].every(t => s === JSON.stringify(G.notes(m, k, t)))) o.add(q + k + ' : ne varie pas');
                let fin = 0;
                for (const n of l) {
                    if (!Number.isInteger(n.t) || n.d < 1 || n.t + n.d > m.mesures * M || n.v < .05 || n.v > 1) o.add(q + k + ' : valeur');
                    if (k === 'batterie') { if (!Partition.FUTS[n.p]) o.add('fût ' + n.p); continue; }
                    if (n.p < lim[k][0] || n.p > lim[k][1]) o.add(q + k + ' : tessiture');
                    if (niv === 3 && k !== 'piano' && n.t % 24 === 0 && !G.tons(G.auTemps(segs, n.t)).includes(n.p % 12)) o.add(q + k + ' : appui à côté');
                    if (SonStudio.MONO[k]) { if (n.t < fin) o.add(q + k + ' : deux notes à la fois'); fin = n.t + n.d; }
                }
            }
        }
        return [...o].slice(0, 20); }""")
    assert fautes == []


def test_groupe_la_batterie_ne_roule_pas_sans_arret(studio):
    """Les relances restent courtes : le début des mesures garde son rythme."""
    assert studio.evaluate("""() => { const m = Studio.neuf({accords: Groupe.grille('blues'), mesures: 12, graine: 3}); m.pistes.batterie.bloc = 2;
        return [0, 1, 2, 3].every(t => Groupe.notes(m, 'batterie', t).filter(n => n.t % 48 < 24 && /tom/.test(n.p)).length === 0); }""")


def test_groupe_change_a_chaque_tour(studio):
    idee(studio, "Bebop")
    studio.evaluate("Studio.m.tempo = 280")
    avant = notes(studio, "contrebasse")
    assert studio.locator(".accord").count() == 15 and studio.locator(".accord").first.inner_text() == "Si♭7"
    assert studio.get_attribute("#boucle", "aria-pressed") == "true"
    studio.click("#lire")
    studio.wait_for_selector(".accord.la")
    studio.wait_for_function("Studio.m.tour === 1", timeout=25000)
    assert notes(studio, "contrebasse") != avant
    assert studio.evaluate("JSON.stringify(Studio.m.pistes.contrebasse.notes) === JSON.stringify(Groupe.notes(Studio.m, 'contrebasse', 1))")
    studio.click("#lire")


def test_groupe_suit_les_accords(studio):
    idee(studio, "Blues en fa")
    premiere = "Studio.m.pistes.contrebasse.notes[0].p % 12"
    assert studio.evaluate(premiere) == 5
    batterie = notes(studio, "batterie")
    studio.locator(".accord").first.click()
    studio.click(".fonds [data-f='2']")
    studio.click(".qualites [data-q=m7]")
    assert studio.locator(".accord").first.inner_text() == "Rém7"
    assert studio.evaluate(premiere) == 2 and notes(studio, "batterie") == batterie
    studio.click("#deux")
    assert studio.locator(".accord").count() == 13
    studio.click("#deux")
    studio.click("[data-vers='1']")
    assert studio.inner_text("#jeu .vue") == "Mesure 2"
    studio.click("#fini")
    for _ in range(4):
        studio.click("#annuler")
    assert studio.evaluate(premiere) == 5 and studio.locator(".accord").first.inner_text() == "Fa7"


def test_groupe_dans_une_page_blanche(studio):
    """Un bloc touché sur une page vide : une grille se pose, le reste de la partition reste libre."""
    studio.click("[data-groupe]")
    assert studio.locator(".bloc").count() == 21 and studio.locator(".accord").count() == 0
    studio.click("[data-de=contrebasse][data-bloc='2']")
    assert notes(studio, "contrebasse") and studio.locator(".accord").count() == 8
    studio.select_option("#g-grille", "blues")
    assert studio.evaluate("Studio.m.mesures") == 12
    studio.select_option("#g-allure", "ballade")
    assert studio.evaluate("[Studio.m.tempo, Studio.m.swing]") == [66, 40]
    studio.select_option("#g-grille", "-")
    assert notes(studio, "contrebasse") == [] and studio.locator(".accord").count() == 0


def test_groupe_reprendre_une_partie(studio):
    """Écrire dans une partie du groupe la fige ; la rendre au groupe demande une confirmation."""
    idee(studio, "Blues en fa")
    instrument(studio, "contrebasse")
    avant = notes(studio, "contrebasse")
    studio.locator('#jeu [data-p="33"]').first.click()
    studio.wait_for_timeout(100)
    assert studio.evaluate("Studio.m.pistes.contrebasse.bloc") == 0
    assert notes(studio, "contrebasse")[1:] == avant[1:] and notes(studio, "contrebasse")[0][2] == 33
    studio.click("[data-groupe]")
    assert "moi" in studio.get_attribute("[data-qui=contrebasse]", "class")
    bloc = "[data-de=contrebasse][data-bloc='1']"
    studio.click(bloc)
    assert studio.evaluate("Studio.m.pistes.contrebasse.bloc") == 0 and "Touchez encore" in studio.inner_text("#mot")
    studio.click(bloc)
    assert studio.evaluate("Studio.m.pistes.contrebasse.bloc") == 1
    studio.click("#annuler")
    assert notes(studio, "contrebasse")[0][2] == 33


def test_groupe_blocs_en_mode_facile(studio):
    studio.click("#b-debute")
    studio.click("#idees button:has-text('Swing')")
    studio.wait_for_function("SonStudio.lecture.en && SonStudio.lecture.pas > 12", timeout=15000)
    studio.click("[data-groupe]")
    studio.click("[data-de=saxophone][data-bloc='3']")
    assert studio.evaluate("SonStudio.lecture.en") and "solo de saxophone" in studio.inner_text("#jeu .conseil")
    # un seul soliste à la fois
    studio.click("[data-de=piano][data-bloc='3']")
    assert studio.evaluate("[Studio.m.pistes.piano.bloc, Studio.m.pistes.saxophone.bloc]") == [3, 2]
    studio.click("[data-de=piano][data-bloc='3']")
    assert notes(studio, "piano") == [] and studio.locator(".bloc.on").count() == 4
    studio.click("#tourner")
    assert len(set(studio.evaluate("[0, 1, 2, 3].map(t => Groupe.soliste(Studio.m, t))"))) == 4
    studio.click("#surprise")
    assert studio.locator(".bloc.on").count() >= 3
    studio.click("#lire")
    # un accord se change aussi, parmi ceux qui vont bien
    studio.locator(".accord").first.click()
    assert studio.locator(".propositions button").count() == 8
    autre = studio.locator(".propositions [aria-pressed=false]").first
    nom = autre.inner_text()
    autre.click()
    assert studio.locator(".accord").first.inner_text() == nom


def test_groupe_voyage_et_s_exporte(studio):
    idee(studio, "Bossa")
    studio.wait_for_timeout(400)
    lien = studio.evaluate("Studio.lien()")
    assert len(lien) < 1600, "Les parties du groupe ne sont pas dans le lien"
    avant = studio.evaluate("JSON.stringify(Object.values(Studio.m.pistes).map(p => p.notes))")
    studio.reload()
    assert studio.evaluate("JSON.stringify(Object.values(Studio.m.pistes).map(p => p.notes))") == avant
    autre = studio.context.browser.new_context()
    page = autre.new_page()
    page.goto(lien)
    page.wait_for_function("Studio.m.titre !== ''")
    assert page.evaluate("JSON.stringify(Object.values(Studio.m.pistes).map(p => p.notes))") == avant
    autre.close()
    studio.click("#b-garder")
    assert studio.is_visible("#x-tours") and studio.locator("#apercu .chiffre").count() == 4
    studio.select_option("#x-tours", "3")
    r = studio.evaluate("""() => { const d = Studio.deroule(), L = SonStudio.longueur(Studio.m), part = k => JSON.stringify(d.pistes.contrebasse.notes.filter(n => n.t >= k * L && n.t < (k + 1) * L).map(n => [n.t - k * L, n.p]));
        return [d.mesures, new Set([part(0), part(1), part(2)]).size]; }""")
    assert r == [24, 3]


def test_groupe_ne_sature_pas_et_laisse_passer_le_soliste(studio):
    if studio.viewport_size["width"] < 1000:
        pytest.skip("Le son ne dépend pas de la taille de l'écran")
    crete, solo, accords = studio.evaluate("""async () => {
        const {blocs, sons, ...r} = Idees.find(i => i.nom === 'Jazz-funk').faire(), m = Object.assign(Studio.neuf(), r, {graine: 5});
        for (const k in blocs) m.pistes[k].bloc = blocs[k];
        m.pistes.saxophone.bloc = 3;
        for (const k of Groupe.vivants(m)) m.pistes[k].notes = Groupe.notes(m, k);
        const rendre = async qui => { const x = JSON.parse(JSON.stringify(m)); for (const k in x.pistes) { x.pistes[k].bloc = 0; if (qui && k !== qui) x.pistes[k].notes = []; }
            const d = (await SonStudio.rendre(x)).getChannelData(0); let c = 0, s = 0; for (const v of d) { c = Math.max(c, Math.abs(v)); s += v * v; } return [c, s / d.length]; };
        return [(await rendre())[0], (await rendre('saxophone'))[1], (await rendre('guitare'))[1]]; }""")
    assert crete < 1 and solo > accords * 2


def lumieres(page, ins, air, attend=True, simple=True, vitesse=1):
    page.evaluate(f"""() => {{ const l = Studio.lumieres; Object.assign(l.reglage, {{ins: '{ins}', simple: {str(simple).lower()}, vitesse: {vitesse}}}); return l.commencer('{air}', {{attend: {str(attend).lower()}}}); }}""")
    page.wait_for_function("Studio.lumieres.jeu?.pret", timeout=20000)


def test_lumieres_tous_les_airs_sur_tous_les_instruments(studio):
    """Chaque note de chaque air a sa touche à l'écran, et le clavier ne déborde pas."""
    fautes = studio.evaluate("""async () => { const o = [], l = Studio.lumieres;
        for (const ins of Groupe.ORDRE) for (const a of Airs) {
            Object.assign(l.reglage, {ins, simple: false}); await l.commencer(a.id, {attend: true});
            const j = l.jeu, q = ins + ' ' + a.id;
            if (ins !== 'batterie' && j.cibles.length !== a.notes.length) o.push(q + ' : ' + j.cibles.length + ' sur ' + a.notes.length);
            if (!j.cibles.length || j.cibles.some(x => { const r = j.lieux.get(x.p).b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.width < 20; })) o.push(q + ' : touche hors écran');
            l.reglage.simple = true; await l.commencer(a.id);
            if (l.jeu.cibles.some((x, i, t) => i && Math.round(x.a - t[i - 1].a) < 11)) o.push(q + ' : trop serré en simple');
        } l.quitter(); return o; }""")
    assert fautes == []


def test_lumieres_le_morceau_attend(studio):
    toucher(studio, 60, 64)
    studio.wait_for_timeout(400)
    avant = studio.evaluate("JSON.stringify(Studio.m)")
    studio.evaluate("document.querySelector('[data-lumieres]').click()")
    assert studio.locator("#lumieres .airs button").count() == studio.evaluate("Airs.length") + 1
    studio.click("#lumieres [data-ins=piano]")
    studio.click("#lumieres [data-air=clair]")
    studio.wait_for_function("Studio.lumieres.jeu?.pret && Studio.lumieres.jeu.tp >= 0", timeout=20000)
    studio.wait_for_timeout(500)
    assert studio.evaluate("Studio.lumieres.jeu.tp") == 0, "Le temps s'arrête sur la première note"
    vise = studio.locator("#jeu .vise")
    assert vise.count() >= 1
    bonne = studio.evaluate("Studio.lumieres.jeu.cibles[0].p")
    toucher(studio, bonne + 4)
    assert studio.evaluate("[Studio.lumieres.jeu.tp, Studio.lumieres.jeu.bons]") == [0, 0]
    toucher(studio, bonne)
    studio.wait_for_function("Studio.lumieres.jeu.tp > 2")
    assert studio.evaluate("Studio.lumieres.jeu.bons") == 1
    # un robot joue la suite
    studio.evaluate("""() => { const l = Studio.lumieres; l.jeu.m.tempo = 900;
        const r = () => { const j = l.jeu; if (!j || j.fini) return; const x = j.cibles.find(c => !c.etat); if (x && x.a <= j.tp + 1e-6) l.frapper(x.p); requestAnimationFrame(r); }; r(); }""")
    studio.wait_for_selector(".fin-lum:not([hidden])", timeout=30000)
    assert "43 notes sur 44" in studio.inner_text(".fin-lum") and studio.inner_text(".etoiles") == "★★★"
    studio.click("#lum-fermer")
    assert studio.evaluate("JSON.stringify(Studio.m)") == avant, "Le morceau en cours n'a pas bougé"
    studio.evaluate("document.querySelector('[data-lumieres]').click()")
    assert studio.inner_text("[data-air=clair] .niveau-air") == "★★★"
    studio.click("#lumieres .fermer")


def test_lumieres_en_rythme(studio):
    lumieres(studio, "saxophone", "saints", attend=False, simple=False)
    assert studio.evaluate("Studio.lumieres.jeu.m.pistes.saxophone.notes.length") == 0, "L'ordinateur ne joue pas à ma place"
    studio.evaluate("""() => { const l = Studio.lumieres, r = () => { const j = l.jeu; if (!j || j.fini) return;
        const x = j.cibles.find(c => !c.etat); if (x && x.a <= j.tp && x !== j.cibles[3]) l.frapper(x.p); requestAnimationFrame(r); }; r(); }""")
    studio.wait_for_function("Studio.lumieres.jeu.bons > 6", timeout=30000)
    assert studio.evaluate("[Studio.lumieres.jeu.rate, Studio.lumieres.jeu.cibles[3].etat]") == [1, -1]
    studio.click("#lum-pause")
    assert not studio.evaluate("SonStudio.lecture.en")
    studio.click("#lum-pause")
    assert studio.evaluate("SonStudio.lecture.en")
    studio.keyboard.press("Escape")
    assert not studio.evaluate("SonStudio.lecture.en || document.body.classList.contains('lumiere')")


def test_lumieres_avec_son_propre_morceau(studio):
    idee(studio, "Blues en fa")
    lumieres(studio, "contrebasse", "", simple=False)
    assert studio.evaluate("Studio.lumieres.jeu.cibles.length") == len(studio.evaluate("Studio.lumieres.jeu.m.pistes.contrebasse.partition"))
    studio.click("#lum-fermer")
    assert studio.evaluate("Studio.m.pistes.contrebasse.bloc") == 2
    lumieres(studio, "piano", "entertainer", vitesse=.5)
    studio.evaluate("Studio.lumieres.quitter(true)")
    assert studio.input_value("#titre") == "The Entertainer" and len(notes(studio, "piano")) == 77
    assert studio.evaluate("Studio.m.tempo") == 138


def test_airs_bien_ecrits(studio):
    """Mesures pleines, autant d'accords que de mesures, et une partie juste pour chaque instrument."""
    assert studio.evaluate("Airs.length") >= 26
    fautes = studio.evaluate("""() => { const o = [], lim = {piano: [36, 84], contrebasse: [28, 55], saxophone: [44, 76], guitare: [40, 76], trompette: [52, 83], vibraphone: [53, 89]};
        for (const a of Airs) {
            const accords = Groupe.lireGrille(a.accords), segs = Groupe.segments({accords, mesures: accords.length, metre: a.metre || 4});
            if (a.air.split('|').length !== accords.length) o.push(a.id + ' : ' + accords.length + ' accords');
            if (!Airs.GENRES[a.genre] || ![1, 2, 3].includes(a.niveau)) o.push(a.id + ' : fiche');
            for (const ins of Groupe.ORDRE) for (const [r] of Airs.ROLES[ins]) {
                const m = Studio.neuf({metre: a.metre || 4, allure: a.allure, accords, mesures: accords.length, graine: 3}), [bas, haut] = lim[ins] || [], l = Airs.partie(a, ins, r, m, {bas, haut}), q = a.id + ' ' + ins + ' ' + r;
                if (!l.length || l.some(n => n.t + n.d > accords.length * (a.metre || 4) * 12)) o.push(q + ' : longueur');
                if (lim[ins] && l.some(n => n.p < bas || n.p > haut)) o.push(q + ' : tessiture');
                if (r === 'voix') { if (l.length !== a.notes.length) o.push(q + ' : notes');
                    const faux = l.filter(n => !Groupe.tons(Groupe.auTemps(segs, n.t)).includes(n.p % 12)).length; if (faux) o.push(q + ' : ' + faux + ' notes hors accord'); }
            }
        } return o; }""")
    assert fautes == []


def test_ligne_remplir_puis_suite_pour_le_suivant(studio):
    instrument(studio, "trompette")
    studio.click("[data-ligne=trompette]")
    assert studio.locator("#ligne .suite").count() == 0 and studio.is_disabled("#l-vider")
    studio.click("#ligne [data-air=saints]")
    assert [studio.input_value("#titre"), studio.evaluate("Studio.m.tempo"), studio.evaluate("Studio.m.mesures")] == ["When the Saints", 152, 16]
    assert len(notes(studio, "trompette")) == 32 and studio.locator(".accord").count() == 17
    instrument(studio, "saxophone")
    studio.click(".rang.actif .remplir")
    premiere = studio.locator("#ligne .airs button").first
    assert premiere.get_attribute("data-air") == "saints" and "Deuxième voix" in premiere.inner_text()
    assert studio.is_disabled("#ligne [data-air=grace]"), "Un air à trois temps ne va pas avec un morceau à quatre"
    premiere.click()
    un, deux = notes(studio, "trompette"), notes(studio, "saxophone")
    assert [n[:2] for n in un] == [n[:2] for n in deux] and [n[2] for n in un] != [n[2] for n in deux]
    for ins, mot in (("contrebasse", "Ligne de basse"), ("batterie", "Le rythme"), ("piano", "Les accords")):
        instrument(studio, ins)
        studio.click(f"[data-ligne={ins}]")
        assert mot in studio.locator("#ligne .airs button").first.inner_text()
        studio.locator("#ligne .airs button").first.click()
        assert notes(studio, ins)
    assert notes(studio, "trompette") == un
    studio.wait_for_timeout(400)
    studio.reload()
    studio.click("#instruments [data-ins=vibraphone]")
    studio.click("[data-ligne=vibraphone]")
    assert studio.get_attribute("#ligne .airs button >> nth=0", "data-air") == "saints", "La suite est proposée même après être revenu"


def test_ligne_vider_et_annuler(studio):
    toucher(studio, 60, 64, 67)
    studio.evaluate("Studio.m.pistes.saxophone.notes = [{t: 0, d: 12, p: 60, v: .6}]")
    avant = notes(studio, "piano")
    studio.click("[data-ligne=piano]")
    studio.click("#l-vider")
    assert notes(studio, "piano") == [] and len(notes(studio, "saxophone")) == 1
    studio.click("#mot button")
    assert notes(studio, "piano") == avant
    # annuler un air rend aussi le tempo, la mesure et le titre
    studio.evaluate("Studio.m.pistes.saxophone.notes = []")
    studio.click("[data-ligne=piano]")
    studio.click("#ligne [data-air=grace]")
    assert studio.evaluate("[Studio.m.metre, Studio.m.tempo]") == [3, 84]
    studio.click("#mot button")
    assert studio.evaluate("[Studio.m.metre, Studio.m.tempo, Studio.m.titre, Studio.m.air]") == [4, 120, "", ""] and notes(studio, "piano") == avant


def test_ligne_en_mode_facile(studio):
    studio.click("#b-debute")
    studio.click("#idees button:has-text('Blues en fa')")
    studio.wait_for_function("SonStudio.lecture.en", timeout=15000)
    studio.click("#lire")
    studio.click("[data-ligne=saxophone]")
    studio.click("#ligne [data-air=minuit]")
    studio.wait_for_function("SonStudio.lecture.en", timeout=15000)
    assert studio.evaluate("[Studio.m.air, Studio.m.accords[0][0].q]") == ["minuit", "m7"], "Le groupe suit les accords de l'air"
    assert studio.evaluate("Studio.m.pistes.contrebasse.bloc") == 2
    studio.click("#lire")


def test_les_balais_s_eteignent(studio):
    """Un frottement continu, coupé net, faisait un bruit étrange dans les ballades."""
    if studio.viewport_size["width"] < 1000:
        pytest.skip("Le son ne dépend pas de la taille de l'écran")
    debut, fin = studio.evaluate("""async () => { const m = Studio.neuf({tempo: 60, ambiance: 'sec'}); m.pistes.batterie.notes = [{t: 0, d: 12, p: 'balai', v: .6}];
        const b = await SonStudio.rendre(m), x = b.getChannelData(0), e = (a, z) => { let s = 0; for (let i = a * 44100 | 0; i < z * 44100; i++) s += x[i] * x[i]; return s / (z - a); };
        return [e(.02, .12), e(.4, .7)]; }""")
    assert debut > fin * 100


def test_lumieres_la_note_tient_sa_duree(studio):
    lumieres(studio, "saxophone", "grace", attend=True, simple=False, vitesse=1)
    studio.wait_for_function("Studio.lumieres.jeu.tp >= 24", timeout=20000)
    p = studio.evaluate("Studio.lumieres.jeu.cibles[0].p")
    touche = studio.locator(f"#jeu [data-p='{p}']")
    touche.click()
    assert studio.evaluate("Studio.lumieres.jeu.bons") == 1
    assert studio.evaluate("Studio.lumieres.jeu.cibles[0].d * SonStudio.secondes(Studio.lumieres.jeu.m)") > .6


def test_studio_aucun_filtre_anime():
    """Un « filter » animé sur les touches faisait planter le moteur de Safari une fois sur trois."""
    css, js = (ROOT / "assets/studio.css").read_text(encoding="utf-8"), "".join(p.read_text(encoding="utf-8") for p in (ROOT / "assets").glob("studio*.js"))
    images = re.findall(r"@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}", css)
    assert len(images) > 2 and not [i for i in images if "filter" in i]
    assert "filter:" not in "".join(re.findall(r"animate\(\[.*?\]", js))
