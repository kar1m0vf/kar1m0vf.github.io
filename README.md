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
- Scroll through the glass and steel tunnel at `/#connections` or skip directly to the first demo. Six full-screen scenes follow in project order. **Next** advances through them and **All projects** returns to the selected work.
- Open a case study cover or **Full size** to view images in the shared gallery. For a single image, **Previous** and **Next** stay visible and disabled. Browser Back closes the viewer first and Forward restores the last image. Returning from an article restores the previous chapter and project selection.
- Open K Control with the floating K, **K Menu** on mobile, or Ctrl/Cmd+K. It contains all ten destinations and Builder Mode. Escape dismisses the panel or pauses the game.
- The waveform button starts an optional ambient score. Background music and interface sounds have separate switches in K Control. The score is generated locally with Web Audio and pauses in a hidden tab.
- The contact scene pairs a glass paper plane with an email link, a copy button and profile links. The layout adapts to the visible height of the device.

| Demo | Action |
| --- | --- |
| `/#raceflow` | Compare how two routes for 3,000 race fans affect simulated metro waits. |
| `/#abb` | Request a statement, then review the period and approve or edit it. |
| `/#shadowops` | Reject an automation or run it and check the record after an uncertain result. |
| `/#nar` | Pick a cake, change the quantity, check the total in AZN and save a favourite. |
| `/#trendyol` | Test a price alert during quiet hours with sample data. |
| `/#blaster` | Play a 15-second round of Mini Blaster. |

## Loading and rendering

The Vite plugin in `scripts/portfolioPages.tsx` writes a static profile, initial loading mark, and six case-study pages in both languages: English at `/` and `/work/<slug>/`, Russian at `/ru/` and `/ru/work/<slug>/`. Each of the 14 documents has its own canonical URL, localized metadata, reciprocal language alternatives and an entry in `sitemap.xml`. The static profile and case-study content work without JavaScript; the interactive language switch retains the current scene and uses the localized URL without reloading. Keep project names, media and destinations in `src/data/work.ts` and case study details in `src/data/caseNotes.ts`.

Home inlines the monogram styles and preloads the main font and scene modules; direct case studies skip the 3D graph. The loader waits for the active fonts, decoded images, Blaster sprites and a composed frame or a settled fallback from each of the three WebGL scenes. A project’s preview, article and zoom viewer share its full-size AVIF (WebP fallback) or original WebP, so opening a photo does not request a larger file. The site never treats a timeout as a successful load. A failed required asset or 45 seconds of visible loading switches to the text profile with a retry action; the initial HTML also works if the script is blocked. Direct links settle under the loader. Offscreen scenes stop animating. The middle renderer also pauses during a game.

The six models share one scene and a small set of materials. Their geometry is in `src/components/thread/formsA.ts` and `formsB.ts`. Keep their order aligned with the project list. The three renderers share a losslessly packed lighting texture. The Vite plugin compresses the baked horizontal deltas across scanlines at build time; the unit test reconstructs every original binary16 channel. After changing Three.js or the environment, run `npm run playwright:install` and `node scripts/bake-thread.mjs` to regenerate it locally. Browsers unable to read it generate the environment at runtime.

## Local preview

Run `npm run build` followed by `npm run preview -- --port 4182` and open [the local site](http://127.0.0.1:4182/). The build includes article URLs and the sitemap. The local review branch does not publish to GitHub Pages by itself.

For the December 14, 2026 review, `main` remains at `5385f0e`. Commit `aba025e` preserves the monochrome gallery before the six-demo sequence. The six demos and tunnel before the new contact scene and music are saved at `6618235`. Rebuild after switching versions.
