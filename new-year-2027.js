/* MovieZone seasonal movie collections. No New Year greeting card, popup, or fireworks. */
(()=>{
'use strict';
async function loadShelf(id,query){
 const rail=document.getElementById(id);if(!rail)return;
 try{
  const response=await fetch('/api/tmdb/discover/movie?'+query,{headers:{Accept:'application/json'}});
  if(!response.ok)throw new Error('Catalogue unavailable');
  const data=await response.json(),items=data.results||[];
  if(!items.length){rail.innerHTML='<p class="ny-loading">No titles are listed yet. Check back soon.</p>';return}
  rail.innerHTML=items.slice(0,18).map(m=>{
   const title=(m.title||m.name||'Movie').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
   const poster=m.poster_path?'https://image.tmdb.org/t/p/w500'+m.poster_path:'';
   const year=(m.release_date||'').slice(0,4);
   return '<article class="post" role="button" tabindex="0" data-id="'+Number(m.id)+'" data-type="movie" aria-label="View '+title+'"><div class="pic">'+(poster?'<img loading="lazy" src="'+poster+'" alt="'+title+'">':'<i>No poster</i>')+'<div class="facts"><small class="rate">★ '+(m.vote_average?Number(m.vote_average).toFixed(1):'—')+'</small><small>'+year+'</small></div><button class="poster-play" type="button" aria-label="Play '+title+'"><span aria-hidden="true">▶</span></button></div><b>'+title+'</b></article>';
  }).join('');
 }catch{rail.innerHTML='<p class="ny-loading">Could not load this collection right now.</p>'}
}
loadShelf('ny2026Rail','language=en-US&include_adult=false&sort_by=vote_average.desc&vote_count.gte=100&primary_release_date.gte=2026-01-01&primary_release_date.lte=2026-12-31&page=1');
loadShelf('ny2027Rail','language=en-US&include_adult=false&sort_by=popularity.desc&primary_release_date.gte=2027-01-01&primary_release_date.lte=2027-12-31&page=1');
})();
