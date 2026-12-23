import { useLocale } from '../i18n';
import { memo, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { ProjectWorld, TrackerHandoffState, TrackerSignalResult } from '../types';
import { ArrowIcon, GitHubIcon, TelegramIcon } from './Icons';
import { ProjectVisual } from './ProjectVisuals';
import { ProjectBuildDetails } from './ProjectBuildDetails';

const russianChapters = {
  nar: {
    loopLabel: 'React · Витрина кондитерской',
    statement: 'Найдите торт по ингредиентам.',
    description: 'На моей витрине можно искать торты по вкусу, сравнивать состав и сохранять понравившиеся. Даже если закрыть вкладку, корзина дождётся вашего возвращения.',
  },
  trendyol: {
    loopLabel: 'Python · Telegram-бот',
    statement: 'Не ищите скидку. Бот сам напишет.',
    description: 'Мой бот проверяет товар по ссылке и записывает его цену. Выберите желаемую цену и тихие часы, чтобы увидеть, когда придёт уведомление.',
  },
  blaster: {
    loopLabel: 'Blaster · Python и Pygame',
    statement: 'Ещё один раунд?',
    description: 'Я сделал аркаду для Windows, в которой можно пересмотреть последние пять секунд перед поражением. Здесь можно сыграть 15 секунд в браузере, а затем попробовать оригинал.',
  },
} as const satisfies Record<ProjectWorld['theme'], Pick<ProjectWorld, 'loopLabel' | 'statement' | 'description'>>;
const russianLinkLabels: Record<string, string> = {
  'Open repository': 'Репозиторий',
  'View live demo': 'Открыть демо',
  'Open live bot': 'Открыть бота',
};

interface ProjectChapterProps {
  handoff: TrackerHandoffState | null;
  onHandoffReset: (() => void) | null;
  onHandoffResolved: ((result: TrackerSignalResult) => void) | null;
  project: ProjectWorld;
}

function ProjectChapterComponent({
  handoff,
  onHandoffReset,
  onHandoffResolved,
  project,
}: ProjectChapterProps) {
  const { locale, t } = useLocale();
  const copy = locale === 'ru' ? russianChapters[project.theme] : project;
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);

  return (
    <section
      className={`project project--${project.theme}`}
      id={project.id}
      ref={sectionRef}
    >
      <div className="section-shell project__inner">
        <motion.header
          className="project__header"
          initial={reduceMotion ? false : { opacity: 0, y: 30 }}
          viewport={{ amount: 0.3, once: true }}
          whileInView={{ opacity: 1, y: 0 }}
        >
          <div className="project__identity">
            <p className="project__kicker">{project.index} · {copy.loopLabel}</p>
            <h2 className={project.theme === 'blaster' ? 'sr-only' : undefined}>{project.title}</h2>
            {project.theme === 'blaster' ? <p className="arcade-headline">{t('A little less', 'Чуть меньше')}<br /><em>{t('serious.', 'серьёзности.')}</em></p> : null}
          </div>
          <div className="project__thesis">
            <p className="project__statement">{copy.statement}</p>
            <p className="project__description">{copy.description}</p>
          </div>
        </motion.header>

        <div className="project__experience">
          <div className="project__visual-focus">
            <ProjectVisual
              onHandoffReset={onHandoffReset}
              onHandoffResolved={onHandoffResolved}
              project={project}
              trackerHandoff={handoff}
            />
          </div>
        </div>

        <div className="project__after">
          <div className="project__actions">
            {project.links.map((link) => (
              <a
                className={`project-link project-link--${link.kind}`}
                href={link.href}
                key={link.href}
                rel="noreferrer"
                target="_blank"
              >
                {project.theme === 'trendyol' && link.label.includes('bot') ? <TelegramIcon /> : null}
                {link.label.includes('repository') ? <GitHubIcon /> : null}
                <span>{t(link.label, russianLinkLabels[link.label] ?? link.label)}</span>
                <ArrowIcon />
              </a>
            ))}
          </div>
          <ProjectBuildDetails project={project} />
        </div>
      </div>
    </section>
  );
}

export const ProjectChapter = memo(ProjectChapterComponent);
