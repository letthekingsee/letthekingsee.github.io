# Let The King See: notes for Claude

A small single-page web app (`index.html`, `sw.js`, `manifest.json`) published on GitHub Pages at
https://letthekingsee.github.io/, the site of its own GitHub organization `letthekingsee` (since 2026-12-14). It
used to live at https://screenersbear.github.io/runway/ (repo `screenersbear/runway`), which now only moves people
here and wipes itself. `deploy.command` is a Mac shortcut for add, commit, push.
His money numbers live only in the browser's storage on each device (`localStorage` key `runway_v1`).

## Files

- `index.html`: the screens and the app's main logic.
- `styles/look.css` (the computer), `styles/look-parts.css` (what's on its screen), `styles/look-sheets.css` (sheets,
  forms, the crew's parts): the computer look, below. Keep each file under 300 lines.
- `ui/look-words.js`: the look's own words and sums (the day on the top, a row's dim date line, the floor's bar);
  pure, unit tested.
- `lib/debt-done.js`: what happens when a debt reaches $0 (pure, unit tested), below.
- `lib/agent-entries.js`: how a crew entry changes the money data (pure, unit tested).
- `lib/agent-crypto.js`: the device key pair and opening a locked entry (WebCrypto).
- `lib/agent-sync.js`: finding the GitHub key, sending the device's public key once, checking the inbox.
- `lib/agent-view.js`: the crew line on Income, the note, the tab dot and the Crew logging sheet.

## The computer look (Starky's approved mock, 2026-12-15)

The whole app is drawn as JOB SYSTEM's one beige computer (`docs/HANDOFF-computer-look.md`, the mock and its five
pictures in `docs/mockups/computer-2026-12-15/`: read them before changing anything you can see).

- Everything is inside the screen (`#monitor`): the name and the day along the top, the five tabs under it, the page
  (the only part that scrolls), one quiet foot line per tab, the options menu, and every sheet and pop-up
  (`#modalOverlay`). The app asks and tells with its own sheets (`ask`, `tell` in `index.html`), never the browser's
  `confirm` or `alert`. On the chin: the name and the options button (`#menuBtn`). There is no bottom bar.
- Colours: the green screen for a screen's one big number and a done tick; tangerine for the main button of a set and
  LATE; mango for counts, NEW, debt number 1 and the floor's marker; ink `#313D45`, never true black.
- One button family (`.btn`: square, ink edge, capitals, 44px; `.btn.secondary` for the rest of a set). No pills,
  underlined buttons or glyph arrows: icons are thin line drawings (`.ic`).
- Quiet rows (`rowHtml`): a ring, the name, one dim line, the amount, at most one mark. A tap opens the row's actions
  under it in a grid of two (`.acts`; never name a class `open` there: the menu and the sheet use it); a second tap or
  another row closes it. Coming up, Paid and Came in are folds, shut to
  start. To Pay holds bills due this month or earlier; one due in a later month waits in Coming up until that month
  starts (Starky, 2026-12-23), and the forecasts still count it.
- The phone's edge: `html`, `body`, `theme-color` and the manifest are the case's beige, the window never scrolls, and
  the case runs under the notch and the home bar. On a computer the case fills the window and the screen stays one
  centred column, 520px at most; a wider layout isn't designed, so don't invent one.
- `tests/e2e/look.mjs` takes pictures of every screen with mock-shaped sample numbers (`tests/e2e/mock-sample.mjs`)
  for comparing with the mock by eye.

## A debt paid off (Starky, 2026-12-28)

A debt whose balance reaches $0 leaves the order on Priority and rests in the PAID OFF fold, shut to start and there only
when it holds something. Its bill stops being due: it rests under Paid ("Debt paid off. Nothing due"), no sum or forecast
counts it, Start next month moves it on with no copy, and unpaid copies from months before are settled with it. Nothing
is deleted: a balance put back brings both back. A debt added with no balance yet is not paid off (`paidOff: false`).
NOT PAID on a bill puts what that payment took off its debt back (`debtUndo` on the bill, until the month rolls).
It works on data saved before it existed: every $0 debt is marked when the app opens. A bill still due that has a
paid-off debt's name but no link to it is asked about once (`toAskAbout`; `debtCleared: false` remembers Still due).

## Crew logging

The crew (Rose, in JOB SYSTEM) logs each invoice sent and payment received here at the same time she logs it in
Dubsado, with `runway_log.py` from the studio's steps/tools. It goes through his private repo
`screenersbear/rounds-data`, folder `runway/`:

- `keys.json`: the public key of each of his devices (RSA-OAEP, SHA-256, 3072 bits). A device makes its own pair
  in the browser; the private key can't be taken out of it. A device adds its own key once, then writes only the
  day it was last used (`seen`, at most once a week) so the crew's script can skip devices gone for good. Anyone who
  can add to the repo could add a key of their own: the Crew logging sheet lists every device so he can check.
- `inbox.json`: `{version: 1, entries: [{id, at, for: {deviceId: [base64 blocks]}}]}`. Each entry is locked
  separately for every device listed then. The crew's script keeps no copy of what it locked, and nothing in either
  file is an amount, a name or a date of his money.

The app checks the inbox every 5 seconds while it is open (a "not modified" answer costs nothing), opens new entries,
adds them to Income and remembers their ids so a copy or a restored backup never adds them twice.
An entry with an invoice number (`ref`) only ever matches a row with that number. A payment smaller than what's owed
marks part paid and leaves the rest open. A payment the crew logs asks which account it went into ("Add to an
account"), so cash on hand stays right. It uses its own
pasted key first, then the key Rounds or the notebooks already keep on this site, so usually nothing needs pasting.
`sw.js` never caches GitHub answers.

Entries arrive only while the app is open (and the moment it opens); nothing is pushed to a closed app.
When a device not seen before appears in `keys.json`, the Income line says so until he opens the Crew logging sheet,
where he can remove any device that isn't his.

## The move to its own address (Starky, 2026-12-14: "Move it")

Every app on screenersbear.github.io shares one browser storage, so a script from any of those public repos could read
this app's data and use its device key. The app moves to an address of its own: a GitHub organization's site
(`<org>.github.io`), set as `NEW_HOME` in `lib/move-rules.js`. Empty means nothing moves. Since 2026-12-14 the
new address is https://letthekingsee.github.io/ (organization `letthekingsee`, repo `letthekingsee/letthekingsee.github.io`).

- At the old address (`movesFrom`), the app shows only the move screen (`lib/move-view.js`): save the move file (his
  data and the GitHub key crew logging uses, through the share sheet or a download), open the new address, then wipe
  this old copy (its data, the `runway-sync` store, its key on the crew's list, its `runway-*` caches and its worker;
  never Rounds' or the notebooks'). The crew's loop runs there only where logging was already on
  (`startIfSetUp`), so no new key is ever made at the old address.
- At the new address, an empty app offers MOVING IN? and brings the move file in (`bringIn`, also through Import),
  using its GitHub key only when this device has none. iPhone Home Screen apps keep their own storage, apart from
  Safari's, so the move goes through a file he picks inside the new Home Screen app.
- Keys in `runway/keys.json` note the address they were made at (`home`); the device list marks keys from elsewhere
  "(old address)".
- This repository is the app's home: change the app here. `screenersbear/runway` keeps the same code frozen so the old
  address can move people and wipe itself; change it only for the move screen. The same `lib/move-rules.js` works in
  both, since only the old address's origin moves.
- Nothing from any other site may be added to this organization's site: its storage holds his numbers.

Never write an amount, a client name, an invoice detail or a key into this repo: it is public.

## Checks from a cloud session (Linux)

- `npm test`: unit tests and page tests (the whole app in jsdom, with GitHub stood in for).
- `npm run test:e2e`: Playwright on a phone-sized screen with screenshots in `tests/e2e/shots/`; needs a browser
  (his Mac, or a cloud session that has Playwright's).
- `secondlook.json` plugs the app into Second Look.

If you change cached files, bump the cache name in `sw.js` so phones pick up the new version.

## Stays on the Mac

Nothing.

Public repo: no personal files. Cloud sessions are the backup for when the Mac is off.
