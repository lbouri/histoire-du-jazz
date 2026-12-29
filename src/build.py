"""Construit index.html et les pages de musiciens/ à partir des modèles et des contenus.

Usage : python src/build.py
"""
import html, json, pathlib

from musiciens import ALIAS, MUSICIENS, PAR_SLUG
from pochettes import pochette

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
U='https://upload.wikimedia.org/wikipedia/commons/'
C='https://commons.wikimedia.org/wiki/File:'
def t(path,name,ext='ogg'):
    src=[]
    if ext=='mp3': src=[(U+path+'/'+name,'audio/mpeg')]
    else: src=[(U+'transcoded/'+path+'/'+name+'/'+name+'.mp3','audio/mpeg'),(U+path+'/'+name,'audio/'+ext)]
    return src, C+name

def free(key,title,who,year,listen,spec):
    src,page=spec
    TRACKS[key]=dict(title=title,who=f'{who} · {year}',src=[u for u,m in src],page=page)
    return f"""<article class="track" data-k="{key}"><button class="play" type="button" data-play="{key}" aria-label="Écouter {html.escape(title)}"><span></span></button>
<div><h4>{title}</h4><p class="who">{who} · {year}</p></div><p class="tip">{listen}</p>
<p class="src"><span class="tag">Domaine public (É.-U.)</span><a href="{page}" target="_blank" rel="noopener">Wikimedia Commons</a></p></article>"""
def embed(title,who,year,listen,site,src,link):
    return f"""<article class="track spot" data-src="{src}" data-link="{link}" data-site="{site}" data-title="{html.escape(title)}"><div class="wide"><h4>{title}</h4><p class="who">{who} · {year}</p></div><p class="tip">{listen}</p>
<div class="frame"><button type="button" class="load">▶ Afficher le lecteur {site}</button></div>
<p class="src"><span class="tag alt">Lecteur officiel</span><a href="{link}" target="_blank" rel="noopener">ouvrir sur {site}</a></p></article>"""
def spot(title,who,year,listen,tid):
    return embed(title,who,year,listen,'Spotify',f'https://open.spotify.com/embed/track/{tid}?theme=0',f'https://open.spotify.com/track/{tid}')
def deez(title,who,year,listen,tid):
    return embed(title,who,year,listen,'Deezer',f'https://widget.deezer.com/widget/dark/track/{tid}',f'https://www.deezer.com/track/{tid}')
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
('acoustique','Retour acoustique',1980,1995,'#d8b45a','New York · Orange · Paris','Débranchez tout',
 "1980 : un trompettiste de 18 ans rejoint les Jazz Messengers. Il porte un costume, et il joue comme un maître.",
 ["Après dix ans d’électricité, une génération revient au son naturel du piano et de la contrebasse. Wynton Marsalis en est le porte-drapeau : on étudie les anciens, et on place la barre très haut.","En France, un pianiste d’un mètre de haut éblouit tout le monde. Michel Petrucciani joue vite, fort et joyeux, comme si chaque concert était le dernier."],
 ['Aucun instrument branché','Un piano qui chante, avec une main gauche en acier'],(4,4,3),['Wynton Marsalis','Michel Petrucciani','Branford Marsalis','Keith Jarrett','Joshua Redman'],
 [deez('Looking Up','Michel Petrucciani',1989,'La mélodie qui met de bonne humeur en dix secondes.',3124035)]),
('hip-hop','Jazz & rap',1989,2005,'#ff7eb0','New York · Londres','Le sample et le saxophone',
 "Un producteur fouille dans un bac de vieux vinyles Blue Note. Il vient de trouver son prochain tube.",
 ["À la fin des années 1980, les rappeurs découpent les disques de leurs parents. A Tribe Called Quest invite même le contrebassiste Ron Carter en studio.","En 1993, Guru réunit musiciens de jazz et rappeurs sur <em>Jazzmatazz</em>. La même année, Us3 pioche dans les archives de Blue Note et fait danser la planète sur un vieux thème de Herbie Hancock."],
 ['Une boucle de piano répétée','La batterie, plus lourde que dans le jazz'],(3,3,5),['A Tribe Called Quest','Guru','Gang Starr','Us3','Herbie Hancock'],
 [deez('Cantaloop (Flip Fantasia)','Us3',1993,'Le piano vient de « Cantaloupe Island », de Herbie Hancock.',3361453)]),
('voix','Les voix',1993,2026,'#f2a7b8','Stockholm · New York · Paris','Murmurer plutôt que crier',
 "Stockholm, 1995 : une chanteuse pop pousse la porte du jazz, sur la pointe des pieds.",
 ["Dans les années 1990, Cassandra Wilson et Diana Krall ramènent le jazz vocal dans les salons. Puis viennent Lisa Ekdahl, sa voix de verre fin et son trio, et Norah Jones, qui murmure et vend des millions d’albums.","La relève a du caractère : Gregory Porter et son baryton de velours, Melody Gardot, ou la Franco-Américaine Cécile McLorin Salvant, conteuse autant que chanteuse."],
 ['Le souffle fait partie de la musique','Les silences entre les mots'],(1,2,2),['Lisa Ekdahl','Norah Jones','Diana Krall','Cassandra Wilson','Gregory Porter','Melody Gardot','Cécile McLorin Salvant'],
 [deez('When Did You Leave Heaven','Lisa Ekdahl et le Peter Nordahl Trio',1995,'Un standard des années 1930, chanté à l’oreille.',994341),
  deez('Don’t Know Why','Norah Jones',2002,'Trois minutes qui ont changé la vie d’une serveuse new-yorkaise.',3155839)]),
('europe','Europe & électro',1996,2013,'#9fd3d9','Stockholm · Oslo · Paris','L’Europe invente le sien',
 "Un club parisien, en l’an 2000 : une voix tourne en boucle, la cymbale file, plus personne n’est assis.",
 ["Dans le Nord, des musiciens élevés au rock fabriquent un jazz de grands espaces. Les Suédois d’E.S.T. y ajoutent fumée et lumières de concert pop.","En France, St Germain marie house et jazz avec <em>Tourist</em>, Erik Truffaz branche sa trompette sur les machines, et Ibrahim Maalouf relie Beyrouth à Paris."],
 ['Des boucles électroniques sous les solos','Des mélodies simples, presque des refrains'],(3,3,4),['E.S.T.','St Germain','Erik Truffaz','Bugge Wesseltoft','Ibrahim Maalouf','Jan Garbarek'],
 [deez('Dodge the Dodo','Esbjörn Svensson Trio',1999,'Un trio acoustique qui frappe comme un groupe de rock.',520456412),
  deez('Rose rouge','St Germain',2000,'Le jazz passe au club, version française.',35946821),
  deez('True Sorry','Ibrahim Maalouf',2013,'Commence comme une berceuse, finit comme un stade.',71927345)]),
('nouveau-groove','Nouveau groove',2012,2020,'#ffa14d','Los Angeles · Houston · New York','Le jazz retourne dans la rue',
 "2015 : Kendrick Lamar sort un album de rap qui fait date. Dans les crédits, toute une bande de jazzmen.",
 ["Pour cette génération, Coltrane et le hip-hop vivent dans la même playlist. Robert Glasper invite la soul sur <em>Black Radio</em>, Kamasi Washington voit immense avec <em>The Epic</em>.","Les vidéos font le reste. Snarky Puppy filme ses enregistrements au milieu du public, et des millions d’internautes découvrent qu’ils aiment le jazz."],
 ['Une batterie légèrement en retard, exprès','Des morceaux longs, qui prennent leur élan'],(3,4,4),['Robert Glasper','Kamasi Washington','Snarky Puppy','Esperanza Spalding','Thundercat','BADBADNOTGOOD'],
 [deez('Afro Blue','Robert Glasper Experiment, avec Erykah Badu',2012,'Un classique du jazz afro-cubain, version soul.',16483790),
  deez('Lingus','Snarky Puppy',2014,'Patientez jusqu’au solo de clavier.',438434912),
  deez('Truth','Kamasi Washington',2017,'Cinq mélodies empilées, et tout s’éclaire.',407500252)]),
('londres','Londres',2015,2026,'#ffd23e','Londres','Le jazz qui transpire',
 "Une salle sans chaises, dans le sud de Londres. Le saxophone joue, la foule saute.",
 ["Tout part d’un atelier ouvert aux jeunes, Tomorrow’s Warriors. Enfants de familles caribéennes ou africaines, ils apprennent Monk et y versent reggae, afrobeat et grime.","Shabaka Hutchings, Nubya Garcia, puis Ezra Collective : en 2023, le groupe remporte le Mercury Prize, une première pour le jazz."],
 ['La basse dub, énorme','Des cuivres comme à la fanfare'],(4,3,5),['Ezra Collective','Nubya Garcia','Shabaka Hutchings','Moses Boyd','Yussef Dayes','Alfa Mist'],
 [deez('Pace','Nubya Garcia',2020,'Un saxophone qui monte, monte, monte.',1052647952),
  deez('Victory Dance','Ezra Collective',2022,'Essayez de rester immobile.',3125116651)]),
('aujourdhui','Aujourd’hui',2020,2026,'#f4ecdc','Partout','L’histoire continue',
 "Chaque 30 avril, le monde fête la Journée internationale du jazz. Il n’a plus de capitale.",
 ["Une chanteuse du Bronx, Samara Joy, remet les standards à la mode sur TikTok. Tigran Hamasyan mêle le piano aux chants d’Arménie, Nduduzo Makhathini aux rituels d’Afrique du Sud.","Le jazz n’a jamais été un style figé : c’est une façon d’écouter les autres et de répondre. La meilleure suite de ce récit est peut-être un concert près de chez vous."],
 [],(3,4,3),['Samara Joy','Tigran Hamasyan','Nduduzo Makhathini','Immanuel Wilkins','DOMi & JD BECK'],
 [deez('Guess Who I Saw Today','Samara Joy',2022,'Une histoire en trois minutes. Écoutez bien la dernière phrase.',1910065527)]),
]
def lien(nom):
    slug=ALIAS.get(nom)
    return f'<li><a href="musiciens/{slug}.html">{nom}</a></li>' if slug else f'<li>{nom}</li>'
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
<ul class="chips">{"".join(map(lien,names))}</ul></div>
<div class="side rv">{ps}</div></div></section>\n"""
# carte des courants
LINKS=[('racines','ragtime'),('racines','nouvelle-orleans'),('ragtime','nouvelle-orleans'),('nouvelle-orleans','annees-folles'),('annees-folles','swing'),('swing','manouche'),('swing','bebop'),('bebop','cool'),('bebop','hard-bop'),('bebop','bossa'),('cool','modal'),('hard-bop','modal'),('modal','free'),('modal','fusion'),('hard-bop','acoustique'),('fusion','hip-hop'),('acoustique','europe'),('fusion','nouveau-groove'),('hip-hop','nouveau-groove'),('nouveau-groove','londres'),('voix','aujourdhui'),('europe','aujourdhui'),('londres','aujourdhui')]
X=lambda y:20+(y-1880)/(2026-1880)*1060
pos={e[0]:(X(e[2]),X(e[3]),46+i*34,e[4],e[1]) for i,e in enumerate(E)}
H=60+34*len(E)
m=[f'<svg viewBox="0 0 1100 {H}" role="group" aria-label="Carte des courants du jazz de 1880 à 2026">']
for y in range(1880,2021,20):
    m.append(f'<line class="grid" x1="{X(y):.0f}" x2="{X(y):.0f}" y1="24" y2="{H-15}"/><text class="yr" x="{X(y):.0f}" y="16">{y}</text>')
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
COL={'debuts':'#ff6b3d','swing':'#2fb39b','moderne':'#4d86ff','libre':'#b866e8','recent':'#f2a7b8'}
P=lambda y:(y-1860)/(2030-1860)*100
lives=""
for mu in MUSICIENS:
    if mu['groupe']=='groupe': continue
    yrs=[int(v) for v in ''.join(c if c.isdigit() else ' ' for c in mu['dates']).split()]
    b0,b1=yrs[0],(yrs[1] if len(yrs)>1 else 2026)
    lives+=f"""<li data-g="{mu['groupe']}" style="--c:{COL[mu['groupe']]}"><button type="button" aria-expanded="false"><span class="n">{mu['nom']}</span><span class="track-l"><i style="left:{P(b0):.1f}%;width:{P(b1)-P(b0):.1f}%"></i></span></button><p hidden><b>{mu['dates']}</b> · {mu['role']}. {mu['accroche']} <a href="musiciens/{mu['slug']}.html">Lire son histoire →</a></p></li>"""
def carte(mu,base):
    return f"""<li data-g="{mu['groupe']}"><a href="{base}{mu['slug']}.html" style="--c:{mu['couleur']}"><img src="{'../' if not base else ''}assets/pochettes/{mu['slug']}.svg" alt="" width="400" height="400" loading="lazy"><b>{mu['nom']}</b><span>{mu['role']}</span></a></li>"""
mur="".join(carte(mu,'musiciens/') for mu in MUSICIENS)
nav="".join(f'<a href="#{e[0]}">{e[1]}</a>' for e in E)+'<a href="#musiciens">Musiciens</a>'
def remplir(modele,valeurs):
    out=(HERE/modele).read_text(encoding='utf-8')
    for k,v in valeurs.items(): out=out.replace(k,str(v))
    return out
def ecrire(chemin,texte):
    (ROOT/chemin).parent.mkdir(parents=True,exist_ok=True)
    (ROOT/chemin).write_text(texte,encoding='utf-8')
ecrire('index.html',remplir('template.html',{'<!--NAV-->':nav,'<!--MAP-->':"".join(m),'<!--ERAS-->':sections,'<!--MUR-->':mur,'<!--LIVES-->':lives,'/*TRACKS*/':json.dumps(TRACKS,ensure_ascii=False)}))
# une page par musicien ou groupe
CHAP={e[0]:(i,e[1],e[6]) for i,e in enumerate(E,1)}
for i,mu in enumerate(MUSICIENS):
    prev,suiv=MUSICIENS[i-1],MUSICIENS[(i+1)%len(MUSICIENS)]
    titre,annee,did,pourquoi=mu['album']; num,court,_=CHAP[mu['chapitre']]
    ecrire(f"assets/pochettes/{mu['slug']}.svg",pochette(mu))
    ecrire(f"musiciens/{mu['slug']}.html",remplir('musicien.html',{
     '{{nom}}':mu['nom'],'{{slug}}':mu['slug'],'{{couleur}}':mu['couleur'],'{{dates}}':mu['dates'],'{{role}}':mu['role'],'{{accroche}}':mu['accroche'],
     '{{taille}}':'court' if len(mu['nom'])<14 else 'moyen' if len(mu['nom'])<22 else 'long',
     '{{carte}}':"".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k,v in mu['carte']),
     '{{histoire}}':"".join(f"<p>{p}</p>" for p in mu['histoire']),
     '{{anecdotes}}':"".join(f"<li><h3>{a}</h3><p>{b}</p></li>" for a,b in mu['anecdotes']),
     '{{album}}':titre,'{{album_attr}}':html.escape(titre),'{{annee}}':annee,'{{deezer}}':did,'{{pourquoi}}':pourquoi,
     '{{chapitre}}':mu['chapitre'],'{{chapitre_nom}}':f'Chapitre {num} · {court}',
     '{{voisins}}':"".join(carte(PAR_SLUG[v],'') for v in mu['voisins']),
     '{{prev}}':prev['slug'],'{{prev_nom}}':prev['nom'],'{{suiv}}':suiv['slug'],'{{suiv_nom}}':suiv['nom']}))
