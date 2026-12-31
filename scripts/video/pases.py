# La voz, la música y los sonidos de pases.html: .video/pases.wav y .video/pases.json
from habla import *
G,D,TOTAL=preparar('pases');Q={g['esc']:g for g in G}
habla_hasta=lambda e:D[e]+Q[e]['antes']+Q[e]['d']
# Los deslizamientos, con los mismos tiempos que pases.html
SW=[.2,.62,D['gracias'],habla_hasta('desliza')+.1,habla_hasta('otra')+.1,D['vuela'],habla_hasta('vuela')+.15]
CORTES=[D['partes']+Q['partes']['antes']+k for k in Q['partes']['cortes']]
# --- música: el feed suena apurado y se corta cuando habla Rulo; después entra la suya
for k in range(4): put(KICK,k*.22,.3);put(shk(),k*.22+.11,.2,.3);put(chip(72+[0,7,3,10][k]),k*.22,.14,-.2)
put(soplo(.35,200,1800),.88,.4) # frena
AC=['C','Am','F','G'];i=0;a=D['gracias']+.5
while a<TOTAL-2.1:
    c=AC[i%4];i+=1;quieto=habla_hasta('desliza')<=a+.01<D['partes'];fin=min(a+2,TOTAL-2)
    en=lambda o:a+o<fin-.01
    if quieto: # mientras se lee, solo una cajita de música
        for k in range(8):
            if en(k*.25): put(caja(CH[c][[0,2,3,2,1,2,3,2][k]]+12),a+k*.25,.11,.15*(-1)**k,.6)
        put(bajo(BA[c],1.5),a,.13)
    else:
        lleno=a>=D['partes']-1
        for o in (.25,.75,1.25,1.75):
            if en(o): rasgueo(c,a+o,.13,1)
        for o,n in ((0,0),(.5,7),(1,0),(1.5,7)):
            if en(o): b=BA[c]+n;put(bajo(b if b<50 else b-12,.3),a+o,.19)
        for k in range(4):
            if en(k*.5):
                if k%2==0 or lleno: put(KICK,a+k*.5,.3 if k%2==0 else .2)
                if k%2: put(CLAP,a+k*.5,.3 if lleno else .15,.1,.2)
        for k in range(8):
            if en(k*.25): put(shk(),a+k*.25,.11 if k%2 else .06,.35)
        if lleno:
            for k,m in enumerate({'C':(76,79),'Am':(76,72),'F':(77,81),'G':(74,79)}[c]*2):
                if en(k*.5): put(marimba(m),a+k*.5,.17,.3,.35)
    a=fin
rasgueo('C',TOTAL-2,.26);put(bajo(36,1.4),TOTAL-2,.4);put(KICK,TOTAL-2,.5)
for k,m in enumerate((72,76,79,84,88)): put(caja(m),TOTAL-2+k*.07,.15,.1*k-.2,.5)
# --- sonidos
for t in SW: put(soplo(.3,500,5200),t-.03,.42,0,.15)
for t in SW[3:5]:
    for k,m in enumerate((79,84)): put(marimba(m),t+.3+k*.07,.2,.2,.4) # aparece la frase
for t in CORTES: put(soplo(.22,700,6000),t-.03,.3);put(pop(420,1000,.1),t+.05,.16)
for k in range(7): put(pop(300+18*k,420+30*k,.06),D['gracias']-1.85+k*.15,.16) # lo arrastran y se resiste
put(pop(260,1200,.18),D['gracias']+.35,.3)
put(marimba(88),D['presta']+Q['presta']['antes']+Q['presta']['en'][1],.24,.2,.5) # el guiño
put(pop(300,1700,.4),SW[-1]+.05,.3,0,.3)
put(pop(260,1100,.16),SW[-1]+.5,.3,0,.3);put(pop(300,1300,.2),SW[-1]+.95,.3,0,.3)
decir(G);guardar('pases.wav',TOTAL)
