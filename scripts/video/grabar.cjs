// Graba la app de verdad, cuadro por cuadro, en .video/clips/. La hora la maneja el guion: siempre sale igual.
//   node scripts/video/grabar.cjs verso [semilla]
//   node scripts/video/grabar.cjs animo | historia | chat
//   node scripts/video/grabar.cjs juego camino segundos semilla   (camino desde 0; lo juega el piloto de tests/juego.test.mjs)
//   node scripts/video/grabar.cjs semillas 1                      (qué versículos salen con cada semilla, para elegir)
// Necesita la app en el puerto 5199 y la API en el 5198: las levanta hacer.sh.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const RAIZ=path.resolve(__dirname,'../..');fs.mkdirSync(RAIZ+'/.video',{recursive:true});process.chdir(RAIZ+'/.video');
const W=390,H=844,API='http://localhost:5198/',FPS=30;
const api=async(accion,d={})=>{const r=await fetch(API,{method:'POST',body:JSON.stringify({accion,...d})});const s=await r.json();if(!r.ok)throw Object.assign(new Error(accion+': '+s.error),{estado:r.status});return s};
const cuenta=async(usuario,nombre)=>api('registro',{usuario,nombre,clave:'ejemplo-local',edad:true}).catch(()=>api('entrar',{usuario,clave:'ejemplo-local'}));
const base={version:'nbv',nbv:true,aprendio:true,lado:true,temas:[],sonido:false,gestos:true,instalar:9e15,avisosNo:true,sobreNo:true,rachas:false,citas:false,
 juego:{mejor:900,llego:1,caminos:Object.fromEntries(['pastor','perdida','montes','mar','aguilas','lampara','puerta','luz'].map(x=>[x,{mejor:500,llego:1}]))}};
async function abrir(url,{seed=7,disco={},ses,ruta,hora='2026-12-29T23:55:00-03:00'}={}){
  const b=await chromium.launch();const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'es-AR',timezoneId:'America/Argentina/Buenos_Aires'});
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
