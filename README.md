# Captain's Log

Jonathan Murphy's professional portfolio and bookshelf, built with [Astro](https://astro.build) and hosted on GitHub Pages.

**Live site:** https://captainjdawg.github.io/Captains-Log/

Every push to `main` builds and deploys the site (`.github/workflows/deploy-pages.yml`). Pull requests run tests, lint and type-check (`.github/workflows/ci.yml`).

## Where to edit the portfolio

All portfolio text is Markdown in `src/content/`. Placeholders start with `TODO:`.

| Section | File(s) |
| :-- | :-- |
| Profile: name, email, LinkedIn, photo | `src/content/authors/jonathan-murphy.md` |
| 1. About me (homepage) | `src/content/sections/about-me.md` |
| 2. Learn more | `src/content/sections/learn-more.md` |
| 3. What I learned from others | `src/content/sections/learned-from-others.md` + one file per talk in `src/content/talks/` (at least 4) |
| 4. Professional & industry | `src/content/sections/professional-industry.md` |
| 5. Beyond the classroom | `src/content/sections/beyond-the-classroom.md` |
| 6. How I developed this year | `src/content/sections/development.md` + `src/content/activities/` (must include `library-skills` and `assignment-toolkit`) |
| 7. Where am I going next | `src/content/sections/next.md` + `src/content/goals/` (3–5) + `src/content/resources/` (5–10) |
| Projects | `src/content/projects/` (`featured: true` shows a project on the homepage) |
| Declarations | `src/content/sections/declarations.md` |
| CV | `public/cv.pdf` (a download button appears on the homepage once it exists) |
| Book reviews | `src/content/books/` |

Images (photo, evidence, project screenshots) go in `src/assets/`. Every evidence image needs `alt` text. The placeholder files show the format.

### Adding a review, project, talk, activity, goal or resource

```
npm run new
```

Pick what you're adding and answer the questions: use the arrow keys to choose, the space bar to tick tags, and Enter to confirm. It creates a correctly formatted file in the right folder, with today's date filled in. Anything you leave blank becomes a `TODO:` placeholder to write later. It warns you before adding more goals or resources than the brief allows. Press Ctrl+C at any point to cancel without creating anything.

Books can use any tags: tick existing ones or type new ones in `npm run new`, or edit a book's `tags:` line. Each tag becomes a filter chip on the bookshelf, and capitals don't matter (`pirates` and `Pirates` are the same tag). The tags in `SUGGESTED_TAGS` (`src/utils/shelving.ts`) show as chips even before a book uses them. New activity kinds go in `src/utils/contentOptions.ts`.

The build fails with a clear message if a rule from the brief is broken: no LinkedIn link, fewer than 4 talks, goals outside 3–5, resources outside 5–10, or a missing Library Skills / Assignment Toolkit activity.

### GitHub contribution graph

The Projects page shows the same contribution graph as the `CaptainJDawg` GitHub profile (set in `GITHUB_USERNAME`, `src/consts.ts`): commits, pull requests, issues and reviews over the past year, plus private contributions if the profile shows them. It is fetched when the site builds, and the deploy workflow rebuilds every morning so it stays current. GitHub's API needs a token for this; the deploy workflow passes its built-in `GITHUB_TOKEN`. Local builds have no token, so the graph is left out there (nothing breaks). To see it locally, set `GITHUB_TOKEN` to a [personal access token](https://github.com/settings/tokens) with no scopes ticked before `npm run dev`. A fetched copy is cached in `node_modules/.cache/` for 6 hours.

## Commands

Run from the project root (PowerShell or any terminal):

| Command | Action |
| :-- | :-- |
| `npm install` | Install dependencies |
| `npm run dev` | Start the dev server at `localhost:4321/Captains-Log/` (shows each section's word range) |
| `npm run build` | Build the site to `./dist/` |
| `npm run preview` | Preview the build locally |
| `npm run test:unit` | Run unit tests |
| `npm run lint` | Lint the code |
| `npm run check` | Type-check Astro and TypeScript files |
| `npm run portfolio:check` | Word counts per section, leftover placeholders, missing evidence/CV/photo |
| `npm run audit:site` | After `npm run build`: crawl every page for broken links, run an accessibility scan, save screenshots to `audit-screenshots/` |
| `npm run new` | Add a review, project, talk, activity, goal or resource by answering questions |
| `npm run brand:images` | Remake the "JM" favicon and the link-preview card from your name and headline. Run it after changing either, then rebuild |

The first time you run `audit:site` on your own computer, install its browser once:

```powershell
npx playwright install chromium
```

## Before submitting

1. `npm run portfolio:check` reports nothing to fix.
2. `npm run build`, then `npm run audit:site`, reports no problems.
3. Push to `main` and check the live site.
4. Open `/portfolio-print` on the live site, then **Print → Save as PDF** for the Brightspace copy.
5. Submit the live URL via the Microsoft Form.

## Credit

The original theme is based on [Bear Blog](https://github.com/HermanMartinus/bearblog/).
