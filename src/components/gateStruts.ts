// Idle cutouts are a rendering of the same original projected faces, never
// drawn at the same time as their canvas equivalents. They cost no DOM path
// writes as the user scrolls and no field repaints once the camera settles.
type Point = {x:number; y:number};
export type Quad = readonly [Point,Point,Point,Point];
const ns = 'http://www.w3.org/2000/svg';
const inks = [['#574035','#af6740','#fde2be'],['#1c1715','#573826','#c49870']];
const turn=(i:number)=>(i%2===0?1:-1)*(6+i%8);
const fall=(i:number)=>1.6+i%4;
const halfCycle=(i:number)=>12_000+(i%9)*1000;
const offset=(i:number)=>i*1910;
function bounds(q:Quad[]) {
  let l=Infinity,t=l,r=-l,b=r;
  for(const face of q) for(const p of face) {
    l=Math.min(l,p.x); t=Math.min(t,p.y); r=Math.max(r,p.x); b=Math.max(b,p.y);
  }
  return [Math.floor(l)-1,Math.floor(t)-1,Math.ceil(r)+1,Math.ceil(b)+1] as const;
}
function makePiece(index:number) {
  const box=document.createElement('span'), moving=document.createElement('span');
  box.className='riven-passage__strut'; moving.className='riven-passage__strut-air';
  box.dataset.strut=String(index); box.style.zIndex=String(index+1);
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('focusable','false');
  const faces=Array.from({length:4},()=> {
    const face=document.createElementNS(ns,'path'); svg.append(face);return face;
  });
  faces[3]!.setAttribute('fill','#120f0e'); faces[3]!.setAttribute('fill-opacity','.7294');
  moving.append(svg); box.append(moving);
  const pose=(s:number)=>'translate3d(0,'+s*fall(index)+'px,0) rotateZ('+s*turn(index)+'deg)';
  const animation=moving.animate([{transform:pose(-1)},{transform:pose(1)}],{
    duration:halfCycle(index),iterations:Infinity,direction:'alternate',easing:'cubic-bezier(.333333,0,.666667,1)'});
  animation.pause();
  return {box,svg,faces,animation};
}
/** Match the compositor pose when a parked camera starts travelling again.
 * One scalar smoothstep drives the two local transforms. */
export function poseStrut(c:CanvasRenderingContext2D,i:number,q:Quad[],t:number,w:number,h:number) {
  const [left,top,right,bottom]=bounds(q);
  if(right < -12 || left > w+12 || bottom < -12 || top > h+12) return false;
  if(right-left>Math.min(440,w*1.12)||bottom-top>Math.min(440,h*1.12)) return false;
  const p=((t+offset(i))/halfCycle(i))%2, f=p>1?2-p:p, k=2*f*f*(3-2*f)-1;
  const x=(left+right)/2,y=(top+bottom)/2;
  c.translate(x,y+k*fall(i)); c.rotate(k*turn(i)*Math.PI/180); c.translate(-x,-y);
  return true;
}
export function gateStruts(host: HTMLElement) {
  const pieces: (ReturnType<typeof makePiece>|undefined)[]=[];
  let visible=false, opacity=1;
  const hide=(i:number)=>{const o=pieces[i]; if(o && !o.box.hidden){o.box.hidden=true;o.animation.pause();}};
  const clear=()=>{if(visible){host.hidden=true;visible=false;pieces.forEach((_,i)=>hide(i));}};
  return {
    clear,
    present(alpha:number){opacity=alpha;host.hidden=false;visible=true;},
    place(i:number,q:Quad[],hot:boolean,w:number,h:number,time:number) {
      const [left,top,right,bottom]=bounds(q);
      if(right < -12 || left > w+12 || bottom < -12 || top > h+12){hide(i);return true;}
      if(right-left>Math.min(440,w*1.12)||bottom-top>Math.min(440,h*1.12)){hide(i);return false;}
      let piece=pieces[i];
      if(!piece){piece=pieces[i]=makePiece(i);host.append(piece.box);}
      const {box,svg,faces,animation}=piece;
      box.hidden=false; box.style.transform='translate('+left+'px,'+top+'px)';
      svg.setAttribute('width',String(right-left)); svg.setAttribute('height',String(bottom-top));
      const ink=inks[hot?0:1]!;
      const d=(quad:Quad)=>quad.map((p,k)=>(k?'L':'M')+(p.x-left).toFixed(2)+' '+(p.y-top).toFixed(2)).join('')+'Z';
      for(let k=0;k<3;k++){faces[k]!.setAttribute('fill',ink[k]!);faces[k]!.setAttribute('fill-opacity',String(opacity));faces[k]!.setAttribute('d',d(q[k]!));}
      faces[3]!.setAttribute('fill-opacity',String(.7294*opacity));
      faces[3]!.setAttribute('d',d(q[3]!)+d(q[4]!)+d(q[5]!));
      animation.play(); animation.currentTime=time+offset(i);
      return true;
    },
    run(active:boolean){if(visible)pieces.forEach(o=>{if(o && !o.box.hidden){if(active)o.animation.play();else o.animation.pause();}});},
    dispose(){pieces.forEach(o=>{o?.animation.cancel();o?.box.remove();});},
  };
}
