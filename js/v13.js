/* Viajeros con Pasaporte v1.3 — mapa vivo honesto, juego familiar, aula,
   patrocina una ficha y respaldo entre celulares. © 2026 Héctor Valencia.
   Todo histórico/calculado: nunca ubicación en vivo de especies en riesgo. */
(function(){
"use strict";
const MONTHS=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
const dayOfYear=d=>{const s=new Date(d.getFullYear(),0,0);return Math.floor((d-s)/864e5);};
function pointsByMonth(){const m=Array(12).fill(0);state.travelers.forEach(tr=>tr.points.forEach(p=>{const d=new Date(p[2]);if(!isNaN(d))m[d.getUTCMonth()]++;}));return m;}
function seasonWindow(tr){const m=Array(12).fill(0);tr.points.forEach(p=>{const d=new Date(p[2]);if(!isNaN(d))m[d.getUTCMonth()]++;});
 const max=Math.max(...m,1);return m.map((v,i)=>({month:MONTHS[i],v,pct:Math.round(v/max*100)}));}
function thisWeekYearsAgo(){
 const now=new Date(),doy=dayOfYear(now),out=[];
 state.travelers.forEach(tr=>{let best=null;
  tr.points.forEach(p=>{const d=new Date(p[2]);if(isNaN(d))return;
   let diff=Math.abs(dayOfYear(new Date(now.getFullYear(),d.getUTCMonth(),d.getUTCDate()))-doy);
   diff=Math.min(diff,365-diff);
   if(diff<=3){const km=haversine([TAMPICO.lat,TAMPICO.lon],[p[0],p[1]]);
    if(!best||km<best.km)best={tr,point:p,km,diff};}});
  if(best)out.push(best);});
 return out.sort((a,b)=>a.km-b.km);}
function favNotices(){
 const d=state.profileData,out=thisWeekYearsAgo();
 return out.filter(x=>d.favorites.includes(x.tr.id));}
async function loadWeather(){
 const box=document.querySelector("#weatherBox");if(!box)return;
 const cached=loadJSON("vcp_v13_weather",null);
 const show=(w,note)=>{box.innerHTML=`<strong>🌤️ Tampico hoy (clima público, no del animal):</strong>
  ${w.temp}°C · viento ${w.wind} km/h · ${esc(w.label)}<br><small class="muted">${esc(note)} Fuente: Open-Meteo (sin llave). Si no hay internet, mostramos el último dato guardado.</small>`;};
 if(cached)show(cached,"Último dato guardado en este celular.");
 try{
  const url="https://api.open-meteo.com/v1/forecast?latitude=22.2331&longitude=-97.8611&current=temperature_2m,wind_speed_10m,weather_code&timezone=America%2FMonterrey";
  const r=await fetch(url);if(!r.ok)throw new Error("clima");
  const j=await r.json();const c=j.current||{};
  const labels={0:"despejado",1:"casi despejado",2:"parcialmente nublado",3:"nublado",45:"niebla",51:"llovizna",61:"lluvia",80:"chubascos",95:"tormenta"};
  const w={temp:Math.round(c.temperature_2m),wind:Math.round(c.wind_speed_10m),label:labels[c.weather_code]||"clima variable",at:new Date().toISOString()};
  saveJSON("vcp_v13_weather",w);show(w,"Actualizado ahorita.");
 }catch(e){if(!cached)box.innerHTML=`<strong>🌤️ Clima de Tampico:</strong> sin internet ahorita. El mapa histórico sigue funcionando sin conexión. <small class="muted">Fuente cuando haya red: Open-Meteo.</small>`;}
}
function renderLivingMap(){
 const host=document.querySelector("#travelerDay");if(!host||!state.travelers.length)return;
 let el=document.querySelector("#livingMap");
 if(!el){el=document.createElement("div");el.id="livingMap";host.after(el);}
 const months=pointsByMonth(),max=Math.max(...months,1);
 const week=thisWeekYearsAgo().slice(0,4),favs=favNotices();
 el.innerHTML=`<div class="panel living-panel">
  <h2>🌊 Mapa vivo honesto</h2>
  <p class="muted">Temporadas y aniversarios calculados de rutas <strong>históricas</strong> generalizadas. No es dónde está ningún animal hoy.</p>
  <h3>📅 Temporadas de viaje (registros históricos por mes)</h3>
  <div class="season-bars" role="img" aria-label="Registros históricos por mes">${months.map((v,i)=>`<div class="season-col"><div class="season-bar" style="height:${Math.max(6,Math.round(v/max*72))}px"></div><small>${MONTHS[i]}</small><small class="muted">${v}</small></div>`).join("")}</div>
  <h3>🎂 Esta semana, hace años…</h3>
  ${week.length?`<ul class="week-list">${week.map(x=>`<li><button class="linklike" data-open="${esc(x.tr.id)}">${esc(x.tr.nickname)}</button> (${esc(x.tr.speciesEs)}) pasó a <strong>${fmtKm(x.km)}</strong> de Tampico el ${fmtDate(x.point[2])} (histórico).</li>`).join("")}</ul>`:`<p class="muted">Esta semana no hay aniversarios de ruta registrados cerca de estas fechas. Prueba el diario por fecha.</p>`}
  ${favs.length?`<div class="notice-card">⭐ <strong>Aviso de tus favoritos:</strong> ${favs.map(x=>esc(x.tr.nickname)).join(", ")} tiene aniversario de ruta esta semana (histórico).</div>`:""}
  <div id="weatherBox" class="weather-box">🌤️ Cargando clima público de Tampico…</div>
 </div>`;
 loadWeather();
}
/* ---------- Juego familiar ---------- */
function explorerLevel(d){
 const stamps=Object.values(d.stamps||{}).reduce((a,s)=>a+s.length,0);
 const score=(d.points||0)+stamps*10+(d.album||[]).length*25;
 const levels=[[0,"🌱 Explorador semilla"],[100,"🧭 Explorador de costa"],[300,"🌊 Explorador del Golfo"],[700,"🐋 Guardián viajero"],[1500,"👑 Leyenda del pasaporte"]];
 let cur=levels[0],next=null;
 levels.forEach((l,i)=>{if(score>=l[0]){cur=l;next=levels[i+1]||null;}});
 return {score,cur,next,stamps};}
function weeklyMissions(){
 const now=new Date();const week=Math.floor(dayOfYear(now)/7);
 const rnd=seededRand("semana-"+now.getFullYear()+"-"+week);
 const pool=[...state.travelers].sort(()=>rnd()-.5).slice(0,3);
 return pool.map((tr,i)=>({tr,text:["Abre su pasaporte y gana su sello de visita","Márcalo favorito y lee su historia en voz alta","Compáralo con otro viajero en la carrera justa"][i%3]}));}
function specialStamps(d){
 const species=new Set(state.travelers.filter(tr=>d.album.includes(tr.id)).map(tr=>tr.speciesSci||tr.speciesEs));
 const types=new Set(state.travelers.filter(tr=>d.album.includes(tr.id)).map(tr=>tr.typeKey));
 return [
  {icon:"🐢",name:"Amigo de tortugas",got:types.has("tortugas")},
  {icon:"🦈",name:"Amigo de tiburones",got:types.has("tiburones")},
  {icon:"🐋",name:"Amigo de ballenas",got:types.has("ballenas")},
  {icon:"🕊️",name:"Amigo de aves",got:types.has("aves")},
  {icon:"🌎",name:"Coleccionista",got:species.size>=5},
  {icon:"🔥",name:"Racha de 3 días",got:(d.streak||0)>=3},
  {icon:"⭐",name:"100 puntos",got:(d.points||0)>=100},
  {icon:"🎒",name:"Álbum completo",got:d.album.length>=state.travelers.length&&state.travelers.length>0}];}
function localRanking(){
 return getProfiles().map(p=>{const d=loadProfileData(p.id);const lv=explorerLevel(d);
  return {name:p.name,avatar:p.avatar,score:lv.score,points:d.points||0,album:(d.album||[]).length};})
  .sort((a,b)=>b.score-a.score);}
function passportPNG(){
 const p=state.profile,d=state.profileData,lv=explorerLevel(d);
 const cv=document.createElement("canvas");cv.width=900;cv.height=560;const c=cv.getContext("2d");
 const g=c.createLinearGradient(0,0,900,560);g.addColorStop(0,"#06283d");g.addColorStop(1,"#0b4f6c");
 c.fillStyle=g;c.fillRect(0,0,900,560);
 c.fillStyle="#f2b33d";c.fillRect(0,0,26,560);
 c.fillStyle="#fff3d6";c.font="bold 52px system-ui,sans-serif";c.fillText("Viajeros con Pasaporte",60,90);
 c.font="34px system-ui,sans-serif";c.fillText((typeof p.avatar==="string"?p.avatar:"🧭")+" "+p.name,60,170);
 c.font="30px system-ui,sans-serif";
 c.fillText(lv.cur[1],60,235);
 c.fillText("⭐ "+(d.points||0)+" puntos · 🎒 "+d.album.length+"/"+state.travelers.length+" viajeros descubiertos",60,300);
 c.fillText("🔥 Racha: "+(d.streak||0)+" días · Sellos: "+lv.stamps,60,360);
 const got=specialStamps(d).filter(s=>s.got).map(s=>s.icon+" "+s.name).join("  ");
 c.font="26px system-ui,sans-serif";c.fillText(got||"Aún sin sellos especiales: ¡a explorar!",60,430);
 c.font="24px system-ui,sans-serif";c.fillStyle="#7fe0d4";
 c.fillText("Rutas históricas reales · Sin ubicación en vivo",60,490);
 c.fillStyle="#fff3d6";c.font="22px system-ui,sans-serif";
 c.fillText("© 2026 Héctor Valencia · elthorvalencia-collab.github.io/viajeros-con-pasaporte-app",60,530);
 const a=document.createElement("a");a.href=cv.toDataURL("image/png");
 a.download="mi-pasaporte-viajeros.png";a.click();
 toast("🖼️ Tu tarjeta de pasaporte se descargó. ¡Compártela!");}
function backupCode(){
 const p=state.profile,d=state.profileData;
 const payload={app:"viajeros-con-pasaporte",version:"1.4",exportado:new Date().toISOString(),
  perfil:{nombre:p.name,tipo:p.type==="account"?"guest":p.type,avatar:p.avatar},datos:d};
 return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));}
function importBackup(code){
 try{
  const payload=JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
  if(payload.app!=="viajeros-con-pasaporte"||!payload.datos)throw new Error("código");
  const name=(payload.perfil&&payload.perfil.nombre)||"Importado";
  const prof={id:"imp-"+Date.now().toString(36),name:name+" (importado)",type:"guest",
   avatar:(payload.perfil&&payload.perfil.avatar)||"🎒",created:new Date().toISOString()};
  const profiles=getProfiles();profiles.push(prof);saveJSON(LS_PROFILES,profiles);
  saveJSON(profileDataKey(prof.id),Object.assign(blankData(),payload.datos));
  setActiveProfile(prof);renderProfile();renderCards();
  toast("🎒 Pasaporte importado: sellos, favoritos y puntos ya están en este celular.");
 }catch(e){toast("Ese código de respaldo no se pudo leer. Revisa que esté completo.");}}
function injectProfileV13(){
 const host=document.querySelector("#profileBody");if(!host||document.querySelector("#v13Profile"))return;
 const d=state.profileData,lv=explorerLevel(d);
 const speciesMap={};
 state.travelers.forEach(tr=>{const k=tr.speciesEs;(speciesMap[k]=speciesMap[k]||[]).push(tr);});
 const albumHTML=Object.entries(speciesMap).map(([sp,list])=>{
  const got=list.filter(tr=>d.album.includes(tr.id)).length;
  return `<div class="species-progress"><span>${esc(sp)}</span><div class="progress"><div style="width:${Math.round(got/list.length*100)}%"></div></div><small>${got}/${list.length}</small></div>`;}).join("");
 const missions=weeklyMissions();
 const rank=localRanking();
 const div=document.createElement("div");div.id="v13Profile";
 div.innerHTML=`
 <div class="panel"><h2>${lv.cur[1]}</h2>
  <p class="muted">Nivel de explorador calculado de tus puntos, sellos y álbum. ${lv.next?`Te faltan <strong>${lv.next[0]-lv.score}</strong> para ${lv.next[1]}.`:"¡Nivel máximo!"}</p>
  <div class="progress big"><div style="width:${lv.next?Math.min(100,Math.round(lv.score/lv.next[0]*100)):100}%"></div></div>
  <h3>🏅 Sellos especiales</h3>
  <div class="special-stamps">${specialStamps(d).map(s=>`<span class="special-stamp ${s.got?"got":"locked"}">${s.icon} ${s.name}</span>`).join("")}</div>
  <h3>📚 Álbum por especie</h3>${albumHTML}
  <div class="row wrap gap" style="margin-top:.8rem">
   <button class="btn btn-gold" id="passportPngBtn">🖼️ Descargar mi tarjeta de pasaporte</button>
  </div></div>
 <div class="panel"><h2>🎯 Misiones de esta semana</h2>
  <ul class="week-list">${missions.map(m=>`<li><button class="linklike" data-open="${esc(m.tr.id)}">${esc(m.tr.nickname)}</button> — ${esc(m.text)}.</li>`).join("")}</ul>
  <h3>🏆 Ranking familiar (solo este celular)</h3>
  <ol class="rank-list">${rank.map(r=>`<li>${esc(typeof r.avatar==="string"?r.avatar:"🧭")} <strong>${esc(r.name)}</strong> · ${r.score} pts de explorador · ${r.album} viajeros</li>`).join("")}</ol>
  <p class="muted small">Ranking local declarado: solo perfiles de este teléfono. La sincronización entre celulares está en preparación; mientras, usa tu respaldo de abajo.</p></div>
 <div class="panel"><h2>☁️ Mi pasaporte en otro celular</h2>
  <p class="muted">Sincronización automática: <strong>en preparación</strong> (sin fingir servidor). Hoy puedes pasar tu pasaporte con un código de respaldo: cópialo y pégalo en el otro celular, o descarga el archivo. No lleva PIN ni número completo.</p>
  <label class="field">Tu código de respaldo<textarea id="backupCode" rows="3" readonly></textarea></label>
  <div class="row wrap gap">
   <button class="btn btn-sea btn-sm" id="copyBackup">📋 Copiar código</button>
   <button class="btn btn-outline btn-sm" id="downloadBackup">⬇ Descargar respaldo</button>
  </div>
  <label class="field" style="margin-top:.8rem">Pegar código de otro celular<textarea id="importCode" rows="3" placeholder="Pega aquí el código completo"></textarea></label>
  <button class="btn btn-gold btn-sm" id="importBackupBtn">🎒 Importar pasaporte</button>
 </div>`;
 host.appendChild(div);
 document.querySelector("#passportPngBtn").onclick=passportPNG;
 const codeEl=document.querySelector("#backupCode");codeEl.value=backupCode();
 document.querySelector("#copyBackup").onclick=async()=>{
  try{await navigator.clipboard.writeText(codeEl.value);toast("📋 Código copiado. Pégalo en tu otro celular.");}
  catch(e){codeEl.select();toast("Selecciona y copia el código manualmente.");}};
 document.querySelector("#downloadBackup").onclick=()=>{
  const blob=new Blob([codeEl.value],{type:"text/plain"});const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="respaldo-viajeros.txt";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
 document.querySelector("#importBackupBtn").onclick=()=>importBackup(document.querySelector("#importCode").value);
}
/* ---------- Aula y patrocina una ficha ---------- */
function injectSchoolV13(){
 const host=document.querySelector("#schoolBody");if(!host||document.querySelector("#v13School"))return;
 let code=localStorage.getItem("vcp_v13_class_code");
 if(!code){code="CLASE-"+hashStr("clase-"+Date.now()).slice(0,6);localStorage.setItem("vcp_v13_class_code",code);}
 const div=document.createElement("div");div.id="v13School";
 div.innerHTML=`<div class="panel"><h2>🏫 Código de clase</h2>
  <p class="muted">Comparte este código con tu grupo para el reto familiar de la semana. Es local, sin cuentas de menores ni datos personales.</p>
  <p class="class-code">${esc(code)}</p>
  <div class="row wrap gap">
   <button class="btn btn-sea btn-sm" id="newClassCode">↻ Generar otro código</button>
   <button class="btn btn-outline btn-sm" id="shareAppBtn">📲 Compartir la app</button>
  </div>
  <p class="muted small">QR de la app para el salón: está en la página de descarga y en el cartel. Hoja imprimible: usa el botón de imprimir de arriba, funciona sin internet.</p></div>`;
 host.appendChild(div);
 document.querySelector("#newClassCode").onclick=()=>{
  localStorage.removeItem("vcp_v13_class_code");div.remove();injectSchoolV13();};
 document.querySelector("#shareAppBtn").onclick=async()=>{
  const data={title:"Viajeros con Pasaporte",text:"Sigue rutas históricas reales de animales con pasaporte. Sin ubicación en vivo.",url:WEB_APP_URL};
  try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(WEB_APP_URL);toast("📋 Link copiado para compartir.");}}
  catch(e){}};
}
function injectSponsorsV13(){
 const host=document.querySelector("#sponsorsBody");if(!host||document.querySelector("#v13Sponsors"))return;
 const prices=Object.assign({ficha:199,aula:149,negocio:299},loadJSON(LS_PRICES,{}));
 const div=document.createElement("div");div.id="v13Sponsors";
 div.innerHTML=`<div class="panel"><h2>🤝 Patrocina una ficha, no un animal</h2>
  <p class="muted">Tu negocio o escuela aparece junto al crédito científico de una ficha educativa. Nunca vendemos ubicación de animales ni ponemos anuncios sobre el animal.</p>
  <div class="sponsor-grid">
   <div class="sponsor-slot"><strong>📄 Ficha patrocinada</strong><br><span class="price">$${prices.ficha}/mes</span><br><small class="muted">Propuesta por confirmar · TU NEGOCIO AQUÍ</small></div>
   <div class="sponsor-slot"><strong>🏫 Aula patrocinada</strong><br><span class="price">$${prices.aula}/mes</span><br><small class="muted">Propuesta por confirmar · TU ESCUELA AQUÍ</small></div>
   <div class="sponsor-slot"><strong>🌊 Negocio del Golfo</strong><br><span class="price">$${prices.negocio}/mes</span><br><small class="muted">Propuesta por confirmar · TU NEGOCIO AQUÍ</small></div>
  </div>
  <p class="muted small">Precios propuesta accesibles, editables solo por el perfil dueño local. En prueba todo es gratis; nada se cobra dentro de la app.</p></div>`;
 host.appendChild(div);
}
/* Envolver renders existentes sin romper v1.2 */
const _renderHome=renderHome;
renderHome=function(){_renderHome();renderLivingMap();};
const _renderProfile=renderProfile;
renderProfile=function(){_renderProfile();injectProfileV13();};
const _renderSchool=renderSchool;
renderSchool=function(){_renderSchool();injectSchoolV13();};
const _renderSponsors=renderSponsors;
renderSponsors=function(){_renderSponsors();injectSponsorsV13();};
window.VCP_V13={pointsByMonth,thisWeekYearsAgo,explorerLevel,weeklyMissions,specialStamps,localRanking,backupCode,importBackup,seasonWindow};
})();
