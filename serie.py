import functools,http.server,threading,time,sys,multiprocessing as mp
NOM=sys.argv[1]
BOT='''async([air,ins,t])=>{const l=Studio.lumieres;Object.assign(l.reglage,{ins,simple:true,vitesse:1});await l.commencer(air,{attend:true});l.jeu.m.tempo=t;const r=()=>{const j=l.jeu;if(!j||j.fini)return;const x=j.cibles.find(c=>!c.etat);if(x&&x.a<=j.tp+1e-6){l.frapper(x.p);const b=j.lieux.get(x.p).b;b.classList.add('on');setTimeout(()=>b.classList.remove('on'),90)}requestAnimationFrame(r)};r()}'''
def tour(num,q):
    from playwright.sync_api import sync_playwright
    h=functools.partial(type('H',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory='.')
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),h);threading.Thread(target=s.serve_forever,daemon=True).start()
    u=f'http://127.0.0.1:{s.server_port}/studio.html';ok=ko=0;d=time.time();err=''
    with sync_playwright() as p:
        while time.time()-d<300:
            b=p.webkit.launch();c=b.new_context(viewport={'width':390,'height':664},has_touch=True);g=c.new_page();mort=[];g.on('crash',lambda *a:mort.append(1))
            try:
                g.goto(u);g.wait_for_function("SonStudio.banques.piano",timeout=20000)
                if NOM in('partition','groupe','facile'):
                    if NOM=='facile': g.click('#b-debute');g.click("#idees button:has-text('Swing')")
                    else:
                        g.click('#b-morceaux');g.click("#idees button:has-text('Swing')")
                        if NOM=='groupe':g.click('[data-groupe]')
                        g.click('#lire')
                    g.wait_for_timeout(14000)
                else:
                    g.evaluate(BOT,['saints',NOM,500])
                    for _ in range(60):
                        g.wait_for_timeout(500)
                        if mort or g.evaluate("!document.querySelector('.fin-lum').hidden"):break
                ok+=not mort
            except Exception as e:err=str(e).split('\n')[0][:90]
            ko+=bool(mort)
            try:b.close()
            except Exception:pass
    q.put((ok,ko,err))
if __name__=='__main__':
    q=mp.Queue();l=[mp.Process(target=tour,args=(n,q)) for n in range(4)]
    for x in l:x.start()
    r=[q.get() for _ in l]
    print('  MES',NOM,'ok',sum(a[0] for a in r),'plantages',sum(a[1] for a in r),[a[2] for a in r if a[2]][:1],flush=True)
