# La voz, la música y los sonidos de dos.html: .video/dos.wav y .video/dos.json
from habla import *
G,D,TOTAL=preparar('dos');Q={g['esc']:g for g in G}
dice=lambda e,i=0:D[e]+Q[e]['antes']+Q[e]['en'][i]
hasta=lambda e:D[e]+Q[e]['antes']+Q[e]['d']
# Los mismos momentos que dos.html
A=D['asuritmo'];ABRE=D['aver']+.85;S1=D['shh']+.95;CIERRE=dice('conquien',2)-.3;FIN=hasta('conquien')+.15
toques=lambda c:[x['t'] for x in json.load(open(f'clips/{c}.json'))]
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
# --- música: movida con Mateo, suave mientras se lee y movida otra vez al marcar el capítulo
alegre(D['asuritmo'],D['almuerzo'],['C','F','G','C'],False)
alegre(D['almuerzo'],ABRE,['F','C','G'],False)
suave(ABRE+.3,D['suegra'],['F','C','Dm','G'],.46,.13,.1)
alegre(D['suegra'],D['frasequedo'],['F','G'],False)
alegre(D['frasequedo'],CIERRE,['C','G','F','G'])
alegre(CIERRE,TOTAL-2.05,['C','F','G','C'])
rasgueo('C',TOTAL-2,.26);put(bajo(36,1.4),TOTAL-2,.4);put(KICK,TOTAL-2,.5)
for k,m in enumerate((72,76,79,84,88)): put(caja(m),TOTAL-2+k*.07,.15,.1*k-.2,.5)
# --- sonidos
put(marimba(76),.02,.26,0,.5);put(marimba(81),.14,.22,0,.5) # llega el mensaje de Mateo
for a,z in ((.5,dice('casi',1)),(dice('almuerzo',1)+.3,D['aver'])):
    while a<z: put(pasa(rng.standard_normal(int(.05*SR)),1800)*np.linspace(1,0,int(.05*SR)),a,.07,.2);a+=.42 # mastica
for t in (A,D['almuerzo'],ABRE+.12,D['frasequedo'],CIERRE,FIN): put(soplo(.3,500,5200),t-.03,.3,0,.15)
for t in [A+x for x in toques('dos-juntos')]+[ABRE]+[D['frasequedo']-1.3+x for x in toques('dos-marca')]: put(clic(),t,.3);put(pop(520,900,.08),t+.02,.14)
for t in (A+.75,A+1.75,A+3.45): put(pop(300,760,.12),t+.05,.16,.4)
for k in range(23): put(clic(),D['frasequedo']+1+k/30,.07,.1) # escribe
for n in range(6): put(soplo(.2,600,3800),S1+n*.5-.03,.2,0,.15);put(marimba((72,74,76,79,81,84)[n]),S1+n*.5+.1,.16,0,.6)
for k,m in enumerate((76,79,84)): put(caja(m),D['frasequedo']+3.1+k*.09,.16,.1*k,.6) # ya lo leyó
put(pop(300,1700,.4),FIN+.05,.3,0,.3);put(pop(260,1100,.16),FIN+.5,.3,0,.3);put(pop(300,1300,.2),FIN+.95,.3,0,.3)
decir(G,.6);guardar('dos.wav',TOTAL)
