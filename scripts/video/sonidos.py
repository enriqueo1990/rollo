# Instrumentos y sonidos para la música de los videos, hechos con cuentas: sin archivos de terceros.
# put(sonido, segundo, volumen, lado, eco) lo pone en la mezcla; guardar(archivo) la termina, en .video/.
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
def soplo(d=.3,a=500,b=3000,v=1):
    t=T(d);n=rng.normal(0,1,len(t));w=np.sin(pi*(t/d)**.6)**2
    return (fil(n,b)-fil(n,a))*w*v
def pop(f0=420,f1=1100,d=.12):
    t=T(d);return np.sin(2*pi*np.cumsum(f0*(f1/f0)**(t/d))/SR)*np.exp(-t*22)*np.minimum(1,t*500)
def clic():
    t=T(.03);return np.sin(2*pi*1900*t)*np.exp(-t*220)
def plato(d=1.6):
    t=T(d);return pasa(rng.normal(0,1,len(t)),4500)*np.exp(-t*3.2)*np.minimum(1,t*400)
def guardar(archivo,dura=60):
    N=int(dura*SR)
    # sala
    d=T(1.5);ir=rng.normal(0,1,(2,len(d)))*np.exp(-d*4.5);n=len(rev)+len(d);n2=1<<int(np.ceil(np.log2(n)));RF=np.fft.rfft(rev,n2)
    for ch,i in((L,0),(Rr,1)): ch+=np.fft.irfft(RF*np.fft.rfft(ir[i],n2),n2)[:len(rev)]*.028
    m=np.stack([L,Rr],1)[:N]; m*=.6/np.percentile(np.abs(m),99.7); m=np.tanh(m*1.05)
    f=np.ones(N);f[-int(.5*SR):]=np.linspace(1,0,int(.5*SR))**1.3; m*=f[:,None]
    w=wave.open(archivo,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((m*.93*32767).astype('<i2').tobytes())
