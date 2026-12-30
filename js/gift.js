/* Viajeros con Pasaporte v1.5 — códigos de regalo 🎁 © 2026 Héctor Valencia.
   Validación local sin internet: el código lleva plan, duración, usos, fecha
   de generación y checksum firmado con clave de la app. Sin servidor todavía:
   apagar un código y contar usos actúa en este celular; el control
   anti-reuso entre celulares llega con el servidor (no se finge). */
(function(){
"use strict";
const LS_GIFT_CODES="vcp_v15_gift_codes";        // lista del dueño (este celular)
const LS_GIFT_USED="vcp_v15_gift_redeemed";      // {codigo:[perfilId,...]} este celular
const REDEEM_WINDOW_DAYS=365;                    // el código se canjea dentro de 1 año
const ALPHABET="ABCDEFGHJKMNPQRSTUVWXYZ234567890"; // 32, sin I/L/O/U
const PLANS=[
 {key:"explorador",icon:"🧭",name:"Explorador Premium",desc:"Todo el pasaporte familiar sin pagar"},
 {key:"ficha",icon:"📄",name:"Ficha patrocinada",desc:"Una ficha educativa patrocinada"},
 {key:"aula",icon:"🏫",name:"Aula / Escuela exploradora",desc:"Modo aula y hojas para tu grupo"},
 {key:"negocio",icon:"🌊",name:"Negocio del Golfo",desc:"Patrocinador local del Golfo"},
];
const DURATIONS=[30,180,365,0];
const USES=[1,2,3,5,10,20,50,0];
const planByKey=k=>PLANS.find(p=>p.key===k)||PLANS[0];
const durLabel=d=>d===0?"sin vencimiento":d===30?"30 días":d===180?"6 meses":"1 año";
const usesLabel=u=>u===0?"sin límite de usos":u===1?"1 uso":u+" usos";
const fmtDay=iso=>iso?new Date(iso).toLocaleDateString("es-MX",{day:"numeric",month:"long",year:"numeric"}):"sin vencimiento";

function checksum(payload){
 let h=2166136261;const s="viajeros-con-pasaporte-hv-2026:"+payload;
 for(let r=0;r<3;r++)for(let i=0;i<s.length;i++){
  h^=s.charCodeAt(i)+r*31;h=Math.imul(h,16777619);h^=h>>>13;}
 h>>>=0;
 return ALPHABET[h%32]+ALPHABET[Math.floor(h/32)%32]+ALPHABET[Math.floor(h/1024)%32];
}
const EPOCH=Date.UTC(2020,0,1);
function encodeDay(date){
 let n=Math.max(0,Math.floor((date.getTime()-EPOCH)/864e5));
 let out="";for(let i=0;i<3;i++){out=ALPHABET[n%32]+out;n=Math.floor(n/32);}
 return out;
}
function decodeDay(txt){
 let n=0;for(const c of txt)n=n*32+ALPHABET.indexOf(c);
 return new Date(EPOCH+n*864e5);
}
function randomChars(n){
 const buf=new Uint8Array(n);
 if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(buf);
 else for(let i=0;i<n;i++)buf[i]=Math.floor(Math.random()*256);
 return [...buf].map(b=>ALPHABET[b%32]).join("");
}
/* Código: VCP-XXXX-XXXX-XXXX
   [plan+duración][usos][fecha 3][azar 4][checksum 3] */
function makeCode(opts){
 const planIdx=Math.max(0,PLANS.findIndex(p=>p.key===opts.plan));
 const durIdx=Math.max(0,DURATIONS.indexOf(+opts.days));
 const useIdx=Math.max(0,USES.indexOf(+opts.uses));
 const issued=opts.issuedAt?new Date(opts.issuedAt):new Date();
 const payload=ALPHABET[planIdx*4+durIdx]+ALPHABET[useIdx]+encodeDay(issued)+(opts.random||randomChars(4));
 const body=payload+checksum(payload);
 return "VCP-"+body.slice(0,4)+"-"+body.slice(4,8)+"-"+body.slice(8,12);
}
function parseCode(txt){
 let clean=String(txt||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
 if(clean.startsWith("VCP"))clean=clean.slice(3);
 if(clean.length!==12)return null;
 const payload=clean.slice(0,9);
 if([...payload].some(c=>!ALPHABET.includes(c)))return null;
 if(checksum(payload)!==clean.slice(9,12))return null;
 const combo=ALPHABET.indexOf(payload[0]);
 const plan=PLANS[Math.floor(combo/4)],days=DURATIONS[combo%4];
 const uses=USES[ALPHABET.indexOf(payload[1])];
 if(!plan||days===undefined||uses===undefined)return null;
 const issued=decodeDay(payload.slice(2,5));
 return {code:"VCP-"+clean.slice(0,4)+"-"+clean.slice(4,8)+"-"+clean.slice(8,12),
  plan:plan.key,planName:plan.name,days,uses,
  issuedAt:issued.toISOString(),
  redeemBy:new Date(issued.getTime()+REDEEM_WINDOW_DAYS*864e5).toISOString()};
}
const listCodes=()=>loadJSON(LS_GIFT_CODES,[]);
const saveCodes=list=>saveJSON(LS_GIFT_CODES,list);
const usedMap=()=>loadJSON(LS_GIFT_USED,{});
function validateCode(txt,profileId,now){
 const parsed=parseCode(txt);
 if(!parsed)return{ok:false,reason:"Ese código no es válido. Revisa letra por letra o pide uno nuevo a Héctor."};
 const local=listCodes().find(c=>c.code===parsed.code);
 if(local&&local.active===false)
  return{ok:false,parsed,reason:"Ese código fue apagado por el dueño en este celular. Pídele uno nuevo a Héctor."};
 const at=now?new Date(now):new Date();
 if(at>new Date(parsed.redeemBy))
  return{ok:false,parsed,reason:"Ese código ya venció (se canjeaba hasta el "+fmtDay(parsed.redeemBy)+"). Pídele uno nuevo a Héctor."};
 const usedBy=usedMap()[parsed.code]||[];
 if(profileId&&usedBy.includes(profileId))
  return{ok:false,parsed,already:true,reason:"Ese código ya lo canjeaste en este perfil. Tu plan sigue como está; si ya venció, pide un código nuevo a Héctor."};
 if(parsed.uses>0&&usedBy.length>=parsed.uses)
  return{ok:false,parsed,reason:"Ese código ya se usó todas sus veces en este celular ("+usesLabel(parsed.uses)+"). Pídele uno nuevo a Héctor."};
 return{ok:true,parsed};
}
function activeGift(data){
 const g=data&&data.gift;if(!g)return null;
 if(g.expiresAt&&new Date(g.expiresAt)<new Date())return null;
 return g;
}
function redeemCode(txt){
 const v=validateCode(txt,state.profile&&state.profile.id);
 if(!v.ok)return v;
 const p=v.parsed,now=new Date();
 const gift={plan:p.plan,planName:p.planName,days:p.days,code:p.code,
  redeemedAt:now.toISOString(),
  expiresAt:p.days===0?null:new Date(now.getTime()+p.days*864e5).toISOString()};
 state.profileData.gift=gift;
 state.profileData.giftHistory=[...(state.profileData.giftHistory||[]),gift];
 persistData();
 const used=usedMap();used[p.code]=[...(used[p.code]||[]),state.profile.id];saveJSON(LS_GIFT_USED,used);
 return{ok:true,parsed:p,gift};
}
function generateGift(opts){
 const code=makeCode(opts);
 const rec={code,plan:opts.plan,planName:planByKey(opts.plan).name,
  days:+opts.days,uses:+opts.uses,note:String(opts.note||"").trim(),
  createdAt:new Date().toISOString(),active:true};
 saveCodes([rec,...listCodes()]);
 return rec;
}
function toggleGift(code){
 const list=listCodes();const rec=list.find(c=>c.code===code);
 if(rec){rec.active=rec.active===false;saveCodes(list);}
 return rec;
}
function whatsappMessage(rec){
 const plan=planByKey(rec.plan);
 return "🎁 ¡Te regalo Viajeros con Pasaporte! 🐢🌊\n"+
  "Tu plan "+plan.icon+" "+plan.name+" gratis por "+durLabel(rec.days)+
  (rec.note?" ("+rec.note+")":"")+".\n"+
  "Abre la app, entra a «Mi pasaporte», toca «🎁 Tengo un código de regalo» y pega este código:\n"+
  rec.code+"\n"+
  "App: "+WEB_APP_URL+"\n— Héctor Valencia";
}
async function copyText(txt,okMsg){
 try{await navigator.clipboard.writeText(txt);toast(okMsg);}
 catch(e){toast(txt);}
}
async function shareText2(txt){
 try{
  if(navigator.share){await navigator.share({text:txt});return;}
  throw new Error("sin compartir");
 }catch(e){copyText(txt,"📋 Mensaje copiado. Pégalo en WhatsApp.");}
}

/* ---------- Estado visible del plan ---------- */
function statusHTML(){
 const p=state.profile;
 if(p&&p.isOwner)
  return `<div class="gift-status owner">👑 <strong>Pase de dueño activo:</strong> todo gratis para ti, sin vencimiento. Tú no pagas tu propia app.</div>`;
 const g=activeGift(state.profileData);
 if(g){
  const plan=planByKey(g.plan);
  return `<div class="gift-status">🎁 <strong>Plan ${plan.icon} ${esc(plan.name)} activo</strong> · gratis ${g.expiresAt?"hasta el "+fmtDay(g.expiresAt):"sin vencimiento"} · código ${esc(g.code)}</div>`;
 }
 const old=state.profileData&&state.profileData.gift;
 if(old)
  return `<div class="gift-status expired">🎁 Tu regalo anterior (${esc(planByKey(old.plan).name)}) ya venció el ${fmtDay(old.expiresAt)}. Canjea un código nuevo si Héctor te mandó otro.</div>`;
 return `<div class="gift-status none">🎁 Sin plan de regalo activo. En prueba todo es gratis; los precios siguen por confirmar.</div>`;
}

/* ---------- Panel de canje ---------- */
function redeemPanelHTML(idPrefix){
 return `<div class="panel gift-panel" id="${idPrefix}GiftPanel">
  <h2>🎁 Tengo un código de regalo</h2>
  <div id="${idPrefix}GiftStatus">${statusHTML()}</div>
  <p class="muted">Si Héctor te mandó un código para su familia, pégalo aquí y tu plan queda gratis por el tiempo del regalo. Se guarda en este perfil, en este celular.</p>
  <label class="field">Tu código de regalo
   <input type="text" id="${idPrefix}GiftInput" autocomplete="off" autocapitalize="characters"
    placeholder="VCP-XXXX-XXXX-XXXX" style="text-transform:uppercase;font-weight:800;letter-spacing:.06em"></label>
  <button class="btn btn-gold btn-big" id="${idPrefix}GiftRedeem">🎁 Canjear mi regalo</button>
  <div id="${idPrefix}GiftResult" style="margin-top:.7rem"></div>
  <p class="muted small">Derecho: el código se valida en tu celular sin internet (checksum firmado). Apagar códigos y contar usos actúa en el celular donde se generó; el control anti-reuso entre celulares llega con el servidor. Nada se cobra dentro de la app.</p>
 </div>`;
}
function bindRedeem(idPrefix){
 const btn=document.querySelector("#"+idPrefix+"GiftRedeem");
 if(!btn)return;
 btn.onclick=()=>{
  const input=document.querySelector("#"+idPrefix+"GiftInput");
  const out=document.querySelector("#"+idPrefix+"GiftResult");
  const r=redeemCode(input.value);
  if(!r.ok){
   out.innerHTML=`<div class="notice-card" style="margin:0">❌ ${esc(r.reason)}</div>`;
   toast("❌ "+r.reason);return;
  }
  const plan=planByKey(r.gift.plan);
  out.innerHTML=`<div class="notice-card" style="margin:0">🎉 ¡Listo! Tu plan <strong>${plan.icon} ${esc(plan.name)}</strong> quedó activo gratis ${r.gift.expiresAt?"hasta el "+fmtDay(r.gift.expiresAt):"sin vencimiento"}. No pagas nada. ¡Bienvenido a la familia Viajeros!</div>`;
  document.querySelector("#"+idPrefix+"GiftStatus").innerHTML=statusHTML();
  beep(1180);toast("🎉 Plan "+plan.name+" activo gratis");
  if(state.view==="sponsors")renderSponsors();
 };
}

/* ---------- Panel del dueño 👑 ---------- */
function ownerPanelHTML(){
 const prices=Object.assign({ficha:199,aula:149,negocio:299},loadJSON(LS_PRICES,{}));
 const priceNote={explorador:"precio por confirmar",ficha:"$"+prices.ficha+"/mes propuesta",
  aula:"$"+prices.aula+"/mes propuesta",negocio:"$"+prices.negocio+"/mes propuesta"};
 const list=listCodes(),used=usedMap();
 return `<div class="panel gift-owner" id="giftOwnerPanel">
  <h2>👑 Panel del dueño · Códigos de regalo</h2>
  <div class="gift-status owner">👑 <strong>Pase de dueño:</strong> entraste como dueño, todo gratis para ti y sin vencimiento. Genera pases para tu familia y que no paguen.</div>
  <div class="gift-form">
   <label class="field">Plan a regalar
    <select id="giftPlan">${PLANS.map(p=>`<option value="${p.key}">${p.icon} ${p.name} (${priceNote[p.key]})</option>`).join("")}</select></label>
   <label class="field">Duración del pase
    <select id="giftDays">${DURATIONS.map(d=>`<option value="${d}" ${d===365?"selected":""}>${durLabel(d)}</option>`).join("")}</select></label>
   <label class="field">Usos del código
    <select id="giftUses">${USES.map(u=>`<option value="${u}" ${u===1?"selected":""}>${usesLabel(u)}</option>`).join("")}</select></label>
   <label class="field">¿Para quién es? (nota solo para ti)
    <input type="text" id="giftNote" maxlength="60" placeholder="Ej. Para Sandra y Aaron"></label>
  </div>
  <button class="btn btn-gold btn-big" id="giftGenerate">🎁 Generar código de regalo</button>
  <div id="giftGenerated" style="margin-top:.8rem"></div>
  <h3>📋 Códigos generados en este celular (${list.length})</h3>
  ${list.length?`<div class="gift-list">${list.map(rec=>{
    const plan=planByKey(rec.plan),n=(used[rec.code]||[]).length;
    const off=rec.active===false;
    return `<div class="gift-item ${off?"off":""}">
     <div class="gift-code">${esc(rec.code)}</div>
     <div>${plan.icon} <strong>${esc(plan.name)}</strong> · ${durLabel(rec.days)} · ${usesLabel(rec.uses)}${rec.uses>0?" · usados aquí: "+n+"/"+rec.uses:" · usados aquí: "+n}
      ${rec.note?`<br><span class="muted">Para: ${esc(rec.note)}</span>`:""}
      <br><small class="muted">Generado el ${fmtDay(rec.createdAt)} · se canjea dentro de 1 año · ${off?"⛔ apagado en este celular":"✅ activo"}</small></div>
     <div class="row wrap gap">
      <button class="btn btn-outline btn-sm" data-gift-copy="${esc(rec.code)}">📋 Copiar código</button>
      <button class="btn btn-sea btn-sm" data-gift-share="${esc(rec.code)}">💬 Mandar por WhatsApp</button>
      <button class="btn ${off?"btn-gold":"btn-danger"} btn-sm" data-gift-toggle="${esc(rec.code)}">${off?"Encender":"Apagar"}</button>
     </div></div>`;}).join("")}</div>`
   :`<p class="muted">Todavía no generas códigos en este celular. Elige plan, duración y usos, y toca el botón dorado.</p>`}
  <p class="muted small">Derecho: la lista y el apagado viven en este celular. El código se valida sin internet en el celular de tu familia; el control anti-reuso entre celulares llega con el servidor.</p>
 </div>`;
}
function bindOwner(){
 const gen=document.querySelector("#giftGenerate");
 if(gen)gen.onclick=()=>{
  const rec=generateGift({
   plan:document.querySelector("#giftPlan").value,
   days:+document.querySelector("#giftDays").value,
   uses:+document.querySelector("#giftUses").value,
   note:document.querySelector("#giftNote").value});
  const plan=planByKey(rec.plan);
  document.querySelector("#giftGenerated").innerHTML=`
   <div class="notice-card" style="margin:0">
    <p style="margin:.1rem 0">🎉 Código listo: <strong>${plan.icon} ${esc(plan.name)}</strong> · ${durLabel(rec.days)} · ${usesLabel(rec.uses)}${rec.note?" · para "+esc(rec.note):""}</p>
    <div class="code-box" style="margin:.6rem 0">${esc(rec.code)}</div>
    <div class="row wrap gap">
     <button class="btn btn-outline btn-sm" data-gift-copy="${esc(rec.code)}">📋 Copiar código</button>
     <button class="btn btn-sea btn-sm" data-gift-share="${esc(rec.code)}">💬 Mandar por WhatsApp</button>
     <button class="btn btn-outline btn-sm" data-gift-msg="${esc(rec.code)}">📋 Copiar mensaje listo</button>
    </div>
    <p class="muted small" style="margin:.6rem 0 0">Mensaje listo: «${esc(whatsappMessage(rec).split("\n")[0])} Tu plan ${esc(plan.name)} gratis por ${durLabel(rec.days)}…» con el código y el link de la app.</p>
   </div>`;
  beep(1180);toast("🎁 Código generado: "+rec.code);
  refreshOwnerList();
 };
 document.querySelectorAll("[data-gift-copy]").forEach(b=>b.onclick=()=>copyText(b.dataset.giftCopy,"📋 Código copiado: "+b.dataset.giftCopy));
 document.querySelectorAll("[data-gift-msg]").forEach(b=>b.onclick=()=>{
  const rec=listCodes().find(c=>c.code===b.dataset.giftMsg);
  if(rec)copyText(whatsappMessage(rec),"📋 Mensaje listo copiado. Pégalo en WhatsApp.");});
 document.querySelectorAll("[data-gift-share]").forEach(b=>b.onclick=()=>{
  const rec=listCodes().find(c=>c.code===b.dataset.giftShare);
  if(rec)shareText2(whatsappMessage(rec));});
 document.querySelectorAll("[data-gift-toggle]").forEach(b=>b.onclick=()=>{
  const rec=toggleGift(b.dataset.giftToggle);
  toast(rec&&rec.active===false?"⛔ Código apagado en este celular":"✅ Código encendido");
  refreshOwnerList();});
}
function refreshOwnerList(){
 const host=document.querySelector("#giftOwnerPanel");
 if(!host)return;
 const generated=document.querySelector("#giftGenerated");
 const keep=generated?generated.innerHTML:"";
 const plan=document.querySelector("#giftPlan")?.value;
 const days=document.querySelector("#giftDays")?.value;
 const uses=document.querySelector("#giftUses")?.value;
 const note=document.querySelector("#giftNote")?.value;
 host.outerHTML=ownerPanelHTML();
 if(plan)document.querySelector("#giftPlan").value=plan;
 if(days)document.querySelector("#giftDays").value=days;
 if(uses)document.querySelector("#giftUses").value=uses;
 if(note)document.querySelector("#giftNote").value=note;
 if(keep)document.querySelector("#giftGenerated").innerHTML=keep;
 bindOwner();
}
const ownerHintHTML=()=>state.profile&&state.profile.isOwner?ownerPanelHTML():
 `<div class="panel"><h2>👑 Panel del dueño</h2>
  <p class="muted">Los códigos de regalo los genera el dueño desde su perfil con PIN (👑 Soy el dueño, en «Mi pasaporte»). Si eres Héctor, entra con tu perfil dueño y aquí aparece tu panel completo.</p>
  <button class="btn btn-outline btn-sm" data-go="profile">🎒 Ir a Mi pasaporte</button></div>`;

/* ---------- Inyección en pantallas existentes ---------- */
function injectHomeGift(){
 const menu=document.querySelector("#homeMenu");
 if(menu&&!document.querySelector("#giftHomeTile")){
  const tile=document.createElement("button");
  tile.className="menu-tile";tile.id="giftHomeTile";
  tile.innerHTML=`<span>🎁</span>Tengo un código de regalo<small>Canjea tu pase gratis</small>`;
  tile.onclick=()=>{showView("profile");
   setTimeout(()=>document.querySelector("#profileGiftPanel")?.scrollIntoView({behavior:"smooth",block:"start"}),80);};
  menu.appendChild(tile);
 }
 const entry=document.querySelector("#homeEntry");
 if(entry&&!document.querySelector("#giftHomeStatus")){
  const div=document.createElement("div");div.id="giftHomeStatus";
  div.innerHTML=statusHTML();entry.after(div);
 }
}
function injectProfileGift(){
 const host=document.querySelector("#profileBody");
 if(!host||document.querySelector("#profileGiftPanel"))return;
 const wrap=document.createElement("div");
 wrap.innerHTML=redeemPanelHTML("profile")+(state.profile&&state.profile.isOwner?ownerPanelHTML():"");
 host.appendChild(wrap);
 bindRedeem("profile");bindOwner();
}
function injectSponsorsGift(){
 const host=document.querySelector("#sponsorsBody");
 if(!host||document.querySelector("#sponsorsGiftPanel"))return;
 const wrap=document.createElement("div");
 wrap.innerHTML=redeemPanelHTML("sponsors")+ownerHintHTML();
 host.appendChild(wrap);
 bindRedeem("sponsors");bindOwner();
}
const _renderHome=renderHome;
renderHome=function(){_renderHome();injectHomeGift();};
const _renderProfile=renderProfile;
renderProfile=function(){_renderProfile();injectProfileGift();};
const _renderSponsors=renderSponsors;
renderSponsors=function(){_renderSponsors();injectSponsorsGift();};

window.VCP_GIFT={PLANS,DURATIONS,USES,makeCode,parseCode,validateCode,redeemCode,
 generateGift,toggleGift,listCodes,activeGift,whatsappMessage,durLabel,usesLabel,statusHTML};
})();
