"""Prépare les sons du studio (assets/sons/*.mp3 et src/sons.json).

Toutes les prises viennent de bibliothèques CC0 (domaine public volontaire) :
VCSL et VSCO 2 CE (Versilian Studios), Virtuosity Drums, Emily Guitar et Swirly Drums (Karoryfer).
Usage : python outils/sons.py DOSSIER_DE_TRAVAIL [batterie]   (demande ffmpeg, numpy, scipy et le réseau)
"""
import json
import pathlib
import re
import subprocess
import sys
import urllib.parse
import urllib.request

import numpy as np
from scipy.signal import butter, resample_poly, sosfilt

ICI = pathlib.Path(__file__).resolve().parent.parent
TRAVAIL = pathlib.Path(sys.argv[1])
SR = 44100
TETE = .1     # silence au début de chaque fichier : sert à mesurer le retard ajouté par le MP3
ECART = .12   # silence entre deux prises
BRUT = "https://raw.githubusercontent.com/{}/HEAD/"
VCSL, VSCO = BRUT.format("sgossner/VCSL"), BRUT.format("sgossner/VSCO-2-CE")
TAMBOURS, GUITARE, BALAIS = (BRUT.format("sfzinstruments/" + n) for n in ("virtuosity_drums", "karoryfer.emilyguitar", "karoryfer.swirly-drums"))
DEMI = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}


def lire(adresse):
    nom = TRAVAIL / re.sub(r"[^\w.#-]+", "_", adresse.split("/HEAD/")[-1])
    if not nom.exists():
        nom.write_bytes(urllib.request.urlopen(urllib.parse.quote(adresse, safe=":/"), timeout=60).read())
    brut = subprocess.run(["ffmpeg", "-v", "error", "-i", str(nom), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(brut, np.float32).astype(float)


def hauteur(x, classe):
    """Note MIDI réelle (avec ses centièmes) : le nom du fichier donne la note, l'oreille donne l'octave."""
    d = np.argmax(np.abs(x))
    y = x[d + int(.08 * SR):d + int(.75 * SR)]
    y = y - y.mean()
    n = 1 << 17
    s = np.abs(np.fft.rfft(y * np.hanning(len(y)), n))
    ac = np.fft.irfft(np.abs(np.fft.rfft(y, n)) ** 2)[: SR // 25]
    meilleur = None
    for o in range(0, 9):
        for c in np.arange(-.6, .61, .02):
            m = 12 * o + classe + c
            f = 440 * 2 ** ((m - 69) / 12)
            if not 28 < f < 2500:
                continue
            k = SR / f
            a = ac[int(round(k))] / ac[0]
            h = sum(s[int(round(f * i * n / SR))] / i ** .5 for i in range(1, 7) if f * i < SR / 2) / s.max()
            # une octave trop basse a des harmoniques impairs vides
            impairs = sum(s[int(round(f * i * n / SR))] for i in (1, 3, 5) if f * i < SR / 2) / s.max()
            note = a + .25 * h + .35 * min(1, impairs)
            if meilleur is None or note > meilleur[0]:
                meilleur = (note, m)
    return meilleur[1]


def attaque(x, seuil=.03):
    e = np.abs(x)
    i = int(np.argmax(e > seuil * e.max()))
    return x[max(0, i - int(.004 * SR)):]


def couper(x, duree, fondu):
    x = x[: int(duree * SR)].copy()
    n = min(len(x), int(fondu * SR))
    x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    x[:88] *= np.linspace(0, 1, 88)
    return x


def prolonger(x, duree):
    """Une note tenue trop courte est prolongée en fondant son milieu sur lui-même."""
    while len(x) < duree * SR:
        a, b = int(len(x) * .35), int(len(x) * .8)
        f = min(int(.35 * SR), (b - a) // 2)
        rampe = np.linspace(0, 1, f)
        x = np.concatenate([x[: b - f], x[b - f:b] * np.sqrt(1 - rampe) + x[a:a + f] * np.sqrt(rampe), x[a + f:]])
    return x


def force(x, duree=.6):
    y = x[: int(duree * SR)]
    return np.sqrt(np.mean(y ** 2)) + 1e-9


def filtre(x, genre, f):
    return sosfilt(butter(2, f, genre, fs=SR, output="sos"), x)


def ecrire(nom, prises, debit):
    """prises : [(clé, échantillons)] → un seul MP3 et la table des positions."""
    morceaux, table, t = [np.zeros(int(TETE * SR))], [], TETE
    for cle, x in prises:
        morceaux += [x, np.zeros(int(ECART * SR))]
        table.append([cle, round(t, 4), round(len(x) / SR, 3)])
        t += (len(x) + int(ECART * SR)) / SR
    x = np.concatenate(morceaux)
    sortie = ICI / f"assets/sons/{nom}.mp3"
    sortie.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", debit, str(sortie)], input=x.astype(np.float32).tobytes(), check=True)
    print(f"{nom:12} {len(prises):2} prises {t:5.1f} s {sortie.stat().st_size // 1024} Ko")
    return {"d": round(float(np.argmax(np.abs(x) > .01)) / SR, 4), "p": table}


def classe(nom):
    m = re.match(r"([a-g])([#b]?)", nom.lower())
    return DEMI[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]]


def melodique(nom, adresses, bornes, duree, fondu, debit="72k", tenue=False, traitement=lambda x: x, niveau=.13):
    prises = []
    for note, adresse in adresses:
        x = attaque(lire(adresse), .02 if tenue else .04)
        m = hauteur(x, classe(note))
        if not bornes[0] - 3 <= m <= bornes[1] + 3:
            print("   hors tessiture", note, round(m, 1))
            continue
        if tenue:
            x = prolonger(x, duree)
        x = traitement(couper(x, duree, fondu))
        x *= niveau / force(x)
        x *= min(1, .95 / np.abs(x).max())
        prises.append((round(float(m), 2), x))
    prises.sort(key=lambda p: p[0])
    print("  ", [p[0] for p in prises])
    return ecrire(nom, prises, debit)


def main():
    if sys.argv[2:] == ["batterie"]:
        T = json.loads((ICI / "src/sons.json").read_text())
        return finir(T)
    T = {}
    piano = VCSL + "Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_{}_vl3_rr1.wav"
    T["piano"] = melodique("piano", [(n[:-1], piano.format(n)) for n in "C1 E1 G#1 C2 E2 G#2 C3 E3 G#3 C4 E4 G#4 C5 E5 G#5 C6 E6".split()], (33, 86), 3.4, 1.6)
    basse = VSCO + "Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_{}_rr1.wav"
    T["contrebasse"] = melodique("contrebasse", [(n.split("_")[0][:-1], basse.format(n)) for n in "E0_v3 G0_v3 A#0_v3 C1_v3 E1_v3 F#1_v1 A1_v1 C#2_v1 E2_v1 G#2_v1".split()], (28, 55), 2.2, .9, niveau=.17)
    guitare = GUITARE + "notes/{}_mf_rr1.wav"
    T["guitare"] = melodique("guitare", [(n[:-1], guitare.format(n)) for n in "e2 gb2 a2 c3 eb3 gb3 a3 c4 eb4 gb4 a4 c5 eb5 gb5 a5 c6".split()], (40, 76), 2.8, 1.3, traitement=lambda x: filtre(filtre(x, "low", 3800), "high", 70))
    sax = VCSL + "Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_{}.wav"
    T["saxophone"] = melodique("saxophone", [(n.split("_")[0][:-1], sax.format(n)) for n in "A#1_var2 D2_var2 F#2_var3 A#2_var4 D3_var1 F#3_var2 A#3_var3 D4_var1 G4_var3 A#4_var2 C5_var2 D5_var3 C2_var4 E2_var2 C3_var1 E3_var3 C4_var2 E4_var4".split()], (44, 76), 4.2, .5, "64k", tenue=True)
    tp = VSCO + "Brass/Trumpet/susvib/Sum_SHTrumpet_susvib_{}_rr1.wav"
    T["trompette"] = melodique("trompette", [(n.split("_")[0][:-1], tp.format(n)) for n in "F2_v1 A2_v1 C3_v1 D#3_v1 F3_v1 G3_v1 A#3_v1 D4_v1 F4_v1 A4_v1 C5_v1".split()], (52, 84), 4.2, .5, "64k", tenue=True)
    so = VSCO + "Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_{}_rr1.wav"
    T["sourdine"] = melodique("sourdine", [(n.split("_")[0][:-1], so.format(n)) for n in "A#2_v1 C3_v1 D#3_v1 G#3_v1 A#3_v1 D4_v1 F4_v1 A4_v1".split()], (52, 84), 4.2, .5, "64k", tenue=True)
    vib = VCSL + "Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_{}_v2_rr1_Main.wav"
    T["vibraphone"] = melodique("vibraphone", [(n[:-1], vib.format(n)) for n in "F2 A2 C3 E3 G3 B3 D4 F4 A4 C5 E5".split()], (53, 89), 3.4, 1.8)
    finir(T)


def finir(T):
    # batterie : deux forces par élément ; l'écart de niveau entre éléments est gardé, puis réglé à l'oreille du mixage
    kit = TAMBOURS + "Samples/oh/{}/oh_{}.flac"
    pieces = [("grosse", "kick", "kick_snoff_vl2_rr1", "kick_snoff_vl4_rr1", .9, .9), ("claire", "snare", "snare_center_vl12", "snare_center_vl28", .9, .85),
              ("rim", "snare", "snare_crossstick_vl7", "snare_crossstick_vl13", .5, .6), ("tom1", "htom", "htom_center_vl7", "htom_center_vl13", 1.3, .85),
              ("tom2", "ltom", "ltom_center_vl7", "ltom_center_vl13", 1.6, .9), ("charley", "hh", "hh_closed_vl2_rr1", "hh_closed_vl4_rr1", .4, .42),
              ("ouvert", "hh", "hh_open_vl2_rr1", "hh_open_vl4_rr1", 1.6, .5), ("pied", "hh", "hh_pedal_vl2_rr1", "hh_pedal_vl3_rr1", .4, .4),
              ("ride", "ride", "ride_ride_vl1_rr1", "ride_ride_vl2_rr1", 2.6, .5), ("dome", "ride", "ride_bell_vl2_rr1", "ride_bell_vl3_rr1", 2.4, .55),
              ("crash", "crash", "crash_crash_vl2_rr1", "crash_crash_vl3_rr1", 3.2, .7)]
    prises = []
    for cle, dossier, doux, fort, duree, crete in pieces:
        for suffixe, fichier, gain in (("-", doux, .55), ("+", fort, 1)):
            x = couper(attaque(lire(kit.format(dossier, fichier)), .05), duree, duree * .5)
            prises.append((cle + suffixe, x * crete * gain / np.abs(x).max()))
    # balais : de vrais coups qui s'éteignent, pas le frottement continu (il sonnait comme un souffle coupé net)
    for suffixe, n, gain in (("-", 3, .3), ("+", 6, .5)):
        x = couper(attaque(lire(BALAIS + BALAI.format(n)), .05), .9, .5)
        prises.append(("balai" + suffixe, x * gain / np.abs(x).max()))
    T["batterie"] = ecrire("batterie", prises, "112k")
    (ICI / "src/sons.json").write_text(json.dumps(T, separators=(",", ":")) + "\n")


BALAI = "Samples/snare_main/snare_hit_vl{}_rr1_top.wav"
if __name__ == "__main__":
    main()
