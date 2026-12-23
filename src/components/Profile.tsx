import { useLocale, localizedHref } from '../i18n';
import React from 'react';
import { selectedWork, workPath, workCopy } from '../data/work';

const email = 'hello@kamilkerimov.com';
const contact = <a href={`mailto:${email}`}>{email}</a>;

export function Profile({ retry = false }: { retry?: boolean }) {
  const { locale, t } = useLocale();
  return (
    <main className="plain-profile" id="main-content">
      <h1 id="top">{t("Kamil Kerimov", "Камиль Керимов")}</h1>
      {retry && <p role="status">{t("Interactive media couldn’t load.", "Не удалось загрузить интерактивную версию.")} <button type="button" onClick={() => location.reload()}>{t("Retry interactive version", "Попробовать ещё раз")}</button></p>}
      <p id="method">{t("Software engineer in Baku, Azerbaijan. I build React and TypeScript interfaces, automate tasks with Python and test the workflows people rely on.", "Я разработчик из Баку. Делаю интерфейсы на React и TypeScript, автоматизирую задачи на Python и проверяю, что привычные людям сценарии работают.")}</p>
      <p id="journey">{t("I worked as a frontend developer at Baku Design Academy and study Information Technologies at Azerbaijan State Oil and Industry University.", "Я работал фронтенд-разработчиком в Baku Design Academy. Сейчас изучаю информационные технологии в Азербайджанском государственном университете нефти и промышленности.")}</p>
      <h2 id="work">{t("Selected work", "Избранные проекты")}</h2>
      {selectedWork.map(work => (
        <article key={work.slug} id={work.scene}>
          <h3><a href={localizedHref(workPath(work), locale)}>{work.title} ↗</a></h3>
          <p>{workCopy(work, locale).description}</p>
        </article>
      ))}
      <footer id="contact">{contact} · <a href="https://github.com/kar1m0vf">GitHub</a> · <a href="https://www.linkedin.com/in/kamil-kerimov">LinkedIn</a></footer>
    </main>
  );
}
