const clamp=value=>Math.min(1,Math.max(0,value));
export function threadProgress(scroll,start,end){return clamp((scroll-start)/Math.max(1,end-start));}
export function contentProgress(top,scroll,viewport,height){const p=clamp((scroll+viewport*.94-top)/Math.min(viewport*.35,Math.max(100,height*.45)));return p*p*(3-2*p);}
export function lengthAtY(samples,y){
 if(y<=samples[0].y)return 0;if(y>=samples.at(-1).y)return samples.at(-1).length;
 let lo=0,hi=samples.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(samples[mid].y<y)lo=mid;else hi=mid;}
 const a=samples[lo],b=samples[hi];return a.length+(b.length-a.length)*(y-a.y)/Math.max(.0001,b.y-a.y);
}

// Four connected cubic curves form each loop; every join has a vertical tangent.
export function createThreadPath(x,amplitude,boundaries){
 let path=`M ${x} 0`;
 for(let i=1;i<boundaries.length;i++){
  const top=boundaries[i-1],span=boundaries[i]-top,y=f=>top+span*f;
  path+=` C ${x} ${y(.25)}, ${x-amplitude} ${y(.25)}, ${x-amplitude} ${y(.5)}`;
  path+=` C ${x-amplitude} ${y(.75)}, ${x+amplitude} ${y(.75)}, ${x+amplitude} ${y(.5)}`;
  path+=` C ${x+amplitude} ${y(.25)}, ${x} ${y(.25)}, ${x} ${y(.75)}`;
  path+=` C ${x} ${y(.9)}, ${x} ${y(.9)}, ${x} ${y(1)}`;
 }
 return path;
}


// Read progress at the centre of the viewport, with no time-based easing
// on the thread itself. The entrance joins that line at unit speed.
export function threadTarget(relative, viewport, height, limit) {
 const middle = viewport / 2;
 if (relative < 0) {
  const p = clamp((relative + viewport) / viewport);
  return viewport * p * (.1 + .3 * p + .1 * p * p);
 }
 const y = relative + middle;
 // With a short footer the final mark can't physically reach the middle.
 // Ease only that shortfall into the end, leaving earlier loops unscaled.
 const gap = Math.max(0, height - (limit + middle));
 if (!gap) return y;
 const ramp = Math.min(limit, 6 * gap);
 const p = threadProgress(relative, limit - ramp, limit);
 return y + gap * p * p * (3 - 2 * p);
}

export function mountScrollExperience(){
 const journey=document.querySelector('.cards');
 if(!journey || journey.classList.contains('project-journey'))return;
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 journey.classList.add('project-journey');
 journey.id='lab-collection';
 journey.setAttribute('aria-label','Explore the five engineering labs');
 const cards=[...journey.querySelectorAll('.card')];
 for(const card of cards)card.classList.add('project-scene');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.classList.add('scroll-thread');
 svg.setAttribute('aria-hidden','true');
 svg.setAttribute('focusable','false');
 svg.innerHTML=`<defs><radialGradient id="thread-glow"><stop stop-color="var(--accent)" stop-opacity=".9"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></radialGradient><linearGradient id="thread-metal" x1="0" y1="0" x2="1" y2="0"><stop stop-color="var(--accent)"/><stop offset=".5" stop-color="#e1fff3"/><stop offset="1" stop-color="var(--accent)"/></linearGradient></defs><path class="thread-track"/><path class="thread-depth"/><path class="thread-light thread-bloom"/><path class="thread-light thread-halo"/><path class="thread-light thread-core"/><path class="thread-light thread-highlight"/><g class="thread-head"><circle r="20" fill="url(#thread-glow)"/><circle r="4.5" class="thread-head-ring"/><circle r="2" class="thread-head-core"/></g>`;
 journey.prepend(svg);
 const paths=[...svg.querySelectorAll('.thread-light')];
 const head=svg.querySelector('.thread-head');
 const link=document.createElement('a');
 link.href='#lab-collection';
 link.className='explore-link';
 link.textContent='Explore the collection';
 document.querySelector('.hero-copy')?.append(link);

 // Keep the geometry probe separate from the strokes repainted on each frame.
 const geometry=document.createElementNS(svg.namespaceURI,'path');
 let lastScroll=-1;
 let frame=0,dirty=true,journeyTop=0,limit=0,total=0,previous=-1,samples=[],scenes=[];
 function measure(scroll,viewport){
  const height=journey.offsetHeight;
  const padding=parseFloat(getComputedStyle(journey).paddingLeft);
  const lane=padding-Math.min(20,padding*.16);
  const x=lane/2,amplitude=lane*.34;
  journeyTop=scroll+journey.getBoundingClientRect().top;
  const maxScroll=Math.max(0,document.documentElement.scrollHeight-viewport);
  limit=maxScroll-journeyTop;
  scenes=cards.map(element=>({element,top:element.offsetTop,height:element.offsetHeight}));
  const boundaries=[0,...scenes.slice(1).map(scene=>scene.top),height];
  const d=createThreadPath(x,amplitude,boundaries);
  svg.setAttribute('viewBox',`0 0 ${lane} ${height}`);
  svg.style.width=lane+'px';
  svg.style.height=height+'px';
  svg.querySelectorAll('path').forEach(path=>path.setAttribute('d',d));
  geometry.setAttribute('d',d);
  total=geometry.getTotalLength();
  previous=-1;
  for(const path of paths)path.style.strokeDasharray=String(total);
  // Map each complete loop to its own card, including the last reachable loop.
  const probe=geometry.cloneNode();
  samples=[{y:0,length:0}];
  for(let i=1;i<boundaries.length;i++){
   probe.setAttribute('d',createThreadPath(x,amplitude,boundaries.slice(0,i+1)));
   samples.push({y:boundaries[i],length:probe.getTotalLength()});
  }
 }

 function paint(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  const scroll=window.scrollY,viewport=window.innerHeight;
  if(!dirty && scroll===lastScroll)return;
  lastScroll=scroll;
  if(dirty){dirty=false;measure(scroll,viewport);}
  if(!total)return;
  const relative=scroll-journeyTop,targetY=threadTarget(relative,viewport,samples.at(-1).y,limit);
  // Fractional device scaling can leave the last physical pixel unreachable.
  const distance=media.matches || relative>=limit-1 || targetY>=samples.at(-1).y ? total : lengthAtY(samples,targetY);
  const point=distance!==previous?geometry.getPointAtLength(distance):null;
  // Only the homepage cards move. Working forms always stay fully visible.
  for(const scene of scenes){
   const p=media.matches?1:contentProgress(scene.top,relative,viewport,scene.height);
   if(p===scene.last)continue;
   scene.last=p;
   scene.element.style.setProperty('--reveal',(.7+.3*p).toFixed(3));
   scene.element.style.setProperty('--reveal-y',((1-p)*10).toFixed(2)+'px');
   scene.element.classList.toggle('is-revealed',p>0);
  }
  if(!point)return;
  previous=distance;
  for(const path of paths)path.style.strokeDashoffset=String(total-distance);
  head.setAttribute('transform',`translate(${point.x} ${point.y})`);
  head.style.opacity=distance>0&&!media.matches?'1':'0';
  journey.dataset.threadProgress=(distance/total).toFixed(5);
  journey.dataset.threadAnchor=(targetY-relative).toFixed(2);
  journey.dataset.threadScrollY=Math.max(0,Math.min(samples.at(-1).y,targetY)).toFixed(2);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
 function resize(){dirty=true;schedule();}
 const observer=new ResizeObserver(resize);
 observer.observe(document.querySelector('main'));
 observer.observe(journey);
 // Keep scroll updates independent of the optional desktop wheel enhancement.
 const hero=document.querySelector('.hero');
 if(hero && 'IntersectionObserver' in window){
  const visibility=new IntersectionObserver(([entry])=>{
   hero.classList.toggle('offscreen',!entry.isIntersecting);
  });
  visibility.observe(hero);
 }
 window.addEventListener('scroll',paint,{passive:true});
 import('./smooth-scroll.js').then(({followOverviewScroll})=>{
  followOverviewScroll(paint);
  paint();
 }).catch(()=>{ /* Native scrolling remains active. */ });
 window.addEventListener('resize',resize,{passive:true});
 media.addEventListener('change',resize);
 document.fonts.ready.then(resize);
 paint();
}
