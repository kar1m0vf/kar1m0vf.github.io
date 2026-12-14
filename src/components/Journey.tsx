import { useEffect, useState, type KeyboardEvent } from 'react';
import { useSound } from '../audio/SoundProvider';
import { ArrowIcon } from './Icons';
import { rememberSelection, restoreSelection } from '../utils/portfolioHistory';
import './JourneyStory.css';

const moments = [
  {
    label: 'Work',
    title: 'Baku Design Academy',
    detail: 'Frontend developer · Aug – Oct 2026',
    text: 'At Baku Design Academy I learned what it means to share a deadline. My part of the interface had to fit everyone else’s work. Some of the people I met on that team are now friends.',
    link: 'See the ABB prototype',
    href: '/work/abb-digital-documents/',
  },
  {
    label: 'Race day',
    title: 'Race days in Baku',
    detail: 'Volunteer · September 2026',
    text: 'I helped with event communications at the Formula 1 Azerbaijan Grand Prix and joined the Briefing and Pasta Party team at IRONMAN. The Grand Prix also gave me a question to explore in Python. How do thousands of people get home after the finish?',
    link: 'Explore Baku RaceFlow',
    href: '/work/baku-raceflow/',
  },
  {
    label: 'Studies',
    title: 'My path into software',
    detail: 'BSc in IT · Expected graduation in 2027',
    text: 'I study IT at Azerbaijan State Oil and Industry University. I built Nar Patisserie for my final frontend project at IT Brains Academy. I also won DIV Academy’s #GələcəyiYazanlar competition and a full scholarship to Holberton School Azerbaijan.',
    link: 'Google AI Professional Certificate',
    href: 'https://www.coursera.org/account/accomplishments/professional-cert/certificate/8MRSIQ9ZB1DM',
  },
  {
    label: 'Off duty',
    title: 'Music and languages',
    detail: 'Away from my keyboard',
    text: 'Azerbaijani is my first language. I also speak Russian, English and Turkish, and I’m learning Spanish and Georgian. When I take a break from code, I often put on music.',
  },
];

const localTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Baku', hour: '2-digit', minute: '2-digit' });

function BakuClock() {
  const [time, setTime] = useState(() => localTime.format());

  useEffect(() => {
    let timer: number;
    const sync = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      setTime(localTime.format());
      timer = window.setTimeout(sync, 60_000 - Date.now() % 60_000);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return <p className="life-story__location">Baku, Azerbaijan <time dateTime={time}>{time}</time></p>;
}

export function Journey() {
  const { playSound } = useSound();
  const readStory = () => moments[history.state?.portfolioStory] ? Number(history.state.portfolioStory) : 0;
  const [active, setActive] = useState(readStory);
  useEffect(() => {
    const restore = () => setActive(readStory());
    window.addEventListener(restoreSelection, restore);
    return () => window.removeEventListener(restoreSelection, restore);
  }, []);
  const choose = (index: number) => {
    if (active !== index) playSound('select');
    rememberSelection({ portfolioStory: index });
    setActive(index);
  };

  const navigate = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = moments.length;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': next = (index + count - 1) % count; break;
      case 'ArrowRight': next = (index + 1) % count; break;
      case 'Home': next = 0; break;
      case 'End': next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    choose(next);
    document.getElementById(`journey-tab-${next}`)?.focus({ preventScroll: true });
  };

  return (
    <section aria-labelledby="journey-heading" className="life-story" id="journey">
      <span className="life-story__anchor" id="method" />
      <div className="life-story__place">
        <div className="life-story__scenery">
          <picture>
            <source
              sizes="(min-width: 960px) 50vw, 100vw"
              srcSet="/media/journey/baku-1280.avif 1280w, /media/journey/baku-1920.avif 1672w"
              type="image/avif"
            />
            <img
              alt="Baku’s skyline reflected in the Caspian Sea at night"
              decoding="async"
              height="941"
              loading="eager"
              sizes="(min-width: 960px) 50vw, 100vw"
              src="/media/journey/baku-1920.webp"
              srcSet="/media/journey/baku-1280.webp 1280w, /media/journey/baku-1920.webp 1672w"
              width="1672"
            />
          </picture>
        </div>
        <div className="life-story__title">
          <p className="story-label">About me</p>
          <h2 id="journey-heading">Hi, I’m <em>Kamil.</em></h2>
          <p>Software engineer and IT student in Baku.</p>
        </div>
        <BakuClock />
      </div>
      <div className="life-story__moments">
        <div className="life-story__tabs" role="tablist" aria-label="About Kamil">
          {moments.map(({ label }, index) => (
            <button
              aria-controls={`journey-story-${index}`}
              aria-selected={index === active}
              id={`journey-tab-${index}`}
              key={label}
              onClick={() => choose(index)}
              onKeyDown={(event) => navigate(event, index)}
              role="tab"
              tabIndex={index === active ? 0 : -1}
              type="button"
            >
              {label}
            </button>
          ))}
          <span aria-hidden="true" style={{ transform: `translateX(${active * 100}%)` }} />
        </div>
        <div className="life-story__panels">
          {moments.map((moment, index) => (
            <div
              aria-labelledby={`journey-tab-${index}`}
              aria-hidden={index !== active}
              inert={index !== active}
              id={`journey-story-${index}`}
              key={moment.label}
              role="tabpanel"
              tabIndex={0}
            >
              <span>{moment.detail}</span>
              <h3>{moment.title}</h3>
              <p>{moment.text}</p>
              {moment.href && <a className="story-link" href={moment.href}>{moment.link}<ArrowIcon /></a>}
            </div>
          ))}
        </div>
        <a className="story-link" href="mailto:hello@kamilkerimov.com?subject=Could%20you%20send%20me%20your%20r%C3%A9sum%C3%A9%3F">
          Ask for my résumé<ArrowIcon />
        </a>
      </div>
    </section>
  );
}
