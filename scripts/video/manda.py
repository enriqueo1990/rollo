# La voz, la música y los sonidos de manda.html: .video/manda.wav y .video/manda.json
from habla import *
G,D,TOTAL=preparar('manda');Q={g['esc']:g for g in G}
dice=lambda e,i=0:D[e]+Q[e]['antes']+Q[e]['en'][i]
hasta=lambda e:D[e]+Q[e]['antes']+Q[e]['d']
# Los mismos momentos que manda.html
DUDA=dice('decirle',1)-.25;E0=D['elige']-.9;ENVIA=E0+3.6;LLEGA=D['leyendo']+.55;ORA=dice('ores',1)-.05;SALTA=hasta('quedo')-.15;FIN=hasta('quien')+.15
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
# --- música: sola y triste al principio, tibia con el pasaje, movida cuando Rulo lo lleva, suave mientras ella lee y ora
suave(.2,D['esto'],['Am','Em'],.5,.09,.1)
suave(D['esto'],D['elige'],['F','C'],.42,.13)
alegre(D['elige'],LLEGA-.1,['F','G','C','G'],False)
suave(LLEGA+.3,D['ores'],['Am','F'],.4,.13,.1)
suave(D['ores'],D['quedo'],['F','C','Dm','G'],.44,.12)
alegre(D['quedo'],D['quien'],['C','G','F','G'])
alegre(D['quien'],TOTAL-2.05,['C','F','G','C'])
rasgueo('C',TOTAL-2,.26);put(bajo(36,1.4),TOTAL-2,.4);put(KICK,TOTAL-2,.5)
for k,m in enumerate((72,76,79,84,88)): put(caja(m),TOTAL-2+k*.07,.15,.1*k-.2,.5)
# --- sonidos
put(marimba(76),.02,.26,0,.5);put(marimba(81),.14,.22,0,.5) # llega su mensaje
for a,n,paso in ((.2,15,2/30),(1.5,15,1/30),(2.2,9,2/30),(3.1,9,1/30)):
    a+=DUDA+.25
    for k in range(n):
        if a+k*paso<D['esto']: put(clic(),a+k*paso,.1 if paso>.05 else .06,.1) # escribe, y borra
for t in (D['esto'],D['leyendo'],D['quien'],FIN): put(soplo(.3,500,5200),t-.03,.36,0,.15)
put(pop(300,760,.12),.3,.2,.4);put(soplo(.3,900,3000),DUDA,.2)
for t in (E0+1,E0+2.4,ENVIA,ORA): put(clic(),t,.3);put(pop(520,900,.08),t+.02,.14)
put(soplo(.55,400,3800),ENVIA+.12,.3,-.3,.2) # se lo lleva
put(marimba(79),LLEGA-.02,.24,.3,.5);put(marimba(84),LLEGA+.08,.22,.3,.5) # llega el pasaje
x=T(.7);put(pasa(rng.standard_normal(len(x)),2600)*np.minimum(1,x/.08)*np.minimum(1,(.7-x)/.3),dice('leyendo'),.06,-.1,.2)
put(marimba(76),D['ores']+.12,.22,-.3,.5);put(marimba(81),D['ores']+.24,.18,-.3,.5) # contesta Lucía
put(pop(280,1300,.3),SALTA-.3,.3,.2,.3);put(CLAP,SALTA+.08,.3,.2,.2) # se pega
put(marimba(72),SALTA+.7,.2,-.3,.5)
for k in range(5): put(pop(420+70*k,900+110*k,.1),SALTA+.95+k*.14,.2,(-1)**k*.3)
put(pop(300,1700,.4),FIN+.05,.3,0,.3);put(pop(260,1100,.16),FIN+.5,.3,0,.3);put(pop(300,1300,.2),FIN+.95,.3,0,.3)
decir(G,.6);guardar('manda.wav',TOTAL)
