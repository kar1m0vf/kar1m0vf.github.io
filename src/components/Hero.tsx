import { useLocale } from '../i18n';
import { useEffect, useRef } from 'react';
import { motion, useTransform, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useSound } from '../audio/SoundProvider';
import { ArrowDownIcon, ArrowIcon } from './Icons';
import { ThreadSculpture } from './thread/ThreadSculpture';
import './thread/ThreadStory.css';
import { parkPassedViewportSection } from '../utils/parkViewportSection';
import { sceneJumpEvent } from '../utils/sceneNavigation';

export function Hero({ onReady }: { onReady?: () => void }) {
  const { t } = useLocale();
  const sectionRef = useRef<HTMLElement>(null);
  const { playSound } = useSound();
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 30, restDelta: 0.0001 });
  const fade = useTransform(progress, [0, .22, .67], [1, .92, 0]);
  const separate = useTransform(progress, [0, .65], [1, 1.4]);
  useEffect(() => {
    const section = sectionRef.current;
    const stage = section?.querySelector<HTMLElement>('.thread-story__sticky');
    if (section && stage) return parkPassedViewportSection(section, stage, '--entry-vh');
  }, []);
  useEffect(() => {
    const snapToDestination = () => {
      const section = sectionRef.current;
      if (!section) return;
      const value = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / Math.max(1, section.offsetHeight)));
      scrollYProgress.set(value);
      progress.jump(value);
    };
    window.addEventListener(sceneJumpEvent, snapToDestination);
    return () => window.removeEventListener(sceneJumpEvent, snapToDestination);
  }, [progress, scrollYProgress]);

  return (
    <section className="thread-story" data-reduced-motion={reduced} id="top" ref={sectionRef}>
      <div className="thread-story__sticky">
        <img alt="" className="exhibit-land" src="/media/field/obsidian.webp" loading="eager" fetchPriority="high" width="1672" height="941" />
        <ThreadSculpture onReady={onReady} progress={progress} reduced={reduced} />
        {!reduced && (
          <button className="entry-rotate" type="button" aria-label={t("Rotate the K sculpture", "Повернуть объёмную букву K")}>
            <span aria-hidden="true">↔　{t("Drag to rotate", "Потяните, чтобы повернуть")}</span>
          </button>
        )}
        <motion.div className="entry-titles" style={reduced ? {} : { opacity: fade, scale: separate }}>
          <h1 aria-label={t("Kamil Kerimov", "Камиль Керимов")}><span>{t("Kamil", "Камиль")}</span> <span>{t("Kerimov", "Керимов")}</span></h1>
        </motion.div>
        <div className="entry-info">
          <div className="entry-credit">
            <p className="hero__role">{t("Software Engineer", "Разработчик ПО")}</p>
            <p>{t("React interfaces & Python automation", "Интерфейсы на React, автоматизация на Python")}</p>
          </div>
          <div className="hero__actions">
            <a href="#work" onClick={() => playSound('select')}><ArrowDownIcon /> {t("Explore my work", "Мои проекты")}</a>
            <a href="#contact" onClick={() => playSound('contact')}>{t("Start a conversation", "Связаться")} <ArrowIcon /></a>
          </div>
          <div className="entry-coordinates"><span>{t("Baku, Azerbaijan", "Баку, Азербайджан")}</span><span>{t("40°24′ N　49°52′ E", "40°24′ с. ш.　49°52′ в. д.")}</span></div>
        </div>
        <div className="thread-story__navigation">
          <span className="edition">{t("Portfolio　/　2026", "Портфолио　/　2026")}</span>
          <nav aria-label={t("Profile links", "Профили и обо мне")} className="thread-story__profiles">
            <a href="https://github.com/kar1m0vf">GitHub <ArrowIcon /></a>
            <a href="https://www.linkedin.com/in/kamil-kerimov/">LinkedIn <ArrowIcon /></a>
            <a href="#journey">{t("About me", "Обо мне")} <ArrowDownIcon /></a>
          </nav>
        </div>
      </div>
    </section>
  );
}
