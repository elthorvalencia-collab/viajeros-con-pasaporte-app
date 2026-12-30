/* Viajeros con Pasaporte v1.6 REALISMO — presentación animada, voz mexicana,
   ambiente marino original y visual cinematográfico. © 2026 Héctor Valencia.
   Ilustraciones originales (no fotos ni individuos rastreados). Sin ubicación en vivo. */
(function(){
"use strict";
const $s=s=>document.querySelector(s);
const store={
 get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v);}catch(e){return d;}},
 set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
};
const prefs=Object.assign({rate:0.95,voiceURI:"",ambientVol:0.5,fluid:"auto"},store.get("vcp_v16_prefs",{}));
const savePrefs=()=>store.set("vcp_v16_prefs",prefs);

/* ---------- Voz mexicana del dispositivo ---------- */
function pickMexicanVoice(){
 if(!("speechSynthesis" in window))return null;
 const vs=speechSynthesis.getVoices()||[];
 if(prefs.voiceURI){const saved=vs.find(v=>v.voiceURI===prefs.voiceURI);if(saved)return saved;}
 const score=v=>{
  const lang=(v.lang||"").toLowerCase().replace("_","-"),name=(v.name||"").toLowerCase();
  let s=0;
  if(lang==="es-mx")s+=100; else if(lang.startsWith("es-mx"))s+=90;
  else if(lang==="es-419")s+=60; else if(lang.startsWith("es"))s+=40;
  if(/mexic|méxico|mexico|paulina|jorge|dalia|raul|raúl|lucia|lucía/.test(name))s+=35;
  if(/google/.test(name))s+=12;
  if(v.localService)s+=6;
  if(/españa|spain|es-es/.test(name+" "+lang))s-=18;
  return s;
 };
 const ranked=vs.filter(v=>(v.lang||"").toLowerCase().startsWith("es")).sort((a,b)=>score(b)-score(a));
 return ranked[0]||null;
}
function voiceLabel(){
 const v=pickMexicanVoice();
 if(!("speechSynthesis" in window))return "Este celular no trae voz; la presentación se lee con subtítulos grandes.";
 if(!v)return "Voz en español del dispositivo (se pedirá es-MX).";
 return "Voz: "+v.name+" · "+v.lang;
}
let ambient=null;
function duck(on){ if(ambient&&ambient.gain){ const t=ambient.ctx.currentTime;
 ambient.gain.gain.cancelScheduledValues(t);
 ambient.gain.gain.linearRampToValueAtTime(on?ambient.base*0.22:ambient.base,t+0.35);} }
function speakMX(text,onend){
 if(!("speechSynthesis" in window)){if(onend)onend();return false;}
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);
 u.lang="es-MX"; u.rate=prefs.rate; u.pitch=1.0; u.volume=1;
 const v=pickMexicanVoice(); if(v)u.voice=v;
 duck(true);
 u.onend=u.onerror=()=>{duck(false);if(onend)onend();};
 speechSynthesis.speak(u);
 return true;
}
if("speechSynthesis" in window){speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>{refreshVoiceUI();};}
/* Reemplaza la voz anterior de la app por la mexicana elegida */
const _oldSpeak=(typeof speak==="function")?speak:null;
speak=function(text){
 if(typeof state!=="undefined"&&state.lang==="en"&&_oldSpeak){_oldSpeak(text);return;}
 if(!speakMX(text)&&typeof toast==="function")toast("Este navegador no trae voz. Puedes leer el resumen en pantalla.");
};

/* ---------- Ambiente marino original generado (olas/viento/aves suaves) ---------- */
function startAmbient(){
 if(ambient){ambient.ctx.resume();return ambient;}
 const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return null;
 const ctx=new AC(), master=ctx.createGain();
 const base=0.16*prefs.ambientVol+0.02; master.gain.value=base; master.connect(ctx.destination);
 // Ruido rosa suave = olas + viento
 const len=ctx.sampleRate*4, buf=ctx.createBuffer(1,len,ctx.sampleRate), d=buf.getChannelData(0);
 let last=0; for(let i=0;i<len;i++){const w=Math.random()*2-1; last=(last+0.02*w)/1.02; d[i]=last*3.2;}
 const noise=ctx.createBufferSource(); noise.buffer=buf; noise.loop=true;
 const lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=520;
 const waveGain=ctx.createGain(); waveGain.gain.value=0.75;
 noise.connect(lp).connect(waveGain).connect(master); noise.start();
 // Oleaje lento
 const lfo=ctx.createOscillator(), lfoG=ctx.createGain();
 lfo.frequency.value=0.09; lfoG.gain.value=0.32; lfo.connect(lfoG).connect(waveGain.gain); lfo.start();
 const lfo2=ctx.createOscillator(), lfo2G=ctx.createGain();
 lfo2.frequency.value=0.055; lfo2G.gain.value=190; lfo2.connect(lfo2G).connect(lp.frequency); lfo2.start();
 // Aves lejanas muy suaves, de vez en cuando
 let birdTimer=null;
 const chirp=()=>{
  if(!ambient||ambient.stopped)return;
  const t=ctx.currentTime+0.05,o=ctx.createOscillator(),g=ctx.createGain();
  o.type="sine"; o.frequency.setValueAtTime(2400+Math.random()*700,t);
  o.frequency.exponentialRampToValueAtTime(1750,t+0.22);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.018,t+0.05);
  g.gain.exponentialRampToValueAtTime(0.0001,t+0.3);
  o.connect(g).connect(master); o.start(t); o.stop(t+0.35);
  birdTimer=setTimeout(chirp,7000+Math.random()*9000);
 };
 ambient={ctx,gain:master,base,stopped:false,stop(){this.stopped=true;clearTimeout(birdTimer);ctx.close();ambient=null;}};
 birdTimer=setTimeout(chirp,2500);
 return ambient;
}
function setAmbient(on){
 if(on){const a=startAmbient();if(!a&&typeof toast==="function")toast("Este navegador no permite ambiente sonoro.");}
 else if(ambient)ambient.stop();
 refreshAudioUI();
}
function refreshAudioUI(){
 document.querySelectorAll("[data-ambient-btn]").forEach(b=>{
  b.textContent=ambient?"🌊 Ambiente: encendido (toca para apagar)":"🌊 Ambiente marino: apagado";
  b.setAttribute("aria-pressed",ambient?"true":"false");
 });
}
function refreshVoiceUI(){
 document.querySelectorAll("[data-voice-label]").forEach(el=>el.textContent=voiceLabel());
}

/* ---------- Presentación animada (video de presentación en la app) ---------- */
const CHAPTERS=[
 {img:"img/portada-realista",title:"Viajeros con Pasaporte",cap:"Bienvenido a Viajeros con Pasaporte. Cada animal lleva su pasaporte, y tú viajas con él desde Tampico, Tamaulipas.",dur:11000},
 {img:"img/bajo-el-mar",title:"Viajeros reales",cap:"Son veintiocho viajeros reales: ballenas, tortugas, tiburones ballena y aves rastreados por estudios científicos abiertos, con crédito y licencia en cada pasaporte.",dur:13000},
 {img:"img/aves-golfo",title:"Mapa honesto",cap:"El mapa muestra rutas históricas generalizadas y con retraso protector. Nunca mostramos dónde está un animal ahora, ni nidos, ni playas exactas. Primero, su seguridad.",dur:13000},
 {img:"img/tortuga-caguama",title:"Tu pasaporte y tus sellos",cap:"Abre cada pasaporte, reproduce su viaje, gana sellos, completa tu álbum y colecciona exploradores con tu familia. Cada perfil guarda lo suyo en tu celular.",dur:13000},
 {img:"img/tampico-atardecer",title:"Escuelas y familia",cap:"En modo escuela, la clase explora junta en pantalla grande. Y con los códigos de regalo del dueño, tu familia entra gratis, sin pagar.",dur:12000},
 {img:"img/portada-realista",title:"Hecho en Tampico",cap:"Viajeros con Pasaporte es un invento original de Héctor Valencia, de Tampico, Tamaulipas. Ciencia abierta, rutas reales y respeto por cada viajero. ¡A explorar, socio!",dur:12000},
];
const TOTAL_MS=CHAPTERS.reduce((a,c)=>a+c.dur,0);
let pres={idx:0,playing:false,timer:null,startedAt:0,elapsedBefore:0,raf:null};
function presHTML(){
 return `<section class="panel pres-panel" id="presPanel" aria-label="Video de presentación">
  <div class="pres-head"><div><p class="eyebrow-dark">🎬 Presentación · voz mexicana</p>
  <h2>Conoce Viajeros con Pasaporte</h2>
  <p class="muted small">Presentación animada de ${Math.round(TOTAL_MS/1000)} segundos con ilustraciones realistas originales, narración en español mexicano y subtítulos grandes. Se puede pausar y saltar por capítulos.</p></div></div>
  <div class="pres-stage" id="presStage">
    <img id="presImg" alt="Ilustración realista original de las especies" src="${CHAPTERS[0].img}-720.webp"
      srcset="${CHAPTERS[0].img}-480.webp 480w, ${CHAPTERS[0].img}-720.webp 720w, ${CHAPTERS[0].img}.webp 1280w" sizes="100vw">
    <div class="pres-shade"></div>
    <span class="img-label pres-label">Ilustración de las especies · arte original</span>
    <div class="pres-caption"><strong id="presTitle">${CHAPTERS[0].title}</strong><p id="presCap">${CHAPTERS[0].cap}</p></div>
    <button class="pres-bigplay" id="presBigPlay" aria-label="Reproducir presentación">▶</button>
  </div>
  <div class="pres-progress" aria-hidden="true"><i id="presBar"></i></div>
  <div class="pres-controls">
    <button class="btn btn-gold" id="presPlay">▶ Reproducir</button>
    <button class="btn btn-outline btn-sm" id="presPrev">⏮ Capítulo</button>
    <button class="btn btn-outline btn-sm" id="presNext">Capítulo ⏭</button>
    <button class="btn btn-outline btn-sm" id="presFull">⛶ Pantalla completa</button>
  </div>
  <div class="pres-chapters" role="group" aria-label="Capítulos de la presentación">
    ${CHAPTERS.map((c,i)=>`<button class="pres-chip${i===0?" active":""}" data-pres-ch="${i}">${i+1}. ${c.title}</button>`).join("")}
  </div>
  <div class="audio-box">
    <button class="btn btn-sea btn-sm" data-ambient-btn aria-pressed="false">🌊 Ambiente marino: apagado</button>
    <button class="btn btn-outline btn-sm" id="voiceTest">🔊 Probar voz mexicana</button>
    <label class="audio-range">Velocidad de voz
      <input type="range" id="voiceRate" min="0.75" max="1.2" step="0.05" value="${prefs.rate}" aria-label="Velocidad de la voz">
    </label>
    <label class="audio-range">Volumen del ambiente
      <input type="range" id="ambientVol" min="0" max="1" step="0.1" value="${prefs.ambientVol}" aria-label="Volumen del ambiente marino">
    </label>
    <p class="muted small" data-voice-label>${voiceLabel()}</p>
    <p class="muted small">El ambiente de olas, viento y aves suaves es sonido original generado en la app. Nada suena solo: tú lo enciendes.</p>
  </div>
 </section>`;
}
function presSetChapter(i,speakIt){
 pres.idx=Math.max(0,Math.min(CHAPTERS.length-1,i));
 const c=CHAPTERS[pres.idx], img=$s("#presImg");
 if(!img)return;
 img.classList.remove("kenburns"); void img.offsetWidth;
 img.src=c.img+"-720.webp";
 img.srcset=`${c.img}-480.webp 480w, ${c.img}-720.webp 720w, ${c.img}.webp 1280w`;
 img.classList.add("kenburns");
 $s("#presTitle").textContent=c.title;
 $s("#presCap").textContent=c.cap;
 document.querySelectorAll("[data-pres-ch]").forEach((b,j)=>b.classList.toggle("active",j===pres.idx));
 pres.elapsedBefore=CHAPTERS.slice(0,pres.idx).reduce((a,x)=>a+x.dur,0);
 pres.startedAt=Date.now();
 if(speakIt)speakMX(c.cap);
}
function presTick(){
 if(!pres.playing)return;
 const elapsed=pres.elapsedBefore+(Date.now()-pres.startedAt);
 const bar=$s("#presBar"); if(bar)bar.style.width=Math.min(100,elapsed/TOTAL_MS*100)+"%";
 if(elapsed-pres.elapsedBefore>=CHAPTERS[pres.idx].dur){
  if(pres.idx>=CHAPTERS.length-1){presStop(true);return;}
  presSetChapter(pres.idx+1,true);
 }
 pres.raf=requestAnimationFrame(presTick);
}
function presPlay(){
 if(pres.playing){presPause();return;}
 pres.playing=true;
 const b=$s("#presPlay"),big=$s("#presBigPlay");
 if(b)b.textContent="⏸ Pausar"; if(big)big.hidden=true;
 setAmbient(true);
 presSetChapter(pres.idx,true);
 cancelAnimationFrame(pres.raf); pres.raf=requestAnimationFrame(presTick);
}
function presPause(){
 pres.playing=false;
 pres.elapsedBefore=pres.elapsedBefore+(Date.now()-pres.startedAt);
 cancelAnimationFrame(pres.raf);
 if("speechSynthesis" in window)speechSynthesis.cancel(); duck(false);
 const b=$s("#presPlay"),big=$s("#presBigPlay");
 if(b)b.textContent="▶ Seguir"; if(big)big.hidden=false;
}
function presStop(finished){
 pres.playing=false; cancelAnimationFrame(pres.raf);
 if("speechSynthesis" in window)speechSynthesis.cancel(); duck(false);
 const b=$s("#presPlay"),big=$s("#presBigPlay"),bar=$s("#presBar");
 if(b)b.textContent=finished?"↻ Ver otra vez":"▶ Reproducir";
 if(big)big.hidden=false;
 if(finished){if(bar)bar.style.width="100%";pres.idx=0;pres.elapsedBefore=0;}
}
function bindPresentation(){
 const play=$s("#presPlay"); if(!play||play.dataset.bound)return; play.dataset.bound="1";
 play.onclick=presPlay;
 $s("#presBigPlay").onclick=presPlay;
 $s("#presPrev").onclick=()=>{const was=pres.playing;presSetChapter(pres.idx-1,was);};
 $s("#presNext").onclick=()=>{const was=pres.playing;presSetChapter(pres.idx+1,was);};
 document.querySelectorAll("[data-pres-ch]").forEach(b=>b.onclick=()=>{
  presSetChapter(+b.dataset.presCh,pres.playing);
  if(!pres.playing){const bar=$s("#presBar");if(bar)bar.style.width=(pres.elapsedBefore/TOTAL_MS*100)+"%";}
 });
 $s("#presFull").onclick=()=>{
  const stage=$s("#presStage");
  if(document.fullscreenElement)document.exitFullscreen();
  else if(stage.requestFullscreen)stage.requestFullscreen().catch(()=>{});
 };
 document.querySelectorAll("[data-ambient-btn]").forEach(b=>b.onclick=()=>setAmbient(!ambient));
 $s("#voiceTest").onclick=()=>speakMX("Hola, socio. Soy la voz mexicana de Viajeros con Pasaporte, desde Tampico, Tamaulipas. ¡A explorar!");
 $s("#voiceRate").oninput=e=>{prefs.rate=+e.target.value;savePrefs();};
 $s("#ambientVol").oninput=e=>{prefs.ambientVol=+e.target.value;savePrefs();
  if(ambient){ambient.base=0.16*prefs.ambientVol+0.02;ambient.gain.gain.value=ambient.base;}};
 refreshVoiceUI(); refreshAudioUI();
}
function injectPresentation(){
 const home=$s("#view-home"); if(!home||$s("#presPanel")){bindPresentation();return;}
 const anchor=$s("#homeEntry")||$s("#travelerDay");
 const wrap=document.createElement("div"); wrap.innerHTML=presHTML();
 if(anchor)anchor.before(wrap.firstElementChild); else home.appendChild(wrap.firstElementChild);
 bindPresentation();
}

/* ---------- Visual cinematográfico: parallax, partículas, modo fluido ---------- */
function fluidMode(){
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const lowMem=navigator.deviceMemory&&navigator.deviceMemory<=2;
 const fewCores=navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2;
 const fluid=prefs.fluid==="on"||(prefs.fluid==="auto"&&(reduced||lowMem||fewCores));
 document.body.classList.toggle("fluid-mode",!!fluid);
 document.body.classList.toggle("cine-mode",!fluid);
 return fluid;
}
function addParticles(){
 if(document.body.classList.contains("fluid-mode")||$s(".sea-particles"))return;
 const box=document.createElement("div"); box.className="sea-particles"; box.setAttribute("aria-hidden","true");
 for(let i=0;i<26;i++){const s=document.createElement("i");
  s.style.left=(Math.random()*100)+"%"; s.style.animationDelay=(-Math.random()*14)+"s";
  s.style.animationDuration=(9+Math.random()*10)+"s";
  const sz=3+Math.random()*6; s.style.width=s.style.height=sz+"px"; box.appendChild(s);}
 document.body.appendChild(box);
}
let parallaxBound=false;
function bindParallax(){
 if(parallaxBound||document.body.classList.contains("fluid-mode"))return; parallaxBound=true;
 let ticking=false;
 addEventListener("scroll",()=>{
  if(ticking)return; ticking=true;
  requestAnimationFrame(()=>{
   const y=scrollY, hero=$s(".hero-art");
   if(hero&&y<900)hero.style.transform=`translateY(${y*0.16}px) scale(1.08)`;
   ticking=false;
  });
 },{passive:true});
}
function injectSettingsAudio(){
 const host=$s("#settingsBody"); if(!host||$s("#v16Settings"))return;
 const div=document.createElement("div"); div.className="panel"; div.id="v16Settings";
 div.innerHTML=`<h2>🎬 Realismo v1.6: imagen, audio y voz</h2>
  <p class="muted">Ilustraciones realistas originales grandes, presentación animada con subtítulos y ambiente marino generado en la app.</p>
  <p data-voice-label>${voiceLabel()}</p>
  <div class="row wrap gap">
   <button class="btn btn-sea btn-sm" data-ambient-btn aria-pressed="false">🌊 Ambiente marino: apagado</button>
   <button class="btn btn-outline btn-sm" id="voiceTest2">🔊 Probar voz mexicana</button>
   <button class="btn btn-outline btn-sm" id="fluidToggle">${document.body.classList.contains("fluid-mode")?"✨ Activar efectos completos":"🍃 Modo fluido (menos efectos)"}</button>
  </div>
  <label class="audio-range">Velocidad de voz <input type="range" id="voiceRate2" min="0.75" max="1.2" step="0.05" value="${prefs.rate}" aria-label="Velocidad de la voz"></label>
  <p class="muted small">La voz mexicana es la mejor voz es-MX de tu celular; si tu equipo no trae una, se usa la voz en español disponible. Las imágenes son ilustraciones originales de cada especie, no fotos del individuo rastreado.</p>`;
 host.appendChild(div);
 div.querySelectorAll("[data-ambient-btn]").forEach(b=>b.onclick=()=>setAmbient(!ambient));
 $s("#voiceTest2").onclick=()=>speakMX("Hola, socio. Soy la voz mexicana de Viajeros con Pasaporte, desde Tampico, Tamaulipas.");
 $s("#voiceRate2").oninput=e=>{prefs.rate=+e.target.value;savePrefs();};
 $s("#fluidToggle").onclick=()=>{
  prefs.fluid=document.body.classList.contains("fluid-mode")?"off":"on"; savePrefs();
  fluidMode(); addParticles(); bindParallax(); injectSettingsAudioRefresh();
 };
 refreshAudioUI(); refreshVoiceUI();
}
function injectSettingsAudioRefresh(){
 const old=$s("#v16Settings"); if(old)old.remove(); injectSettingsAudio();
}

/* Enganches sin romper v1.5 */
const _renderHome16=(typeof renderHome==="function")?renderHome:null;
if(_renderHome16)renderHome=function(){_renderHome16();injectPresentation();};
const _renderSettings16=(typeof renderSettings==="function")?renderSettings:null;
if(_renderSettings16)renderSettings=function(){_renderSettings16();injectSettingsAudio();};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&pres.playing)presPause();});
fluidMode(); addParticles(); bindParallax();
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",injectPresentation);
else injectPresentation();

window.VCP_V16={CHAPTERS,TOTAL_MS,pickMexicanVoice,voiceLabel,speakMX,setAmbient,
 presPlay,presPause,presStop,presSetChapter,get pres(){return pres;},fluidMode,prefs};
})();
