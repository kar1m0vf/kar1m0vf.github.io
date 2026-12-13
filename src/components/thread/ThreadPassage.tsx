import { ArrowIcon } from '../Icons';

/** Native scroll drives the shared scene. The anchor always lets a visitor skip ahead. */
export function ThreadPassage() {
  return (
    <section aria-labelledby="connections-heading" className="thread-passage" id="connections">
      <div className="thread-passage__sticky section-shell">
        <div className="thread-passage__copy">
          <h2 id="connections-heading">Saved it.<br /><em>Now what?</em></h2>
          <p>A favourite remembers what you want.<br />A price tracker tells you when to come back.</p>
        </div>
        <a className="story-link thread-passage__skip" href="#trendyol">Next · Trendyol Price Tracker<ArrowIcon /></a>
      </div>
    </section>
  );
}
