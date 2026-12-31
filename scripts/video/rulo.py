# La voz de Rulo, la música y los sonidos de rulo.html: .video/rulo.wav
# La voz es la de voz.py, si está en scripts/video/voz/; si no, un balbuceo con las vocales de lo que dice.
# Lee el guion de rulo.json. Deja en .video/rulo.json cuándo va cada línea y cuánto abre la boca en cada cuadro.
import re,subprocess
from sonidos import *
G=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rulo.json')))
D={};t0=0
def leer(f):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,'<i2')/32768
    n=SR//50;e=np.sqrt(np.convolve(a*a,np.ones(n)/n,'same'));on=np.where(e>e.max()*.05)[0];a=a[max(0,on[0]-n):on[-1]+3*n]
    return a/np.sqrt((a[np.abs(a)>.02]**2).mean())*.2 # todas las líneas, al mismo volumen
ANTES=.22 # lo que tarda en hablar al empezar una escena
for g in G:
    f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'voz',g['esc']+'.mp3')
    if not g.get('calla') and os.path.exists(f):
        g['v']=leer(f);g['d']=len(g['v'])/SR;g['dura']=max(g['dura'],np.ceil((ANTES+g['d']+.25+(1 if g['esc']=='pasto' else 0))*2)/2)
for g in G: g['a']=t0;D[g['esc']]=t0;t0+=g['dura']
TOTAL=t0;boca=np.zeros(int(TOTAL*30)+1)
# --- la voz: pulsos con los formantes de cada vocal, aguda y saltarina
FORM={'a':(850,1500),'e':(520,2150),'i':(340,2700),'o':(520,980),'u':(360,830)}
def silaba(v,f0,f1,d,tiembla=0):
    x=T(d);f=f0*(f1/f0)**(x/d)*(1+.018*np.sin(2*pi*7*x));ph=np.cumsum(f)/SR
    s=2*(ph%1)-1;F=np.fft.rfft(s);q=np.fft.rfftfreq(len(s),1/SR);a,b=FORM[v]
    s=np.fft.irfft(F*(np.exp(-((q-a)/170)**2)+.6*np.exp(-((q-b)/260)**2)+.16*np.exp(-((q-3300)/500)**2)+.12*np.exp(-((q-f0)/120)**2)),len(s))
    s/=np.abs(s).max()+1e-9
    if tiembla: s*=.55+.45*np.sin(2*pi*tiembla*x)
    return s*np.minimum(1,x/.012)*np.minimum(1,(d-x)/.035)
PASO=.135
def habla(a,texto):
    # Cada línea del globo es una frase: sube si pregunta y baja si termina.
    n=0;t=a+.18
    for linea in texto.split('|'):
        vs=[m.group(0)[0] for m in re.finditer('[aeiou]+',linea.lower().translate(str.maketrans('áéíóúy','aeioui')))]
        for i,v in enumerate(vs):
            fin=i==len(vs)-1;f=345*2**((rng.integers(-3,4)+(5 if fin and '?' in linea else 3 if '!' in linea else -3 if fin else 0))/12)
            d=PASO*(1.7 if fin else .92);put(silaba(v,f,f*(1.22 if fin and '?' in linea else .93),d),t,.21,0,.06)
            put(soplo(.03,2500,7000),t-.012,.12)
            k0=int(t*30);k1=max(k0+1,round((t+d*.62)*30));boca[k0:k1]=np.maximum(boca[k0:k1],{'a':1,'o':.9,'e':.75,'u':.6,'i':.55}[v]);boca[k1:k1+1]=0
            t+=PASO*(1.9 if fin else 1)
    return t
for g in G:
    if g.get('calla'): continue
    if 'v' not in g: g['d']=habla(g['a'],g['texto'])-g['a']-ANTES;continue
    # la boca sigue el volumen de la voz
    n=SR//30;e=np.array([np.sqrt((g['v'][i:i+n]**2).mean()) for i in range(0,len(g['v'])-n,n)]);k=round((g['a']+ANTES)*30);boca[k:k+len(e)]=np.where(e>.05,np.clip(.35+e/.32,.4,1),0)
COME=max(1.75,next(g['d'] for g in G if g['esc']=='pasto')+ANTES) # cuándo mastica
json.dump({'total':float(TOTAL),'desde':[float(g['a']) for g in G],'dura':[round(g.get('d',0),2) for g in G],'come':COME,'boca':[round(float(b),2) for b in boca]},open('rulo.json','w'))
# --- la música: cuica y pizzicato, a media voz para dejarlo hablar
B0,B1=D['hola'],D['verso'];AC=['C','Am','F','G','C','Em','F','G'];i=0;a=B0
while a<TOTAL-1.6:
    verso=D['verso']<=a+.01<D['sigueme'];c=AC[i%8];i+=1
    fin=min(a+2,D['verso'] if a<D['verso'] else D['sigueme'] if a<D['sigueme'] else TOTAL-1.5)
    en=lambda o:a+o<fin-.01
    if verso:
        for k in range(8):
            if en(k*.25): put(caja(CH[c][[0,2,3,2,1,2,3,2][k]]+12),a+k*.25,.12,.15*(-1)**k,.6)
        put(bajo(BA[c],1.5),a,.15)
        for n in CH[c][:3]: x=T(2);put(np.sin(2*pi*hz(n)*x)*np.sin(pi*x/2)**.7,a,.045,0,.4)
    else:
        lleno=a>=D['juego'] and a<D['noyo'] or a>=D['sigueme']
        for o,u in ((.25,1),(.75,1),(1.25,1),(1.75,1)):
            if en(o): rasgueo(c,a+o,.13,u)
        for o,n in ((0,0),(.5,7),(1,0),(1.5,7)):
            if en(o): b=BA[c]+n;put(bajo(b if b<50 else b-12,.3),a+o,.19)
        for k in range(4):
            if en(k*.5):
                if k%2==0 or lleno: put(KICK,a+k*.5,.32 if k%2==0 else .2)
                if k%2: put(CLAP,a+k*.5,.32 if lleno else .16,.1,.2)
        for k in range(8):
            if en(k*.25): put(shk(),a+k*.25,.11 if k%2 else .06,.35)
        if lleno:
            for k,m in enumerate({'C':(76,None,79,None),'Am':(76,None,72,None),'F':(77,None,81,None),'G':(74,None,79,None),'Em':(76,None,71,None)}[c]*2):
                if m and en(k*.25): put(marimba(m),a+k*.25,.17,.3,.35)
    a=fin
rasgueo('C',TOTAL-1.5,.26);put(bajo(36,1.4),TOTAL-1.5,.4);put(KICK,TOTAL-1.5,.6)
for k,m in enumerate((72,76,79,84,88)): put(caja(m),TOTAL-1.5+k*.07,.15,.1*k-.2,.5)
# --- sonidos
for a in (.12,.32): put(fil(rng.normal(0,1,2400)*np.exp(-np.arange(2400)/500),700),a,1.1,.1,.1) # toca la cámara
for e in ('hola','admin','oveja','pasto','sigue','app','noyo','verso','sigueme','fin'): put(soplo(.4,300,4500),D[e]-.05,.24,0,.15)
put(pop(260,1100,.18),D['hola']+.1,.3)
for k,m in enumerate((79,84,88)): put(marimba(m),D['admin']+.35+k*.08,.26,.2,.4)
for k in range(5): put(pasa(rng.normal(0,1,2600)*np.exp(-np.arange(2600)/520),2600),D['pasto']+COME+k*.24,.12,.1) # mastica
for k in range(4): put(pop(330,820,.15),D['sigue']+.25+k*.5,.2,-.3+.2*k,.15)
put(clic(),D['novedades']+.9,.45);put(pop(700,950,.07),D['novedades']+.9,.22)
for k,m in enumerate((79,83,88)): put(marimba(m),D['novedades']+1.1+k*.12,.2,-.2,.4)
for f,*ev in json.load(open('clips/juego4.json')):
    a=D['juego']+f/30
    if a>D['stickers']-.15: break
    if 'salto' in ev or 'vuelta' in ev: put(pop(330,900,.15),a,.2,.3,.15)
    if 'frase' in ev or 'cayado' in ev:
        for k,m in enumerate((79,84,88)): put(marimba(m),a+k*.06,.18,.3,.4)
for k in range(6): put(pop(420+70*k,1100+110*k,.13),D['stickers']+.25+k*.3,.28,(-.4,0,.4)[k%3],.2)
put(pop(260,1300,.2),D['fin']+.5,.35,0,.3)
# la voz va al final: la música baja mientras habla
baja=np.ones(len(L))
for g in G:
    if 'v' in g: i=int((g['a']+ANTES)*SR);baja[i:i+len(g['v'])]=.5
baja=np.interp(np.arange(len(L)),np.arange(0,len(L),480),np.convolve(np.pad(baja[::480],12,'edge'),np.ones(25)/25,'valid'));L*=baja;Rr*=baja;rev*=baja
for g in G:
    if 'v' in g: put(g['v'],g['a']+ANTES,1.35,0,.05)
guardar('rulo.wav',TOTAL)
