// Refresh starts at the top. Normal anchor navigation and browser back/forward stay intact.
if ('scrollRestoration' in history) history.scrollRestoration='manual';
const refreshed=performance.getEntriesByType('navigation')[0]?.type==='reload';
if(refreshed){
 const top=()=>window.scrollTo({top:0,left:0,behavior:'instant'});
 top();addEventListener('pageshow',top,{once:true});
 document.fonts.ready.then(()=>requestAnimationFrame(top));
}
