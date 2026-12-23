import type { Locale } from './index';
import { galleryFor } from '../data/projects';
import { selectedWork, workFromPath } from '../data/work';
import type { ProjectMedia } from '../types';

const prepared = new Map<string, Promise<void>>();
function preparePhoto(photo: ProjectMedia): Promise<void> {
  const known = prepared.get(photo.src);
  if (known) return known;
  // Preload the exact candidate the gallery's picture element would choose,
  // not just a JPEG/WebP fallback that an AVIF browser would never display.
  const picture = document.createElement('picture');
  picture.hidden = true;
  picture.setAttribute('aria-hidden', 'true');
  if (photo.avifSrcSet) {
    const source = document.createElement('source');
    source.type = 'image/avif';
    source.srcset = photo.avifSrcSet;
    source.sizes = `${photo.width}px`;
    picture.append(source);
  }
  const image = document.createElement('img');
  image.loading = 'eager';
  image.decoding = 'async';
  image.sizes = `${photo.width}px`;
  image.srcset = photo.srcSet;
  image.src = photo.src;
  picture.append(image);
  document.body.append(picture);
  let timeout: number | undefined;
  const request = Promise.race([
    image.decode(),
    new Promise<never>((_, reject) => { timeout = window.setTimeout(() => reject(new Error('Image preload timeout')), 3500); }),
  ]).catch(() => { prepared.delete(photo.src); }).finally(() => {
    if (timeout !== undefined) window.clearTimeout(timeout);
    picture.remove();
  });
  prepared.set(photo.src, request);
  return request;
}

/** Keep a selected language's new cover frames ready before its text changes.
 * Home requires only two covers, not every image in both languages. */
export function prepareGalleryLocale(locale: Locale): Promise<void> {
  if (typeof document === 'undefined' || !document.body) return Promise.resolve();
  const work = workFromPath(location.pathname);
  const homeMounted = !work || Boolean(document.querySelector('.portfolio-home'));
  const projects = selectedWork.filter(project => (project.scene === 'raceflow' || project.scene === 'shadowops') && (homeMounted || work?.slug === project.slug));
  const photos = projects.flatMap(project => {
    const gallery = galleryFor(project, locale);
    return project.slug === work?.slug ? [...gallery] : gallery.slice(0, 1);
  });
  return Promise.all(photos.map(preparePhoto)).then(() => undefined);
}
