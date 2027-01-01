# Dice en qué segundo empieza cada palabra de la voz de Rulo, para que los globos la sigan: deja voz/<línea>.json.
#   pip install pocketsphinx && python3 scripts/video/tiempos.py pases
# El reconocedor trae solo sonidos del inglés. Alcanza, porque no tiene que adivinar qué dice: solo ubicar palabras que ya sabemos.
import re,sys
from habla import *
from pocketsphinx import Decoder,get_model_path
VOC={'a':'AA','e':'EH','i':'IY','o':'OW','u':'UW'}
SIMPLE={'b':'B','v':'B','d':'D','f':'F','j':'HH','k':'K','l':'L','m':'M','n':'N','ñ':'N Y','p':'P','r':'R','s':'S','t':'T','w':'W','x':'K S','y':'Y','z':'S'}
def limpia(w): return re.sub('[^a-zñ]','',w.lower().translate(str.maketrans('áéíóúü','aeiouu')))
def sonidos_de(w):
    if set(w)<=set('sh'): return 'SH'
    w=re.sub('gu(?=[ei])','g',w.replace('qu','k').replace('ch','C').replace('ll','y').replace('rr','r'));o=[]
    for i,c in enumerate(w):
        s=w[i+1:i+2]
        if c in VOC:o.append(VOC[c])
        elif c=='C':o.append('CH')
        elif c=='c':o.append('S' if s and s in 'ei' else 'K')
        elif c=='g':o.append('HH' if s and s in 'ei' else 'G')
        elif c=='y' and (len(w)==1 or i==len(w)-1):o.append('IY')
        elif c!='h':o.append(SIMPLE[c])
    return ' '.join(o)
if __name__=='__main__':
    m=get_model_path('en-us')
    for g in json.load(open(f'{AQUI}/{sys.argv[1]}.json')):
        f=f"{AQUI}/voz/{g['esc']}"
        if not os.path.exists(f+'.mp3'): continue
        v=np.pad(leer(f+'.mp3',g.get('pausa')),(SR//5,SR//5));n=len(v)//3;v=v[:n*3].reshape(-1,3).mean(1) # a 16 kHz, con silencio en las puntas
        v=(np.clip(v*1.5,-1,1)*32767).astype('<i2').tobytes()
        ws=[limpia(w) for w in re.sub(r'\[.*?\]','',g['voz']).split()];ws=[w for w in ws if w]
        d=Decoder(hmm=m+'/en-us',lm=None,dict=None,loglevel='FATAL',beam=0,wbeam=0,pbeam=0,maxhmmpf=-1,bestpath=False)
        for w in dict.fromkeys(ws): d.add_word(w,sonidos_de(w),True)
        d.set_align_text(' '.join(ws));d.start_utt();d.process_raw(v,full_utt=True);d.end_utt()
        r=[[s.word,round(s.start_frame/100-.2,2),round(s.end_frame/100-.2,2)] for s in d.seg() if s.word in ws]
        if [x[0] for x in r]!=ws: raise SystemExit(f"{g['esc']}: no se pudo ubicar cada palabra {[s.word for s in d.seg() or []]}")
        for a,b in zip(r,r[1:]): # una «y» suelta se le pega a la frase anterior: va con la que sigue
            if len(a[0])<3 and b[1]-a[2]>.3: a[1],a[2]=round(b[1]-.18,2),b[1]
        json.dump(r,open(f+'.json','w'));print(g['esc'],*(f'{a}@{b}-{c}' for a,b,c in r))
