(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const IMG='https://image.tmdb.org/t/p/';
const state={featured:[],active:null,timer:null,language:localStorage.getItem('mz_language')||'en-US'};
const lang=()=>state.language;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const poster=p=>p?IMG+'w500'+p:'';
const name=m=>m.title||m.name||'Untitled';
const year=m=>(m.release_date||m.first_air_date||'').slice(0,4)||'TBA';
$('#year').textContent=new Date().getFullYear();
async function api(path){const r=await fetch('/api/tmdb'+path,{headers:{Accept:'application/json'}});if(!r.ok){let message='TMDB request failed ('+r.status+'). Please try again.';try{const body=await r.json();message=body.error||body.status_message||message;}catch{}throw Error(message);}return r.json();}
function error(id,msg){const e=$('#'+id);if(e)e.innerHTML='<p class="note">'+esc(msg)+'</p>';}
function card(m,type='movie'){const image=type==='person'?m.profile_path:m.poster_path;const meta=type==='person'?(m.known_for_department||'Person'):'★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—');const date=type==='person'?(m.known_for||[]).slice(0,2).map(x=>x.title||x.name).filter(Boolean).join(' · '):year(m);return '<article class="post" role="button" tabindex="0" data-id="'+m.id+'" data-type="'+type+'" aria-label="View '+esc(name(m))+'"><div class="pic">'+(poster(image)?'<img loading="lazy" src="'+poster(image)+'" alt="'+esc(name(m))+'">':'<i>No image</i>')+'<div class="facts"><small class="rate">'+esc(meta)+'</small><small>'+esc(date||'')+'</small></div>'+(type==='person'?'':'<button class="poster-play" type="button" aria-label="Play '+esc(name(m))+'"><span aria-hidden="true">▶</span></button>')+'</div><b>'+esc(name(m))+'</b></article>';}
function grid(id,items,type='movie'){const e=$('#'+id);if(e)e.innerHTML=items?.length?items.map(m=>card(m,type)).join(''):'<p class="note">No titles found.</p>';}
function rail(id,items,type='movie'){grid(id,items,type);}
function saved(){try{return JSON.parse(localStorage.getItem('mz_watchlist')||'[]')}catch{return [];}}
function renderSaved(){grid('watchlist',saved());$$('#watchlist .post').forEach((e,i)=>e.dataset.type=saved()[i]?.media_type||'movie');}
function historyItems(){try{return JSON.parse(localStorage.getItem('mz_history')||'[]')}catch{return [];}}
function renderHistory(){
 const items=historyItems();
 const markup=items.slice(0,12).map(m=>'<div class="recent-item">'+card(m,m.media_type||'movie')+'<button class="recent-add" type="button" data-recent-add="'+m.id+'" data-type="'+(m.media_type||'movie')+'" aria-label="Add '+esc(name(m))+' to My List">＋</button></div>').join('');
 $('#recentlyViewedRow').hidden=items.length===0;
 $('#recentlyViewedRail').innerHTML=markup;
 grid('historyGrid',items);
 $$('#historyGrid .post').forEach((e,i)=>e.dataset.type=items[i]?.media_type||'movie');
}
function addHistory(m,type){
 const items=historyItems().filter(x=>!(String(x.id)===String(m.id)&&(x.media_type||'movie')===type));
 items.unshift({...m,media_type:type,viewed_at:Date.now()});
 localStorage.setItem('mz_history',JSON.stringify(items.slice(0,30)));
 renderHistory();
}
function save(m,type){const a=saved();if(!a.some(x=>x.id===m.id&&(x.media_type||'movie')===type)){a.unshift({...m,media_type:type});localStorage.setItem('mz_watchlist',JSON.stringify(a));}renderSaved();$('#heroSave').textContent='✓ Saved to My List';}
function showHero(i){
 const m=state.featured[i];if(!m)return;state.active=m;
 $('#heroShot').style.backgroundImage=m.backdrop_path?'url("'+IMG+'original'+m.backdrop_path+'")':'linear-gradient(120deg,#101d32,#243a58)';
 $('#heroTitle').textContent=name(m);$('#heroOverview').textContent=m.overview||'Discover this title on MovieZone.';
 $('#heroFacts').innerHTML='<small>★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—')+'</small><small>'+year(m)+'</small>';
 $$('#heroThumbnails button').forEach((b,index)=>b.setAttribute('aria-current',index===i?'true':'false'));
 $('#heroSave').textContent=saved().some(x=>x.id===m.id)?'✓ In My List':'＋ Add to List';
}
async function load(){
 const language=encodeURIComponent(lang());
 const request=(path)=>api(path+'?language='+language+'&page=1');
 const safe=async(path)=>{try{return await request(path)}catch(error){return {results:[],_error:error?.message||'Unknown TMDB error'}}};
 const [trending,popular,series,topRated,latest,fans]=await Promise.all([safe('/trending/movie/week'),safe('/movie/popular'),safe('/tv/popular'),safe('/movie/top_rated'),safe('/movie/now_playing'),safe('/movie/popular')]);
 let picks=(trending.results||[]).filter(m=>m&&m.id&&m.backdrop_path);
 if(picks.length<3){
  const fallback=(popular.results||[]).filter(m=>m&&m.id&&m.backdrop_path);
  const seen=new Set(picks.map(m=>String(m.id)));
  for(const m of fallback){if(!seen.has(String(m.id))){picks.push(m);seen.add(String(m.id));}}
 }
 state.featured=picks.slice(0,5);
 if(state.featured.length){
  $('#heroThumbnails').innerHTML=state.featured.map((m,i)=>'<button type="button" class="hero-thumb" data-feature-slide="'+i+'" aria-label="Show '+esc(name(m))+'" '+(!i?'aria-current="true"':'')+'><img loading="lazy" src="'+IMG+'w300'+m.backdrop_path+'" alt=""></button>').join('');
  showHero(0);
  if(state.timer)clearInterval(state.timer);
  state.timer=setInterval(()=>{if(document.hidden||$('#detailModal').open||$('#playerModal').open)return;showHero((state.featured.indexOf(state.active)+1)%state.featured.length);},5000);
 }else{
  $('#heroTitle').textContent='Featured movies are temporarily unavailable';
  $('#heroFacts').innerHTML='<small>TMDB connection unavailable</small>';
  $('#heroOverview').textContent=apiError||'Please try again in a moment.';
  $('#heroShot').style.backgroundImage='linear-gradient(120deg,#101d32,#243a58)';
  $('#heroThumbnails').innerHTML='';
 }
 rail('top10Rail',(topRated.results||[]).slice(0,10));
 rail('latestRail',latest.results);
 rail('fansRail',fans.results);
 const watched=historyItems();const watchedGenres=[...new Set(watched.flatMap(m=>m.genre_ids||[]))].slice(0,3);let recommended=[];
 if(watchedGenres.length){try{const rec=await api('/discover/movie?language='+language+'&sort_by=popularity.desc&include_adult=false&with_genres='+watchedGenres.join(',')+'&page=1');recommended=(rec.results||[]).filter(m=>!watched.some(w=>String(w.id)===String(m.id)));}catch{}}
 if(!recommended.length)recommended=(trending.results||popular.results||[]).filter(m=>!watched.some(w=>String(w.id)===String(m.id)));
 rail('recommendedRail',recommended);
 rail('seriesRail',series.results,'tv');
 grid('movieGrid',popular.results);
 grid('seriesGrid',series.results,'tv');
 if(!trending.results?.length&&!popular.results?.length){const apiError=trending._error||popular._error;error('trendingRail',apiError?'TMDB error: '+apiError:'TMDB could not load movie data. Please refresh and try again.');}
}
function play(name,key){$('#playerTitle').textContent=name+' — Trailer';$('#trailerFrame').src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(key)+'?autoplay=1&rel=0';$('#openYoutube').onclick=()=>window.open('https://www.youtube.com/watch?v='+encodeURIComponent(key),'_blank','noopener');$('#playerModal').showModal();}
async function details(id,type,autoStart=false){
 try{
  if(type==='person'){
   const person=await api('/person/'+encodeURIComponent(String(id))+'?language='+encodeURIComponent(lang())+'&append_to_response=combined_credits');
   const known=(person.combined_credits?.cast||[]).slice(0,12);
   $('#detailBarTitle').textContent=person.name||'Person';
   $('#detailBody').innerHTML='<section class="detail-hero" style="--detail-backdrop:url(&quot;'+esc(person.profile_path?IMG+'w500'+person.profile_path:'')+'&quot;)"><div class="detail-shade"></div><div class="detail-copy"><h1>'+esc(person.name||'Person')+'</h1><div class="facts"><small>'+esc(person.known_for_department||'Person')+'</small><small>'+esc(person.place_of_birth||'')+'</small></div><p class="detail-overview">'+esc(person.biography||'Biography not available.')+'</p></div></section>'+(known.length?'<section class="detail-section"><h2>Known for</h2><div class="cast-rail">'+known.map(x=>'<article class="cast-card">'+(x.poster_path?'<img loading="lazy" src="'+IMG+'w185'+esc(x.poster_path)+'" alt="'+esc(name(x))+'">':'<div class="cast-placeholder">✦</div>')+'<b>'+esc(name(x))+'</b><small>'+esc(x.media_type==='tv'?'Series':'Movie')+'</small></article>').join('')+'</div></section>':'');
   $('#detailModal').showModal();return;
  }
  const tv=type==='tv', endpoint=tv?'tv':'movie';
  const m=await api('/'+endpoint+'/'+id+'?language='+encodeURIComponent(lang())+'&append_to_response=videos,credits');
  addHistory(m,type);
  const n=name(m), videos=m.videos?.results||[], tr=videos.find(x=>x.site==='YouTube'&&x.type==='Trailer'&&x.official)||videos.find(x=>x.site==='YouTube'&&x.type==='Trailer')||videos.find(x=>x.site==='YouTube');
  const cast=(m.credits?.cast||[]).slice(0,18), seasons=(m.seasons||[]).filter(s=>s.season_number>=0);
  const backdrop=m.backdrop_path?IMG+'original'+m.backdrop_path:(m.poster_path?poster(m.poster_path):'');
  const initialSeason=seasons.find(s=>s.season_number===1)||seasons.find(s=>s.episode_count>0)||seasons[0];
  $('#detailBarTitle').textContent=n;
  const streamControls=tv
   ? '<section class="detail-section stream-section"><h2>Watch series</h2><div class="stream-selectors"><label>Season<select id="seasonPicker" aria-label="Choose season">'+seasons.map(s=>'<option value="'+s.season_number+'" '+(initialSeason&&s.season_number===initialSeason.season_number?'selected':'')+'>Season '+s.season_number+'</option>').join('')+'</select></label><label>Episode<select id="episodePicker" aria-label="Choose episode" disabled><option>Loading episodes…</option></select></label></div><button class="btn" id="playEpisode" type="button">▶ Watch Full Episode</button><div class="stream-status" id="streamStatus" role="status">Choose a season and episode, then press Watch Full Episode.</div><div class="stream-frame"><div class="stream-loading" id="streamLoading" hidden>Loading player…</div><iframe id="streamFrame" title="'+esc(n)+' episode player" allowfullscreen allow="autoplay; fullscreen; picture-in-picture" referrerpolicy="origin"></iframe></div></section>'
   : '<section class="detail-section stream-section"><h2>Watch movie</h2><button class="btn" id="playMovie">▶ Watch Now</button><div class="stream-status" id="streamStatus" role="status">Ready to load the movie player.</div><div class="stream-frame"><div class="stream-loading" id="streamLoading" hidden>Loading player…</div><iframe id="streamFrame" title="'+esc(n)+' player" allowfullscreen allow="autoplay; fullscreen; picture-in-picture" referrerpolicy="origin"></iframe></div></section>';
  $('#detailBody').innerHTML='<section class="detail-hero" style="--detail-backdrop:url(&quot;'+esc(backdrop)+'&quot;)"><div class="detail-shade"></div><div class="detail-copy"><h1>'+esc(n)+'</h1><div class="facts"><small>★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—')+'</small><small>'+(m.runtime?m.runtime+' min':(m.episode_run_time?.[0]?m.episode_run_time[0]+' min':''))+'</small></div><p class="detail-overview">'+esc(m.overview||'No synopsis available.')+'</p><p class="detail-genres">'+esc((m.genres||[]).map(g=>g.name).join(' · '))+'</p><div class="act"><button class="btn" id="detailSave">＋ My List</button>'+(tr?'<button class="ghost detail-trailer" id="playTrailer">▶ Watch trailer</button>':'<span class="note">No official trailer available.</span>')+'</div><div class="detail-action-bar" role="group" aria-label="Title actions">'+
   '<button type="button" data-detail-action="trailer" '+(!tr?'disabled':'')+'><span class="action-icon">▶</span><span>Trailer</span></button>'+
   '<button type="button" data-detail-action="subtitles"><span class="action-icon">CC</span><span>Subtitles</span></button>'+
   '<button type="button" data-detail-action="share"><span class="action-icon">↗</span><span>Share</span></button>'+
   '<button type="button" data-detail-action="details"><span class="action-icon">ⓘ</span><span>Details</span></button>'+
  '</div></div></section>'+streamControls+(cast.length?'<section class="detail-section"><h2>Cast</h2><div class="cast-rail">'+cast.map(x=>'<article class="cast-card">'+(x.profile_path?'<img loading="lazy" src="'+IMG+'w185'+esc(x.profile_path)+'" alt="'+esc(x.name)+'">':'<div class="cast-placeholder">✦</div>')+'<b>'+esc(x.name)+'</b><small>'+esc(x.character||'Cast')+'</small></article>').join('')+'</div></section>':'')+(tv&&!seasons.length?'<p class="note">Season information is unavailable for this series.</p>':'');
  $('#detailSave').onclick=()=>save(m,type);if(tr)$('#playTrailer').onclick=()=>play(n,tr.key);
  $('#detailActionModal').querySelectorAll('[data-detail-action]').forEach(button=>{button.onclick=async()=>{
   const action=button.dataset.detailAction,title=$('#detailActionTitle'),body=$('#detailActionBody');
   if(action==='trailer'){if(tr)play(n,tr.key);return;}
   if(action==='share'){
    const url=new URL(location.href);url.search='?title='+encodeURIComponent(type+':'+id);
    const data={title:n,text:'Discover '+n+' on MovieZone',url:url.toString()};
    try{if(navigator.share){await navigator.share(data);}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(data.url);title.textContent='Link copied';body.innerHTML='<p class="action-note">The MovieZone title link has been copied.</p>';$('#detailActionModal').showModal();}else{title.textContent='Share title';body.innerHTML='<input class="action-share-link" readonly value="'+esc(data.url)+'"><p class="action-note">Copy this link to share the title.</p>';$('#detailActionModal').showModal();}}catch(err){if(err.name!=='AbortError'){title.textContent='Share title';body.textContent='Sharing is unavailable. Please copy the page link from your browser.';$('#detailActionModal').showModal();}}return;
   }
   if(action==='details'){
    title.textContent=n+' — Details';
    body.innerHTML='<section class="action-detail-content"><h3>Description</h3><p>'+esc(m.overview||'No description available.')+'</p><h3>Genres</h3><p>'+esc((m.genres||[]).map(g=>g.name).join(', ')||'Not available')+'</p><h3>Cast</h3><p>'+esc(cast.map(x=>x.name+(x.character?' as '+x.character:'')).join(' · ')||'Cast information unavailable')+'</p><h3>Release date</h3><p>'+esc(m.release_date||m.first_air_date||'Not available')+'</p></section>';
    $('#detailActionModal').showModal();return;
   }
   if(action==='subtitles'){
    title.textContent='Subtitle languages';body.innerHTML='<p class="action-note">Loading language information…</p>';$('#detailActionModal').showModal();
    try{const data=await api('/'+endpoint+'/'+id+'/translations');const rows=[...new Map((data.translations||[]).map(x=>[x.iso_639_1,x])).values()];
     body.innerHTML=rows.length?'<p class="action-note">Languages with translated title or description information:</p><div class="action-language-list">'+rows.map(x=>'<span>'+esc(x.english_name||x.name||x.iso_639_1)+'</span>').join('')+'</div><p class="action-disclaimer">These are TMDB text translations, not verified subtitle tracks. MovieZone does not currently provide subtitle files.</p>':'<p class="action-note">No translated language information is listed. MovieZone does not currently provide subtitle tracks.</p>';
    }catch(e){body.innerHTML='<p class="action-note">Language information could not be loaded. MovieZone does not currently provide subtitle tracks.</p>';}
   }
  };});
  $('#detailModal').showModal();
  const frame=$('#streamFrame'), loading=$('#streamLoading'), status=$('#streamStatus');let loadTimer=null;
  function setStream(url,label){if(!url){status.textContent='This title or episode is unavailable for playback.';return;}clearTimeout(loadTimer);loading.hidden=false;status.textContent='Loading '+label+'…';frame.src=url;loadTimer=setTimeout(()=>{if(!loading.hidden){loading.hidden=true;status.textContent='The player is taking too long to respond. The embed may be unavailable; please try again later.';}},20000);}
  frame.addEventListener('load',()=>{clearTimeout(loadTimer);loading.hidden=true;status.textContent='Player loaded. If playback does not begin, this title may not be available from the provider.';});
  frame.addEventListener('error',()=>{clearTimeout(loadTimer);loading.hidden=true;status.textContent='Unable to load this player. Please try another title or episode.';});
  if(!tv){const movieUrl='https://embed.getanimate.tech/embed/movie/'+encodeURIComponent(String(m.id));$('#playMovie').onclick=()=>setStream(movieUrl,n);if(autoStart)setStream(movieUrl,n);}
  else if(seasons.length&&initialSeason){
   const seasonPicker=$('#seasonPicker'), episodePicker=$('#episodePicker');let episodes=[];
   async function loadSeason(){const season=seasonPicker.value;episodePicker.disabled=true;episodePicker.innerHTML='<option value="">Loading episodes…</option>';status.textContent='Loading season '+season+'…';try{const data=await api('/tv/'+encodeURIComponent(String(m.id))+'/season/'+encodeURIComponent(String(season))+'?language='+encodeURIComponent(lang()));episodes=(data.episodes||[]).filter(ep=>Number.isInteger(Number(ep.episode_number))&&Number(ep.episode_number)>0);if(!episodes.length){episodePicker.innerHTML='<option value="">No episodes available</option>';status.textContent='No episodes are listed for this season.';return;}episodePicker.innerHTML=episodes.map(ep=>'<option value="'+ep.episode_number+'">'+ep.episode_number+'. '+esc(ep.name||('Episode '+ep.episode_number))+'</option>').join('');episodePicker.disabled=false;status.textContent='Episode ready. Press Watch Now to start playback.';}catch(err){episodePicker.innerHTML='<option value="">Episodes unavailable</option>';status.textContent='Could not load episodes: '+err.message;}}
   function updateEpisode(){const episode=episodePicker.value;if(!episode)return;status.textContent='Episode selected. Press Watch Full Episode to start playback.';}
   function startEpisode(){const episode=episodePicker.value,season=seasonPicker.value;if(!episode){status.textContent='Please choose an episode first.';return;}const ep=episodes.find(x=>String(x.episode_number)===String(episode));const label='Season '+season+', Episode '+episode+(ep?.name?' — '+ep.name:'');setStream('https://embed.getanimate.tech/embed/tv/'+encodeURIComponent(String(m.id))+'/'+encodeURIComponent(String(season))+'/'+encodeURIComponent(String(episode)),label);}
   seasonPicker.onchange=()=>{frame.src='about:blank';loadSeason();};episodePicker.onchange=updateEpisode;$('#playEpisode').onclick=startEpisode;loadSeason();
  }
 }catch(e){alert(e.message);}
}
async function search(q){if(!q){load();return;}try{const d=await api('/search/multi?language='+encodeURIComponent(lang())+'&include_adult=false&query='+encodeURIComponent(q)),a=(d.results||[]).filter(x=>['movie','tv','person'].includes(x.media_type));grid('movieGrid',a);$('#movieGrid .post').forEach(e=>{const m=a.find(x=>String(x.id)===e.dataset.id);if(m)e.dataset.type=m.media_type;});$('#movies').scrollIntoView({behavior:'smooth'});}catch(e){error('movieGrid',e.message);}}
async function sort(v){try{const d=await api((v==='popular'?'/movie/popular':'/movie/'+v)+'?language='+encodeURIComponent(lang())+'&page=1');grid('movieGrid',d.results);}catch(e){error('movieGrid',e.message);}}

const US_STREAMING_SERVICES=[
 {id:8,name:'Netflix'},
 {id:9,name:'Prime Video'},
 {id:337,name:'Disney+'},
 {id:15,name:'Hulu'},
 {id:189,name:'Max'}
];
const providerState={movie:'all',tv:'all'};
let providerCatalog={};
async function initProviderFilters(){
 try{
  const data=await api('/watch/providers/movie?watch_region=US&language=en-US');
  const available=data.results||[];
  for(const service of US_STREAMING_SERVICES){
   const match=available.find(p=>Number(p.provider_id)===service.id);
   if(match)providerCatalog[service.id]={...service,logo_path:match.logo_path};
  }
  ['movie','tv'].forEach(type=>{
   const target=$('#'+type+'Providers');if(!target)return;
   target.innerHTML='<button class="provider-chip active" type="button" data-provider="all" aria-pressed="true">All services</button>'+
    US_STREAMING_SERVICES.filter(s=>providerCatalog[s.id]).map(s=>{
     const p=providerCatalog[s.id];
     return '<button class="provider-chip" type="button" data-provider="'+s.id+'" aria-pressed="false" aria-label="Show '+esc(s.name)+' titles"><img src="'+IMG+'w92'+esc(p.logo_path)+'" alt=""><span>'+esc(s.name)+'</span></button>';
    }).join('');
  });
 }catch(e){console.warn('Streaming provider logos could not be loaded:',e);}
}
async function filterByProvider(type,id){
 providerState[type]=String(id);
 const target=$('#'+type+'Providers');
 if(target)target.querySelectorAll('[data-provider]').forEach(b=>{
  const active=String(b.dataset.provider)===String(id);
  b.classList.toggle('active',active);b.setAttribute('aria-pressed',active?'true':'false');
 });
 const gridId=type==='movie'?'movieGrid':'seriesGrid';
 if(String(id)==='all'){
  try{const d=await api(type==='movie'?'/movie/popular?language='+encodeURIComponent(lang())+'&page=1':'/tv/popular?language='+encodeURIComponent(lang())+'&page=1');grid(gridId,d.results,type==='tv'?'tv':'movie');}
  catch(e){error(gridId,e.message);}
  return;
 }
 try{
  const endpoint=type==='movie'?'/discover/movie':'/discover/tv';
  const d=await api(endpoint+'?language='+encodeURIComponent(lang())+'&watch_region=US&with_watch_providers='+encodeURIComponent(id)+'&with_watch_monetization_types=flatrate&sort_by=popularity.desc&page=1');
  grid(gridId,d.results,type==='tv'?'tv':'movie');
  if(!d.results?.length)error(gridId,'No titles found for this service in the US catalogue right now.');
 }catch(e){error(gridId,e.message);}
}
async function genre(id){try{const d=await api('/discover/movie?language='+encodeURIComponent(lang())+'&sort_by=popularity.desc&with_genres='+id);grid('genreGrid',d.results);}catch(e){error('genreGrid',e.message);}}
document.addEventListener('click',e=>{
 const provider=e.target.closest('[data-provider]');
 if(provider){const group=provider.closest('[data-provider-group]');if(group){filterByProvider(group.dataset.providerGroup,provider.dataset.provider);}return;}
 const recentAdd=e.target.closest('[data-recent-add]');
 if(recentAdd){e.preventDefault();e.stopPropagation();const item=historyItems().find(x=>String(x.id)===recentAdd.dataset.recentAdd);if(item){save(item,item.media_type||'movie');recentAdd.textContent='✓';}return;}
 const feature=e.target.closest('[data-feature-slide]');if(feature){showHero(Number(feature.dataset.featureSlide));if(state.timer)clearInterval(state.timer);state.timer=setInterval(()=>{if(document.hidden||$('#detailModal').open||$('#playerModal').open)return;showHero((state.featured.indexOf(state.active)+1)%state.featured.length);},5000);return;}
 const playButton=e.target.closest('.poster-play');const p=e.target.closest('.post');if(p){const touchMode=window.matchMedia('(hover: none), (pointer: coarse)').matches;if(touchMode&&!p.classList.contains('is-revealed')){p.classList.add('is-revealed');return;}if(playButton||!touchMode)details(p.dataset.id,p.dataset.type||'movie');else if(p.classList.contains('is-revealed'))details(p.dataset.id,p.dataset.type||'movie');}const g=e.target.closest('[data-genre]');if(g){$$('#genrePicks [data-genre]').forEach(x=>x.removeAttribute('aria-current'));g.setAttribute('aria-current','true');genre(g.dataset.genre);}const sc=e.target.closest('[data-scroll]');if(sc)$('#'+sc.dataset.scroll)?.scrollBy({left:Number(sc.dataset.dir)*650,behavior:'smooth'});});
let posterScrollTimer;let posterScrollActive=false;function hidePosterPlayDuringScroll(){posterScrollActive=true;document.body.classList.add('poster-scrolling');$('.post.is-revealed').forEach(p=>p.classList.remove('is-revealed'));clearTimeout(posterScrollTimer);posterScrollTimer=setTimeout(()=>{posterScrollActive=false;document.body.classList.remove('poster-scrolling');},450);}window.addEventListener('scroll',hidePosterPlayDuringScroll,{passive:true});document.addEventListener('touchmove',hidePosterPlayDuringScroll,{passive:true});
document.addEventListener('keydown',e=>{const p=e.target.closest('.post');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();details(p.dataset.id,p.dataset.type||'movie');}});
const headerSearch=$('#headerSearch');
headerSearch.addEventListener('input',e=>{const value=e.target.value;const legacySearch=$('#q');if(legacySearch)legacySearch.value=value;clearTimeout(state.timer);state.timer=setTimeout(()=>search(value.trim()),350);});
headerSearch.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search(headerSearch.value.trim());const legacySearch=$('#q');if(legacySearch)legacySearch.value=headerSearch.value;}});
$('#languageSelect').value=state.language;
$('#languageSelect').addEventListener('change',e=>{state.language=e.target.value;localStorage.setItem('mz_language',state.language);$('#headerSearch').value='';if($('#q'))$('#q').value='';load();});
if($('#q'))$('#q').addEventListener('input',e=>{clearTimeout(state.timer);const q=e.target.value.trim();state.timer=setTimeout(()=>search(q),350);});
$('#movieSort').onchange=e=>sort(e.target.value);
$('#heroTrailer').onclick=async()=>{
 if(!state.active)return;
 try{
  const m=await api('/movie/'+state.active.id+'?language='+encodeURIComponent(lang())+'&append_to_response=videos');
  const v=m.videos?.results||[],t=v.find(x=>x.site==='YouTube'&&x.type==='Trailer'&&x.official)||v.find(x=>x.site==='YouTube'&&x.type==='Trailer')||v.find(x=>x.site==='YouTube');
  if(t)play(name(m),t.key);else alert('No trailer is available for this title.');
 }catch(e){alert(e.message);}
};
$('#heroWatchNow').onclick=()=>state.active&&details(state.active.id,'movie',true);
$('#heroSave').onclick=()=>state.active&&save(state.active,'movie');

$('#closeSettings').onclick=()=>$('#settingsModal').close();$('#closeDetail').onclick=()=>$('#detailModal').close();$('#closeDetailAction').onclick=()=>$('#detailActionModal').close();$('#closePlayer').onclick=()=>{$('#trailerFrame').src='';$('#playerModal').close();};$('#playerModal').addEventListener('close',()=>$('#trailerFrame').src='');
renderSaved();renderHistory();initProviderFilters();load();
const sharedTitle=new URLSearchParams(location.search).get('title');
if(sharedTitle){const match=sharedTitle.match(/^(movie|tv):(\d+)$/);if(match)details(match[2],match[1]);}
})();