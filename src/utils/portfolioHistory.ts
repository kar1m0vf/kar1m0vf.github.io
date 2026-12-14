import { selectedWork } from '../data/work';

export const restoreSelection = 'portfolio:restore-selection';

export function readSelectedWork() {
  const slug = history.state?.portfolioWork ?? new URLSearchParams(location.search).get('project');
  return Math.max(0, selectedWork.findIndex(work => work.slug === slug));
}

export function rememberSelection(values: { portfolioWork?: string; portfolioStory?: number }) {
  history.replaceState({ ...history.state, ...values }, '');
}

// Store the chapter, not just a pixel offset, so a return from an article
// can also restore a layout that changed while the user was away.
export function rememberPosition() {
  if (location.pathname !== '/' || history.state?.portfolioPhoto || document.documentElement.dataset.siteLoading) return;
  const sections = document.querySelectorAll<HTMLElement>('#top,#work,#journey,#connections,.lab,#contact');
  let chapter = 'top', relative = 0;
  for (const section of sections) {
    const box = section.getBoundingClientRect();
    if (box.top > innerHeight * .42) break;
    chapter = section.id;
    relative = -box.top / Math.max(1, box.height);
  }
  history.replaceState({ ...history.state, portfolioPlace: { chapter, relative } }, '');
}

export function savedPlace() {
  const place = history.state?.portfolioPlace;
  if (!place || !Number.isFinite(place.relative)) return;
  const element = document.getElementById(place.chapter);
  if (!element) return;
  const box = element.getBoundingClientRect();
  return { element, top: scrollY + box.top + box.height * place.relative };
}
