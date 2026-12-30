# Compone la música y los sonidos del video: .video/musica.wav (120 pulsos por minuto; un compás, 2 s).
# Los sonidos del juego salen de lo que pasó en cada grabación (clips/juego*.json).
# Al cambiar un tiempo en escenas.html hay que cambiarlo también aquí.
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.video'))
import numpy as np, json, wave
from numpy import pi
SR=48000; N=SR*60; rng=np.random.default_rng(3)
L=np.zeros(N+SR*4);Rr=np.zeros(N+SR*4);env=np.zeros((N+SR*4))
rev=np.zeros(N+SR*4)
def put(x,t,v=1,pan=0,w=0):
    i=int(t*SR); 
    if i<0 or i>=N: return
    x=x*v; j=i+len(x)
    if j>len(L): x=x[:len(L)-i]; j=len(L)
    a=(pan+1)*pi/4; L[i:j]+=x*np.cos(a)*1.2; Rr[i:j]+=x*np.sin(a)*1.2; rev[i:j]+=x*w
T=lambda d:np.arange(int(d*SR))/SR
hz=lambda m:440*2**((m-69)/12)
def fil(x,a): # pasabajos de un polo por FFT
    f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(np.fft.rfft(x)/np.sqrt(1+(f/a)**4),len(x))
def pasa(x,a): return x-fil(x,a)
from functools import lru_cache
@lru_cache(None)
def pluck(m,d=1.1,br=.5):
    f=hz(m);n=int(SR/f);b=rng.uniform(-1,1,n); b=np.convolve(np.r_[b,b],[.25,.5,.25],'same')[:n] if br<.6 else b
    out=np.empty(int(d*SR));k=.9955
    for i in range(0,len(out),n):
        s=b[:len(out)-i];out[i:i+len(s)]=s;b=k*(.5*b+.5*np.roll(b,1))
    return out*np.minimum(1,(d-T(d)[:len(out)])/.08)
@lru_cache(None)
def marimba(m,d=.9):
    t=T(d);f=hz(m);return (np.sin(2*pi*f*t)*np.exp(-t*5.5)+.35*np.sin(2*pi*f*3.93*t)*np.exp(-t*18)+.12*np.sin(2*pi*f*9.2*t)*np.exp(-t*45))*np.minimum(1,t*600)
@lru_cache(None)
def caja(m,d=2.2):
    t=T(d);f=hz(m);return (np.sin(2*pi*f*t)*np.exp(-t*2.4)+.3*np.sin(2*pi*f*2.01*t)*np.exp(-t*4)+.15*np.sin(2*pi*f*5.4*t)*np.exp(-t*14))*np.minimum(1,t*800)
@lru_cache(None)
def chip(m,d=.2):
    t=T(d);return fil(np.sign(np.sin(2*pi*hz(m)*t+.0)+.35),5000)*np.exp(-t*9)*np.minimum(1,(d-t)/.02)
@lru_cache(None)
def bajo(m,d=.45):
    t=T(d);f=hz(m);return np.tanh(1.6*(np.sin(2*pi*f*t)+.35*np.sin(4*pi*f*t)))*np.exp(-t*3.2)*np.minimum(1,t*300)*np.minimum(1,(d-t)/.04)
def bombo():
    t=T(.3);return np.sin(2*pi*(48*t+95*(1-np.exp(-t*32))/32*1.2))*np.exp(-t*13)
def palma():
    t=T(.25);n=pasa(rng.normal(0,1,len(t)),900);e=sum(np.where(t>=a,np.exp(-(t-a)*(140 if a<.02 else 26)),0) for a in(0,.011,.023));return fil(n,7000)*e*.4
def shk(d=.06):
    t=T(d);return pasa(rng.normal(0,1,len(t)),6500)*np.exp(-t*60)*np.minimum(1,t*300)
KICK,CLAP=bombo(),palma()
CH={'C':[60,64,67,72],'G':[55,59,62,67],'Am':[57,60,64,69],'F':[57,60,65,69],'Em':[55,59,64,67],'Dm':[57,62,65,69]}
BA={'C':36,'G':43,'Am':45,'F':41,'Em':40,'Dm':38}
def rasgueo(ch,t,v,sube=False):
    ns=CH[ch][::-1] if sube else CH[ch]
    for k,m in enumerate(ns): put(pluck(m+12 if m<60 else m),t+k*.011,v*(.75 if sube else 1),-.3+.1*k,.25)
# compases de 2 s: (inicio, acorde, sección)
B=[(6,'C','a'),(8,'G','a'),(10,'C','a'),(12,'G','a'),(14,'Am','a'),(16,'F','a'),(18,'C','a'),(20,'Am','b'),(22,'F','b'),(24,'G','b'),(26,'C','a'),(28,'Em','a'),(30,'F','a'),(32,'C','a'),(34,'G','a'),(36,'Am','a'),(38,'F','a'),
(40,'C','j'),(42,'G','j'),(44,'Am','j'),(46,'F','j'),(52,'F','a'),(54,'G','f'),(56,'F','a'),]
# melodía en corcheas (None: silencio), por acorde y vuelta
ME={'C':[[76,None,79,76,None,72,74,76],[79,None,76,79,None,81,79,76]],'G':[[74,None,71,74,None,79,None,74],[74,76,74,71,None,67,71,74]],'Am':[[72,None,76,72,None,81,79,76],[76,None,72,76,None,81,None,79]],'F':[[77,None,76,72,None,69,72,None],[81,None,79,77,None,76,72,74]],'Em':[[76,None,79,83,None,79,76,None]]*2}
vez={}
for (t0,c,s) in B:
    vez[c]=vez.get(c,-1)+1; m=ME[c][vez[c]%2]
    for k,(o,u) in enumerate([(0,0),(.5,0),(.75,1),(1.25,1),(1.5,0),(1.75,1)]):
        if s!='j': rasgueo(c,t0+o,.27 if s!='b' else .2,u)
        elif u==0: rasgueo(c,t0+o,.17)
    for o,m2 in([(0,0),(.75,0),(1,7),(1.5,0)] if s!='b' else [(0,0),(1,0)]): put(bajo(BA[c]+m2 if BA[c]+m2<50 else BA[c]+m2-12),t0+o,.23)
    for k in range(4):
        if s!='b' or k%2==0: put(KICK,t0+k*.5,.46 if k%2==0 else .3)
        if k%2==1: put(CLAP,t0+k*.5,.55 if s!='b' else .3,.1,.2)
    if s in'aj':put(KICK,t0+1.25,.35)
    for k in range(8): put(shk(),t0+k*.25,.16 if k%2 else .09,.35)
    if s=='j':
        for k,x in enumerate(m):
            if x: put(chip(x+0),t0+k*.25,.13,.15,.25)
        for k in range(16): put(chip(CH[c][k%4]+12,.1),t0+k*.125,.035,-.4)
    else:
        for k,x in enumerate(m):
            if x and not(s=='b' and k%2): put(marimba(x),t0+k*.25,.33,.2,.35)
# redoble antes de cada cambio
for t in(9.5,19.5,25.5,31.5,39.5,54.5):
    for k in range(4): put(CLAP,t+k*.125,.18+.07*k,.2)
# acorde final
for t,v in((58,1),):
    for i in(0,1): rasgueo('C',t+i*.0,.24)
    put(bajo(36,1.6),t,.45);put(KICK,t,.7);put(CLAP,t,.5,0,.4)
    for k,m in enumerate((72,76,79,84,88)): put(caja(m),t+k*.07,.16,.1*k-.2,.5)
# --- principio: el deslizar hipnótico
t=T(4);z=sum(np.sin(2*pi*hz(m)*t*(1+.002*np.sin(2*pi*.7*t+m)))for m in(45,52,57))*.05*(1+.5*np.sin(2*pi*2*t-pi/2))*np.minimum(1,t*2);put(fil(z,900),0,1.2,0,.3)
def soplo(d=.3,a=500,b=3000,v=1):
    t=T(d);n=rng.normal(0,1,len(t));w=np.sin(pi*(t/d)**.6)**2
    return (fil(n,b)-fil(n,a))*w*v
def pop(f0=420,f1=1100,d=.12):
    t=T(d);return np.sin(2*pi*np.cumsum(f0*(f1/f0)**(t/d))/SR)*np.exp(-t*22)*np.minimum(1,t*500)
def clic():
    t=T(.03);return np.sin(2*pi*1900*t)*np.exp(-t*220)
for k in range(8): put(soplo(.22),k*.5,.16,0,.1);put(KICK,k*.5,.22);put(marimba(57 if k%2 else 60,.4),k*.5,.12)
tt=2.0
while tt<3.7: put(clic(),tt,.22,.2);tt+=.11-.045*(tt-2)/1.7
put(marimba(84),3.7,.3,0,.4)
# freno de disco
t=T(.55);ph=np.cumsum(330*(1-t/.55)**1.5)/SR;put(np.sign(np.sin(2*pi*ph))*.12*(1-t/.55)+soplo(.55,200,2500,.12),4.0-.02,.9)
# grillos en el silencio
for a in(4.75,5.25):
    t=T(.3);put(np.sin(2*pi*4300*t)*(np.sin(2*pi*28*t)>0)*np.sin(pi*t/.3)*.09,a,1,.5,.3)
put(pop(300,250,.1),5.0,.2);put(pop(300,250,.1),5.35,.2)
put(soplo(.5,300,6000),5.72,.35)
# cambios de escena y deslizadas
for a in(6,8,10,20,26,32,40,48,52): put(soplo(.42,300,4500),a-.06,.38,0,.15)
for a in(11,13,14.5,16,17.5,23.5,24.5,28.5,29.5,30.5): put(soplo(.26,700,5000),a-.05,.26,.1);put(pop(500,1300,.1),a+.12,.2,.1,.2)
for a in(43,45.5): put(soplo(.3,500,4500),a-.04,.25)
for a in(21.5,27): put(clic(),a,.5);put(pop(700,900,.07),a,.22)
for a in(32.85,36.45): put(marimba(83),a,.28,-.3,.3);put(marimba(88),a+.09,.28,-.3,.3)
put(soplo(.25,900,6000),34.4,.3,.3);put(pop(600,1500,.1),34.5,.25,.3,.2)
put(pop(300,1200,.18),37.65,.4,-.2,.3);put(marimba(91),37.8,.2,-.2,.4)
# juego: los sonidos, donde pasan de verdad
for n,cf,des,ha in((0,12,40,43),(4,8,43,45.5),(5,22,45.5,48)):
    fr=0
    for f,*ev in json.load(open(f'clips/juego{n}.json')):
        a=des+(f-cf)/30
        if not des+.1<=a<ha-.1: continue
        for e in ev:
            if e in('salto','vuelta'): put(pop(330 if e=='salto' else 450,900 if e=='salto' else 1250,.15),a,.34,-.2,.15)
            if e in('frase','cayado'):
                for k,m in enumerate((79,84,88)): put(marimba(m),a+k*.06,.26,-.1,.4)
            if e=='rescate': put(caja(84,1),a,.2)
# noche: cajita de música
for k,m in enumerate([76,72,67,72,77,72,69,72,74,71,67,71,72,67,64,60]): put(caja(m+12),48.0+k*.25,.13 if k%2 else .18,.15*(-1)**k,.6)
for a,ms in((48,(48,55,64)),(49,(53,57,65)),(50,(55,59,65)),(51,(48,55,64))):
    for m in ms: t=T(1.3);put(np.sin(2*pi*hz(m)*t)*np.sin(pi*t/1.3)**.7,a,.05,0,.4)
for i in range(5):
    a=48.7+i*.62+.5
    if a<51.9: put(pop(380,760,.16),a-.25,.16,-.2+.1*i,.3)
t=T(.5);put(soplo(.5,300,4500),51.6,.25)
for i,a in enumerate((52.3,52.8,53.3)): put(marimba(79+[0,2,5][i]),a,.32,0,.3);put(marimba(84+[0,2,5][i]),a+.07,.32,0,.3)
def plato(d=1.6):
    t=T(d);return pasa(rng.normal(0,1,len(t)),4500)*np.exp(-t*3.2)*np.minimum(1,t*400)
for a in(6,8,55,58): put(plato(),a,.13,.2,.2)
put(pop(260,1300,.2),56,.4,0,.3)
# sala
d=T(1.5);ir=rng.normal(0,1,(2,len(d)))*np.exp(-d*4.5);n=len(rev)+len(d);n2=1<<int(np.ceil(np.log2(n)));RF=np.fft.rfft(rev,n2)
for ch,i in((L,0),(Rr,1)): ch+=np.fft.irfft(RF*np.fft.rfft(ir[i],n2),n2)[:len(rev)]*.028
m=np.stack([L,Rr],1)[:N]; m*=.6/np.percentile(np.abs(m),99.7); m=np.tanh(m*1.05)
f=np.ones(N);f[-int(.5*SR):]=np.linspace(1,0,int(.5*SR))**1.3; m*=f[:,None]
w=wave.open('musica.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((m*.93*32767).astype('<i2').tobytes())
