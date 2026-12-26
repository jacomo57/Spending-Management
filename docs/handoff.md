# Handoff (living: rewritten at every handoff, history goes to `docs/archive.md`)

Last updated 2026-12-26. Project `C:\Claude\Spending Project`, branch `dev`, remote jacomo57/Spending-Management. A session reads `CLAUDE.md` and this file only.

## Where things stand
- Everything is live: `main` and `dev` hold the same app. Latest: no-amount Wallet notifications ignored, "Money left over" on finished months, per-session hourly rate and a month picker on Work.
- 83 tests pass (`npm test`, `failures: 0`). `TEST="part of a name" npm test` runs only matching tests. Once (2026-12-26) a full run failed its last 2 tests with "browser has been closed"; the rerun passed.
- User opens the app rarely, mostly on the phone; the PC is for development. Small, revertable commits on `dev`. The user likes a preview before layout changes.
- Hebrew interface is parked, but keep it possible (start/end, not left/right, in new CSS). "Partner owes" is dropped. Dropped 2026-11-21: "Hey Google" / Gemini triggers and anything needing a paid server function.
- Firebase sign-up stays ON on purpose (user decided 2026-11-23).

## To confirm with the user's real use
- "Money left over" (docs/spec.md): try on November; December's button appears on 1 January. A reminder on the current month was offered and not taken.
- Wallet "preparing your receipt": not confirmed against a real notification. A real payment with an unreadable amount is now skipped until the statement. Zero rows saved before are still there (the user can swipe them away).
- Trips, tag views and screenshot import on the phone; a screenshot from another app (Isracard, Cal, bank) would extend the reader (today: Max and the Platina Mastercard list).
- Statement PDFs: Max and Isracard checked; Cal and bank PDFs, two-line names and a real payslip PDF since the 2026-12-06 change are not.
- Not checked on a real phone: motion smoothness, multi-currency with real euro statements, the back gesture staying in the app, the `#...` links opening the installed app, the file viewer with a long statement.

## Later
- PC redesign (ideas: two columns, side-panel pages, keyboard shortcuts, select many rows, drop a file to import, sticky totals).
- Optional, from the audit: Firebase console: password policy 10+ characters, a long random invite code, email enumeration protection on (Claude gives click-by-click steps on request).

## Open items
- Money left over: the total budget is one number for all months, so changing it changes what past months show as left (decided amounts stay); overspending carries nothing; no total of savings across months.
- Work: the timer only updates when the app is next opened (a server function would need the paid Firebase plan, declined). Editing a session after it went into income leaves the income row as it was; the hourly rate is not converted when the home currency changes; no weekly 42-hour limit, unpaid breaks or holiday list (on purpose).
- Trips: Compare and the trend strip on the main screen ignore hiding (on purpose).
- Voice button: English only by choice; the popup can show only what was heard.
- Main-screen ideas the user declined for now: vs last month, money in and out, biggest this month, waiting to confirm, recurring coming up, streak/alert.
- Known rough edges: an edited row can drop out of the "latest 5"; Light/Dark against the device setting may flash on load; the installed app picks up manifest colours only after an update.
- Recurring bills missing for a month: ask when the bill was added, which month start day is set, and whether the generated row was deleted (a deleted one is never re-added).
- Print preview / Save as PDF never checked. Syncing between two real devices not checked (tests cover two browsers on the emulator).
- Sync limits left (code review 2026-12-03): two devices changing the SAME setting while one is stale still lose one change (whole key, e.g. learned merchants `rules`, `recDone`, `work`, `budget`); a lost `recDone` key could re-add a recurring row. Fix idea: merge grow-only maps on remote apply, or nested fields.
- Phone vs PC: the PC has no Expense/Income switch for a new row (use the category box); theme is per device.
- GitHub Issues hold bugs and ideas.

## Reminders
- Browser pane launch config `spend` (http://localhost:8765, use `?local=1`); start it with `preview_start` before any screenshot script. The pane draws slowly: judge animations by their end state. Palette: light bg `#EEF3FC`, card `#FFFFFF`, ink `#14253F`, muted `#6B7A92`, accent `#3B6FF0`; dark bg `#0E1626`, card `#172238`, ink `#EAF0FB`, accent `#5B8BFF`.
- Screenshot scripts: an empty app opens on Import (set `panel=null`); the phone layout needs `$("month").value=...; render()` rather than `selectOption`.
- Pickers: native fields stay in the page and are intercepted (`pk*` block at the end of `app.js`); setting a value fires input and change. In tests, `setField` writes hidden `.vh` fields directly. `FULL=1 npm test` shows full Playwright errors.
- Shell: the Bash tool's `node -e` strips backslashes; write scripts to a file first. Chain a commit after `npm test` only if it passed. The project path has spaces.
- Publish workflow is two jobs since 2026-12-04 (the one-job version raced "No artifacts named github-pages"); if a run still fails: `gh run rerun <id>`.
- Every piece of work ends with a short summary (changed, checked, not checked, user to do). Never commit personal data. Verify by running the app.
- At every handoff: append to `docs/archive.md`, rewrite this file (see CLAUDE.md "Handoff rules").
