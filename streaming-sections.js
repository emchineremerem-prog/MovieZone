(()=>{'use strict';
const $=s=>document.querySelector(s);
const IMG='https://image.tmdb.org/t/p/';
const services=[{id:8,name:'Netflix'},{id:9,name:'Prime Video'},{id:337,name:'Disney+'},{id:15,name:'Hulu'},{id:189,name:'Max'}];
const state={type:'movie',sort:'popularity.desc',provider:'all'};
const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const api=async path=>{const r=await fetch('/api/tmdb'+path,{headers:{Accept:'application/json'}});if(!r.ok)throw Error('Catalogue could not be loaded.');return r.json();};
const title=m=>m.title||m.name||'Untitled';
function drawServices(providers){
 const wrap=$('#streamServices');if(!wrap)return;
 wrap.innerHTML='<button class="stream-service" type="button" data-stream-provider="all" aria-pressed="true"><span class="service-name">All services</span></button>'+services.map(s=>{
  const p=providers.find(x=>Number(x.provider_id)===s.id);
  return '<button class="stream-service" type="button" data-stream-provider="'+s.id+'" aria-label="Browse '+s.name+'" aria-pressed="false">'+(p&&p.logo_path?'<img loading="lazy" src="'+IMG+'w185'+esc(p.logo_path)+'" alt="'+esc(s.name)+'">':'<span class="service-logo-fallback">'+esc(s.name)+'</span>')+'</button>';
 }).join('');
}
async function loadServices(){
 try{const d=await api('/watch/providers/movie?watch_region=US&language=en-US');drawServices(d.results||[]);}
 catch(e){$('#streamServices').innerHTML='<p class="stream-empty">Streaming services are temporarily unavailable.</p>';}
}
async function loadCatalogue(){
 const type=state.type,gridId=type==='movie'?'movieGrid':'seriesGrid';
 const sortBy=state.sort==='primary_release_date.desc'&&type==='tv'?'first_air_date.desc':state.sort;
 const language=encodeURIComponent(localStorage.getItem('mz_language')||'en-US');
 let path='/discover/'+type+'?language='+language+'&page=1&sort_by='+encodeURIComponent(sortBy)+'&watch_region=US';
 if(state.provider!=='all')path+='&with_watch_providers='+encodeURIComponent(state.provider)+'&with_watch_monetization_types=flatrate';
 try{
  const d=await api(path);
  const target=$('#'+gridId);
  if(target){
   const items=d.results||[];
   target.innerHTML=items.length?items.map(m=>'<article class="post" role="button" tabindex="0" data-id="'+m.id+'" data-type="'+type+'" aria-label="View '+esc(title(m))+'"><div class="pic">'+(m.poster_path?'<img loading="lazy" src="'+IMG+'w500'+esc(m.poster_path)+'" alt="'+esc(title(m))+'">':'<i>No poster</i>')+'<div class="facts"><small class="rate">★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—')+'</small><small>'+(m.release_date||m.first_air_date||'').slice(0,4)+'</small></div><button class="poster-play" type="button" aria-label="Play '+esc(title(m))+'"><span aria-hidden="true">▶</span></button></div><b>'+esc(title(m))+'</b></article>').join(''):'<p class="note">No titles found for this selection.</p>';
  }
 }catch(e){const target=$('#'+gridId);if(target)target.innerHTML='<p class="note">Unable to load this catalogue. Please try again.</p>';}
}
function update(){document.querySelectorAll('[data-stream-provider]').forEach(b=>{const active=String(b.dataset.streamProvider)===String(state.provider);b.setAttribute('aria-pressed',active?'true':'false');});loadCatalogue();}
document.addEventListener('change',e=>{
 if(e.target.id==='streamBrowse'){state.type=e.target.value;state.provider='all';const moviePage=$('#movies');const seriesPage=$('#series');if(moviePage)moviePage.hidden=state.type!=='movie';if(seriesPage)seriesPage.hidden=state.type!=='tv';update();}
 if(e.target.id==='streamSort'){state.sort=e.target.value;update();}\n if(e.target.id==='movieSort'){state.sort=e.target.value==='popular'?'popularity.desc':e.target.value==='top_rated'?'vote_average.desc':'primary_release_date.desc';state.provider='all';update();}
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-stream-provider]');if(!b)return;state.provider=b.dataset.streamProvider;update();});
loadServices();
})();
