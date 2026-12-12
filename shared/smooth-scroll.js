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
  if (!mouse.matches) return;
  wheel = new globalThis.Lenis({
   autoRaf:true,
   lerp:.10,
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
  // Draw eased wheel movement in this frame. The native listener covers
  // keyboard, scrollbar, touch, and the final fractional pixel after easing.
  wheel.on('scroll', instance => { if (instance.isSmooth) paint(); });
 }
 configure();
 mouse.addEventListener('change', configure);
 window.addEventListener('keydown', interrupt);
 window.addEventListener('pointerdown', interrupt, {passive:true});
}
