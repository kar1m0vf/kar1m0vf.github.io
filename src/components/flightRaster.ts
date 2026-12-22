import { createMobileGlassGauge } from './thread/mobileGlass';

// Keep the geometry and capacity decisions consistent with the middle scene,
// without measuring any rulers on ordinary scroll. Dispose with the scene.
export function reserveFlightRaster() {
  let gauge: ReturnType<typeof createMobileGlassGauge> | null = null;
  let lastW=0, lastH=0, cap=0;
  return {
    height(w: number, h: number, mobile: boolean) {
      if(!mobile) return h;
      if(w!==lastW || h!==lastH) {
        gauge??=createMobileGlassGauge();
        cap=Math.max(h,gauge.read().maximum);
        lastW=w; lastH=h;
      }
      return cap;
    },
    dispose() { gauge?.dispose(); },
  };
}

// A mobile toolbar can settle upstream document offsets *after* the scene
// ResizeObserver/scroll event, without resizing the scene a second time.
// Reconcile positions at the end of that burst. No clock in steady state.
export function afterGlassResize(reconcile: () => void) {
  const touch=matchMedia('(pointer:coarse)');
  let timer=0, raf=0;
  const finish=()=>{ raf=0; if(!document.hidden) reconcile(); };
  const changed=()=>{
    if(!touch.matches) return;
    window.clearTimeout(timer); cancelAnimationFrame(raf);
    timer=window.setTimeout(()=>{timer=0;raf=requestAnimationFrame(finish);},90);
  };
  window.addEventListener('resize',changed,{passive:true});
  window.visualViewport?.addEventListener('resize',changed,{passive:true});
  return ()=>{
    clearTimeout(timer);cancelAnimationFrame(raf);
    window.removeEventListener('resize',changed);
    window.visualViewport?.removeEventListener('resize',changed);
  };
}
