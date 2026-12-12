import './vendor/lenis.min.js';

// Only the overview has a thread. Let the browser own scrolling in every lab.
export function followOverviewScroll(paint) {
 const mouse = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
 let wheel;
 function interrupt() {
  if (wheel?.isSmooth) wheel.reset();
 }
 function configure() {
  wheel?.destroy();
  wheel = null;
  window.removeEventListener('scroll', paint);
  if (!mouse.matches) {
   window.addEventListener('scroll', paint, {passive:true});
   return;
  }
  wheel = new globalThis.Lenis({
   autoRaf:true,
   lerp:.085,
   syncTouch:false,
   anchors:false,
   prevent:node => node.matches('select,textarea,input,dialog') ||
    (node.matches('aside') && node.scrollHeight > node.clientHeight),
   virtualScroll({deltaY,event}) {
    // A reverse notch should move back immediately, without first finishing
    // an old target. Keep the browser in charge of zoom and touch gestures.
    if (event.ctrlKey || event.type !== 'wheel' ||
        deltaY * (wheel.targetScroll - wheel.actualScroll) < 0) interrupt();
   }
  });
  // Lenis reports both native and eased movements. Paint at the actual
  // document position in this same frame, without an extra animation timer.
  wheel.on('scroll', paint);
 }
 configure();
 mouse.addEventListener('change', configure);
 window.addEventListener('keydown', interrupt);
 window.addEventListener('pointerdown', interrupt, {passive:true});
}
