import type { ProjectMedia } from '../types';

interface ResponsiveImageProps {
  alt?: string;
  hidden?: boolean;
  media: ProjectMedia;
}

// Use one source at the original gallery resolution, even for thumbnails.
// Zoom changes only layout; it never initiates a higher-resolution request.
export function ResponsiveImage({ alt, hidden, media }: ResponsiveImageProps) {
  const sizes = media.width + 'px';
  return (
    <picture>
      {media.avifSrcSet && <source srcSet={media.avifSrcSet} sizes={sizes} type="image/avif" />}
      <img
        alt={alt ?? media.alt}
        aria-hidden={hidden}
        decoding="async"
        draggable={false}
        height={media.height}
        loading="eager"
        sizes={sizes}
        src={media.src}
        srcSet={media.srcSet}
        width={media.width}
      />
    </picture>
  );
}
