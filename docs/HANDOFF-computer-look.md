# Handoff: the whole app as the computer (Starky's yes, 2026-12-15)

Starky looked at the JOB SYSTEM-style redesign and said it "looks like it's incomplete": only the cash card got the
computer. He approved this mock in chat ("yes all looks good") after three rounds. Build it as drawn.

The mock: `docs/mockups/computer-2026-12-15/` (`mock.html?s=runway|bills|income|priority|floor`, and one picture per
screen). Every number and name in it is a sample. It is a picture of the look, not code to paste: keep the app's own
ids, data and logic.

## What to build

1. **The whole phone is one computer**, as on JOB SYSTEM's phone (`screenersbear/job-system`,
   `renderer/phone/phone-agenda-screen.css` and `phone-top-tabs.css` are the model): beige case `#E4D8BC` (low edge
   `#D6C9AA`), dark rim `#3A3F45` with a 1.5px ink line inside, and a page-white screen (`#FBFCF8` to `#E6ECE6`,
   faint scan lines, a darker edge, corners 22px / 16px). Every screen, list, sheet and pop-up is inside that screen.
2. **Screen top**: LET THE KING SEE left, the day right (TUE DEC 15), a 1.5px ink rule under it.
3. **The five tabs sit inside the screen under the top** (RUNWAY, BILLS, INCOME, PRIORITY, FLOOR), not in a bar at the
   bottom. The lit tab is the green screen `#2D4A3E` with glow words `#A9D8B8` and an ink line, and the green covers
   the whole tab, its count too (his note on round 3). BILLS carries a mango count when a bill is late; INCOME the
   same for new crew entries (today's `has-new` dot).
4. **Foot of the screen**: one quiet line per tab (see the mock), e.g. NEXT 30 DAYS / KEPT ON THIS PHONE.
5. **The chin**: LET THE KING SEE in spaced capitals at the left; at the right the options button, a 46px paper ring
   with an ink edge and the three thin lines. It opens today's menu (Export payment history, Import/Export app data,
   Crew logging). No green light on the chin, no options button in the top bar.
6. **The app's colours stay**: green screen for the one big number of a screen (CASH ON HAND on Runway, TOTAL DEBT on
   Priority, ABOVE YOUR FLOOR on Floor: a green card with an ink edge and one hard flat shadow), green for a done tick;
   tangerine `#FF8A3D` for the main button of a set and the LATE mark; mango `#FFD100` for counts, the NEW mark on a
   crew entry, debt number 1 and the floor marker. Ink `#313D45`, no true black.
7. **One button family**: square word buttons (1.5px ink edge, 4px corners, capitals, 44px tall), the main one filled
   tangerine. No pills, no underlined buttons, no yellow bars, no floating + ADD BILL over the list.
8. **Quiet rows**: a row shows a tick ring, the name, one dim line (the date), the amount and at most one mark. No
   edit/delete buttons and no stacked tags on a row. Tapping a row opens its actions under it in an even grid of two
   (Bills: PAID IN FULL, PAID MINIMUM, CHANGE, DELETE, with one dim line for full, minimum and paid from); tapping it
   again or another row closes it. "Add a bill / income / account" is a plain line with a thin plus at the top of its list.
   Paid and Came in are folded lines.
9. **Priority**: numbers in rings, thin line arrows in small square buttons to move a debt within its group (none
   when it is alone in its group). No solid triangle glyphs. SUGGEST AN ORDER is a word button under the list.
10. **Floor**: the big number is how far the leftover is above the floor, with the bar from the mock (dot ground, the
    floor as a mango marker, tiny labels). YOUR FLOOR with a CHANGE button under it, then the bills that would put
    him under.
11. **Sheets and pop-ups** (add and edit forms, the weekly bills pop-up, Crew logging, which account, MOVING IN?): same
    screen, same parts, same button family. Not in the mock: draw them from the same parts and show him screenshots.
12. **On a computer**: the case fills the window and the screen stays one centred column (520px at most), as the app
    is one column today. A wider layout is not designed yet: don't invent one.

## Bugs to fix on the way

- At 521px and wider, `#bottomBar` sits about 60px right of the page (`left: 50%` with `margin: 0 auto` and
  `transform`). The bar goes away in this build; make sure nothing else carries the same rule.
- `hub.json` still says "Runway" and "A small web app.": name it Let The King See with a real line.

## Keep

- Every id the tests and the crew logging use (`#tabbar .tab[data-screen]`, `#menuBtn`, `#crewStatus`, `#crewNote`,
  the form ids), or change the tests with them. Data, `lib/` logic and the move screen: untouched.
- The phone edge rule from taste.md: `viewport-fit=cover`, `html`, `body` and `theme-color` the case's beige, no
  rubber band, the case runs under the notch and the home bar, nothing but beige in the top safe area.
- 44px taps, readable contrast, no emoji, plain words, files under 300 lines, a new cache name in `sw.js`.
- Never an amount, name or key of his in this repo.

## Done when

`npm test` and `npm run test:e2e` pass, the Second Look rules in `secondlook.json` hold, and a fresh session that did
not build it has opened the app at phone size and at 1280 wide, used all five tabs and the options button, and
compared its screenshots with the five mock pictures. Then merge to `main` and push (Pages publishes it), and note
the new look in `CLAUDE.md`. If any part fails, stalls or is skipped, say so plainly at the end.
