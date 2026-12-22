import { controlOverlayEvent, isSceneRenderingSuspended } from '../../utils/controlOverlay';
import { reportSceneFrame, sceneJumpEvent } from '../../utils/sceneNavigation';
import {
  AdditiveBlending, CanvasTexture, CatmullRomCurve3, Color, Fog, Group, Mesh, MeshBasicMaterial, PerspectiveCamera,
  PointLight, Scene, SphereGeometry, Sprite, SpriteMaterial, Vector2, Vector3,
} from 'three';
import { createCollection } from './collection';
import { createThreadLight } from './threadLight';
import { createThreadComposer, createThreadRenderer } from './threadRenderer';
import { createGlassPassage } from './GlassPassage';
import { advancePassage, passageTrajectory } from './passageTrajectory';
import { raceLanding } from './raceLanding';
import { TunnelCurve } from './TunnelCurve';
import { SceneLayout } from './SceneLayout';
import { projectSurfaceTop, projectThroughGlass } from './projectSurface';
import { createMobileGlassGauge } from './mobileGlass';
import { SceneBufferResize } from './SceneBufferResize';
import { selectedWork } from '../../data/work';

interface Options { reduced: boolean; onReady: () => void; onUnavailable: () => void }
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const curve = (points: number[][]) => new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal');
const viewHeight = 2 * 9.3 * Math.tan(19 * Math.PI / 180);

// Open ends stay open in every pose: one mesh can flow from loop to frame to portal.
export function createMiddleCurves() {
  const strand = curve([[-4, 5, -1], [0, 2, 0], [1, 0, 0.4], [-0.5, -2, 0], [4, -5, -1]]);
  const loop = curve([
    [-1.4, 5, -0.6], [-1.1, 2.4, 0], [1.1, 1.4, 0.2], [1.3, -0.8, -0.5],
    [-0.8, -1.8, -0.3], [-1.7, -0.4, 0.5], [-0.6, 1.7, 0.6], [1.6, 0.7, 0.8],
    [1.8, -1.3, 0.2], [0.4, -2, 0.3], [-0.7, -0.3, 0.9], [0.6, 0.3, 0.1], [3.2, -2.2, -0.4], [4.8, -3.7, -1],
  ]);
  const frame = curve([
    [-1.8, 5, -1.2], [-2.2, 2.6, -.6], [-1.3, .3, -.7], [1.4, -.9, -.9], [2.6, .2, -.6],
    [2, 2, -.4], [-.2, 2.2, 0], [-2, .6, .8], [-1.8, -1.7, .6], [1, -2.4, .3],
    [2.7, -.8, .2], [2.4, 1.5, -.3], [0, 2.1, -.8], [-2.3, -1.5, -1], [-4, -4.2, .3], [-7, -4.2, .5], [-9, -6.7, -.5],
  ]);
  const signal = curve([
    [-7, -.4, -.8], [-5.4, 1.6, .1], [-3.9, 1.9, .4], [-2.7, .6, .2], [-1.5, -1.4, -.3],
    [.2, -1.9, -.2], [1.7, .4, .3], [2.9, 2.4, -.5], [5.5, 2.3, -.6], [6, 1, -.3],
    [5, -.5, .4], [3, -.7, .5], [2.1, .4, 0], [2.7, 1.8, -.7], [5.7, -.8, -.5], [8, -3.5, -.5],
  ]);
  const arcade = curve([
    [-1, 5, -1], [0.5, 2.2, 0], [2.3, 1.5, 0.3], [2.6, -0.7, 0.6], [1, -1.5, 0],
    [-1.7, -1.6, -0.2], [-2.6, -0.5, -0.4], [-1.8, 1.5, -0.8], [0.5, 1.4, -1], [2.2, -3.5, -0.6], [5, -5, -.8], [7, -7, -1],
  ]);
  return [strand, loop, frame, new TunnelCurve(), signal, arcade, strand];
}

export function createMiddleScene(host: HTMLElement, root: HTMLElement, options: Options): (() => void) | null {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = createThreadRenderer(canvas);
  if (!renderer) return null;
  const pixelRatio = Math.min(devicePixelRatio || 1, host.clientWidth < 768 ? 1.25 : 1.6);
  // Three resets both canvas dimensions here. Do that while detached so
  // every visible resize is paired with a draw in the same animation frame.
  renderer.setPixelRatio(pixelRatio);
  host.appendChild(canvas);
  const scene = new Scene();
  scene.fog = new Fog(0x070707, 22, 82);
  const camera = new PerspectiveCamera(38, 1, 0.1, 90);
  camera.position.z = 9.3;
  const environment = createThreadLight(renderer);
  scene.environment = environment.texture;

  const collection = createCollection();
  scene.add(collection.root);
  let galleryProgress = 0;
  let galleryVisible = false;
  const passage = createGlassPassage();
  const group = new Group();
  group.add(passage.root);
  scene.add(group);
  const key = new PointLight(0xffffff, 65, 28, 2);
  const rim = new PointLight(0xffffff, 45, 22, 2);
  key.position.set(-2, 5, 6); rim.position.set(4, -2, 3);
  scene.add(key, rim);
  const lightGeometry = new SphereGeometry(0.042, 12, 8);
  const focalMaterial = new MeshBasicMaterial({ color: new Color('#e8e8e8').multiplyScalar(3), toneMapped: false, fog: false });
  const focalPoint = new Mesh(lightGeometry, focalMaterial);
  focalPoint.position.set(0, 0, -68);
  group.add(focalPoint);
  // One small texture, created once. The halo sits at the real depth of the
  // light, so approaching it naturally increases its apparent size.
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 128;
  const haloContext = haloCanvas.getContext('2d');
  if (haloContext) {
    const gradient = haloContext.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(.12, '#ffffffa6');
    gradient.addColorStop(.4, '#ffffff33');
    gradient.addColorStop(1, '#ffffff00');
    haloContext.fillStyle = gradient; haloContext.fillRect(0, 0, 128, 128);
  }
  const haloTexture = new CanvasTexture(haloCanvas);
  const haloMaterial = new SpriteMaterial({ map: haloTexture, color: '#a8a8a8',
    blending: AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const halo = new Sprite(haloMaterial);
  halo.position.copy(focalPoint.position);
  group.add(halo);
  const { composer, bloom, output } = createThreadComposer(renderer, scene, camera);

  const glass = createMobileGlassGauge();
  let rasterHeight = 1;
  let width = 1;
  let height = 1;
  let frameId = 0;
  let needsMeasure = true;
  let lastTime = 0;
  let elapsed = 0;
  let compiled = false;
  let visible = false;
  let unavailable = false;
  let disposed = false;
  let playing = false;
  let passageProgress = 0;
  let passageTarget = 0;
  let passageEnabled = false;
  let passageInView = false;
  let phase = 'arrival';
  const passageElement = root.querySelector<HTMLElement>('#connections');
  const stageElement = host.closest<HTMLElement>('.continuity-layer') ?? host;
  const firstLab = root.querySelector<HTMLElement>('#raceflow');
  // The original shared renderer is completely hidden once the new portal
  // turns opaque. Do not let scrolling anywhere inside its large parent keep
  // invoking the old scene's geometry, style or framebuffer work.
  const rivenGate = root.querySelector<HTMLElement>('#blaster-passage');
  const rivenStage = rivenGate?.querySelector<HTMLElement>('.riven-passage__stage');
  let cutDirty = true;
  let suspendAt = Infinity, resumeAt = Infinity;
  let rivenParked = false;
  let parkedBuffers = false;
  const measureCutoff = () => {
    if (!cutDirty || !rivenGate || !rivenStage) return;
    const rect = rivenGate.getBoundingClientRect();
    const travel = Math.max(0, rect.height - rivenStage.getBoundingClientRect().height);
    // Allow the page's original last sculpture until the gate has covered it.
    // The gate is fully black by .139; hysteresis avoids texture reallocations
    // while the visitor scrubs the exact handoff repeatedly.
    const top = rect.top + window.scrollY;
    suspendAt = travel > 1 ? top + travel * .23 : top + rect.height;
    resumeAt = travel > 1 ? top + travel * .17 : top;
    cutDirty = false;
  };
  const mapSlot = '#raceflow .race-demo__view';
  let mapBounds: ReturnType<SceneLayout['bounds']>;
  let labTop = 0;
  const gallery = root.querySelector<HTMLElement>('[data-selection]');
  const modelSlots = selectedWork.map(work => '#' + work.scene + ' .lab__object');
  const layout = new SceneLayout(root, ['#work', '#connections', '#blaster', '#journey', '#raceflow',
    '.work-index__stage', mapSlot, ...modelSlots]);
  const properties = new Map<string, string>();
  const setProperty = (element: HTMLElement, name: string, value: string) => {
    if (properties.get(name) === value) return;
    properties.set(name, value);
    element.style.setProperty(name, value);
  };
  let firstMeasure = true;
  let firstRender = true;
  const pointer = new Vector2();
  const pointerSoft = new Vector2();
  const mounts = modelSlots.map(() => ({ x: 0, y: 0, scale: 0, rotation: 0 }));
  const showcase = { x: 0, y: 0, scale: 1 };
  let labVisible = false;
  let portalY = 0;
  let portalX = 0;
  let portalScale = 1;
  let tunnelFade = 0;
  let demoWidth = 0;
  let demoLeft = 0;
  let galleryWidth = 0;
  let galleryLeft = 0;
  let modelsInView = false;
  let galleryInView = false;
  let crop: 'gallery' | 'labs' | 'full' | null = null;
  let projectionDirty = true;
  const beaconProjection = new Vector3();
  let hasBuilderAperture = false;
  const clearBuilderAperture = () => {
    if (!hasBuilderAperture) return;
    hasBuilderAperture = false;
    host.removeAttribute('data-builder-aperture');
    for (const name of ['--builder-aperture-x', '--builder-aperture-y', '--builder-aperture-alpha']) {
      host.style.removeProperty(name);
      properties.delete(name);
    }
  };

  let cropWidth = 0;
  let cropLeft = 0;
  let cropTop = 0;
  let galleryTop = 0;
  let demosTop = 0;
  let viewportTop = 0;

  // Pin the shared scene to the page. Each sculpture has a natural place in
  // its own chapter, even while two chapters are visible at the same time.
  const measure = () => {
    needsMeasure = false;
    const scroll = window.scrollY;
    layout.refresh(scroll);
    const bounds = (selector: string) => layout.bounds(selector, scroll);
    const work = bounds('#work');
    const pageEnd = bounds('#blaster');
    const passage = bounds('#connections');
    const start = bounds('#raceflow');
    const frame = bounds('.work-index__stage');
    if (!work || !pageEnd || !passage || !start || !frame) return;
    const originY = Math.min(Math.max(0, work.top), pageEnd.top + pageEnd.height - height);
    // The sticky camera and the scrolling surface share this measured origin.
    // #work is the first child in flow, at the top of .continuity-layer.
    viewportTop = originY - work.top;
    const world = viewHeight / height;
    const anchor = (box: typeof frame, target: typeof showcase, span: number) => {
      if (!box) return;
      target.x = (box.left + box.width / 2 - width / 2) * world;
      target.y = (height / 2 + originY - box.top - box.height / 2) * world;
      target.scale = box.width * world / span;
    };
    galleryProgress = clamp(work.top / height);
    galleryVisible = work.top + work.height > 0;
    collection.select(Number(gallery?.dataset.selection) || 0, firstMeasure || options.reduced || !galleryVisible);
    anchor(frame, showcase, 4.58);
    // The middle canvas can already intersect the viewport while its first
    // object is still below it. Include the halo when testing the frame.
    const margin = frame.width * .25;
    galleryInView = frame.top < height + margin && frame.top + frame.height > -margin;
    galleryTop = frame.top - work.top + (frame.height - height) / 2;
    galleryWidth = Math.min(width, Math.ceil(frame.width * 1.68));
    galleryLeft = Math.round(Math.max(0, Math.min(width - galleryWidth, frame.left + (frame.width - galleryWidth) * .5)));

    // Only layout changes move the track. During scroll its sticky child
    // follows the section natively, even if WebGL misses an animation frame.
    setProperty(stageElement, '--passage-start', (passage.top - work.top) + 'px');
    setProperty(stageElement, '--passage-span', passage.height + 'px');
    const travel = Math.max(0, passage.height - height);
    passageTarget = clamp(-passage.top / Math.max(1, travel));
    passageEnabled = !options.reduced && travel > 1;
    passageInView = passageEnabled && passage.top <= 0 && passage.top + travel > 0;
    if (firstMeasure || !passageInView) passageProgress = passageTarget;
    const compact = height < 650 && width > height;
    const phone = width < 960;
    portalX = compact ? .74 : phone ? .54 : .72;
    portalY = compact ? .5 : phone ? .65 : .52;
    portalScale = compact ? Math.min(.8, width / height * .35) : phone ? Math.min(.5, width / height * 1.08) : Math.min(1.1, width / height * .615);
    tunnelFade = ease(1 - passage.top / height);
    labVisible = start.top < height;
    labTop = start.top;
    mapBounds = passageInView ? bounds(mapSlot) : undefined;
    const firstObject = bounds(modelSlots[0]!);
    if (firstObject) {
      demoWidth = Math.min(width, Math.max(240, Math.ceil(firstObject.width * 1.65)));
      demoLeft = Math.round(Math.max(0, Math.min(width - demoWidth, firstObject.left + (firstObject.width - demoWidth) / 2)));
    }
    phase = galleryVisible ? 'gallery' : 'about';
    modelsInView = false;
    let first = Infinity, last = -Infinity;
    modelSlots.forEach((selector, i) => {
      const slot = bounds(selector);
      const model = mounts[i]!;
      model.scale = 0;
      if (!slot || slot.top > height + slot.width * .3 || slot.top + slot.height < -slot.width * .3) return;
      modelsInView = true;
      const top = slot.top - work.top;
      first = Math.min(first, top - slot.width * .3);
      last = Math.max(last, top + slot.height + slot.width * .3);
      anchor(slot, model, phone ? 4.55 : 4.14);
      // Align the face to the viewer, then rotate as the object sails past.
      const offset = (slot.top + slot.height / 2) / height - (phone ? .23 : .34);
      model.rotation = -Math.atan2(model.x, 9.3) - (options.reduced ? 0 : offset * 1.95);
      if (slot.top < height && slot.top + slot.height > 0) phase = selectedWork[i]!.scene;
    });
    if (modelsInView) demosTop = projectSurfaceTop(first, last, viewportTop, height);
    const drift = options.reduced ? 0 : clamp((height - start.top) / (pageEnd.top - start.top + height));
    setProperty(stageElement, '--land-shift', (drift * -14).toFixed(2) + '%');
    playing = Boolean(root.querySelector('.mini-blaster[data-phase="running"]'));
    firstMeasure = false;
  };

  const render = (time: number) => {
    frameId = 0;
    if (disposed || unavailable || !compiled || (!visible && !firstRender) || document.hidden || isSceneRenderingSuspended()) return;
    // Never park the initial warm-up frame while the entry loader is active.
    // This also handles direct links, which settle after that first frame.
    if (!firstRender) {
      measureCutoff();
      const scroll = window.scrollY;
      if (rivenParked ? scroll >= resumeAt : scroll >= suspendAt) {
        if (!rivenParked) {
          rivenParked = true;
          canvas.setAttribute('data-riven-parked', '');
          clearBuilderAperture();
          setProperty(canvas, 'opacity', '0');
          setProperty(stageElement, '--land-visibility', '0');
          setProperty(stageElement, '--passage-light', '0');
          // The previous scene is occluded; keep its geometry and shaders but
          // release the full-size HDR and bloom backing stores until reverse.
          renderer.setSize(1, 1, false);
          composer.setSize(1, 1);
          parkedBuffers = true;
          reportSceneFrame(host);
        }
        lastTime = 0;
        return;
      }
      if (rivenParked) {
        rivenParked = false;
        canvas.removeAttribute('data-riven-parked');
        needsMeasure = true;
        projectionDirty = true;
        firstMeasure = true;
        lastTime = 0;
      }
    }
    if (needsMeasure) measure();
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0.016;
    lastTime = time;
    if (!options.reduced && !playing) elapsed += dt;
    const damp = options.reduced || playing ? 1 : 1 - Math.exp(-dt * 10);
    pointerSoft.lerp(pointer, damp * .45);
    if (passageInView) passageProgress = advancePassage(passageProgress, passageTarget, dt);
    const trip = passageTrajectory(passageProgress, portalScale);
    const entering = passageInView && !trip.field;
    // #raceflow may already intersect before the intro pins (svh < dvh
    // with mobile browser chrome collapsed). Its hidden markup must not
    // steal the one shared renderer until the camera hands it over.
    const showTunnel = !galleryVisible && tunnelFade > 0 && (passageEnabled ? !trip.field : !labVisible);
    const showLabs = labVisible && !showTunnel;
    // The six objects share a vertical strip. Keep the same pixel density and
    // projection while skipping bloom and compositing over the rest of the page.
    const nextCrop = showLabs && demoWidth > 0 && demoWidth < width ? 'labs'
      : galleryVisible && galleryWidth > 0 && galleryWidth < width ? 'gallery' : 'full';
    const renderPhase = passageInView ? trip.phase : showTunnel ? 'connections' : phase;
    if (canvas.dataset.phase !== renderPhase) canvas.dataset.phase = renderPhase;
    const landing = mapBounds && raceLanding(passageProgress, trip, portalScale, width, height, mapBounds, labTop);
    if (firstLab) {
      firstLab.toggleAttribute('data-landing', Boolean(landing));
      if (landing) {
        for (const [name, value] of Object.entries(landing)) {
          setProperty(firstLab, '--landing-' + name, typeof value === 'string' ? value : value.toFixed(4));
        }
      }
      // The map mark must still be visible at the frame where the projection
      // attribute goes away, including at the short-layout non-flight reveal.
      if (!landing) setProperty(firstLab, '--landing-mark-reveal',
        ease((passageProgress - .80) / .15).toFixed(4));
      setProperty(firstLab, '--demo-reveal', (landing?.gain ?? (passageEnabled ? trip.reveal : 1)).toFixed(4));
      const interactive = landing ? landing.labels > .55 : !passageEnabled || trip.reveal >= .1;
      setProperty(firstLab, '--demo-events', interactive ? 'auto' : 'none');
    }
    // Once the live origin takes over, carry its light with it. Leaving
    // the central beacon on produces two separate dots on the way out.
    focalPoint.visible = !landing || landing.gain < 1;
    const wash = trip.light * (1 - .7 * (landing?.gain ?? 0));
    setProperty(stageElement, '--passage-light', (passageInView ? wash : 0).toFixed(4));
    const landscape = showLabs ? (passageInView ? trip.reveal : 1)
      : showTunnel ? Math.max(tunnelFade * .52, passageInView ? trip.reveal : 0) : 0;
    setProperty(stageElement, '--land-visibility', landscape.toFixed(3));
    if (passageElement) {
      setProperty(passageElement, '--passage-copy', (passageEnabled ? trip.copy : 1).toFixed(4));
      setProperty(passageElement, '--skip-visibility', passageEnabled && passageProgress > .71 ? 'hidden' : 'visible');
      setProperty(passageElement, '--passage-skip', (passageEnabled ? 1 - ease((passageProgress - .46) / .24) : 1).toFixed(4));
    }
    const drawGallery = galleryVisible && galleryInView;
    const drawDemos = showLabs && modelsInView;
    const empty = (!drawGallery && !showTunnel && !drawDemos) || (passageInView && trip.visibility === 0);
    const z = entering ? trip.camera : 9.3;
    if (canvas.dataset.cameraZ !== z.toFixed(2)) canvas.dataset.cameraZ = z.toFixed(2);
    // One real frame is required during loading to compile shaders and warm
    // targets. After that, scrolling through the biography needs no GPU work.
    if (empty && !firstRender) {
      clearBuilderAperture();
      setProperty(canvas, 'opacity', '0');
      reportSceneFrame(host);
      if (passageProgress !== passageTarget && !options.reduced && !playing) schedule();
      else lastTime = 0;
      return;
    }
    const drawWidth = nextCrop === 'gallery' ? galleryWidth : nextCrop === 'labs' ? demoWidth : width;
    const left = nextCrop === 'gallery' ? galleryLeft : nextCrop === 'labs' ? demoLeft : 0;
    // The last composited frame is owned by the page, not the sticky camera.
    // Offset the camera crop by the same amount as the surface, preserving
    // the original perspective, lighting and rotation (including two demos).
    const scrolling = !showTunnel && (drawGallery || drawDemos);
    const top = drawGallery ? galleryTop : demosTop;
    const viewY = scrolling ? top - viewportTop : 0;
    if (scrolling) setProperty(host, '--surface-top', top + 'px');
    host.toggleAttribute('data-page', scrolling);
    const cropChanged = crop !== nextCrop || projectionDirty || cropWidth !== drawWidth || cropLeft !== left;
    if (cropChanged || viewY !== cropTop) {
      cropTop = viewY;
      // Projection is the real visible viewport, not the reserved raster.
      // Extend its frustum *below* the current glass, then clip natively.
      // A circular rib stays circular and exactly as large/centered as v3.
      projectThroughGlass(camera, width, height, left, viewY, drawWidth, rasterHeight);
    }
    // Scrolling changes the projection, never the size or resize timer.
    if (cropChanged) {
      crop = nextCrop;
      projectionDirty = false;
      cropWidth = drawWidth;
      cropLeft = left;
      canvas.style.height = rasterHeight + 'px';
      canvas.style.width = (100 * drawWidth / width) + '%';
      canvas.style.left = (100 * left / width) + '%';
      canvas.style.maskImage = crop === 'full' ? 'none' : 'linear-gradient(90deg, transparent, black 12% 88%, transparent)';
      bufferResize.request(drawWidth, rasterHeight);
    }
    camera.position.set(0, 0, z);
    group.visible = showTunnel;
    collection.root.visible = galleryVisible || showLabs;
    if (galleryVisible) {
      collection.root.position.set(showcase.x, showcase.y, 0);
      collection.root.scale.setScalar(showcase.scale);
      collection.update(dt, options.reduced ? 0 : elapsed, pointerSoft.x, pointerSoft.y, options.reduced ? 0 : -galleryProgress * 2);
    } else if (showLabs) {
      collection.displayDemos(mounts, options.reduced ? 0 : elapsed, pointerSoft.x, pointerSoft.y);
    }
    key.intensity = showTunnel ? 16 : 31;
    rim.intensity = showTunnel ? 8 : 16;
    key.position.z = showTunnel ? z + 2 : 6;
    rim.position.z = showTunnel ? z - 2 : 3;
    bloom.strength = showTunnel ? .105 : .1;
    if (showTunnel) {
      const center = entering ? trip.centered : 0;
      const x = mix(portalX, .5, center), y = mix(portalY, .5, center);
      group.position.set((x - .5) * viewHeight * camera.aspect, (.5 - y) * viewHeight, 0);
      group.scale.setScalar(portalScale);
      group.rotation.set(Math.atan2(group.position.y, 9.3), -Math.atan2(group.position.x, 9.3), -.2 * center);
      const approach = ease((9.3 - z) / (9.3 + 60 * portalScale));
      focalPoint.scale.setScalar(mix(2.8, 4.2, approach));
      halo.scale.setScalar(mix(4.5, 8, approach));
      haloMaterial.opacity = mix(.3, .55, approach) * (1 - (landing?.gain ?? 0));
      passage.update(options.reduced ? 0 : elapsed, approach);
    }
    const opacity = empty ? 0 : passageInView ? trip.visibility : 1;
    setProperty(canvas, 'opacity', opacity.toFixed(3));
    try {
      const resized = bufferResize.flush((nextWidth, nextHeight) => {
        renderer.setSize(nextWidth, nextHeight, false);
        composer.setSize(nextWidth, nextHeight);
      });
      // The resize coalescer may remember the previous identical dimensions;
      // restoring a parked surface still needs a real reallocation now.
      if (parkedBuffers && !resized) {
        renderer.setSize(drawWidth, rasterHeight, false);
        composer.setSize(drawWidth, rasterHeight);
      }
      parkedBuffers = false;
      composer.render(dt);
    }
    catch { clearBuilderAperture(); fail(); return; }
    // The aperture shares the existing canvas surface and the exact transform
    // of the completed WebGL frame. Native scrolling moves the last good frame
    // and its registration together, including when this clock stalls.
    if (showTunnel && !empty && opacity > 0 && (landing?.gain ?? 0) < 1
      && (document.documentElement.dataset.builderMode === 'true'
        || hasBuilderAperture && host.lastElementChild?.classList.contains('builder-lens__marks'))) {
      focalPoint.getWorldPosition(beaconProjection).project(camera);
      const { x, y } = beaconProjection;
      if (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) <= 1 && y <= 1 && (1 - y) * .5 * rasterHeight <= height) {
        setProperty(host, '--builder-aperture-x', ((x + 1) * 50).toFixed(2) + '%');
        setProperty(host, '--builder-aperture-y', ((1 - y) * 50 * rasterHeight / height).toFixed(2) + '%');
        setProperty(host, '--builder-aperture-alpha', (opacity * (1 - trip.copy) * (1 - (landing?.gain ?? 0))).toFixed(4));
        if (!hasBuilderAperture) {
          hasBuilderAperture = true;
          host.setAttribute('data-builder-aperture', '');
        }
      } else clearBuilderAperture();
    } else clearBuilderAperture();
    reportSceneFrame(host);
    if (firstRender) { firstRender = false; options.onReady(); }
    if (!frameId && visible && (showTunnel || collection.root.visible || passageInView) && !options.reduced && !playing && document.documentElement.dataset.siteLoading !== 'true') frameId = requestAnimationFrame(render);
  };
  const schedule = () => {
    if (rivenParked && !cutDirty && window.scrollY >= resumeAt) return;
    if (!frameId && !disposed && !unavailable && compiled && (visible || firstRender) && !document.hidden && !isSceneRenderingSuspended()) frameId = requestAnimationFrame(render);
  };
  const bufferResize = new SceneBufferResize(schedule);
  const requestMeasure = () => { needsMeasure = true; schedule(); };
  const invalidateLayout = () => { layout.dirty = true; cutDirty = true; requestMeasure(); };
  const jump = () => { firstMeasure = true; requestMeasure(); };
  const resize = () => {
    const nextWidth = host.clientWidth, nextHeight = host.clientHeight;
    if (!nextWidth || !nextHeight) return;
    const nextRaster = Math.max(nextHeight, glass.read().maximum);
    if (width !== nextWidth || height !== nextHeight || rasterHeight !== nextRaster) {
      if (width > 1 && height > 1 && (width > height) !== (nextWidth > nextHeight)) {
        firstMeasure = true;
        pointer.set(0, 0); pointerSoft.set(0, 0);
        lastTime = 0;
      }
      width = nextWidth; height = nextHeight; rasterHeight = nextRaster;
      projectionDirty = true;
    }
    invalidateLayout();
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || options.reduced) return;
    pointer.set((event.clientX / width - 0.5) * 2, (event.clientY / height - 0.5) * 2);
  };
  const leave = () => pointer.set(0, 0);
  const visibility = () => {
    lastTime = 0;
    if (document.hidden || isSceneRenderingSuspended()) { cancelAnimationFrame(frameId); frameId = 0; } else requestMeasure();
  };
  const resetPresentation = () => {
    host.removeAttribute('data-page');
    host.style.removeProperty('--surface-top');
    clearBuilderAperture();
    stageElement.style.removeProperty('--passage-start');
    stageElement.style.removeProperty('--passage-span');
    stageElement.style.removeProperty('--land-shift');
    stageElement.style.removeProperty('--land-visibility');
    stageElement.style.removeProperty('--passage-light');
    passageElement?.style.removeProperty('--skip-visibility');
    passageElement?.style.removeProperty('--passage-copy');
    passageElement?.style.removeProperty('--passage-skip');
    firstLab?.removeAttribute('data-landing');
    for (const name of properties.keys()) {
      if (name.startsWith('--landing-')) firstLab?.style.removeProperty(name);
    }
    firstLab?.style.removeProperty('--demo-reveal');
    firstLab?.style.removeProperty('--demo-events');
  };
  const fail = () => {
    unavailable = true;
    cancelAnimationFrame(frameId);
    frameId = 0;
    resetPresentation();
    options.onUnavailable();
  };
  const contextLost = (event: Event) => { event.preventDefault(); fail(); };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const layoutObserver = new ResizeObserver(invalidateLayout);
  layoutObserver.observe(root);
  if (rivenGate) layoutObserver.observe(rivenGate);
  if (rivenStage) layoutObserver.observe(rivenStage);
  root.querySelectorAll('#work, .lab, #connections, #journey, .work-index__stage, .lab__object, .race-demo__view').forEach((element) => layoutObserver.observe(element));
  const observer = new IntersectionObserver(entries => {
    visible = entries.at(-1)?.isIntersecting ?? false;
    lastTime = 0;
    if (visible) requestMeasure(); else if (!firstRender) { cancelAnimationFrame(frameId); frameId = 0; }
  }, { rootMargin: '-2px 0px' });
  observer.observe(root);
  const mutations = new MutationObserver(records => {
    // A timer, score or lives change in the running game cannot move the
    // scene's anchors. Actual size changes still reach the ResizeObserver.
    const relevant = records.filter(record => record.target !== canvas
      && !(record.target instanceof Element && record.target.closest('.mini-blaster__hud, #blaster-passage, .riven-world')));
    if (relevant.some(record => record.type === 'childList')) invalidateLayout();
    else if (relevant.length) requestMeasure();
  });
  mutations.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-phase', 'data-selection', 'data-step', 'data-saved', 'data-signal-position', 'data-outcome', 'data-handoff'] });
  root.addEventListener('pointermove', move, { passive: true }); root.addEventListener('pointerleave', leave);
  window.addEventListener('scroll', requestMeasure, { passive: true });
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener(controlOverlayEvent, visibility);
  window.addEventListener(sceneJumpEvent, jump);
  canvas.addEventListener('webglcontextlost', contextLost);
  resize();
  void renderer.compileAsync(scene, camera).then(() => {
    if (disposed || unavailable) return;
    compiled = true;
    schedule();
  }).catch(() => { if (!disposed) fail(); });

  return () => {
    disposed = true; cancelAnimationFrame(frameId);
    bufferResize.dispose(); glass.dispose();
    observer.disconnect(); resizeObserver.disconnect(); layoutObserver.disconnect(); mutations.disconnect();
    root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave);
    window.removeEventListener('scroll', requestMeasure); document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener(controlOverlayEvent, visibility);
    window.removeEventListener(sceneJumpEvent, jump);
    canvas.removeEventListener('webglcontextlost', contextLost);
    resetPresentation();
    collection.dispose();
    passage.dispose();
    lightGeometry.dispose(); focalMaterial.dispose(); haloMaterial.dispose(); haloTexture.dispose();
    environment.dispose(); bloom.dispose(); output.dispose(); composer.dispose();
    renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
  };
}
