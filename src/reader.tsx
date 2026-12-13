import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MediaLightbox } from './components/MediaLightbox';
import type { ProjectMedia } from './types';

// Leave the server-rendered article, including its cover, intact. Only the
// viewer needs a React root, shared by the photograph and its text control.
function ReaderGallery({ media }: { media: readonly ProjectMedia[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const controls = document.querySelectorAll<HTMLButtonElement>('[data-view-photo]');
    opener.current = controls[0] ?? null;
    const open = (event: MouseEvent) => {
      opener.current = event.currentTarget as HTMLButtonElement;
      setIndex(0);
    };
    controls.forEach(control => {
      control.disabled = false;
      control.addEventListener('click', open);
    });
    return () => controls.forEach(control => {
      control.disabled = true;
      control.removeEventListener('click', open);
    });
  }, []);

  return <MediaLightbox activeIndex={index} media={media} onChange={setIndex} returnFocusRef={opener} />;
}

const mount = document.getElementById('reader-gallery');
if (mount?.dataset.photos) {
  const media: ProjectMedia[] = JSON.parse(mount.dataset.photos);
  if (media.length) createRoot(mount).render(<ReaderGallery media={media} />);
}
