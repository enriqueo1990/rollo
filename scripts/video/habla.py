# La voz de Rulo para un video de la serie: preparar(video) lee su guion y dice cuándo va cada línea y cuánto abre la boca.
# Usa las grabaciones de voz.py; la línea que no tenga grabación sale como balbuceo, para poder revisar el resto.
# En el guion, «||» cambia de globo y «|» de renglón; «antes» es lo que tarda en hablar al empezar la escena, y «dura», lo mínimo que dura.
# «pausa» acorta los silencios largos de la grabación; después de cambiarla hay que volver a correr tiempos.py.
import re,subprocess
from sonidos import *
AQUI=os.path.dirname(os.path.abspath(__file__))
def leer(f,pausa=None): # con «pausa», los silencios de la línea se acortan a esos segundos
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,'<i2')/32768
    n=SR//50;e=np.sqrt(np.convolve(a*a,np.ones(n)/n,'same'));on=np.where(e>e.max()*.05)[0];a=a[max(0,on[0]-n):on[-1]+3*n]
    if pausa:
        e=np.sqrt(np.convolve(a*a,np.ones(n)/n,'same'));on=np.where(e>e.max()*.05)[0];ok=np.ones(len(a),bool);m=int(pausa*SR/2)
        for i,j in zip(on,on[1:]):
            if j-i>2*m: ok[i+m:j-m]=False
        a=a[ok]
    return a/np.sqrt((a[np.abs(a)>.02]**2).mean())*.2 # todas las líneas, al mismo volumen
FORM={'a':(850,1500),'e':(520,2150),'i':(340,2700),'o':(520,980),'u':(360,830)}
def silaba(v,f0,f1,d):
    x=T(d);f=f0*(f1/f0)**(x/d)*(1+.018*np.sin(2*pi*7*x));s=2*((np.cumsum(f)/SR)%1)-1;F=np.fft.rfft(s);q=np.fft.rfftfreq(len(s),1/SR);a,b=FORM[v]
    s=np.fft.irfft(F*(np.exp(-((q-a)/170)**2)+.6*np.exp(-((q-b)/260)**2)+.16*np.exp(-((q-3300)/500)**2)+.12*np.exp(-((q-f0)/120)**2)),len(s))
    return s/(np.abs(s).max()+1e-9)*np.minimum(1,x/.012)*np.minimum(1,(d-x)/.035)
def balbuceo(texto):
    vs=[m.group(0)[0] for m in re.finditer('[aeiou]+',texto.lower().translate(str.maketrans('áéíóúy|','aeioui ')))]
    return np.concatenate([np.pad(silaba(v,*(345*2**(rng.integers(-3,4)/12)*np.array([1,.93])),.12),(0,int(.03*SR))) for v in vs])*.35
NUMERO={'1':'uno','23':'veintitres'} # en el globo van en cifras; en «voz», en letras
def limpia(w): w=re.sub('[^a-zñ0-9]','',w.lower().translate(str.maketrans('áéíóúü','aeiouu')));return NUMERO.get(w,w)
def globos(g):
    # Cuándo se dice cada palabra de cada globo, según tiempos.py. Sin esos datos, se reparten parejo.
    f=f"{AQUI}/voz/{g['esc']}.json";dichas=json.load(open(f)) if os.path.exists(f) else None;k=0;sale=[];n=len(re.split('[ |]+',g['texto']))
    for i,globo in enumerate(g['texto'].split('||')):
        ps=[]
        for w in re.split('[ |]',globo):
            if dichas:
                while dichas[k][0]!=limpia(w): k+=1
                ps.append(dichas[k][1:]);k+=1
            else: j=len(ps)+sum(map(len,sale));ps.append([round(g['d']*j/n,2),round(g['d']*(j+1)/n,2)])
        sale.append(ps)
    return sale
def preparar(video):
    G=json.load(open(f'{AQUI}/{video}.json'));t=0;falta=[]
    for g in G:
        f=f"{AQUI}/voz/{g['esc']}.mp3"
        g['v']=leer(f,g.get('pausa')) if os.path.exists(f) else balbuceo(g['texto'])
        if not os.path.exists(f): falta.append(g['esc'])
        g['d']=len(g['v'])/SR;g['globos']=globos(g);g['en']=[x[0][0] for x in g['globos']];g['a']=t;g['dura']=float(max(g['dura'],np.ceil((g['antes']+g['d']+g.get('despues',.25))*2)/2));t+=g['dura']
    if falta: print('Sin grabar, balbucea:',', '.join(falta))
    boca=np.zeros(int(t*30)+2);n=SR//30
    for g in G:
        e=np.array([np.sqrt((g['v'][i:i+n]**2).mean()) for i in range(0,len(g['v'])-n,n)]);k=round((g['a']+g['antes'])*30);boca[k:k+len(e)]=np.where(e>.05,np.clip(.35+e/.32,.4,1),0)
    json.dump({'total':t,'desde':[g['a'] for g in G],'dura':[round(g['d'],2) for g in G],'globos':[g['globos'] for g in G],'boca':[round(float(b),2) for b in boca]},open(f'{video}.json','w'))
    return G,{g['esc']:g['a'] for g in G},t
def decir(G,cuanto=.5):
    # La voz va al final: la música baja mientras habla.
    baja=np.ones(len(L))
    for g in G: i=int((g['a']+g['antes'])*SR);baja[i:i+len(g['v'])]=cuanto
    baja=np.interp(np.arange(len(L)),np.arange(0,len(L),480),np.convolve(np.pad(baja[::480],12,'edge'),np.ones(25)/25,'valid'))
    for c in (L,Rr,rev): c*=baja
    for g in G: put(g['v'],g['a']+g['antes'],1.35,0,.05)
