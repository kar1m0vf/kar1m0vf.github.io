import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { ProjectMedia } from '../types';
import { MediaLightbox } from './MediaLightbox';
import { ArrowDownIcon, ArrowIcon } from './Icons';
import '../styles/riven-chapter.css';
import { followFlight } from './followFlight';
import { ExistingWreckage } from './ExistingWreckage';
import './Afterlight.css';

const media = '/riven-orbit/';
const release = 'https://github.com/kar1m0vf/blaster-game/releases/tag/v1.3.0';
const craft = [
  { name: 'Interceptor', frame: 'Fast frame', power: 'Burst Link', action: 'Keep a live combo going with paired volleys.', image: 'interceptor.webp' },
  { name: 'Vanguard', frame: 'Armored frame', power: 'Aegis Counter', action: 'Catch a shot with Q, then fire the counter with Space.', image: 'vanguard.webp' },
  { name: 'Lancer', frame: 'Precision frame', power: 'Rail Charge', action: 'Line up your targets and charge one shot through the group.', image: 'lancer.webp' },
] as const;

const formations = [
  { name: 'Pincer', code: '02', image: 'pincer.webp', alt: 'Pincer formation: two wings approach from the left and right edges of the arena.', caption: 'Watch the sides. The lead ships fire diagonally across your path.' },
  { name: 'Escort relay', code: '03', image: 'escort.webp', alt: 'Escort relay in the desktop game. Four green shield links connect the middle relay to its escort ships.', caption: 'Follow the four green links. Break the escorts first, then aim at the relay.' },
] as const;

const carrier = [
  { label: 'Read the gap', tag: '01 / Get clear', image: 'carrier-corridor.webp', alt: 'Shifting corridor: two hatched danger zones leave an offset opening for the ship.', caption: 'The hatched lanes are about to fire. Move into the clear corridor between them.' },
  { label: 'Hit the core', tag: '02 / Counter', image: 'carrier-core.webp', alt: 'The Command Carrier in phase 02 with CORE EXPOSED lit up and its center open to return fire.', caption: 'Once CORE EXPOSED lights up, aim between the brackets. Fire before the armor closes.' },
] as const;

const fieldCaptures: readonly ProjectMedia[] = [...formations, ...carrier].map(shot => ({
  width: 1280, height: 720, src: media + shot.image, srcSet: media + shot.image + ' 1280w',
  avifSrcSet: '', alt: shot.alt, caption: shot.caption,
}));
type OpenFrame = (index: number, opener: HTMLButtonElement) => void;
const fullViewTitles = ['Pincer', 'Escort relay', 'Shifting corridor', 'Exposed core'] as const;

function ViewFrame({ index, onOpen, children }: { index: number; onOpen: OpenFrame; children: ReactNode }) {
  const capture = fieldCaptures[index];
  if (!capture) return null;
  return <button className="riven-open-frame" type="button" aria-haspopup="dialog"
    aria-label={'Open full view: ' + fullViewTitles[index]} data-riven-frame={capture.src.split('/').pop()?.replace('.webp', '')}
    onClick={event => onOpen(index, event.currentTarget)}>
    <span className="riven-screen">{children}</span>
    <span className="riven-frame-bar" aria-hidden="true"><span>Frame 0{index + 1} / 04</span><span>Full view <ArrowIcon /></span></span>
  </button>;
}

function Choices({ label, options, selected, onSelect, controls }: {
  label: string; options: readonly string[]; selected: number; onSelect: (index: number) => void; controls: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const navigate = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const length = options.length;
    const target = event.key === 'ArrowRight' ? (index + 1) % length
      : event.key === 'ArrowLeft' ? (index + length - 1) % length
      : event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 : null;
    if (target === null) return;
    event.preventDefault();
    onSelect(target);
    refs.current[target]?.focus({ preventScroll: true });
  };
  return <div className="riven-choices" role="group" aria-label={label}>
    {options.map((option, index) => <button type="button" key={option} ref={node => { refs.current[index] = node; }}
      aria-pressed={index === selected} aria-controls={controls}
      onClick={() => onSelect(index)} onKeyDown={event => navigate(event, index)}>{option}</button>)}
  </div>;
}

function ShipHangar() {
  return <section className="riven-scene riven-hangar" id="blaster-hangar" aria-labelledby="riven-hangar-title">
    <div className="riven-shell">
      <p className="riven-label"><span>01</span> The hangar</p>
      <h3 id="riven-hangar-title" className="riven-title">Pick your answer.</h3>
      <p className="riven-intro">Same controls. Three very different ways to survive.</p>
      <ul className="riven-lineup">{craft.map((ship, i) =>
        <li key={ship.name} className="riven-craft">
          <p className="riven-stamp">0{i + 1} <span>/</span> {ship.frame}</p>
          <div className="riven-silhouette">
            <img alt="" width="240" height="240" decoding="async" fetchPriority="low" src={media + ship.image} />
          </div>
          <h4>{ship.name}</h4>
          <span className="riven-ability"><kbd>Q</kbd> {ship.power}</span>
          <p className="riven-note">{ship.action}</p>
        </li>)}</ul>
      <p className="riven-refit"><strong>Before the boss</strong> Upgrade an ability <i>/</i> Repair one hull <i>/</i> Keep the loadout</p>
    </div>
  </section>;
}

function Formation({ onOpen }: { onOpen: OpenFrame }) {
  const [selected, setSelected] = useState(1);
  const active = formations[selected] ?? formations[1];
  return <section className="riven-scene riven-formation" id="blaster-escort" aria-labelledby="riven-escort-title">
    <div className="riven-shell">
      <p className="riven-label"><span>02</span> Read the formation</p>
      <div className="riven-escort-layout">
        <div className="riven-briefing">
          <h3 id="riven-escort-title" className="riven-title">Four links.<br />One shield.</h3>
          <p className="riven-intro">The relay won’t take damage while any of its escorts are still alive.</p>
          <p className="riven-note">In a Pincer, the wings are the threat. In an Escort Relay, those same small targets are the shield.</p>
          <dl className="riven-index">
            <div><dt><b>01</b> Spearhead</dt><dd>Staggered entry</dd></div>
            <div data-selected={selected === 0}><dt><b>02</b> Pincer</dt><dd>Crossfire</dd></div>
            <div data-selected={selected === 1}><dt><b>03</b> Escort relay</dt><dd>Shield links</dd></div>
          </dl>
        </div>
        <div className="riven-encounter">
          <p className="riven-imprint">Desktop gameplay <span>/</span> Encounter {active.code}</p>
          <figure className="riven-evidence" id="riven-formation-frame">
            <ViewFrame index={selected} onOpen={onOpen}>{formations.map((item, i) =>
              <img key={item.image} className="riven-capture" aria-hidden={i !== selected}
                data-shown={i === selected} alt={i === selected ? item.alt : ''} src={media + item.image}
                width="1280" height="720" decoding="async" fetchPriority="low" />)}</ViewFrame>
            <figcaption>{active.caption}</figcaption>
          </figure>
          <Choices label="Compare enemy formations" controls="riven-formation-frame" options={['Pincer', 'Escort relay']} selected={selected} onSelect={setSelected} />
        </div>
      </div>
    </div>
  </section>;
}

function Commander({ onOpen }: { onOpen: OpenFrame }) {
  const [stage, setStage] = useState(0);
  return <section className="riven-scene riven-commander" id="blaster-commander" aria-labelledby="riven-commander-title">
    <div className="riven-shell">
      <p className="riven-label"><span>03</span> The commander</p>
      <h3 id="riven-commander-title" className="riven-title">Read the gap. Hit the core.</h3>
      <ol className="riven-phases" aria-label="The three carrier phases">
        <li><b>01</b> Locked lane</li><li data-active="true"><b>02</b> Shifting corridor</li><li><b>03</b> Cross sweep</li>
      </ol>
      <div className="riven-command-controls">
        <Choices label="Compare carrier tactics" controls="riven-carrier-frames" options={['Read the gap', 'Hit the core']} selected={stage} onSelect={setStage} />
        <span className="riven-imprint" aria-live="polite">{stage === 0 ? 'Phase 02 / Find the safe lane' : 'Phase 02 / Core exposed'}</span>
      </div>
      <div className="riven-carrier-pair" id="riven-carrier-frames" data-focus={stage}>{carrier.map((shot, i) =>
        <figure className="riven-evidence" key={shot.image} data-selected={stage === i}>
          <ViewFrame index={i + 2} onOpen={onOpen}><img alt={shot.alt} src={media + shot.image} width="1280" height="720" decoding="async" fetchPriority="low" /></ViewFrame>
          <figcaption><span className="riven-imprint">{shot.tag}</span>{shot.caption}</figcaption>
        </figure>)}</div>
    </div>
  </section>;
}

const notesAnchors = new Set(['#blaster-hangar', '#blaster-escort', '#blaster-commander']);

// The approved transition reads this plate's height and beacon position.
// Keep it in flow until its last frame is fully past the viewport.
function Approach() {
  return <div className="riven-hero riven-rescue" data-riven-rescue="waiting">
    <div className="riven-skies" aria-hidden="true" />
    <ExistingWreckage className="riven-debris" />
    <div className="riven-rescue__top">
      <h2 id="blaster-title" className="riven-wordmark"><span>Blaster</span><em>Riven Orbit</em></h2>
      <span className="riven-rescue__type">Interactive scene</span>
    </div>
    <div className="riven-view" aria-hidden="true">
      <span className="riven-beacon"><i /><i /><b /></span>
      <figure className="riven-hero-figure">
        <div className="riven-orbit-mark" />
        <img className="riven-ship-poster" alt="" src={media + 'vanguard-poster.webp'} width="512" height="512" decoding="async" />
      </figure>
    </div>
    <div className="riven-rescue__dialogue">
      <span className="riven-rescue__radio">Vanguard <span aria-hidden="true" /> Incoming transmission</span>
      <p className="riven-voice"><span>Anyone there?</span></p>
      <p className="riven-rescue__prompt">Vanguard is looking for a way through.</p>
      <div className="riven-rescue__action" />
    </div>
    <nav className="riven-rescue__outlinks" aria-label="Continue exploring">
      <a className="riven-skip" href="#blaster-lab" data-riven-jump="">Play 15s demo <ArrowDownIcon /></a>
      <a className="riven-skip" href="#contact" data-riven-jump="">Skip to contact <ArrowIcon /></a>
    </nav>
  </div>;
}

function Flight({ renderShip }: {renderShip: ReactNode}) {
  const scene = useRef<HTMLDivElement>(null);
  const [answered, setAnswered] = useState(false);
  useEffect(() => {
    if (scene.current) return followFlight(scene.current);
  }, []);
  const signal = () => {
    setAnswered(active => !active);
    if (!answered) window.dispatchEvent(new CustomEvent('riven:rescued'));
  };
  return <div className="flight" ref={scene}>
    <div className="flight__pin">
      <Approach />
      <div className="flight__world" aria-hidden="true">
        <div className="flight__sunrise" />
        <div className="flight__gantry" />
        <img hidden data-flight-sky src={media + 'afterlight.webp'} alt="" width="2048" height="1152" decoding="async" />
        <img hidden data-flight-gantry src={media + 'gantry-mobile.webp'} alt="" width="556" height="900" decoding="async" />
        <canvas className="flight__stars" width="1" height="1" />
        {/* The same two nozzle stamps, three route heads and horizontal
            flare once drawn in the effects canvas. One location per light. */}
        {(['port','starboard','route-0','route-1','route-2','horizon'] as const).map(id =>
          <span key={id} data-flight-lamp={id} hidden><i /></span>)}
      </div>
      <figure className="flight__ship riven-hero-figure" data-riven-ship="hero" aria-hidden="true">{renderShip}</figure>
      <div className="flight__vignette" aria-hidden="true" />
      <div className="flight__reply">
        <div className="flight__call">Vanguard <i aria-hidden="true" /></div>
        <p aria-live="polite">{answered ? 'I see you.' : 'You left it on.'}</p>
        <span className="flight__cue"><ArrowDownIcon />Scroll to guide Vanguard home</span>
        <a className="flight__skip" data-riven-jump="" href="#blaster-lab">Skip to the game</a>
      </div>
      <button className="flight__signal" type="button" aria-label="Flash the beacon for Vanguard"
        title="Flash the beacon" aria-pressed={answered} onClick={signal}><i /><i /><b /></button>
      <p className="flight__home">Home.</p>
    </div>
  </div>;
}

export function RivenChapter({ renderShip, game, links }: { renderShip: ReactNode; game: ReactNode; links: ReactNode }) {
  const [photo, setPhoto] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const notes = useRef<HTMLDetailsElement>(null);
  const open: OpenFrame = (index, trigger) => { opener.current = trigger; setPhoto(index); };
  useEffect(() => {
    const revealDetails = () => {
      if (notesAnchors.has(location.hash) && notes.current && !notes.current.open) {
        notes.current.open = true;
        requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
      }
    };
    window.addEventListener('hashchange', revealDetails);
    revealDetails();
    return () => window.removeEventListener('hashchange', revealDetails);
  }, []);
  return <div className="riven-chapter">
    <Flight renderShip={renderShip} />
    <section className="riven-arcade" id="blaster-lab" aria-labelledby="blaster-lab-title">
      <header className="afterlight-title">
        <h3 id="blaster-lab-title">Blaster</h3>
        <span>Riven Orbit</span>
      </header>
      <div className="afterlight-controls">
        {game}
        <p className="afterlight-steer">Drag or use the arrow keys to dodge. Your ship fires automatically.</p>
        <a className="afterlight-download" href={release} target="_blank" rel="noreferrer">Windows game <ArrowIcon /></a>
      </div>
      <div className="afterlight-links">{links}</div>
    </section>
    <details className="riven-notes" ref={notes}>
      <summary>Inside the desktop game <span>Ships and gameplay captures</span></summary>
      <ShipHangar /><Formation onOpen={open} /><Commander onOpen={open} />
    </details>
    <MediaLightbox activeIndex={photo} media={fieldCaptures} onChange={setPhoto} returnFocusRef={opener} />
  </div>;
}
