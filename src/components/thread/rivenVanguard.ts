import {
  BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, ShapeUtils, Vector2, type Material,
} from 'three';

type P = readonly [number, number];
type V = readonly [number, number, number];
type Finish = 'alloy' | 'window' | 'light';
type Batch = { xyz: number[]; rgb: number[] };

/** Sculpted in the pixel coordinates of orbit_sprites.ship_frame("vanguard").
 * Every plate has an actual upper face, machined shoulder and return sidewall.
 * Baking face colours and batching by finish keeps the whole airframe to three draws. */
export function createRivenVanguard(departure: boolean) {
  const root = new Group();
  root.name = departure ? 'Vanguard / departure' : 'Vanguard / hangar';
  const batches: Record<Finish, Batch> = {
    alloy: { xyz: [], rgb: [] }, window: { xyz: [], rgb: [] }, light: { xyz: [], rgb: [] },
  };
  const cache = new Map<string, Color>();
  function triangle(k: Finish, a: V, b: V, c: V, colour: string) {
    const tint = cache.get(colour) ?? new Color(colour); cache.set(colour, tint);
    for (const [x,y,z] of [a,b,c]) {
      batches[k].xyz.push((x-33)*.071, (35-y)*.071, z*.071);
      batches[k].rgb.push(tint.r,tint.g,tint.b);
    }
  }
  const toV = (points: readonly P[], height: number) => points.map(([x,y]): V => [x,y,height]);
  function top(points: V[], tint: string, k: Finish = 'alloy') {
    const indices = ShapeUtils.triangulateShape(points.map(([x,y]) => new Vector2(x,-y)), []);
    for (const [a,b,c] of indices) triangle(k,points[a!]!,points[b!]!,points[c!]!,tint);
  }
  /** clockwise input not required: orient polygons in camera coordinates. */
  function plate(outline: readonly P[], bottom: number, ridge: number, inset: number, cap: string, rims: string[], k: Finish = 'alloy') {
    const p = [...outline];
    if (!ShapeUtils.isClockWise(p.map(([x,y]) => new Vector2(x,y)))) p.reverse();
    const cx = p.reduce((n,v)=>n+v[0],0)/p.length, cy = p.reduce((n,v)=>n+v[1],0)/p.length;
    const insetP: P[] = p.map(([x,y]) => [cx+(x-cx)*(1-inset),cy+(y-cy)*(1-inset)]);
    const base = toV(p,bottom), bevel = toV(p,bottom+(ridge-bottom)*.43), crown = toV(insetP,ridge);
    for(let i=0;i<p.length;i++) {
      const j=(i+1)%p.length;
      const tint = rims[i%rims.length]!;
      triangle(k,base[i]!,base[j]!,bevel[j]!,'#272a29');
      triangle(k,base[i]!,bevel[j]!,bevel[i]!,'#272a29');
      triangle(k,bevel[i]!,bevel[j]!,crown[j]!,tint);
      triangle(k,bevel[i]!,crown[j]!,crown[i]!,tint);
    }
    top(crown,cap,k);
  }
  const metal = ['#92816d','#897b6e','#555452','#665446','#a78c70','#bca186','#60594f'];
  const dark = ['#3f4340','#555852','#6d6d60','#50514a','#3e4440'];
  const brass = ['#b9865b','#c69d73','#977352'];
  const alloyD = '#494a47';
  // A broad cross spar can be seen through the negative space between nacelles.
  plate([[9,30],[16,26],[52,26],[57,32],[51,48],[14,48]],-3,1,.09,'#3b4140',dark);
  for(const side of [0,1]) {
    const hand = (p: readonly P[]):P[] => p.map(([x,y])=>[side ? 66-x : x,y]);
    const panel = (p:readonly P[],z:number,h:number,inset:number,c:string,s:string[]=metal) =>
      plate(hand(p),z,h,inset,c,s);
    const decal = (p:readonly P[],z:number,c:string,k:Finish='alloy') => top(toV(hand(p),z),c,k);
    // Nacelle outline and its smaller raised, cut-shoulder armour panel.
    panel([[6,18],[12,9],[21,9],[25,17],[24,55],[19,61],[7,59],[3,51]],0,6,.12,alloyD);
    panel([[8,20],[14,13],[19,13],[21,22],[19,42],[15,51],[8,53],[6,32]],6.05,8.45,.13,'#736b5f',dark);
    // Parallel recessed gills; narrow lower lips make a repeatable light break.
    for(const y of [23,29,35,41]) {
      const x = y>35 ? .45 : 0;
      decal([[8+x,y],[16.1,y+.6],[19-x,y-.7],[17.8-x,y+1.9],[9+x,y+2.1]],8.52,'#202320');
      decal([[9+x,y+2.13],[17.8-x,y+1.95],[17.3-x,y+2.32],[9.3+x,y+2.48]],8.54,'#988976');
    }
    // Fine inlaid shoulder seam and two countersunk service rivets.
    decal([[9.55,20],[13.9,14.7],[18.45,14.75],[18.5,15.04],[14.04,15.03],[9.7,20.4]],8.57,'#a29a88');
    for(const [x,y] of [[8.7,32],[17.25,19]] as const) {
      decal([[x-.32,y],[x-.18,y-.3],[x+.18,y-.3],[x+.32,y],[x+.18,y+.28],[x-.18,y+.28]],8.57,'#4e4a3e');
      decal([[x-.20,y-.08],[x+.18,y-.16],[x+.18,y+.02],[x-.18,y+.1]],8.58,'#ac9c83');
    }
    decal([[10,18],[13,15],[13,18],[9.8,20.6]],8.56,'#b88a5b');
    decal([[9.6,44.7],[11.4,43.7],[11,49.6],[9.4,50]],8.56,'#bca685');
    panel([[11,55],[21,56],[20.3,61.5],[17.8,63],[12,61.3]],1,4,.14,'#655243',brass);
    decal([[12.5,60],[18.8,61.1],[18,62.8],[12.6,62]],4.09,'#ebaa6b','light');
  }
  // Arched center and canopy remain separate masses even in silhouette at phone sizes.
  plate([[21,27],[26,15],[40,15],[46,27],[45,43],[38,56],[28,56],[21,43]],1,8.4,.11,'#4a4f4d',metal);
  plate([[25,22],[28,17],[37.5,17],[41,22],[40,34],[33,43],[25.3,35]],8.45,10.1,.13,'#232c2a',dark);
  plate([[27.4,24.3],[31,20.8],[36.6,22],[38.5,27],[36,33],[31.2,36.2],[27.2,31.3]],10.15,12,.13,'#2b5e53',['#8b9583','#53695b','#8c8b78','#566254'],'window');
  top(toV([[29.15,26.05],[31.9,23.75],[34.9,24.5],[35.5,27.35],[32,31.3],[29.8,29.85]],12.06),'#527c6b','window');
  top(toV([[29.15,26.05],[31.9,23.75],[34.9,24.5],[34.96,25.0],[32.05,24.35],[29.4,26.4]],12.07),'#9da997','window');
  top(toV([[29.32,26.5],[31.75,24.63],[32.73,26.54],[30.36,29.46]],12.08),'#668674','window');
  plate([[26,16],[28,7],[37,7],[40.8,16],[36.4,21],[29.7,21]],5.5,8.9,.12,'#373a36',metal);
  top(toV([[29,14.1],[32.8,10.6],[36.6,13.5],[36,14.3],[32.7,12.2],[29.8,15]],8.96),'#98a392');
  plate([[25.6,42.8],[33,45.1],[40.7,42.8],[37.4,53.6],[28.4,53.6]],8.41,9.2,.1,'#57564e',dark);
  for(const x of [27.8,30.7,34.5,37.2]) {
    top(toV([[x,46.6],[x+1.1,46.3],[x+1.12,48.1],[x,48.4]],9.25),'#b99871');
  }
  const alloy = new MeshStandardMaterial({vertexColors:true,metalness:.62,roughness:.48,flatShading:true});
  const window = new MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.19,flatShading:true});
  const light = new MeshBasicMaterial({vertexColors:true});
  const shapes: BufferGeometry[] = [];
  const materials: Material[] = [alloy,window,light];
  function mesh(batch:Batch,material:Material) {
    const geom=new BufferGeometry();
    geom.setAttribute('position',new Float32BufferAttribute(batch.xyz,3));
    geom.setAttribute('color',new Float32BufferAttribute(batch.rgb,3));
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
    shapes.push(geom);
    return new Mesh(geom,material);
  }
  root.add(mesh(batches.alloy,alloy),mesh(batches.window,window),mesh(batches.light,light));

  // Warm leading edges on the Vanguard rig only.
  const sunrise = new DirectionalLight(0xffb46e, 3.8);
  sunrise.position.set(1.45,4,-.5);
  root.add(sunrise,sunrise.target);

  // Two narrow tapered exhausts, with a bright asymmetric near field and a
  // long, nearly transparent tail only in the quiet closing composition.
  const trails = new Group(); const exhaust = new Group(); root.add(trails,exhaust);
  const flameMaterial = new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.86});
  const trailMaterial = new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.29});
  materials.push(flameMaterial,trailMaterial);
  function exhaustMesh(x:number, width:number, length:number, fading:boolean) {
    const g = new BufferGeometry();
    const y=(35-60.8)*.071, xx=(x-33)*.071, z=.19;
    const xyz:number[]=[], rgba:number[]=[];
    const tip = fading ? '#ba6b42' : '#c87949', throat = fading ? '#d98858' : '#ffd399';
    const points=[
      [xx-width,y,z,throat,1],[xx+width,y,z,throat,1],[xx+.01,y-length,z,tip,fading?0:.07],
      [xx-width*.44,y,z+.002,'#f6c38a',1],[xx+width*.46,y,z+.002,'#fff0bc',1],
      [xx+.008,y-length*.64,z+.002,'#e2a879',.16],
    ] as const;
    for(const [a,b,c,hex,alpha] of points) { xyz.push(a,b,c);const rgb = new Color(hex);rgba.push(rgb.r,rgb.g,rgb.b,alpha); }
    // Front-facing triangles in the XY plane.
    g.setAttribute('position',new Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new Float32BufferAttribute(rgba,4)); g.setIndex([0,2,1,3,5,4]); shapes.push(g);
    return new Mesh(g, fading ? trailMaterial : flameMaterial);
  }
  for(const x of [15.5,50.5]) {
    exhaust.add(exhaustMesh(x,.16,.79,false));
    if(departure) trails.add(exhaustMesh(x,.11,2.2,true));
  }
  return {
    root,
    pose(t:number,x:number,y:number,p:number,viewWidth:number) {
      const bank = Math.sin(t*.44)*.006;
      root.rotation.set(-.35 + y*.013 + Math.sin(t*.32)*.005, -.24 + x*.023 + bank,
        (departure ? -.64 : -.285) + x*.005 + bank - .065*p, 'ZYX');
      const fit = Math.min(.97,viewWidth*(departure ? .159 : .166));
      root.scale.setScalar(fit * (departure ? .90 - p*.13 : 1));
      root.position.set(x*.012 + (departure ? .06+p*.18 : 0),
        .22 + Math.sin(t*.7)*.011 + (departure ? p*.08 : 0), 0);
      const pulse = .5 + .5*Math.sin(t*4.5);
      flameMaterial.opacity = .78+.13*pulse;
      trailMaterial.opacity = .23+.07*pulse;
    },
    dispose() { shapes.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); },
  };
}
