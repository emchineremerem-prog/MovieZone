(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const IMG='https://image.tmdb.org/t/p/';
const FREE_MOVIE_SOURCES=Object.freeze({'big-buck-bunny':Object.freeze({type:'file',url:'https://upload.wikimedia.org/wikipedia/commons/8/88/Big_Buck_Bunny_alt.webm',license:'Creative Commons Attribution 3.0 Unported (CC BY 3.0)',rightsConfirmed:true,credit:'© copyright 2008, Blender Foundation / www.bigbuckbunny.org',source:'https://commons.wikimedia.org/wiki/File:Big_Buck_Bunny_alt.webm'})});
const state={featured:[],active:null,timer:null,searchTimer:null,searchSequence:0,searchQuery:'',language:localStorage.getItem('mz_language')||'en-US'};
const lang=()=>state.language;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const poster=p=>p?IMG+'w500'+p:'';
const name=m=>m.title||m.name||'Untitled';
const year=m=>(m.release_date||m.first_air_date||'').slice(0,4)||'TBA';
$('#year').textContent=new Date().getFullYear();
async function api(path){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);let r;try{r=await fetch('/api/tmdb'+path,{headers:{Accept:'application/json'},signal:controller.signal});}catch(e){if(e?.name==='AbortError')throw Error('TMDB request timed out after 12 seconds. Please refresh and try again.');throw Error('Could not reach the MovieZone TMDB service. Check your connection and try again.');}finally{clearTimeout(timer);}if(!r.ok){let message='TMDB request failed ('+r.status+'). Please try again.';try{const body=await r.json();message=body.error||body.status_message||message;}catch{}throw Error(message);}return r.json();}
function error(id,msg){const e=$('#'+id);if(e)e.innerHTML='<p class="note">'+esc(msg)+'</p>';}
function card(m,type='movie'){const image=type==='person'?m.profile_path:m.poster_path;const meta=type==='person'?(m.known_for_department||'Person'):'★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—');const date=type==='person'?(m.known_for||[]).slice(0,2).map(x=>x.title||x.name).filter(Boolean).join(' · '):year(m);return '<article class="post" role="button" tabindex="0" data-id="'+m.id+'" data-type="'+type+'" aria-label="View '+esc(name(m))+'"><div class="pic">'+(poster(image)?'<img loading="lazy" src="'+poster(image)+'" alt="'+esc(name(m))+'">':'<i>No image</i>')+'<div class="facts"><small class="rate">'+esc(meta)+'</small><small>'+esc(date||'')+'</small></div>'+'</div><b>'+esc(name(m))+'</b></article>';}
function grid(id,items,type='movie'){const e=$('#'+id);if(e)e.innerHTML=items?.length?items.map(m=>card(m,type==='mixed'?(m.media_type||'movie'):type)).join(''):'<p class="note">No titles found.</p>';}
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
  state.timer=setInterval(()=>{if(document.hidden||$('#detailModal').open)return;showHero((state.featured.indexOf(state.active)+1)%state.featured.length);},5000);
 }else{
  $('#heroTitle').textContent='Featured movies are temporarily unavailable';
  $('#heroFacts').innerHTML='<small>TMDB connection unavailable</small>';
  const loadError=trending._error||popular._error||series._error||'TMDB returned no featured titles.';
  $('#heroOverview').textContent=loadError+' Please refresh and try again.';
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
 if(!state.searchQuery)grid('movieGrid',popular.results);
 grid('seriesGrid',series.results,'tv');
 if(!trending.results?.length&&!popular.results?.length){
  const loadError=trending._error||popular._error||'TMDB returned no movie results.';
  error('trendingRail','TMDB error: '+loadError);
  error('top10Rail',loadError);error('latestRail',loadError);error('fansRail',loadError);if(!state.searchQuery)error('movieGrid',loadError);
 }
}
async function loadLicensedPlayback(type,id){
 const status=$('#playbackStatus'),button=$('#licensedPlayButton');
 if(!status||!button)return;
 status.textContent='Checking for an authorised full-length video source…';
 try{
  const response=await fetch('/api/playback/'+encodeURIComponent(type)+'/'+encodeURIComponent(String(id)),{headers:{Accept:'application/json'}});
  const source=await response.json().catch(()=>({}));
  if(!response.ok||source.rightsConfirmed!==true||!source.license){
   status.textContent='No authorised full-length video source is configured for this title yet. Use the official viewing options below.';
   return;
  }
  status.textContent='Authorised source available under '+source.license+'.';
  button.hidden=false;
  button.onclick=()=>mountLicensedPlayer(source);
 }catch(e){
  status.textContent='Playback availability could not be checked. Official viewing options are listed below.';
 }
}
function mountLicensedPlayer(source,targetSelector='#licensedPlayerMount'){
 const mount=$(targetSelector);if(!mount||!source)return;
 mount.hidden=false;
 const close=document.createElement('button');close.type='button';close.className='ghost';close.textContent='Close player';close.addEventListener('click',()=>{mount.replaceChildren();mount.hidden=true;});
 if(source.type==='cloudflare_stream'&&typeof source.playbackId==='string'){
  const frame=document.createElement('iframe');frame.className='moviezone-stream-frame';frame.title='Authorised full-length video';frame.allow='accelerometer; autoplay; encrypted-media; picture-in-picture';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.style.cssText='display:block;width:100%;aspect-ratio:16/9;min-height:240px;border:0;border-radius:12px;background:#000';frame.src='https://iframe.videodelivery.net/'+encodeURIComponent(source.playbackId);
  mount.replaceChildren(close,frame);return;
 }
 if(source.type==='file'&&typeof source.url==='string'&&/^https:\/\//i.test(source.url)){
  const video=document.createElement('video');video.className='moviezone-video';video.controls=true;video.playsInline=true;video.preload='metadata';video.setAttribute('playsinline','');video.setAttribute('aria-label','Authorised movie video player');video.src=source.url;
  video.addEventListener('error',()=>{const note=document.createElement('p');note.className='note';note.textContent='This video could not be loaded. Check the video URL, host permissions and supported format.';mount.append(note);},{once:true});
  mount.replaceChildren(close,video);const result=video.play();if(result&&typeof result.catch==='function')result.catch(()=>{});return;
 }
 const note=document.createElement('p');note.className='note';note.textContent='The configured playback source is not supported.';mount.replaceChildren(close,note);
}
async function details(id,type){
 try{
  if(type==='person'){
   const person=await api('/person/'+encodeURIComponent(String(id))+'?language='+encodeURIComponent(lang())+'&append_to_response=combined_credits');
   const known=(person.combined_credits?.cast||[]).slice(0,12);
   $('#detailBarTitle').textContent=person.name||'Person';
   $('#detailBody').innerHTML='<section class="detail-hero" style="--detail-backdrop:url(&quot;'+esc(person.profile_path?IMG+'w500'+person.profile_path:'')+'&quot;)"><div class="detail-shade"></div><div class="detail-copy"><h1>'+esc(person.name||'Person')+'</h1><div class="facts"><small>'+esc(person.known_for_department||'Person')+'</small><small>'+esc(person.place_of_birth||'')+'</small></div><p class="detail-overview">'+esc(person.biography||'Biography not available.')+'</p></div></section>'+(known.length?'<section class="detail-section"><h2>Known for</h2><div class="cast-rail">'+known.map(x=>'<article class="cast-card">'+(x.poster_path?'<img loading="lazy" src="'+IMG+'w185'+esc(x.poster_path)+'" alt="'+esc(name(x))+'">':'<div class="cast-placeholder">✦</div>')+'<b>'+esc(name(x))+'</b><small>'+esc(x.media_type==='tv'?'Series':'Movie')+'</small></article>').join('')+'</div></section>':'');
   $('#detailModal').showModal();return;
  }
  const tv=type==='tv', endpoint=tv?'tv':'movie';
  const m=await api('/'+endpoint+'/'+id+'?language='+encodeURIComponent(lang())+'&append_to_response=credits');
  addHistory(m,type);
  const n=name(m);
  const cast=(m.credits?.cast||[]).slice(0,18), seasons=(m.seasons||[]).filter(s=>s.season_number>=0);
  const backdrop=m.backdrop_path?IMG+'original'+m.backdrop_path:(m.poster_path?poster(m.poster_path):'');
  $('#detailBarTitle').textContent=n;
  const playbackControls='<section class="detail-section legal-player-section" id="playbackOptions"><h2>Watch on MovieZone</h2><p class="stream-status" id="playbackStatus" role="status">Checking authorised playback availability…</p><button type="button" class="btn" id="licensedPlayButton" hidden>▶ Play</button><div id="licensedPlayerMount" hidden></div></section>';
  const streamControls='<section class="detail-section stream-section" id="watchOptions"><h2>Where to watch</h2><p class="stream-status" role="status">Checking official availability in Nigeria…</p><div class="watch-provider-list"></div></section>';
  $('#detailBody').innerHTML='<section class="detail-hero" style="--detail-backdrop:url(&quot;'+esc(backdrop)+'&quot;)"><div class="detail-shade"></div><div class="detail-copy"><h1>'+esc(n)+'</h1><div class="facts"><small>★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—')+'</small><small>'+(m.runtime?m.runtime+' min':(m.episode_run_time?.[0]?m.episode_run_time[0]+' min':''))+'</small></div><p class="detail-overview">'+esc(m.overview||'No synopsis available.')+'</p><p class="detail-genres">'+esc((m.genres||[]).map(g=>g.name).join(' · '))+'</p><div class="act"><button class="btn" id="detailSave">＋ My List</button>'+''+'</div><div class="detail-action-bar" role="group" aria-label="Title actions">'+
   
   '<button type="button" data-detail-action="subtitles"><span class="action-icon">CC</span><span>Subtitles</span></button>'+
   '<button type="button" data-detail-action="share"><span class="action-icon">↗</span><span>Share</span></button>'+
   '<button type="button" data-detail-action="details"><span class="action-icon">ⓘ</span><span>Details</span></button>'+
  '</div></div></section>'+playbackControls+streamControls+(cast.length?'<section class="detail-section"><h2>Cast</h2><div class="cast-rail">'+cast.map(x=>'<article class="cast-card">'+(x.profile_path?'<img loading="lazy" src="'+IMG+'w185'+esc(x.profile_path)+'" alt="'+esc(x.name)+'">':'<div class="cast-placeholder">✦</div>')+'<b>'+esc(x.name)+'</b><small>'+esc(x.character||'Cast')+'</small></article>').join('')+'</div></section>':'')+(tv&&!seasons.length?'<p class="note">Season information is unavailable for this series.</p>':'');

  // Only display official YouTube trailers or teasers returned by the correct TMDB endpoint.
  let officialTrailer=null;
  try {
   const videoData=await api('/'+endpoint+'/'+encodeURIComponent(String(m.id))+'/videos?language='+encodeURIComponent(lang()));
   officialTrailer=(videoData.results||[]).filter(v=>v.site==='YouTube'&&v.official===true&&v.key&&['Trailer','Teaser'].includes(v.type)).sort((a,b)=>(a.type==='Trailer'?0:1)-(b.type==='Trailer'?0:1))[0]||null;
  } catch(e) { console.warn('Official trailer lookup failed:',e); }
  if(officialTrailer){
   const trailerSection=document.createElement('section');
   trailerSection.className='detail-section trailer-section';
   trailerSection.innerHTML='<h2>Official trailer</h2><button type="button" class="btn" id="watchTrailerButton">▶ Watch trailer</button><div class="trailer-player" id="trailerPlayer" hidden><div class="trailer-player-head"><strong>'+esc(officialTrailer.name||'Official trailer')+'</strong><button type="button" class="ghost" id="closeTrailerButton" aria-label="Close trailer">Close ✕</button></div><div class="trailer-frame-wrap"><iframe id="trailerFrame" title="Official YouTube trailer" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div>';
   $('#watchOptions')?.before(trailerSection);
   const player=trailerSection.querySelector('#trailerPlayer');
   const frame=trailerSection.querySelector('#trailerFrame');
   trailerSection.querySelector('#watchTrailerButton').addEventListener('click',()=>{
    frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(officialTrailer.key)+'?autoplay=1&rel=0';
    player.hidden=false;
    player.scrollIntoView({behavior:'smooth',block:'nearest'});
   });
   trailerSection.querySelector('#closeTrailerButton').addEventListener('click',()=>{
    frame.src='';
    player.hidden=true;
   });
  }
  $('#detailSave').onclick=()=>save(m,type);
  $('#detailActionModal').querySelectorAll('[data-detail-action]').forEach(button=>{button.onclick=async()=>{
   const action=button.dataset.detailAction,title=$('#detailActionTitle'),body=$('#detailActionBody');if(action==='share'){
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
  loadLicensedPlayback(endpoint,id);
  const watchRegion='NG';
  const providerBox=$('#watchOptions .watch-provider-list');
  try{
   const availability=await api('/'+endpoint+'/'+encodeURIComponent(String(m.id))+'/watch/providers');
   const region=availability.results?.[watchRegion];
   if(region?.link){
    const providers=[...(region.flatrate||[]),...(region.free||[]),...(region.ads||[]),...(region.rent||[]),...(region.buy||[])];
    const unique=[...new Map(providers.map(p=>[p.provider_id,p])).values()];
    providerBox.innerHTML=unique.length?unique.map(p=>'<a class="watch-provider" href="'+esc(region.link)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(p.provider_name)+'</span><small>Official availability ↗</small></a>').join(''):'<a class="btn" href="'+esc(region.link)+'" target="_blank" rel="noopener noreferrer">Where to watch ↗</a>';
    $('#watchOptions .stream-status').textContent='Availability information for Nigeria. Select a service to continue through the official listing.';
   }else{
    $('#watchOptions .stream-status').textContent='No official streaming availability is currently listed for Nigeria. Check the title’s official availability page.';
    providerBox.replaceChildren();
   }
  }catch(err){
   $('#watchOptions .stream-status').textContent='Availability could not be checked right now. Please try again later.';
  }
 }catch(e){alert(e.message);}
}
async function search(q){const query=String(q||'').trim();const sequence=++state.searchSequence;state.searchQuery=query;const target=$('#movieGrid');if(!target)return;if(!query){target.innerHTML='<p class="note">Browse popular movies or enter a title in Search.</p>';return;}target.innerHTML='<p class="note" role="status">Searching for “'+esc(query)+'”…</p>';$('#movies')?.scrollIntoView({behavior:'smooth',block:'start'});try{const params=new URLSearchParams({language:lang(),include_adult:'false',page:'1',query});const data=await api('/search/multi?'+params.toString());if(sequence!==state.searchSequence)return;const results=(data.results||[]).filter(x=>x&&x.id&&['movie','tv','person'].includes(x.media_type));if(!results.length){target.innerHTML='<p class="note">No results for “'+esc(query)+'”. Check the spelling or try another title.</p>';return;}grid('movieGrid',results,'mixed');}catch(e){if(sequence!==state.searchSequence)return;error('movieGrid','Search failed: '+(e?.message||'Unable to contact TMDB. Please try again.'));}}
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
 const freePlay=e.target.closest('[data-free-play]');
 if(freePlay){const source=FREE_MOVIE_SOURCES[freePlay.dataset.freePlay];if(source?.rightsConfirmed===true&&source.license)mountLicensedPlayer(source,'#freeMoviePlayerMount');return;}
 const provider=e.target.closest('[data-provider]');
 if(provider){const group=provider.closest('[data-provider-group]');if(group){filterByProvider(group.dataset.providerGroup,provider.dataset.provider);}return;}
 const recentAdd=e.target.closest('[data-recent-add]');
 if(recentAdd){e.preventDefault();e.stopPropagation();const item=historyItems().find(x=>String(x.id)===recentAdd.dataset.recentAdd);if(item){save(item,item.media_type||'movie');recentAdd.textContent='✓';}return;}
 const feature=e.target.closest('[data-feature-slide]');if(feature){showHero(Number(feature.dataset.featureSlide));if(state.timer)clearInterval(state.timer);state.timer=setInterval(()=>{if(document.hidden||$('#detailModal').open)return;showHero((state.featured.indexOf(state.active)+1)%state.featured.length);},5000);return;}
 const playButton=e.target.closest('.poster-play');const p=e.target.closest('.post');if(p){const touchMode=window.matchMedia('(hover: none), (pointer: coarse)').matches;if(touchMode&&!p.classList.contains('is-revealed')){p.classList.add('is-revealed');return;}if(playButton||!touchMode)details(p.dataset.id,p.dataset.type||'movie');else if(p.classList.contains('is-revealed'))details(p.dataset.id,p.dataset.type||'movie');}const g=e.target.closest('[data-genre]');if(g){$$('#genrePicks [data-genre]').forEach(x=>x.removeAttribute('aria-current'));g.setAttribute('aria-current','true');genre(g.dataset.genre);}const sc=e.target.closest('[data-scroll]');if(sc)$('#'+sc.dataset.scroll)?.scrollBy({left:Number(sc.dataset.dir)*650,behavior:'smooth'});});
let posterScrollTimer;let posterScrollActive=false;function hidePosterPlayDuringScroll(){posterScrollActive=true;document.body.classList.add('poster-scrolling');$$('.post.is-revealed').forEach(p=>p.classList.remove('is-revealed'));clearTimeout(posterScrollTimer);posterScrollTimer=setTimeout(()=>{posterScrollActive=false;document.body.classList.remove('poster-scrolling');},450);}window.addEventListener('scroll',hidePosterPlayDuringScroll,{passive:true});document.addEventListener('touchmove',hidePosterPlayDuringScroll,{passive:true});
document.addEventListener('keydown',e=>{const p=e.target.closest('.post');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();details(p.dataset.id,p.dataset.type||'movie');}});
const headerSearch=$('#headerSearch');
headerSearch.addEventListener('input',e=>{clearTimeout(state.searchTimer);state.searchTimer=setTimeout(()=>search(e.target.value),350);});
headerSearch.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(state.searchTimer);search(headerSearch.value);}else if(e.key==='Escape'){headerSearch.value='';clearTimeout(state.searchTimer);state.searchSequence++;search('');}});
headerSearch.closest('form')?.addEventListener('submit',e=>{e.preventDefault();clearTimeout(state.searchTimer);search(headerSearch.value);});
$('#languageSelect').value=state.language;
$('#languageSelect').addEventListener('change',e=>{state.language=e.target.value;localStorage.setItem('mz_language',state.language);headerSearch.value='';load();});
$('#movieSort').onchange=e=>sort(e.target.value);
$('#movieGenre').onchange=e=>{const id=e.target.value;if(!id){sort($('#movieSort').value);return;}api('/discover/movie?language='+encodeURIComponent(lang())+'&sort_by=popularity.desc&with_genres='+encodeURIComponent(id)+'&page=1').then(d=>grid('movieGrid',d.results)).catch(err=>error('movieGrid',err.message));};
$('#heroWatchNow').onclick=()=>state.active&&details(state.active.id,'movie');
$('#heroSave').onclick=()=>state.active&&save(state.active,'movie');

$('#closeSettings').onclick=()=>$('#settingsModal').close();$('#closeDetail').onclick=()=>$('#detailModal').close();$('#closeDetailAction').onclick=()=>$('#detailActionModal').close();
renderSaved();renderHistory();initProviderFilters();load();
const sharedTitle=new URLSearchParams(location.search).get('title');
if(sharedTitle){const match=sharedTitle.match(/^(movie|tv):(\d+)$/);if(match)details(match[2],match[1]);}
})();