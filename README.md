# Release Desk redesign

My redesign of the Release Desk starter for the Neander design engineering assignment. It's built on the starter at `starter-v1`, and that history is kept.

- **Live app:** https://rodan4745.github.io/neanderai-assignment-release-desk/
- **Repo:** https://github.com/RoDAN4745/neanderai-assignment-release-desk

## Problems I spotted

- The overview didn't show what needed the reviewer. It had four equal counts and an unsorted list.
- The status filter was a dropdown, separate from the counts.
- Every row gave owner, area, date, priority and status the same weight, so nothing stood out.
- The detail page put the decision form above the feedback, and it didn't say whose turn it was.
- A decision was a dead end, with no route to the next review.
- The sidebar held a single link.

## What I changed and why

- **The list leads with your work.** "You have 3 releases to review", a review queue ordered by due date, and stat cards that say who each status waits on. The reviewer knows where to start.
- **One way to filter.** Status tabs with counts replace the dropdown, and they combine with search and product areas. The table is grouped by status, in order of attention.
- **Read, then decide.** On the detail page, a status panel says whose turn it is. The context, proposed change and feedback come before the form. Request changes needs a comment, and after a decision you get a link to the next review.
- **Notifications.** The bell opens a scrollable panel of review requests, feedback and your decisions. It's grouped by priority, then newest first.
- **Clearer colour and charts.**
  - One set of status colours, always paired with an icon and a label.
  - A segmented status bar in place of rings that misread.
  - A white, #FF6600 and #1A1A1A palette in Inter.
- **Works from 320px up.** Rows stack, the sidebar becomes a drawer, and the decision buttons stack. Motion is off under reduced-motion settings.

## AI tools

I used the Claude desktop app (Claude Opus 5.5). I set the direction, references, palette and Figma layout, and reviewed each round. Claude wrote most of the code and checked the layouts in a browser.

## Unfinished

- White text on the orange buttons is 2.9:1, below the WCAG AA 4.5:1.
- Tested only in Chromium, from 320 to 1920px. No Safari, Firefox or screen-reader pass.
- No automated tests.
- There's no backend, as the brief asks. Decisions, comments and seen notifications live in localStorage.

## Run it

You need Node.js 22.12 or newer.

```sh
git clone https://github.com/RoDAN4745/neanderai-assignment-release-desk.git
cd neanderai-assignment-release-desk
npm ci
npm run dev
```

Then open http://localhost:5173. `npm run build` makes a production build. Each push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.

## Outside help and references

- Starter code and sample data: Neander.
- Layout: my own Figma design.
- Colour and motion: a Dribbble shot ("Inkwise") and a "Finexy" dashboard shot, for inspiration only. Nothing was copied.
- Font and icons: Inter from Google Fonts. Some icons are adapted from [Lucide](https://lucide.dev) (ISC licence).
- No libraries added beyond the starter's React, TypeScript and Vite.

## Screenshots

| Release list, desktop | Release detail, desktop |
| --- | --- |
| ![Release list on desktop](docs/screenshots/list-desktop.png) | ![Release detail on desktop](docs/screenshots/detail-desktop.png) |

| Release list, phone | Release detail, phone |
| --- | --- |
| <img src="docs/screenshots/list-mobile.png" alt="Release list on a phone" width="300"> | <img src="docs/screenshots/detail-mobile.png" alt="Release detail on a phone" width="300"> |
