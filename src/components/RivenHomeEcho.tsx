import { useEffect } from 'react';

/** A tiny, earned reply in Contact, not a prerequisite for reaching it. */
export function RivenHomeEcho() {
  useEffect(() => {
    const contact = document.getElementById('contact');
    if (!contact) return;
    let observer: IntersectionObserver | undefined;
    let frame = 0;
    const echo = () => {
      if (contact.hasAttribute('data-riven-echo')) return;
      contact.setAttribute('data-riven-echo', '');
      observer?.disconnect();
      observer = undefined;
    };
    const onRescue = () => {
      if (contact.hasAttribute('data-riven-echo')) return;
      observer?.disconnect();
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(([entry]) => {
          if (entry?.isIntersecting && entry.intersectionRatio >= .33) echo();
        }, { threshold: .33 });
        observer.observe(contact);
      } else {
        frame = requestAnimationFrame(echo);
      }
    };
    window.addEventListener('riven:rescued', onRescue);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('riven:rescued', onRescue);
      contact.removeAttribute('data-riven-echo');
    };
  }, []);
  return null;
}
