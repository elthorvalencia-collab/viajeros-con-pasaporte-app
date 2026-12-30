"use strict";
/* Viajeros con Pasaporte v1.6 — código original © 2026 Héctor Valencia.
   Rutas históricas generalizadas y con retraso protector. Sin ubicación en vivo,
   sin predicciones, sin llaves ni rastreo. Todo se calcula en el celular. */

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const TAMPICO={lat:22.2331,lon:-97.8611,name:"Tampico, Tamaulipas"};
const COLORS=["#ff6b5e","#f2b33d","#12a594","#7c5cff","#ff8fab","#2f9e44","#1971c2","#e8590c","#0ca678","#d6336c","#f08c00","#4c6ef5"];
const TYPE_DEFS=[
 {key:"todos",emoji:"🌎",es:"Todos",en:"All"},
 {key:"ballenas",emoji:"🐋",es:"Ballenas",en:"Whales",match:/ballena|whale|cachalote|sperm|orca|jorobada|humpback|azul|blue whale|gris|gray whale|minke|rorcual/i},
 {key:"aves",emoji:"🕊️",es:"Aves",en:"Birds",match:/ave|bird|aguja|godwit|albatros|gaviota|gull|fragata|frigate|petrel|golondrina|tern|pel[ií]cano|pelican|playero|knot|calidris|grulla|crane|grus|garza|heron|pato|duck|ganso|goose|cisne|swan|[áa]guila|eagle|halc[oó]n|falcon|ping[uü]ino|penguin/i},
 {key:"tortugas",emoji:"🐢",es:"Tortugas",en:"Turtles",match:/tortuga|turtle|caguama|loggerhead|verde|green turtle|carey|hawksbill|la[uú]d|leatherback|golfina|olive ridley/i},
 {key:"tiburones",emoji:"🦈",es:"Tiburones",en:"Sharks",match:/tibur[oó]n|shark|blanco|great white|tigre|tiger shark|martillo|hammerhead|ballena tibur|whale shark/i},
];
const I18N={
 es:{heroEyebrow:"Rutas reales · Ciencia abierta · Sin ubicación en vivo",heroTitle:"Cada animal lleva su pasaporte",
 heroSub:"Sigue viajes históricos de ballenas, aves y tortugas rastreados por estudios científicos. Las rutas van generalizadas y con retraso para proteger a cada viajero.",
 explore:"EXPLORAR →",whoTravels:"¿Quién viaja hoy contigo?",moreWays:"Más formas de explorar",
 exploreTitle:"Explorar viajeros",mapTitle:"Mapa de rutas",navHome:"Inicio",navExplore:"Explorar",navMap:"Mapa",navChallenge:"Reto",navPassport:"Mi pasaporte"},
 en:{heroEyebrow:"Real routes · Open science · No live location",heroTitle:"Every animal carries a passport",
 heroSub:"Follow historical journeys of whales, birds and turtles tracked by scientific studies. Routes are generalized and delayed to protect each traveler.",
 explore:"EXPLORE →",whoTravels:"Who travels with you today?",moreWays:"More ways to explore",
 exploreTitle:"Explore travelers",mapTitle:"Route map",navHome:"Home",navExplore:"Explore",navMap:"Map",navChallenge:"Challenge",navPassport:"My passport"},
};

const state={
 data:null,travelers:[],sources:{},filter:"todos",query:"",sort:"distance",
 view:"loading",currentId:null,lang:localStorage.getItem("vcp_lang")||"es",
 profile:null,profileData:null,mapTiles:false,challengeDate:null,
 play:{idx:0,timer:null,speed:1,playing:false},
};
const t=k=>(I18N[state.lang]&&I18N[state.lang][k])||I18N.es[k]||k;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtKm=km=>km>=1000?Math.round(km).toLocaleString("es-MX")+" km":Math.round(km)+" km";
const fmtDate=iso=>{const d=new Date(iso);return isNaN(d)?String(iso||"—"):d.toLocaleDateString(state.lang==="en"?"en-US":"es-MX",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});};
function toast(msg){const el=$("#toast");el.textContent=msg;el.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>el.hidden=true,3400);}
function haversine(a,b){const R=6371,r=Math.PI/180;const dLa=(b[0]-a[0])*r,dLo=(b[1]-a[1])*r;
 const h=Math.sin(dLa/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)));}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36).toUpperCase();}
function seededRand(seed){let h=2166136261;for(const c of seed){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
 return()=>{h=Math.imul(h^h>>>15,2246822519);h^=h>>>13;return (h>>>0)/4294967296;};}
function todayKey(d=new Date()){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}

/* ---------- Perfiles locales (PIN con sal + SHA-256, nunca PIN plano) ---------- */
const LS_PROFILES="vcp_v11_profiles",LS_SESSION="vcp_v11_session",LS_PRICES="vcp_v11_prices",LS_SETTINGS="vcp_v11_settings";
const loadJSON=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??f;}catch{return f;}};
const saveJSON=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const getProfiles=()=>loadJSON(LS_PROFILES,[]);
const blankData=()=>({favorites:[],stamps:{},album:[],points:0,streak:0,lastChallenge:"",challengeLog:{},settings:{sound:false}});
const profileDataKey=id=>"vcp_v11_data_"+id;
function loadProfileData(id){const d=Object.assign(blankData(),loadJSON(profileDataKey(id),{}));d.settings=Object.assign({sound:false},d.settings);return d;}
function persistData(){if(state.profile)saveJSON(profileDataKey(state.profile.id),state.profileData);}
async function hashPin(pin,salt){
 if(!crypto?.subtle)throw new Error("WebCrypto no disponible en este navegador; abre la app desde su enlace seguro (https) para crear cuenta con PIN.");
 const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+":"+pin));
 return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
function newSalt(){const a=new Uint8Array(16);crypto.getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,"0")).join("");}
function setActiveProfile(p){state.profile=p;state.profileData=p?loadProfileData(p.id):blankData();
 if(p)localStorage.setItem(LS_SESSION,p.id);else localStorage.removeItem(LS_SESSION);
 const av=$("#profileAvatar");
 if(p&&p.photo){av.innerHTML=`<img class="profile-photo" src="${esc(p.photo)}" alt="">`;}else av.textContent=p?p.avatar:"🧭";
 $("#profileName").textContent=p?p.name:"Invitado";
 if(typeof renderHomeEntry==="function")renderHomeEntry();}
function ensureGuest(){
 let profiles=getProfiles();const sid=localStorage.getItem(LS_SESSION);
 let active=profiles.find(p=>p.id===sid);
 if(!active){active=profiles.find(p=>p.type==="guest");}
 if(!active){active={id:"guest-"+Date.now().toString(36),name:"Invitado",type:"guest",avatar:"🧭",created:new Date().toISOString()};
  profiles.push(active);saveJSON(LS_PROFILES,profiles);}
 setActiveProfile(active);
}

/* ---------- Entrada v1.3: invitado / PIN / WhatsApp / Google / Facebook (perfiles locales) ---------- */
const AUTH=(typeof window!=="undefined"&&window.VCP_AUTH)||{};
const WEB_APP_URL="https://elthorvalencia-collab.github.io/viajeros-con-pasaporte-app/";
const waMask=phone=>"•••"+String(phone||"").slice(-4);
function profileTypeLabel(x){
 if(x.type==="whatsapp")return "💬 WhatsApp "+waMask(x.phone||x.waLast4);
 if(x.type==="google")return "🌐 Cuenta de Google";
 if(x.type==="facebook")return "📘 Cuenta de Facebook";
 if(x.type==="account")return "🔐 Cuenta local con PIN";
 return "🧭 Invitado";
}
function profileAvatarHTML(x){
 return x.photo?`<img class="profile-photo" src="${esc(x.photo)}" alt="">`:`<span class="avatar">${esc(x.avatar||"🧭")}</span>`;
}
function upsertProfile(prof){
 const profiles=getProfiles();const i=profiles.findIndex(x=>x.id===prof.id);
 if(i>=0)profiles[i]=Object.assign({},profiles[i],prof);else profiles.push(prof);
 saveJSON(LS_PROFILES,profiles);
 const active=profiles.find(x=>x.id===prof.id);
 setActiveProfile(active);renderProfile();renderCards();
 return active;
}
function renderHomeEntry(){
 const el=$("#homeEntry");if(!el)return;const p=state.profile;
 const isAutoGuest=p&&p.type==="guest"&&/^Invitado( \d+)?$/.test(p.name);
 el.innerHTML=`<div class="entry-card">
  <h2>${p?profileAvatarHTML(p)+" Hola, "+esc(p.name):"👋 Entra a tu pasaporte"}</h2>
  <p class="muted" style="margin:.2rem 0 .7rem">${isAutoGuest
   ?"Estás explorando como invitado, sin registro. Entra con tu nombre para guardar tus sellos, favoritos y puntos en tu propio perfil."
   :"Tu perfil guarda tus sellos, favoritos y puntos en este celular, separado de los demás."}</p>
  <p class="muted small" style="margin:.2rem 0 .8rem">🧭 Invitado · 🔐 Usuario con PIN · 💬 WhatsApp · 🌐 Google${AUTH.googleClientId?"":" (en registro)"} · 📘 Facebook${AUTH.facebookAppId?"":" (en registro)"}</p>
  <button class="btn btn-gold btn-big" data-go="profile">🎒 Entrar / cambiar de perfil</button>
 </div>`;
}
const inWebView=()=>location.protocol==="file:"||/;\s*wv\)/.test(navigator.userAgent||"");
function loadScriptOnce(src,id){
 return new Promise((resolve,reject)=>{
  if(document.getElementById(id)){resolve();return;}
  const sc=document.createElement("script");sc.id=id;sc.src=src;sc.async=true;sc.defer=true;
  sc.onload=resolve;sc.onerror=()=>reject(new Error("No se pudo cargar el acceso. Revisa tu conexión."));
  document.head.appendChild(sc);});
}
function decodeJwtPayload(credential){
 const part=String(credential||"").split(".")[1]||"";
 const b64=part.replace(/-/g,"+").replace(/_/g,"/");
 const json=decodeURIComponent(atob(b64).split("").map(c=>"%"+c.charCodeAt(0).toString(16).padStart(2,"0")).join(""));
 return JSON.parse(json);
}
async function enterWithGoogle(){
 if(!AUTH.googleClientId){toast("🌐 Google en registro: todavía estamos registrando la app a nombre de Héctor. Usa invitado, PIN o WhatsApp.");return;}
 if(inWebView()){
  const box=$("#googleBox");
  if(box)box.innerHTML=`<p class="muted small">Google no permite entrar dentro del APK. Abre la versión web segura en tu navegador para entrar con Google, o usa tu cuenta personal / WhatsApp aquí.</p>
   <a class="btn btn-outline" href="${WEB_APP_URL}" target="_blank" rel="noopener">🌐 Abrir versión web segura</a>`;
  toast("🌐 En el APK, Google va por la versión web segura.");
  return;
 }
 try{
  await loadScriptOnce("https://accounts.google.com/gsi/client","google-gsi");
  google.accounts.id.initialize({client_id:AUTH.googleClientId,callback:async resp=>{
   try{
    const info=decodeJwtPayload(resp.credential);
    if(!info.sub)throw new Error("Google no compartió tu identificador.");
    const id="google-"+(await hashPin(String(info.sub),"vcp-google")).slice(0,24);
    upsertProfile({id,name:info.name||"Viajero Google",type:"google",avatar:"🌐",
     email:info.email||"",photo:info.picture||"",created:new Date().toISOString()});
    toast("🎉 ¡Bienvenido, "+(info.name||"viajero")+"! Perfil de Google guardado solo en este celular.");
   }catch(err){toast(err.message);}
  }});
  const box=$("#googleBox");
  if(box){box.innerHTML="";google.accounts.id.renderButton(box,{theme:"outline",size:"large",text:"continue_with",locale:"es",width:280});}
  google.accounts.id.prompt(n=>{
   if(n.isNotDisplayed&&n.isNotDisplayed()||n.isSkippedMoment&&n.isSkippedMoment())
    toast("🌐 Toca el botón de Google para elegir tu cuenta.");
  });
 }catch(err){toast(err.message);}
}
async function enterWithFacebook(){
 if(!AUTH.facebookAppId){toast("📘 Facebook en registro: todavía estamos registrando la app a nombre de Héctor. Usa invitado, PIN o WhatsApp.");return;}
 if(inWebView()){
  const box=$("#facebookBox");
  if(box)box.innerHTML=`<p class="muted small">Facebook puede no permitir entrar dentro del APK. Abre la versión web segura en tu navegador, o usa tu cuenta personal / WhatsApp aquí.</p>
   <a class="btn btn-outline" href="${WEB_APP_URL}" target="_blank" rel="noopener">🌐 Abrir versión web segura</a>`;
  toast("📘 En el APK, Facebook va por la versión web segura.");
  return;
 }
 try{
  await loadScriptOnce("https://connect.facebook.net/es_LA/sdk.js","facebook-jssdk");
  FB.init({appId:AUTH.facebookAppId,cookie:false,xfbml:false,version:"v21.0"});
  FB.login(resp=>{
   if(!resp.authResponse){toast("📘 No se completó la entrada con Facebook.");return;}
   FB.api("/me",{fields:"id,name,email,picture.type(large)"},async datos=>{
    if(!datos||datos.error||!datos.id){toast("📘 Facebook no compartió tu perfil.");return;}
    const id="facebook-"+(await hashPin(String(datos.id),"vcp-facebook")).slice(0,24);
    upsertProfile({id,name:datos.name||"Viajero Facebook",type:"facebook",avatar:"📘",
     email:datos.email||"",photo:(datos.picture&&datos.picture.data&&datos.picture.data.url)||"",
     created:new Date().toISOString()});
    toast("🎉 ¡Bienvenido, "+(datos.name||"viajero")+"! Perfil de Facebook guardado solo en este celular.");
   });
  },{scope:"public_profile,email"});
 }catch(err){toast(err.message);}
}
const settings=()=>Object.assign({largeText:false,highContrast:false,school:false},loadJSON(LS_SETTINGS,{}));
function applySettings(){const s=settings();document.documentElement.classList.toggle("large-text",!!s.largeText);
 document.body.classList.toggle("high-contrast",!!s.highContrast);document.body.classList.toggle("school-mode",!!s.school);}
function saveSetting(k,v){const s=settings();s[k]=v;saveJSON(LS_SETTINGS,s);applySettings();}

/* ---------- Sonido opcional (sin autoplay) ---------- */
let audioCtx=null;
function beep(freq=660){if(!state.profileData?.settings?.sound)return;
 try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
  const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=freq;o.type="sine";
  g.gain.setValueAtTime(.12,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.35);
  o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.36);}catch{}}

/* ---------- Datos ---------- */
async function loadData(){
 $("#view-loading").hidden=false;$("#view-error").hidden=true;
 try{
  let data=null;
  if(location.protocol==="file:"&&window.__TRAVELERS_DATA__)data=window.__TRAVELERS_DATA__;
  else{
   try{
    const res=await fetch("data/travelers.json",{cache:"no-cache"});
    if(!res.ok)throw new Error("HTTP "+res.status);
    data=await res.json();
   }catch(fetchErr){
    if(window.__TRAVELERS_DATA__)data=window.__TRAVELERS_DATA__;
    else throw fetchErr;
   }
  }
  if(!data||!Array.isArray(data.travelers)||!data.travelers.length)throw new Error("El archivo de datos no trae viajeros.");
  state.data=data;state.sources={};(data.sources||[]).forEach(s=>state.sources[s.id]=s);
  state.travelers=data.travelers.map((tr,i)=>enrich(tr,i)).filter(tr=>tr.points.length>1);
  if(!state.travelers.length)throw new Error("Los viajeros no traen puntos de ruta válidos.");
  $("#view-loading").hidden=true;renderAll();const h=location.hash.replace("#","");
  if(h.startsWith("viajero/"))openTraveler(decodeURIComponent(h.slice(8)));
  else showView(h||"home",true);
 }catch(err){
  $("#view-loading").hidden=true;$("#view-error").hidden=false;
  $("#errorMsg").textContent="No pudimos cargar data/travelers.json ("+err.message+"). Revisa tu conexión y vuelve a intentarlo. No inventamos rutas: sin datos reales, no mostramos viajes falsos.";
 }
}
function typeKey(tr){const hay=[tr.type,tr.speciesEs,tr.speciesSci].join(" ");
 // Prioridad: el tiburón ballena es tiburón, no ballena. Sin lista fija de especies.
 if(/tibur[oó]n|shark/i.test(hay))return "tiburones";
 if(/tortuga|turtle/i.test(hay))return "tortugas";
 if(/ave|bird|gaviota|gull|chotacabras|nightjar|aguja|godwit|albatros|fragata|frigate|petrel|golondrina|tern|pel[ií]cano|pelican|playero|knot|calidris|grulla|crane|grus|garza|heron|pato|duck|ganso|goose|cisne|swan|[áa]guila|eagle|halc[oó]n|falcon|ping[uü]ino|penguin/i.test(hay))return "aves";
 if(/ballena|whale|cachalote|sperm|orca|jorobada|humpback|rorcual|minke/i.test(hay))return "ballenas";
 for(const d of TYPE_DEFS.slice(1))if(d.match.test(hay))return d.key;return "otros";}
function typeEmoji(key){return (TYPE_DEFS.find(d=>d.key===key)||{}).emoji||"🐾";}
function enrich(tr,i){
 const pts=(tr.points||[]).filter(p=>Array.isArray(p)&&isFinite(p[0])&&isFinite(p[1]))
   .map(p=>[+p[0],+p[1],p[2]||tr.start||""]).sort((a,b)=>new Date(a[2])-new Date(b[2]));
 let dist=0,maxSeg=0;const cum=[0];
 for(let j=1;j<pts.length;j++){const d=haversine(pts[j-1],pts[j]);dist+=d;maxSeg=Math.max(maxSeg,d);cum.push(dist);}
 const start=tr.start||(pts[0]&&pts[0][2]),end=tr.end||(pts[pts.length-1]&&pts[pts.length-1][2]);
 const days=Math.max(1,Math.round((new Date(end)-new Date(start))/864e5)||1);
 let closest=null;pts.forEach(p=>{const d=haversine(p,[TAMPICO.lat,TAMPICO.lon]);
   if(!closest||d<closest.km)closest={km:d,date:p[2],lat:p[0],lon:p[1]};});
 const lats=pts.map(p=>p[0]);
 return {...tr,points:pts,color:COLORS[i%COLORS.length],typeKey:typeKey(tr),distanceKm:dist,cum,
  durationDays:days,startDate:start,endDate:end,avgPerDay:dist/days,maxSeg,closest,
  latMin:Math.min(...lats),latMax:Math.max(...lats)};
}
const byId=id=>state.travelers.find(x=>x.id===id);
function filtered(){
 let list=state.travelers.filter(tr=>state.filter==="todos"||tr.typeKey===state.filter);
 const q=state.query.trim().toLowerCase();
 if(q)list=list.filter(tr=>[tr.nickname,tr.speciesEs,tr.speciesSci,tr.zone,tr.realId,tr.type].join(" ").toLowerCase().includes(q));
 const sorters={distance:(a,b)=>b.distanceKm-a.distanceKm,duration:(a,b)=>b.durationDays-a.durationDays,
  date:(a,b)=>new Date(b.endDate)-new Date(a.endDate),name:(a,b)=>String(a.nickname).localeCompare(String(b.nickname))};
 return [...list].sort(sorters[state.sort]||sorters.distance);
}
const hasSharks=()=>state.travelers.some(tr=>tr.typeKey==="tiburones");
function sharkCardHTML(){
 if(hasSharks())return "";
 return `<div class="shark-card"><h3>🦈 Tiburones: buscando estudio autorizado</h3>
 <p>Todavía no incluimos rutas de tiburones. Solo publicaremos viajeros de estudios científicos abiertos o con permiso, con su crédito y licencia. En cuanto haya un estudio autorizado, su pasaporte aparecerá aquí. Sin rutas inventadas.</p></div>`;
}
function smartSummary(tr){
 const eq=(tr.distanceKm/42.195).toFixed(0);
 return `Resumen inteligente calculado en tu celular (sin IA en línea, solo con los datos de esta ruta): `+
 `${tr.nickname} recorrió ${fmtKm(tr.distanceKm)} en ${tr.durationDays} días, un promedio de ${fmtKm(tr.avgPerDay)} por día. `+
 `Su tramo más largo entre dos registros fue de ${fmtKm(tr.maxSeg)}. Eso equivale a unos ${eq} maratones. `+
 `Su punto histórico más cercano a Tampico fue el ${fmtDate(tr.closest.date)}, a unos ${fmtKm(tr.closest.km)} (dato del pasado, no su ubicación actual).`;
}

/* ---------- Navegación ---------- */
const VIEWS=["home","explore","map","detail","compare","challenge","profile","school","guardian","diary","sponsors","sources","legal","settings"];
let navStack=[];
function showView(name,replace=false){
 if(!VIEWS.includes(name))name="home";
 if(state.view==="detail"&&name!=="detail")stopPlayback();
 VIEWS.forEach(v=>{$("#view-"+v).hidden=v!==name;});
 $("#view-loading").hidden=true;$("#view-error").hidden=true;
 if(!replace&&state.view!==name&&VIEWS.includes(state.view))navStack.push(state.view);
 state.view=name;
 $$(".bottom-nav button").forEach(b=>b.classList.toggle("active",b.dataset.go===name));
 if(location.hash!=="#"+name)history[replace?"replaceState":"pushState"]({view:name},"","#"+name);
 window.scrollTo({top:0});
 if(name==="map")requestAnimationFrame(()=>drawMainMap());
 if(name==="compare")requestAnimationFrame(renderCompare);
 if(name==="profile")renderProfile();
 if(name==="challenge")renderChallenge();
 if(name==="school")renderSchool();
 if(name==="guardian")renderGuardian();
 if(name==="diary")renderDiary();
 if(name==="sponsors")renderSponsors();
 if(name==="sources")renderSources();
 if(name==="settings")renderSettings();
}
function goBack(){const prev=navStack.pop()||"home";showView(prev,true);history.replaceState({view:prev},"","#"+prev);}
window.addEventListener("popstate",e=>{const v=(e.state&&e.state.view)||location.hash.replace("#","")||"home";
 if(VIEWS.includes(v)&&state.travelers.length)showView(v,true);});


/* Ilustraciones originales por especie (no es el individuo rastreado) */
function speciesImage(tr){
 const hay=[tr.speciesEs,tr.speciesSci,tr.type].join(" ").toLowerCase();
 const map=[[/tibur[oó]n ballena|whale shark|rhincodon/,"tiburon-ballena"],
  [/cachalote|sperm|physeter/,"cachalote"],
  [/ballena azul|blue whale|balaenoptera musculus/,"ballena-azul"],
  [/aleta|fin whale|balaenoptera physalus/,"ballena-aleta"],
  [/caguama|loggerhead|caretta/,"tortuga-caguama"],
  [/tortuga verde|green turtle|chelonia/,"tortuga-verde"],
  [/aguja|godwit|limosa/,"aguja-cafe"],
  [/gaviota|gull|larus/,"gaviota-argentea"],
  [/chotacabras|nightjar|caprimulgus/,"chotacabras"],
  [/[áa]guila|eagle|osprey|pandion|aquila/,"aguila-pescadora"],
  [/charr[aá]n|tern|gelochelidon/,"fragata"],
  [/jorobada|humpback|megaptera/,"ballena-jorobada"],
  [/grulla|whooping crane|grus americana/,"grulla-trompetera"],
  [/playero|red knot|calidris/,"playero-rojizo"],
  [/pel[ií]cano blanco|white pelican|pelecanus erythrorhynchos/,"pelicano-blanco"],
  [/fragata|frigate|fregata/,"fragata"]];
 for(const[re,name]of map)if(re.test(hay))return name;
 return {ballenas:"ballena-aleta",aves:"fragata",tortugas:"tortuga-verde",tiburones:"tiburon"}[tr.typeKey]||"fragata";
}
const speciesImgHTML=(tr,cls="")=>`<img class="${cls}" src="img/${speciesImage(tr)}-400.webp" srcset="img/${speciesImage(tr)}-400.webp 480w, img/${speciesImage(tr)}.webp 1080w" sizes="(max-width:600px) 92vw, 420px" alt="Ilustración de la especie: ${esc(tr.speciesEs||"animal viajero")} (arte original, no es el individuo rastreado)" loading="lazy" decoding="async">`;

/* ---------- Tarjetas y filtros ---------- */
function isFav(id){return state.profileData.favorites.includes(id);}
function toggleFav(id){const f=state.profileData.favorites;const i=f.indexOf(id);
 if(i>=0)f.splice(i,1);else{f.push(id);beep(880);toast("⭐ Guardado en tus favoritos");}
 persistData();renderCards();}
function cardHTML(tr){
 return `<article class="card">
  <div class="card-media">${speciesImgHTML(tr,"card-img")}<span class="img-label">Ilustración de la especie</span>
   <button class="fav-btn" data-fav="${esc(tr.id)}" aria-label="${isFav(tr.id)?"Quitar de favoritos":"Guardar en favoritos"}">${isFav(tr.id)?"⭐":"☆"}</button></div>
  <div class="card-top" style="background:linear-gradient(135deg,${tr.color},#06283d)">
   <h3>${esc(tr.nickname||tr.realId||"Viajero")}</h3>
   <div class="sci">${esc(tr.speciesEs||"")} · <i>${esc(tr.speciesSci||"")}</i></div>
  </div>
  <div class="card-body">
   <div class="stat-chips"><span>🛣️ ${fmtKm(tr.distanceKm)}</span><span>📅 ${tr.durationDays} días</span><span>📍 ${esc(tr.zone||"Zona por confirmar")}</span></div>
   <p class="muted small">${fmtDate(tr.startDate)} → ${fmtDate(tr.endDate)} · Clave real: <strong>${esc(tr.realId||"por confirmar")}</strong></p>
   <button class="btn btn-sea" data-open="${esc(tr.id)}">Ver su pasaporte →</button>
  </div></article>`;
}
function filterRowHTML(){return TYPE_DEFS.map(d=>{
 const n=d.key==="todos"?state.travelers.length:state.travelers.filter(x=>x.typeKey===d.key).length;
 return `<button class="filter-btn ${state.filter===d.key?"active":""}" data-filter="${d.key}">${d.emoji} ${state.lang==="en"?d.en:d.es} (${n})</button>`;}).join("");}
function renderCards(){
 const list=filtered();
 $("#homeCards").innerHTML=state.travelers.slice(0,6).map(cardHTML).join("");
 $("#exploreCards").innerHTML=list.map(cardHTML).join("");
 $("#resultCount").textContent=list.length+" viajero(s)";
 $("#exploreEmpty").innerHTML=list.length?"":(state.filter==="tiburones"?sharkCardHTML():
   `<div class="panel center"><div class="big-emoji">🔎</div><p>No encontramos viajeros con ese filtro o búsqueda.</p>
    <button class="btn btn-outline" id="clearSearch">Limpiar búsqueda y filtros</button></div>`);
 $("#homeShark").innerHTML=state.filter==="tiburones"?sharkCardHTML():"";
 ["#homeFilters","#exploreFilters","#mapFilters"].forEach(s=>{const el=$(s);if(el)el.innerHTML=filterRowHTML();});
 const cs=$("#clearSearch");if(cs)cs.onclick=()=>{state.query="";state.filter="todos";$("#searchInput").value="";renderCards();};
}
function travelerOfDay(){const rnd=seededRand("dia-"+todayKey());
 return state.travelers[Math.floor(rnd()*state.travelers.length)];}
function renderHome(){
 const totalKm=state.travelers.reduce((a,x)=>a+x.distanceKm,0);
 const species=new Set(state.travelers.map(x=>x.speciesSci||x.speciesEs)).size;
 $("#heroStats").innerHTML=`<div><b>${state.travelers.length}</b>${state.lang==="en"?"travelers":"viajeros"}</div>
  <div><b>${fmtKm(totalKm)}</b>${state.lang==="en"?"of real routes":"de rutas reales"}</div>
  <div><b>${species}</b>${state.lang==="en"?"species":"especies"}</div>
  <div><b>${(state.data.sources||[]).length}</b>${state.lang==="en"?"open studies":"estudios abiertos"}</div>`;
 renderHomeEntry();
 const tr=travelerOfDay();
 $("#travelerDay").innerHTML=`<div class="day-card"><div class="day-media">${speciesImgHTML(tr,"day-img")}<span class="img-label">Ilustración de la especie</span></div>
  <div style="flex:1;min-width:200px"><p class="eyebrow">⭐ Viajero del día · ${fmtDate(todayKey())}</p>
  <h2>${esc(tr.nickname)}</h2><p style="margin:.2rem 0">${esc(tr.speciesEs)} · ${fmtKm(tr.distanceKm)} en ${tr.durationDays} días · ${esc(tr.zone||"")}</p></div>
  <button class="btn btn-gold" data-open="${esc(tr.id)}">Abrir pasaporte</button></div>`;
 const menu=[
  ["map","🗺️","Mapa de rutas","Todas las rutas en colores"],
  ["compare","⚖️","Comparar","Dos viajeros frente a frente"],
  ["challenge","🏆","Reto del día","Gana sellos y puntos"],
  ["diary","📔","Diario","Qué pasó en una fecha histórica"],
  ["school","🎓","Modo escuela","Texto grande para proyector"],
  ["guardian","🛡️","Guardián de privacidad","Cómo protegemos a cada animal"],
  ["profile","🎒","Mi álbum","Favoritos, sellos y perfiles"],
  ["sponsors","🤝","Escuelas y patrocinadores","Suma tu escuela o negocio"],
  ["sources","📚","Fuentes","Estudios, licencias y DOI"],
  ["settings","♿","Accesibilidad","Texto grande y alto contraste"],
 ];
 $("#homeMenu").innerHTML=menu.map(m=>`<button class="menu-tile" data-go="${m[0]}"><span>${m[1]}</span>${m[2]}<small>${m[3]}</small></button>`).join("");
}

/* ---------- Motor de mapa (Mercator, tiles OSM o respaldo dibujado) ---------- */
const CONTINENTS=[ // contornos muy simplificados, dibujo original de respaldo
 [[-168,66],[-140,70],[-125,72],[-110,68],[-95,69],[-85,66],[-80,62],[-78,58],[-65,50],[-55,47],[-65,44],[-70,42],[-74,39],[-76,35],[-80,32],[-81,26],[-84,30],[-89,29],[-94,29],[-97,26],[-97,22],[-94,18],[-90,21],[-87,21],[-88,16],[-83,9],[-79,9],[-83,15],[-87,13],[-92,15],[-97,16],[-102,18],[-105,20],[-110,23],[-114,29],[-117,33],[-122,37],[-124,46],[-130,54],[-145,60],[-158,58],[-165,60]],
 [[-79,9],[-72,12],[-64,10],[-52,5],[-44,-3],[-35,-8],[-39,-15],[-40,-22],[-48,-26],[-52,-33],[-58,-39],[-65,-41],[-65,-45],[-68,-50],[-68,-55],[-71,-54],[-74,-50],[-73,-44],[-73,-37],[-71,-30],[-70,-20],[-70,-18],[-75,-15],[-77,-12],[-80,-5],[-80,1],[-77,4]],
 [[-17,15],[-10,31],[0,36],[10,37],[11,34],[20,32],[30,31],[32,31],[35,28],[38,22],[40,15],[43,12],[48,11],[51,12],[48,5],[42,-2],[40,-10],[40,-18],[36,-22],[33,-27],[28,-33],[20,-35],[17,-32],[15,-27],[12,-18],[13,-10],[9,-1],[9,4],[4,6],[-8,5],[-13,8]],
 [[-9,43],[-2,44],[0,46],[-5,48],[0,49],[5,50],[8,54],[8,57],[12,56],[18,56],[21,60],[25,66],[30,70],[45,68],[60,69],[75,72],[95,76],[110,74],[130,72],[150,70],[170,67],[178,65],[170,60],[158,52],[142,50],[140,40],[129,33],[122,31],[120,25],[108,12],[104,8],[100,6],[98,10],[94,17],[89,22],[86,20],[80,13],[77,8],[73,20],[68,23],[61,25],[57,27],[52,26],[50,29],[48,30],[44,29],[43,12],[39,21],[35,28],[34,31],[36,36],[30,36],[27,37],[23,36],[19,42],[15,38],[12,44],[7,44],[3,43],[-2,37],[-6,36],[-9,37]],
 [[113,-22],[114,-28],[115,-34],[118,-35],[124,-33],[130,-32],[136,-35],[140,-38],[145,-38],[150,-37],[153,-27],[153,-22],[149,-20],[146,-19],[142,-11],[142,-14],[136,-12],[132,-11],[126,-14],[122,-17],[118,-20]],
 [[-45,60],[-42,65],[-50,70],[-55,71],[-58,76],[-45,80],[-30,82],[-20,76],[-22,70],[-32,68],[-40,63]],
];
function unwrapPoints(pts){let off=0,prev=null;return pts.map(p=>{let lon=p[1]+off;
 if(prev!==null){while(lon-prev>180){off-=360;lon-=360;}while(lon-prev<-180){off+=360;lon+=360;}}
 prev=lon;return [p[0],lon,p[2]];});}
const mercY=lat=>{const r=Math.max(-85,Math.min(85,lat))*Math.PI/180;return Math.log(Math.tan(Math.PI/4+r/2));};
function makeProjector(w,h,bounds,pad=26){
 const x0=bounds.minLon,x1=bounds.maxLon,y0=mercY(bounds.minLat),y1=mercY(bounds.maxLat);
 const sx=(w-pad*2)/Math.max(1e-6,(x1-x0)*Math.PI/180),sy=(h-pad*2)/Math.max(1e-6,y1-y0);
 const s=Math.min(sx,sy),cx=(x0+x1)/2*Math.PI/180,cy=(y0+y1)/2;
 return {s,cx,cy,w,h,px:(lat,lon)=>[w/2+(lon*Math.PI/180-cx)*s,h/2-(mercY(lat)-cy)*s],
  latLon:(x,y)=>{const lon=(cx+(x-w/2)/s)*180/Math.PI;const my=cy-(y-h/2)/s;
   const lat=(2*Math.atan(Math.exp(my))-Math.PI/2)*180/Math.PI;return [lat,lon];}};
}
function boundsOf(list){let minLat=90,maxLat=-90,minLon=1e9,maxLon=-1e9;
 list.forEach(tr=>unwrapPoints(tr.points).forEach(p=>{minLat=Math.min(minLat,p[0]);maxLat=Math.max(maxLat,p[0]);
  minLon=Math.min(minLon,p[1]);maxLon=Math.max(maxLon,p[1]);}));
 if(minLon>maxLon)return{minLat:-60,maxLat:75,minLon:-180,maxLon:180};
 const dLat=Math.max(4,(maxLat-minLat)*.12),dLon=Math.max(6,(maxLon-minLon)*.12);
 return{minLat:Math.max(-85,minLat-dLat),maxLat:Math.min(85,maxLat+dLat),minLon:minLon-dLon,maxLon:maxLon+dLon};}
function setupCanvas(cv){const r=cv.getBoundingClientRect();const dpr=Math.min(2,window.devicePixelRatio||1);
 cv.width=Math.max(50,Math.round(r.width*dpr));cv.height=Math.max(50,Math.round(r.height*dpr));
 const ctx=cv.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);return{ctx,w:r.width,h:r.height};}
const tileCache={};
function drawTiles(ctx,proj,onDone){
 const worldPx=proj.s*2*Math.PI;const z=Math.max(1,Math.min(8,Math.round(Math.log2(worldPx/256))));
 const n=2**z,tileWorld=256*n,scale=worldPx/tileWorld;
 const [latTL,lonTL]=proj.latLon(0,0),[latBR,lonBR]=proj.latLon(proj.w,proj.h);
 const x0=Math.floor((lonTL+180)/360*n),x1=Math.floor((lonBR+180)/360*n);
 const yOf=lat=>Math.floor((1-mercY(lat)/Math.PI)/2*n);
 const y0=Math.max(0,yOf(latTL)),y1=Math.min(n-1,yOf(latBR));
 let pending=0,failed=0;
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
  const tx=((x%n)+n)%n,key=z+"/"+tx+"/"+y;
  const lonLeft=x/n*360-180,latTop=(2*Math.atan(Math.exp(Math.PI*(1-2*y/n)))-Math.PI/2)*180/Math.PI;
  const [dx,dy]=proj.px(latTop,lonLeft);const size=256*scale+1;
  const img=tileCache[key];
  if(img&&img.complete&&img.naturalWidth){ctx.drawImage(img,dx,dy,size,size);continue;}
  if(img&&img.dataset.failed){failed++;continue;}
  if(!img){pending++;const im=new Image();im.crossOrigin="anonymous";tileCache[key]=im;
   im.onload=()=>{if(onDone)onDone();};im.onerror=()=>{im.dataset.failed="1";if(onDone)onDone();};
   im.src=`https://tile.openstreetmap.org/${z}/${tx}/${y}.png`;}
 }
 return failed;
}
function drawFallback(ctx,proj){
 const g=ctx.createLinearGradient(0,0,0,proj.h);g.addColorStop(0,"#a8dcea");g.addColorStop(1,"#6fb8cf");
 ctx.fillStyle=g;ctx.fillRect(0,0,proj.w,proj.h);
 ctx.strokeStyle="rgba(255,255,255,.45)";ctx.lineWidth=1;
 for(let lon=-180;lon<=540;lon+=30){const[a]=proj.px(0,lon);if(a>-50&&a<proj.w+50){ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(a,proj.h);ctx.stroke();}}
 for(let lat=-60;lat<=75;lat+=30){const[,b]=proj.px(lat,0);ctx.beginPath();ctx.moveTo(0,b);ctx.lineTo(proj.w,b);ctx.stroke();}
 CONTINENTS.forEach(poly=>{[-360,0,360].forEach(off=>{
  ctx.beginPath();poly.forEach((p,i)=>{const[x,y]=proj.px(p[1],p[0]+off);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
  ctx.closePath();ctx.fillStyle="#f3e5c3";ctx.fill();ctx.strokeStyle="#c9b183";ctx.lineWidth=1.2;ctx.stroke();});});
}
function drawRoutes(ctx,proj,list,opts={}){
 list.forEach(tr=>{const pts=unwrapPoints(tr.points);
  ctx.beginPath();pts.forEach((p,i)=>{const[x,y]=proj.px(p[0],p[1]);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
  ctx.strokeStyle=tr.color;ctx.lineWidth=opts.width||3;ctx.lineJoin="round";ctx.lineCap="round";
  ctx.shadowColor="rgba(0,0,0,.35)";ctx.shadowBlur=2;ctx.stroke();ctx.shadowBlur=0;
  [[pts[0],"#fff"],[pts[pts.length-1],tr.color]].forEach(([p,fill])=>{if(!p)return;
   const[x,y]=proj.px(p[0],p[1]);ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.fillStyle=fill;ctx.fill();
   ctx.lineWidth=2.5;ctx.strokeStyle=tr.color;ctx.stroke();});
  if(opts.marker&&opts.marker.id===tr.id){const p=pts[Math.min(opts.marker.idx,pts.length-1)];
   const[x,y]=proj.px(p[0],p[1]);ctx.beginPath();ctx.arc(x,y,13,0,7);
   ctx.fillStyle="rgba(255,255,255,.85)";ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=tr.color;ctx.stroke();
   ctx.font="17px system-ui";ctx.textAlign="center";ctx.fillText(typeEmoji(tr.typeKey),x,y+6);}
 });
 if(opts.tampico!==false){const[x,y]=proj.px(TAMPICO.lat,TAMPICO.lon);
  ctx.font="bold 12px system-ui";ctx.textAlign="left";ctx.fillStyle="#06283d";
  ctx.beginPath();ctx.arc(x,y,4.5,0,7);ctx.fillStyle="#06283d";ctx.fill();
  ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke();ctx.fillStyle="#06283d";ctx.fillText("★ Tampico",x+8,y+4);}
}
let mapState={zoom:1,panX:0,panY:0,proj:null,list:[]};
function drawMainMap(){
 const cv=$("#mainMap");if(!cv||$("#view-map").hidden)return;
 const{ctx,w,h}=setupCanvas(cv);
 const list=state.filter==="todos"?state.travelers:state.travelers.filter(x=>x.typeKey===state.filter);
 mapState.list=list;
 const b=boundsOf(list.length?list:state.travelers);
 const base=makeProjector(w,h,b);
 const proj={...base,s:base.s*mapState.zoom,
  px:(lat,lon)=>{const[x,y]=base.px(lat,lon);return[w/2+(x-w/2)*mapState.zoom+mapState.panX,h/2+(y-h/2)*mapState.zoom+mapState.panY];},
  latLon:(x,y)=>base.latLon(w/2+(x-mapState.panX-w/2)/mapState.zoom,h/2+(y-mapState.panY-h/2)/mapState.zoom)};
 proj.w=w;proj.h=h;mapState.proj=proj;
 if(state.mapTiles){ctx.fillStyle="#dceef2";ctx.fillRect(0,0,w,h);
  const failed=drawTiles(ctx,proj,()=>{if(state.view==="map")drawMainMap();});
  $("#mapAttrib").innerHTML='© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';
  if(failed>4){drawFallback(ctx,proj);$("#mapAttrib").textContent="Sin tiles disponibles: respaldo dibujado en la app";}
 }else{drawFallback(ctx,proj);$("#mapAttrib").textContent="Mapa de respaldo dibujado en la app (sin internet)";}
 drawRoutes(ctx,proj,list);
 $("#mapLegend").innerHTML=list.map(tr=>`<button data-open="${esc(tr.id)}"><i style="background:${tr.color}"></i>${typeEmoji(tr.typeKey)} ${esc(tr.nickname)}</button>`).join("")
  +(state.filter==="tiburones"&&!list.length?sharkCardHTML():"");
 $("#tilesToggle").textContent=state.mapTiles?"🎨 Ver respaldo dibujado":"🗺️ Usar mapa real (OpenStreetMap)";
}
function drawMiniMap(cv,list,marker){
 if(!cv)return;const{ctx,w,h}=setupCanvas(cv);if(w<60)return;
 const proj=makeProjector(w,h,boundsOf(list),30);proj.w=w;proj.h=h;
 drawFallback(ctx,proj);drawRoutes(ctx,proj,list,{marker,width:3.5});
}

/* ---------- Pasaporte individual ---------- */
function sourceOf(tr){return state.sources[tr.sourceId]||{};}
function doiUrl(src){if(!src.doi)return src.url||"";return /^https?:/.test(src.doi)?src.doi:"https://doi.org/"+src.doi;}
function isCCBY(src){return /cc\s*by/i.test(src.license||"")&&!/cc0|public domain/i.test(src.license||"");}
function trustSealHTML(tr){
 const src=sourceOf(tr);const lic=src.license||"Licencia por confirmar";
 const changes=isCCBY(src)?"Cambios hechos por la app: apodo propio, coordenadas generalizadas a ~0.1°, rutas resumidas y gráficas calculadas. Datos originales sin alterar en su fuente.":"";
 return `<div class="trust-seal" role="note" aria-label="Sello de confianza">
  <div class="seal-badge">🛡️<span>SELLO DE<br>CONFIANZA</span></div>
  <ul>
   <li><strong>Licencia:</strong> ${esc(lic)}${src.licenseUrl?` · <a href="${esc(src.licenseUrl)}" target="_blank" rel="noopener">ver licencia</a>`:""}</li>
   <li><strong>Retraso protector:</strong> ruta histórica, nunca ubicación en vivo.</li>
   <li><strong>Generalización:</strong> coordenadas redondeadas a ~0.1° para proteger al animal.</li>
   ${changes?`<li><strong>Crédito CC BY:</strong> ${esc(src.authors||src.title||"Autores del estudio")} · ${esc(changes)}</li>`:""}
   <li><strong>Fuente:</strong> ${esc(src.title||"Estudio por confirmar")}${src.year?" ("+esc(src.year)+")":""}</li>
  </ul>
  <div class="row wrap gap">
   ${doiUrl(src)?`<a class="btn btn-sea btn-sm" href="${esc(doiUrl(src))}" target="_blank" rel="noopener">🔗 Abrir DOI / fuente</a>
   <button class="btn btn-outline btn-sm" data-copy="${esc(doiUrl(src))}">Copiar enlace DOI</button>`:""}
  </div></div>`;
}
function earnStamp(tr,kind){
 const d=state.profileData;d.stamps[tr.id]=d.stamps[tr.id]||[];
 if(!d.stamps[tr.id].includes(kind)){d.stamps[tr.id].push(kind);
  if(!d.album.includes(tr.id))d.album.push(tr.id);
  d.points+=10;persistData();beep(990);toast("🛂 ¡Sello nuevo en tu álbum! +10 puntos");}
}
function openTraveler(id){const tr=byId(id);if(!tr)return;state.currentId=id;renderDetail(tr);showView("detail");history.replaceState({view:"detail"},"","#viajero/"+encodeURIComponent(id));earnStamp(tr,"visita");}
function twinEquivalences(tr){
 const marathons=tr.distanceKm/42.195,tracks=tr.distanceKm/0.4,earth=tr.distanceKm/40075;
 return `<div class="kv">
  <div><b>${marathons.toFixed(1)}</b>maratones de 42.195 km</div>
  <div><b>${Math.round(tracks).toLocaleString("es-MX")}</b>vueltas a una pista de 400 m</div>
  <div><b>${earth.toFixed(2)}</b>vueltas a la circunferencia de la Tierra</div></div>
  <p class="muted small">Ruta gemela humano–animal: equivalencias calculadas con distancias terrestres conocidas y fijas. Es una comparación de distancia, no el trayecto real del animal por tierra.</p>`;
}
function renderDetail(tr){
 const src=sourceOf(tr);state.play={idx:0,timer:null,speed:1,playing:false};
 const myStamps=state.profileData.stamps[tr.id]||[];
 const dataStamps=(tr.stamps||[]).map(s=>`<span class="stamp">${esc(typeof s==="string"?s:(s.label||s.name||"Sello"))}</span>`).join("");
 $("#detailBody").innerHTML=`
 <div class="passport-media">${speciesImgHTML(tr,"passport-img")}<span class="img-label">Ilustración de la especie · arte original, no es el individuo rastreado</span></div>
 <div class="passport">
  <p class="eyebrow">🛂 Pasaporte de viajero · ${esc(tr.zone||"Zona por confirmar")}</p>
  <h1>${typeEmoji(tr.typeKey)} ${esc(tr.nickname||"Viajero")}</h1>
  <p class="sci">${esc(tr.speciesEs||"")} · <i>${esc(tr.speciesSci||"")}</i></p>
  <div class="passport-grid">
   <div><small>Clave real del estudio</small><strong>${esc(tr.realId||"por confirmar")}</strong></div>
   <div><small>Apodo de la app</small><strong>${esc(tr.nickname||"—")}</strong> (puesto por la app, no por el estudio)</div>
   <div><small>Sexo</small><strong>${esc(tr.sex||"por confirmar")}</strong></div>
   <div><small>Edad</small><strong>${esc(tr.age||"por confirmar")}</strong></div>
   <div><small>Viaje histórico</small><strong>${fmtDate(tr.startDate)} → ${fmtDate(tr.endDate)}</strong></div>
   <div><small>Registros</small><strong>${tr.points.length} puntos generalizados</strong></div>
  </div>
 </div>
 ${trustSealHTML(tr)}
 <div class="panel"><h2>Su historia</h2><p>${esc(tr.story||"Historia por confirmar con el estudio fuente.")}</p>
  <div class="row wrap gap">
   <button class="btn btn-outline btn-sm" id="voiceBtn">🔊 Escuchar resumen</button>
   <button class="btn btn-outline btn-sm" id="voiceStop">⏹ Detener voz</button>
   <button class="btn btn-outline btn-sm" data-fav="${esc(tr.id)}">${isFav(tr.id)?"⭐ En favoritos":"☆ Guardar favorito"}</button>
   <button class="btn btn-outline btn-sm" id="shareBtn">↗ Compartir</button>
   <button class="btn btn-gold btn-sm" id="cardBtn">🖼️ Tarjeta PNG</button>
  </div>
  <p class="notice-card" style="margin:.8rem 0 0">🤖 ${esc(smartSummary(tr))}</p>
 </div>
 <div class="panel"><h2>▶ Reproducir su viaje histórico</h2>
  <div class="map-wrap small-map"><canvas id="detailMap" aria-label="Mapa de la ruta de ${esc(tr.nickname)}"></canvas>
   <div class="map-attrib">Respaldo dibujado · ruta generalizada con retraso</div></div>
  <div class="play-controls">
   <button class="btn btn-sea btn-sm" id="playBtn">▶ Reproducir</button>
   <button class="btn btn-outline btn-sm" id="stepBack" aria-label="Paso anterior">⏮</button>
   <button class="btn btn-outline btn-sm" id="stepFwd" aria-label="Paso siguiente">⏭</button>
   <label>Velocidad <select id="speedSel"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
  </div>
  <input type="range" id="playRange" min="0" max="${tr.points.length-1}" value="0" step="1" aria-label="Avance del viaje" style="width:100%">
  <p id="playInfo" class="muted"></p>
  <div id="diaryEntry"></div>
 </div>
 <div class="panel"><h2>📊 Sus números (calculados de los puntos)</h2>
  <div class="kv">
   <div><b>${fmtKm(tr.distanceKm)}</b>distancia total</div>
   <div><b>${tr.durationDays} días</b>duración del registro</div>
   <div><b>${fmtKm(tr.avgPerDay)}/día</b>promedio diario</div>
   <div><b>${fmtKm(tr.maxSeg)}</b>tramo más largo</div>
   <div><b>${fmtKm(tr.closest.km)}</b>lo más cerca que pasó de Tampico (histórico, ${fmtDate(tr.closest.date)})</div>
   <div><b>${tr.latMin.toFixed(1)}° a ${tr.latMax.toFixed(1)}°</b>latitudes recorridas</div>
  </div>
  <h3>Distancia acumulada en el tiempo</h3>
  <div class="chart-wrap"><canvas id="chartDist" aria-label="Gráfica de distancia acumulada"></canvas></div>
  <h3>Latitud en el tiempo (norte ↑ / sur ↓)</h3>
  <div class="chart-wrap"><canvas id="chartLat" aria-label="Gráfica de latitud en el tiempo"></canvas></div>
  <h3>🐾 Ruta gemela humano–animal</h3>${twinEquivalences(tr)}
 </div>
 <div class="panel"><h2>🛂 Sellos</h2>
  <p class="muted small">Sellos del pasaporte y los que tú ganas explorando (se guardan en tu perfil).</p>
  <div class="stamp-row">${dataStamps}
   <span class="stamp ${myStamps.includes("visita")?"":"locked"}">Visita ${myStamps.includes("visita")?"✓":""}</span>
   <span class="stamp ${myStamps.includes("viaje")?"":"locked"}">Viaje completo ${myStamps.includes("viaje")?"✓":""}</span>
   <span class="stamp ${myStamps.includes("reto")?"":"locked"}">Reto ${myStamps.includes("reto")?"✓":""}</span></div>
 </div>
 <div class="panel"><h2>📚 Fuente, licencia y crédito</h2>
  <p><strong>${esc(src.title||"Estudio por confirmar")}</strong>${src.authors?"<br>"+esc(src.authors):""}${src.year?" · "+esc(src.year):""}</p>
  ${src.study?`<p class="muted">${esc(src.study)}</p>`:""}
  <p>Licencia: <strong>${esc(src.license||"por confirmar")}</strong>
   ${src.licenseUrl?`· <a href="${esc(src.licenseUrl)}" target="_blank" rel="noopener">texto de la licencia</a>`:""}
   ${src.doi?`<br>DOI: <a href="${esc(doiUrl(src))}" target="_blank" rel="noopener">${esc(src.doi)}</a>`:""}
   ${src.url?`<br><a href="${esc(src.url)}" target="_blank" rel="noopener">Página del estudio</a>`:""}</p>
  ${isCCBY(src)?`<p class="muted small">Crédito CC BY: datos de ${esc(src.authors||src.title||"los autores")}, licencia ${esc(src.license)}. Cambios de la app: apodo propio, generalización a ~0.1°, resúmenes y gráficas calculadas.</p>`:""}
  <div class="row wrap gap"><button class="btn btn-outline btn-sm" data-go="compare">⚖️ Comparar con otro viajero</button>
  <button class="btn btn-outline btn-sm" data-go="diary">📔 Abrir su diario</button>
  <button class="btn btn-outline btn-sm" data-go="map">🗺️ Ver en el mapa</button></div>
 </div>`;
 bindDetail(tr);
 requestAnimationFrame(()=>{updatePlayback(tr);drawChart($("#chartDist"),tr.cum,tr.color,"km");
  drawChart($("#chartLat"),tr.points.map(p=>p[0]),"#0b6e8c","°");});
}
function drawChart(cv,values,color,unit){
 if(!cv||!values.length)return;const{ctx,w,h}=setupCanvas(cv);if(w<60)return;
 const min=Math.min(...values),max=Math.max(...values),span=(max-min)||1,pad=34;
 ctx.clearRect(0,0,w,h);ctx.strokeStyle="#dce8ec";ctx.fillStyle="#5b7482";ctx.font="11px system-ui";
 for(let i=0;i<=3;i++){const y=12+(h-36)*i/3;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(w-8,y);ctx.stroke();
  ctx.textAlign="right";ctx.fillText(Math.round(max-span*i/3)+unit,pad-4,y+4);}
 ctx.beginPath();values.forEach((v,i)=>{const x=pad+(w-pad-12)*i/Math.max(1,values.length-1);
  const y=12+(h-36)*(1-(v-min)/span);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
 ctx.strokeStyle=color;ctx.lineWidth=3;ctx.lineJoin="round";ctx.stroke();
 ctx.lineTo(w-12,h-24);ctx.lineTo(pad,h-24);ctx.closePath();
 ctx.fillStyle=color+"33";ctx.fill();
}
function diaryText(tr,idx){
 const p=tr.points[idx];const km=tr.cum[idx];
 return `📔 <strong>Diario · ${fmtDate(p[2])}:</strong> en esta fecha histórica ${esc(tr.nickname)} iba por la zona `+
  `generalizada ${p[0].toFixed(1)}°, ${p[1].toFixed(1)}°, con ${fmtKm(km)} recorridos desde el inicio del registro. `+
  `Es un dato del pasado, redondeado para protegerlo.`;
}
function updatePlayback(tr){
 const idx=Math.min(state.play.idx,tr.points.length-1);state.play.idx=idx;
 const range=$("#playRange");if(range)range.value=idx;
 const p=tr.points[idx];
 const info=$("#playInfo");if(info)info.textContent=`Punto ${idx+1} de ${tr.points.length} · ${fmtDate(p[2])} · zona generalizada ${p[0].toFixed(1)}°, ${p[1].toFixed(1)}° · ${fmtKm(tr.cum[idx])} recorridos`;
 const de=$("#diaryEntry");if(de)de.innerHTML=`<p class="notice-card" style="margin:0">${diaryText(tr,idx)}</p>`;
 drawMiniMap($("#detailMap"),[tr],{id:tr.id,idx});
 if(idx>=tr.points.length-1&&tr.points.length>1)earnStamp(tr,"viaje");
}
function stopPlayback(){if(state.play.timer)clearInterval(state.play.timer);
 state.play.timer=null;state.play.playing=false;const b=$("#playBtn");if(b)b.textContent="▶ Reproducir";}
function bindDetail(tr){
 $("#playBtn").onclick=()=>{
  if(state.play.playing){stopPlayback();return;}
  if(state.play.idx>=tr.points.length-1)state.play.idx=0;
  state.play.playing=true;$("#playBtn").textContent="⏸ Pausa";beep(520);
  const tick=()=>{if(state.play.idx>=tr.points.length-1){stopPlayback();updatePlayback(tr);return;}
   state.play.idx++;updatePlayback(tr);};
  state.play.timer=setInterval(tick,Math.max(90,650/state.play.speed));};
 $("#stepBack").onclick=()=>{stopPlayback();state.play.idx=Math.max(0,state.play.idx-1);updatePlayback(tr);};
 $("#stepFwd").onclick=()=>{stopPlayback();state.play.idx=Math.min(tr.points.length-1,state.play.idx+1);updatePlayback(tr);};
 $("#speedSel").onchange=e=>{state.play.speed=+e.target.value;
  if(state.play.playing){stopPlayback();$("#playBtn").click();}};
 $("#playRange").oninput=e=>{stopPlayback();state.play.idx=+e.target.value;updatePlayback(tr);};
 $("#voiceBtn").onclick=()=>speak(smartSummary(tr));
 $("#voiceStop").onclick=()=>{if("speechSynthesis"in window)speechSynthesis.cancel();};
 $("#shareBtn").onclick=()=>shareText(`${typeEmoji(tr.typeKey)} ${tr.nickname} (${tr.speciesEs}) recorrió ${fmtKm(tr.distanceKm)} en ${tr.durationDays} días. Ruta histórica real de ciencia abierta en Viajeros con Pasaporte.`,location.href);
 $("#cardBtn").onclick=()=>downloadShareCard(tr);
}
function speak(text){
 if(!("speechSynthesis"in window)){toast("Este navegador no trae voz. Puedes leer el resumen en pantalla.");return;}
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);
 u.lang=state.lang==="en"?"en-US":"es-MX";u.rate=.95;speechSynthesis.speak(u);
}
async function shareText(text,url){
 const payload={title:"Viajeros con Pasaporte",text,url};
 if(navigator.share){try{await navigator.share(payload);return;}catch(e){if(e.name==="AbortError")return;}}
 try{await navigator.clipboard.writeText(text+" "+url);toast("📋 Texto copiado para compartir");}
 catch{toast("Copia este texto: "+text);}
}
async function downloadShareCard(tr){
 const cv=document.createElement("canvas");cv.width=1080;cv.height=1350;const c=cv.getContext("2d");
 const g=c.createLinearGradient(0,0,0,1350);g.addColorStop(0,"#0b6e8c");g.addColorStop(1,"#06283d");
 c.fillStyle=g;c.fillRect(0,0,1080,1350);
 c.fillStyle="#f2b33d";c.fillRect(0,0,1080,18);c.fillRect(0,1332,1080,18);
 c.fillStyle="#ffd97a";c.font="800 44px system-ui";c.textAlign="center";
 c.fillText("🛂 VIAJEROS CON PASAPORTE",540,110);
 c.font="150px system-ui";c.fillText(typeEmoji(tr.typeKey),540,300);
 const img=new Image();img.src="img/"+speciesImage(tr)+".webp";
 try{await img.decode();const iw=760,ih=430;c.save();
  c.beginPath();c.roundRect(160,170,iw,ih,36);c.clip();
  const sc=Math.max(iw/img.width,ih/img.height);
  c.drawImage(img,160+(iw-img.width*sc)/2,170+(ih-img.height*sc)/2,img.width*sc,img.height*sc);c.restore();
  c.fillStyle="rgba(6,40,61,.82)";c.beginPath();c.roundRect(160,548,430,44,22);c.fill();
  c.fillStyle="#fff";c.font="700 27px system-ui";c.textAlign="left";
  c.fillText("Ilustración de la especie",186,579);c.textAlign="center";}catch{}
 c.fillStyle="#fff";c.font="900 92px system-ui";c.fillText(tr.nickname||"Viajero",540,700);
 c.font="italic 46px system-ui";c.fillStyle="#7fe0d4";
 c.fillText(`${tr.speciesEs||""} · ${tr.speciesSci||""}`,540,765);
 // ruta mini original
 const pts=unwrapPoints(tr.points);const lats=pts.map(p=>p[0]),lons=pts.map(p=>p[1]);
 const minLa=Math.min(...lats),maxLa=Math.max(...lats),minLo=Math.min(...lons),maxLo=Math.max(...lons);
 c.strokeStyle=tr.color;c.lineWidth=10;c.lineJoin="round";c.setLineDash([2,26]);c.lineCap="round";
 c.beginPath();pts.forEach((p,i)=>{const x=120+840*(p[1]-minLo)/Math.max(1e-6,maxLo-minLo);
  const y=1010-150*(p[0]-minLa)/Math.max(1e-6,maxLa-minLa);i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();c.setLineDash([]);
 c.fillStyle="#fff";c.font="800 54px system-ui";
 c.fillText(`${fmtKm(tr.distanceKm)} en ${tr.durationDays} días`,540,980);
 c.font="42px system-ui";c.fillStyle="#dceef2";
 c.fillText(`${fmtDate(tr.startDate)} → ${fmtDate(tr.endDate)}`,540,1050);
 c.fillText(`Clave real: ${tr.realId||"por confirmar"} · ${tr.zone||""}`,540,1120);
 const src=sourceOf(tr);
 c.font="34px system-ui";c.fillStyle="#ffd97a";
 c.fillText(`Fuente: ${src.license||"ciencia abierta"}${src.doi?" · DOI "+src.doi:""}`,540,1200);
 c.font="36px system-ui";c.fillStyle="#fff";
 c.fillText("Ruta histórica generalizada · © 2026 Héctor Valencia",540,1270);
 cv.toBlob(async blob=>{
  const file=new File([blob],`viajero-${tr.id}.png`,{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
   try{await navigator.share({files:[file],title:"Viajeros con Pasaporte"});return;}catch(e){if(e.name==="AbortError")return;}}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=file.name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast("🖼️ Tarjeta PNG descargada");
 },"image/png");
}

/* ---------- Comparador + carrera justa ---------- */
function renderCompare(){
 const selA=$("#compareA"),selB=$("#compareB");
 if(!selA.options.length){const opts=state.travelers.map(tr=>`<option value="${esc(tr.id)}">${typeEmoji(tr.typeKey)} ${esc(tr.nickname)}</option>`).join("");
  selA.innerHTML=opts;selB.innerHTML=opts;
  selA.value=state.currentId||state.travelers[0].id;
  selB.value=(state.travelers.find(x=>x.id!==selA.value)||state.travelers[0]).id;
  selA.onchange=renderCompare;selB.onchange=renderCompare;}
 const a=byId(selA.value),b=byId(selB.value);if(!a||!b)return;
 requestAnimationFrame(()=>drawMiniMap($("#compareMap"),[a,b]));
 const row=(label,va,vb)=>`<tr><th>${label}</th><td>${va}</td><td>${vb}</td></tr>`;
 const raceMax=Math.max(a.avgPerDay,b.avgPerDay,1);
 const winner=a.avgPerDay===b.avgPerDay?null:(a.avgPerDay>b.avgPerDay?a:b);
 $("#compareBody").innerHTML=`
 <table class="compare"><tr><th></th><th>${typeEmoji(a.typeKey)} ${esc(a.nickname)}</th><th>${typeEmoji(b.typeKey)} ${esc(b.nickname)}</th></tr>
 ${row("Especie",esc(a.speciesEs),esc(b.speciesEs))}
 ${row("Distancia total",fmtKm(a.distanceKm),fmtKm(b.distanceKm))}
 ${row("Duración",a.durationDays+" días",b.durationDays+" días")}
 ${row("Promedio",fmtKm(a.avgPerDay)+"/día",fmtKm(b.avgPerDay)+"/día")}
 ${row("Tramo más largo",fmtKm(a.maxSeg),fmtKm(b.maxSeg))}
 ${row("Cerca de Tampico (histórico)",fmtKm(a.closest.km)+" · "+fmtDate(a.closest.date),fmtKm(b.closest.km)+" · "+fmtDate(b.closest.date))}
 ${row("Fechas",fmtDate(a.startDate)+" → "+fmtDate(a.endDate),fmtDate(b.startDate)+" → "+fmtDate(b.endDate))}
 </table>
 <div class="panel"><h2>🏁 Carrera justa (km por día)</h2>
  <p class="muted">No gana el que tuvo más días de registro: gana el ritmo promedio diario, calculado de sus puntos. Es una comparación de promedios históricos, no una carrera en vivo.</p>
  ${[a,b].map(tr=>`<div class="bar-row"><span>${typeEmoji(tr.typeKey)} ${esc(tr.nickname)}</span>
   <div class="bar-track"><div class="bar-fill" style="width:${Math.max(3,tr.avgPerDay/raceMax*100)}%;background:${tr.color}"></div></div>
   <strong>${fmtKm(tr.avgPerDay)}/día</strong></div>`).join("")}
  <p>${winner?`🏆 Ritmo más alto: <strong>${esc(winner.nickname)}</strong> con ${fmtKm(winner.avgPerDay)} por día.`:"🤝 Empate de ritmo promedio."}</p>
  <div class="row wrap gap"><button class="btn btn-outline btn-sm" data-open="${esc(a.id)}">Pasaporte de ${esc(a.nickname)}</button>
  <button class="btn btn-outline btn-sm" data-open="${esc(b.id)}">Pasaporte de ${esc(b.nickname)}</button></div>
 </div>`;
}

/* ---------- Viaje en el tiempo + cerca de Tampico ---------- */
function nearestPoint(tr,dateMs){
 let best=null;tr.points.forEach((p,i)=>{const d=Math.abs(new Date(p[2])-dateMs);
  if(!best||d<best.d)best={p,i,d};});return best;
}
let timeState={dateMs:null,timer:null};
function renderTimeTravel(){
 const all=state.travelers.flatMap(tr=>tr.points.map(p=>new Date(p[2]).getTime())).filter(isFinite);
 const min=Math.min(...all),max=Math.max(...all);
 if(!timeState.dateMs)timeState.dateMs=min+(max-min)/2;
 $("#timeTravelBody").innerHTML=`
  <div class="play-controls">
   <button class="btn btn-sea btn-sm" id="ttPlay">▶ Reproducir años</button>
   <input type="date" id="ttDate" value="${new Date(timeState.dateMs).toISOString().slice(0,10)}"
     min="${new Date(min).toISOString().slice(0,10)}" max="${new Date(max).toISOString().slice(0,10)}" aria-label="Fecha histórica">
  </div>
  <input type="range" id="ttRange" min="${min}" max="${max}" step="86400000" value="${timeState.dateMs}" style="width:100%" aria-label="Mover la fecha histórica">
  <p><strong id="ttLabel"></strong></p><div id="ttList"></div>`;
 const update=()=>{
  $("#ttLabel").textContent="📅 "+fmtDate(new Date(timeState.dateMs).toISOString());
  $("#ttRange").value=timeState.dateMs;
  $("#ttDate").value=new Date(timeState.dateMs).toISOString().slice(0,10);
  const markers=[];
  $("#ttList").innerHTML=state.travelers.map(tr=>{
   const start=new Date(tr.startDate).getTime(),end=new Date(tr.endDate).getTime();
   const near=nearestPoint(tr,timeState.dateMs);markers.push({id:tr.id,idx:near.i});
   const estado=timeState.dateMs<start?"⏳ aún no empezaba su registro":timeState.dateMs>end?"🏁 ya había terminado su registro":"🧭 en ruta (registro cercano)";
   return `<div class="row wrap gap" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:.45rem 0">
    <span><i style="display:inline-block;width:13px;height:13px;border-radius:50%;background:${tr.color}"></i>
    ${typeEmoji(tr.typeKey)} <strong>${esc(tr.nickname)}</strong> · ${estado}</span>
    <span class="muted small">registro ${fmtDate(near.p[2])} · zona ${near.p[0].toFixed(1)}°, ${near.p[1].toFixed(1)}°</span>
    <button class="btn btn-outline btn-sm" data-open="${esc(tr.id)}">Pasaporte</button></div>`;}).join("");
  drawMainMapWithMarkers(markers);
 };
 $("#ttRange").oninput=e=>{timeState.dateMs=+e.target.value;update();};
 $("#ttDate").onchange=e=>{const v=new Date(e.target.value+"T12:00:00Z").getTime();if(isFinite(v)){timeState.dateMs=v;update();}};
 $("#ttPlay").onclick=e=>{
  if(timeState.timer){clearInterval(timeState.timer);timeState.timer=null;e.target.textContent="▶ Reproducir años";return;}
  if(timeState.dateMs>=max)timeState.dateMs=min;
  e.target.textContent="⏸ Pausa";
  timeState.timer=setInterval(()=>{timeState.dateMs+=86400000*14;
   if(timeState.dateMs>=max){timeState.dateMs=max;clearInterval(timeState.timer);timeState.timer=null;$("#ttPlay").textContent="▶ Reproducir años";}
   update();},160);};
 update();
}
function drawMainMapWithMarkers(markers){
 drawMainMap();
 const cv=$("#mainMap");if(!cv||!mapState.proj)return;
 const{ctx}=setupCanvas(cv);const proj=mapState.proj;
 // redibuja base + rutas + marcadores sincronizados
 if(state.mapTiles){ctx.fillStyle="#dceef2";ctx.fillRect(0,0,proj.w,proj.h);drawTiles(ctx,proj,null);}
 else drawFallback(ctx,proj);
 drawRoutes(ctx,proj,mapState.list.length?mapState.list:state.travelers);
 markers.forEach(m=>{const tr=byId(m.id);if(!tr)return;
  const p=unwrapPoints(tr.points)[m.idx];const[x,y]=proj.px(p[0],p[1]);
  ctx.beginPath();ctx.arc(x,y,14,0,7);ctx.fillStyle="rgba(255,255,255,.92)";ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle=tr.color;ctx.stroke();
  ctx.font="17px system-ui";ctx.textAlign="center";ctx.fillText(typeEmoji(tr.typeKey),x,y+6);});
}
let nearRadius=300;
function renderNearTampico(){
 const hits=state.travelers.map(tr=>({tr,km:tr.closest.km,date:tr.closest.date}))
  .filter(h=>h.km<=nearRadius).sort((a,b)=>a.km-b.km);
 $("#nearTampicoBody").innerHTML=`
  <div class="filter-row">${[50,100,300].map(r=>`<button class="filter-btn ${nearRadius===r?"active":""}" data-radius="${r}">${r} km</button>`).join("")}</div>
  ${hits.length?hits.map(h=>{const local=/tamaulipas|tampico/i.test([h.tr.zone,...(h.tr.stamps||[])].join(" "));
    return `<div class="row wrap gap" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:.5rem 0">
    <span>${typeEmoji(h.tr.typeKey)} <strong>${esc(h.tr.nickname)}</strong> · ${esc(h.tr.speciesEs)}
    ${local?`<br><span class="stamp" style="transform:none">⭐ Su ruta histórica llegó a la costa de Tamaulipas / zona Tampico generalizada</span>`:""}</span>
    <span>a <strong>${fmtKm(h.km)}</strong> de Tampico el ${fmtDate(h.date)} (histórico)</span>
    <button class="btn btn-outline btn-sm" data-open="${esc(h.tr.id)}">Pasaporte</button></div>`;}).join("")
   :`<p class="muted">Ningún viajero de los datos actuales pasó a ${nearRadius} km o menos de Tampico en su registro histórico generalizado. Prueba un radio mayor; no inventamos visitas.</p>`}`;
 $$("#nearTampicoBody [data-radius]").forEach(b=>b.onclick=()=>{nearRadius=+b.dataset.radius;renderNearTampico();});
}

/* ---------- Reto diario + código familiar ---------- */
function challengeFor(dateKey){
 const rnd=seededRand("reto-"+dateKey);
 const tr=state.travelers[Math.floor(rnd()*state.travelers.length)];
 const kind=Math.floor(rnd()*3);
 let q,options,answer;
 if(kind===0){q=`¿Qué especie es ${tr.nickname}?`;
  const others=[...new Set(state.travelers.map(x=>x.speciesEs).filter(s=>s&&s!==tr.speciesEs))];
  options=[tr.speciesEs];while(options.length<Math.min(4,others.length+1))options.push(others.splice(Math.floor(rnd()*others.length),1)[0]);
  answer=tr.speciesEs;}
 else if(kind===1){q=`¿Cuánto recorrió ${tr.nickname} en su registro histórico?`;
  const base=tr.distanceKm;options=[base,base*0.45,base*1.8,base*2.6].map(v=>fmtKm(v));answer=fmtKm(base);}
 else{q=`¿En qué zona viajó ${tr.nickname}?`;
  const others=[...new Set(state.travelers.map(x=>x.zone).filter(s=>s&&s!==tr.zone))];
  options=[tr.zone];while(options.length<Math.min(4,others.length+1)&&others.length)options.push(others.splice(Math.floor(rnd()*others.length),1)[0]);
  answer=tr.zone;}
 // barajar determinista
 for(let i=options.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[options[i],options[j]]=[options[j],options[i]];}
 return {tr,q,options,answer,dateKey};
}
function familyCode(dateKey){return "VCP-"+dateKey.replace(/-/g,"")+"-"+hashStr("familia-"+dateKey).slice(0,4);}
function parseFamilyCode(code){
 const m=String(code||"").trim().toUpperCase().match(/^VCP-(\d{4})(\d{2})(\d{2})-([A-Z0-9]{4})$/);
 if(!m)return null;const dk=`${m[1]}-${m[2]}-${m[3]}`;
 return familyCode(dk)===("VCP-"+m[1]+m[2]+m[3]+"-"+m[4])?dk:null;
}
function renderChallenge(){
 const dateKey=state.challengeDate||todayKey();
 const ch=challengeFor(dateKey);const d=state.profileData;
 const log=d.challengeLog[dateKey];
 $("#challengeBody").innerHTML=`
 <div class="panel">
  <p class="eyebrow" style="color:var(--sea)">Reto del ${fmtDate(dateKey)} · ⭐ ${d.points} puntos · 🔥 racha ${d.streak||0}</p>
  <div class="challenge-media">${speciesImgHTML(ch.tr,"challenge-img")}<span class="img-label">Ilustración de la especie</span></div>
  <h2>${esc(ch.q)}</h2>
  <div id="challengeOptions">${ch.options.map(o=>`<button class="option-btn" data-opt="${esc(o)}" ${log?"disabled":""}>${esc(o)}</button>`).join("")}</div>
  <p id="challengeResult">${log?(log.correct?"✅ ¡Ya lo resolviste bien! Sello y puntos guardados.":"💪 Ya jugaste el reto de esta fecha. Mañana hay uno nuevo."):""}</p>
  <div class="row wrap gap">
   <button class="btn btn-outline btn-sm" data-open="${esc(ch.tr.id)}">Ver el pasaporte de ${esc(ch.tr.nickname)}</button>
   ${dateKey!==todayKey()?`<button class="btn btn-gold btn-sm" id="backToday">Volver al reto de hoy</button>`:""}
  </div>
 </div>
 <div class="panel"><h2>👨‍👩‍👧 Código de reto familiar</h2>
  <p class="muted">Comparte este código: quien lo escriba en su app jugará exactamente el mismo reto de esta fecha. No lleva datos personales.</p>
  <div class="code-box">${familyCode(dateKey)}</div>
  <div class="row wrap gap" style="margin-top:.7rem">
   <button class="btn btn-sea btn-sm" id="shareCode">↗ Compartir código</button>
   <button class="btn btn-outline btn-sm" data-copy="${familyCode(dateKey)}">Copiar código</button>
  </div>
  <label class="field">¿Te pasaron un código? Escríbelo aquí
   <input type="text" id="codeInput" placeholder="VCP-20261224-XXXX" autocomplete="off"></label>
  <button class="btn btn-gold" id="codeGo">Jugar ese reto</button>
 </div>`;
 $$("#challengeOptions .option-btn").forEach(btn=>btn.onclick=()=>{
  const correct=btn.dataset.opt===ch.answer;
  $$("#challengeOptions .option-btn").forEach(b=>{b.disabled=true;
   if(b.dataset.opt===ch.answer)b.classList.add("correct");else if(b===btn)b.classList.add("wrong");});
  const dd=state.profileData;dd.challengeLog[dateKey]={correct,at:new Date().toISOString()};
  if(correct){dd.points+=25;
   const yesterday=todayKey(new Date(Date.now()-864e5));
   dd.streak=(dd.lastChallenge===yesterday)?(dd.streak||0)+1:1;dd.lastChallenge=dateKey;
   beep(1180);$("#challengeResult").textContent="✅ ¡Correcto! +25 puntos y sello de reto.";
   persistData();earnStamp(ch.tr,"reto");
  }else{$("#challengeResult").textContent=`💪 Casi. La respuesta era: ${ch.answer}. Revisa su pasaporte y mañana a ganar.`;beep(300);persistData();}
 });
 $("#shareCode").onclick=()=>shareText(`🏆 Juega el mismo reto de Viajeros con Pasaporte con este código familiar: ${familyCode(dateKey)}`,location.href);
 $("#codeGo").onclick=()=>{const dk=parseFamilyCode($("#codeInput").value);
  if(!dk){toast("Ese código no se reconoce. Revisa que esté completo.");return;}
  state.challengeDate=dk;renderChallenge();toast("👨‍👩‍👧 Reto familiar cargado: "+fmtDate(dk));};
 const bt=$("#backToday");if(bt)bt.onclick=()=>{state.challengeDate=null;renderChallenge();};
}

/* ---------- Perfil, álbum, favoritos ---------- */
const AVATARS=["🧭","🐋","🕊️","🐢","🦈","⭐","🌊","🦀","🐙","🦩"];
function renderProfile(){
 const profiles=getProfiles();const p=state.profile;const d=state.profileData;
 const favs=d.favorites.map(byId).filter(Boolean);
 $("#profileBody").innerHTML=`
 <div class="panel"><div class="row gap"><span style="font-size:2.6rem">${profileAvatarHTML(p)}</span>
  <div><h2 style="margin:0">${esc(p.name)}</h2>
  <p class="muted" style="margin:.2rem 0">${profileTypeLabel(p)}${p.email?" · "+esc(p.email):""}${p.isOwner?" · 👑 perfil dueño (local)":""} · ⭐ ${d.points} puntos · 🔥 racha ${d.streak||0}</p></div></div>
  <p class="muted small">Todo se guarda solo en este celular, separado por perfil. El PIN nunca se guarda escrito: solo su huella con sal (SHA-256). Tu WhatsApp solo se muestra con los últimos 4 dígitos.</p>
  <div class="row wrap gap">
   <button class="btn btn-outline btn-sm" id="downloadData">⬇ Descargar mis datos</button>
   <button class="btn btn-danger btn-sm" id="deleteData">🗑 Borrar mis datos</button>
   <button class="btn btn-ghost btn-sm" id="logoutBtn">Cerrar perfil</button>
  </div></div>
 <div class="panel"><h2>🎒 Mi álbum de sellos</h2>
  <div class="album-grid">${state.travelers.map(tr=>{
   const got=d.album.includes(tr.id);const stamps=(d.stamps[tr.id]||[]).length;
   return `<div class="album-item ${got?"":"locked"}">${got?speciesImgHTML(tr,"album-img"):'<div class="emoji">❔</div>'}
    <strong>${got?esc(tr.nickname):"Por descubrir"}</strong><br><small class="muted">${got?stamps+" sello(s)":"Abre su pasaporte"}</small><br>
    <button class="btn btn-outline btn-sm" data-open="${esc(tr.id)}">${got?"Ver":"Descubrir"}</button></div>`;}).join("")}</div></div>
 <div class="panel"><h2>⭐ Mis favoritos</h2>
  ${favs.length?`<div class="cards">${favs.map(cardHTML).join("")}</div>`:`<p class="muted">Todavía no tienes favoritos. Toca la estrella ☆ en cualquier viajero.</p>`}</div>
 <div class="panel"><h2>👥 Cambiar de perfil</h2>
  <div class="profile-list">${profiles.map(x=>`<button class="profile-item ${x.id===p.id?"active":""}" data-switch="${esc(x.id)}">
   ${profileAvatarHTML(x)}<span>${esc(x.name)}<br><small class="muted">${profileTypeLabel(x)}${x.isOwner?" · dueño local":""}${x.id===p.id?" · activo":""}</small></span></button>`).join("")}</div>
  <div id="switchBox"></div></div>
 <div class="panel" id="entryPanel"><h2>🚪 Entrar a tu pasaporte</h2>
  <p class="muted">Elige cómo entrar. Cada perfil guarda sus sellos, favoritos y puntos por separado, solo en este celular. Explorar nunca se bloquea: como invitado entras sin registro.</p>
  <div class="auth-grid">
   <div class="auth-option"><h3>🧭 Invitado</h3>
    <p class="muted small">Tu nombre y tu avatar, sin PIN y sin correo.</p>
    <form id="guestForm">
     <label class="field">Tu nombre<input type="text" id="guestName" maxlength="30" required placeholder="Ej. Aaron"></label>
     <p class="muted small">Elige tu avatar:</p>
     <div class="avatar-pick" id="guestAvatarPick">${AVATARS.map((a,i)=>`<button type="button" data-avatar="${a}" class="${i===0?"active":""}" aria-label="Avatar ${a}">${a}</button>`).join("")}</div>
     <button class="btn btn-sea btn-big" type="submit" style="margin-top:.7rem">Entrar como invitado</button>
    </form></div>
   <div class="auth-option"><h3>🔐 Usuario personal</h3>
    <p class="muted small">Nombre + PIN cifrado. Solo tú abres tu perfil en este celular.</p>
    <form id="accountForm">
     <label class="field">Nombre<input type="text" id="accName" maxlength="30" required placeholder="Ej. Familia Valencia"></label>
     <label class="field">PIN de 4 a 8 números<input type="password" id="accPin" inputmode="numeric" pattern="[0-9]{4,8}" required placeholder="••••"></label>
     <label class="field">Repite el PIN<input type="password" id="accPin2" inputmode="numeric" pattern="[0-9]{4,8}" required placeholder="••••"></label>
     <p class="muted small">Elige tu avatar:</p>
     <div class="avatar-pick" id="avatarPick">${AVATARS.map((a,i)=>`<button type="button" data-avatar="${a}" class="${i===1?"active":""}" aria-label="Avatar ${a}">${a}</button>`).join("")}</div>
     <label class="field" style="font-weight:600"><input type="checkbox" id="accOwner" style="width:auto;min-height:auto"> 👑 Soy el dueño (perfil local: podrá editar precios propuesta en este celular)</label>
     <button class="btn btn-gold btn-big" type="submit">Crear usuario personal</button>
     <p class="muted small">Cuenta 100% local: no se envía a ningún servidor. Si olvidas el PIN, ese perfil no se puede abrir (así de privado es).</p>
    </form></div>
   <div class="auth-option"><h3>💬 Entrar con mi WhatsApp</h3>
    <p class="muted small">Tu nombre y tu número quedan guardados solo en este celular. En pantalla solo se ven los últimos 4 dígitos. No enviamos código SMS: es tu perfil local, no una verificación.</p>
    <form id="whatsappForm">
     <label class="field">Tu nombre<input type="text" id="waName" maxlength="30" required placeholder="Ej. Sandra"></label>
     <label class="field">Número de WhatsApp<input type="tel" id="waPhone" inputmode="tel" autocomplete="tel" required placeholder="Ej. 833 000 0000"></label>
     <button class="btn btn-whatsapp btn-big" type="submit">Entrar con mi WhatsApp</button>
    </form></div>
   <div class="auth-option"><h3>🌐 Google</h3>
    <p class="muted small">${AUTH.googleClientId?"Entra con tu cuenta de Google. Solo guardamos tu perfil local en este celular, sin tokens.":"Estamos registrando la app con Google a nombre de Héctor Valencia. En cuanto quede, este botón se enciende."}</p>
    <button class="btn btn-google btn-big" id="googleBtn" type="button">${AUTH.googleClientId?"Entrar con Google":"🌐 Google en registro"}</button>
    <div id="googleBox" style="margin-top:.6rem"></div></div>
   <div class="auth-option"><h3>📘 Facebook</h3>
    <p class="muted small">${AUTH.facebookAppId?"Entra con tu cuenta de Facebook. Solo guardamos tu perfil local en este celular, sin tokens.":"Estamos registrando la app con Facebook a nombre de Héctor Valencia. En cuanto quede, este botón se enciende."}</p>
    <button class="btn btn-facebook btn-big" id="facebookBtn" type="button">${AUTH.facebookAppId?"Entrar con Facebook":"📘 Facebook en registro"}</button>
    <div id="facebookBox" style="margin-top:.6rem"></div></div>
  </div></div>`;
 let chosenAvatar="🐋",guestAvatar="🧭";
 const bindPick=(sel,set)=>$$(sel+" button").forEach(b=>b.onclick=()=>{set(b.dataset.avatar);
  $$(sel+" button").forEach(x=>x.classList.toggle("active",x===b));});
 bindPick("#avatarPick",a=>chosenAvatar=a);
 bindPick("#guestAvatarPick",a=>guestAvatar=a);
 $("#guestForm").onsubmit=e=>{e.preventDefault();
  const name=$("#guestName").value.trim();if(!name)return;
  const existing=getProfiles().find(x=>x.type==="guest"&&x.name.toLowerCase()===name.toLowerCase());
  if(existing){existing.avatar=guestAvatar;upsertProfile(existing);}
  else upsertProfile({id:"guest-"+Date.now().toString(36),name,type:"guest",avatar:guestAvatar,created:new Date().toISOString()});
  toast("🧭 ¡Hola, "+name+"! Entraste como invitado.");};
 $("#whatsappForm").onsubmit=e=>{e.preventDefault();
  const name=$("#waName").value.trim();
  const phone=$("#waPhone").value.replace(/\D/g,"");
  if(phone.length<10||phone.length>15){toast("Revisa tu número de WhatsApp: deben ser de 10 a 15 dígitos.");return;}
  const existing=getProfiles().find(x=>x.type==="whatsapp"&&x.phone===phone);
  if(existing)upsertProfile(Object.assign({},existing,{name}));
  else upsertProfile({id:"wa-"+Date.now().toString(36),name,type:"whatsapp",avatar:"💬",phone,waLast4:phone.slice(-4),created:new Date().toISOString()});
  toast("💬 ¡Hola, "+name+"! Tu WhatsApp quedó guardado solo en este celular ("+waMask(phone)+").");};
 $("#googleBtn").onclick=enterWithGoogle;
 $("#facebookBtn").onclick=enterWithFacebook;
 $("#accountForm").onsubmit=async e=>{e.preventDefault();
  const name=$("#accName").value.trim(),pin=$("#accPin").value,pin2=$("#accPin2").value;
  if(pin!==pin2){toast("Los PIN no coinciden. Revísalos.");return;}
  try{const salt=newSalt();const hash=await hashPin(pin,salt);
   const acc={id:"acc-"+Date.now().toString(36),name,type:"account",avatar:chosenAvatar,
    salt,hash,isOwner:$("#accOwner").checked,created:new Date().toISOString()};
   const profiles2=getProfiles();profiles2.push(acc);saveJSON(LS_PROFILES,profiles2);
   setActiveProfile(acc);renderProfile();renderCards();beep(880);
   toast("🎉 Usuario personal creado. ¡Bienvenido, "+name+"!");
  }catch(err){toast(err.message);}};
 $$("[data-switch]").forEach(btn=>btn.onclick=()=>{
  const target=getProfiles().find(x=>x.id===btn.dataset.switch);if(!target||target.id===state.profile.id)return;
  if(target.type!=="account"){setActiveProfile(target);renderProfile();renderCards();toast("Perfil cambiado: "+target.name);return;}
  $("#switchBox").innerHTML=`<form id="pinForm" class="notice-card">
   <strong>${profileAvatarHTML(target)} ${esc(target.name)}</strong>
   <label class="field">Escribe su PIN<input type="password" id="switchPin" inputmode="numeric" pattern="[0-9]{4,8}" required placeholder="••••"></label>
   <button class="btn btn-sea" type="submit">Entrar</button>
   <button class="btn btn-ghost" type="button" id="pinCancel">Cancelar</button></form>`;
  $("#pinCancel").onclick=()=>$("#switchBox").innerHTML="";
  $("#pinForm").onsubmit=async e=>{e.preventDefault();
   try{const hash=await hashPin($("#switchPin").value,target.salt);
    if(hash!==target.hash){toast("PIN incorrecto.");return;}
    setActiveProfile(target);renderProfile();renderCards();toast("👋 Hola de nuevo, "+target.name);
   }catch(err){toast(err.message);}};});
 $("#logoutBtn").onclick=()=>{localStorage.removeItem(LS_SESSION);
  const guest=getProfiles().find(x=>x.type==="guest");
  if(guest)setActiveProfile(guest);else ensureGuest();
  renderProfile();renderCards();toast("Perfil cerrado. Quedaste como invitado.");};
 $("#downloadData").onclick=()=>{
  const payload={app:"Viajeros con Pasaporte v1.6",exportado:new Date().toISOString(),
   perfil:{nombre:p.name,tipo:p.type,avatar:p.avatar,correo:p.email||"",whatsapp:p.type==="whatsapp"?waMask(p.phone||p.waLast4):""},datos:d};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download="mis-datos-viajeros.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast("⬇ Tus datos se descargaron (sin PIN ni número completo, nunca salen).");};
 $("#deleteData").onclick=()=>{
  if(!confirm("¿Borrar los datos de ESTE perfil en este celular? (favoritos, sellos, puntos y reto)"))return;
  localStorage.removeItem(profileDataKey(p.id));state.profileData=blankData();
  renderProfile();renderCards();toast("🗑 Datos de este perfil borrados.");};
}

/* ---------- Modo escuela + hoja imprimible ---------- */
function schoolQuestions(tr){
 return [
  `¿Cuántos kilómetros recorrió ${tr.nickname} y en cuántos días?`,
  `Si recorrió en promedio ${fmtKm(tr.avgPerDay)} por día, ¿cuánto recorrería en 10 días a ese ritmo?`,
  `¿Por qué la app muestra la ruta generalizada y con retraso en vez de la ubicación en vivo?`,
  `Busca en el mapa: ¿su ruta pasó cerca de Tampico? ¿A qué distancia histórica mínima?`,
 ];
}
function renderSchool(){
 const s=settings();
 const tr=byId(state.currentId)||travelerOfDay();
 $("#schoolBody").innerHTML=`
 <div class="panel">
  <p>Texto grande para leer en clase o proyectar. Elige un viajero y conversa con las preguntas.</p>
  <div class="row wrap gap">
   <label>Viajero <select id="schoolSel">${state.travelers.map(x=>`<option value="${esc(x.id)}" ${x.id===tr.id?"selected":""}>${typeEmoji(x.typeKey)} ${esc(x.nickname)}</option>`).join("")}</select></label>
   <button class="btn ${s.school?"btn-gold":"btn-sea"}" id="schoolToggle">${s.school?"Salir del modo escuela":"🎓 Activar texto gigante"}</button>
   <button class="btn btn-outline" id="printBtn">🖨️ Hoja imprimible</button>
   <button class="btn btn-outline" id="schoolVoice">🔊 Leer en voz alta</button>
  </div></div>
 <div class="day-card"><div class="day-media">${speciesImgHTML(tr,"day-img")}<span class="img-label">Ilustración de la especie</span></div>
  <div style="flex:1;min-width:220px"><p class="eyebrow">${esc(tr.speciesEs)} · ${esc(tr.zone||"")}</p>
  <h2>${esc(tr.nickname)}</h2>
  <p style="font-size:1.15em">Recorrió <strong>${fmtKm(tr.distanceKm)}</strong> en <strong>${tr.durationDays} días</strong>
  (${fmtDate(tr.startDate)} → ${fmtDate(tr.endDate)}). Clave real del estudio: ${esc(tr.realId||"por confirmar")}.</p></div>
  <button class="btn btn-gold" data-open="${esc(tr.id)}">Ver pasaporte completo</button></div>
 <div class="panel"><h2>❓ Preguntas para la clase</h2>
  <ol>${schoolQuestions(tr).map(q=>`<li style="margin:.7rem 0">${esc(q)}</li>`).join("")}</ol>
  <p class="muted small">Respuestas en su pasaporte. Fuente: ${esc(sourceOf(tr).title||"estudio abierto")} · Licencia ${esc(sourceOf(tr).license||"por confirmar")}${sourceOf(tr).doi?" · DOI "+esc(sourceOf(tr).doi):""}</p>
 </div>`;
 $("#schoolSel").onchange=e=>{state.currentId=e.target.value;renderSchool();};
 $("#schoolToggle").onclick=()=>{saveSetting("school",!settings().school);renderSchool();
  toast(settings().school?"🎓 Modo escuela activado: texto gigante":"Modo escuela desactivado");};
 $("#schoolVoice").onclick=()=>speak(smartSummary(tr));
 $("#printBtn").onclick=()=>{buildPrintSheet(tr);window.print();};
}
function buildPrintSheet(tr){
 const src=sourceOf(tr);
 $("#printSheet").innerHTML=`
  <h1>🛂 Viajeros con Pasaporte — Hoja de trabajo</h1>
  <p>Nombre: ______________________________ &nbsp; Grupo: __________ &nbsp; Fecha: ______________</p>
  <div class="box"><h2>${typeEmoji(tr.typeKey)} ${esc(tr.nickname)} · ${esc(tr.speciesEs)} (<i>${esc(tr.speciesSci)}</i>)</h2>
  <p>Clave real del estudio: ${esc(tr.realId||"por confirmar")} · Zona: ${esc(tr.zone||"por confirmar")}<br>
  Viaje histórico: ${fmtDate(tr.startDate)} → ${fmtDate(tr.endDate)} · Distancia: ${fmtKm(tr.distanceKm)} · Promedio: ${fmtKm(tr.avgPerDay)}/día<br>
  Lo más cerca que pasó de Tampico (histórico): ${fmtKm(tr.closest.km)} el ${fmtDate(tr.closest.date)}.</p>
  <p><em>La ruta se muestra generalizada y con retraso para proteger al animal. Nunca es su ubicación en vivo.</em></p></div>
  <h2>Preguntas</h2>
  ${schoolQuestions(tr).map((q,i)=>`<p><strong>${i+1}.</strong> ${esc(q)}</p><div class="line"></div><div class="line"></div>`).join("")}
  <div class="box"><strong>Dibuja su ruta y un sello de pasaporte:</strong><div style="height:180px"></div></div>
  <p>Fuente: ${esc(src.title||"estudio científico abierto")}${src.authors?" · "+esc(src.authors):""} · Licencia ${esc(src.license||"por confirmar")}${src.doi?" · DOI "+esc(src.doi):""}<br>
  Hoja original de Viajeros con Pasaporte · © 2026 Héctor Valencia</p>`;
}

/* ---------- Guardián de privacidad ---------- */
function renderGuardian(){
 const tr=byId(state.currentId)||state.travelers[0];
 $("#guardianBody").innerHTML=`
 <div class="panel"><h2>Así protegemos a cada viajero</h2>
  <ul>
   <li>⏳ <strong>Retraso protector:</strong> solo rutas históricas. Nunca dónde está un animal ahora.</li>
   <li>🧭 <strong>Generalización:</strong> coordenadas redondeadas a ~0.1° (cuadros de unos 11 km). Sin playas, nidos ni puntos exactos.</li>
   <li>🚫 <strong>Sin predicciones:</strong> no adivinamos a dónde va ningún animal.</li>
   <li>📚 <strong>Solo ciencia abierta o con permiso:</strong> cada pasaporte trae crédito, licencia y DOI.</li>
  </ul>
  <h3>Pruébalo tú: ¿qué pasa al generalizar más?</h3>
  <label>Viajero <select id="guardSel">${state.travelers.map(x=>`<option value="${esc(x.id)}" ${x.id===tr.id?"selected":""}>${typeEmoji(x.typeKey)} ${esc(x.nickname)}</option>`).join("")}</select></label>
  <label class="field">Tamaño del cuadro: <strong id="guardLabel">0.1°</strong>
   <input type="range" id="guardRange" min="0" max="2" step="1" value="1" style="width:100%"></label>
  <div id="guardResult"></div>
 </div>`;
 const steps=[0.01,0.1,1];
 const update=()=>{
  const sel=byId($("#guardSel").value);const step=steps[+$("#guardRange").value];
  $("#guardLabel").textContent=step+"°"+(step===0.1?" (el que usa la app)":"");
  const cells=new Set(sel.points.map(p=>Math.round(p[0]/step)+"/"+Math.round(p[1]/step)));
  const sample=sel.points.slice(0,4).map(p=>`<tr><td>${p[0].toFixed(2)}°, ${p[1].toFixed(2)}°</td>
   <td><strong>${(Math.round(p[0]/step)*step).toFixed(step<0.1?2:1)}°, ${(Math.round(p[1]/step)*step).toFixed(step<0.1?2:1)}°</strong></td>
   <td>${fmtDate(p[2])}</td></tr>`).join("");
  $("#guardResult").innerHTML=`<p>Con cuadros de <strong>${step}°</strong>, los ${sel.points.length} registros de ${esc(sel.nickname)}
   caen en <strong>${cells.size} cuadros</strong> distintos. Entre más grande el cuadro, menos se sabe el punto exacto… y más seguro está el animal.</p>
   <table class="compare"><tr><th>Dato generalizado de la app</th><th>Como se vería a ${step}°</th><th>Fecha histórica</th></tr>${sample}</table>
   <p class="muted small">Ejemplo calculado en tu celular con los datos ya generalizados de la app.</p>`;
 };
 $("#guardSel").onchange=update;$("#guardRange").oninput=update;update();
}

/* ---------- Diario por fecha ---------- */
function renderDiary(){
 const tr=byId(state.currentId)||state.travelers[0];
 $("#diaryBody").innerHTML=`
 <div class="panel"><p>Elige un viajero y una fecha de su viaje histórico. El diario se calcula con su registro generalizado más cercano.</p>
  <div class="row wrap gap">
   <label>Viajero <select id="diarySel">${state.travelers.map(x=>`<option value="${esc(x.id)}" ${x.id===tr.id?"selected":""}>${typeEmoji(x.typeKey)} ${esc(x.nickname)}</option>`).join("")}</select></label>
   <label>Fecha <input type="date" id="diaryDate"></label>
   <button class="btn btn-gold" id="diaryGo">📔 Leer ese día</button>
  </div><div id="diaryResult" style="margin-top:1rem"></div></div>`;
 const syncDate=()=>{const sel=byId($("#diarySel").value);
  const inp=$("#diaryDate");inp.min=String(sel.startDate).slice(0,10);inp.max=String(sel.endDate).slice(0,10);
  inp.value=String(sel.points[Math.floor(sel.points.length/2)][2]).slice(0,10);};
 const go=()=>{const sel=byId($("#diarySel").value);
  const ms=new Date($("#diaryDate").value+"T12:00:00Z").getTime();
  if(!isFinite(ms)){toast("Elige una fecha válida.");return;}
  const near=nearestPoint(sel,ms);
  $("#diaryResult").innerHTML=`<p class="notice-card" style="margin:0">${diaryText(sel,near.i)}</p>
   <div class="row wrap gap" style="margin-top:.7rem">
   <button class="btn btn-outline btn-sm" data-open="${esc(sel.id)}">Ver su pasaporte</button>
   <button class="btn btn-outline btn-sm" id="diaryVoice">🔊 Escuchar el diario</button></div>`;
  $("#diaryVoice").onclick=()=>speak($("#diaryResult").textContent);};
 $("#diarySel").onchange=()=>{syncDate();go();};
 $("#diaryGo").onclick=go;syncDate();go();
}

/* ---------- Escuelas y patrocinadores ---------- */
function renderSponsors(){
 const prices=Object.assign({escuela:"",patrocinador:""},loadJSON(LS_PRICES,{}));
 const isOwner=!!state.profile?.isOwner;
 const priceHTML=v=>v?`<div class="price">$${esc(v)} MXN/mes</div><p class="muted small">Precio propuesta, por confirmar con el dueño.</p>`
  :`<div class="price">Por confirmar</div><p class="muted small">Precio propuesta en preparación; aún no es oferta cerrada.</p>`;
 $("#sponsorsBody").innerHTML=`
 <div class="panel"><h2>🎓 Para escuelas</h2>
  <p>Modo proyector con texto gigante, preguntas de clase, hoja imprimible original, reto diario y código familiar para tarea. Ciencia real, en español claro, sin ubicación en vivo de animales.</p>
  <button class="btn btn-sea btn-sm" data-go="school">Probar el modo escuela</button></div>
 <div class="cards">
  <div class="price-card"><div class="big-emoji">🏫</div><h3>Escuela exploradora</h3>${priceHTML(prices.escuela)}
   <p class="muted small">Propuesta: acceso de aula, hojas imprimibles y retos por grupo.</p></div>
  <div class="price-card"><div class="big-emoji">🤝</div><h3>Patrocinador local</h3>${priceHTML(prices.patrocinador)}
   <p class="muted small">Propuesta: tu negocio apoya la ciencia abierta y aparece aquí con tu permiso. Aún no hay patrocinadores: este espacio está libre y no inventamos nombres.</p></div>
 </div>
 <div class="notice-card"><strong>¿Te interesa?</strong>
  <p>Por ahora no publicamos correo ni teléfono de contacto en la app. Habla directamente con Héctor Valencia, dueño del proyecto, por el canal donde te compartieron la app. Sin pagos dentro de la app.</p></div>
 ${isOwner?`<div class="panel"><h2>👑 Control local del dueño</h2>
  <p class="muted small">Solo visible con tu perfil dueño en este celular. Los precios se guardan localmente como propuesta por confirmar.</p>
  <label class="field">Escuela exploradora ($ MXN/mes, vacío = por confirmar)
   <input type="number" id="priceEscuela" min="0" value="${esc(prices.escuela)}" placeholder="Por confirmar"></label>
  <label class="field">Patrocinador local ($ MXN/mes, vacío = por confirmar)
   <input type="number" id="pricePatro" min="0" value="${esc(prices.patrocinador)}" placeholder="Por confirmar"></label>
  <button class="btn btn-gold" id="savePrices">Guardar precios propuesta</button></div>`
 :`<p class="muted small">Los precios propuesta solo los edita el perfil dueño local (se crea en Mi pasaporte con su PIN).</p>`}`;
 if(isOwner)$("#savePrices").onclick=()=>{
  saveJSON(LS_PRICES,{escuela:$("#priceEscuela").value.trim(),patrocinador:$("#pricePatro").value.trim()});
  renderSponsors();toast("👑 Precios propuesta guardados en este celular");};
}

/* ---------- Fuentes / legal / ajustes ---------- */
function renderSources(){
 const list=state.data.sources||[];
 $("#sourcesBody").innerHTML=`
 <p class="muted">Cada viajero viene de un estudio científico abierto o autorizado. Crédito, licencia y DOI siempre visibles. ${state.data.meta?esc([state.data.meta.generalization,state.data.meta.delayNote,state.data.meta.note].filter(Boolean).join(" · ")):""}</p>
 ${list.map(src=>`<div class="panel"><h3>${esc(src.title||"Estudio")}</h3>
  ${src.authors?`<p>${esc(src.authors)}${src.year?" · "+esc(src.year):""}</p>`:""}
  ${src.study?`<p class="muted">${esc(src.study)}</p>`:""}
  <p>Licencia: <strong>${esc(src.license||"por confirmar")}</strong>
  ${src.licenseUrl?`· <a href="${esc(src.licenseUrl)}" target="_blank" rel="noopener">texto de la licencia</a>`:""}
  ${src.doi?`<br>DOI: <a href="${esc(doiUrl(src))}" target="_blank" rel="noopener">${esc(src.doi)}</a>`:""}
  ${src.url?`<br><a href="${esc(src.url)}" target="_blank" rel="noopener">Página del estudio</a>`:""}</p>
  ${isCCBY(src)?`<p class="muted small">Crédito CC BY: datos de ${esc(src.authors||"los autores")}. Cambios de la app: apodos propios, generalización a ~0.1°, resúmenes y gráficas calculadas.</p>`:""}
  <p class="muted small">Viajeros de esta fuente: ${state.travelers.filter(x=>x.sourceId===src.id).map(x=>esc(x.nickname)).join(", ")||"—"}</p>
 </div>`).join("")||`<div class="panel">Fuentes por confirmar en el archivo de datos.</div>`}
 <div class="panel"><h3>Mapa</h3><p class="muted">El respaldo dibujado es original de la app. Si activas el mapa real, los mosaicos son © OpenStreetMap contributors, con su atribución visible en el mapa.</p></div>`;
}
const LEGAL={
 privacidad:`<h1 class="page-title">Privacidad</h1><div class="panel">
  <p><strong>Tu privacidad:</strong> los perfiles, favoritos, sellos, puntos y retos se guardan solo en tu celular (localStorage), separados por perfil. No hay cuentas en servidor ni pedimos tu ubicación. El PIN se guarda solo como huella con sal (SHA-256), nunca escrito.</p>
  <p><strong>Formas de entrar:</strong> invitado con nombre y avatar; usuario personal con PIN; WhatsApp con nombre y número guardado solo en este celular (en pantalla solo se ven los últimos 4 dígitos, sin verificación por SMS); y, cuando estén registrados, Google o Facebook, de los que solo se guarda el perfil local (nombre, correo y foto si los compartes), sin guardar tokens. Puedes descargar o borrar tus datos en «Mi pasaporte».</p>
  <p><strong>Privacidad de los animales:</strong> rutas históricas generalizadas a ~0.1° y con retraso protector. Nunca ubicación en vivo, nidos o playas exactas, ni predicciones.</p>
  <p><strong>Terceros:</strong> solo si activas el mapa real se piden mosaicos a OpenStreetMap. Sin publicidad ni rastreadores.</p>
  <p class="muted small">© 2026 Héctor Valencia · Viajeros con Pasaporte v1.6</p></div>`,
 terminos:`<h1 class="page-title">Términos de uso</h1><div class="panel">
  <p>Viajeros con Pasaporte es un proyecto original de <strong>Héctor Valencia</strong> (© 2026, todos los derechos reservados): nombre, diseño, código y textos propios.</p>
  <p>Los datos de rutas pertenecen a sus estudios científicos y se usan según su licencia (CC0, CC BY u otra indicada en cada pasaporte), con crédito y DOI. Los apodos de los viajeros son de la app; la clave real es del estudio.</p>
  <p>Las formas de entrar crean perfiles locales en tu celular, sin servidor de la app y sin verificación por SMS del WhatsApp. Cuida tu PIN: si lo olvidas, ese perfil no se puede abrir.</p>
  <p>La app es educativa: las rutas son históricas y generalizadas; no sirven para localizar animales ni para navegación. Los precios de escuelas/patrocinadores son propuesta por confirmar, sin pagos dentro de la app.</p>
  <p class="muted small">© 2026 Héctor Valencia · Viajeros con Pasaporte v1.6</p></div>`,
};
function renderLegal(kind){$("#legalBody").innerHTML=LEGAL[kind]||LEGAL.privacidad;}
function renderSettings(){
 const s=settings();const sound=!!state.profileData.settings.sound;
 const row=(label,desc,id,on)=>`<div class="switch-row"><div><strong>${label}</strong><br><span class="muted small">${desc}</span></div>
  <button class="btn ${on?"btn-gold":"btn-outline"} btn-sm" id="${id}">${on?"Activado":"Activar"}</button></div>`;
 $("#settingsBody").innerHTML=`<div class="panel">
  ${row("🔤 Texto grande","Letras más grandes en toda la app.","setLarge",s.largeText)}
  ${row("◐ Alto contraste","Fondos blancos y bordes marcados.","setContrast",s.highContrast)}
  ${row("🎓 Modo escuela","Texto gigante para proyector.","setSchool",s.school)}
  ${row("🔔 Sonido suave","Tonos cortos al ganar sellos. Nunca suena solo.","setSound",sound)}
  ${row("🌐 Idioma / Language","Interfaz en español o inglés. Las historias quedan en español.","setLang",state.lang==="en")}
  <p class="muted small">Ajustes guardados en este celular. Versión 1.6 REALISMO · © 2026 Héctor Valencia.</p>
  <div class="row wrap gap"><button class="btn btn-outline btn-sm" data-legal="privacidad">Privacidad</button>
  <button class="btn btn-outline btn-sm" data-legal="terminos">Términos</button>
  <button class="btn btn-outline btn-sm" data-go="sources">Fuentes</button></div></div>`;
 $("#setLarge").onclick=()=>{saveSetting("largeText",!settings().largeText);renderSettings();};
 $("#setContrast").onclick=()=>{saveSetting("highContrast",!settings().highContrast);renderSettings();};
 $("#setSchool").onclick=()=>{saveSetting("school",!settings().school);renderSettings();};
 $("#setSound").onclick=()=>{state.profileData.settings.sound=!sound;persistData();renderSettings();beep(880);};
 $("#setLang").onclick=()=>setLang(state.lang==="es"?"en":"es");
}
function setLang(lang){state.lang=lang;localStorage.setItem("vcp_lang",lang);
 document.documentElement.lang=lang;$("#langBtn").textContent=lang==="es"?"EN":"ES";
 $$("[data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n);});
 if(state.travelers.length){renderHome();renderCards();if(state.view==="settings")renderSettings();}
 toast(lang==="en"?"Language: English (stories stay in Spanish)":"Idioma: español");}

/* ---------- Arranque y eventos ---------- */
function renderAll(){renderHome();renderCards();renderTimeTravel();renderNearTampico();}
document.addEventListener("click",e=>{
 const open=e.target.closest("[data-open]");if(open){openTraveler(open.dataset.open);return;}
 const fav=e.target.closest("[data-fav]");if(fav){toggleFav(fav.dataset.fav);
  if(state.view==="detail"&&state.currentId)renderDetail(byId(state.currentId));
  if(state.view==="profile")renderProfile();return;}
 const go=e.target.closest("[data-go]");if(go){showView(go.dataset.go);return;}
 const legal=e.target.closest("[data-legal]");if(legal){renderLegal(legal.dataset.legal);showView("legal");return;}
 const back=e.target.closest("[data-back]");if(back){goBack();return;}
 const filter=e.target.closest("[data-filter]");if(filter){state.filter=filter.dataset.filter;
  mapState.zoom=1;mapState.panX=0;mapState.panY=0;renderCards();
  if(state.view==="map")drawMainMap();return;}
 const copy=e.target.closest("[data-copy]");if(copy){
  navigator.clipboard?.writeText(copy.dataset.copy).then(()=>toast("📋 Copiado: "+copy.dataset.copy))
   .catch(()=>toast(copy.dataset.copy));return;}
});
$("#brandBtn").onclick=()=>showView("home");
$("#exploreBtn").onclick=()=>showView("explore");
$("#profileChip").onclick=()=>showView("profile");
$("#langBtn").onclick=()=>setLang(state.lang==="es"?"en":"es");
$("#retryBtn").onclick=loadData;
$("#searchInput").addEventListener("input",e=>{state.query=e.target.value;renderCards();});
$("#sortSelect").addEventListener("change",e=>{state.sort=e.target.value;renderCards();});
$("#tilesToggle").onclick=()=>{state.mapTiles=!state.mapTiles;drawMainMap();
 toast(state.mapTiles?"🗺️ Mapa real de OpenStreetMap (con su crédito)":"🎨 Respaldo dibujado, funciona sin internet");};
$("#zoomIn").onclick=()=>{mapState.zoom=Math.min(8,mapState.zoom*1.4);drawMainMap();};
$("#zoomOut").onclick=()=>{mapState.zoom=Math.max(1,mapState.zoom/1.4);
 if(mapState.zoom===1){mapState.panX=0;mapState.panY=0;}drawMainMap();};
$("#zoomReset").onclick=()=>{mapState.zoom=1;mapState.panX=0;mapState.panY=0;drawMainMap();};
/* Gestos del mapa: arrastrar, pellizcar, tocar una ruta */
(function mapGestures(){
 const cv=$("#mainMap");let pointers=new Map(),moved=0,lastDist=0;
 cv.addEventListener("pointerdown",e=>{pointers.set(e.pointerId,[e.offsetX,e.offsetY]);moved=0;cv.setPointerCapture(e.pointerId);});
 cv.addEventListener("pointermove",e=>{
  if(!pointers.has(e.pointerId))return;
  const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.offsetX,e.offsetY]);
  if(pointers.size===1){const dx=e.offsetX-prev[0],dy=e.offsetY-prev[1];
   moved+=Math.abs(dx)+Math.abs(dy);
   if(mapState.zoom>1&&moved>4){mapState.panX+=dx;mapState.panY+=dy;drawMainMap();}}
  else if(pointers.size===2){const pts=[...pointers.values()];
   const dist=Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1]);
   if(lastDist)mapState.zoom=Math.max(1,Math.min(8,mapState.zoom*dist/lastDist));
   lastDist=dist;moved=99;drawMainMap();}});
 const end=e=>{const wasTap=pointers.size===1&&moved<6;pointers.delete(e.pointerId);lastDist=0;
  if(wasTap&&mapState.proj){let best=null;
   (mapState.list.length?mapState.list:state.travelers).forEach(tr=>{
    unwrapPoints(tr.points).forEach(p=>{const[x,y]=mapState.proj.px(p[0],p[1]);
     const d=Math.hypot(x-e.offsetX,y-e.offsetY);if(!best||d<best.d)best={d,id:tr.id};});});
   if(best&&best.d<34)openTraveler(best.id);}};
 cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);
})();
let resizeT;window.addEventListener("resize",()=>{clearTimeout(resizeT);resizeT=setTimeout(()=>{
 if(state.view==="map")drawMainMap();
 if(state.view==="compare")renderCompare();
 if(state.view==="detail"&&state.currentId){const tr=byId(state.currentId);updatePlayback(tr);
  drawChart($("#chartDist"),tr.cum,tr.color,"km");drawChart($("#chartLat"),tr.points.map(p=>p[0]),"#0b6e8c","°");}
},180);});
/* Instalar PWA */
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("#installBtn").hidden=false;});
$("#installBtn").onclick=async()=>{if(!installPrompt)return;installPrompt.prompt();
 const choice=await installPrompt.userChoice;if(choice.outcome==="accepted")$("#installBtn").hidden=true;installPrompt=null;};
/* Service worker + aviso de actualización */
if("serviceWorker"in navigator&&location.protocol.startsWith("http")){
 window.addEventListener("load",async()=>{
  try{const reg=await navigator.serviceWorker.register("sw.js");
   const showUpdate=()=>{$("#updateBanner").hidden=false;};
   if(reg.waiting)showUpdate();
   reg.addEventListener("updatefound",()=>{const sw=reg.installing;
    if(sw)sw.addEventListener("statechange",()=>{
     if(sw.state==="installed"&&navigator.serviceWorker.controller)showUpdate();});});
   $("#updateBtn").onclick=()=>{if(reg.waiting)reg.waiting.postMessage("SKIP_WAITING");
    setTimeout(()=>location.reload(),350);};
   $("#updateDismiss").onclick=()=>{$("#updateBanner").hidden=true;};
  }catch{/* sin SW la app sigue funcionando en línea */}
 });
}
applySettings();ensureGuest();setLang(state.lang);loadData();
