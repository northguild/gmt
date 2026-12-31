# Deck 0, "Give Me Temporal"

The first deck's outline and the motion only it uses. The stage, presenter view, shared slide parts
and venue runbook are in [slides.md](slides.md); the rules that bind every change are in
[index.md](index.md).

## The deck's outline

Deck 0 runs 23¼ minutes and 5 for questions; `scripts/slides-built.test.ts` holds the sum and
`slides/give-me-temporal/built.test.ts` holds the order (`OUTLINE`). A small slide shows everything at once, with no builds. Where a slide holds too much for one
screen, each press adds to it (a `Stack`) and never replaces; only a new topic (the next bug, the next
claim) clears the screen (a `Swap`). The talk takes at most `MAX_PRESSES` presses (`deck0.browser.test.ts`
holds the bound, and that no build hides what an earlier build of its topic showed). The speaker's notes are never read on stage: every fact a listener needs is on the slide, and the notes only repeat it. The talk opens on the audience (`audience`: "Do you write
code?", "What do you do?", then the shout title; no live poll), then the date in two slides, `date-hour` (one wall-clock hour, `DATE_HOUR`) and `date-day` (`DATE_DAY`).
`agent-answer` shows the question, then the four agents' code and answers, then one picture
(`AgentQuote` `part="picture"`): a row per agent with its code size as a bar, its Helsinki answer as a chip (the grade is the owner's
`outcome` from the transcript, never worked out here; a thrown message is cut short by `shortError`, the whole text in the chip's `title`), and a strip of
one mark per machine zone, the same colour for the same answer. `moment` (the 2020 and the 17 August 2026 maintainer quotes side by side, with every quoted fragment and its source link; one press adds the download bars under them, set small so the quotes stay) follows, then `hidden-bugs`, `hidden-zones` and `hidden-pipeline` (`HIDDEN_BUGS` in `hidden-bugs.ts`: how to find date bugs a one-zone test run hides, one step a slide with no press, so no step hides another and the talk keeps its press limit: check every date with an exact `expect`; the time now in the company's zone, UTC, Pacific/Apia and Pacific/Niue, ticking live (the `zones` visual, `live-zones.ts`), where Apia and Niue show the same time on different dates; the same zones as a CI matrix), then `date-stack` (the
libraries as a building's cross-section, a `DependencyDrawing` shown at once with no build: a "Your
code" band, a pillar per library, one cracked danger-coloured `Date` slab under the libraries that
keep a `Date`, the own-types library on its own footing, and the computer's clock and time zone as
the ground every column touches; data from `date-stack.ts`). `what-temporal` follows (`WHAT_TEMPORAL`, `NATIVE_NODE`, `WHAT_ASKED` in `content.ts`): what Temporal is, with the
same question asked of native Temporal on the Node release that ships it. Four zone experiments (`experiment-gaps`,
`-overlaps`, `-host`, `-odd`) follow, then the calendars experiment (`experiment-calendars`, the fifth; its number is counted from the probe's experiments), then `one-clock`, the wall summing all five;
`temporal` then lists five positioning claims under the clock reveal (`Positioning`, lines from `positioning.ts`: a replacement for `Date`; for the legacy date libraries with the mapped-call count, saying "complete" only when every listed call is mapped; safer than Temporal and its polyfills with the canary count; nanosecond precision; the industry layers), each with a tick and a small evidence line, on the `stagger` kind with no press. No library is named on it or on `what-temporal`, which says only where Temporal is built in. The talk then names the
library (`what-gmt`, titled "Why the name GMT?": the venue's time written the familiar way, "14:05 GMT+2", read live with gmt by `lib/slides/zone-label.ts`, under a gloss of what GMT and "GMT+2" mean and the BBC World Service giving the time in GMT, and two recorded lines for how JavaScript prints it (`GMT_JS`: `String(new Date(...))` as recorded text, `Intl.DateTimeFormat` with `timeZoneName: "shortOffset"` computed with gmt); one press grows the letters G, M and T into "Give Me Temporal", the time and offset fading back; the handout and a screen reader read both lines; it fits at press 1 at every window). `parity` (`Parity`) follows: the count of test runs on every pull request (`BigNumber`), the tests × Node versions × time zones that make it, and one `BarRows` of the calls each library's migration map maps to GMT. Nine edge-case slides follow, one bug each
(`abort`, `week-year`, `years`, `meiji`, `indian`, `day-off`, `new-moon`, `manila`, `engines`); each opens with a `Kicker` "Edge case n of N · topic" from `EDGE_CASES` (`edge-cases.ts`, `edgeCaseKicker`), and the experiment slides use the same `Kicker`. Then the scoreboard, `gmt` (the Helsinki question answered, with two presses that put the clock on the gap's either side), `why-not-temporal`,
`why-gmt` (`WhyGmt`: three claims with no press: zero known bugs as a `BigNumber` hero, a good and a bad input through one strict function, nanoseconds printed with the extra digits marked; the numbers are read from `gmt-stats`), `familiar`, `beyond` (precision, then one press adds the industry layers with every layer's icon), `guards` (titled "Weekly Canaries": one canary per small test, grouped by bug on one regular grid, each group named by a two-to-four-word topic from `CANARY_TOPICS` (`canaries.ts`), with "Firefox only" or similar under a bug that shows in some engines or releases alone; the groups come in on the `stagger` kind, yellow while the bug shows, grey when the test passes),
`lint`, the tools, `qa` and `thanks`. `spare-size` sits after `thanks` with no minutes and is
reached only by a jump. The opening's questions are `opening.json`; deck content never lives in
shared code.

- **`familiar` has one press** (`Stack`): the three libraries' names beside GMT's calls, then the stack slides up to `SiblingMatrix`: GMT's parallel siblings, one row per
  kind (`Date`, `Time`, `DateTime`, `Zoned`, `Utc`, `Unix`) and one column per job (`add`, `diff`, `startOf`), every function written job then kind. Each row shows an input in that
  kind's own format; each cell shows the call's value, run at build time (`siblings.ts`). The rows come in one after another on the shared frame loop
  (`data-visual="stagger"` in `lib/slides/bug-visuals.ts`), and all at once under reduced motion.
- **A stack slides up onto the top of a piece.** `lib/slides/build-stack.ts` moves a column up to the top of the first reached piece that leaves the newest one ending at the foot, so no piece is left half shown; a piece taller than the room alone ends at the foot.
- **A bug is one slide and no press** (`BugFlow`): a plain sentence, the cause in one line, the
  wrong result in red beside GMT's right result in green, and the filings as small tags
  (`FilingReceipt`). `new-moon` ("Why Chinese New Year is a day late") follows `day-off` on the Moon with `NewMoonPanel`: the rule, a time line on Shanghai's clock with the new moon at 23:56 on one side of midnight and a day late on the other, the filing and GMT's day; its time-lapse plays on arrival. `manila` keeps its
  lapse and `JumpPages`. `deck0.browser.test.ts` checks each bug slide has no build and fits the body at 1440 x 900.
- **An experiment slide is a `Stack`** (`ExperimentFrame`): the question, the fed line and the
  figure at once, and one press adds the example under the figure. The plain restatement shows under the fed line, the example's notes inside the example; the
  fine print is in the notes.
- **The stage stays calm.** Only `temporal` spins its clock. A time-lapse is a single-zone jump over
  `JUMP_WINDOW_HOURS` (1 h) or the two hours up to a fixed instant (`newmoon`); every lapse takes
  `LAPSE_MS` (24 s), or longer where `MAX_SUN_RATE` caps the sun. The stage tag reads "Time-lapse" while it runs; the second hand is
  hidden, not frozen.
- **`one-clock`** is six cards, one per library that is not Temporal (`wall-pages.json`), and each
  breaks into the clock. A card's caption is `wallScores(id)` in `wall.ts`: the total wrong of the
  zone answers, a row per zone experiment and one naming the calendars it gets wrong, read from
  the zone probe and the calendar record. On the stage the caption sits under its pane, never over
  it, and the address and date are for screen readers only. Each capture is a 16:10 `clip` of the
  page in `wall-pages.json`, around the site's mark, so the mark fills the pane. The wall watches
  each card and its parent, so a pane follows a card that only moves when a caption grows. Stepping
  on breaks the wall in front of the clock: no shard fades, every one is pulled into the clock on a
  clockwise spiral (`sinkPose` in `shards.ts`), and the clock cracks as they land (`SINK_MS`).
- **`experiment-calendars`** runs every zone-probe library, GMT included, through one calendar
  runner against native Temporal. Every sample is an ISO date, and each library answers two ways
  through its own public API: build a date from the reference fields (native Temporal's: era,
  era year, month, day for Japanese, whose era changes inside its sweep; year, month, day for the
  rest) and read the fields of the date. A library is "supported" for a calendar when both come
  back as values; formatting alone does not count. A sample is wrong when either way differs or
  throws. The verdict is the
  probe's measurement, `intl-date-calendars.json` (`calendars.ts` reads it), never typed. A cell
  says "✓ Pass" (green), "N wrong" (danger ink) or "Not supported"; each header carries its
  sweep size as a `DeckTable` `[label, note]` column. Libraries with no calendar share one row.
  GMT keeps its own row, measured like the others through its calendar field functions
  (`buildCalendarDateFrom{Year,Era}` and the `parse*FromCalendarDate` readers); the build fails if
  GMT does not support a calendar on the slide. The footnote is `moreCalendars`: how many
  calendars GMT computes that Temporal does not cover, with a few names, both worked out from the
  code (`GMT_CALENDARS`, `data/calendar-coverage.ts`); the speaker note reads the same line. `calendars.test.ts` fails a slide
  that says a shipped calendar is still to come.
- **`thanks`** shows four QR codes in a 2x2 grid: LinkedIn, NorthGuild, GitHub (the GitHub mark) and
  Portfolio (a cathedral line mark drawn by `qr.ts`).

## Earth clock sweep

The Earth clock never fades in. Its hands show at 00 from the first frame. On first read, unlock
and lock they sweep the short way round (`lib/slides/hand-sweep.ts`: `sweepHands`, `turnsBetween`,
`rolled`, `typedCount`) in order hour, minute, second, each easing out, on the deck's one frame loop
(`play`). As the hour hand lands the date rolls and the offset types in, one character at a time.
`sweepHands` knows no markup: the caller's `draw` writes the angles. Build instants (`clockAt`) and
reduced motion snap, with no sweep. `src/test/held-frames.ts` holds frames so a test can step the
sweep.

## Camera at a place

A `near` place glides: `setZoom` takes a `durationMs` and `flyTo` takes a `pace`. At the pole the
Earth fades out under the clock with no hop and no lift.
