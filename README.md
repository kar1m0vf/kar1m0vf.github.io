# Kamil Kerimov — React and Python

A personal portfolio set in a monochrome 3D landscape. The homepage connects six projects with the story of a software engineer in Baku. Each case study also has its own HTML page.

Live site: https://kamilkerimov.com/

The site is deployed through GitHub Actions. Set `kamilkerimov.com` in the repository's **Settings → Pages → Custom domain**, configure the domain's DNS for GitHub Pages, and enable **Enforce HTTPS** when available. This deployment method does not require a `CNAME` file. See [GitHub's custom domain setup guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

## Stack

- React 19, TypeScript, and Vite
- Motion for accessible entrance and scroll reveals
- Three.js for the layered monogram, six project sculptures, and a camera that follows the scroll position
- Locally bundled Manrope and Instrument Serif fonts
- Responsive AVIF/WebP project media
- Vitest, Playwright, axe, and Lighthouse CI
- GitHub Actions deployment to GitHub Pages

## Local development

```bash
npm ci
npm run dev
```

The local site is available at `http://127.0.0.1:5173`.

## Quality commands

```bash
npm run typecheck
npm run test:unit
npm run test:e2e
npm run build
npm run lhci
```

`npm run optimize:media` rebuilds responsive AVIF and WebP variants from the curated source images in `assets/media`.

## What visitors can do

- Rotate the layered K by dragging, tapping or pressing Enter. Reduced motion keeps the piece still. The opening and gallery have SVG and screenshot alternatives when WebGL is unavailable.
- Select a project at `/#work` using its name, the arrow controls, keyboard or a horizontal swipe. The sculpture links to its case study. The original screenshots, implementation choices and links to source material are on the project pages.
- Open `/#journey` to read about working with the team at Baku Design Academy, volunteering during race events, studying IT and life outside software. The old `/#method` deep link still works.
- Try the three interactive demos on the homepage. Nar remembers a favourite, Trendyol evaluates a price alert with illustrative data, and Mini Blaster is a 15-second adaptation of the desktop game. These demos do not submit orders or send notifications.
- Open K Control with the floating K or Ctrl/Cmd+K to navigate, switch sound and enable Builder Mode. Escape dismisses the panel or pauses the game. Local storage preferences are optional.

## Loading and rendering

The Vite plugin in `scripts/portfolioPages.tsx` writes a static profile, the initial loading mark, the six `/work/<slug>/` pages and `sitemap.xml`. The static profile is available without JavaScript. Keep project names, media and destinations in `src/data/work.ts` and case study details in `src/data/caseNotes.ts`.

The loader waits for fonts, selected responsive images, hidden gallery views, Blaster sprites and a composed frame from each of the three WebGL scenes. A 12-second timeout prevents an unresponsive resource from blocking navigation indefinitely. Direct links settle under the loader. Offscreen scenes stop animating. The middle renderer also pauses during a game.

The six models share one scene and a small set of materials. Their geometry is in `src/components/thread/formsA.ts` and `formsB.ts`. Keep their order aligned with the project list. The three renderers share a losslessly packed lighting texture. After changing Three.js or the environment, run `npm run playwright:install` and `node scripts/bake-thread.mjs` to regenerate it locally. Browsers unable to read it generate the environment at runtime.

## Local preview

Run `npm run build` followed by `npm run preview -- --port 4182` and open `http://127.0.0.1:4182/`. The build produces a complete preview including article URLs and sitemap. The local review branch does not publish to GitHub Pages by itself.
