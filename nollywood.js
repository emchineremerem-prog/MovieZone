(()=>{'use strict';
const IMG='https://image.tmdb.org/t/p/w500';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shelves=document.querySelector('.shelves');
if(!shelves)return;
const section=document.createElement('section');
section.className='row';
section.id='nollywoodRow';
section.innerHTML='<div class="head"><h2>Nollywood Movies</h2><div class="arrows"><button data-scroll="nollywoodRail" data-dir="-1" aria-label="Scroll left">‹</button><button data-scroll="nollywoodRail" data-dir="1" aria-label="Scroll right">›</button></div></div><div class="rail" id="nollywoodRail"><p class="note">Loading Nigerian movies…</p></div>';
shelves.appendChild(section);
const rail=section.querySelector('#nollywoodRail');
const year=m=>(m.release_date||'').slice(0,4)||'TBA';
fetch('/api/tmdb/discover/movie?language=en-US&sort_by=popularity.desc&with_origin_country=NG&page=1',{headers:{Accept:'application/json'}})
.then(r=>{if(!r.ok)throw Error('Movie catalogue is temporarily unavailable.');return r.json();})
.then(data=>{
 const movies=(data.results||[]).filter(m=>m.poster_path);
 if(!movies.length){rail.innerHTML='<p class="note">No Nigerian movie listings are available right now.</p>';return;}
 rail.innerHTML=movies.map(m=>'<article class="post" role="button" tabindex="0" data-id="'+m.id+'" data-type="movie" aria-label="View '+esc(m.title)+'"><div class="pic"><img loading="lazy" src="'+IMG+m.poster_path+'" alt="'+esc(m.title)+'"><div class="facts"><small class="rate">★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—')+'</small><small>'+year(m)+'</small></div></div><b>'+esc(m.title||'Untitled')+'</b></article>').join('');
})
.catch(()=>{rail.innerHTML='<p class="note">Could not load Nigerian movie listings. Please try again later.</p>';});
})();