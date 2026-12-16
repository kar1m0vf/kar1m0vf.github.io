import React from 'react';
import { selectedWork, workPath } from '../data/work';

const name = 'Kamil Kerimov';
const email = 'hello@kamilkerimov.com';
const contact = <a href={`mailto:${email}`}>{email}</a>;

export function Profile({ retry = false }: { retry?: boolean }) {
  return (
    <main className="plain-profile" id="main-content">
      <h1 id="top">{name}</h1>
      {retry && <p role="status">Interactive media couldn’t load. <button type="button" onClick={() => location.reload()}>Retry interactive version</button></p>}
      <p id="method">Software engineer in Baku, Azerbaijan. I build React and TypeScript interfaces, automate tasks with Python and test the workflows people rely on.</p>
      <p id="journey">I worked as a frontend developer at Baku Design Academy and study Information Technologies at Azerbaijan State Oil and Industry University.</p>
      <h2 id="work">Selected work</h2>
      {selectedWork.map(work => (
        <article key={work.slug} id={work.scene}>
          <h3><a href={workPath(work)}>{work.title} ↗</a></h3>
          <p>{work.description}</p>
        </article>
      ))}
      <footer id="contact">{contact} · <a href="https://github.com/kar1m0vf">GitHub</a> · <a href="https://www.linkedin.com/in/kamil-kerimov">LinkedIn</a></footer>
    </main>
  );
}
