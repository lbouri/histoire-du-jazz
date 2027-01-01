"""Construit index.html et les pages de musiciens/ à partir des modèles et des contenus.

Usage : python src/build.py
"""
import hashlib, html, json, pathlib, re, unicodedata
from urllib.parse import quote

from courants import COURANTS
from dates import EXPLICATIONS
from details import DETAILS
from index_recherche import index
from musiciens import ALIAS, MUSICIENS, PAR_SLUG
from pochettes import pochette

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
DISCO = json.loads((HERE / 'discographies.json').read_text(encoding='utf-8'))
ORDRE = ['debuts', 'swing', 'moderne', 'libre', 'recent', 'groupe']
annees = lambda mu: [int(v) for v in re.findall(r'\d{4}', mu['dates'])]
MUSICIENS.sort(key=lambda mu: (ORDRE.index(mu['groupe']), annees(mu)[0]))
cherche = lambda nom, titre: 'https://www.deezer.com/search/' + quote(f'{nom} {titre}')
U='https://upload.wikimedia.org/wikipedia/commons/'
C='https://commons.wikimedia.org/wiki/File:'
def t(path,name,ext='ogg'):
    src=[]
    if ext=='mp3': src=[(U+path+'/'+name,'audio/mpeg')]
    else: src=[(U+'transcoded/'+path+'/'+name+'/'+name+'.mp3','audio/mpeg'),(U+path+'/'+name,'audio/'+ext)]
    return src, C+name

def coeur(k,id_,t,s,u,d,img=''):
    """Bouton favori : type, identifiant, titre, sous-titre, page du site, lien d'écoute, pochette."""
    f=dict(k=k,id=f'{k}:{id_}',t=html.unescape(t),s=html.unescape(s),u=u,d=d,img=img)
    return f'<button type="button" class="coeur" aria-pressed="false" data-fav="{html.escape(json.dumps(f,ensure_ascii=False))}"></button>'
def free(key,title,who,year,listen,spec):
    src,page=spec
    TRACKS[key]=dict(title=title,who=f'{who} · {year}',src=[u for u,m in src],page=page)
    return f"""<article class="track" data-k="{key}"><button class="play" type="button" data-play="{key}" aria-label="Écouter {html.escape(title)}"><span></span></button>
<div><h4>{title}</h4><p class="who">{who} · {year}</p></div><p class="tip">{listen}</p>
<p class="src"><span class="tag">Domaine public (É.-U.)</span><a href="{page}" target="_blank" rel="noopener">Wikimedia Commons</a>{coeur("titre",key,title,f"{who}, {year}","index.html",page)}</p></article>"""
def deez(title,who,year,listen,tid):
    link=f'https://www.deezer.com/track/{tid}'
    return f"""<article class="track spot" data-src="https://widget.deezer.com/widget/dark/track/{tid}" data-link="{link}" data-title="{html.escape(title)}"><div class="wide"><h4>{title}</h4><p class="who">{who} · {year}</p></div><p class="tip">{listen}</p>
<div class="frame"><button type="button" class="load">▶ Afficher le lecteur Deezer</button></div>
<p class="src"><span class="tag alt">Lecteur officiel</span><a href="{link}" target="_blank" rel="noopener">écouter en entier sur Deezer</a>{coeur("titre",tid,title,f"{who}, {year}","index.html",link)}</p></article>"""
TRACKS={}
COURS=''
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
 ['La contrebasse marque les quatre temps','Des riffs : de courtes phrases répétées'],(4,3,5),['Duke Ellington','Count Basie','Benny Goodman','Billie Holiday','Ella Fitzgerald','Coleman Hawkins','Lester Young','Art Tatum','Glenn Miller'],
 [deez('Take the “A” Train','Duke Ellington',1941,'L’indicatif de l’orchestre, composé par Billy Strayhorn.',560721)]),
('manouche','Manouche',1934,1953,'#c58b55','Paris','Trois doigts et des cordes',
 "Un guitariste à la main gauche brûlée invente une autre façon de swinguer.",
 ["Django Reinhardt ne peut plus utiliser librement deux doigts depuis l’incendie de sa roulotte en 1928. Il reconstruit entièrement sa technique.","Avec le violoniste Stéphane Grappelli, il forme le Quintette du Hot Club de France : un jazz européen, sans batterie."],
 ['La « pompe » de la guitare rythmique','Le violon et la guitare se passent la parole'],(4,3,4),['Django Reinhardt','Stéphane Grappelli'],
 [deez('Minor Swing','Quintette du Hot Club de France',1937,'Le morceau emblème du style.',3132308)]),
('bebop','Bebop',1940,1955,'#4d86ff','Harlem · Minton’s Playhouse','La révolution de nuit',
 "Après les concerts, de jeunes musiciens se retrouvent et jouent si vite que les curieux renoncent.",
 ["Au Minton’s, on complique les accords et on accélère. Une grève des enregistrements (1942-1944) fait que cette mue se joue en grande partie loin des micros.","Quand le bebop arrive sur disque, le choc est total. Le jazz n’est plus d’abord une musique de danse : il demande qu’on l’écoute."],
 ['Tempo très rapide','Des phrases longues et imprévisibles','La batterie ponctue par surprise'],(5,5,2),['Charlie Parker','Dizzy Gillespie','Thelonious Monk','Bud Powell','Max Roach','Mary Lou Williams','Sarah Vaughan'],
 [deez('Ko-Ko','Charlie Parker',1945,'Le manifeste du bebop.',1928598767)]),
('cool','Cool',1949,1960,'#7cc4e8','New York · côte Ouest','Baisser la voix',
 "Et si l’on jouait moins fort, moins vite, avec plus d’air entre les notes ?",
 ["Autour de Miles Davis et de l’arrangeur Gil Evans, les séances de 1949-1950 (<em>Birth of the Cool</em>) ouvrent une voie plus feutrée.","En Californie puis dans le monde, ce son léger séduit un large public. En 1959, Dave Brubeck fait un tube avec une mesure à cinq temps."],
 ['Sonorités douces, peu de vibrato','Comptez « 1-2-3, 1-2 » sur Take Five'],(2,4,2),['Miles Davis','Chet Baker','Gerry Mulligan','Lennie Tristano','Dave Brubeck'],
 [deez('Take Five','Dave Brubeck Quartet',1959,'Composition du saxophoniste Paul Desmond.',3571289)]),
('hard-bop','Hard bop',1953,1965,'#ee6352','New York · label Blue Note','Retour à l’église et au blues',
 "Le piano appelle, les cuivres répondent « amen ».",
 ["Une nouvelle génération garde la virtuosité du bop mais veut un son plus chaud, plus physique : blues et gospel reviennent au premier plan.","Les Jazz Messengers d’Art Blakey deviennent une école où passent des générations de jeunes talents."],
 ['Un rythme appuyé','Des thèmes que l’on peut chanter'],(3,4,4),['Art Blakey','Horace Silver','Clifford Brown','Sonny Rollins','Charles Mingus','Cannonball Adderley','Wes Montgomery','Oscar Peterson'],
 [deez('Moanin’','Art Blakey & The Jazz Messengers',1958,'Appel du piano, réponse de l’orchestre.',3105360)]),
('bossa','Bossa nova',1958,1968,'#4fc46a','La Havane · Rio · New York','Le jazz prend le soleil',
 "Une voix presque murmurée, une guitare, et le monde découvre Ipanema.",
 ["Le jazz regardait déjà vers le sud : en 1947, Dizzy Gillespie et le percussionniste cubain Chano Pozo avaient marié bebop et rythmes afro-cubains.","À la fin des années 1950 naît au Brésil la bossa nova. Sa rencontre avec le saxophone de Stan Getz en fait un succès planétaire."],
 ['La guitare joue en décalé','Le chant reste intime'],(2,3,4),['Antônio Carlos Jobim','João Gilberto','Stan Getz','Chano Pozo'],
 [deez('The Girl from Ipanema','Stan Getz, João et Astrud Gilberto',1964,'Douceur et balancement.',1133394242)]),
('modal','Modal',1958,1967,'#8c86ff','New York · studio Columbia','Moins d’accords, plus d’espace',
 "Au printemps 1959, Miles Davis arrive en studio avec de simples esquisses.",
 ["Plutôt que de courir après les accords, les musiciens improvisent longuement sur quelques modes. Le temps semble s’étirer.","<em>Kind of Blue</em> devient l’un des albums de jazz les plus vendus. John Coltrane poussera ensuite cette liberté très loin."],
 ['L’introduction piano et contrebasse','Chaque soliste prend son temps'],(2,3,1),['Miles Davis','John Coltrane','Bill Evans','Wayne Shorter'],
 [deez('So What','Miles Davis',1959,'Deux modes seulement.',2711778)]),
('free','Free',1959,1975,'#ff4d4d','New York · Five Spot','Sans filet',
 "Novembre 1959 : un saxophone en plastique divise le public d’un club new-yorkais.",
 ["Ornette Coleman abandonne les grilles d’accords. Certains crient à l’imposture, d’autres au génie.","Dans l’Amérique de la lutte pour les droits civiques, la liberté musicale prend aussi un sens politique."],
 ['La mélodie ne suit aucune grille','Les souffleurs s’écartent du tempo'],(4,5,1),['Ornette Coleman','Cecil Taylor','Albert Ayler','Sun Ra','John Coltrane'],
 [deez('Lonely Woman','Ornette Coleman',1959,'Une plainte libre sur une rythmique rapide.',671852)]),
('fusion','Fusion',1969,1985,'#b866e8','Studios électriques','Le jazz se branche',
 "Claviers électriques, basse qui gronde, bandes magnétiques découpées au montage.",
 ["Avec <em>Bitches Brew</em> (enregistré en 1969), Miles Davis assume le choc du rock et du funk.","Ses anciens partenaires fondent les groupes phares du genre. Herbie Hancock fait danser une nouvelle génération."],
 ['La ligne de basse obsédante','Les couleurs du synthétiseur'],(3,4,4),['Herbie Hancock','Weather Report','Chick Corea','Mahavishnu Orchestra','Pat Metheny','Wayne Shorter'],
 [deez('Chameleon','Herbie Hancock',1973,'Un classique du jazz-funk.',1015296)]),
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
MU_COURANTS={mu['slug']:[mu['chapitre']] for mu in MUSICIENS}
for e in E:
    for nom in e[11]:
        if ALIAS.get(nom) and e[0] not in MU_COURANTS[ALIAS[nom]]: MU_COURANTS[ALIAS[nom]].append(e[0])
NUM={e[0]:i for i,e in enumerate(E)}
for v in MU_COURANTS.values(): v.sort(key=NUM.get)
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
<ul class="chips">{"".join(map(lien,names))}</ul>
<a class="plus-loin" href="courants/{sid}.html">Tout sur ce courant →</a></div>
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
def carte(mu,vers,racine=''):
    return f"""<li data-g="{mu['groupe']}" data-k="{' '.join(MU_COURANTS[mu['slug']])}"><a href="{vers}{mu['slug']}.html" style="--c:{mu['couleur']}"><img src="{racine}assets/pochettes/{mu['slug']}.svg" alt="" width="400" height="400" loading="lazy"><b>{mu['nom']}</b><span>{mu['role']}</span></a></li>"""
mur="".join(carte(mu,'musiciens/') for mu in MUSICIENS)
presents={k for v in MU_COURANTS.values() for k in v}
filtres="".join(f'<button type="button" data-f="{e[0]}" aria-pressed="false" style="--c:{e[4]}">{e[1]}</button>' for e in E if e[0] in presents)
nav="".join(f'<a href="#{e[0]}">{e[1]}</a>' for e in E)+'<a href="#musiciens">Musiciens</a>'
def remplir(modele,valeurs):
    out=(HERE/modele).read_text(encoding='utf-8')
    for k,v in valeurs.items(): out=out.replace(k,str(v))
    return out
def versions(): return {p.name:hashlib.sha256(p.read_bytes()).hexdigest()[:8] for p in (ROOT/'assets').iterdir() if p.suffix in ('.css','.js')}
TETE="""<link rel="manifest" href="{r}manifest.webmanifest">
<link rel="apple-touch-icon" href="{r}assets/icone-180.png">
<meta name="theme-color" content="#0e0d0c">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Jazz">
"""
def ecrire(chemin,texte):
    # une page neuve ne doit jamais utiliser un ancien style gardé en mémoire
    if chemin.endswith('.html'): texte=re.sub(r'(assets/)([\w-]+\.(?:css|js))"',lambda m:f'{m[1]}{m[2]}?v={VERSIONS[m[2]]}"',texte)
    if chemin.endswith('.html'): texte=re.sub(r'<link rel="icon" href="((?:\.\./)?)assets/logo',lambda m:TETE.format(r=m[1])+m[0],texte,count=1)
    (ROOT/chemin).parent.mkdir(parents=True,exist_ok=True)
    (ROOT/chemin).write_text(texte,encoding='utf-8')
# largeur des lettres du titre (en em) : la taille s'adapte au mot le plus long, qui n'est jamais coupé
LARGEURS={c:w for w,cs in {0.35: '.', 0.4: 'ijl', 0.45: '()t', 0.5: 'If', 0.55: 'rsz', 0.6: 'cevé', 0.65: 'JSabgoxyôö', 0.7: 'EFLdhknpu', 0.75: 'CTY', 0.8: 'ABGNPV', 0.85: 'DOQR', 0.9: 'Kw', 0.95: 'H', 1.0: 'M', 1.05: '&m', 1.15: 'W'}.items() for c in cs}
def mot(nom): return round(max(sum(LARGEURS.get(c,.9) for c in m) for m in nom.split()),2)
# une page par musicien ou groupe
CHAP={e[0]:(i,e[1],e[6]) for i,e in enumerate(E,1)}
def cle(t):
    t=unicodedata.normalize('NFKD',re.sub(r'\(.*?\)','',t)).encode('ascii','ignore').decode().lower()
    return re.sub(r'^the','',re.sub(r'[^a-z0-9]','',t))
RECUEIL=re.compile(r'essential|best of|the best|greatest|\bhits\b|collection|remaster|complete|classics|anthology|vol(\.|ume) ?\d\d|\blive\b',re.I)
def discographie(mu):
    """Albums du plus ancien au plus récent, avec l'album phare marqué (p)."""
    titre,annee,did,_=mu['album']
    vus,liste={},[]
    source=[a for a in DISCO.get(mu['nom'],{}).get('albums',[]) if not RECUEIL.search(a['t'])]
    # après la mort d'un musicien, ce sont surtout des compilations
    if len(annees(mu))>1:
        anthumes=[a for a in source if a['a']<=annees(mu)[1]+5]
        if len(anthumes)>=4: source=anthumes
    for a in source:
        if cle(a['t']) in vus: continue
        vus[cle(a['t'])]=1; liste.append(dict(a))
    phare=next((a for a in liste if (did and a.get('d')==did) or cle(a['t'])==cle(titre)),None)
    if phare is None:
        phare={'t':titre,'a':annee}; liste.append(phare)
    phare.update(t=titre,a=annee,p=1)
    if did: phare['d']=did
    return sorted(liste,key=lambda a:a['a'])
(ROOT/'assets/recherche.js').write_text(index(E,MUSICIENS,discographie,ALIAS,MU_COURANTS),encoding='utf-8')
VERSIONS=versions()
for i,mu in enumerate(MUSICIENS):
    prev,suiv=MUSICIENS[i-1],MUSICIENS[(i+1)%len(MUSICIENS)]
    titre,annee,did,pourquoi=mu['album']; num,court,_=CHAP[mu['chapitre']]
    artiste,suite,reperes,encore=DETAILS[mu['slug']]
    disco=discographie(mu)
    ecrire(f"assets/pochettes/{mu['slug']}.svg",pochette(mu))
    ecrire(f"musiciens/{mu['slug']}.html",remplir('musicien.html',{
     '{{nom}}':mu['nom'],'{{slug}}':mu['slug'],'{{couleur}}':mu['couleur'],'{{dates}}':mu['dates'],'{{role}}':mu['role'],'{{accroche}}':mu['accroche'],
     '{{mot}}':mot(mu['nom']),'{{taille}}':'court' if len(mu['nom'])<14 else 'moyen' if len(mu['nom'])<22 else 'long',
     '{{carte}}':"".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k,v in mu['carte']),
     '{{histoire}}':"".join(f"<p>{p}</p>" for p in mu['histoire']),
     '{{anecdotes}}':"".join(f"<li><h3>{a}</h3><p>{b}</p></li>" for a,b in mu['anecdotes']),
     '{{album}}':titre,'{{album_attr}}':html.escape(titre),'{{annee}}':annee,'{{lien_album}}':f'https://www.deezer.com/album/{did}' if did else html.escape(cherche(mu['nom'],titre)),'{{pourquoi}}':pourquoi,
     '{{lien_artiste}}':f'<a class="btn vide" href="https://www.deezer.com/artist/{artiste}" target="_blank" rel="noopener">Sa page sur Deezer</a>' if artiste else '',
     '{{onglets}}':'<div class="onglets" role="group" aria-label="Choix du lecteur">'+(f'<button type="button" id="o-album" aria-pressed="true" data-src="https://widget.deezer.com/widget/dark/album/{did}" data-link="https://www.deezer.com/album/{did}">L’album phare</button>' if did else '')+(f'<button type="button" aria-pressed="false" data-src="https://widget.deezer.com/widget/dark/artist/{artiste}/top_tracks" data-link="https://www.deezer.com/artist/{artiste}">{"Leurs" if mu["groupe"]=="groupe" else "Ses"} titres les plus connus</button>' if artiste else '')+'</div>',
     '{{nb}}':len(disco),'{{disco}}':json.dumps(disco,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'),
     '{{coeur}}':coeur('artiste',mu['slug'],mu['nom'],f"{mu['role']}, {mu['dates']}",f"musiciens/{mu['slug']}.html",f'https://www.deezer.com/artist/{artiste}' if artiste else cherche(mu['nom'],''),mu['slug']),
     '{{courants}}':"".join(f'<a href="../courants/{k}.html" style="--k:{E[NUM[k]][4]}">{E[NUM[k]][1]}</a>' for k in MU_COURANTS[mu['slug']]),'{{suite}}':suite,
     '{{reperes}}':"".join(f"<li><b>{a}</b><div><h3>{b}</h3><p>{x}</p></div></li>" for (a,b),x in zip(reperes,EXPLICATIONS[mu['slug']])),
     '{{encore}}':"".join(f"<li><h3>{a}</h3><p>{b}</p></li>" for a,b in encore),
     '{{chapitre}}':mu['chapitre'],'{{chapitre_nom}}':f'Chapitre {num} · {court}',
     '{{voisins}}':"".join(carte(PAR_SLUG[v],'','../') for v in mu['voisins']),
     '{{prev}}':prev['slug'],'{{prev_nom}}':prev['nom'],'{{suiv}}':suiv['slug'],'{{suiv_nom}}':suiv['nom']}))
ecrire('favoris.html',remplir('favoris.html',{'<!--NB-->':len(MUSICIENS)}))
# une page par courant
def lecteur(p):
    """Même carte que sur l'accueil, avec un lecteur simple pour les enregistrements libres."""
    k=re.search(r'data-play="(\w+)"',p)
    if not k: return p
    sources="".join(f'<source src="{u}">' for u in TRACKS[k[1]]['src'])
    p=re.sub(r'<button class="play".*?</button>\n?','',p,flags=re.S)
    return p.replace('<p class="src">',f'<audio controls preload="none">{sources}</audio><p class="src">',1)
for i,e in enumerate(E):
    sid,short,a,b,col,place,title,scene,story,ears,(te,cx,da),names,players=e
    contexte,reperes,dates,disques,anecdotes=COURANTS[sid]
    prev,suiv=E[i-1],E[(i+1)%len(E)]
    noms=[mu for mu in MUSICIENS if sid in MU_COURANTS[mu['slug']]]
    autres=[n for n in names if n not in ALIAS]
    vers=lambda ids: "".join(f'<a href="{k}.html" style="--k:{E[NUM[k]][4]}">{E[NUM[k]][1]}</a>' for k in ids)
    avant,apres=vers([p for p,c in LINKS if c==sid]),vers([c for p,c in LINKS if p==sid])
    ecrire(f'courants/{sid}.html',remplir('courant.html',{
     '{{id}}':sid,'{{nom}}':short,'{{couleur}}':col,'{{debut}}':a,'{{periode}}':f"{a} – {'aujourd’hui' if b==2026 else b}",'{{lieu}}':place,'{{titre}}':title,'{{scene}}':scene,'{{num}}':i+1,
     '{{contexte}}':"".join(f"<p>{p}</p>" for p in contexte),
     '{{reperes}}':"".join(f"<li><h3>{x}</h3><p>{y}</p></li>" for x,y in reperes),
     '{{jauges}}':gauge('Tempo',te)+gauge('Complexité',cx)+gauge('Envie de danser',da),
     '{{dates}}':"".join(f"<li><b>{y}</b><div><h3>{x}</h3><p>{z}</p></div></li>" for y,x,z in dates),
     '{{ecoute}}':'<section class="morceaux" id="ecoute"><h2>À écouter</h2><div>'+"".join(map(lecteur,players))+'</div></section>' if players else '',
     '{{noms}}':(f'<section class="suite noms"><h2>Les grands noms</h2><ul>{"".join(carte(mu,"../musiciens/","../") for mu in noms)}</ul>' if noms else '<section class="suite noms"><h2>Les grands noms</h2>')+(f'<p class="note">Et aussi : {", ".join(autres)}.</p>' if autres else '')+'</section>',
     '{{disques}}':"".join(f"""<li><b>{t}</b><span>{q}, {y}</span><p>{w}</p>{f'<a href="../musiciens/{m}.html">Voir la page →</a>' if m else f'<a href="{html.escape(cherche(q,t))}" target="_blank" rel="noopener">Chercher sur Deezer ↗</a>'}</li>""" for t,q,y,w,m in disques),
     '{{anecdotes}}':"".join(f"<li><h3>{x}</h3><p>{y}</p></li>" for x,y in anecdotes),
     '{{filiation}}':(f'<p><span>D’où ça vient</span>{avant}</p>' if avant else '')+(f'<p><span>Où ça mène</span>{apres}</p>' if apres else ''),
     '{{prev}}':prev[0],'{{prev_nom}}':prev[1],'{{suiv}}':suiv[0],'{{suiv_nom}}':suiv[1]}))
# d'autres enregistrements d'époque, joués par le lecteur d'accueil
for k,titre,qui,an,ou in (
 ('downhome','Down Home Rag','Wilbur Sweatman',1913,t('6/65','Wilbur_C._Sweatman_-_Down_Home_Rag_%281913%29.ogg')),
 ('memphis','The Memphis Blues','Victor Military Band',1914,t('9/9f','Victor_Military_Band-The_Memphis_Blues.ogg')),
 ('onestep','Dixie Jass Band One-Step','Original Dixieland Jass Band',1917,t('0/00','OriginalDixielandJassBand_DixieJassBandOneStep1917.ogg')),
 ('tigerrag','Tiger Rag','Original Dixieland Jazz Band',1918,t('e/ea','Tiger_Rag_ODJB.ogg')),
 ('ringtail','Ringtail Blues','Wilbur Sweatman’s Jazz Band',1918,t('7/7f','RINGTAIL_BLUES_by_Wilbur_Sweatman%27s_Jazz_Band_1918.mp3','mp3')),
 ('jazzme','Jazz Me Blues','Original Dixieland Jazz Band',1921,t('6/62','OriginalDixielandJassBand-JazzMeBlues.ogg')),
 ('krooked','Krooked Blues','King Oliver’s Creole Jazz Band',1923,t('c/c6','King_Oliver%27s_Creole_Jazz_Band--_%22Krooked_Blues%22_%281923%29.ogg')),
 ('31st','31st Street Blues','Fletcher Henderson',1923,t('6/6f','31st_Street_Blues_-_Henderson%27s_Club_Alabam%27_Orchestra_%281923%29.mp3','mp3')),
 ('riverboat','Riverboat Shuffle','Bix Beiderbecke et les Wolverines',1924,t('3/31','Riverboat_Shuffle_-_Bix_Beiderbecke_%26_Wolverine_Orchestra_%281924%29.ogg')),
 ('rainy','Rainy Weather Blues','Bessie Smith',1924,t('3/36','Rainy_weather_blues-Columbia_14037-D-Bessie_Smith.mp3','mp3')),
): free(k,titre,qui,an,'',ou)
RADIO=''.join(f'<li><a href="{html.escape(x["page"])}" target="_blank" rel="noopener">{x["title"]} <span>{x["who"]}</span></a></li>' for x in sorted(TRACKS.values(),key=lambda x:x['who'][-4:]))
ecrire('index.html',remplir('template.html',{'<!--NAV-->':nav,'<!--MAP-->':"".join(m),'<!--ERAS-->':sections,'<!--MUR-->':mur,'<!--FILTRES-->':filtres,'<!--NB_RADIO-->':str(len(TRACKS)),'<!--RADIO-->':RADIO,'<!--PLAN-->':''.join(f'<li><a href="#{e[0]}" style="--c:{e[4]}"><b>{e[1]}</b><small>{e[2]}</small></a></li>' for e in E),'<!--NB-->':len(MUSICIENS),'<!--LIVES-->':lives,'/*TRACKS*/':json.dumps(TRACKS,ensure_ascii=False)}))
# le studio : les sons portent leur empreinte, pour ne jamais mélanger deux versions
SONS=json.loads((HERE/'sons.json').read_text())
def debut(nom): return {'u':f'assets/sons/{nom}.mp3?v='+hashlib.sha256((ROOT/f'assets/sons/{nom}.mp3').read_bytes()).hexdigest()[:8],'d':SONS[nom]['d'],'p':SONS[nom]['p']}
ecrire('studio.html',remplir('studio.html',{'{{SONS}}':json.dumps({n:debut(n) for n in SONS},separators=(',',':'))}))
# application : fiche d'identité et copie pour le hors connexion
ecrire('manifest.webmanifest',json.dumps({
 'name':'Jazz, un siècle de liberté','short_name':'Jazz','description':'L’histoire du jazz à lire et à écouter.','lang':'fr','id':'./','start_url':'./','scope':'./',
 'display':'standalone','background_color':'#0e0d0c','theme_color':'#0e0d0c','categories':['music','education'],
 'icons':[{'src':'assets/icone-192.png','sizes':'192x192','type':'image/png'},{'src':'assets/icone-512.png','sizes':'512x512','type':'image/png'},{'src':'assets/icone-pleine-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}],
 'shortcuts':[{'name':n,'url':u,'icons':[{'src':'assets/icone-192.png','sizes':'192x192'}]} for n,u in (('Composer','studio.html'),('Rechercher','./#chercher'),('Surprends-moi','./#surprise'),('Mes favoris','favoris.html'))]},ensure_ascii=False,indent=1)+'\n')
BASE=['index.html','favoris.html','studio.html']+[f'assets/{n}?v={v}' for n,v in sorted(VERSIONS.items()) if n!='polices.css']+['assets/polices/polices.css','assets/logo.svg','assets/icone-192.png']+[f'assets/polices/{p.name}' for p in sorted((ROOT/'assets/polices').glob('*.woff2'))]
empreinte=hashlib.sha256(b''.join((ROOT/b.split('?')[0]).read_bytes() for b in BASE)).hexdigest()[:10]
ecrire('sw.js',remplir('sw.js',{'/*VERSION*/':empreinte,'/*BASE*/[]':json.dumps(BASE)}))
