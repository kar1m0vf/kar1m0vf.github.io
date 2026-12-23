import { useLocale, localizedHref } from '../i18n';
import { useEffect, useState, type KeyboardEvent } from 'react';
import { useSound } from '../audio/SoundProvider';
import { ArrowIcon } from './Icons';
import { rememberSelection, restoreSelection } from '../utils/portfolioHistory';
import './JourneyStory.css';

const englishMoments = [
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

// Parallel ordered records share stable tab identities and destinations;
// changing language must not collapse the open story or drop keyboard focus.
const russianMoments = [
  {
    label: 'Работа',
    title: 'Baku Design Academy',
    detail: 'Фронтенд-разработчик · август — октябрь 2026',
    text: 'В Baku Design Academy я впервые по-настоящему понял, что значит общий дедлайн. Моя часть интерфейса должна была стыковаться с работой всей команды. С некоторыми ребятами мы до сих пор дружим.',
    link: 'Посмотреть прототип ABB',
  },
  {
    label: 'Гонки',
    title: 'Гонки в Баку',
    detail: 'Волонтёр · сентябрь 2026',
    text: 'На Гран-при Азербайджана Формулы-1 я помогал команде с коммуникацией, а на IRONMAN работал на брифинге и Pasta Party. После Гран-при мне захотелось проверить одну вещь на Python: как тысячи зрителей добираются домой после финиша?',
    link: 'Посмотреть Baku RaceFlow',
  },
  {
    label: 'Учёба',
    title: 'Как я пришёл в разработку',
    detail: 'Бакалавриат по ИТ · выпуск в 2027 году',
    text: 'Я изучаю ИТ в Азербайджанском государственном университете нефти и промышленности. Сайт кондитерской Nar Patisserie был моим выпускным проектом в IT Brains Academy. Я также выиграл конкурс #GələcəyiYazanlar от DIV Academy и получил полную стипендию в Holberton School Azerbaijan.',
    link: 'Профессиональный сертификат Google по ИИ',
  },
  {
    label: 'Вне кода',
    title: 'Музыка и языки',
    detail: 'Время без клавиатуры',
    text: 'Мой родной язык — азербайджанский. Ещё я говорю по-русски, по-английски и по-турецки, а сейчас учу испанский и грузинский. Когда делаю перерыв в работе, часто включаю музыку.',
  },
].map((entry, index) => ({ ...entry, href: englishMoments[index]?.href }));

const localTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Baku', hour: '2-digit', minute: '2-digit' });

function BakuClock() {
  const { t } = useLocale();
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

  return <p className="life-story__location">{t('Baku, Azerbaijan', 'Баку, Азербайджан')} <time dateTime={time}>{time}</time></p>;
}

export function Journey() {
  const { locale, t } = useLocale();
  const moments = locale === 'ru' ? russianMoments : englishMoments;
  const { playSound } = useSound();
  const readStory = () => englishMoments[history.state?.portfolioStory] ? Number(history.state.portfolioStory) : 0;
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
              alt={t("Baku’s skyline reflected in the Caspian Sea at night", "Огни ночного Баку отражаются в Каспийском море")}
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
          <p className="story-label">{t('About me', 'Обо мне')}</p>
          <h2 id="journey-heading">{t('Hi, I’m ', 'Привет, я ')}<em>{t('Kamil.', 'Камиль.')}</em></h2>
          <p>{t('Software engineer and IT student in Baku.', 'Я разработчик и студент. Живу в Баку.')}</p>
        </div>
        <BakuClock />
      </div>
      <div className="life-story__moments">
        <div className="life-story__tabs" role="tablist" aria-label={t("About Kamil", "О Камиле")}>
          {moments.map(({ label }, index) => (
            <button
              aria-controls={`journey-story-${index}`}
              aria-selected={index === active}
              id={`journey-tab-${index}`}
              key={index}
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
              key={index}
              role="tabpanel"
              tabIndex={0}
            >
              <span>{moment.detail}</span>
              <h3>{moment.title}</h3>
              <p>{moment.text}</p>
              {moment.href && <a className="story-link" href={localizedHref(moment.href, locale)}>{moment.link}<ArrowIcon /></a>}
            </div>
          ))}
        </div>
        <a className="story-link" href={`mailto:hello@kamilkerimov.com?subject=${encodeURIComponent(t("Could you send me your résumé?", "Можно получить ваше резюме?"))}`}>
          {t('Ask for my résumé', 'Запросить резюме')}<ArrowIcon />
        </a>
      </div>
    </section>
  );
}
