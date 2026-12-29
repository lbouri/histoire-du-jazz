"""Pochettes originales, dessinées pour ce site : des motifs abstraits, sans lien avec les vraies pochettes."""
import colorsys
import math
import random


def teintes(hexa):
    r, g, b = (int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    f = lambda dh, dl: '#%02x%02x%02x' % tuple(round(255 * c) for c in colorsys.hls_to_rgb((h + dh) % 1, dl, min(.85, max(.45, s))))
    return hexa, f(0, .14), f(.09, .68), f(.52, .55)


def n(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


def trompette(R, c):
    x, y = R.uniform(120, 280), R.uniform(130, 260)
    o = [f'<circle cx="{n(x)}" cy="{n(y)}" r="{180 - i * 34}" fill="{c[i % 2 * 2]}"/>' for i in range(5)]
    for i in range(16):
        a = i * math.tau / 16 + R.random() * .1
        o.append(f'<path d="M{n(x + 190 * math.cos(a))} {n(y + 190 * math.sin(a))}L{n(x + 420 * math.cos(a))} {n(y + 420 * math.sin(a))}" stroke="{c[3]}" stroke-width="{R.choice([4, 9, 16])}"/>')
    return o + [f'<circle cx="{n(x)}" cy="{n(y)}" r="22" fill="{c[1]}"/>']


def sax(R, c):
    o, d = [], R.choice([-1, 1])
    for i in range(7):
        k = i * 34 - 60
        o.append(f'<path d="M{200 + d * (150 - k)} -20C{200 + d * (150 - k)} 180 {200 - d * (90 + k)} 150 {200 - d * (90 + k) / 2:.0f} 290S{200 + d * (90 - k)} 400 {200 + d * (170 - k)} 330" fill="none" stroke="{c[[0, 2, 3][i % 3]]}" stroke-width="22" stroke-linecap="round"/>')
    return o + [f'<circle cx="{n(R.uniform(50, 350))}" cy="{n(60 + i * 56)}" r="{R.choice([9, 14, 20])}" fill="#f4ecdc"/>' for i in range(6)]


def piano(R, c):
    a, o = R.choice([-24, -14, 14, 24]), []
    for i in range(-3, 13):
        o.append(f'<rect x="{i * 40}" y="-120" width="36" height="{R.choice([360, 420, 480, 560])}" fill="{R.choice(["#f4ecdc", c[0], c[2]]) if i % 3 else "#f4ecdc"}"/>')
        if i % 7 not in (2, 6):
            o.append(f'<rect x="{i * 40 + 26}" y="-120" width="24" height="{R.choice([230, 270, 300])}" fill="{c[1]}"/>')
    return [f'<g transform="rotate({a} 200 200)">'] + o + ['</g>', f'<circle cx="{n(R.uniform(90, 310))}" cy="{n(R.uniform(290, 340))}" r="46" fill="{c[3]}"/>']


def voix(R, c):
    y, o = R.uniform(170, 230), []
    for i in range(11):
        h, k = 150 - i * 13, c[[0, 2, 3][i % 3]]
        o.append(f'<path d="M-20 {n(y)}C80 {n(y - h * R.uniform(.9, 1.5))} 150 {n(y + h * R.uniform(.6, 1.3))} 220 {n(y - h * .5)}S340 {n(y + h)} 420 {n(y)}" fill="none" stroke="{k}" stroke-width="{3 + i}" opacity=".9"/>')
    x = R.uniform(120, 280)
    m, z = R.choice([-1, 1]), R.choice([1, 1.25, 1.5])
    return [f'<circle cx="{n(x)}" cy="{n(y)}" r="{R.choice([96, 128, 160])}" fill="{R.choice([c[0], c[3]])}" opacity=".4"/>', f'<g transform="translate({200 - 200 * m} {n(y - y * z)}) scale({m} {z})">'] + o + ['</g>']


def guitare(R, c):
    x, y = R.uniform(150, 250), R.uniform(170, 240)
    o = [f'<circle cx="{n(x)}" cy="{n(y)}" r="{r}" fill="{k}"/>' for r, k in ((165, c[0]), (142, c[2]), (120, c[3]), (98, c[1]))]
    return [f'<g transform="rotate({R.choice([-18, 12, 20])} 200 200)">'] + o + [f'<path d="M{n(x - 60 + i * 24)} -120V520" stroke="#f4ecdc" stroke-width="{7 - i}"/>' for i in range(6)] + ['</g>']


def basse(R, c):
    o = [f'<rect x="{x}" y="-10" width="{w}" height="420" fill="{k}"/>' for x, w, k in ((40, 58, c[0]), (128, 40, c[2]), (200, 26, c[3]), (258, 14, '#f4ecdc'))]
    return o + [f'<circle cx="{n(R.uniform(60, 340))}" cy="{70 + i * 88}" r="{R.choice([26, 38, 50])}" fill="{c[(i + 1) % 4]}" stroke="#f4ecdc" stroke-width="6"/>' for i in range(4)]


def batterie(R, c):
    o = []
    for x, y, r in ((130, 260, 118), (290, 150, 92), (300, 310, 66), (110, 90, 54)):
        x, y = x + R.uniform(-15, 15), y + R.uniform(-15, 15)
        o += [f'<circle cx="{n(x)}" cy="{n(y)}" r="{r}" fill="{R.choice([c[0], c[2], c[3]])}"/>', f'<circle cx="{n(x)}" cy="{n(y)}" r="{r - 16}" fill="none" stroke="{c[1]}" stroke-width="7"/>', f'<circle cx="{n(x)}" cy="{n(y)}" r="{r // 4}" fill="#f4ecdc"/>']
    return o + ['<path d="M30 380L260 40M370 385L190 70" stroke="#f4ecdc" stroke-width="9" stroke-linecap="round"/>']


def synthe(R, c):
    o = []
    for i in range(6):
        for j in range(6):
            x, y, k = 26 + i * 60, 26 + j * 60, R.choice([c[0], c[2], c[3], '#f4ecdc'])
            t = R.random()
            o.append(f'<rect x="{x}" y="{y}" width="48" height="48" rx="{R.choice([4, 24])}" fill="{k}" opacity="{n(R.uniform(.45, 1))}"/>' if t > .25 else f'<path d="M{x} {y + 24}q12 -34 24 0t24 0" fill="none" stroke="{k}" stroke-width="7"/>')
    return o


def orchestre(R, c):
    o = []
    for j in range(4):
        for i in range(8):
            o.append(f'<path d="M{i * 54 - 12 + j % 2 * 27} {150 + j * 78}a27 27 0 0 1 54 0v{R.choice([40, 60, 80])}h-54z" fill="{[c[0], c[2], c[3], c[0]][j]}" opacity="{n(.6 + .13 * j)}"/>')
    return [f'<circle cx="{n(R.uniform(110, 290))}" cy="86" r="62" fill="#f4ecdc"/>'] + o


def groupe(R, c):
    o = []
    for i in range(5):
        a = i * math.tau / 5 + R.random()
        x, y, r = 200 + 88 * math.cos(a), 200 + 88 * math.sin(a), R.uniform(66, 108)
        k = [c[0], c[2], c[3], '#f4ecdc', c[0]][i]
        o.append(f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="{k}" opacity=".82"/>' if i % 2 else f'<rect x="{n(x - r * .8)}" y="{n(y - r * .8)}" width="{n(r * 1.6)}" height="{n(r * 1.6)}" transform="rotate({R.randint(5, 80)} {n(x)} {n(y)})" fill="{k}" opacity=".82"/>')
    return o


MOTIFS = dict(trompette=trompette, sax=sax, piano=piano, voix=voix, guitare=guitare, basse=basse, batterie=batterie, synthe=synthe, orchestre=orchestre, groupe=groupe)


def pochette(m):
    c = teintes(m['couleur'])
    corps = ''.join(MOTIFS[m['motif']](random.Random(m['slug']), c))
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="{c[1]}"/>{corps}</svg>\n'
