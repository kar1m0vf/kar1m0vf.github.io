import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useLocale } from '../i18n';
import type { ProjectMedia } from '../types';
import { MediaLightbox } from './MediaLightbox';
import { ArrowDownIcon, ArrowIcon } from './Icons';
import '../styles/riven-chapter.css';
import { followFlight } from './followFlight';
import { ExistingWreckage } from './ExistingWreckage';
import './Afterlight.css';

const media = '/riven-orbit/';
const release = 'https://github.com/kar1m0vf/blaster-game/releases/tag/v1.3.0';
const craftEn = [
  { name: 'Interceptor', frame: 'Fast frame', power: 'Burst Link', action: 'Keep a live combo going with paired volleys.', image: 'interceptor.webp' },
  { name: 'Vanguard', frame: 'Armored frame', power: 'Aegis Counter', action: 'Catch a shot with Q, then fire the counter with Space.', image: 'vanguard.webp' },
  { name: 'Lancer', frame: 'Precision frame', power: 'Rail Charge', action: 'Line up your targets and charge one shot through the group.', image: 'lancer.webp' },
] as const;

const formationsEn = [
  { name: 'Pincer', code: '02', image: 'pincer.webp', alt: 'Pincer formation: two wings approach from the left and right edges of the arena.', caption: 'Watch the sides. The lead ships fire diagonally across your path.' },
  { name: 'Escort relay', code: '03', image: 'escort.webp', alt: 'Escort relay in the desktop game. Four green shield links connect the middle relay to its escort ships.', caption: 'Follow the four green links. Break the escorts first, then aim at the relay.' },
] as const;

const carrierEn = [
  { label: 'Read the gap', tag: '01 / Get clear', image: 'carrier-corridor.webp', alt: 'Shifting corridor: two hatched danger zones leave an offset opening for the ship.', caption: 'The hatched lanes are about to fire. Move into the clear corridor between them.' },
  { label: 'Hit the core', tag: '02 / Counter', image: 'carrier-core.webp', alt: 'The Command Carrier in phase 02 with CORE EXPOSED lit up and its center open to return fire.', caption: 'Once CORE EXPOSED lights up, aim between the brackets. Fire before the armor closes.' },
] as const;

const craftRu = [
  { ...craftEn[0], frame: 'Лёгкий корпус', power: 'Парный залп', action: 'Стреляйте парными залпами, чтобы не прерывать комбо.' },
  { ...craftEn[1], frame: 'Бронекорпус', power: 'Контрудар', action: 'Перехватите выстрел щитом на Q, затем нажмите пробел для контрудара.' },
  { ...craftEn[2], frame: 'Точный стрелок', power: 'Рельсовый заряд', action: 'Дождитесь, когда цели выстроятся в линию, и пробейте их одним заряженным выстрелом.' },
] as const;
const formationsRu = [
  { ...formationsEn[0], name: 'Клещи', alt: 'Два крыла противника заходят с левого и правого края арены.', caption: 'Смотрите на фланги: передние корабли бьют по диагонали, наперерез вам.' },
  { ...formationsEn[1], name: 'Эскорт', alt: 'Четыре зелёных луча соединяют центральный ретранслятор с кораблями эскорта.', caption: 'Проследите за четырьмя зелёными лучами. Сначала сбейте эскорт, затем цельтесь в ретранслятор.' },
] as const;
const carrierRu = [
  { ...carrierEn[0], label: 'Найти просвет', tag: '01 / Уклонение', alt: 'Между двумя заштрихованными опасными зонами оставлен проход для корабля.', caption: 'Сейчас огонь накроет заштрихованные полосы. Уведите корабль в просвет между ними.' },
  { ...carrierEn[1], label: 'Попасть в ядро', tag: '02 / Ответный огонь', alt: 'Командный авианосец во второй фазе: в центре открыто ядро, горит надпись CORE EXPOSED.', caption: 'Увидели CORE EXPOSED? Цельтесь между скобками, пока броня не сомкнулась.' },
] as const;

function captures(shots: readonly { image: string; alt: string; caption: string }[]): readonly ProjectMedia[] {
  return shots.map(shot => ({
    width: 1280, height: 720, src: media + shot.image, srcSet: media + shot.image + ' 1280w',
    avifSrcSet: '', alt: shot.alt, caption: shot.caption,
  }));
}
const edition = {
  en: { craft: craftEn, formations: formationsEn, carrier: carrierEn, fieldCaptures: captures([...formationsEn, ...carrierEn]),
    fullViewTitles: ['Pincer', 'Escort relay', 'Shifting corridor', 'Exposed core'] },
  ru: { craft: craftRu, formations: formationsRu, carrier: carrierRu, fieldCaptures: captures([...formationsRu, ...carrierRu]),
    fullViewTitles: ['Клещи', 'Эскорт', 'Смещающийся коридор', 'Открытое ядро'] },
};
type OpenFrame = (index: number, opener: HTMLButtonElement) => void;

function ViewFrame({ index, onOpen, children }: { index: number; onOpen: OpenFrame; children: ReactNode }) {
  const { locale, t } = useLocale();
  const { fieldCaptures, fullViewTitles } = edition[locale];
  const capture = fieldCaptures[index];
  if (!capture) return null;
  return <button className="riven-open-frame" type="button" aria-haspopup="dialog"
    aria-label={t('Open full view: ', 'Открыть снимок: ') + fullViewTitles[index]} data-riven-frame={capture.src.split('/').pop()?.replace('.webp', '')}
    onClick={event => onOpen(index, event.currentTarget)}>
    <span className="riven-screen">{children}</span>
    <span className="riven-frame-bar" aria-hidden="true"><span>{t('Frame', 'Кадр')} 0{index + 1} / 04</span><span>{t('Full view', 'Увеличить')} <ArrowIcon /></span></span>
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
    {options.map((option, index) => <button type="button" key={index} ref={node => { refs.current[index] = node; }}
      aria-pressed={index === selected} aria-controls={controls}
      onClick={() => onSelect(index)} onKeyDown={event => navigate(event, index)}>{option}</button>)}
  </div>;
}

function ShipHangar() {
  const { locale, t } = useLocale();
  const { craft } = edition[locale];
  return <section className="riven-scene riven-hangar" id="blaster-hangar" aria-labelledby="riven-hangar-title">
    <div className="riven-shell">
      <p className="riven-label"><span>01</span>{t(' The hangar', ' Ангар')}</p>
      <h3 id="riven-hangar-title" className="riven-title">{t('Pick your answer.', 'Выберите свой корабль.')}</h3>
      <p className="riven-intro">{t('Same controls. Three very different ways to survive.', 'Управление одно. Способов выжить три.')}</p>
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
      <p className="riven-refit"><strong>{t('Before the boss', 'Перед боссом')}</strong>{t(' Upgrade an ability ', ' Усилить способность ')}<i>/</i>{t(' Repair one hull ', ' Починить корпус ')}<i>/</i>{t(' Keep the loadout', ' Оставить снаряжение')}</p>
    </div>
  </section>;
}

function Formation({ onOpen }: { onOpen: OpenFrame }) {
  const { locale, t } = useLocale();
  const { formations } = edition[locale];
  const [selected, setSelected] = useState(1);
  const active = formations[selected] ?? formations[1];
  return <section className="riven-scene riven-formation" id="blaster-escort" aria-labelledby="riven-escort-title">
    <div className="riven-shell">
      <p className="riven-label"><span>02</span>{t(' Read the formation', ' Строй противника')}</p>
      <div className="riven-escort-layout">
        <div className="riven-briefing">
          <h3 id="riven-escort-title" className="riven-title">{t('Four links.', 'Четыре звена.')}<br />{t('One shield.', 'Один щит.')}</h3>
          <p className="riven-intro">{t('The relay won’t take damage while any of its escorts are still alive.', 'Пока цел хотя бы один корабль эскорта, ретранслятор неуязвим.')}</p>
          <p className="riven-note">{t('In a Pincer, the wings are the threat. In an Escort Relay, those same small targets are the shield.', 'В «Клещах» угрозу несут корабли на флангах. В эскорте такие же мелкие цели держат щит.')}</p>
          <dl className="riven-index">
            <div><dt><b>01</b>{t(' Spearhead', ' Клин')}</dt><dd>{t('Staggered entry', 'Поочерёдный заход')}</dd></div>
            <div data-selected={selected === 0}><dt><b>02</b>{t(' Pincer', ' Клещи')}</dt><dd>{t('Crossfire', 'Перекрёстный огонь')}</dd></div>
            <div data-selected={selected === 1}><dt><b>03</b>{t(' Escort relay', ' Эскорт')}</dt><dd>{t('Shield links', 'Связи щита')}</dd></div>
          </dl>
        </div>
        <div className="riven-encounter">
          <p className="riven-imprint">{t('Desktop gameplay ', 'Игра на ПК ')}<span>/</span>{t(' Encounter ', ' Бой ')}{active.code}</p>
          <figure className="riven-evidence" id="riven-formation-frame">
            <ViewFrame index={selected} onOpen={onOpen}>{formations.map((item, i) =>
              <img key={item.image} className="riven-capture" aria-hidden={i !== selected}
                data-shown={i === selected} alt={i === selected ? item.alt : ''} src={media + item.image}
                width="1280" height="720" decoding="async" fetchPriority="low" />)}</ViewFrame>
            <figcaption>{active.caption}</figcaption>
          </figure>
          <Choices label={t('Compare enemy formations', 'Сравнить построения противника')} controls="riven-formation-frame" options={formations.map(formation => formation.name)} selected={selected} onSelect={setSelected} />
        </div>
      </div>
    </div>
  </section>;
}

function Commander({ onOpen }: { onOpen: OpenFrame }) {
  const { locale, t } = useLocale();
  const { carrier } = edition[locale];
  const [stage, setStage] = useState(0);
  return <section className="riven-scene riven-commander" id="blaster-commander" aria-labelledby="riven-commander-title">
    <div className="riven-shell">
      <p className="riven-label"><span>03</span>{t(' The commander', ' Командир')}</p>
      <h3 id="riven-commander-title" className="riven-title">{t('Read the gap. Hit the core.', 'Найдите просвет. Бейте в ядро.')}</h3>
      <ol className="riven-phases" aria-label={t('The three carrier phases', 'Три фазы боя с авианосцем')}>
        <li><b>01</b>{t(' Locked lane', ' Блокировка полосы')}</li><li data-active="true"><b>02</b>{t(' Shifting corridor', ' Смещающийся коридор')}</li><li><b>03</b>{t(' Cross sweep', ' Перекрёстный залп')}</li>
      </ol>
      <div className="riven-command-controls">
        <Choices label={t('Compare carrier tactics', 'Сравнить тактики боя с авианосцем')} controls="riven-carrier-frames" options={carrier.map(shot => shot.label)} selected={stage} onSelect={setStage} />
        <span className="riven-imprint" aria-live="polite">{stage === 0 ? t('Phase 02 / Find the safe lane', 'Фаза 02 / Найдите проход') : t('Phase 02 / Core exposed', 'Фаза 02 / Ядро открыто')}</span>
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
  const { t } = useLocale();
  return <div className="riven-hero riven-rescue" data-riven-rescue="waiting">
    <div className="riven-skies" aria-hidden="true" />
    <ExistingWreckage className="riven-debris" />
    <div className="riven-rescue__top">
      <h2 id="blaster-title" className="riven-wordmark"><span>Blaster</span><em>Riven Orbit</em></h2>
      <span className="riven-rescue__type">{t('Interactive scene', 'Интерактивная сцена')}</span>
    </div>
    <div className="riven-view" aria-hidden="true">
      <span className="riven-beacon"><i /><i /><b /></span>
      <figure className="riven-hero-figure">
        <div className="riven-orbit-mark" />
        <img className="riven-ship-poster" alt="" src={media + 'vanguard-poster.webp'} width="512" height="512" decoding="async" />
      </figure>
    </div>
    <div className="riven-rescue__dialogue">
      <span className="riven-rescue__radio">Vanguard <span aria-hidden="true" />{t(' Incoming transmission', ' Входящий сигнал')}</span>
      <p className="riven-voice"><span>{t('Anyone there?', 'Есть кто на связи?')}</span></p>
      <p className="riven-rescue__prompt">{t('Vanguard is looking for a way through.', 'Vanguard ищет путь сквозь обломки.')}</p>
      <div className="riven-rescue__action" />
    </div>
    <nav className="riven-rescue__outlinks" aria-label={t('Continue exploring', 'Продолжить знакомство с проектом')}>
      <a className="riven-skip" href="#blaster-lab" data-riven-jump="">{t('Play 15s demo ', 'Играть 15 секунд ')}<ArrowDownIcon /></a>
      <a className="riven-skip" href="#contact" data-riven-jump="">{t('Skip to contact ', 'К контактам ')}<ArrowIcon /></a>
    </nav>
  </div>;
}

function Flight({ renderShip }: {renderShip: ReactNode}) {
  const { t } = useLocale();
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
        <p aria-live="polite">{answered ? t('I see you.', 'Вижу тебя.') : t('You left it on.', 'Свет всё ещё горит.')}</p>
        <span className="flight__cue"><ArrowDownIcon />{t('Scroll to guide Vanguard home', 'Прокрутите, чтобы провести Vanguard домой')}</span>
        <a className="flight__skip" data-riven-jump="" href="#blaster-lab">{t('Skip to the game', 'Перейти к игре')}</a>
      </div>
      <button className="flight__signal" type="button" aria-label={t('Flash the beacon for Vanguard', 'Ответить кораблю Vanguard световым сигналом')}
        title={t('Flash the beacon', 'Мигнуть маяком')} aria-pressed={answered} onClick={signal}><i /><i /><b /></button>
      <p className="flight__home">{t('Home.', 'Дома.')}</p>
    </div>
  </div>;
}

export function RivenChapter({ renderShip, game, links }: { renderShip: ReactNode; game: ReactNode; links: ReactNode }) {
  const { locale, t } = useLocale();
  const { fieldCaptures } = edition[locale];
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
        <p className="afterlight-steer">{t('Drag or use the arrow keys to dodge. Your ship fires automatically.', 'Уклоняйтесь движением пальца или стрелками. Корабль стреляет сам.')}</p>
        <a className="afterlight-download" href={release} target="_blank" rel="noreferrer">{t('Windows game ', 'Скачать для Windows ')}<ArrowIcon /></a>
      </div>
      <div className="afterlight-links">{links}</div>
    </section>
    <details className="riven-notes" ref={notes}>
      <summary>{t('Inside the desktop game ', 'Как устроена игра на ПК ')}<span>{t('Ships and gameplay captures', 'Корабли и кадры игры')}</span></summary>
      <ShipHangar /><Formation onOpen={open} /><Commander onOpen={open} />
    </details>
    <MediaLightbox activeIndex={photo} media={fieldCaptures} onChange={setPhoto} returnFocusRef={opener} />
  </div>;
}
