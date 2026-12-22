import { describe,expect,it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { projectThroughGlass } from '../../src/components/thread/projectSurface';

describe('reserved mobile render surface',()=>{
  it.each([
    {width:667,height:240,max:320,crop:667,x:0,y:0,name:'landscape tunnel'},
    {width:852,height:393,max:393,crop:852,x:0,y:0,name:'full glass'},
    {width:393,height:744,max:852,crop:298,x:36,y:-168,name:'portrait gallery'},
    {width:852,height:321,max:393,crop:389,x:101,y:118,name:'anchored demo strip'},
  ])('preserves original pixel registration across depth: $name',({width,height,max,crop,x,y})=>{
    const camera=()=>{const c=new PerspectiveCamera(38,width/height,.1,90);c.position.z=9.3;c.updateMatrixWorld();return c;};
    const reference=camera(), live=camera();
    reference.setViewOffset(width,height,x,y,crop,height);
    projectThroughGlass(live,width,height,x,y,crop,max);
    const point=(p:Vector3,c:PerspectiveCamera,h:number)=>{
      const v=p.clone().project(c);
      return {x:(v.x+1)*crop/2,y:(1-v.y)*h/2};
    };
    for(const z of [-64,-12,0,1]) for(const [x,y] of [[0,0],[-1.2,2.3],[1.6,-1.4],[3.7,.4]]) {
      const p=new Vector3(x,y,z), old=point(p,reference,height), next=point(p,live,max);
      expect(next.x).toBeCloseTo(old.x,8);
      expect(next.y).toBeCloseTo(old.y,8);
    }
  });
});
