"""Construit index.html à partir de template.html et des contenus ci-dessous.

Usage : python src/build.py
"""
import base64, html, json, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
def font(name,fam,w,style='normal'):
    d = base64.b64encode((HERE/'fonts'/f'{name}.woff2').read_bytes()).decode()
    return f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:{style};font-display:swap;src:url(data:font/woff2;base64,{d}) format('woff2')}}"
fonts = "".join([font('fraunces-latin-600-normal','Fr',600),font('fraunces-latin-900-normal','Fr',900),
 font('fraunces-latin-400-italic','Fr',400,'italic'),font('inter-latin-400-normal','In',400),font('inter-latin-600-normal','In',600)])
U='https://upload.wikimedia.org/wikipedia/commons/'
C='https://commons.wikimedia.org/wiki/File:'
def t(path,name,ext='ogg'):
    src=[]
    if ext=='mp3': src=[(U+path+'/'+name,'audio/mpeg')]
    else: src=[(U+'transcoded/'+path+'/'+name+'/'+name+'.mp3','audio/mpeg'),(U+path+'/'+name,'audio/'+ext)]
    return src, C+name
people=[
('Scott Joplin','1868–1917','Piano','debuts','Le « roi du ragtime ».'),
('Jelly Roll Morton','1890–1941','Piano','debuts','Pianiste et l’un des premiers grands compositeurs du jazz.'),
('Sidney Bechet','1897–1959','Saxophone soprano','debuts','Soliste flamboyant, adopté par la France.'),
('Louis Armstrong','1901–1971','Trompette, chant','debuts','Il a inventé l’art moderne du solo.'),
('Bessie Smith','1894–1937','Chant','debuts','L’Impératrice du blues.'),
('Duke Ellington','1899–1974','Piano, orchestre','swing','Des milliers d’œuvres et un son d’orchestre unique.'),
('Count Basie','1904–1984','Piano, orchestre','swing','Le swing de Kansas City, sobre et irrésistible.'),
('Billie Holiday','1915–1959','Chant','swing','Une émotion à nu, notamment dans « Strange Fruit ».'),
('Ella Fitzgerald','1917–1996','Chant','swing','Diction parfaite et maîtresse du scat.'),
('Django Reinhardt','1910–1953','Guitare','swing','Virtuose malgré une main gauche gravement brûlée.'),
('Mary Lou Williams','1910–1981','Piano, arrangements','swing','Elle a traversé et nourri tous les styles.'),
('Charlie Parker','1920–1955','Saxophone alto','moderne','« Bird », génie du bebop.'),
('Dizzy Gillespie','1917–1993','Trompette','moderne','Pionnier du bebop et du jazz afro-cubain.'),
('Thelonious Monk','1917–1982','Piano','moderne','Des mélodies anguleuses et des silences inoubliables.'),
('Miles Davis','1926–1991','Trompette','moderne','Cool, modal, fusion : toujours un temps d’avance.'),
('John Coltrane','1926–1967','Saxophone','moderne','Une quête musicale et spirituelle : « A Love Supreme ».'),
('Charles Mingus','1922–1979','Contrebasse','moderne','Compositeur fougueux et engagé.'),
('Ornette Coleman','1930–2015','Saxophone','libre','Le pionnier du free jazz.'),
('Herbie Hancock','né en 1940','Piano, claviers','libre','Du hard bop au funk électronique.'),
('Michel Petrucciani','1962–1999','Piano','libre','Un jeu lumineux et une énergie hors du commun.'),
]

def free(key,title,who,year,listen,spec):
    src,page=spec
    TRACKS[key]=dict(title=title,who=f'{who} · {year}',src=[u for u,m in src],page=page)
    return f"""<article class="track" data-k="{key}"><button class="play" type="button" data-play="{key}" aria-label="Écouter {html.escape(title)}"><span></span></button>
<div><h4>{title}</h4><p class="who">{who} · {year}</p></div><p class="tip">{listen}</p>
<p class="src"><span class="tag">Domaine public (É.-U.)</span><a href="{page}" target="_blank" rel="noopener">Wikimedia Commons</a></p></article>"""
def spot(title,who,year,listen,tid):
    return f"""<article class="track spot" data-id="{tid}" data-title="{html.escape(title)}"><div class="wide"><h4>{title}</h4><p class="who">{who} · {year}</p></div><p class="tip">{listen}</p>
<div class="frame"><button type="button" class="load">▶ Afficher le lecteur Spotify</button></div>
<p class="src"><span class="tag alt">Lecteur officiel</span><a href="https://open.spotify.com/track/{tid}" target="_blank" rel="noopener">ouvrir sur Spotify</a></p></article>"""
TRACKS={}
# identifiant, nom court, début, fin, couleur, lieu, titre, scène, récit, à l'oreille,
# (tempo, complexité, envie de danser), musiciens, morceaux
E=[
('racines','Racines',1880,1900,'#d98a3a','La Nouvelle-Orléans · Congo Square','Avant le jazz, des voix',
 "Un dimanche, sur une place de La Nouvelle-Orléans, des tambours et des chants se répondent.",
 ["Au XIXe siècle, les personnes réduites en esclavage se rassemblent à Congo Square. Des rythmes venus d’Afrique et des Caraïbes y survivent.","Après l’abolition, le blues, les spirituals, les chants de travail et les fanfares se croisent dans un port où l’on parle français, anglais, espagnol. Il ne manque qu’une étincelle."],
 ['Appel et réponse : une voix lance, le groupe répond','Notes « bleues » : légèrement abaissées, expressives'],(2,1,4),['Fanfares','Spirituals','Blues rural'],[]),
('ragtime','Ragtime',1895,1917,'#e8b12c','Sedalia, Missouri','Le temps déchiré',
 "Au Maple Leaf Club, un pianiste fait trébucher la mélodie sans jamais perdre le pas.",
 ["Le ragtime est écrit, précis, et pourtant il balance. La main gauche marche au pas, la droite arrive « à côté » du temps.","En 1899, Scott Joplin publie <em>Maple Leaf Rag</em>. La partition se vend partout : l’Amérique découvre la syncope dans son salon."],
 ['La basse alterne grave et accord, comme une marche','La mélodie tombe entre les temps'],(3,2,4),['Scott Joplin','James Scott','Joseph Lamb'],
 [free('maple','Maple Leaf Rag','Scott Joplin, rouleau de piano',1916,'Gravé par le compositeur sur un rouleau perforé.',t('e/e9','Maple_Leaf_Rag_-_played_by_Scott_Joplin_1916_sample.ogg'))]),
('nouvelle-orleans','Nouvelle-Orléans',1900,1925,'#ff6b3d','La Nouvelle-Orléans → New York','Tout le monde improvise',
 "26 février 1917 : cinq musiciens entrent dans un studio de New York. Le jazz va devenir un disque.",
 ["Dans les bals, les défilés et les enterrements, les orchestres ont appris à broder ensemble. Le cornettiste Buddy Bolden en est la légende : aucun enregistrement de lui n’est connu.","L’Original Dixieland Jass Band, composé de musiciens blancs, grave le premier disque de jazz publié. Les pionniers noirs, comme King Oliver, n’enregistrent que quelques années plus tard."],
 ['Le cornet mène la mélodie','La clarinette tourne autour','Le trombone glisse en dessous'],(4,2,5),['Buddy Bolden','King Oliver','Jelly Roll Morton','Sidney Bechet','Kid Ory'],
 [free('livery','Livery Stable Blues','Original Dixieland Jass Band',1917,'Les instruments imitent des animaux de ferme.',t('1/19','Original_Dixieland_Jass_Band_-_Livery_Stable_Blues_%281917%29_with_hiss_reduction.ogg')),
  free('dipper','Dippermouth Blues',"King Oliver's Creole Jazz Band",1923,'Guettez le solo « wah-wah » de King Oliver. Louis Armstrong est dans l’orchestre.',t('e/e6','Dippermouth_Blues_-_KING_OLIVER%27S_JAZZ_BAND.flac','flac'))]),
('annees-folles','Jazz Age',1920,1930,'#e2467a','Chicago · New York','Le soliste sort du rang',
 "14 janvier 1925 : Bessie Smith chante, un jeune cornettiste lui répond. Il s’appelle Louis Armstrong.",
 ["La Grande Migration emmène des millions d’Afro-Américains vers le Nord, et leur musique avec eux. La radio et le phonographe font le reste.","Armstrong change la règle du jeu : le solo devient une histoire personnelle. Au même moment, Gershwin fait entrer le jazz dans la salle de concert."],
 ['La voix et le cornet dialoguent','Le blues tourne sur douze mesures'],(3,3,4),['Louis Armstrong','Bessie Smith','Fletcher Henderson','Paul Whiteman','George Gershwin'],
 [free('downhearted','Downhearted Blues','Bessie Smith',1923,'Son premier grand succès.',t('2/27','Bessie_Smith_-_Downhearted_Blues_%281923%29.ogg')),
  free('stlouis','St. Louis Blues','Bessie Smith et Louis Armstrong',1925,'La voix appelle, le cornet répond.',t('b/b2','Bessie_Smith_and_Louis_Armstrong_-_The_St._Louis_Blues_%281925%29.mp3','mp3')),
  free('rhapsody','Rhapsody in Blue','George Gershwin, orchestre de Paul Whiteman',1924,'Tout commence par un glissando de clarinette.',t('d/d7','Gershwin_-_Rhapsody_in_Blue_%281924%29.ogg'))]),
('swing','Swing',1930,1945,'#2fb39b','Harlem · Savoy Ballroom','L’Amérique danse',
 "La piste du Savoy tremble. Sur l’estrade, quinze musiciens jouent comme un seul.",
 ["En pleine crise économique, les big bands offrent de l’élan. Les sections de cuivres et d’anches se relancent ; entre deux vagues surgit un soliste.","En 1938, Benny Goodman joue à Carnegie Hall : la musique de danse gagne ses lettres de noblesse."],
 ['La contrebasse marque les quatre temps','Des riffs : de courtes phrases répétées'],(4,3,5),['Duke Ellington','Count Basie','Benny Goodman','Billie Holiday','Ella Fitzgerald','Glenn Miller'],
 [spot('Take the “A” Train','Duke Ellington',1941,'L’indicatif de l’orchestre, composé par Billy Strayhorn.','4PSSl2dWKhnNKFM0hUfMVy')]),
('manouche','Manouche',1934,1953,'#c58b55','Paris','Trois doigts et des cordes',
 "Un guitariste à la main gauche brûlée invente une autre façon de swinguer.",
 ["Django Reinhardt ne peut plus utiliser librement deux doigts depuis l’incendie de sa roulotte en 1928. Il reconstruit entièrement sa technique.","Avec le violoniste Stéphane Grappelli, il forme le Quintette du Hot Club de France : un jazz européen, sans batterie."],
 ['La « pompe » de la guitare rythmique','Le violon et la guitare se passent la parole'],(4,3,4),['Django Reinhardt','Stéphane Grappelli'],
 [spot('Minor Swing','Quintette du Hot Club de France',1937,'Le morceau emblème du style.','0NDjQezJaEC1KX9TfwEfzf')]),
('bebop','Bebop',1940,1955,'#4d86ff','Harlem · Minton’s Playhouse','La révolution de nuit',
 "Après les concerts, de jeunes musiciens se retrouvent et jouent si vite que les curieux renoncent.",
 ["Au Minton’s, on complique les accords et on accélère. Une grève des enregistrements (1942-1944) fait que cette mue se joue en grande partie loin des micros.","Quand le bebop arrive sur disque, le choc est total. Le jazz n’est plus d’abord une musique de danse : il demande qu’on l’écoute."],
 ['Tempo très rapide','Des phrases longues et imprévisibles','La batterie ponctue par surprise'],(5,5,2),['Charlie Parker','Dizzy Gillespie','Thelonious Monk','Bud Powell','Max Roach','Mary Lou Williams'],
 [spot('Ko-Ko','Charlie Parker',1945,'Le manifeste du bebop.','1Urir4jonMpCWC4T1FbemZ')]),
('cool','Cool',1949,1960,'#7cc4e8','New York · côte Ouest','Baisser la voix',
 "Et si l’on jouait moins fort, moins vite, avec plus d’air entre les notes ?",
 ["Autour de Miles Davis et de l’arrangeur Gil Evans, les séances de 1949-1950 (<em>Birth of the Cool</em>) ouvrent une voie plus feutrée.","En Californie puis dans le monde, ce son léger séduit un large public. En 1959, Dave Brubeck fait un tube avec une mesure à cinq temps."],
 ['Sonorités douces, peu de vibrato','Comptez « 1-2-3, 1-2 » sur Take Five'],(2,4,2),['Miles Davis','Chet Baker','Gerry Mulligan','Lennie Tristano','Dave Brubeck'],
 [spot('Take Five','Dave Brubeck Quartet',1959,'Composition du saxophoniste Paul Desmond.','1YQWosTIljIvxAgHWTp7KP')]),
('hard-bop','Hard bop',1953,1965,'#ee6352','New York · label Blue Note','Retour à l’église et au blues',
 "Le piano appelle, les cuivres répondent « amen ».",
 ["Une nouvelle génération garde la virtuosité du bop mais veut un son plus chaud, plus physique : blues et gospel reviennent au premier plan.","Les Jazz Messengers d’Art Blakey deviennent une école où passent des générations de jeunes talents."],
 ['Un rythme appuyé','Des thèmes que l’on peut chanter'],(3,4,4),['Art Blakey','Horace Silver','Clifford Brown','Sonny Rollins','Charles Mingus'],
 [spot('Moanin’','Art Blakey & The Jazz Messengers',1958,'Appel du piano, réponse de l’orchestre.','4Vkk3iD1VrENHJEACNddvt')]),
('bossa','Bossa nova',1958,1968,'#4fc46a','La Havane · Rio · New York','Le jazz prend le soleil',
 "Une voix presque murmurée, une guitare, et le monde découvre Ipanema.",
 ["Le jazz regardait déjà vers le sud : en 1947, Dizzy Gillespie et le percussionniste cubain Chano Pozo avaient marié bebop et rythmes afro-cubains.","À la fin des années 1950 naît au Brésil la bossa nova. Sa rencontre avec le saxophone de Stan Getz en fait un succès planétaire."],
 ['La guitare joue en décalé','Le chant reste intime'],(2,3,4),['Antônio Carlos Jobim','João Gilberto','Stan Getz','Chano Pozo'],
 [spot('The Girl from Ipanema','Stan Getz, João et Astrud Gilberto',1964,'Douceur et balancement.','1mzKd4lul92VCIdehoP8rg')]),
('modal','Modal',1958,1967,'#8c86ff','New York · studio Columbia','Moins d’accords, plus d’espace',
 "Au printemps 1959, Miles Davis arrive en studio avec de simples esquisses.",
 ["Plutôt que de courir après les accords, les musiciens improvisent longuement sur quelques modes. Le temps semble s’étirer.","<em>Kind of Blue</em> devient l’un des albums de jazz les plus vendus. John Coltrane poussera ensuite cette liberté très loin."],
 ['L’introduction piano et contrebasse','Chaque soliste prend son temps'],(2,3,1),['Miles Davis','John Coltrane','Bill Evans'],
 [spot('So What','Miles Davis',1959,'Deux modes seulement.','3Cwhf9hf89L8qIRy0T6GFv')]),
('free','Free',1959,1975,'#ff4d4d','New York · Five Spot','Sans filet',
 "Novembre 1959 : un saxophone en plastique divise le public d’un club new-yorkais.",
 ["Ornette Coleman abandonne les grilles d’accords. Certains crient à l’imposture, d’autres au génie.","Dans l’Amérique de la lutte pour les droits civiques, la liberté musicale prend aussi un sens politique."],
 ['La mélodie ne suit aucune grille','Les souffleurs s’écartent du tempo'],(4,5,1),['Ornette Coleman','Cecil Taylor','Albert Ayler','Sun Ra','John Coltrane'],
 [spot('Lonely Woman','Ornette Coleman',1959,'Une plainte libre sur une rythmique rapide.','23aDP04QX8MAHA99FLaPtN')]),
('fusion','Fusion',1969,1985,'#b866e8','Studios électriques','Le jazz se branche',
 "Claviers électriques, basse qui gronde, bandes magnétiques découpées au montage.",
 ["Avec <em>Bitches Brew</em> (enregistré en 1969), Miles Davis assume le choc du rock et du funk.","Ses anciens partenaires fondent les groupes phares du genre. Herbie Hancock fait danser une nouvelle génération."],
 ['La ligne de basse obsédante','Les couleurs du synthétiseur'],(3,4,4),['Herbie Hancock','Weather Report','Chick Corea','Mahavishnu Orchestra'],
 [spot('Chameleon','Herbie Hancock',1973,'Un classique du jazz-funk.','4Ce66JznW8QbeyTdSzdGwR')]),
('aujourdhui','Aujourd’hui',1980,2026,'#f4ecdc','Londres · Los Angeles · Paris…','L’histoire continue',
 "Chaque 30 avril, l’UNESCO célèbre la Journée internationale du jazz.",
 ["<strong>Années 1980.</strong> Après l’électricité, le retour à l’acoustique : le trompettiste Wynton Marsalis défend l’héritage du swing et du bop. En France, le pianiste Michel Petrucciani s’impose sur la scène internationale.",
  "<strong>Années 1990 et 2000.</strong> Le hip-hop puise dans les disques de jazz, et des musiciens lui répondent. Brad Mehldau, lui, improvise aussi bien sur des standards que sur des chansons rock.",
  "<strong>Depuis 2010.</strong> Robert Glasper rapproche jazz, soul et rap avec <em>Black Radio</em> (2012), Kamasi Washington voit grand avec <em>The Epic</em> (2015), et une jeune scène londonienne mêle jazz, afrobeat et musiques de club.","La meilleure suite de ce récit est peut-être un concert près de chez vous."],
 [],(3,4,3),['Wynton Marsalis','Brad Mehldau','Esperanza Spalding','Robert Glasper','Kamasi Washington','Michel Petrucciani','Ibrahim Maalouf'],[]),
]
def gauge(label,v):
    return f'<div class="g"><span>{label}</span><b role="img" aria-label="{v} sur 5">'+"".join(f'<i class="{"on" if i<v else ""}" style="--d:{i}"></i>' for i in range(5))+'</b></div>'
sections=""
for n,(sid,short,a,b,col,place,title,scene,story,ears,(te,cx,da),names,players) in enumerate(E,1):
    ps=f'<div class="listen"><h3>À écouter</h3>{"".join(players)}</div>' if players else ''
    if sid=='racines':
        ps='''<div class="listen"><h3>Pour se mettre dans l’ambiance</h3><div class="invite"><h4>La naissance du jazz en 6 extraits</h4>
<p>De 1916 à 1925, trois minutes de musique qui s’enchaînent toutes seules pendant votre lecture.</p><button type="button" class="btn main" id="tour">▶ Lancer les extraits</button></div></div>'''
    el=('<h3 class="h">À l’oreille</h3><ul class="ears">'+"".join(f'<li>{e}</li>' for e in ears)+'</ul>') if ears else ''
    sections+=f"""<section id="{sid}" class="era" data-c="{col}" style="--c:{col}"><div class="ghost" aria-hidden="true">{a}</div>
<div class="in"><header class="rv"><p class="place">Chapitre {n} · {place}</p><h2>{title}</h2><p class="scene">{scene}</p></header>
<div class="story rv">{"".join(f"<p>{p}</p>" for p in story)}{el}
<div class="gauges">{gauge('Tempo',te)}{gauge('Complexité',cx)}{gauge('Envie de danser',da)}<small>Repères indicatifs, propres à ce site</small></div>
<ul class="chips">{"".join(f"<li>{x}</li>" for x in names)}</ul></div>
<div class="side rv">{ps}</div></div></section>\n"""
# carte des courants
LINKS=[('racines','ragtime'),('racines','nouvelle-orleans'),('ragtime','nouvelle-orleans'),('nouvelle-orleans','annees-folles'),('annees-folles','swing'),('swing','manouche'),('swing','bebop'),('bebop','cool'),('bebop','hard-bop'),('bebop','bossa'),('cool','modal'),('hard-bop','modal'),('modal','free'),('modal','fusion'),('free','aujourdhui'),('fusion','aujourdhui')]
X=lambda y:20+(y-1880)/(2026-1880)*1060
pos={e[0]:(X(e[2]),X(e[3]),46+i*34,e[4],e[1]) for i,e in enumerate(E)}
m=['<svg viewBox="0 0 1100 530" role="group" aria-label="Carte des courants du jazz de 1880 à 2026">']
for y in range(1880,2021,20):
    m.append(f'<line class="grid" x1="{X(y):.0f}" x2="{X(y):.0f}" y1="24" y2="515"/><text class="yr" x="{X(y):.0f}" y="16">{y}</text>')
for p,c in LINKS:
    a0,a1,ay,_,_=pos[p]; b0,b1,by,col,_=pos[c]
    x=min(max(b0-14,a0+8),a1)
    m.append(f'<path class="link" data-a="{p}" data-b="{c}" pathLength="1" d="M{x:.0f} {ay} C{x:.0f} {by} {x:.0f} {by} {b0:.0f} {by}" stroke="{col}"/>')
for k,(x0,x1,y,col,short) in pos.items():
    right=x1+130<1100
    tx,an=(x1+10,'start') if right else (x0-44,'end')
    m.append(f'<a href="#{k}" data-k="{k}"><rect class="hit" x="{x0-6:.0f}" y="{y-16}" width="{x1-x0+12:.0f}" height="32"/><rect class="b" x="{x0:.0f}" y="{y-8}" width="{x1-x0:.0f}" height="16" rx="8" fill="{col}"/><text x="{tx:.0f}" y="{y+5}" text-anchor="{an}">{short}</text></a>')
m.append('</svg>')
# frise des musiciens
COL={'debuts':'#ff6b3d','swing':'#2fb39b','moderne':'#4d86ff','libre':'#b866e8'}
P=lambda y:(y-1860)/(2030-1860)*100
lives=""
for name,dates,inst,g,txt in people:
    yrs=[int(v) for v in re.findall(r'\d{4}',dates)]
    b0,b1=yrs[0],(yrs[1] if len(yrs)>1 else 2026)
    lives+=f"""<li data-g="{g}" style="--c:{COL[g]}"><button type="button" aria-expanded="false"><span class="n">{name}</span><span class="track-l"><i style="left:{P(b0):.1f}%;width:{P(b1)-P(b0):.1f}%"></i></span></button><p hidden><b>{dates}</b> · {inst}. {txt}</p></li>"""
nav="".join(f'<a href="#{e[0]}">{e[1]}</a>' for e in E)+'<a href="#musiciens">Musiciens</a>'
out=(HERE/'template.html').read_text(encoding='utf-8')
for k,v in {'/*FONTS*/':fonts,'<!--NAV-->':nav,'<!--MAP-->':"".join(m),'<!--ERAS-->':sections,'<!--LIVES-->':lives,'/*TRACKS*/':json.dumps(TRACKS,ensure_ascii=False)}.items():
    out=out.replace(k,v)
(HERE.parent/'index.html').write_text(out, encoding='utf-8')
