# My Portfolio

A point-and-click pixel-art portfolio built with Next.js App Router, React, and TypeScript.

## Run locally

Use Node.js 24 and npm. Run `npm ci` to install the locked dependencies, then `npm run dev` and open http://localhost:3000.

## Architecture

| Location | Responsibility |
| --- | --- |
| `src/app/layout.tsx` | Document language, metadata, favicon and global styles |
| `src/app/page.tsx` | Prerendered home route |
| `src/components/Portfolio.tsx` | Interactive room, section buttons and native dialog |
| `src/components/Puppy.tsx` | Puppy sprite, timed poses, announcements and reduced-motion behavior |
| `src/data/sections.json` | Editable portfolio copy and room coordinates |
| `src/data/sections.ts` | TypeScript contract checked against the imported JSON |
| `src/styles/` | Fonts, color tokens, layout, animation and responsive styles |
| `public/assets/` | Illustrations, sprites, icons and licensed fonts served under /assets/ |
| `docs/mockups/` | Desktop and mobile design references |

The home route renders the portfolio?s initial HTML at build time. React handles navigation and animation in the browser. The section records supply the room hotspots and mobile shortcuts from one source.

## Share a section

Open a section and copy the address to share it directly. For example, `/#projects` opens Projects. The browser’s Back and Forward buttons retrace the room and section panels.

## Room weather

The room uses [Open-Meteo](https://open-meteo.com/) weather data for Manila to animate clouds and rain. It checks for new conditions every 15 minutes while the page is visible.

## Build and serve

Run `npm run typecheck` for a standalone type check. Run `npm run build` followed by `npm start` to serve the production build.
