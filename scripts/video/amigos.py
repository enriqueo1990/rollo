# Compone la música y los sonidos de amigos.html: .video/amigos.wav (120 pulsos por minuto; un compás, 2 s).
# Los sonidos de cada toque salen de lo que anotó grabar.cjs (clips/<clip>.json).
# Al cambiar un tiempo en amigos.html hay que cambiarlo también aquí.
from sonidos import *
# compases de 2 s: (inicio, acorde, sección). a: con todo; s: suave, para orar; m: a media voz
B=[(4,'F','a'),(6,'G','a')]+[(8+2*i,c,'a') for i,c in enumerate('C Am F G C Em F G C Am F G Am F C G F'.split())]+[(42,'Am','s'),(44,'F','s'),(46,'C','s'),(48,'Dm','m'),(50,'G','m'),(52,'F','a'),(54,'G','a'),(56,'F','a')]
# melodía en corcheas (None: silencio), por acorde y vuelta
ME={'C':[[79,79,None,76,None,79,84,None],[76,None,79,None,84,83,79,None]],'Am':[[81,81,None,76,None,81,84,None],[84,None,81,None,79,76,72,None]],'F':[[81,None,84,81,None,77,None,81],[77,79,81,None,84,None,81,None]],'G':[[79,None,83,79,None,74,None,79],[83,None,81,79,None,79,81,83]],'Em':[[79,79,None,76,None,71,76,None]]*2,'Dm':[[77,None,74,None,77,None,81,None]]*2}
vez={}
for (t0,c,s) in B:
    vez[c]=vez.get(c,-1)+1; m=ME[c][vez[c]%2]
    if s=='s':
        for k in range(8): put(caja(CH[c][[0,2,3,2,1,2,3,2][k]]+12),t0+k*.25,.085,.15*(-1)**k,.5)
        for n in CH[c][:3]: x=T(2.2);put(np.sin(2*pi*hz(n)*x)*np.sin(pi*x/2.2)**.7,t0,.05,0,.4)
        put(bajo(BA[c],1.5),t0,.17);continue
    for o,u in ((0,0),(.5,1),(.75,1),(1,0),(1.25,1),(1.75,1)): rasgueo(c,t0+o,.25 if s=='a' else .16,u)
    for o,n in ((0,0),(.5,7),(1,0),(1.5,7)): b=BA[c]+n;put(bajo(b if b<50 else b-12),t0+o,.22)
    for k in range(4):
        if k%2==0 or s=='a': put(KICK,t0+k*.5,.44 if k%2==0 else .28)
        if k%2: put(CLAP,t0+k*.5,.5 if s=='a' else .25,.1,.2)
    for k in range(8): put(shk(),t0+k*.25,.16 if k%2 else .09,.35)
    for k,x in enumerate(m):
        if x and s=='a': put(marimba(x),t0+k*.25,.3,.2,.35)
        # la segunda vuelta la acompaña otra voz: son amigos
        if x and s=='a' and (t0>=18 or t0<8): put(marimba(x-12),t0+k*.25,.14,-.35,.3)
for t in (7.5,12.5,21.5,27.5,33.5,51.5,55.5):
    for k in range(4): put(CLAP,t+k*.125,.16+.07*k,.2)
for i in (0,1): rasgueo('C',58,.24)
put(bajo(36,1.6),58,.45);put(KICK,58,.7);put(CLAP,58,.5,0,.4)
for k,m in enumerate((72,76,79,84,88)): put(caja(m),58+k*.07,.16,.1*k-.2,.5)
# principio: Rulo a solas, y el llanto
for k,m in enumerate((64,67,72,71)): put(marimba(m),k*.5,.3,0,.5)
for i in (0,.02,.04): put(pluck(48),i,.2,0,.4)
for a,m,d in ((2,67,.3),(2.4,66,.3),(2.8,65,.3),(3.2,64,.75)):
    x=T(d);f=hz(m-12)*(1-.05*(x/d)**2 if d>.5 else 1+0*x)*(1+.012*np.sin(2*pi*6*x));g=np.sign(np.sin(2*pi*np.cumsum(f)/SR))
    put(fil(g,1100)*np.minimum(1,x*40)*np.minimum(1,(d-x)/.05),a,.16,0,.3)
# entradas, cambios de escena y platos
for a in (4,8,13,18,22,28,34,38,42,48,52): put(soplo(.42,300,4500),a-.06,.34,0,.15)
for a in (4,8,52,55,58): put(plato(),a,.12,.2,.2)
for a in (4.35,4.5): put(pop(300,1200,.18),a,.3,-.4 if a<4.4 else .4,.2)
put(pop(260,1100,.18),4.9,.35,0,.2)
for a in (8.1,13.1,22.1,28.1,34.1,42.1): put(caja(84),a+.1,.1,0,.4)
# lo que se toca, y lo que se escribe
C=dict(cuenta=8,invitar=13,aceptar=18,enviar=22,hoy=28,juntos=34,leido=38,orar=42)
for c,a in C.items():
    for q in json.load(open(f'clips/{c}.json')): put(clic(),a+q['t'],.42,.1);put(pop(700,950,.07),a+q['t']+.01,.2,.1)
for a,n in ((8.7,4),(9.25,13),(10,13),(24.6,21)):
    for k in range(n): put(clic(),a+k/30,.09,.2*(-1)**k)
def campanas(a,*ms,v=.28):
    for k,m in enumerate(ms): put(marimba(m),a+k*.08,v,-.2+.1*k,.4)
campanas(11.7,79,84,88);campanas(19.1,76,79,84,88);campanas(26.2,83,88);campanas(36.3,79,84);campanas(42.95,76,81,v=.2);campanas(44.9,76,81,84,v=.2);campanas(46.35,79,84,88,v=.22)
put(soplo(.3,900,6000),26.1,.3,.3)
for i in range(7): put(pop(500+90*i,1300+90*i,.1),31.45+i*.09,.2,-.3+.1*i,.3)
put(pop(260,1300,.2),56,.4,0,.3)
guardar('amigos.wav')
