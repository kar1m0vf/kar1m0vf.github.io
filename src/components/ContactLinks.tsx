import { ArrowIcon, ArrowUpIcon } from './Icons';

export const CONTACT_EMAIL = 'hello@kamilkerimov.com';

export function ContactLinks({ topHref = '#top' }: { topHref?: string }) {
  return (
    <div className="letter-foot">
      <nav aria-label="Professional profiles">
        <a href="https://t.me/kar1m0vf" rel="noreferrer" target="_blank">Telegram<ArrowIcon /></a>
        <a href="https://github.com/kar1m0vf" rel="noreferrer" target="_blank">GitHub<ArrowIcon /></a>
        <a href="https://www.linkedin.com/in/kamil-kerimov/" rel="noreferrer" target="_blank">LinkedIn<ArrowIcon /></a>
        <a aria-label="Ask for my résumé" href={`mailto:${CONTACT_EMAIL}?subject=Could%20you%20send%20me%20your%20r%C3%A9sum%C3%A9%3F`}>Résumé<ArrowIcon /></a>
      </nav>
      <div className="letter-mark">Kamil Kerimov <span>© 2026</span></div>
      <a href={topHref}>Back to top<ArrowUpIcon /></a>
    </div>
  );
}
