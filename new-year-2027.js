/* MovieZone New Year 2027: standalone enhancement; leaves existing app logic untouched. */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const target=new Date('2027-01-01T00:00:00+01:00').getTime();
function countdown(){
 const box=$('#nyCountdown');if(!box)return;
 let left=Math.max(0,target-Date.now());
 if(left===0){box.innerHTML='<div class="ny-countdown-message">🎉 Happy New Year 2027! 🎉</div>';return;}
 const d=Math.floor(left/86400000);left%=86400000;
 const h=Math.floor(left/3600000);left%=3600000;
 const m=Math.floor(left/60000);left%=60000;
 const s=Math.floor(left/1000);
 box.innerHTML=[['DAYS',d],['HOURS',h],['MINUTES',m],['SECONDS',s]].map(([label,value])=>'<div><strong>'+String(value).padStart(2,'0')+'</strong><small>'+label+'</small></div>').join('');
}
function popup(){
 const modal=$('#nyGreeting');if(!modal)return;
 let seen=false;try{seen=localStorage.getItem('mz_ny2027_greeting')==='1'}catch{}
 if(!seen){setTimeout(()=>{modal.classList.add('is-open');modal.setAttribute('aria-hidden','false');try{localStorage.setItem('mz_ny2027_greeting','1')}catch{}},1700)}
 const close=()=>{modal.classList.remove('is-open');modal.setAttribute('aria-hidden','true')};
 $('#nyGreetingClose')?.addEventListener('click',close);\n $('#nyGreetingExplore')?.addEventListener('click',close);
 modal.addEventListener('click',e=>{if(e.target===modal)close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
}
function fireworks(){
 if(reduced||document.hidden)return;
 const canvas=$('#nyFireworks'),ctx=canvas?.getContext('2d');if(!canvas||!ctx)return;
 let w=0,h=0,raf=0,active=true,particles=[],last=0,bursts=0;
 const resize=()=>{const dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)};
 const burst=()=>{const x=Math.random()*w,y=Math.random()*h*.48,n=34+Math.floor(Math.random()*24);for(let i=0;i<n;i++){const a=Math.PI*2*i/n,v=1.2+Math.random()*3.2;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:55+Math.random()*25,max:80,r:1+Math.random()*2})}};
 const frame=t=>{if(!active)return;raf=requestAnimationFrame(frame);ctx.clearRect(0,0,w,h);if(t-last>850&&bursts<9){burst();last=t;bursts++}particles=particles.filter(p=>p.life>0);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.025;p.vx*=.99;p.life--;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=['#ffe8a3','#f6c85f','#fff','#dca83e'][Math.floor(p.x+p.y)%4];ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;if(bursts>=9&&!particles.length){active=false;cancelAnimationFrame(raf);canvas.remove()}};
 resize();addEventListener('resize',resize,{passive:true});raf=requestAnimationFrame(frame);setTimeout(()=>{active=false;cancelAnimationFrame(raf);canvas.remove()},11000);
}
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
countdown();setInterval(countdown,1000);popup();fireworks();
loadShelf('ny2026Rail','language=en-US&include_adult=false&sort_by=vote_average.desc&vote_count.gte=100&primary_release_date.gte=2026-01-01&primary_release_date.lte=2026-12-31&page=1');
loadShelf('ny2027Rail','language=en-US&include_adult=false&sort_by=popularity.desc&primary_release_date.gte=2027-01-01&primary_release_date.lte=2027-12-31&page=1');
})();
