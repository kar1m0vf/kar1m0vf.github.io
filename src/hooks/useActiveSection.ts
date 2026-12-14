import { useEffect, useState } from 'react';
import { siteSections, type SiteSectionId } from '../data/siteSections';

const activationPoint = 0.42;

export function useActiveSection(disabled = false) {
  const [activeId, setActiveId] = useState<SiteSectionId>('top');

  useEffect(() => {
    if (disabled) return;

    const sectionElements = siteSections.flatMap((section) => {
      const element = document.getElementById(section.id);
      return element ? [{ element, section }] : [];
    });

    if (sectionElements.length === 0) return;

    const { dataset } = document.documentElement;
    let lastId: SiteSectionId | undefined;
    const updateActiveSection = () => {
      const viewportMarker = window.innerHeight * activationPoint;
      // The tunnel sits between chapters. Track the nearest heading during
      // the same pass so the gap never requires a second set of layout reads.
      let nearest = Infinity;
      let id: SiteSectionId = 'top';
      let theme = 'blue';
      for (const { element, section } of sectionElements) {
        const bounds = element.getBoundingClientRect();
        if (bounds.top <= viewportMarker && bounds.bottom > viewportMarker) {
          id = section.id;
          theme = section.theme;
          break;
        }
        const distance = Math.abs(bounds.top - viewportMarker);
        if (distance < nearest) {
          nearest = distance;
          id = section.id;
        }
      }
      if (dataset.experienceTheme !== theme) dataset.experienceTheme = theme;
      if (lastId === id) return;
      lastId = id;
      dataset.experienceSection = id;
      setActiveId(id);
    };

    const observer = new IntersectionObserver(updateActiveSection, {
      rootMargin: '-41% 0px -58% 0px',
      threshold: 0,
    });

    sectionElements.forEach(({ element }) => observer.observe(element));
    updateActiveSection();

    return () => {
      observer.disconnect();
      delete dataset.experienceTheme;
      delete dataset.experienceSection;
    };
  }, [disabled]);

  return activeId;
}
