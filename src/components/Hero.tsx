import { useEffect, useRef } from 'react';
import { motion, useTransform, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useSound } from '../audio/SoundProvider';
import { ArrowDownIcon, ArrowIcon } from './Icons';
import { ThreadSculpture } from './thread/ThreadSculpture';
import './thread/ThreadStory.css';
import { parkPassedViewportSection } from '../utils/parkViewportSection';
import { sceneJumpEvent } from '../utils/sceneNavigation';

export function Hero({ onReady }: { onReady?: () => void }) {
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
          <button className="entry-rotate" type="button" aria-label="Rotate the K sculpture">
            <span aria-hidden="true">↔　Drag to rotate</span>
          </button>
        )}
        <motion.div className="entry-titles" style={reduced ? {} : { opacity: fade, scale: separate }}>
          <h1 aria-label="Kamil Kerimov"><span>Kamil</span> <span>Kerimov</span></h1>
        </motion.div>
        <div className="entry-info">
          <div className="entry-credit">
            <p className="hero__role">Software Engineer</p>
            <p>React interfaces &amp; Python automation</p>
          </div>
          <div className="hero__actions">
            <a href="#work" onClick={() => playSound('select')}><ArrowDownIcon /> Explore my work</a>
            <a href="#contact" onClick={() => playSound('contact')}>Start a conversation <ArrowIcon /></a>
          </div>
          <div className="entry-coordinates"><span>Baku, Azerbaijan</span><span>40°24′ N　49°52′ E</span></div>
        </div>
        <div className="thread-story__navigation">
          <span className="edition">Portfolio　/　2026</span>
          <nav aria-label="Profile links" className="thread-story__profiles">
            <a href="https://github.com/kar1m0vf">GitHub <ArrowIcon /></a>
            <a href="https://www.linkedin.com/in/kamil-kerimov/">LinkedIn <ArrowIcon /></a>
            <a href="#journey">About me <ArrowDownIcon /></a>
          </nav>
        </div>
      </div>
    </section>
  );
}
