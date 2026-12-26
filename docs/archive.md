# Archive

History of what was built, decided and checked (moved here from ROADMAP.md on 2026-11-18). **Not read at session start.** Every handoff appends to it, so it stays complete: see "Handoff rules" in CLAUDE.md. The living plan is `docs/handoff.md`.

(The old text below says "read CLAUDE.md and ROADMAP.md" and "one step = one session": that was the workflow until 2026-11-18. Now a session reads CLAUDE.md and `docs/handoff.md` only.)

Written 2026-11-15 after a review of everything built so far. One step = one new Claude session.
To start a step, open a fresh session and say: **"Pull, read CLAUDE.md and ROADMAP.md, then do Step N."**
When a step is finished, tick it here and note anything left untested.

## How to run the work

- **One step per session.** This file and CLAUDE.md carry the context, so a new session costs far less than one very long chat.
- **Which model.** Use the strongest model (Fable) where a mistake is costly and hard to see: saved data, sync, security rules, caching. Use Sonnet where the result is visible on screen and easy to check: layout, styling, simple features. Haiku only for one-line edits.
- **Several agents at once.** Only Steps 1 and 2 can run side by side, and only after Step 0 has split the code into files. Each needs its own worktree and its own local port. Everything else touches the same code and data format, so it runs in order.
- **Second opinion.** After each step, run `/code-review` on the change before pushing. It is cheap and catches what the builder missed.
- **Order.** 0, then 1 and 2 (together or either order), then 3, then 4. Step 4 uses the budgets and comparisons from Step 3.

## Review findings (2026-11-15)

Working well: per-card rules, accounts, per-account privacy (32 rule checks), live two-device sync, local emulator for testing, sign-ups gated by invite code.

Problems found, most important first. All are fixed in Step 0 unless marked otherwise.

1. **Identical purchases are dropped on import.** `add()` treats same date + description + amount + card as a duplicate, even inside one file. Two identical coffees on the same day count once, so totals come out too low.
2. **The importer has never been tried on a real statement file.** Header detection is guesswork for Israeli issuers: the description pattern has `בית עסק` but files say `בית העסק`, and when a file has both "transaction amount" and "charged amount" columns the first one wins, which may be the foreign-currency figure. Needs real files from the user's cards (kept out of the repo).
3. **There is no backup of account data.** The Backup button is hidden when signed in, and the free Firebase plan keeps no history. A sync bug or an accidental "Delete all data" after the 8-second undo is permanent. Bring back a "Download my data" file and a restore.
4. **No automated tests of the app itself.** Every change is re-checked by hand in the browser, which is slow and misses regressions. Node is installed now, so a small Playwright suite against the emulator can cover sign-up, import, totals, sync and delete.
5. **Refunds and credits are ignored on import** (negative rows are thrown away), so a returned purchase still counts in full. (Refunds fixed in Step 0; income is Step 3.)
6. **Security rules are published by pasting into the console.** The repo and the live rules can drift apart. Use `firebase deploy --only firestore:rules` (the user runs `firebase login` once).
7. **The web API key is unrestricted.** Not a secret, but it should be limited to the site's addresses in Google Cloud console (user step, 2 minutes).
8. **Excel library is an old version** (SheetJS 0.18.5 from cdnjs, with known security advisories for malicious files). Low risk since only the user's own bank files are opened, but the maintained build should be used.
9. **Hebrew text sits in left-to-right fields.** Description inputs need `dir="auto"`. (Step 2.)
10. **Phone layout:** the expenses table is fixed at 860px wide and there are no small-screen styles at all. (Step 2.)
11. **One 541-line file with very long lines.** It still works, but every session must load all of it, and two agents cannot edit it at once. Split into `style.css`, `app.js`, `cloud.js` before adding more.
12. **Same month edited on two devices while one is offline:** the later save replaces the earlier one for that whole month. Acceptable for one person per account; documented, not fixed.
13. Small: "+ Add purchase" leaves a 0-amount row if abandoned; unused `recSeeded` field; no `.gitattributes` (line-ending warnings on every commit); CLAUDE.md is long, move backend detail to `docs/backend.md`.

Still untested from earlier work: offline use, password-reset email, category drag, undo, delete-then-recreate an account, deleting an account while another device is signed in.

---

## Step 0: Safety net and fixes

- [x] Done 2026-11-15. The user restricted the API key the same day.
- **Result:** `npm test` runs 14 browser tests (import cases in local mode; sign-up, sync, privacy, delete, download/restore on the emulator). Code split into `index.html`, `style.css`, `app.js`, `cloud.js`. Both real statements (Isracard, Max with two sheets) import with totals equal to the statement. Also done beyond the list: installments dated in their own month and labelled `3/5`, Max's category column used for unknown merchants, card name suggested from the file, picking the same file twice now works.
- **Not checked:** a real statement that contains a refund (none in the two files; negative charged amount is assumed), old `.xls` files, the Account panel's new buttons by eye (covered by a test only).
- **Model:** Fable. It changes how purchases are stored and moves all the code.
- **Why first:** every later step is safer and cheaper once tests exist and the files are split.
- **Do, in this order:**
  1. Playwright smoke tests against the emulator (`tests/`, run with one command): sign up with invite, import sample, totals match, second browser context sees the same data, second account sees none, delete all + reload, delete account. Keep the 32 rule checks.
  2. Split `index.html` into `index.html` + `style.css` + `app.js` + `cloud.js` with no behaviour change. Tests must pass before and after.
  3. Fix import duplicates: keep repeats inside one file; when re-importing, skip only as many copies as are already saved.
  4. Import refunds as negative amounts that reduce totals (ask the user first if their statements show refunds differently).
  5. "Download my data" (one JSON file) and "Restore from file" in the Account panel.
  6. Switch to the maintained SheetJS build; add `.gitattributes`; remove dead fields; move backend detail from CLAUDE.md to `docs/backend.md`.
  7. Make the local server port configurable so two sessions can test at once.
- **User's part (all done):** restricted the API key (Google Cloud console, Credentials, the browser key, HTTP referrers). Also done: `firebase login` and `npm run deploy:rules` (worked 2026-11-15 on the PC; in PowerShell use `npm.cmd` if scripts are blocked); send 1 to 3 real statement files (they stay local, never committed) so the importer can be tested and fixed on them; run `firebase login` once; restrict the API key (Google Cloud console, Credentials, the browser key, HTTP referrers: `jacomo57.github.io/*` and `localhost`).
- **Done when:** tests pass with one command, real statements import with correct totals, the live site works, and rules deploy from the command line.

## Step 1: Installable app (PWA)

- [x] Done 2026-11-15. The user installed it and reported that it looks good.
- **Result:** `manifest.webmanifest`, icons, `sw.js`, an "Update available, Reload" notice, 4 new tests (18 in all). Chosen beyond the list, and why: a version stamp (`tools/stamp.mjs`, runs by itself before `npm test`) names the CSS and JS files per version, so a new page never runs with old code; the saved files are also refreshed in the background, so a forgotten stamp fixes itself on the second load; the page falls back to the saved copy after 4 seconds on a bad connection; on localhost the service worker is off unless the address has `?sw=1`, so edits always show while developing.
- **Not checked:** installing on a real phone or from Chrome's install button (the tests check the files a browser needs for it), the 4-second fallback, iPhone behaviour.
- **Model:** Fable for the service worker (a caching mistake leaves phones stuck on an old version); the manifest and icons are simple.
- **Can run alongside Step 2** in a separate worktree.
- **Do:** `manifest.webmanifest`, icons (192, 512, maskable, Apple touch), theme colours for light and dark, `sw.js`.
- **Rules for the service worker:** `index.html` is shown from the saved copy at once (changed 2026-11-18 for speed; a new deploy shows as the Reload notice); cache-first with a version name for CSS, JS, fonts and the Firebase SDK; never cache Firebase API calls; a small "Update available, reload" notice when a new version is waiting; all paths relative to `/Spending-Management/`.
- **Test:** install from Chrome on the PC; open with the network off and see cached data; edit offline, reconnect, confirm it syncs; deploy a change and confirm the installed app picks it up. This also closes the old "offline use untested" gap.
- **User's part:** install on their phone (Android: Chrome menu, Add to Home screen. iPhone: Safari, Share, Add to Home Screen) and report how it looks.
- **Done when:** installed on PC and phone, opens offline, updates itself after a deploy.

## Step 2: Phone-friendly layout

- [x] Done 2026-11-16. Checked in the browser pane at 375px and 768px, light and dark, Hebrew and long text; not yet on a real phone.
- **Model:** Sonnet. Visible work, easy to verify in the browser at phone width.
- **Can run alongside Step 1** in a separate worktree.
- **Do:** under about 640px turn each expense row into a compact card (description and amount on top, date, category and card below, tap to edit); tools row that wraps or scrolls; category rows that fit; touch targets at least 44px; inputs at 16px so iPhones do not zoom; `dir="auto"` on description and merchant fields; safe-area padding; sign-in and Account panels at full width.
- **Test:** browser pane at 375px and 768px, light and dark, with Hebrew and long descriptions; no sideways scrolling anywhere.
- **Done when:** every screen is usable one-handed at 375px and the desktop layout is unchanged.

## Who does what in Steps 3 to 5 (decided 2026-11-16)

The rule: Fable for anything that changes what is saved, how it syncs, how the numbers are defined, sign-in or caching. Sonnet for anything whose result is visible on screen and reads the data without changing its shape.

| Part | Model | State |
|---|---|---|
| 3.0 Income and paybacks | Fable | Done 2026-11-16 |
| 3.2 Budgets | Fable | Done 2026-11-16 |
| 5: re-import after editing a purchase | Fable | Done 2026-11-16 |
| 3.1 Search | Sonnet | Done 2026-11-16 |
| 3.3 Month over month | Sonnet | Done 2026-11-16 |
| 3 extras: learned merchants list, yearly view, notes | Sonnet | Done 2026-11-16 |
| 3 extra: note per purchase | Sonnet, with the recipe below | Done (the note box; `#tags` build on it) |
| 4 Reports (all three) and Export to Excel | Sonnet | Done (Report panel, Export to Excel) |
| 5: budget alerts, "Partner owes" view, Hebrew interface | Sonnet | Later |
| 5: split a purchase across categories, tags | Fable (changes `calc()` and the saved rows) | Done 2026-11-16 (`t.split`, `parts()`; tags are #words in the note) |
| 5: sign in with Google or a passkey | Fable, plus console steps by the user | Dropped by the user 2026-11-16 |
| 5: Caspion bank downloads | Fable, needs an always-on machine | Dropped by the user 2026-11-16 |
| 5: month start day, pace and forecast, fixed charges and what is still to come | Fable (new `S.mstart`, `fixedSet()`) | Done 2026-11-16 (price-change flags left out on purpose) |
| 5: Quick add (removed 2026-11-18, the MacroDroid macros replace it); bars by amount or budget; phone inbox (add without opening the app) and matching with the statement | Fable (rules, `cloud.js`, import) | Done 2026-11-16; MacroDroid macros still to do |
| 5: icons for the categories, with a picker | Fable (new saved map `S.icon`) | Done 2026-11-16 |
| 5: `dev` branch, GitHub Issues, short CLAUDE.md | Any model; the user decides | Later |

## Step 3: Income, budgets, search, comparisons

- [x] 3.0 Income and paybacks (Fable, 2026-11-16)
- [x] 3.2 Budgets (Fable, 2026-11-16)
- [x] 3.1 Search (Sonnet, 2026-11-16): box in the filter row, every word must match description, category, card or amount; "N found, ₪X" line; 1 new test (28 in all). Checked at desktop and 375px; not checked in dark mode or on a real phone.
- [x] Step 4 Reports, part (Sonnet, 2026-11-16): Report button with a monthly/yearly/all-time report (totals, vs budget and last month, income, categories, cards, top 10 merchants, 5 largest, recurring bills, full list; options list on/off and ignored on/off), Print / Save as PDF through the browser, Export to Excel (counted amount is 0 for ignored rows); 1 new test (31 in all). Also built (2026-11-16): Selected expenses (what the filters and search show) and Trend (last 6 or 12 months) report types; 2 tests more (32 in all). Code review fixed dark-mode printing; two small edge cases left (export after the chosen month vanishes; entry count includes income). Checked on screen at desktop and 375px; NOT checked: the real print preview or Save as PDF (A4 page breaks, repeated header), a 150+ row month, dark mode.
- [x] Extras (Sonnet, 2026-11-16): Merchants panel, "All of YEAR" in the month picker (budgets hidden), a note per purchase (`t.note`, searchable); 1 new test (30 in all). Checked at desktop and 375px in light mode; not checked in dark mode, with a long note, or on a real phone.
- [x] 3.3 Month over month (Sonnet, 2026-11-16): Compare button in the Categories header, two month pickers, per-category change (neutral arrows), total and In rows, 12-month trend strip (tap picks the month); 1 new test (29 in all). Checked at desktop and 375px in dark mode; not checked in light mode at 375px or on a real phone.

**What was built (3.0, 3.2 and the re-import fix):**
- An income row is a normal row with `inc:1` and a positive amount, in the same month documents. No category = plain income (counts toward "In"). With a category = a payback: it lowers that category and "Spent" in full and is not part of "In". Card rules never apply to income.
- "+ Add income" next to "+ Add purchase"; Recurring has a Bill / Income choice; a bank-style file now keeps its positive rows as income.
- The summary shows Spent, and In and Left over when the view has income.
- Budget panel: one budget for all spending and one per category (`S.budget = {total, cats}`), saved with the settings. With one month picked and no card filter: "X left of Y" under Spent, a pace note in the current month, and each budgeted category's bar fills against its budget (amber from 80%, red when over). Budgets follow a renamed category and come back with Undo after deleting one.
- An edited purchase remembers how it looked when imported (`src`), so importing the same file again no longer adds it back.
- `calc(rows)` in `app.js` is the single definition of the numbers.
- Payslip (asked 2026-11-16): a payslip PDF or its pasted text is read for the net pay ("נטו לתשלום") only, and added as one income row "Salary MM/YYYY" after the user checks the date. A picture of the slip (JPEG, PNG, screenshot) is read by text recognition inside the browser; the user's real payslip screenshot was read correctly. Not checked: a real payslip PDF (only one the test makes), a phone photo of a paper slip. A password-locked PDF only gets a message.
- **Tests:** 9 new ones (27 in all), including income and a budget reaching a second device and surviving sign-out.
- **Not checked:** a real bank export (only a made-up one; note that a bank file also lists the monthly card bill, which would count twice next to the card's own statement, so tick Ignore on those rows), a real phone, the pace note on other days of the month (checked on one day only).
- **Known rough edge:** a category whose own colour is red or amber can look like a budget warning. The red amount text is the real over-budget sign.

## Gameplan for Sonnet (Steps 3.1, 3.3, extras, Step 4)

Start each session with: **"Pull, read CLAUDE.md and ROADMAP.md, then do part N of the Sonnet gameplan."** One part per session, one commit per part.

**Rules for every part**
1. All numbers come from `calc(rows)` (returns `{spent, inc, back, by, per}`, skips ignored rows) and `v(t)` (what one row adds to Spent). Never add amounts up any other way, and never use `t.amt` directly for a total: income rows and card rules would be wrong.
2. Do not change: `cloud.js`, `firestore.rules`, `sw.js`, `tools/stamp.mjs`, and in `app.js` the functions `v`, `calc`, `bud`, `rid`, `add`, `parse`, `table`, `clean`, `recGen`, `save`, `slip`, `pdfItems`, `imgItems`. If a part seems to need that, stop and leave it for a Fable session.
3. Do not save anything new in `S` except where a part below says so. What the user is looking at (search text, chosen months, report options) lives in plain variables like `cardF` and `cat`, and is forgotten on reload.
4. Everything that reaches the page as HTML goes through `esc()`. Text fields get `dir="auto"`.
5. Each part adds at least one test to `tests/run.mjs` (the `local()` group, opened with `?local=1`; helpers `paste`, `total`, `text`, `setField`, `rows`, `eq`). Use dates built from `today` when the test picks a month.
6. Finish as CLAUDE.md says: `npm test` with `failures: 0`, `/code-review` on the change, browser pane at desktop width and at 375px in light and dark, update the spec comment in `index.html`, tick the part here, commit, push, check the live site.
7. Keep it uncluttered: nothing new on screen until the user asks for it (a button or a panel), and no new text longer than one line.

**Part 1: Search (3.1)**
- One box in the filter row (`.flt` in `index.html`), after the card filter: `<input id="q" type="search" dir="auto" placeholder="Search">`.
- A variable `q`. In `render()` the list is built from `base` (month and card filters) and then the category filter; add the search there: every word typed must appear in the row's description, category, card or amount (lower-cased; amount as typed, so "45" finds 45 and 450.9).
- Listen on `input` (not `change`) and re-render. `render()` already puts the focus back for known fields: add `q` to `fsel()` so typing is not interrupted, and keep the cursor at the end.
- When `q` is not empty show one line above the table: "N found, ₪X" where X is `calc(found).spent`. The summary and category bars keep showing the month, not the search.
- Test: import four rows, type a word, check the row count and the found line; clear it and all rows return.

**Part 2: Month over month (3.3)**
- A "Compare" button in the Categories header opens a section under the bars (a variable, not saved). Two month pickers: default the month picked above (or the newest) against the one before it.
- For each category: both amounts from `calc(rows of month).by`, and the change in money and in percent. Sort by biggest change. A last row for the total (`.spent`), and one for In when either month has income.
- Trend strip: total `spent` for the last 12 months that have data, as simple bars made the same way as the category bars (no chart library). Tapping a bar picks that month.
- A rise in spending is not an error: use the neutral text colour with an arrow, not red.
- Test: rows in two months, open Compare, check one category's two amounts and its change.

**Part 3: Extras**
- Learned merchants: a panel listing `S.rules` (merchant key and its category) with a category picker and a delete button per line. Changing one updates `S.rules[key]` and every purchase where `key(t.desc)` matches and `!t.inc`, exactly as the category picker in the table does today. This writes only fields that already exist, so it is allowed.
- Yearly view: an "All of 2026" entry per year in the month picker (value like `2026`); the existing `t.date.startsWith(m)` filter then works as it is. Budgets stay hidden for a year (they are monthly): check that `bOn` is false for it.
- Note per purchase (the one new saved field, already agreed): `t.note`, a string. Add `if(t.note!=null)t.note=String(t.note).slice(0,500)` to `clean()` next to the `src` line (the single allowed edit there), an input in the row with `data-tid` and `data-f="note"`, and let the existing change handler save it. In that handler the line that sets `x.src` must not run for notes: change its test to `f!="card"&&f!="note"`. Include notes in search.

**Part 4: Reports (Step 4)**
- Follow the spec in Step 4 below. A "Report" button opens a report view built from the current data; printing uses `@media print` in `style.css` (hide the nav, panels, filters and buttons; A4 margins; `thead{display:table-header-group}` so the header repeats; `tr{break-inside:avoid}`). No PDF library.
- The report is plain text and tables (no inputs), so Hebrew prints correctly: give description cells `dir="auto"`.
- Monthly report numbers: `calc()` for the month and for the month before; budget from `S.budget`; top merchants grouped by `key(t.desc)` and summed with `v(t)`; largest purchases sorted by `v(t)`, income rows left out; income listed in its own short table.
- Export to Excel: load the library with the existing `loadXlsx()`, then `XLSX.utils.json_to_sheet` and `XLSX.writeFile`. Columns: date, description, category, card, amount, counted amount (`v(t)`), type (purchase, refund, income, payback), ignored.
- The service worker saves the files listed in `sw.js`; a new file (for example a separate report script) would have to be added there, which rule 2 forbids. Keep the report code inside `app.js` and `style.css`.
- Test: open the report for a month and check the total, one category line and the row count; check the Excel export produces a download.

**When to stop and hand back to Fable:** a saved field other than `t.note` is needed; totals in a test disagree with `calc()`; anything about sign-in, sync, offline or "Update available" misbehaves; a change is needed in a file or function from rule 2.

## Step 4: Reports

- [ ] Done
- **Model:** Sonnet with this spec and Part 4 of the gameplan above; Fable if the look of the report matters a lot.
- **Approach:** a print-ready report page inside the app plus the browser's own "Save as PDF" (and Share on phones). No PDF library: they handle Hebrew and right-to-left text badly, and print styles do it correctly for free. Add "Export to Excel" for the raw rows using the Excel library already loaded.
- **Report types:**
  1. **Monthly report:** total, against budget, against last month; income and left over; spending by category (bars and table); by card with its counting rule; top 10 merchants; 5 largest purchases; recurring bills; then the full list of expenses.
  2. **Selected expenses:** whatever the current filters and search show, with totals. Good for one card, one category or a date range.
  3. **Trend report:** last 6 or 12 months, total per month and per category, biggest changes.
- **Options on the report screen:** month or range, include or hide the full expense list, include ignored purchases or not.
- **Test:** print preview at A4, Hebrew descriptions, a month with 150+ rows (page breaks, repeated table header), phone share sheet.
- **Done when:** a monthly report saves as a clean PDF on PC and phone.

## Step 5: Ideas for later

App (model for each is in the table above):
- [x] Re-importing after editing a purchase's description or amount added it again. Fixed 2026-11-16.
- [x] Budget alerts (2026-11-18): a line under the budget line lists categories at 80%+ and over 100%.
- "Partner owes" view for a joint card: what each side paid against their share.
- Hebrew interface option.

Workload:
- [x] CLAUDE.md shortened 2026-11-18; details live in `docs/app.md`, `docs/backend.md`, `docs/phone.md`.
- [x] Bugs and ideas are GitHub Issues (set up 2026-11-18).
- [x] `dev` branch (2026-11-18): work and push on `dev`, fast-forward `main` after tests and review pass.
- Ask for a short status once per step rather than checking in mid-task.

## Next: cosmetic and flow redesign (agreed 2026-11-18, nothing built yet)

Goal: no new features. The app is opened rarely, mostly on the phone, for a quick look; the PC is for development and a monthly look on a big screen. Hebrew interface and "Partner owes" stay parked (Hebrew: keep it possible, so use start/end instead of left/right in new CSS). Baseline checked 2026-11-18: 49 tests pass, dark mode at 375px and a 165-row report fine; real print preview and real phone not checked.

- **Wait for inspiration first.** Claude collects example screenshots (web, Reddit); the user picks a look before any design change. Every change stays revertable: small commits on `dev`, one screen per step, each with `npm test`, `/code-review` and a live-site check.
- **Main screen at a glance:** spent this month, budget left and pace, then the top 4 categories. The user can choose which categories show or their order, because rent is always the biggest and not interesting (a new saved setting: ask Fable-level care, it changes saved data).
- **One "More" menu** replaces the button row, ordered by use: Import, Cards, Recurring, Budget, Report, Merchants, Account. Only "+ Add purchase" stays visible.
- **Expenses list** shows the latest 5 with "Show all".
- **Look decided 2026-11-18: "Copilot blue"** (palette in `docs/redesign-handoff.md`).
- **Light/dark switch: Auto (follows the phone or PC setting, default) / Light / Dark**, saved per device (localStorage, not in `S`), applied before first paint.
- **Three sessions, in order** (full detail in `docs/redesign-handoff.md`):
  - [x] 1. Sonnet: theme, Auto/Light/Dark switch, hero card, "More" menu, latest-5 list. Visual only. Done 2026-11-18, 50 tests. Checked in the browser pane at 375px (light, dark) and desktop. Not checked: a real phone, the real live site (see commit), Light/Dark chosen against the device setting may flash for a moment on load (theme is set from app.js, not the head, to keep sw.js untouched), the manifest colour stays fixed. Categories were left as they are (part 2).
  - [ ] 2. Opus: choose which categories show and their order (new saved setting, so sync, Undo, tests, rules check).
  - [ ] 3. Sonnet: phone and dark-mode polish of every panel, report in the new look, docs and spec comment.

## Audit follow-ups (done 2026-11-16, Fable)

Done, one commit each: recurring bills use the local date (test at 00:30 Israel time); old `kind`/`S.half`/`recSeeded` migrations removed; one `uid()` helper; prototype-safe maps (`bare()`, `fixMaps()`, `own()` in `app.js`; a merchant, card or category may be called `constructor`); Firestore rules allow only `data/settings` and `months/{YYYY-MM or none}` as `{v:1,json}` under 900,000 characters (45 rule checks, deployed); Firebase SDK served from `vendor/firebase/` and a Content Security Policy in `index.html`.

Still open, needs the user (this one step):

1. **Publish only the app.** Workflow written 2026-11-16 (`.github/workflows/pages.yml`: copies `index.html`, `style.css`, `app.js`, `cloud.js`, `sw.js`, `manifest.webmanifest`, `icons/`, `vendor/` to the Pages artifact, so `tests/`, `.claude/`, `docs/`, `ROADMAP.md` and `CLAUDE.md` are no longer served). It only takes effect once the user switches Settings, Pages, Source to "GitHub Actions"; after that confirm the live site and that `/ROADMAP.md` is gone (404).
2. Done 2026-11-16: the keyword lists of "Bills & home" and "House stuff" are now extra keyword groups of "Rent & payments" and "Shopping" in `CATS` (kept in their old place in the order, so `guess()` gives the same answers: 97,360 old-against-new checks, no differences); `NODEF` and `FB` are gone.

The user confirmed on 2026-11-16 that the live site signs in and saves under the policy.

## 2026-11-18: redesign part 1 (Sonnet), recurring button, handoff files

- Redesign part 1 done: Copilot-blue palette (light and dark), Auto/Light/Dark switch in the More menu (localStorage `spend-theme`, per device), summary card with a progress bar toward the budget (green, amber from 80%, red when over), one More menu (Import, Cards, Recurring, Budget, Report, Merchants, Account, Theme, Delete all data) with only + Add purchase visible, expenses list shows the latest 5 with Show all. 50 tests. Checked at 375px light and dark and at desktop. Not checked: a real phone; a brief flash on load if Light/Dark is chosen against the device setting (theme is applied from app.js, not the head, to keep sw.js untouched); an edited row can drop out of the latest 5 if its date or amount moves it.
- Review found 5 points: fixed the list staying expanded after adding a purchase, a redundant CSS rule and the manifest colours; skipped the other two (above).
- ROADMAP.md was split: history is this file, the plan is `docs/handoff.md` (renamed from redesign-handoff.md). Session start now reads CLAUDE.md and the handoff only.
- Recurring (same day): the add form is now behind a "+ Add recurring" button (Cancel and Add close it). Looked into "no recurring bills in November with day 1": adding a bill in November creates its 1 November row at once (checked in the browser), so the gap is not creation. The only hole found: bills were generated only when the app loads, so an app left open across the 1st missed the new month. Fixed: bills are also generated when the app returns to the front on a later day. Could not see the user's real data, so the exact cause there is unconfirmed (other possibilities: a month start day other than 1 in the Budget panel, or a generated row that was deleted, which is never re-added). 51 tests (1 new).

## 2026-11-18: redesign part 2 (Opus), main-screen categories

- The main screen now lists only a few categories: the 4 biggest of the period by default, or the ones the user picked (`S.catPick`, an array of names in the settings document, so it syncs to other devices with no rules change; `clean()` drops a bad value from a restore file). They follow the existing order buttons (By size / My order, drag in the edit view). "Other" can be picked too.
- "All categories (N) · Edit" opens every row with the old editing controls (rename, icon, drag, delete) plus a ☆ per row to show or hide it on the main screen; "+ Add category" and "Back to the 4 biggest" show only there. The first ☆ tap starts the pick from the current top 4. Every ☆ tap and the reset can be undone. A rename keeps the pick; a deleted category simply stops showing (its name stays in the pick, so Undo restores everything).
- Decisions: a pick is explicit (hiding rent leaves 3 until another is starred, so the list never changes by itself); editing moved out of the main screen to keep the quick look clean; `calc()`/`v()` untouched.
- Checked: 52 tests (1 new; 4 older tests now open the edit view first), browser at desktop and 375px. Not checked: sync of the pick between two real devices (it rides in the settings JSON like `catSort`), dark mode of the new rows (they use the theme variables), a real phone.
- Code review (low): no findings.

## 2026-11-18: main screen trimmed (user request, before part 3)

- Removed from the main screen: "X a day left", "by the end of the month at this pace", "Ahead of pace", "Fixed X · everything else Y", "fixed charges still to come", In and Left over, the currency box, and the help paragraph under Expenses. Dead code removed with them (`fixedSet`, `toCome`, `fkey`, `mnum`, `.soon`, `.set`); it stays in git history at commit edc2d55.
- Moved: the currency symbol box is now at the top of the Account (Backup in local mode) panel. Income and left over stay in the Report (already there).
- Tests: 52, `failures: 0`; the old fixed/pace test now checks those lines are gone, and income checks read the Report. Open design questions (main screen content, multi-currency, How-to page, report with income) are written in `docs/handoff.md`.

## 2026-11-18: redesign part 3 (Sonnet), polish

- Hero card: the budget bar now fills the card width. Categories: the header buttons are compact and stay on one line on a phone; category icons are round and tinted in the category colour (main list and Edit view). Expenses: the filter row and the sort chips wrap instead of scrolling sideways. Report: text cells keep the page direction (Hebrew wrapped in `<bdi>`), so they line up with their headers.
- Checked in the browser at 375px and desktop, light and dark: main screen, Budget and Recurring panels, Edit view, report. 52 tests, `failures: 0`; code review (low) no findings. Not checked: a real phone, real print/PDF, the other panels at phone size (listed in the handoff).
- `docs/app.md` and the spec comment in `index.html` updated for the new main screen.

## 2026-11-19: Budget panel text removed

- The two help texts in the Budget panel were removed at the user's request (less writing); their wording is kept in `docs/handoff.md` for the planned How-to page. 52 tests, `failures: 0`.

## 2026-11-19: multi-currency (the user travels soon)

- Account has a Home currency (everything is shown in it) and "Buying in" (the currency new purchases are entered in). Every stored amount `t.amt` stays in the home currency, so `calc()`/`v()` and every total are unchanged; a foreign row also carries `t.fx={c,a,r,m?}` (currency, original amount, rate; `m` = rate typed by hand or home amount edited, so a date change does not replace it).
- Rates come from frankfurter.dev (European Central Bank, free, no key), looked up for the purchase date and cached per device (`localStorage` `spend-fx`, not synced). Rows saved without a rate (offline, a changed date, a statement in another currency) are filled when the app opens or comes back to the front (`fillRates`).
- Statements can be imported in another currency (box in the Import panel). Changing the home currency offers to convert everything at today's rate (undoable). Phone quick-add uses Buying in; notifications naming euro etc. are saved in that currency.
- The foreign row shows on one line: "Paid [amount] [currency] rate [x]", rate to 2 decimals, full width on phones; the "Counted as" line was dropped.
- Why: one shekel total is what matters to the user; keeping `amt` in the home currency avoided touching every calculation.
- Not checked: a real phone, real euro statements and notifications.

## 2026-11-19: income in the report, Add expense button, How to page, budget sum

- "+ Add expense" sits above the list. Income is a choice in the category box ("Income"). The monthly report always shows Spent, Income and Left over.
- How to: a page in More with topic buttons (Expenses, Income, Categories, Cards, Budget, Recurring, Import, Currencies, Report, Merchants, Account and phone), one topic at a time, each explanation a bold title and a short line (text in `index.html`, `#p-how`). Keep it updated when a feature changes. Work and the new phone controls are not in it yet.
- Budget panel: a line adds up the category budgets and says what is left of the total budget (or how much they go over it).

## 2026-11-19: main screen (brainstorm, ideas 1 and 5 chosen)

- The user picked two of eight ideas: what is left of the budget (always, when a budget is set) and a trip strip. The others (vs last month, money in and out, biggest this month, waiting to confirm, recurring coming up, streak/alert) were declined for now.
- First build made "left of budget" the headline; after seeing it on the phone the user asked to swap. Final: spent is the big number, then the bar, then one small line "₪ X left of ₪ Y" (red "₪ X over the ₪ Y budget" when past it, `#budline`).
- Trip strip (`#trip`): shows only when Buying in is not the home currency: "✈ Buying in EUR · € 50 spent · ₪ 200". It counts only rows whose `fx.c` is the buying currency, so purchases entered before switching are in the total but not the strip.
- 56 tests, `failures: 0`; checked at 375px.

## 2026-11-19: Work page (brainstormed with /grilling, then built)

- Decisions with the user: one hourly rate; a separate work log; nothing goes into income on its own; its own button next to More; the timer keeps running when the app is closed (it stores the start time); edit, add and delete sessions; sync like the rest.
- Pay follows the usual Israeli rules (the user first guessed 120%, then asked for the legal rates): first 8 hours 100%, next 2 hours 125%, then 150%; hours inside the Shabbat window (Friday 18:00 to Saturday 19:00, editable) or in a session ticked Holiday 150%, their overtime 175% then 200%. A work day is all sessions that START on one date, counted together from clock-in, with no midnight split (the user: "it was still a 10-hour work day"). The clock only decides each hour's rate. All numbers are editable under "Rate and rules"; each session keeps the settings it started with (`c`), so later changes never alter old sessions.
- Holidays are a per-session checkbox (no built-in list: dates move every year). Weekly 42-hour limit and unpaid breaks are left out on purpose.
- Data: `S.work = {rate,lim,o1,o2,r,ro1,ro2,sf,st, log:[{id,s,e,hol,c,inc}]}` inside the settings document, so it syncs with no new Firestore collection and no rules change (decided instead of the planned new collection). Pay is `workDay()` / `workCalc()` in `app.js`.
- "Add to income" per session or "Add all to income" makes one income row with id `work-<session id>` (so two devices never add it twice) and marks the session.
- Page: big HH:MM:SS timer (first drawn inside a ring with a stopwatch button on top; the user asked to remove both), Start/Stop, earned so far, Holiday tick while running, this month's hours and amount and what is not in income yet, the session list. A strip on the main screen shows the running time and amount and opens the page.
- Test: pay for a 10h and 12h weekday, Friday 16:00 to Saturday 02:00 (1450 at rate 100), a holiday session, two sessions on one day, an ordinary day; the timer ticks; the saved rate stays; add to income only once. 57 tests, `failures: 0`.
- Not handled: editing a session after it was added to income leaves the income row as it was; the rate is not converted if the home currency changes. Not checked on a real phone.
- One publish run failed on GitHub's side ("No artifacts named github-pages"); a re-run of the same run succeeded. Nothing in the code was wrong.

## 2026-11-19: motion and polish (11 ideas shown as live mockups, all chosen)

- The ideas were shown as a page of live demos in the app's own colours (a private claude.ai artifact); the user approved all of them and asked that tapping never shows the blue outline.
- No blue tap flash (`-webkit-tap-highlight-color`) and no focus ring on tap; a keyboard still gets the ring on buttons, a box being typed in gets a grey border.
- Animations: the big number counts to its new value and bars grow from where they were (from zero the first time) (`motion()` in `app.js`, run at the end of `render()`); a new purchase glows in (only when 1 to 3 rows are new, so a month change does not flash everything); a deleted one slides away (`delTx()`, used by ✕ and swipe); panels, the More menu and the Undo message ease in, the message slides away (`slideAway()`); buttons press in; "Saved" gets a tick (`#sync.ok`); the timer's colons blink and the strip has a breathing dot; loading shows shimmering shapes (`BOOT`, `bootLoading()` used by `cloud.js`); category icons are rounded colour tiles.
- Phone (640px and under): a bottom bar with Home, Report, Work and More (`#tabbar`; More opens the same menu as a sheet above it; the top Work and More buttons hide); a round + button on Home (`#fab`, calls `addPurchase()`); swipe a purchase left past 90px to delete it, with Undo (touch handlers on `#rows`). The report keeps the bottom bar.
- All motion is off when the device asks for reduced motion, and under test automation (`navigator.webdriver`), so tests read final values.
- 57 tests, `failures: 0` (one flaky failure in an unrelated import test passed on two reruns). Checked at 375px: the bottom bar and each tab, the More sheet, the + button, swipe to delete and swipe back, row glow and slide-out, the blinking timer. Not seen: the smoothness itself (the browser pane draws about 2 frames a second), a real phone, the dark theme.

## 2026-11-19 (later) and 2026-11-20: phone pages, navigation, work totals, links
- **2026-11-19, second motion pass:** one entrance motion for everything that appears; exits for the More menu and closing panels; report and list transitions; add expense glides to the new row; theme cross-fade. All off under reduced motion and under test automation.
- **Phone:** add sheet that slides up (expense or income, rides above the on-screen keyboard through `visualViewport`); every panel opens as a full page under a "‹ Back" bar; bottom bar Home / Work / More / Account (Report moved into More); round + button on Home.
- **One mode at a time:** Compare and Edit show only their own controls; Compare hides with fewer than two months; Bars hides unless a category has a budget. Desktop panels over the main screen left as they were (user accepted).
- **Navigation:** More opens from every page and the report; the phone back gesture closes what is open (History API, `navSync()`); one Back bar for pages and the report; no frame around phone pages.
- **Manifest colours:** dark base colours with light overrides so the Android navigation strip is not white. It cannot follow the in-app theme (Android reads it at install); the user accepted.
- **2026-11-20, Work log totals:** This week / This month / not in income yet; one line per month with "Add month to income" (income rows keep id `work-<session id>`, so never twice).
- **2026-11-20, links for automation/NFC:** `#add`, `#add-income`, `#work`, `#work-toggle` handled by `deepLink()` at start and on `hashchange`; the hash is removed after use. The MacroDroid inbox already existed (no rules change needed), so `docs/phone.md` got an NFC-tag trigger section instead.
- **Checked:** 61 tests, failures 0 (new: month totals and add-month, the four links). Low-effort code review: no findings. **Not checked:** a real phone (NFC, link opening in the installed app, back gesture), the Work page look after the new lines in the browser pane.
- **2026-11-20, work timer button in the background:** the phone inbox accepts `work`:"toggle" with `date` and `time`; `workInbox()` toggles the timer at the press time (oldest first, `S.work.done` prevents double toggles). Rules changed (`work`, `time`) and published with `npm run deploy:rules`; `rules-test.ps1` 73 checks, failures 0; 61 tests, failures 0 (new checks inside the phone inbox test). **Not checked:** a real MacroDroid macro / NFC button; the timer only updates when the app is next opened (the app does the work, the phone only posts).
- **2026-11-20 (fix):** a timer press whose `time` had a one-digit minute or second (MacroDroid sends "9:5:3") was not read, so both presses got the moment the app opened (start = end). `workInbox()` now reads one- or two-digit parts and 12-hour times with am/pm. Test added; 61 tests, failures 0. Not checked with the user's real macro.
- **2026-11-20 (diagnostic):** the user still got the open time for presses made while closed, so the macro sends a time the app cannot read. When a press time is unreadable the app now shows "Timer press: couldn’t read the time <what was received>, used now". Waiting for what the user sees to fix the macro body or the parser.
- **2026-11-20 (fix):** the user's macro sent the time as "{16}:{17}:{52}" (braces around each value); `workInbox()` now ignores braces. Test added; 61 tests, failures 0.
- **2026-11-20 (confirmed):** the timer button works on the user's phone with the app closed. Kept: lenient time reading (braces, unpadded, am/pm) and the "couldn’t read the time" message. Nothing else was left over from the fix attempts.
- **2026-11-20, voice button (parser + MacroDroid steps):** the phone inbox accepts `say` (a spoken sentence, up to 200 chars). `parseSay()` in `app.js` reads English and Hebrew: a sentence with "shift"/"timer" is a work command (start only starts when idle, end/stop only stops a running shift, neither word toggles; `work:"start"|"stop"` also works), anything else is an expense (first number = amount, the rest minus filler words = place, first letter capitalised; no number gives a 0 row with the words). Rules got the `say` field, rules test 75 checks failures 0, rules published. 61 tests, failures 0 (new checks inside the phone-inbox test). `docs/phone.md` has the macro steps. Decision: the popup shows "Sent: <what was heard>" on HTTP 200, because only the app can parse and apply the sentence. Not checked: a real phone, MacroDroid's Speech To Text and hardware-button menus, whether "contains" checks exist for the Started/Ended popups. Hey Google support deliberately left for a later talk.
- **2026-11-20, voice button hardened (before the first commit):** the amount is the largest number said, English number words are read when there are no digits, "18,50" is 18.50, "with <card>" picks the card and leaves the place clean, more shift words (ending, over, clock out, סיימתי, עצרתי, גמרתי; Hebrew final letters), braced dates from MacroDroid work for expenses too. The MacroDroid steps use the real action names: **Voice Input** (wiki.macrodroid.com) and If "contains". The popups say "Started shift" / "Ended shift" / "Added: <words>" only when the server answered 200. Checked: 61 tests, failures 0; the sentences run in the browser pane. Not checked: a real phone.
- **2026-11-20, voice button on the phone:** sending works on the user's phone. Fixes from that try: the popups never showed because MacroDroid saved the server's reply (not a number) into `code`, so the guide now checks `code` contains `createTime`; the user's `{month}` sent "2026-November-20", so phone dates now also accept month names (`phoneDate()`). At the user's request the voice parser is English only and shift commands are just "start shift" / "end shift" (Hebrew words, toggle-by-voice, other verbs and `work:"start"|"stop"` removed). Cards: any word of a card's name in the sentence picks it ("pizza 40 with Max"). 61 tests, failures 0. Not checked on the phone: the new popup check and card picking.
- **2026-11-20, voice button simpler:** "start shift" / "end shift" now count anywhere in the sentence; voice card picking also uses the Cards list (`cardNames()`), so a card with no purchases yet can be named. The guide's popups are now one If (`code` contains `createTime`) showing `✓ <what was heard>`. 61 tests, failures 0. Not checked on the phone.
- **2026-11-21, handoff:** the user's macro saves the HTTP reply into `code`; advised `code contains createTime` (typed by hand, it is not a MacroDroid variable) and case-insensitive "contains" checks for their nested shift popups. No code change.

## 2026-11-22: statement import, multi-card files (commit 4810a3a)
- A file with several cards splits by the last-4-digits column; standing orders are offered as monthly bills; phone-paid rows prefer Wallet purchases when matching; foreign purchases keep the original amount.
- Checked with the user's real Max export (locally, not saved) and a made-up test. Not checked on the live site with real data; no How to topic.

## 2026-11-23: audit fixes (commit f1439bd)
- Sample-data button only on an empty account; one last-4-digits rule (`byDigits`); rate lookups only in `fillRates`; spec moved from index.html to `docs/spec.md`; live-site CSP drops the emulator addresses (pages.yml); Account shows the age of the last backup.
- Firebase sign-up stays ON on purpose (turning it off also blocks invite sign-ups; user decided). Strangers can make empty logins only.

## 2026-11-23: expenses toolbar, own pickers, purchase time, phone press time, date+time sort
- **Toolbar (cffe3ff):** a first try put card, category and tag in one filter dropdown (86308a4). The user rejected it, so it was reverted. Kept: the card totals on the main screen are buttons that filter (tap again for all), and the card dropdown is gone. One Sort dropdown (order Date, Amount, Description, Category, Card) with an order arrow to its left replaces the column titles (now only for screen readers). Line 1 has Add expense and Month; line 2 has the arrow, Sort and Search. The tags, the category chip and the Ignore column stay as before. Mockups were shown before building.
- **Own pickers (cf8bc2c):** every select, date and time field opens the app's own menu instead of the browser's. On a computer it's a floating card; on a phone it's a bottom sheet that Back closes. Expenses get a calendar where tapping the month name opens a month list; work times get scroll wheels. The native fields stay in the page and get the value plus input and change events, so the old handlers still work (`PKo` / `pk*` block at the end of `app.js`). The user picked these options from mockups and turned down a dial-style picker as gimmicky.
- **Currencies:** lists show only `S.curs` (default ILS, USD) plus the home and buying currencies, then "+ Add currency" (`myCurs`, `curOpts`, `addCur`).
- **Purchase time (e544cec, e7f37e5):** an optional `t.time` "HH:MM". Each row and the Add sheet have one date-and-time button (`.dtb`) with hidden date and time fields. It opens the calendar with the hour and minute wheels below; the time is saved only if the wheels were moved, and Clear time removes it. The Add sheet starts at today and now. Also fixed: saving from the Add sheet stepped back twice in history (`navSkip`).
- **Phone press time (8a01a7f):** `phoneTime()` (shared with the work timer) reads the `time` a phone button sends: braces, one-digit parts and am/pm all work. `docs/phone.md` puts the time in every purchase body and has "Add the time to an older button". The user updated Quick expense, and it works on their phone.
- **Date sort uses the time (afe7157):** the latest purchase comes first; a purchase without a time goes after the ones with a time on the same day.
- **Checked:** 64 tests, `failures: 0`. Review fixes along the way covered keyboard, Escape, Android Back, Firefox click, screen-reader click, and a redraw while a picker is open. **Not checked:** the new pickers on a real iPhone or Android (only in the browser pane at 375px), the Wallet-payment macro's time, and the date+time sort in the pane (only in the test).
- The skill playwright-skill was scanned and not installed; the browser pane already covers it.
- The publish for afe7157 failed on GitHub's side ("No artifacts named github-pages"); a re-run succeeded.

## 2026-11-25: How to topics, full audit, audit fixes
- **How to (4e7030c, c9c67c5):** new Work, On the phone and Links topics; Expenses covers date and time, Sort, card totals and the own menus; Import covers several cards, installments, bank files, standing orders, re-importing and categories. The user tried the iPhone guide (no problems reported).
- **Audit:** code, rules, service worker and the app in the pane (desktop, phone, dark). Security held up: HTML typed into descriptions, cards, notes, tags and categories never reached the page on 15 screens; no secrets in tracked files; the live site loads with no errors. Found: a phone amount "12,50" saved as 1250; impossible or month-first import dates; "Show all" at 3,000 rows took 4s per redraw; the "Paid in" line cluttered every row (and wrapped on the computer); three different default-card rules; "All time" left after a first import; the plain file button and the text-only Stop button; duplicate helpers.
- **Fixed (this commit):** all of those (details in `docs/spec.md`, "Audit fixes"). Decisions: the small currency box replaces the "Paid in" line whenever the purchase is in the home currency and Buying in is the home currency (the user's wording: "the default currency set", not shekels); default card = ★, else the card of the latest purchase, else the first card by name. /code-review (xhigh) found 7 more (new row vanishing past 100 rows, a Cards-panel card ignored by the default, count off by one, same-day ties, month after Delete all + Undo, spec not updated, 3-digit years): all fixed and tested.
- **Not done (user's choice):** Firebase console settings (password policy, invite code length, email enumeration protection).
- **Checked:** 65 tests, `failures: 0`; in the pane: desktop and phone rows, foreign row, Stop button (light and dark), file button, 3,000 rows (0.14s), no console errors. **Not checked:** a real phone, the iPhone file picker opening from the new button.

## 2026-12-03: sync per setting
- Changed: settings moved from one Firestore document (`data/settings`) to `data/prefs`, one field per top-level key of S, saved with merge (only changed keys; removed keys deleted). The old document is read once when an account has no prefs and then ignored. Rules allow prefs `{v:2,s:map}` with up to 80 keys; rules test now 85 checks, failures 0; rules published 2026-12-03 before the site release.
- Why: a phone that was asleep or offline and saved any setting wrote its whole stale copy and undid the month start day set on the PC (reproduced in a test before the fix).
- Tests: 68, failures 0. New: settings reach the second device; an offline device does not undo the other device's setting; an account with only the old document is moved. Three local tests were dated November and failed once the date reached December; they now use this month.
- Checked: browser pane on the emulator (saved, reload keeps it, no console errors); live site loads version c0dd7df27d with no errors.
- Not checked: the move on the real account (needs the user signed in); real phone + PC together.
- Decisions for the next parts (items 2 to 7 of the user's list) are in the handoff.

## 2026-12-03: report page, recently added sort, auto sort
- Changed: Report is a card with the same Back bar; buttons stay together. Sort has Recently added (row field at). Auto sort: bigger word list, whole-word match for short words, first-word learning, Wikidata lookup for unknown English brand names (CSP allows www.wikidata.org; answers cached on the device). BASE category order is now a fixed list.
- Checked: 70 tests failures 0 (new: sort, auto sort with a mocked Wikidata); real Wikidata answers tested for ikea, zalando, bolt, esselunga, penny, wolt, flixbus, trenitalia; Report on computer and phone in the browser pane. Code review: 1 bug fixed (learned words were not used until reload), 2 notes.
- Not checked: a real phone; Hebrew brand lookup (not built); payee names of people are also searched.

## 2026-12-03: Trips (items 4 and 5)
- Mockup first (7 screens, not committed); the user chose 2a: a hidden tag leaves the main screen's number too. Budget question unanswered: decided that the budget still counts hidden trips (user: "trip spending should count in my monthly total"), and asked.
- Built: S.trips / S.trip / S.hide (synced per setting, cleaned on restore). Current trip tags new rows at every entry point (Add expense, + sheet, phone inbox, voice) and sets Buying in. Dates tag imported rows (by trip currency or ticked cards; never recurring or income) and saved rows on Save (Undo). Open-ended trips end when switched off. Main screen: 👁 per tag chip, "+ ₪X not shown · Show", search for a hidden tag still finds it; budget line, alerts and bar colours use everything. Trips page (More → Trips): trips with a Current switch, per-tag and per-category show/hide; a trip's page with its own budget, by card, purchases, Edit, Report, Delete (Undo); two columns on the computer. Static form markup so a redraw never wipes typing. How-to topic "Trips and tags".
- Checked: 73 tests (3 new: tagging and import filter, hiding and the trip page/form, two-device sync), browser on phone and computer widths. Code review: fixed leftover currency on a new current trip, open-ended trips tagging forever, card and category renames not reaching trips; left Compare/trend not hiding and the Report filters.
- Not checked: a real phone, real euro statements.
- Same day: the user answered the budget question ("No, leave it out"): a hidden trip no longer counts against the monthly budget; the budget line, alerts and bar colours follow what is shown. Test updated (₪ 900 left with the trip hidden); checked in the browser (hidden ₪3,830 left, shown ₪1,830 left of ₪6,000).
- Same day, user's request: a trip's page becomes the main screen itself, showing only that trip's (or any tag's) purchases, so sorting, search, categories, cards, Compare and reports all work there. Built as a view (tagV): repRows() filters by the tag; opens on All months; nothing hidden inside; a trip's own budget replaces the monthly one (All months, all cards); rows added there get the tag (income too, from the review); a top bar with ‹ Everything and Edit trip (Delete moved into the form); leaving restores the month, card, category and search. The separate trip page and its Report button are gone; tag buttons open the view instead of filling Search. Checked: 73 tests (trip test rewritten for the view, tag-button test updated), phone-width browser check (view, add, ‹ Everything, phone Back, a plain tag, Edit trip). Not checked: a real phone.

## 2026-12-04: screenshots of a card app
- User request: "can we have the app support screenshots?", with a real Max screenshot (4 euro purchases in Milan). Two earlier requests the same day: the trip view's back button renamed "‹ Main" (was "‹ Everything"); the user's report that tagged items ignored the half-count card turned out to be settings the user had to reset, not a bug (I could not reproduce it: every screen applies the card percentage). The user also thinks some expenses were lost; nothing in the code deletes rows, the free plan keeps no history and the only local backup is empty, so no recovery was possible. Snapshots offered, declined for now.
- Built: Import now reads a screenshot of the charges list. shotText(f) in app.js: Hebrew+English text recognition (tesseract.js already in vendor/) finds the lines; a row starts at a line with a number in the left 29% and text to its right, ends at the date-only line; a "סכום עסקה €x" line gives the foreign amount; header lines skipped. Each amount is read again as digits only (the page pass garbled them beside ₪) and each Latin name as English only (page pass turned IT0006 into 0006דו; ITOOO6 is fixed to IT0006). Rows go to the paste box as tab-separated text with the statement's own headers, so the existing import handles card, rates, dedupe and categories. Image files try this first; if no rows, the payslip reader runs as before.
- Decisions: reuse the on-device tesseract (free, private, offline) instead of a vision API (cost, API key). Rows are put in the paste box for the user to check instead of being added directly, because a misread digit is silent.
- Checked: the real screenshot gave 4 of 4 purchases with right dates, amounts, euro amounts and names (about 5 s on the PC) and imported them with rates; a made-up screenshot in the new test (74 tests); review found 3 (silent drop of a row without a date, ImageBitmap not closed: fixed; euro line could attach to the previous row if a date is missed: left as a known edge).
- Not checked: a real phone (slower, photo picker), other apps' layouts, Hebrew merchant names, refunds and installment lines, overlapping screenshots (shared rows import twice).
- The "own menus" test is flaky (fails about 1 in 3, also without this change).

## 2026-12-04 (later): screenshot import, second layout
- User request: tune screenshot import to a second layout (Platina Mastercard 0599 list, Hebrew merchants, "בוצע בחו"ל" beside the date, a purple "הנחה" line to ignore). The amount shown is always shekels, so for a purchase abroad the user's idea was adopted: if its date falls inside a trip that has a currency, the purchase is in that currency, otherwise the shekel amount is used as is.
- Changed shotText: a row is now any line with a number on the left and text on the right (dates are no longer found from the page pass, which lost three of five on the Platina picture); each row's date is read from a digits-only crop under it; foreign line, abroad words and second merchant lines are found from the lines under each row; the top 5% and bottom 6% of the picture are ignored; the heading's last 4 digits fill the card name. Abroad row + covering trip: fx = {trip currency, shekel amount / rate at the date} (the foreign amount is an estimate, the shekel amount stays); the trip tags it by currency. Skipped rows are counted ("1 skipped") except lines with neither amount nor date (the Max month tabs). Latin names are re-read at scale 1 (1.5 turned T1 into TI). A date year takes 20xx or two digits so junk digits after the date are ignored.
- Decisions: abroad + trip only (a trip's dates alone would also change purchases made at home on a trip day); the foreign amount is shown estimated rather than left empty so the trip's "paid in EUR" and the euro display work.
- Checked: both real screenshots (Max 4 of 4, Platina 5 of 6, the sixth is cut off by the menu bar), the import end to end in the app, a made-up Platina picture in a new test (55 local tests; whole suite below).
- Not checked: a real phone, other apps' layouts, refunds, installment lines.

## 2026-12-04 (later): one picture reader
- User request: clean up the duplicated code and have one reader for all picture uses (payslip and statement screenshots).
- Done: imgItems() and shotText() are replaced by readPicture() (loads the OCR, shrinks the picture to 3200 px, makes the worker, cuts boxes, page(lang), read() with digits-only or English-only second reads, close()), money() (the shared amount cleanup that was copied twice), shotRows() and payItems(). readFile makes one reader per picture: statement first, payslip if no rows, always closed in a finally. The picture is decoded once and one worker is switched between languages (reinitialize) instead of two workers; the Hebrew+English pass is skipped for nothing, but a payslip now costs one extra page pass only when the picture is not a statement (as before).
- Why two page languages: the first try used "heb+eng" for everything and the payslip test failed (נטו was read as "101"), so a payslip uses "heb" and a statement "heb+eng"; the choice is one argument. Also learned: tesseract.js's default page mode is 6, setting 3 made the Max euro lines vanish, so a page pass resets to 6.
- Checked: 75 tests (payslip picture, both screenshot tests), both real screenshots through the file input (Max 4 of 4 with euro amounts, Platina 5 of 6 with the euro estimate), a made-up payslip. Not checked: a real payslip photo (only the made-up one), a real phone.

## 2026-12-06: matching typed purchases, maybe matches, the Recent page
- User request: before importing real statements from two cards, explain the matching; typed purchases should follow the same rules as phone ones; merge "half matches" (amount only) into a maybe group; a page showing recent inputs with editing (delete, merge).
- How it was before: only phone rows (t.auto) and statement standing-order bills were matched; a typed purchase was a duplicate unless date, description and amount were identical. Nothing showed what an import did.
- Done: t.how stamp; unmatched() rows (typed or phone, not confirmed) match a statement row with the same amount within 2 days, sure on the same card or a similar name, else maybe (t.mk); t.was keeps the row before the merge, t.ib the import, S.imps the last 20 imports with their skipped rows. More → Recent (rcnDraw): groups, badges, filters, Same purchase / Not the same, tick to merge or delete, Undo import. Import message link and the phone toast's See button. clean() checks the new fields; Delete all data clears S.imps; changing home currency converts t.was too.
- Decisions: a cross-card phone match with an unrelated name is now a maybe (was silent); exact typed duplicates are merged (sure) rather than skipped, so they are marked as confirmed; rows saved before the stamp with a time count as typed. Kept on dev for the user to look at first (not released).
- Checked: npm test 76 tests, failures 0 (new test covers every case listed in spec.md); browser pane and Playwright screenshots, desktop and phone. Not checked: real statements, a real phone, speed with thousands of rows.

## 2026-12-06 (later): the flaky "own menus" test
- User asked what it was and why it was not fixed. Reproduced 4 of 12 runs. A log in the page showed the app always splits (change, then the redraw ~5 ms later); the test counted the split rows right after the click, before the queued redraw (later(render)). Fixed the test to wait for the row (up to 3 s). 15 of 15 runs pass. Added TEST="part of a name" to run single tests. No app change.

## 2026-12-06 (later): Recent selection bar fixed to the screen
- User request: the bar that shows after ticking a row in Recent should stay at the bottom of the screen, not the end of the page.
- Done: `.rselb` is position:fixed (centred, page width on desktop; above the tab bar on phone, one line); the list gets bottom room while it shows.
- Checked: 76 tests (new check that the bar is fixed and on screen), screenshots desktop 900 px and phone 390 px with 30 rows. Not checked: a real phone, Hebrew (right-to-left) layout by eye.

## 2026-12-06 (later): Isracard statement PDFs import
- User report: uploading an Isracard monthly statement PDF said it couldn't find the net pay (נטו לתשלום): PDFs were read only as payslips, and this statement has a "נטו לתשלום" column header.
- Done: `pdfRows()` reads the statement's two tables (abroad with the euro amount, and in Israel) into the paste box with the card from its last 4 digits; then the normal Import. Other PDFs still go to the payslip reader; the error now names both. `cardFrom()` shared with the screenshot import.
- Learned: the sideways ad text in the margin sits 3 points off a purchase line (line tolerance raised to half the line height); the "סוג" header is a 1-point-high piece, so tiny pieces cannot simply be dropped.
- Checked: the real statement (not committed): 23 of 23 rows, both table totals match the statement; npm test 77 (new made-up Isracard PDF test with a euro row and an installment). Not checked: a statement with refunds, other months, Max/Cal PDFs, a real phone.

## 2026-12-06 (later): one general reader for statement PDFs
- User request: no per-company readers; one reader that adapts to any statement. Replaced the Isracard-only pdfRows() (same day) with pdfGrid(): PDF → table (lines, cells by gaps and by words meeting amounts, columns by overlap across rows, named by the PDF's header) → table(), the Excel reader. table() now also reads "סכום מקורי" and a currency inside the amount cell.
- Advisor review added: a total is recognised only as a line's first cell (a merchant named TOTAL… stays), rows after a total reuse the header's columns instead of being dropped, the statement's totals are checked against the rows (warning on mismatch), and a PDF with a net pay and ≤2 rows stays a payslip.
- Learned: interest-terms lines on page 2 have a date and "0.00" and blurred the columns when they joined the table; a total line closing the table plus table()'s date/amount checks keep them out.
- Checked: the user's real Isracard PDF (23 of 23, its totals match, no warning; not committed), 78 tests incl. Max-style and English bank PDFs made in Chrome. Not checked: real Max/Cal/bank PDFs, a real payslip PDF since the change, two-line names, a real phone.

## 2026-12-06 (later): statement PDFs, a real Max statement
- User sent a real Max monthly statement PDF (not committed). The general reader found 1 of 22 purchases: Max prints the date 2 pt from the shop name (same as a word gap), so date and name became one cell and no line looked like a purchase; the foreign table's two-line header was taken as two headers (the second line alone named the columns), and the city sat in an unnamed column.
- Done (no issuer rules): a date is its own kind of cell (like an amount), a header-like line right under a header is its second line, unnamed word columns after the name column join the name, the date column named for the purchase wins, "סכום העסקה" (with ה) is an original amount, and a currency-column guard now only refuses names that START with מטבע/currency.
- Checked: the real Max PDF reads 22 of 22 with the euro amount and the merchant, and the rows match all three statement totals; the real Isracard PDF still 23 of 23 with 8 euro rows; 78 tests, with a new made-up PDF in the Max layout (fails without the change: nothing read).
- Not checked: Cal or bank PDFs, a real payslip PDF since the change, a phone.

## 2026-12-06 (later): weekday on dates, card dropdown in Import, file viewer
- User requests: show the day of the week on expenses; the Import card should be a picker of the account's cards with a "New card" option to type one; after choosing a file, show a way to open the file instead of the text read from it (unreadable on the phone).
- Done: dtTxt() shows "Wednesday 4 November" (year only if not this year; wraps on a phone). #cardpick select + hidden #card name box (syncCard() keeps them in step on every render and when a statement names its card). fileShow()/fileOpen(): file name, View file (pdf.js draws the pages into a full-screen viewer; pictures shown as is), Paste rows instead; the paste box is hidden while a file is loaded and comes back after Import and sort.
- Checked: 78 tests (the Isracard PDF test now also checks the hidden text, the viewer drawing a page, the dropdown and New card box, the weekday); screenshots at phone size (import screen, viewer, rows; the longest date at 360 px wraps instead of running into Ignore) and desktop.
- Not checked: a real phone (the viewer with a long statement, Back button), Hebrew phone locale for the weekday.

## 2026-12-06 (later): close matches, import names, several pictures
- User requests: a typed €540 "booking hotel" and a statement row "BOOKING.COM…" a day earlier with a slightly different amount should be a maybe; name each import and see past imports; upload several pictures of one card at once; asked whether the uploaded file can be saved (answered, not built: see handoff).
- Done: add() also accepts a CLOSE candidate (amount within 2% in the same currency + a shared word, words()), always a maybe, ranked after exact ones; Recent wording and the typed amount in the Was line. #impname saved as S.imps[].name (clean() keeps it), shown in Recent with Rename (prompt). readPics(): several pictures read in turn, overlap kept once; fileShow/fileOpen take a list ("2 pictures", the viewer shows all).
- Checked: new test (close maybe, no match at 2.5% without a shared word, name saved, cleared, shown, renamed), the screenshot test reads two overlapping pictures (3 rows), full suite; phone screenshots of Import (name box) and Recent (maybe group with the name and the Was amount).
- Not checked: the user's real booking rows; a real phone with several pictures (time: up to a minute each).

## 2026-12-06 (later): delete a card
- User: "I can't delete cards". There was no delete at all. Added Delete per card on the Cards page (asks first when the card has purchases, which go with it; bills move to Recurring; trips and default updated; Undo). Checked: new test (empty card, Cancel, delete with purchase, Undo), phone screenshot of the Cards page, full suite. Not checked: a real phone, cloud sync of a delete (it is a normal save).

## 2026-12-06 (later): saved statement files, Recent arrows, find-and-merge
- User asked: save uploaded statements in the account (chosen over this device only); a way to merge a typed purchase with a statement row that shares only the amount; an arrow to close and open each import in Recent.
- Done: firestore.rules files/ (owner, create/delete only, shape and size), rules-test.ps1 +12 checks; cloud.js cloudFilePut/Get/Del (base64 pieces, read on demand, deleted with the account); app.js fileSave/fileLoad/fileDrop, S.imps[].files, View file in Recent, Excel/CSV offered as a download; rcnShut arrows; rcnCands() + "Find its statement row" with Merge buttons (uses rcnMerge).
- Checked: rules-test failures 0; npm test (local test for arrows, View file, find and merge, Undo; cloud test: piece on the server, opened on the second device, removed by Undo import); phone screenshots of Recent (open, closed, find list, viewer).
- Not checked: a real phone; a big picture set (many pieces) on a slow line; the real project until the rules are published (done in this release with npm run deploy:rules).

## 2026-12-06 (later): No statement lists every unmatched purchase
- User: November typed purchases did not appear to merge, only recent ones. Cause: the No statement view (and its count) only took rows ADDED in the last 60 days (t.at), and rows saved before t.at existed have none. Now it lists every unmatched typed or phone purchase. Checked: test with a row without t.at and one added 100 days ago (fails before the fix), full suite. Not checked: the user's real rows.

## 2026-12-06 (later): View file moved
- User asked: View file at the bottom right of each import in Recent, Rename stays by the name. Checked: phone screenshots open and closed, full suite.
- Then: View file at the top right of the import box, the cards and date on their own line under the name (user asked). Checked: phone screenshots open and closed, full suite.
- Then (user drew it on a screenshot; preview approved): Rename top right, View file bottom right beside the counts; shorter Recent intro, "No statement" badge and explanation; "Show close matches" only when there are candidates. Checked: dark-mode phone screenshots, full suite.
- Then: the import name is edited in place like a category name (the Rename button opened the plain Android dialog), View file back at the top right. Checked: dark-mode phone screenshot, rename test (fill + leave the box), full suite.

## 2026-12-09: per-session hourly rate, Work month picker
- User: two logged sessions had no rate and none could be set afterwards; then asked for a month picker on the Work page with earlier months kept; then whether the coming new year is handled.
- Done: each session row has its own Rate box (changes only that session; income already added is not changed). A month picker replaces "8 latest / Show all"; + Add session lands in the month being viewed. Sessions are never dropped (very long histories could some day reach the 1 MB settings-document limit).
- Checked: 82 tests, phone screenshots, live site. Year change checked with a faked date (2 January 2027): Work picker, weekly total across the new year, home month picker; no code change needed. User confirmed the rate box ("Perfect").
- Not checked: the reports page across the new year; the user's real sessions.

## 2026-12-26: no-amount notifications ignored, leftover budget
- User (after a London trip): Google Wallet's "preparing your receipt" notifications became 0 purchases; and wanted to record what happens to a finished month's unspent budget (another month's budget, picked from a list; savings; investments; or anything else).
- Done: inboxAdd() skips a notification (t.via "w") with no amount and no foreign amount; voice and popup items with no number are still kept. A home-currency sign ("£4" with a pound home) keeps its amount. Leftover: S.budget.left [{id, m, amt, tm | to}], budFor(month), form under the budget line, any of the 12 months after, split and remove, kept by restore and currency conversion (docs/spec.md "Money left over").
- Decisions: carried money raises only that month's total budget, not category budgets; the amount is stored when decided, because the total budget is one number for all months; offered only from 1 unit up; overspending carries nothing.
- Checked: 83 tests, phone screenshots with made-up data, two low-effort code reviews (two small leftover bugs fixed), live site. One full run failed 2 tests with "browser has been closed"; the rerun passed.
- Not checked: a real Wallet notification, the user's phone and data, a second device, currency conversion with leftover entries. A reminder on the current month was offered; the user released without it.
