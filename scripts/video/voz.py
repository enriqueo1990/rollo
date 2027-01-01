# Le pide a ElevenLabs la voz de Rulo: una grabación por línea del guion, en scripts/video/voz/. No repite las que ya están.
#   python3 scripts/video/voz.py pases          (gasta créditos de la cuenta)
# Ajustes: modelo eleven_v3, español, semilla 7, mp3 de 44,1 kHz y 128 kbps; el resto, como viene la voz. La actuación va entre corchetes en rulo.json.
# La clave no va aquí: en la nube la pone el entorno; en otra computadora, ELEVENLABS_API_KEY.
# Para que Rulo suene siempre igual, VOZ y MODELO no se cambian entre videos.
import hashlib,json,os,subprocess,sys
AQUI=os.path.dirname(os.path.abspath(__file__));SALE=os.path.join(AQUI,'voz');os.makedirs(SALE,exist_ok=True)
VOZ=os.environ.get('RULO_VOZ','4iF0AGH0zw7LlGU0xWqX') # Diego Casta - Playful Cartoon Character, de la biblioteca de voces.
MODELO='eleven_v3'
for g in json.load(open(os.path.join(AQUI,(sys.argv[1] if len(sys.argv)>1 else 'rulo')+'.json'))):
    if g.get('calla'): continue
    # «voz» es lo mismo que el globo, con indicaciones de actuación entre corchetes
    b=json.dumps({'text':g.get('voz') or g['texto'].replace('|',' '),'model_id':MODELO,'language_code':'es','seed':g.get('toma',7)})
    f=os.path.join(SALE,g['esc']+'.mp3');marca=hashlib.sha1((VOZ+b).encode()).hexdigest()
    if os.path.exists(f) and os.path.exists(f+'.txt') and open(f+'.txt').read()==marca: continue
    cmd=['curl','-sS','-m','90','--retry','3','-o',f,'-w','%{http_code}','-H','Content-Type: application/json','-d',b,f'https://api.elevenlabs.io/v1/text-to-speech/{VOZ}?output_format=mp3_44100_128']
    if os.environ.get('ELEVENLABS_API_KEY'): cmd[1:1]=['-H','xi-api-key: '+os.environ['ELEVENLABS_API_KEY']]
    r=subprocess.run(cmd,capture_output=True,text=True)
    if r.stdout!='200':
        m=open(f,'rb').read()[:400] if os.path.exists(f) else r.stderr
        if os.path.exists(f): os.remove(f)
        raise SystemExit(f"{g['esc']}: {r.stdout} {m}")
    open(f+'.txt','w').write(marca);print(g['esc'],'listo')
