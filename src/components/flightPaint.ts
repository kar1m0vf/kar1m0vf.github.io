// The airfield belongs to scroll, not a clock. Keep depth and positions exact
// on reverse traversal; batch tiny sub-pixel stars by visible intensity.
export function flightStars() {
  let seed = 1029;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const count = 410, levels = 32;
  const stars = Array.from({length:count}, () => {
    const x = rand(), y = rand(), z = rand();
    return { x: x+.72, y, vx: .08+.39*z, vy: .13+.45*z, size: .36+z*z, alpha: z*z*.75, color: rand()<.68 ? 0 : 1 };
  });
  const heads = new Int16Array(levels*2), next = new Int16Array(count);
  const xs = new Float32Array(count), ys = new Float32Array(count);
  return (c: CanvasRenderingContext2D, w: number, h: number, p: number) => {
    heads.fill(-1);
    for(let i=0; i<count; i++) {
      const s = stars[i]!;
      const y = (s.y+p*s.vy)%1;
      if(y>=.88) continue;
      const t = Math.max(0,(y-.45)/.43);
      const alpha = s.alpha*(1-t*t*(3-2*t));
      // One level is 2.4% opacity; omit the nearly invisible half step.
      const level = Math.round(alpha*(levels-1)/.75);
      if(!level) continue;
      const bin = s.color*levels+level;
      next[i]=heads[bin]!; heads[bin]=i;
      xs[i]=((s.x-p*s.vx)%1)*w; ys[i]=y*h;
    }
    for(let bin=0; bin<heads.length; bin++) {
      if(bin%levels===0) c.fillStyle=bin===0 ? '#efa56f' : '#e9edff';
      if(heads[bin]===-1) continue;
      c.beginPath();
      for(let i=heads[bin]!; i!==-1; i=next[i]!) {
        const size = stars[i]!.size;
        c.rect(xs[i]!,ys[i]!,size,size);
      }
      c.globalAlpha = (bin%levels)*.75/(levels-1);
      c.fill();
    }
    c.globalAlpha=1;
  };
}

// Tiny shared textures rather than constructing and evaluating several
// radial/linear gradient fills over the whole viewport on each scroll.
function texture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const sheet=document.createElement('canvas');
  sheet.width=w; sheet.height=h;
  const c=sheet.getContext('2d');
  if(c) paint(c);
  return sheet;
}

export const lightTexture = () => texture(192,192,c => {
  const glow=c.createRadialGradient(96,96,0,96,96,96);
  glow.addColorStop(0,'#fffce5'); glow.addColorStop(.06,'#ffdc9f');
  glow.addColorStop(.14,'#ff9c4ca8'); glow.addColorStop(.5,'#ff782933');
  glow.addColorStop(1,'#ff742800');
  c.fillStyle=glow; c.fillRect(0,0,192,192);
});
export const featherTexture = () => texture(2,256,c => {
  const mask=c.createLinearGradient(0,0,0,256);
  mask.addColorStop(0,'#06080c'); mask.addColorStop(.21,'#06080c00');
  mask.addColorStop(.74,'#06080c00'); mask.addColorStop(1,'#06080c');
  c.fillStyle=mask; c.fillRect(0,0,2,256);
});
