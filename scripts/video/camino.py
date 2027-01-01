# La voz, la música y los sonidos de camino.html: .video/camino.wav y .video/camino.json
from habla import *
G,D,TOTAL=preparar('camino');Q={g['esc']:g for g in G}
dice=lambda e,i=0:D[e]+Q[e]['antes']+Q[e]['en'][i]
hasta=lambda e:D[e]+Q[e]['antes']+Q[e]['d']
def pasos(c): return json.load(open(f'clips/camino-{c}.json'))
def ev(c,n,desde=0): return next(x[0]/30 for x in pasos(c) if n in x[1:] and x[0]/30>=desde)
# Los mismos momentos que camino.html
AY=dice('salto',2);SALTA=dice('tocas',1);DOBLE=dice('tocas',2)+.35;AGUAS=DOBLE-.85;T2=D['diez']+.95;T1=dice('diez',1)+.35;PASTO=dice('diez',2)-.25;SENDAS=PASTO+.95
LEE=dice('shh',1)+.35;CAYADO=dice('levanto');CIERRE=dice('cualllegas',1)-.3;FIN=hasta('cualllegas')+.15
def suave(a,z,acordes,paso,v,grave=.12):
    i=0
    while a<z-.05:
        c=acordes[i%len(acordes)];i+=1;put(bajo(BA[c],paso*3.6),a,grave)
        for k,n in enumerate((0,2,3,1)):
            if a+k*paso<z-.05: put(caja(CH[c][n]+12,1.8),a+k*paso,v,.2*(-1)**k,.6)
        a+=paso*4
def alegre(a,z,acordes,lleno=True):
    i=0
    while a<z-.05:
        c=acordes[i%len(acordes)];i+=1;fin=min(a+1,z)
        for o in (.25,.75):
            if a+o<fin: rasgueo(c,a+o,.13,1)
        b=BA[c];put(bajo(b,.3),a,.19);put(KICK,a,.26 if lleno else .16)
        if a+.5<fin:
            put(bajo(b+7 if b<43 else b-5,.3),a+.5,.16)
            if lleno: put(CLAP,a+.5,.2,.1,.2)
        for k in range(4):
            if a+k*.25<fin: put(shk(),a+k*.25,.1 if k%2 else .06,.35)
        a=fin
# --- música: corre hasta el golpe, se calla de vergüenza, vuelve con el juego, se apaga en el valle y vuelve con el cayado
alegre(0,AY-.02,['C','F','G'])
alegre(D['tocas'],D['diez'],['C','F','C','G'])
alegre(D['diez'],D['oscuro'],['F','G','C','C'])
suave(D['oscuro'],CAYADO-.1,['Am','Em'],.5,.1,.1)
alegre(CAYADO+1.2,CIERRE,['C','G','F','G'],False)
alegre(CIERRE,TOTAL-2.05,['C','F','G','C'])
rasgueo('C',TOTAL-2,.26);put(bajo(36,1.4),TOTAL-2,.4);put(KICK,TOTAL-2,.5)
for k,m in enumerate((72,76,79,84,88)): put(caja(m),TOTAL-2+k*.07,.15,.1*k-.2,.5)
# --- sonidos del juego, donde pasan en cada clip: (clip, entra, sale, segundo del clip menos segundo del video)
for c,a,z,o in (('salto',0,D['nolograbes'],ev('salto','cae')-AY),('toque',D['tocas'],AGUAS,ev('toque','salto',SALTA-D['tocas'])-SALTA),('aguas',AGUAS,D['diez'],ev('aguas','vuelta')-DOBLE),('aguas',PASTO,SENDAS,1.5-PASTO),('sendas',SENDAS,D['oscuro'],1.9-SENDAS),('valle',D['oscuro'],D['levanto'],ev('valle','verso')-LEE),('cayado',D['levanto'],D['cualllegas'],ev('cayado','rescate')-CAYADO)):
    for f,*que in pasos(c):
        t=f/30-o
        if not a<=t<z: continue
        for e in que:
            if e=='salto': put(pop(300,760,.12),t,.2,-.3)
            elif e=='vuelta': put(pop(420,1150,.14),t,.24,-.3)
            elif e=='pisa': put(pop(170,110,.07),t,.2,-.3)
            elif e=='rueda': put(soplo(.35,400,1800),t,.2,-.3)
            elif e=='frase': put(marimba(79),t,.24,-.2,.5);put(marimba(84),t+.08,.2,-.2,.5)
            elif e=='cayado': put(marimba(88),t,.16,.2,.5)
            elif e=='verso':
                for k,m in enumerate((76,79,84)): put(caja(m),t+.16+k*.09,.14,.1*k,.6)
            elif e=='cae': put(pop(420,90,.3),t,.5);put(CLAP,t,.4,0,.2);put(KICK,t,.45)
            elif e=='rescate':
                put(KICK,t,.3);put(soplo(.7,500,4200),t+.05,.3,-.2,.3)
                for k,m in enumerate((67,72,76,79,84,88)): put(caja(m),t+.1+k*.08,.17,.08*k-.2,.6)
# --- el resto
for t in (D['nolograbes'],D['tocas'],AGUAS,D['diez'],PASTO,SENDAS,D['oscuro'],D['levanto'],D['cualllegas'],CIERRE,FIN): put(soplo(.3,500,5200),t-.03,.3,0,.15)
for k in range(5): put(shk(.09),D['nolograbes']+.25+k*.15,.22,.3*(-1)**k) # se sacude
for t in (T2,T1): put(clic(),t,.3);put(pop(520,900,.08),t+.02,.14)
put(pop(300,1700,.4),FIN+.05,.3,0,.3);put(pop(260,1100,.16),FIN+.5,.3,0,.3);put(pop(300,1300,.2),FIN+.95,.3,0,.3)
decir(G,.6);guardar('camino.wav',TOTAL)
