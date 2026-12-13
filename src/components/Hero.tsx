import { useEffect, useRef } from 'react';
import { useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useSound } from '../audio/SoundProvider';
import { ArrowDownIcon, ArrowIcon } from './Icons';
import { ThreadSculpture } from './thread/ThreadSculpture';
import './thread/ThreadStory.css';
import { navigateToScene, sceneJumpEvent } from '../utils/sceneNavigation';

export function Hero({ onReady }: { onReady?: () => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const { playSound } = useSound();
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 30, restDelta: 0.0001 });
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
        <ThreadSculpture onReady={onReady} progress={progress} reduced={reduced} />
        <div aria-hidden="true" className="hero__grain" />
        <div className="thread-story__intro">
          <div className="hero__identity">
            <h1 aria-label="Kamil Kerimov" className="hero__name"><span>Kamil</span><span>Kerimov</span></h1>
            <p className="hero__role">Software Engineer <span>·</span> Baku, Azerbaijan</p>
          </div>
          <div className="hero__message">
            <p className="hero__promise">I build the <em>whole loop.</em></p>
            <p className="hero__summary">I design interfaces in React, automate tasks with Python and test how the pieces work together.</p>
            <div className="hero__actions">
              <a className="button button--primary" href="#work" onClick={() => playSound('select')}>Explore my work <ArrowIcon /></a>
              <a className="button button--text" href="#contact" onClick={() => playSound('contact')}>Start a conversation <ArrowIcon /></a>
            </div>
          </div>
        </div>
        <div className="thread-story__navigation">
          <a className="thread-story__scroll-cue" href="#work" aria-label="Scroll to explore"><ArrowDownIcon /><span>Scroll to explore</span></a>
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
