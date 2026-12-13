import { ArrowIcon } from '../Icons';

/** Native scroll drives the shared scene. The anchor always lets a visitor skip ahead. */
export function ThreadPassage() {
  return (
    <section aria-labelledby="connections-heading" className="thread-passage" id="connections">
      <div className="thread-passage__sticky section-shell">
        <div className="thread-passage__copy">
          <h2 id="connections-heading">3,000 fans.<br /><em>Two stations.</em></h2>
          <p>After the Baku Grand Prix, which way would you send the crowd?</p>
        </div>
        <a className="story-link thread-passage__skip" href="#raceflow">Next · Baku RaceFlow<ArrowIcon /></a>
      </div>
    </section>
  );
}
