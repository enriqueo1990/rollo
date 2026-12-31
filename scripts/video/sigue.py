# La voz, la música y los sonidos de sigue.html: .video/sigue.wav y .video/sigue.json
from habla import *
G,D,TOTAL=preparar('sigue');Q={g['esc']:g for g in G}
dice=lambda e,i=0:D[e]+Q[e]['antes']+Q[e]['en'][i]
hasta=lambda e:D[e]+Q[e]['antes']+Q[e]['d']
FIN=hasta('leelo')+.15;NO=dice('entonces',1);PREG=dice('shh')
# --- la noche: una cajita de música lenta y un bajo; se va poniendo tensa hasta la pregunta
def noche(a,z,acordes,paso,v,grave=.13):
    i=0
    while a<z-.05:
        c=acordes[i%len(acordes)];i+=1;put(bajo(BA[c],paso*3.6),a,grave)
        for k,n in enumerate((0,2,3,1)):
            if a+k*paso<z-.05: put(caja(CH[c][n]+12,1.8),a+k*paso,v,.2*(-1)**k,.6)
        a+=paso*4
noche(0,D['ley'],['C','Am'],.42,.13)
noche(D['ley'],D['piedra'],['Am','F'],.4,.11,.17)
noche(D['piedra'],D['ojo'],['Dm','Am'],.44,.09,.18)
for a in np.arange(D['ojo']+.1,D['temprano']-.2,.95): put(KICK,a,.2);put(KICK,a+.2,.13) # el corazón del rey
put(caja(81,2.2),D['ojo']+.2,.09,.2,.7);put(caja(76,2.2),dice('ojo',1)+.3,.08,-.2,.7)
for k,a in enumerate(np.arange(D['temprano']+.05,PREG,.2)): put(bajo(45 if k%4<2 else 41,.2),a,.13);put(shk(),a,.13,.2*(-1)**k)
# «Shhh»: un soplo sobre la voz, y una cajita suave mientras se lee la pregunta, para que se note que la pausa es a propósito
x=T(.75);put(pasa(rng.standard_normal(len(x)),2600)*np.minimum(1,x/.08)*np.minimum(1,(.75-x)/.3),PREG,.07,.1,.2)
put(marimba(81),dice('shh',1),.16,.2,.5)
noche(dice('shh',1)+.1,D['entonces']-.1,['Am','F'],.36,.13,.1)
# --- vuelve Rulo
for k in range(12):
    a=D['entonces']+.15+k*.09
    if a<NO-.12: put(marimba(64+k),a,.13,.02*k,.3) # sube, sube…
put(pop(900,240,.16),NO-.03,.34);put(CLAP,NO-.03,.2) # …y se tapa la boca
put(marimba(88),dice('entonces',2),.24,.2,.5)
a=D['leelo']+.1;i=0
while a<TOTAL-2.1:
    c=['C','F','G','C'][i%4];i+=1;fin=min(a+1,TOTAL-2)
    for o in (.25,.75):
        if a+o<fin: rasgueo(c,a+o,.13,1)
    b=BA[c];put(bajo(b,.3),a,.19);put(KICK,a,.28)
    if a+.5<fin: put(bajo(b+7 if b<43 else b-5,.3),a+.5,.17);put(CLAP,a+.5,.22,.1,.2)
    for k in range(4):
        if a+k*.25<fin: put(shk(),a+k*.25,.1 if k%2 else .06,.35)
    a=fin
rasgueo('C',TOTAL-2,.26);put(bajo(36,1.4),TOTAL-2,.4);put(KICK,TOTAL-2,.5)
for k,m in enumerate((72,76,79,84,88)): put(caja(m),TOTAL-2+k*.07,.15,.1*k-.2,.5)
# --- sonidos
for t in (D['ley'],D['piedra'],D['ojo'],D['temprano'],D['entonces'],D['leelo'],FIN): put(soplo(.3,500,5200),t-.03,.36,0,.15)
put(pop(420,130,.35),dice('ley',2)+.45,.24,0,.4) # Daniel baja
put(fil(rng.standard_normal(int(.5*SR))*np.exp(-T(.5)*9),260),dice('piedra')+.55,1.1,0,.3) # la piedra
put(pop(260,1200,.18),D['temprano']+.5,.26)
put(pop(300,1700,.4),FIN+.05,.3,0,.3);put(pop(260,1100,.16),FIN+.5,.3,0,.3);put(pop(300,1300,.2),FIN+.95,.3,0,.3)
decir(G,.6);guardar('sigue.wav',TOTAL)
