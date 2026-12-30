(()=>{'use strict';
const rail=document.getElementById('kdramaRail');
if(!rail)return;
const IMG='https://image.tmdb.org/t/p/';
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const title=item=>item.name||item.title||'Untitled';
const year=item=>(item.first_air_date||item.release_date||'').slice(0,4)||'TBA';
async function loadKdramas(){
 try{
  const language=encodeURIComponent(localStorage.getItem('mz_language')||'en-US');
  const response=await fetch('/api/tmdb/discover/tv?language='+language+'&with_origin_country=KR&sort_by=popularity.desc&page=1',{headers:{Accept:'application/json'}});
  if(!response.ok)throw new Error('Korean series could not be loaded.');
  const data=await response.json();
  const items=(data.results||[]).filter(item=>item&&item.id);
  rail.innerHTML=items.length?items.map(item=>'<article class="post" role="button" tabindex="0" data-id="'+item.id+'" data-type="tv" aria-label="View '+esc(title(item))+'"><div class="pic">'+(item.poster_path?'<img loading="lazy" src="'+IMG+'w500'+esc(item.poster_path)+'" alt="'+esc(title(item))+'">':'<i>No poster</i>')+'<div class="facts"><small class="rate">★ '+(item.vote_average?Number(item.vote_average).toFixed(1):'—')+'</small><small>'+year(item)+'</small></div><button class="poster-play" type="button" aria-label="Play '+esc(title(item))+'"><span aria-hidden="true">▶</span></button></div><b>'+esc(title(item))+'</b></article>').join(''):'<p class="note">No Korean series found right now.</p>';
 }catch(error){rail.innerHTML='<p class="note">Korean series are temporarily unavailable. Please try again later.</p>';console.warn('MovieZone K-drama row:',error);}
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-scroll="kdramaRail"]');
 if(button)rail.scrollBy({left:Number(button.dataset.dir)*650,behavior:'smooth'});
});
loadKdramas();
})();