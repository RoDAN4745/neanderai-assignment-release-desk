# Release Desk: redesign

My redesign of the Release Desk starter for the Neander design engineering assignment. A reviewer checks proposed product releases, reads the feedback, and then approves each one or asks for changes.

- **Live app:** https://rodan4745.github.io/neanderai-assignment-release-desk/
- **Starter:** [neanderhq/neander-design-engineering-assignment](https://github.com/neanderhq/neander-design-engineering-assignment) at `starter-v1`. Its history is kept, and my commits follow it.

## Screenshots

| Release list (desktop, 1440px) | Release detail (desktop, 1440px) |
| --- | --- |
| ![Release list on desktop](docs/screenshots/list-desktop.png) | ![Release detail on desktop](docs/screenshots/detail-desktop.png) |

| Release list (phone, 375px) | Release detail (phone, 375px) |
| --- | --- |
| <img src="docs/screenshots/list-mobile.png" alt="Release list on a phone" width="300"> | <img src="docs/screenshots/detail-mobile.png" alt="Release detail on a phone" width="300"> |

## Problems I spotted in the starter

1. **The overview didn't say what needed me.** "Release overview" showed four equal counts and listed releases in data order, so the three waiting on the reviewer were mixed in with drafts and approved work.
2. **Filtering was split up.** Status lived in a dropdown that wasn't connected to the counts above it, so a count couldn't take you to its releases.
3. **Everything had the same weight.** Owner, area and date sat in identical boxed chips on every row. Priority and status were similar pastel pills, which made it slow to scan for "high priority, waiting on me".
4. **The detail page asked for a decision before the discussion.** The review form sat above the comments, so a reviewer could approve without reading the feedback.
5. **It didn't say whose turn it was.** A "Pending review" badge doesn't tell you that it is waiting on *you*, or what happens after you decide.
6. **A decision was a dead end.** You got a small "Release approved." line, with no route to the next release waiting on you.
7. **Navigation was thin.** The sidebar had a single "Releases" link. On phones it turned into a wrapped strip above the content.

## What I changed, and why

**Overview: lead with the reviewer's work**
- The headline counts what's waiting on you ("You have 3 releases to review"). **Start review** opens the next one due.
- A review queue lists pending releases by review date and marks the next one.
- One stat card per status shows its share of all releases, its date range, its high-priority count and who it waits on ("Waiting on you", "Waiting on owners").
- The table is grouped by status in order of attention: pending, changes requested, draft, approved.
  - Status tabs with counts replace the dropdown, and they combine with search and the product-area filter.
  - A result line appears only when the list is narrowed.
- A readiness gauge shows the share approved, and a status breakdown shows how the nine releases split.
  - I first drew the breakdown as concentric rings. Every ring started at 12 o'clock, so equal shares looked like different lengths.
  - I replaced them with one segmented bar, in the same status colours as the tabs, cards and chips.

**Detail: read, then decide**
- A status panel comes first. It says whose turn it is and what happens next, with owner, reviewer, priority and review date.
- Then the context ("What's changing" and the review focus) and the proposed change, labelled as a static mockup.
- Then the review activity, with the release owner tagged.
- The decision form comes last.
  - A comment is optional to approve and required to request changes. The hint says so before you submit, and the error names the owner.
  - After a decision, a result message links to the next release waiting on you.
- On phones, a bar pinned to the bottom of the screen jumps to the form.

**Notifications**
- The bell opens a scrollable panel built from data the app already has:
  - a review request for each release waiting on you
  - the seeded feedback
  - the decisions you make
- It's grouped by priority (High, Medium, Low). In each group, review requests come first (soonest due), then the newest updates.
- New items keep an orange dot until you've opened the panel, and the bell's dot clears once you've seen them.
- Picking an item opens that release. A footer button shows the releases waiting on you.
- It's a native popover, so Escape, clicking outside and focus return work as expected. On phones it spans the screen.

**Layout, colour and type**
- The sidebar now holds only the product areas and **Reset demo data**. Its status views only repeated the tabs. Below 1024px it becomes a drawer.
- The palette is white, #FF6600 and #1A1A1A, set in Inter.
  - Status has its own colours: amber, red, grey and green.
  - Each status colour always comes with an icon and a label, so colour never carries meaning on its own.
- The layout works from 320px up. On phones:
  - rows stack into a list
  - the readiness figures sit in a row under the gauge
  - the two decision buttons stack
- Motion: cards reveal on scroll, numbers count up, the tab highlight slides, and elements respond on hover. All of it is off under `prefers-reduced-motion`.
- Focus moves to the page heading when you change page, and returns to the row you opened when you come back. Result counts, decisions and the reset are announced through live regions.

## Unfinished and known gaps

- **Button contrast.** White text on the #FF6600 buttons is 2.9:1, under the WCAG AA 4.5:1 for text that size. Near-black text (5.9:1) or a deeper orange would fix it. I kept the brand orange for now.
- **Browsers.** Tested in Chromium (Edge and the Claude app's browser) from 320 to 1920px wide. Not tested in Safari or Firefox. No screen-reader pass beyond checking roles, labels and focus order.
- **Tests.** There are no automated tests.
- **No backend, as the brief asks.** Decisions, comments and which notifications you've seen live in this browser's localStorage. Review requests have no recorded send time in the data, so they're ordered by due date. The team avatars are decorative.

## Run it

You need Node.js 22.12 or newer with npm.

```sh
git clone https://github.com/RoDAN4745/neanderai-assignment-release-desk.git
cd neanderai-assignment-release-desk
npm ci
npm run dev
```

Open the local URL Vite prints. For a production build, run `npm run build` and then `npm run preview`.

**Deploy.** Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). It builds the app with the same scripts and publishes `dist/` to GitHub Pages, so the live app always matches `main`. Hash URLs mean a release link such as `#/releases/RD-101` opens directly on a static host.

## AI tools

- **Claude Code** in the Claude desktop app, model Claude Opus 5.5.
  - I set the design direction, picked the references and palette, made the Figma layout and gave feedback each round.
  - Claude wrote most of the code, ran the builds, and checked the layouts with the in-app browser and headless screenshots.
- The full chat is exported with my submission.

## Outside help and references

- **Starter code and sample data:** Neander.
- **Layout:** my own Figma dashboard design, exported as SVG.
- **Colour and motion:** a Dribbble shot ("Inkwise") and a finance dashboard shot ("Finexy"), as inspiration only. No interface was copied.
- **Palette:** a palette image I chose (white, #FF6600, #1A1A1A).
- **Font:** Inter, from Google Fonts.
- **Icons:** inline SVGs in the style of, and in places adapted from, [Lucide](https://lucide.dev) (ISC licence).
- **Libraries:** none added beyond the starter's React, TypeScript and Vite.
