// Lo común a los videos de la serie de Rulo: su dibujo, el globo, la boca, la mano y las grabaciones de la app. render.cjs lo mete en cada página.
const V=document.querySelector('#v');
const el=(c,h='')=>{const e=document.createElement('div');if(c[0]==='#')e.id=c.slice(1);else e.className=c;e.innerHTML=h;V.append(e);return e};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),p=(t,a,d)=>cl((t-a)/d);
const out=x=>1-(1-x)**4,io=x=>x<.5?4*x**3:1-(-2*x+2)**3/2,back=x=>x<=0?0:x>=1?1:1+2.9*(x-1)**3+1.9*(x-1)**2;
const azar=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
function oveja(){const e=el('oveja'),r=e.attachShadow({mode:'open'});r.append(document.querySelector('#t').content.cloneNode(true));const $=s=>r.querySelector(s);
  {/*RULO_JS*/}
  return{e,r,$,svg:$('#rulo')}}
const S=GUION.map((g,i)=>({...g,globos:TI.globos[i],en:TI.globos[i].map(x=>x[0][0]),a:TI.desde[i],d:TI.dura[i],b:TI.desde[i+1]??TI.total+1}));
const Q=Object.fromEntries(S.map(s=>[s.esc,s])),fin=s=>s.a+s.antes+s.d;
const loma=(a,b)=>`<svg viewBox="0 0 1080 1920"><path fill="${a}" d="M0 1350C220 1220 420 1260 620 1330S960 1370 1080 1240V1920H0Z"/><path fill="${b}" d="M0 1640C240 1560 520 1560 720 1620S980 1650 1080 1590V1920H0Z"/></svg>`;
// La mano: la punta del dedo está en 0,0.
const pon_mano=()=>el('#mano',`<svg viewBox="0 0 520 900" width="520" height="900" style="overflow:visible"><g transform="rotate(-24)" stroke="#0c2238" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"><path d="M-74 560H250V1300H-74Z" fill="#ff8a5c"/><path d="M-46 42A46 46 0 0 1 46 42V300Q60 262 104 268Q142 274 144 312Q160 286 196 296Q228 306 228 344Q246 330 270 346Q292 362 290 400V500Q286 610 200 640H20Q-50 620 -92 520L-150 404Q-168 362 -134 344Q-104 332 -78 366L-46 412Z" fill="#c98a5e"/><path d="M46 300V400M144 312V404M228 344V412" fill="none"/><path d="M-22 40A22 22 0 0 1 22 40V52Q0 64 -22 52Z" fill="#f0c4a0" stroke="none"/><rect x="-92" y="600" width="360" height="76" rx="30" fill="#fff6e3"/></g></svg>`);
// Las palabras que faltan decir se ven apenas: el globo nunca queda vacío ni con el texto corrido.
const palabras=(txt,ini,t)=>{let n=0;return txt.split('|').map(l=>`<span class="l">${l.split(' ').map(w=>{const q=p(t,ini[n++]-.06,.14);return `<span class="w" style="transform:scale(${1+.09*Math.sin(q*Math.PI)});opacity:${.2+.8*q}">${w}</span>`}).join('')}</span>`).join('')};
const dibuja=(o,cls,x,y,E,t,des=0)=>{o.svg.setAttribute('class',cls);Object.assign(o.e.style,{left:x-200*E+'px',top:y-416*E+'px',width:400*E+'px',height:440*E+'px'});
  for(const an of o.r.getAnimations()){an.pause();an.currentTime=an.animationName==='enrolla'?2000:(t+des)*1000}};
const mz=(a,b,k)=>a+(b-a)*k;

async function pone(k,f){if(visto[k]!==f){const i=app[k].firstChild;i.src=visto[k]=f;await i.decode()}}
const toma=(c,z,n)=>`clips/${c}/${String(Math.round(cl(Math.floor(z*30+.01),0,n-1))).padStart(4,'0')}.jpg`;

// La boca: abierta mientras suena la voz.
function boca(o,t,feliz){const b=TI.boca[Math.round(t*30)]??0,$=o.$,A=$('#boca-abierta');
  if(feliz){A.style.cssText='';$('#boca').style.display=$('#boca-picara').style.display=''}
  else{A.style.cssText=`display:${b>0?'block':'none'};transform-box:fill-box;transform-origin:50% 0;transform:scale(${.8+.2*b},${.35+.75*b})`;$('#boca').style.display=b>0?'none':'block';$('#boca-picara').style.display='none'}
  $('#papelitos').style.display='none'}
// El globo de la escena s: entra con su primera palabra y se va «queda» segundos después de la última, cuando entra el siguiente o en «hasta».
// La punta va hacia abajo, a un costado o arriba, según dónde esté Rulo. x es el centro de Rulo; con la punta a un costado, ese borde del globo.
function habla(globo,s,t,{x,y,letra,punta='abajo',queda=.5,hasta=s.b}){
  const v0=s.a+s.antes,gs=s.texto.split('||');let j=-1;while(j+1<gs.length&&t>=v0+s.en[j+1]-.12)j++;
  const e0=j<0?0:v0+s.en[j]-.12,e1=j<0?0:Math.min(j+1<gs.length?v0+s.en[j+1]-.12:hasta,v0+s.globos[j].at(-1)[1]+(j+1<gs.length?.6:queda)),on=j>=0&&t<e1;
  globo.style.display=on?'':'none';if(!on)return;
  const z=back(p(t,e0,.22)),sale=p(t,e1-.1,.1);
  globo.innerHTML=palabras(gs[j],s.globos[j].map(w=>v0+w[0]),t)+'<svg viewBox="0 0 92 72"><path d="M6 0H86Q70 44 22 70Q34 36 6 0Z" fill="#fff"/></svg>';
  globo.style.top=y+'px';globo.style.fontSize=letra+'px';
  // Se acerca a Rulo sin salirse de la pantalla, y la punta sale siempre del globo, lejos de las esquinas.
  const W=globo.offsetWidth,alto=globo.offsetHeight,cola=globo.querySelector('svg').style,gira=`rotate(${(1-z)*-6}deg)`,esc=z*(1-sale);
  if(punta==='derecha'){globo.style.left=x-W/2+'px';globo.style.transformOrigin='108% 50%';globo.style.transform=`translateX(-50%) scale(${esc}) ${gira}`;Object.assign(cola,{left:W-14+'px',top:alto/2-36+'px',bottom:'auto',transform:'rotate(-90deg)'});return}
  if(punta==='izquierda'){globo.style.left=x+W/2+'px';globo.style.transformOrigin='-8% 50%';globo.style.transform=`translateX(-50%) scale(${esc}) ${gira}`;Object.assign(cola,{left:'-78px',top:alto/2-36+'px',bottom:'auto',transform:'rotate(90deg) scaleX(-1)'});return}
  const cx=cl(x,W/2+40,1040-W/2),pu=cl(x-cx,-(W/2-110),W/2-110);
  globo.style.left=cx+'px';globo.style.transformOrigin=`calc(50% + ${pu}px) ${punta==='arriba'?-10:110}%`;globo.style.transform=`translateX(-50%) scale(${esc}) ${gira}`;
  cola.left=`calc(50% + ${pu-46}px)`;if(punta==='arriba')Object.assign(cola,{top:'-62px',bottom:'auto',transform:'scaleY(-1)'})}
// Las patas delante de la cara, con borde claro para que se vean: «tapa» le cubre la boca con las dos, «calla» se lleva una a la boca y «muestra» señala hacia arriba. De 0 a 1.
function patas(o,t,{tapa=0,calla=0,muestra=0}){
  if(!o.$('#tapa'))o.$('#todo').insertAdjacentHTML('beforeend','<g id="tapa" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>');
  for(const id of ['#brazo-i','#brazo-d'])o.$(id).style.display=tapa||(id==='#brazo-d'&&(calla||muestra))?'none':'';
  o.$('#tapa').innerHTML=tapa?[-1,1].map(d=>{const L=`M${200+d*88} 292Q${200+d*mz(130,96,tapa)} ${mz(340,262,tapa)} ${200+d*mz(140,13,tapa)} ${mz(370,236,tapa)}`;return `<path d="${L}" stroke="#fff6e3" stroke-width="38"/><path d="${L}" stroke="#0c2238" stroke-width="25"/>`}).join(''):calla||muestra?(()=>{const m=Math.min(1,muestra),b=muestra*(1+.05*Math.sin(t*7)),L=muestra?`M288 292Q${mz(330,335,m)} ${mz(262,230,m)} ${mz(300,330,m)} ${292-140*b}`:`M288 292Q${mz(330,300,calla)} ${mz(340,262,calla)} ${mz(340,202,calla)} ${mz(370,222,calla)}`;return `<path d="${L}" stroke="#fff6e3" stroke-width="38"/><path d="${L}" stroke="#0c2238" stroke-width="25"/>`})():'';}
