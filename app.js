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
function card(m,type='movie'){return '<article class="post" role="button" tabindex="0" data-id="'+m.id+'" data-type="'+type+'" aria-label="View '+esc(name(m))+'"><div class="pic">'+(poster(m.poster_path)?'<img loading="lazy" src="'+poster(m.poster_path)+'" alt="'+esc(name(m))+'">':'<i>No poster</i>')+'<div class="facts"><small class="rate">★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—')+'</small><small>'+year(m)+'</small></div></div><b>'+esc(name(m))+'</b></article>';}
function grid(id,items,type='movie'){const e=$('#'+id);if(e)e.innerHTML=items?.length?items.map(m=>card(m,type)).join(''):'<p class="note">No titles found.</p>';}
function rail(id,items,type='movie'){grid(id,items,type);}
function saved(){try{return JSON.parse(localStorage.getItem('mz_watchlist')||'[]')}catch{return [];}}
function renderSaved(){grid('watchlist',saved());$$('#watchlist .post').forEach((e,i)=>e.dataset.type=saved()[i]?.media_type||'movie');}
function save(m,type){const a=saved();if(!a.some(x=>x.id===m.id&&(x.media_type||'movie')===type)){a.unshift({...m,media_type:type});localStorage.setItem('mz_watchlist',JSON.stringify(a));}renderSaved();$('#heroSave').textContent='✓ Saved to My List';}
function showHero(i){const m=state.featured[i];if(!m)return;state.active=m;$('#heroShot').style.backgroundImage=m.backdrop_path?'url("'+IMG+'original'+m.backdrop_path+'")':'linear-gradient(120deg,#171717,#303030)';$('#heroTitle').textContent=name(m);$('#heroOverview').textContent=m.overview||'Discover this title on MovieZone.';$('#heroFacts').innerHTML='<small>★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—')+'</small><small>'+year(m)+'</small><small>Movie</small>';}
async function load(){try{const [t,p,s,r]=await Promise.all([api('/trending/movie/week?language='+encodeURIComponent(lang())+''),api('/movie/popular?language='+encodeURIComponent(lang())+'&page=1'),api('/tv/popular?language='+encodeURIComponent(lang())+'&page=1'),api('/movie/top_rated?language='+encodeURIComponent(lang())+'&page=1')]);state.featured=(t.results||[]).slice(0,5);$('#heroDots').innerHTML=state.featured.map((_,i)=>'<button data-slide="'+i+'" aria-label="Featured '+(i+1)+'" '+(!i?'aria-current="true"':'')+'></button>').join('');showHero(0);rail('trendingRail',t.results);rail('popularRail',p.results);rail('seriesRail',s.results,'tv');rail('topRatedRail',r.results);grid('movieGrid',p.results);grid('seriesGrid',s.results,'tv');}catch(e){['trendingRail','popularRail','seriesRail','topRatedRail','movieGrid','seriesGrid'].forEach(id=>error(id,e.message));}}
function play(name,key){$('#playerTitle').textContent=name+' — Trailer';$('#trailerFrame').src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(key)+'?autoplay=1&rel=0';$('#openYoutube').onclick=()=>window.open('https://www.youtube.com/watch?v='+encodeURIComponent(key),'_blank','noopener');$('#playerModal').showModal();}
async function details(id,type){
 try{
  const tv=type==='tv', endpoint=tv?'tv':'movie';
  const m=await api('/'+endpoint+'/'+id+'?language='+encodeURIComponent(lang())+'&append_to_response=videos,credits');
  const n=name(m), videos=m.videos?.results||[];
  const tr=videos.find(x=>x.site==='YouTube'&&x.type==='Trailer'&&x.official)||videos.find(x=>x.site==='YouTube'&&x.type==='Trailer')||videos.find(x=>x.site==='YouTube');
  const cast=(m.credits?.cast||[]).slice(0,18);
  const seasons=(m.seasons||[]).filter(s=>s.season_number>=0);
  const backdrop=m.backdrop_path?IMG+'original'+m.backdrop_path:(m.poster_path?poster(m.poster_path):'');
  $('#detailBarTitle').textContent=n;
  $('#detailBody').innerHTML=
   '<section class="detail-hero" style="--detail-backdrop:url(&quot;'+esc(backdrop)+'&quot;)">'+
    '<div class="detail-shade"></div><div class="detail-copy">'+
     '<div class="detail-kicker">'+(tv?'SERIES':'MOVIE')+' · MOVIEZONE</div>'+
     '<h1>'+esc(n)+'</h1><div class="facts"><small>★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—')+'</small><small>'+year(m)+'</small><small>'+(tv?(m.number_of_seasons||seasons.length)+' seasons':'Movie')+'</small><small>'+(m.runtime?m.runtime+' min':(m.episode_run_time?.[0]?m.episode_run_time[0]+' min':''))+'</small></div>'+
     '<p class="detail-overview">'+esc(m.overview||'No synopsis available.')+'</p><p class="detail-genres">'+esc((m.genres||[]).map(g=>g.name).join(' · '))+'</p>'+
     '<div class="act"><button class="btn" id="detailSave">＋ My List</button>'+(tr?'<button class="ghost detail-trailer" id="playTrailer">▶ Watch trailer</button>':'<span class="note">No official trailer available.</span>')+'</div>'+
     '<div class="detail-action-bar" role="group" aria-label="Title actions">'+
      '<button type="button" data-detail-action="trailer" '+(!tr?'disabled':'')+'><span class="action-icon" aria-hidden="true">▶</span><span>Trailer</span></button>'+
      '<button type="button" data-detail-action="subtitles"><span class="action-icon" aria-hidden="true">CC</span><span>Subtitles</span></button>'+
      '<button type="button" data-detail-action="share"><span class="action-icon" aria-hidden="true">↗</span><span>Share</span></button>'+
      '<button type="button" data-detail-action="details"><span class="action-icon" aria-hidden="true">ⓘ</span><span>Details</span></button>'+
     '</div>'+
    '</div></section>'+
    (cast.length?'<section class="detail-section"><h2>Cast</h2><div class="cast-rail">'+cast.map(x=>'<article class="cast-card">'+(x.profile_path?'<img loading="lazy" src="'+IMG+'w185'+esc(x.profile_path)+'" alt="'+esc(x.name)+'">':'<div class="cast-placeholder">✦</div>')+'<b>'+esc(x.name)+'</b><small>'+esc(x.character||'Cast')+'</small></article>').join('')+'</div></section>':'')+
    (tv?'<section class="detail-section episode-section"><div class="episode-heading"><h2>Episodes</h2><select id="seasonPicker" aria-label="Choose season">'+seasons.map(s=>'<option value="'+s.season_number+'">Season '+s.season_number+'</option>').join('')+'</select></div><input id="episodeSearch" class="episode-search" type="search" placeholder="Search episodes…" aria-label="Search episodes"><div id="episodeList" class="episode-list"><p class="note">Choose a season to load episodes.</p></div></section>':'')+
    '<div class="detail-attribution">Movie information and images provided by TMDB. MovieZone plays official trailers only.</div>';
  $('#detailSave').onclick=()=>save(m,type);
  if(tr)$('#playTrailer').onclick=()=>play(n,tr.key);
  $('#detailActionModal').querySelectorAll('[data-detail-action]').forEach(button=>{
   button.onclick=async()=>{
    const action=button.dataset.detailAction;
    const actionTitle=$('#detailActionTitle'), actionBody=$('#detailActionBody');
    if(action==='trailer'){if(tr)play(n,tr.key);return;}
    if(action==='share'){
     const shareUrl=new URL(location.href);shareUrl.search='?title='+encodeURIComponent(type+':'+id);
     const shareData={title:n,text:'Discover '+n+' on MovieZone',url:shareUrl.toString()};
     try{if(navigator.share){await navigator.share(shareData);}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(shareData.url);actionTitle.textContent='Link copied';actionBody.innerHTML='<p class="action-note">The MovieZone title link has been copied.</p>';$('#detailActionModal').showModal();}else{actionTitle.textContent='Share title';actionBody.innerHTML='<input class="action-share-link" readonly value="'+esc(shareData.url)+'"><p class="action-note">Copy this link to share the title.</p>';$('#detailActionModal').showModal();}}catch(err){if(err.name!=='AbortError'){actionTitle.textContent='Share title';actionBody.innerHTML='<p class="action-note">Sharing is unavailable. You can copy the page link from your browser.</p>';$('#detailActionModal').showModal();}}
     return;
    }
    if(action==='details'){
     const release=m.release_date||m.first_air_date||'Not available';
     actionTitle.textContent=n+' — Details';
     actionBody.innerHTML='<section class="action-detail-content"><h3>Description</h3><p>'+esc(m.overview||'No description available.')+'</p><h3>Genres</h3><p>'+esc((m.genres||[]).map(g=>g.name).join(', ')||'Not available')+'</p><h3>Cast</h3><p>'+esc(cast.map(person=>person.name+(person.character?' as '+person.character:'')).join(' · ')||'Cast information not available')+'</p><h3>Release date</h3><p>'+esc(release)+'</p></section>';
     $('#detailActionModal').showModal();return;
    }
    if(action==='subtitles'){
     actionTitle.textContent='Subtitle languages';
     actionBody.innerHTML='<p class="action-note">Checking available language information…</p>';
     $('#detailActionModal').showModal();
     try{
      const translationData=await api('/'+endpoint+'/'+id+'/translations');
      const translations=translationData.translations||[];
      const unique=[...new Map(translations.map(item=>[item.iso_639_1,item])).values()];
      actionBody.innerHTML=unique.length?'<p class="action-note">Languages with translated title or description information:</p><div class="action-language-list">'+unique.map(item=>'<span>'+esc(item.english_name||item.name||item.iso_639_1)+'</span>').join('')+'</div><p class="action-disclaimer">These are TMDB text translations, not verified subtitle tracks. MovieZone does not currently provide subtitle files.</p>':'<p class="action-note">No translated language information is listed for this title. MovieZone does not currently provide subtitle tracks.</p>';
     }catch(err){actionBody.innerHTML='<p class="action-note">Language information could not be loaded. MovieZone does not currently provide subtitle tracks.</p>';}
    }
   };
  });
  $('#detailModal').showModal();
  if(tv&&seasons.length){
   const picker=$('#seasonPicker'), searchBox=$('#episodeSearch');
   async function loadSeason(){
    const season=picker.value;
    $('#episodeList').innerHTML='<p class="note">Loading episodes…</p>';
    try{
     const data=await api('/tv/'+id+'/season/'+season+'?language='+encodeURIComponent(lang()));
     const episodes=data.episodes||[];
     function renderEpisodes(q=''){
      const filtered=episodes.filter(ep=>(ep.name+' '+ep.episode_number+' '+(ep.overview||'')).toLowerCase().includes(q.toLowerCase()));
      $('#episodeList').innerHTML=filtered.length?filtered.map(ep=>'<article class="episode-card">'+(ep.still_path?'<img loading="lazy" src="'+IMG+'w300'+esc(ep.still_path)+'" alt="">':'<div class="episode-placeholder">EP '+ep.episode_number+'</div>')+'<div><b>'+ep.episode_number+'. '+esc(ep.name)+'</b><small>'+(ep.runtime?ep.runtime+' min':'')+(ep.air_date?' · '+esc(ep.air_date):'')+'</small><p>'+esc(ep.overview||'Episode description unavailable.')+'</p></div></article>').join(''):'<p class="note">No matching episodes found.</p>';
     }
     renderEpisodes(searchBox.value);
     searchBox.oninput=()=>renderEpisodes(searchBox.value);
    }catch(err){$('#episodeList').innerHTML='<p class="note">'+esc(err.message)+'</p>';}
   }
   picker.onchange=loadSeason;loadSeason();
  }
 }catch(e){alert(e.message);}
}
async function search(q){if(!q){load();return;}try{const d=await api('/search/multi?language='+encodeURIComponent(lang())+'&include_adult=false&query='+encodeURIComponent(q)),a=(d.results||[]).filter(x=>['movie','tv'].includes(x.media_type));grid('movieGrid',a);$$('#movieGrid .post').forEach(e=>{const m=a.find(x=>String(x.id)===e.dataset.id);if(m)e.dataset.type=m.media_type;});$('#movies').scrollIntoView({behavior:'smooth'});}catch(e){error('movieGrid',e.message);}}
async function sort(v){try{const d=await api((v==='popular'?'/movie/popular':'/movie/'+v)+'?language='+encodeURIComponent(lang())+'&page=1');grid('movieGrid',d.results);}catch(e){error('movieGrid',e.message);}}
async function genre(id){try{const d=await api('/discover/movie?language='+encodeURIComponent(lang())+'&sort_by=popularity.desc&with_genres='+id);grid('genreGrid',d.results);}catch(e){error('genreGrid',e.message);}}
document.addEventListener('click',e=>{const p=e.target.closest('.post');if(p)details(p.dataset.id,p.dataset.type||'movie');const d=e.target.closest('[data-slide]');if(d)showHero(Number(d.dataset.slide));const g=e.target.closest('[data-genre]');if(g){$$('#genrePicks [data-genre]').forEach(x=>x.removeAttribute('aria-current'));g.setAttribute('aria-current','true');genre(g.dataset.genre);}const sc=e.target.closest('[data-scroll]');if(sc)$('#'+sc.dataset.scroll)?.scrollBy({left:Number(sc.dataset.dir)*650,behavior:'smooth'});});
document.addEventListener('keydown',e=>{const p=e.target.closest('.post');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();details(p.dataset.id,p.dataset.type||'movie');}});
const headerSearch=$('#headerSearch');
headerSearch.addEventListener('input',e=>{const value=e.target.value;$('#q').value=value;clearTimeout(state.timer);state.timer=setTimeout(()=>search(value.trim()),350);});
headerSearch.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search(headerSearch.value.trim());$('#q').value=headerSearch.value;}});
$('#languageSelect').value=state.language;
$('#languageSelect').addEventListener('change',e=>{state.language=e.target.value;localStorage.setItem('mz_language',state.language);$('#headerSearch').value='';$('#q').value='';load();});
$('#q').addEventListener('input',e=>{clearTimeout(state.timer);const q=e.target.value.trim();state.timer=setTimeout(()=>search(q),350);});
$('#movieSort').onchange=e=>sort(e.target.value);
$('#heroDetails').onclick=()=>state.active&&details(state.active.id,'movie');
$('#heroSave').onclick=()=>state.active&&save(state.active,'movie');

$('#closeSettings').onclick=()=>$('#settingsModal').close();$('#closeDetail').onclick=()=>$('#detailModal').close();$('#closeDetailAction').onclick=()=>$('#detailActionModal').close();$('#closePlayer').onclick=()=>{$('#trailerFrame').src='';$('#playerModal').close();};$('#playerModal').addEventListener('close',()=>$('#trailerFrame').src='');
renderSaved();load();
const sharedTitle=new URLSearchParams(location.search).get('title');
if(sharedTitle){const match=sharedTitle.match(/^(movie|tv):(\\d+)$/);if(match)details(match[2],match[1]);}
})();