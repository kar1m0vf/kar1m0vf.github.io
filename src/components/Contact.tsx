import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowIcon, ArrowUpIcon } from './Icons';
import { ThreadSculpture } from './thread/ThreadSculpture';
import { useSound } from '../audio/SoundProvider';
import './ClosingStory.css';

const CONTACT_EMAIL = 'hello@kamilkerimov.com';

export function Contact({ onReady }: { onReady?: () => void }) {
  const root = useRef<HTMLElement>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle');
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: root, offset: ['start end', 'start start'] });
  const progress = useTransform(scrollYProgress, [0, 1], [1, 0]);
  const reveal = useTransform(scrollYProgress, [.1, .68], [0, 1]);
  const lift = useTransform(scrollYProgress, [.1, .95], [48, 0]);
  const { playSound } = useSound();

  useEffect(() => {
    if (copyStatus !== 'copied') return;
    const timer = window.setTimeout(() => setCopyStatus('idle'), 3000);
    return () => window.clearTimeout(timer);
  }, [copyStatus]);

  const copyEmail = async () => {
    setCopyStatus('copying');
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopyStatus('copied');
      playSound('contact');
    } catch {
      setCopyStatus('error');
    }
  };

  return (
    <footer className="closing-story" id="contact" ref={root}>
      <div className="letter-stage">
        <motion.div className="letter-art" aria-hidden="true" style={reduced ? {} : { opacity: reveal }}>
          <ThreadSculpture framing="closing" onReady={onReady} progress={progress} reduced={reduced} />
        </motion.div>
        <motion.div className="letter-copy" style={reduced ? {} : { y: lift, opacity: reveal }}>
          <p className="letter-label">Contact <span /> Baku, Azerbaijan</p>
          <h2>Let’s talk.</h2>
          <p className="letter-invite">Looking for a developer who works with React and Python? Tell me about your project.</p>
          <div className="letter-send">
            <a aria-label="Email Kamil Kerimov" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}<ArrowIcon /></a>
            <button aria-label="Copy email address" data-copied={copyStatus === 'copied'} aria-busy={copyStatus === 'copying'}
              onClick={copyEmail} type="button" title="Copy email address">
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round">
                <g><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M15 5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h1" /></g>
                <path strokeLinecap="round" d="m5 12 4 4L19 6" />
              </svg>
            </button>
            <span role="status">{copyStatus === 'copied' ? 'Email copied.' : copyStatus === 'error' ? 'Select the email address to copy it.' : ''}</span>
          </div>
        </motion.div>
        <div className="letter-foot">
          <nav aria-label="Professional profiles">
            <a href="https://t.me/kar1m0vf" rel="noreferrer" target="_blank">Telegram<ArrowIcon /></a>
            <a href="https://github.com/kar1m0vf" rel="noreferrer" target="_blank">GitHub<ArrowIcon /></a>
            <a href="https://www.linkedin.com/in/kamil-kerimov/" rel="noreferrer" target="_blank">LinkedIn<ArrowIcon /></a>
            <a aria-label="Ask for my résumé" href={`mailto:${CONTACT_EMAIL}?subject=Could%20you%20send%20me%20your%20r%C3%A9sum%C3%A9%3F`}>Résumé<ArrowIcon /></a>
          </nav>
          <div className="letter-mark">Kamil Kerimov <span>© 2026</span></div>
          <a href="#top">Back to top<ArrowUpIcon /></a>
        </div>
      </div>
    </footer>
  );
}
