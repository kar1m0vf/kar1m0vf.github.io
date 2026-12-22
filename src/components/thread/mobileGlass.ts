/** Separate the native visible glass (composition) from raster capacity.
 * The ruler is out of flow, outside the observed story, and read only by the
 * scene's resize observer. It never reserves space or competes with scrolling. */
export function createMobileGlassGauge() {
  const ruler = document.createElement('div');
  ruler.ariaHidden = 'true';
  ruler.style.cssText = 'position:fixed;inset:0 auto auto 0;width:0;height:100vh;height:100lvh;contain:strict;visibility:hidden;pointer-events:none;overflow:clip';
  const small = document.createElement('i'), now = document.createElement('i');
  small.style.cssText = 'display:block;position:absolute;width:0;height:100vh;height:100svh';
  now.style.cssText = 'display:block;position:absolute;width:0;height:100vh;height:100dvh';
  ruler.append(small, now); document.body.append(ruler);
  const touch = matchMedia('(pointer:coarse)');
  let oldWidth = 0, reserved = 0;
  return {
    read() {
      const w = window.innerWidth;
      const visible = now.offsetHeight || window.innerHeight;
      const minimum = small.offsetHeight || visible;
      const large = Math.max(visible, ruler.offsetHeight);
      if (!touch.matches) return { visible, minimum, maximum: visible };
      if (oldWidth !== w || large < reserved - 218) {
        oldWidth = w;
        // A new display starts with native lvh. Some embedded/mobile
        // browsers report svh === lvh until the controls move for the
        // first time. When we know this is a full-width phone, allow only
        // the plausible local toolbar range, never a tablet's entire screen.
        const s = window.screen;
        const sameDisplay = Math.abs(s.width - w) < Math.max(3, w * .06);
        const gap = s.height - large;
        reserved = large - minimum < 2 && sameDisplay && gap >= 0 && gap <= 180 ? s.height : large;
      }
      reserved = Math.max(reserved, large);
      return { visible, minimum, maximum: reserved };
    },
    dispose() { ruler.remove(); },
  };
}
