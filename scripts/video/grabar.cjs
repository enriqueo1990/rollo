// Graba la app de verdad, cuadro por cuadro, en .video/clips/. La hora la maneja el guion: siempre sale igual.
//   node scripts/video/grabar.cjs verso [semilla]
//   node scripts/video/grabar.cjs animo | historia | chat
//   node scripts/video/grabar.cjs amigos [clip…]                (el video de los amigos: ocho clips que se siguen; con nombres, solo esos)
//   node scripts/video/grabar.cjs rulo                          (la bienvenida y el chat de novedades)
//   PANTALLA=llena node scripts/video/grabar.cjs pases [verso|historia|chat]   (Juan 10:27 en dos frases, una historia y un chat, a pantalla completa)
//   PANTALLA=llena node scripts/video/grabar.cjs sigue [foso|sella|noche|grito]   (Daniel y los leones, en cuatro momentos)
//   PANTALLA=llena node scripts/video/grabar.cjs manda   (una respuesta que se borra, compartir Salmos 34:18 y el chat)
//   node scripts/video/grabar.cjs juego camino segundos semilla   (camino desde 0; lo juega el piloto de tests/juego.test.mjs)
//   node scripts/video/grabar.cjs semillas 1                      (qué versículos salen con cada semilla, para elegir)
//   PANTALLA=llena node scripts/video/grabar.cjs camino [salto|toque|aguas|sendas|valle|cayado|menu|tres]   (Camino a casa: tropieza, salta doble, rueda, completa Salmos 23:4 y lo levanta el cayado)
//   PANTALLA=llena node scripts/video/grabar.cjs llegas [busca] | dos   (Explorar y Salmos 42:11; leer Rut con un amigo)
// Necesita la app en el puerto 5199 y la API en el 5198: las levanta hacer.sh.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const RAIZ=path.resolve(__dirname,'../..');fs.mkdirSync(RAIZ+'/.video',{recursive:true});process.chdir(RAIZ+'/.video');
// Para llenar un video vertical, sin el dibujo del teléfono: PANTALLA=llena.
const LLENA=process.env.PANTALLA==='llena',W=390,H=LLENA?693:844,API='http://localhost:5198/',FPS=30;
const api=async(accion,d={})=>{const r=await fetch(API,{method:'POST',body:JSON.stringify({accion,...d})});const s=await r.json();if(!r.ok)throw Object.assign(new Error(accion+': '+s.error),{estado:r.status});return s};
const cuenta=async(usuario,nombre)=>api('registro',{usuario,nombre,clave:'ejemplo-local',edad:true}).catch(()=>api('entrar',{usuario,clave:'ejemplo-local'}));
const base={version:'nbv',nbv:true,aprendio:true,lado:true,temas:[],sonido:false,gestos:true,instalar:9e15,avisosNo:true,sobreNo:true,rachas:false,citas:false,
 juego:{mejor:900,llego:1,caminos:Object.fromEntries(['pastor','perdida','montes','mar','aguilas','lampara','puerta','luz'].map(x=>[x,{mejor:500,llego:1}]))}};
async function abrir(url,{seed=7,disco={},ses,ruta,hora='2026-12-29T23:55:00-03:00'}={}){
  const b=await chromium.launch();const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:LLENA?1080/390:2,hasTouch:true,isMobile:true,locale:'es-AR',timezoneId:'America/Argentina/Buenos_Aires'});
  c.setDefaultTimeout(8000);const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
  await p.addInitScript(({seed,d,ses})=>{let s=seed;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
    if(!localStorage.rollo){localStorage.rollo=JSON.stringify(d);if(ses)localStorage['rollo-cuenta']=JSON.stringify(ses)}
  },{seed,d:{...base,...disco},ses});
  if(ruta)await ruta(p);
  await p.clock.install(hora?{time:new Date(hora)}:{});
  await p.goto('http://localhost:5199/'+url);await p.waitForTimeout(3500);
  await p.addStyleTag({content:'.tostada{display:none!important}*{scrollbar-width:none!important}'});
  return{b,p}}
async function grabar(p,n,total,hechos={}){
  const dir='clips/'+n;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
  await p.clock.pauseAt(await p.evaluate(()=>Date.now()+50));
  for(let f=0;f<total;f++){
    if(hechos[f])await hechos[f]();
    await p.clock.runFor(f%3?33:34);
    await p.evaluate((dt)=>{const v=window.__v??=new WeakSet;for(const a of document.getAnimations()){try{if(!v.has(a)){v.add(a);a.pause();a.currentTime=0}else if(a.playState!=='finished'){const fin=a.effect.getComputedTiming().endTime,t=a.currentTime+dt;t>=fin?a.finish():a.currentTime=t}}catch{}}window.__f=(window.__f??0)+1},1000/FPS);
    await p.screenshot({path:`${dir}/${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:93});
  }}
// Los pasos de un clip: { segundo: acción }. Un toque queda anotado en clips/<clip>.json, para dibujar el dedo donde fue.
async function pasos(p,n,dura,lista){
  const toques=[],h={};
  const poner=(f,x)=>{while(h[f])f++;h[f]=x};
  for(const [s,que,loc,texto] of lista){const f=T(s);
    if(que==='toca')poner(f,async()=>{const l=loc().first(),c=await l.boundingBox();toques.push({t:f/FPS,x:(c.x+Math.min(c.width/2,150))/W,y:(c.y+c.height/2)/H});await l.click()});
    else if(que==='escribe')[...texto].forEach((c,i)=>poner(f+i,()=>p.keyboard.type(c)));
    else if(que==='baja')for(let i=0;i<12;i++)poner(f+i,()=>loc().first().evaluate((e,k)=>{let c=e.parentElement;while(c&&(c.scrollHeight<=c.clientHeight+2||getComputedStyle(c).overflowY==='visible'))c=c.parentElement;c??=document.scrollingElement;const d=e.getBoundingClientRect().bottom-innerHeight*.8;if(d>0)c.scrollTop+=d*k},.28));
    else poner(f,que)}
  await grabar(p,n,T(dura),h);fs.writeFileSync('clips/'+n+'.json',JSON.stringify(toques))}
const sig=(p)=>()=>p.keyboard.press('ArrowDown');
const T=(s)=>Math.round(s*FPS);
const CL={
 async verso(){const{b,p}=await abrir('#p=PSA.23.1&v=nbv',{seed:+(process.argv[3]||7),hora:'2026-11-11T10:00:00-03:00'});
  const h={};for(const s of [1,3,4.5,6,7.5])h[T(s)]=sig(p);await grabar(p,'verso',T(10),h);await b.close()},
 async semillas(){for(let i=+process.argv[3];i<+process.argv[3]+6;i++){const{b,p}=await abrir('#p=PSA.23.1&v=nbv',{seed:i,hora:'2026-11-11T10:00:00-03:00'});const o=[];for(let k=0;k<7;k++){await p.clock.runFor(1200);o.push((await p.locator('.tarjeta:not([inert])').first().innerText()).replace(/\n/g,' ').slice(0,90));await p.keyboard.press('ArrowDown')}console.log(i,o.join(' | '));await b.close()}},
 async animo(){const{b,p}=await abrir('');await p.locator('.nav button').nth(1).click();await p.waitForTimeout(1500);
  await grabar(p,'animo',T(6),{[T(1.5)]:()=>p.getByText('Con ansiedad',{exact:true}).click(),[T(3.5)]:sig(p),[T(4.5)]:sig(p)});await b.close()},
 async historia(){const{b,p}=await abrir('');await p.locator('.nav button').nth(1).click();await p.waitForTimeout(700);await p.locator('.capa[data-vista=explorar]').getByText('Lecturas',{exact:true}).click();await p.waitForTimeout(1500);
  await grabar(p,'historia',T(6),{[T(1)]:()=>p.getByText('La tormenta en el lago').first().click(),[T(2.5)]:sig(p),[T(3.5)]:sig(p),[T(4.5)]:sig(p)});await b.close()},
 async chat(){const u=Date.now().toString(36).slice(-5);const s=await cuenta('sofi','Sofi'),m=await cuenta('mateo.r','Mateo');
  const A={token:s.token,con:'mateo.r'},B={token:m.token,con:'sofi'};
  await api('enviar',{...B,ref:'PSA.23.1',vista:'7.ovejas.4242.nbv'});await api('aceptar',A);
  await api('enviar',{...A,texto:'¡Qué lindo! Gracias 😊'});
  const ses={token:s.token,yo:s.yo??{usuario:'sofi',nombre:'Sofi'}};
  const{b,p}=await abrir('',{ses,hora:null}) /* la hora del servidor es la real */;await p.locator('.nav button').nth(2).click();await p.waitForTimeout(1500);
  await p.locator('.capa[data-vista=mensajes]').getByText('Mateo').first().click();await p.waitForTimeout(2000);
  const e=(q,d)=>async()=>{await api('enviar',{...q,...d});await p.clock.runFor(3000);await p.waitForTimeout(700)};
  await grabar(p,'chat',T(8),{[T(.8)]:e(B,{texto:'Mañana tengo examen 😬'}),[T(2.4)]:e(A,{ref:'ISA.41.10',vista:'6.montes.31.nbv',texto:'Esto es para ti'}),[T(4.4)]:e(B,{texto:'Justo lo que necesitaba'}),[T(5.6)]:e(B,{texto:':rulo-abraza:'})});await b.close()},
 // Sofi es quien mira; Mateo y Lucía, sus amigos. Los clips van en orden: cada uno sigue donde quedó el anterior.
 async amigos(){
  const quiere=process.argv.slice(3),va=(n)=>!quiere.length||quiere.includes(n),clave='ejemplo-local';
  const entra=(usuario,nombre,color)=>api('entrar',{usuario,clave}).catch(async()=>{const x=await api('registro',{usuario,nombre,clave,edad:true});await api('editarPerfil',{token:x.token,nombre,bio:'',color});return api('entrar',{usuario,clave})});
  const S='sofi.ejemplo',M='mateo.ejemplo',U='lucia.ejemplo';
  // El código QR se puede escanear desde el video: lleva al sitio, no a esta prueba.
  const ruta=(p)=>p.route('**/src/invitar.jsx*',async r=>{const x=await r.fetch();let t=await x.text();const a=t;t=t.replace(/invitacionDe\(yo\?\.usuario\)/,"'https://rollobiblia.com/'");if(t===a)throw new Error('invitar.jsx cambió');await r.fulfill({response:x,body:t})});
  const abre=async(donde,url='',mas={})=>{const x=await entra(S,'Sofi',5);const o=await abrir(url,{hora:null,ruta,ses:{token:x.token,yo:x.yo},disco:{historias:{},...mas}});if(donde)await o.p.locator('.nav button').nth(donde).click();await o.p.waitForTimeout(1200);return o};
  const chat=async(p,n)=>{await p.locator('.conversaciones li').filter({hasText:n}).first().click();await p.waitForTimeout(1500)};
  if(va('cuenta')){const{b,p}=await abrir('',{hora:null});await p.locator('.nav button').nth(2).click();await p.waitForTimeout(1200);const q=(n)=>()=>p.locator(`.capa input[name=${n}]`);
   await pasos(p,'cuenta',5,[[.5,'toca',q('nombre')],[.7,'escribe',,'Sofi'],[1.1,'toca',q('usuario')],[1.17,()=>p.keyboard.press('Control+A')],[1.25,'escribe',,S],[1.9,'toca',q('clave')],[2,'escribe',,clave],[2.6,'baja',()=>p.locator('.capa button.boton').first()],[3.05,'toca',q('edad')],[3.6,'toca',()=>p.getByRole('button',{name:'Crear cuenta',exact:true})]]);await b.close();
   const x=await entra(S,'Sofi',5);await api('editarPerfil',{token:x.token,nombre:'Sofi',bio:'',color:5})}
  const m=await entra(M,'Mateo',8),u=await entra(U,'Lucía',7),yo=await entra(S,'Sofi',5);
  if(va('invitar')){const{b,p}=await abre(2);
   await pasos(p,'invitar',5,[[.7,'toca',()=>p.getByRole('button',{name:'Mostrar mi código'})],[2.4,'baja',()=>p.locator('.qr')],[2.8,'baja',()=>p.locator('.qr')]]);await b.close()}
  if(va('aceptar')){await api('enviar',{token:u.token,con:S,ref:'JHN.8.12',vista:'4.lampara.77.nbv'}).catch(()=>{});await api('enviar',{token:m.token,con:S,ref:'PSA.23.1',vista:'7.ovejas.4242.nbv'}).catch(()=>{})}
  if(va('aceptar')){const{b,p}=await abre(2);const a=()=>p.locator('.capa[data-vista=mensajes]').getByRole('button',{name:/^Aceptar a/});
   await pasos(p,'aceptar',4,[[1,'toca',a],[2.7,'toca',()=>p.locator('.rapidas button').filter({hasText:'Lo necesitaba'})]]);await b.close()}
  await api('aceptar',{token:yo.token,con:M});await api('aceptar',{token:yo.token,con:U});
  if(va('enviar')){const{b,p}=await abre(0,'#p=ISA.41.10&v=nbv',{modo:'completo'});
   await pasos(p,'enviar',6,[[.8,'toca',()=>p.locator('.tarjeta:not([inert]) button[aria-label=Compartir]')],[1.9,'toca',()=>p.locator('dialog .caras button').filter({hasText:'Mateo'})],[2.5,'toca',()=>p.locator('dialog textarea')],[2.6,'escribe',,'Pensé en ti, ¡ánimo!'],[4.1,'toca',()=>p.locator('dialog form button.boton').filter({hasText:'Enviar'})]]);await b.close()}
  if(va('hoy')){for(const x of [m,u])await api('ponerHoy',{token:x.token,ref:''}).catch(()=>{});await api('ponerHoy',{token:u.token,ref:'PHP.4.6-7',vista:'4.mar.77.nbv',frase:'Lo leí antes del examen'});await api('ponerHoy',{token:m.token,ref:'PSA.119.105',vista:'7.lampara.42.nbv'});
   const{b,p}=await abre(2);await pasos(p,'hoy',6,[[.8,'toca',()=>p.locator('.fila-hoy button').filter({hasText:'Lucía'})],[2.6,'toca',()=>p.locator('dialog.historia input')],[3.4,'toca',()=>p.getByRole('button',{name:'Reaccionar con 🔥'})]]);await b.close()}
  if(va('juntos')){const{b,p}=await abre(2);await chat(p,'Mateo');
   await pasos(p,'juntos',4,[[.5,'toca',()=>p.getByRole('button',{name:'Leer juntos o pedir oración'})],[1.3,'toca',()=>p.locator('dialog button').filter({hasText:'Leer juntos'})],[2.2,'toca',()=>p.locator('dialog button').filter({hasText:'Rut'})]]);await b.close();
   const l=await api('leerJuntos',{token:yo.token,con:M,plan:'rut'});await api('avance',{token:m.token,id:l.id,dia:0,frase:'Rut se queda cuando podía irse'});await api('avance',{token:yo.token,id:l.id,dia:0,frase:'«Tu pueblo será mi pueblo»'});}
  if(va('leido')){const{b,p}=await abre(2);await chat(p,'Mateo');await pasos(p,'leido',4,[[.5,'toca',()=>p.locator('.lectura-viva')]]);await b.close()}
  if(va('orar')){const{b,p}=await abre(2);await chat(p,'Lucía');
   await pasos(p,'orar',6,[[.9,async()=>{await api('enviar',{token:u.token,con:S,texto:'Mañana operan a mi abuela',oracion:true});await p.clock.runFor(3000);await p.waitForTimeout(700)}],[2.8,'toca',()=>p.locator('.hilo .ore').last()],[4.3,async()=>{await api('enviar',{token:u.token,con:S,texto:':rulo-gracias:'});await p.clock.runFor(3000);await p.waitForTimeout(700)}]]);await b.close()}
 },
 async rulo(){
  {const{b,p}=await abrir('#p=PSA.23.1&v=nbv',{disco:{aprendio:false},hora:'2026-11-11T10:00:00-03:00'});await grabar(p,'bienvenida',T(4));await b.close()}
  const x=await cuenta('sofi.ejemplo','Sofi');const{b,p}=await abrir('',{hora:null,ses:{token:x.token,yo:x.yo},disco:{rulo:{t:Math.floor(Date.now()/1000),desde:1,visto:0}}});
  await p.locator('.nav button').nth(2).click();await p.waitForTimeout(1200);
  await pasos(p,'novedades',4,[[.9,'toca',()=>p.locator('.capa[data-vista=mensajes] button').filter({hasText:'Rulo'})]]);await b.close()},
 async pases(){
  const verso=async()=>{const{b,p}=await abrir('#p=JHN.10.27&v=nbv',{seed:3,hora:'2026-11-11T10:00:00-03:00'});await grabar(p,'pases-verso',T(2.5),{[T(.2)]:sig(p)});await b.close()};
  const historia=async()=>{const{b,p}=await abrir('');await p.locator('.nav button').nth(1).click();await p.waitForTimeout(700);await p.locator('.capa[data-vista=explorar]').getByText('Lecturas',{exact:true}).click();await p.waitForTimeout(900);
   await p.getByText('David y Goliat').first().click();await p.waitForTimeout(1500);
   for(let i=0;i<27;i++){await sig(p)();await p.waitForTimeout(700)}await grabar(p,'pases-historia',T(2),{[T(.3)]:sig(p),[T(1.2)]:sig(p)});await b.close()};
  const chat=async()=>{const s=await cuenta('sofi.ejemplo','Sofi'),m=await cuenta('mateo.ejemplo','Mateo'),A={token:s.token,con:'mateo.ejemplo'},B={token:m.token,con:'sofi.ejemplo'};
   await api('enviar',{...B,ref:'PSA.23.1',vista:'7.ovejas.4242.nbv'}).catch(()=>{});await api('aceptar',A).catch(()=>{});await api('enviar',{...B,texto:'Mañana tengo examen'});
   const{b,p}=await abrir('',{hora:null,ses:{token:s.token,yo:s.yo}});await p.locator('.nav button').nth(2).click();await p.waitForTimeout(1200);await p.locator('.conversaciones li').filter({hasText:'Mateo'}).first().click();await p.waitForTimeout(1500);
   const e=(q,d)=>async()=>{await api('enviar',{...q,...d});await p.clock.runFor(3000);await p.waitForTimeout(600)};
   await grabar(p,'pases-chat',T(2),{[T(.15)]:e(A,{ref:'ISA.41.10',vista:'6.montes.31.nbv'}),[T(1)]:e(B,{texto:':rulo-abraza:'})});await b.close()};
  const cuales={verso,historia,chat},pide=process.argv.slice(3);await Promise.all(Object.keys(cuales).filter(n=>!pide.length||pide.includes(n)).map(n=>cuales[n]()))},
 async sigue(){
  // Cada momento: cuántas frases pasar antes de grabar, cuánto graba y en qué segundos se desliza
  const M={foso:[10,6,[.5,1.4,2.4,3.6]],sella:[17,5,[.4,1.3,2.2]],noche:[23,5.5,[.4,1.3,2.2]],grito:[27,8,[.3,.8,1.3,1.8,2.2,2.6,3]]},pide=process.argv.slice(3);
  await Promise.all(Object.entries(M).filter(([n])=>!pide.length||pide.includes(n)).map(async([n,[antes,dura,toques]])=>{const{b,p}=await abrir('#p=historia:leones&v=nbv');
   for(let i=0;i<antes;i++){await sig(p)();await p.waitForTimeout(700)}await grabar(p,'sigue-'+n,T(dura),Object.fromEntries(toques.map(s=>[T(s),sig(p)])));await b.close()}))},
 async manda(){
  const L=await cuenta('lucia.ejemplo','Lucía'),M=await cuenta('mateo.ejemplo','Mateo'),S=await cuenta('sofi.ejemplo','Sofi'),l={token:L.token,con:'mateo.ejemplo'},m={token:M.token,con:'lucia.ejemplo'};
  for(const[x,q]of[[M,'mateo.ejemplo'],[S,'sofi.ejemplo']]){await api('enviar',{token:L.token,con:q,ref:'PSA.23.1',vista:'7.ovejas.4242.nbv'}).catch(()=>{});await api('aceptar',{token:x.token,con:'lucia.ejemplo'}).catch(()=>{})}
  // La amistad empieza con un pasaje: se saca de la base de prueba, para que en el chat quede solo la conversación.
  require('child_process').execFileSync('php',['-r',"(new PDO('sqlite:rollo.sqlite'))->exec(\"DELETE FROM mensajes WHERE ref='PSA.23.1'\");"]);
  await api('enviar',{...m,texto:'¿Cómo estás?'});await api('enviar',{...l,texto:'Mal. No paro de llorar'});
  const chat=async()=>{const{b,p}=await abrir('',{hora:null,ses:{token:M.token,yo:M.yo}});await p.locator('.nav button').nth(2).click();await p.waitForTimeout(1200);await p.locator('.conversaciones li').filter({hasText:'Lucía'}).first().click();await p.waitForTimeout(1500);return{b,p}};
  // Comparte Sofi, que no sale en pantalla: así el pasaje no aparece antes de tiempo en el chat de Mateo. Su diseño se repite en el chat.
  let vista;
  const envia=async()=>{const{b,p}=await abrir('#p=PSA.34.18&v=nbv',{hora:null,ses:{token:S.token,yo:S.yo}});p.on('request',r=>{const d=r.postData();if(d?.includes('"enviar"'))vista=JSON.parse(d).vista});
   for(let i=0;i<2;i++){await sig(p)();await p.waitForTimeout(800)}
   await pasos(p,'manda-envia',6,[[1,'toca',()=>p.locator('.tarjeta:not([inert]) button[aria-label=Compartir]')],[2.4,'toca',()=>p.locator('dialog .caras button').filter({hasText:'Lucía'})],[3.6,'toca',()=>p.locator('dialog form button.boton').filter({hasText:'Enviar'})]]);await b.close()};
  const duda=async()=>{const{b,p}=await chat();await p.locator('textarea[placeholder=Mensaje]').click();const h={},escribe=(s,t)=>[...t].forEach((c,i)=>h[T(s)+2*i]=()=>p.keyboard.type(c)),borra=(s,n)=>{for(let i=0;i<n;i++)h[T(s)+i]=()=>p.keyboard.press('Backspace')};
   escribe(.2,'Ánimo, ya vas a');borra(1.5,15);escribe(2.2,'Lo siento');borra(3.1,9);await grabar(p,'manda-duda',T(4),h);await b.close()};
  await Promise.all([envia(),duda()]);if(!vista)throw new Error('no se envió el pasaje');
  const{b,p}=await chat(),e=(q,d)=>async()=>{await api('enviar',{...q,...d});await p.clock.runFor(3000);await p.waitForTimeout(600)};
  await pasos(p,'manda-chat',12,[[.4,e(m,{ref:'PSA.34.18',vista})],[3,e(l,{texto:'Gracias. ¿Oras por mí?',oracion:true})],[5,'toca',()=>p.locator('.hilo .ore').last()],[7,e(m,{texto:':rulo-ora:'})],[9.5,e(l,{texto:':rulo-abraza:'})]]);await b.close()},
 // Camino a casa: el piloto juega hasta que le toca tropezar. En clips/<clip>.json queda en qué cuadro pasó cada cosa.
 async camino(){
  // simple: salta sin doble salto; cosas: con qué se cruza, y lejos, dónde empieza; espera: cuánto queda el versículo entero.
  // verso: por dónde empieza; frases: cuántas le faltan para completarlo; cayado: lo lleva puesto; cae: después de cuántos saltos deja de mirar
  const M={salto:{verso:0,cae:1,dura:6},aguas:{verso:1,dura:9},sendas:{verso:2,dura:7},toque:{verso:0,simple:true,dura:7},valle:{verso:3,frases:2,cosas:['lobo'],espera:6,dura:12},cayado:{verso:3,cayado:true,cosas:['lobo'],lejos:960,cae:0,dura:7}},pide=process.argv.slice(3),sem=+(process.env.SEMILLA||2);
  const pil=(()=>{const src=fs.readFileSync(RAIZ+'/tests/juego.test.mjs','utf8');return src.slice(src.indexOf('const copia'),src.indexOf('function jugar')).replace('const copia','const DT = 1/60\nconst copia')})();
  const abre=async(m)=>{const ruta=(p)=>p.route('**/src/juego.jsx*',async r=>{const x=await r.fetch();let t=await x.text();
    const cambia=(a,b)=>{if(!a.test(t))throw new Error('juego.jsx cambió: '+a);t=t.replace(a,b)};
    cambia(/for\s*\(resto \+= dt; resto >= 1 \/ 120; resto -= 1 \/ 120\)\s*\{[\s\S]*?if \(!e\.y\) r\.baja = false;?\s*\}/,`for (resto += dt; resto >= 1/60; resto -= 1/60) { const M = ${JSON.stringify(m)}, P = window.__P ??= {i:0,plan:NADA,pisa:0};
      if (M.frases && !P.f) { P.f = 1; e.frase = e.frases[e.verso] - M.frases } if (M.cayado && !P.c) { P.c = 1; e.cayado = true; e.debeCayado = false; e.eventos.push('cayado') }
      if (M.cosas && !P.k) { P.k = 1; e.debeCayado = false; if (M.lejos) e.proxima = M.lejos; e.tramos = e.tramos.map((z) => ({ ...z, cosas: M.cosas })) }
      if (P.pisa >= (M.cae ?? 1e9)) P.plan = NADA; else if (P.i>=30||(P.plan===NADA&&P.i>=6)||(P.i>4&&!e.saltos&&!e.rueda)){P.plan=piloto(e);P.i=0}
      const n = e.eventos.length; paso(e,1/60,P.plan(P.i++)); const ev = e.eventos.slice(n); P.pisa += ev.filter((z) => z === 'pisa').length; if (ev.includes('rescate')) P.pisa = -1e9; if (M.espera && ev.includes('verso')) e.espera = M.espera; if (ev.length) (window.__ev ??= []).push([window.__f ?? -1, ...ev]) }`);
    cambia(/(r\.e = crear\(\{\s*\.\.\.nivel,)/,'$1 semilla: '+sem+',');cambia(/verso = 0, vuelta = 0, sigue = false/,'verso = '+(m.verso??0)+', vuelta = 0, sigue = false');
    t+='\n'+pil+'\n'+(m.simple?'HACER.splice(2,2)\n':'');await r.fulfill({response:x,body:t})});
   const{b,p}=await abrir('',{ruta,seed:sem,disco:{juego:{mejor:900,llego:1,caminos:{pastor:{mejor:500,llego:1},perdida:{mejor:400,llego:1}}}}});
   await p.locator('.nav button').nth(1).click();await p.waitForTimeout(700);await p.getByText('Camino a casa').first().click();await p.waitForTimeout(1000);return{b,p}};
  await Promise.all(Object.entries(M).filter(([n])=>!pide.length||pide.includes(n)).map(async([n,m])=>{const{b,p}=await abre(m);
   await p.locator('dialog.juego button').filter({hasText:/^1\b/}).first().click().catch(()=>p.locator('dialog.juego button[aria-label*="1"]').first().click());await p.waitForTimeout(400);
   await p.clock.pauseAt(await p.evaluate(()=>Date.now()+50));await p.getByText('Empezar',{exact:true}).click();await p.evaluate(()=>{window.__ev=[];window.__f=0});
   await grabar(p,'camino-'+n,T(m.dura));fs.writeFileSync('clips/camino-'+n+'.json',JSON.stringify(await p.evaluate(()=>window.__ev)));await b.close()}));
  // La hoja de los caminos: uno toca los dos primeros; en la otra, Rulo espera en el tercero.
  const hoja=(n)=>!pide.length||pide.includes(n),camino=(p,n)=>()=>p.locator('dialog.juego button').filter({hasText:new RegExp('^'+n+'$')});
  if(hoja('menu')){const{b,p}=await abre({});await pasos(p,'camino-menu',4,[[.9,'toca',camino(p,2)],[1.7,'toca',camino(p,1)]]);await b.close()}
  if(hoja('tres')){const{b,p}=await abre({});await grabar(p,'camino-tres',T(4));await b.close()}},
 // ¿Cómo llegas hoy?: Explorar, «Sin ganas» y Salmos 42:11. «busca» dice con qué semilla sale primero ese pasaje.
 async llegas(){
  const abre=async(seed)=>{const o=await abrir('',{seed,hora:'2027-02-10T10:00:00-03:00'});await o.p.locator('.nav button').nth(1).click();await o.p.waitForTimeout(1000);return o};
  const opcion=(p,t)=>p.locator('.animos button').filter({hasText:t});
  if(process.argv[3]==='busca'){for(let i=1;i<160;i+=8)await Promise.all([...Array(8)].map(async(_,k)=>{const{b,p}=await abre(i+k);await opcion(p,'Sin ganas').click();await p.waitForTimeout(900);const t=(await p.locator('.tarjeta:not([inert])').first().innerText()).replace(/\n/g,' ').slice(0,60);if(t.includes('42:11'))console.log('SEMILLA',i+k,t);await b.close()}));return}
  const{b,p}=await abre(+(process.env.SEMILLA||1)),sube=async(k)=>p.locator('.animos').evaluate((e,k)=>{let c=e.parentElement;while(c&&(c.scrollHeight<=c.clientHeight+2||getComputedStyle(c).overflowY==='visible'))c=c.parentElement;c??=document.scrollingElement;c.scrollTop+=(e.getBoundingClientRect().top-330)*k},k);
  const sitios={},h=[];for(let i=0;i<16;i++)h.push([.6+i/30,()=>sube(i<15?.24:1)]);
  await pasos(p,'llegas-explora',12,[...h,[1.5,async()=>{for(const t of['Con ansiedad','Triste','Con dudas','Sin ganas']){const c=await opcion(p,t).boundingBox();sitios[t]={x:(c.x+c.width*.6)/W,y:(c.y+c.height*.7)/H}}}],[3,'toca',()=>opcion(p,'Sin ganas')],[5,sig(p)],[6.2,sig(p)],[7.4,sig(p)]]);
  fs.writeFileSync('clips/llegas-sitios.json',JSON.stringify(Object.values(sitios)));await b.close()},
 // Voy por el dos: Sofi lee Rut con Mateo, que ya terminó el primer capítulo.
 async dos(){
  const S=await cuenta('sofi.ejemplo','Sofi'),M=await cuenta('mateo.ejemplo','Mateo'),s={token:S.token,con:'mateo.ejemplo'},m={token:M.token,con:'sofi.ejemplo'};
  await api('enviar',{...m,ref:'PSA.23.1',vista:'7.ovejas.4242.nbv'}).catch(()=>{});await api('aceptar',s).catch(()=>{});
  require('child_process').execFileSync('php',['-r',"(new PDO('sqlite:rollo.sqlite'))->exec(\"DELETE FROM mensajes WHERE ref='PSA.23.1'\");"]);
  await api('enviar',{...s,texto:'¿Leemos Rut?'});await api('enviar',{...m,texto:'¡Dale! Empiezo hoy'});
  const chat=async()=>{const{b,p}=await abrir('',{hora:null,ses:{token:S.token,yo:S.yo}});await p.locator('.nav button').nth(2).click();await p.waitForTimeout(1200);await p.locator('.conversaciones li').filter({hasText:'Mateo'}).first().click();await p.waitForTimeout(1500);return{b,p}};
  {const{b,p}=await chat();await pasos(p,'dos-juntos',5,[[.7,'toca',()=>p.getByRole('button',{name:'Leer juntos o pedir oración'})],[1.7,'toca',()=>p.locator('dialog button').filter({hasText:'Leer juntos'})],[3.4,'toca',()=>p.locator('dialog button').filter({hasText:'Rut'})]]);await b.close()}
  const l=await api('leerJuntos',{...s,plan:'rut'});await api('avance',{token:M.token,id:l.id,dia:0,frase:'Rut se queda cuando podía irse'});await api('enviar',{...m,texto:'Ya voy por el dos. ¿Y tú?'});
  const lee=async()=>{const{b,p}=await abrir('#p=RUT.1.16&v=nbv',{seed:3,hora:null});await grabar(p,'dos-rut',T(9),Object.fromEntries([.5,1,1.5,2,2.5,3].map(x=>[T(x),sig(p)])));await b.close()};
  const marca=async()=>{const{b,p}=await chat();await p.locator('.lectura-viva').first().click();await p.waitForTimeout(1500);
   await pasos(p,'dos-marca',8,[[2,'toca',()=>p.locator('dialog textarea')],[2.3,'escribe',,'Tu pueblo será mi pueblo'],[4.2,'toca',()=>p.getByRole('button',{name:'Ya lo leí',exact:true})]]);await b.close()};
  await Promise.all([lee(),marca()])},
 async juego(){const n=+process.argv[3]||0,q=+(process.argv[4]||4),sem=+(process.argv[5]||1);
  const src=fs.readFileSync(RAIZ+'/tests/juego.test.mjs','utf8');const pil=src.slice(src.indexOf('const copia'),src.indexOf('function jugar')).replace('const copia','const DT = 1/60\nconst copia');
  const ruta=(p)=>p.route('**/src/juego.jsx*',async r=>{const x=await r.fetch();let t=await x.text();const a=t.length;
   t=t.replace(/for\s*\(resto \+= dt; resto >= 1 \/ 120; resto -= 1 \/ 120\)\s*\{[\s\S]*?if \(!e\.y\) r\.baja = false;?\s*\}/,`for (resto += dt; resto >= 1/60; resto -= 1/60) { const P = window.__P ??= {i:0,plan:NADA}; if (P.i>=30||(P.plan===NADA&&P.i>=6)||(P.i>4&&!e.saltos&&!e.rueda)){P.plan=piloto(e);P.i=0} paso(e,1/60,P.plan(P.i++)); if(e.eventos.length)(window.__ev??=[]).push([window.__f??0,...e.eventos]) }`);
   const k=t.length;t=t.replace(/(r\.e = crear\(\{\s*\.\.\.nivel,)/,'$1 semilla: '+sem+',');if(t.length===k)console.log('NO SEMILLA');
   if(t.length===a||!t.includes('piloto(e)'))console.log('NO PARCHE');t+='\n'+pil+'\n';await r.fulfill({response:x,body:t})});
  const{b,p}=await abrir('',{ruta,seed:sem,disco:{juego:{mejor:900,llego:1,caminos:Object.fromEntries(fs.readFileSync(RAIZ+'/src/datos/niveles.js','utf8').match(/id: '(\w+)'/g).map(x=>[x.slice(5,-1),{mejor:500,llego:1}]))}}});
  await p.locator('.nav button').nth(1).click();await p.waitForTimeout(700);await p.getByText('Camino a casa').first().click();await p.waitForTimeout(1000);
  if(n){const x=await p.$$eval('dialog.juego button',l=>l.map(y=>y.ariaLabel||y.innerText));if(process.argv[6])console.log(x);
   await p.locator('dialog.juego button').filter({hasText:new RegExp('^'+(n+1)+'\\b')}).first().click().catch(()=>p.locator(`dialog.juego button[aria-label*="${n+1}"]`).first().click());await p.waitForTimeout(500)}
  await p.getByText('Empezar',{exact:true}).click();
  await p.clock.runFor(1800);await p.waitForTimeout(100);await p.evaluate(()=>{window.__ev=[];window.__f=0});
  await grabar(p,'juego'+n,T(q));fs.writeFileSync('clips/juego'+n+'.json',JSON.stringify(await p.evaluate(()=>window.__ev)));await b.close()},
};
CL[process.argv[2]]().catch(e=>{console.log('FALLO',process.argv[2],e.message.slice(0,600));process.exit(1)});
