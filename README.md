# Advent Challenge 2026

Treat yourself with 24 little moments. One day at a time.

A calm advent calendar for  2026. Each day one door opens in a snowy winter village. Behind it you pick one of three tiny challenges (or all!):

- 🧠 **MIND**: a question to think about. There is no right answer.
- 🌬️ **BREATH**: a gentle 30–120 second breathing practice with a visual timer.
- ⚡ **PHYSICS**: a bit of everyday movement with EASY / MEDIUM / HARD levels.

One challenge per day is enough. Progress is saved on your device, and you can make a share card for any day.

There are no accounts, no backend, no database, no leaderboards, no payments and no AI-generated content. The site is plain HTML, CSS and JavaScript, so it can be hosted anywhere as static files (it is set up for GitHub Pages).

---

## Why

Most advent calendars are about getting something. As much as I LOVE chocolate, I wanted to make one giving a self-care and joy doing one small thing each day.
I hope you enjoy it, and let this December be a time of a loving self-care for you and yor friends! Cheers, Elena

## Tech

| | |
|---|---|
| Markup | Semantic HTML5, inline SVG scenery |
| Styles | One CSS file, system font stacks only (`Iowan Old Style` / `Palatino` / Georgia for display, system sans for body) |
| Logic | Vanilla JavaScript (ES2017-safe: no optional chaining, no nullish coalescing, no modules) |
| Build | None. Open the files as they are |
| Dependencies | None |
| External requests | None by default. Analytics is optional |
| Size | ≈117 KB uncompressed (HTML + CSS + JS + data), ≈32 KB gzipped. Analytics adds ≈7 KB |

## Files

```
index.html     page structure, scene SVG, landmarks
style.css      winter night world, doors, dialogs, responsive + reduced-motion rules
app.js         dates, seeded selection, storage, doors, dialogs, timer, share card
data.js        curated content: 40 MIND, 32 BREATH, 32 PHYSICS items + safety texts
analytics.js   optional, isolated analytics module (GoatCounter / Plausible / Umami)
assets/        favicon.svg, og-image.svg
.nojekyll      tells GitHub Pages to serve the files as they are
LICENSE        MIT
```

## Architecture

`app.js` is one IIFE with numbered sections:

1. **Settings & test date**: `TEST_DATE`, year, categories, storage keys
2. **Safe storage**: a `localStorage` wrapper with an in-memory fallback
3. **Dates**: season phase (`before` / `during` / `after`) in the visitor's local time
4. **Deterministic selection**: hash → PRNG → seeded shuffle
5. **State**: seed, completed days, timestamps, choices
6. **Sky**: CSS twinkling stars + a capped canvas snowfall
7. **Doors**: 24 `<button>`s set into the house facade
8. **Progress & status**: progress bar, today row, coming-soon countdown, season-complete card
9. **Dialogs**: stacked modal dialogs with focus trap, Esc to close and focus return
10. **Day view & challenges**: MIND / BREATH (timer) / PHYSICS (segmented level)
11. **Share card**: 1080×1350 canvas, Web Share, PNG download, copy link
12. **Privacy, toast, init**

`data.js` holds only content. `analytics.js` exposes one global, `AdventAnalytics`, and the app only ever calls `AdventAnalytics.track(name, props)` through a try/catch wrapper.

### Date logic

- The season runs **December 1–24, 2026, in the visitor's local time zone**.
- **Before Dec 1**: every door is locked, and a "Coming soon" card counts down to December 1, 00:00 local time.
- **Dec 1–24**: earlier days are open, today glows, and later days are locked. A locked door gives a gentle nudge and a message saying when it opens.
- **From Dec 25**: "You made it through all 24 days." is shown with your progress count. Every door stays open to explore.
- If the page stays open past midnight, it moves to the next day without a reload.

### Deterministic selection

Each device gets a random **seed** on its first visit:

```js
crypto.getRandomValues(new Uint8Array(16))  // falls back to Math.random()
```

The seed is stored as 32 hex characters in `localStorage`.

For each category, the app builds a **seeded shuffle** of that category's library:

```
order = FisherYates( indices, mulberry32( hash(seed + ':' + category) ) )
item(day) = library[ order[day - 1] ]
```

- `hash` is 32-bit FNV-1a with a final avalanche mix. `mulberry32` is a small, fast PRNG.
- The same seed always gives the same item for the same day, so refreshing never changes the content.
- Each library has more than 24 items, and day *n* takes position *n* of the shuffle. So **an item never repeats within the 24 days** for one seed. This was tested across 300 seeds × 3 categories.
- Different devices get different seeds, so they get different calendars.
- Clearing site data creates a new seed, which means a new calendar.

### Content safety

- MIND questions are open and warm, with no clinical or therapy language.
- BREATH practices use gentle pacing. Any pause is 4 seconds or shorter, and there is never rapid breathing. Each one shows: *"Stop if you feel dizzy, uncomfortable or unwell. Breathe normally."*
- PHYSICS exercises need no equipment and use mild progressions. Each one shows: *"Choose the level that feels right for you today."* and *"Stop if you feel pain or feel unwell."*

## localStorage keys

| Key | Value |
|---|---|
| `advent2026.seed` | 32 hex characters, the per-device random seed |
| `advent2026.completedDays` | JSON array of completed day numbers, e.g. `[1,2,5,8]` |
| `advent2026.completedAt` | JSON object `{ "8": "<ISO timestamp>" }` |
| `advent2026.choices` | JSON object `{ "8": "BREATH" }`, the category chosen per day |
| `advent2026.levels` | JSON object `{ "8": "medium" }`, the PHYSICS level picked |
| `advent2026.lastVisit` | `YYYY-MM-DD`, used only to send an anonymous `return_visit` event once per day |
| `advent2026.analyticsOptOut` | `"1"` if the visitor turned analytics off |

All storage access is wrapped in try/catch. If `localStorage` is blocked or full (private mode, strict settings), the app keeps working in memory and shows a small note: *"Your progress can't be saved in this browser, so it will reset when you leave."*

## Accessibility

- Semantic landmarks: `header`, `main`, `footer`, labelled sections, and a skip link.
- Every door is a real `<button>` with a label such as **"December 8, today, available"**, **"December 3, completed"** or **"December 12, locked"**. Locked doors use `aria-disabled` and stay focusable, so they are announced. Today's door has `aria-current="date"`.
- The doors are scattered across the facade like a traditional advent calendar, but the DOM order is 1→24, so keyboard and screen reader order makes sense.
- Dialogs use `role="dialog"` and `aria-modal`, trap focus, close on Esc, the × button or an outside click, and return focus to the element that opened them. Content behind a dialog is `aria-hidden`.
- Focus rings are visible (`:focus-visible`, with a fallback). Colour contrast meets AA. Touch targets are at least 44 px.
- The PHYSICS level picker is a `radiogroup` that works with the arrow keys. The breathing readout is an `aria-live` region.
- **`prefers-reduced-motion`**: no snowfall, no door swing, no pulsing, and the breathing timer shows text steps (INHALE / EXHALE + countdown) with a still circle.

## Analytics & privacy

Analytics is **off by default**. With no provider configured, `track()` does nothing and the page makes no external requests.

### Default provider: GoatCounter

[GoatCounter](https://www.goatcounter.com) is open source and cookieless, and it stores no personal data. It still reports visitors, referrers, countries, screen sizes and custom events.

To enable it, create a free site (e.g. `myadvent`), then set the code in `analytics.js`:

```js
goatcounterCode: 'myadvent'
```

Or set it without editing the module, by adding this before `analytics.js` in `index.html`:

```html
<script>window.ADVENT_ANALYTICS_CONFIG = { goatcounterCode: 'myadvent' };</script>
```

GoatCounter counts page views automatically. Custom events are sent as event paths such as `day_opened/day-8`.

### Events

| Event | Props |
|---|---|
| `day_opened` | `day` |
| `category_selected` | `day`, `category` |
| `challenge_completed` | `day`, `category` |
| `share_clicked` | `day`, `method` (`share` / `copy` / `header`) |
| `share_downloaded` | `day` |
| `return_visit` | none (sent once per calendar day when an earlier visit exists) |

Visitors, countries and referrers come from the provider's page-view tracking. Answers, seeds and choices are **never** sent.

### Swapping providers

**Plausible**

```js
provider: 'plausible',
plausibleDomain: 'yourname.github.io',
plausibleSrc: 'https://plausible.io/js/script.manual.js'  // or your self-hosted URL
```

**Umami**

```js
provider: 'umami',
umamiWebsiteId: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
umamiSrc: 'https://cloud.umami.is/script.js'  // or your self-hosted URL
```

To add another provider, add an adapter with `load(done)` and `send(name, props)` to the `providers` object in `analytics.js`.

### Safeguards

- Nothing loads or sends when the browser sends **Do Not Track** or **Global Privacy Control**.
- The footer has a **Privacy** dialog that explains what is stored and has an opt-out switch. The opt-out is saved locally.
- Every provider call is wrapped in try/catch. A blocked script, an offline visitor or a provider that throws never affects the app (this is covered by the tests).
- There is no consent banner by default, because the suggested providers are cookieless and collect no personal data.

> **Operator note (Germany / EU):** You are responsible for checking the legal requirements where you operate, including GDPR, TTDSG/TDDDG and the imprint duty (Impressum). That includes whether your chosen setup needs consent and what your privacy policy must say. If you change the provider or its settings, check again.

## Run locally

```bash
cd advent-challenge-2026
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly from disk also works. The share card then leaves out the site URL, because there is no public link.

## Test dates

Add `?date=YYYY-MM-DD` to the URL to pretend it is a different day. The real clock keeps ticking, so countdowns still move.

```
http://localhost:8000/?date=2026-11-28   # coming soon + countdown
http://localhost:8000/?date=2026-12-01   # first door
http://localhost:8000/?date=2026-12-08   # mid-season
http://localhost:8000/?date=2026-12-24   # last door
http://localhost:8000/?date=2026-12-26   # season complete
```

You can also pin a date in code with `var TEST_DATE = '2026-12-08';` at the top of `app.js`. The URL parameter takes priority. There is no visible developer UI.

To start over, use **Privacy → Reset my progress**, or clear the site data in your browser (which also creates a new seed).

## Deploy to GitHub Pages

1. Create a new repository, e.g. `advent-challenge-2026`, and push these files to the `main` branch, with `index.html` at the root.
2. On GitHub go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Source: Deploy from a branch**, then **Branch: `main`**, folder **`/ (root)`**, and save.
4. After a minute the site is live at `https://<user>.github.io/advent-challenge-2026/`.
5. Optional: set up analytics as described above, and add a custom domain under **Settings → Pages**.

`.nojekyll` makes Pages serve the files as they are. All paths are relative, so the site also works from a sub-path.

### Social preview

`assets/og-image.svg` is included as a lightweight source image. Many social platforms (Facebook, X, LinkedIn, iMessage) **don't render SVG previews**. For rich link previews, export a 1200×630 PNG (you can use the in-app **Download PNG** card as a starting point), save it as `assets/og-image.png`, and point `og:image` to its **absolute** URL.

## Browser support

The app is written for current evergreen browsers and older phones (target: iOS 12+ Safari, Android 7+ Chrome). It has been tested automatically in Chromium, not yet on real old devices. It falls back gracefully when these are missing:

- `localStorage`: progress is kept in memory and a note is shown
- `crypto.getRandomValues`: `Math.random` is used for the seed
- Web Share / file sharing: the link is shared as text, or copied
- Clipboard API: `execCommand('copy')`, or the link is shown on screen
- `canvas.toBlob` / `download`: a data URL is used, or the card opens in a new tab
- `requestAnimationFrame` / canvas: no snowfall
- `backdrop-filter`: solid translucent panels

## License

MIT. See [LICENSE](LICENSE).
