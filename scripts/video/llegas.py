# La voz, la música y los sonidos de llegas.html: .video/llegas.wav y .video/llegas.json
from habla import *
G,D,TOTAL=preparar('llegas');Q={g['esc']:g for g in G}
dice=lambda e,i=0:D[e]+Q[e]['antes']+Q[e]['en'][i]
hasta=lambda e:D[e]+Q[e]['antes']+Q[e]['d']
# Los mismos momentos que llegas.html
TOCA=dice('esesoyyo',4)-.5;S1=dice('shh',1)+.45;CIERRE=D['ytu'];FIN=hasta('ytu')+.15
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
# --- música: casi nada mientras está echado, tibia con la app, queda sola con el pasaje y termina suave: no se le pasó todo
suave(.3,D['preguntan'],['Am','Em'],.62,.08,.09)
suave(D['preguntan'],TOCA,['Am','F','C','G'],.46,.11,.1)
suave(TOCA+.3,D['aquien'],['F','C','Dm','G'],.5,.12,.1)
suave(D['aquien'],CIERRE,['F','G'],.44,.13)
alegre(CIERRE,TOTAL-2.05,['C','F','G','C'],False)
rasgueo('C',TOTAL-2,.26);put(bajo(36,1.4),TOTAL-2,.4);put(KICK,TOTAL-2,.5)
for k,m in enumerate((72,76,79,84,88)): put(caja(m),TOTAL-2+k*.07,.15,.1*k-.2,.5)
# --- sonidos
x=T(1.1);put(pasa(rng.standard_normal(len(x)),1400)*np.minimum(1,x/.25)*np.minimum(1,(1.1-x)/.7),hasta('singanas')+.05,.05,0,.3) # suspira
put(pop(500,800,.07),D['soyadmin']+.15,.16,.1,.2) # abre un ojo
for t in (D['preguntan'],D['aquien'],CIERRE,FIN): put(soplo(.3,500,5200),t-.03,.3,0,.15)
for n in range(1,4): put(pop(620,760,.05),dice('esesoyyo',n)-.05,.09,.2)
put(clic(),TOCA,.3);put(pop(520,900,.08),TOCA+.02,.16)
for n in range(3): put(soplo(.25,600,3800),S1+n*.9-.03,.24,0,.15);put(marimba((72,76,79)[n]),S1+n*.9+.12,.18,0,.6)
put(pop(300,1700,.4),FIN+.05,.3,0,.3);put(pop(260,1100,.16),FIN+.5,.3,0,.3);put(pop(300,1300,.2),FIN+.95,.3,0,.3)
decir(G,.6);guardar('llegas.wav',TOTAL)
