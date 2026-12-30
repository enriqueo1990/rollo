# Compone la música y los sonidos de promo.html: .video/promo.wav (120 pulsos por minuto; un compás, 2 s).
# Los sonidos del juego salen de lo que pasó en cada grabación (clips/juego*.json).
# Al cambiar un tiempo en promo.html hay que cambiarlo también aquí.
from sonidos import *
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
tt=2.0
while tt<3.7: put(clic(),tt,.22,.2);tt+=.11-.045*(tt-2)/1.7
put(marimba(84),3.7,.3,0,.4)
for k in range(8): put(soplo(.22),k*.5,.16,0,.1);put(KICK,k*.5,.22);put(marimba(57 if k%2 else 60,.4),k*.5,.12)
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
put(pop(260,1300,.2),56,.4,0,.3)
for a in(6,8,55,58): put(plato(),a,.13,.2,.2)
guardar('promo.wav')
