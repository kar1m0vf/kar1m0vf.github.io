import { selectedWork } from '../data/work';
import { isPortfolioHome } from '../i18n/paths';

export const restoreSelection = 'portfolio:restore-selection';

export function readSelectedWork() {
  const slug = history.state?.portfolioWork ?? new URLSearchParams(location.search).get('project');
  return Math.max(0, selectedWork.findIndex(work => work.slug === slug));
}

export function rememberSelection(values: { portfolioWork?: string; portfolioStory?: number }) {
  history.replaceState({ ...history.state, ...values }, '');
}

const passageId = 'blaster-passage';

function passageTravel(section: HTMLElement, height: number) {
  const frame = section.querySelector('.riven-passage__stage');
  return frame ? Math.max(0, height - frame.getBoundingClientRect().height) : 0;
}

// Store the chapter, not just a pixel offset, so a return from an article
// can also restore a layout that changed while the user was away.
export function rememberPosition() {
  if (!isPortfolioHome(location.pathname) || history.state?.portfolioPhoto || document.documentElement.dataset.siteLoading) return;
  const passage = document.getElementById(passageId);
  if (passage) {
    const box = passage.getBoundingClientRect();
    const travel = passageTravel(passage, box.height);
    // The hero overlaps the pinned passage's last viewport. Its top is not
    // evidence that it is being shown: remember the visible cinematic frame.
    if (travel > 0 && box.top <= 0 && -box.top < travel) {
      const portfolioPlace = { chapter: passageId, relative: -box.top / travel, sticky: true };
      history.replaceState({ ...history.state, portfolioPlace }, '');
      return;
    }
  }
  const sections = document.querySelectorAll<HTMLElement>('#top,#work,#journey,#connections,.lab,#blaster-passage,#blaster,#blaster-hangar,#blaster-escort,#blaster-commander,#blaster-lab,#contact');
  let chapter = 'top', relative = 0;
  for (const section of sections) {
    const box = section.getBoundingClientRect();
    if (!box.width || !box.height || section.closest('details:not([open])')) continue;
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
  if (!box.width || !box.height || element.closest('details:not([open])')) return;
  const span = place.sticky === true && element.id === passageId ? passageTravel(element, box.height) : box.height;
  return { element, top: scrollY + box.top + span * place.relative };
}
