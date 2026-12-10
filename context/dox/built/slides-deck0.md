# Deck 0, "Give Me Temporal"

The first deck's outline and the motion only it uses. The stage, presenter view, shared slide parts
and venue runbook are in [slides.md](slides.md); the rules that bind every change are in
[index.md](index.md).

## The deck's outline

Deck 0 runs 22 minutes and 5 for questions; `scripts/slides-built.test.ts` holds the sum and
`slides/give-me-temporal/built.test.ts` holds the order (`OUTLINE`). The talk opens on the audience
(`audience`, a show of hands, no live poll; `shout`), states the catch-all problem
(`catch-all`, `agent-answer`, `agents`), then the date kinds, five experiments (`experiment-gaps`,
`-overlaps`, `-host`, `-odd`, `-calendars`) and `one-clock`. Five bug slides follow (`abort`,
`years`, `day-off`, `manila`, `engines`), then the scoreboard, `why-not-temporal`, GMT, the tools,
`qa` and `thanks`. `spare-size` sits after `thanks` with no minutes and is reached only by a jump.
The opening's questions and rows are `opening.json`; deck content never lives in shared code.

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
  (`buildCalendarDateFrom{Year,Era}` and the `parse*FromCalendarDate` readers). A calendar GMT
  refuses (Chinese) is "Not supported" with a footnote mark, and `gmtWhy()` gives the reason: the
  build fails if GMT is unsupported with no reason, or if the Chinese reason's filing or polyfill
  count goes stale. The footnote ends with `nextCalendars`, the calendars GMT adds next
  (`NEXT_CALENDARS`, which Temporal has no id for); the speaker note reads the same line.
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
