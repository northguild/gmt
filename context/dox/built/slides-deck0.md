# Deck 0, "Give Me Temporal"

The first deck's outline and the motion only it uses. The stage, presenter view, shared slide parts
and venue runbook are in [slides.md](slides.md); the rules that bind every change are in
[index.md](index.md).

## The deck's outline

Deck 0 runs 23¼ minutes and 5 for questions; `scripts/slides-built.test.ts` holds the sum and
`slides/give-me-temporal/built.test.ts` holds the order (`OUTLINE`). Each build holds one idea: at
most three short lines, a table, chart, code block or run counting as one, with the slide's title,
headings and kicker as labels; the rest is in the speaker notes (`deck0.browser.test.ts` steps
through every build and counts what is drawn). The talk opens on the audience (`audience`: "Do you write
code?", "What do you do?", then the shout title; no live poll), then the date in three slides:
`date-hour` (one wall-clock hour, `DATE_HOUR`), `date-day` (`DATE_DAY`) and `date-stack` (the
libraries that stack on `Date`, a `LayerStack` that adds one layer per build, from `date-stack.ts`).
It then states the catch-all problem (`catch-all`, `agent-answer`, `moment`, `kinds`), five
experiments (`experiment-gaps`, `-overlaps`, `-host`, `-odd`, `-calendars`) and `one-clock`.
`temporal` names the stand-ins (`STAND_INS`, derived from the zone probe). Five bug slides follow
(`abort`, `years`, `day-off`, `manila`, `engines`), then the scoreboard, `why-not-temporal`,
`why-gmt`, GMT, `familiar`, `beyond` (precision, then the industry layers, then every layer), `guards`,
`lint`, the tools, `qa` and `thanks`. `spare-size` sits after `thanks` with no minutes and is
reached only by a jump. The opening's questions are `opening.json`; deck content never lives in
shared code.

- **A bug is two builds** (`BugFlow`, `from` is the first build number): the bug, then the
  filing (`FilingReceipt`). The GMT fixes follow, one build per bug (`GmtStep`, `from` is the first
  build number): one call and its result, with no receipts. Manila has one bug and so one call.
- **An experiment slide is a `Swap` of three builds** (`ExperimentFrame`): the question, the figure,
  then an example. The plain restatement and the fine print are in the notes.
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
  GMT does not support a calendar on the slide. The footnote is `nextCalendars`, the calendars GMT
  adds next (`NEXT_CALENDARS`, which Temporal has no id for); the speaker note reads the same line.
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
