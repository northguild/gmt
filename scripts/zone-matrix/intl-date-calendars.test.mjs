/**
 * Tests of the calendar probe. Run: `node --test` in `scripts/zone-matrix`.
 *
 * - the verdicts and counts against fake libraries, one per kind, so each cell and each first
 *   difference is known;
 * - on Node 26, the real adapters: the zone probe's ids, the polyfill's own `Temporal`, the facts
 *   the Dox slides state, and the committed record being the probe's own current output.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  calendarAdapters,
  NoFields,
  probeLibrary,
  RECORD_FILE,
  recordCalendars,
  sourceHash,
  SWEEPS,
} from "./intl-date-calendars.mjs";
import { ADAPTERS } from "./probe/run.mjs";

const pad = (n) => String(n).padStart(2, "0");
const SAMPLES = { persian: 3000, japanese: 2192, chinese: 201, indian: 24000 };

/** A reference whose calendars are all unlike the Gregorian reading: fields give `year + 1000`, day + 10. */
const reference = {
  PlainDate: {
    from(arg) {
      if (typeof arg === "string") return fakeDay(arg);
      const { year, month, day } = arg;
      const iso = `${String(year + 1000).padStart(4, "0")}-${pad(month)}-${pad(day + 10)}`;
      return { withCalendar: () => ({ toString: () => iso }) };
    },
    compare: (a, b) => (a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : 0),
  },
};
function fakeDay(iso) {
  const [year] = iso.split("-").map(Number);
  return {
    iso,
    toString: () => iso,
    add: () =>
      fakeDay(Temporal.PlainDate.from(iso).add({ days: 1 }).toString()),
    withCalendar: () => ({ era: "reiwa", eraYear: year - 2018 }),
  };
}

/** A calendar API that agrees with `reference` everywhere, with a hook for each way to differ. */
const agreeing = (changes = {}) => ({
  option: "{ calendar: id }",
  build: (_calendar, { year, month, day }) =>
    `${String(year + 1000).padStart(4, "0")}-${pad(month)}-${pad(day + 10)}`,
  read: (_calendar, iso) => ({
    era: "reiwa",
    eraYear: Number(iso.slice(0, 4)) - 2018,
  }),
  ...changes,
});

/** A library with no option, or one that ignores it: the fields read back as the Gregorian date. */
const gregorianReading = (changes = {}) => ({
  option: null,
  plain: "plainDate(date)",
  build: (_calendar, { year, month, day }) =>
    `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`,
  read: (_calendar, iso) => ({ era: null, eraYear: Number(iso.slice(0, 4)) }),
  ...changes,
});

test("a calendar API that agrees records no difference, over every sample of each sweep", () => {
  const cells = probeLibrary(agreeing(), reference);
  for (const [calendar, samples] of Object.entries(SAMPLES))
    assert.deepEqual(
      cells[calendar],
      {
        supported: true,
        samples,
        differ: 0,
        throws: 0,
        first: null,
        last: null,
      },
      calendar,
    );
});

test("counts the years Nowruz is a day late, and names the first and the last", () => {
  const adapter = agreeing({
    build: (calendar, fields) => {
      const text = agreeing().build(calendar, fields);
      return calendar === "persian" && [5, 9].includes(fields.year)
        ? text.replace("-11", "-12")
        : text;
    },
  });
  const { persian } = probeLibrary(adapter, reference);
  assert.equal(persian.differ, 2);
  assert.deepEqual(persian.first, {
    sample: "0005-01-01",
    gives: "1005-01-12",
    expected: "1005-01-11",
  });
  assert.equal(persian.last.sample, "0009-01-01");
});

test("counts every day whose era or era year differs, early Meiji", () => {
  const adapter = agreeing({
    read: (_calendar, iso) =>
      iso >= "1870"
        ? { era: "meiji", eraYear: Number(iso.slice(0, 4)) - 1867 }
        : agreeing().read(_calendar, iso),
  });
  const { japanese } = probeLibrary(adapter, reference);
  assert.equal(japanese.differ, 1461);
  assert.deepEqual(japanese.first, {
    sample: "1870-01-01",
    gives: "meiji 3",
    expected: "reiwa -148",
  });
  assert.equal(japanese.last.sample, "1873-12-31");
});

test("no option: the Gregorian reading of the asked fields is the answer, kept", () => {
  const { persian, japanese } = probeLibrary(gregorianReading(), reference);
  assert.deepEqual(persian, {
    supported: false,
    reason: "no-option",
    call: "plainDate(date)",
    asked: "persian 1403-01-01",
    got: "1403-01-01",
    expected: "2403-01-11",
  });
  assert.equal(japanese.reason, "no-option");
  assert.equal(japanese.got, "2024");
});

test("no option and an answer that is not the Gregorian reading throws", () => {
  assert.throws(
    () =>
      probeLibrary(gregorianReading({ build: () => "1999-09-09" }), reference),
    /no calendar option/,
  );
});

test("an option that answers Gregorian is `gregorian`, with the calendar it names", () => {
  const luxonLike = gregorianReading({ option: "{ outputCalendar: id }" });
  const { chinese } = probeLibrary(luxonLike, reference);
  assert.equal(chinese.reason, "gregorian");
  assert.equal(chinese.call, '{ outputCalendar: "chinese" }');
  assert.ok(!("gotCalendar" in chinese));
  const named = probeLibrary(
    { ...luxonLike, calendarName: () => "gregory" },
    reference,
  );
  assert.equal(named.persian.gotCalendar, "gregory");
});

test("a RangeError on the canary is `rejects`, and the message is kept", () => {
  const adapter = agreeing({
    build: (calendar, fields) => {
      if (calendar === "chinese") throw new RangeError("unknown calendar");
      return agreeing().build(calendar, fields);
    },
  });
  const { chinese, persian } = probeLibrary(adapter, reference);
  assert.equal(chinese.reason, "rejects");
  assert.equal(chinese.got, "unknown calendar");
  assert.equal(chinese.call, '{ calendar: "chinese" }');
  assert.equal(persian.supported, true);
});

test("an API with no calendar fields is `no-fields`, and says what it gave", () => {
  const adapter = agreeing({
    read: (calendar, iso) => {
      throw new NoFields(`${iso}[u-ca=${calendar}]`);
    },
  });
  const { japanese } = probeLibrary(adapter, reference);
  assert.equal(japanese.reason, "no-fields");
  assert.equal(japanese.got, "2024-03-20[u-ca=japanese]");
});

test("samples that throw are differences, and are counted as throws", () => {
  const adapter = agreeing({
    build: (calendar, fields) => {
      if (calendar === "chinese") throw new TypeError("no table");
      return agreeing().build(calendar, fields);
    },
  });
  const { chinese } = probeLibrary(adapter, reference);
  assert.equal(chinese.supported, true);
  assert.equal(chinese.differ, SAMPLES.chinese);
  assert.equal(chinese.throws, SAMPLES.chinese);
  assert.equal(chinese.first.gives, "throws TypeError: no table");
});

test("the sweeps are the ones the record states", () => {
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(SWEEPS).map(([k, v]) => [k, [v.from, v.to]]),
    ),
    {
      persian: ["1", "3000"],
      japanese: ["1868-01-01", "1873-12-31"],
      chinese: ["1900", "2100"],
      indian: ["1", "2000"],
    },
  );
});

const native = (t, fn) =>
  globalThis.Temporal ? fn() : t.skip("needs a Node with Temporal built in");

test("the ids are the zone probe's, and each library's name and version are its adapter's", async (t) =>
  native(t, async () => {
    const record = await recordCalendars();
    assert.deepEqual(Object.keys(record.libraries), ADAPTERS);
    for (const id of ADAPTERS) {
      const adapter = (await import(`./probe/adapters/${id}.mjs`)).default;
      assert.equal(record.libraries[id].name, adapter.name);
      assert.equal(record.libraries[id].version, adapter.version);
    }
  }));

test("temporal-polyfill is measured on its own code, never the host's Temporal", async (t) =>
  native(t, async () => {
    for (const entry of [
      "temporal-polyfill/implementation",
      "temporal-polyfill/full/implementation",
    ])
      assert.notEqual(
        (await import(entry)).Temporal,
        globalThis.Temporal,
        entry,
      );
    for (const file of [
      "probe/adapters/temporal-polyfill.mjs",
      "intl-date-calendars.mjs",
    ])
      assert.doesNotMatch(
        readFileSync(new URL(file, import.meta.url), "utf8"),
        /from "temporal-polyfill(\/full)?"/,
        file,
      );
    assert.ok((await calendarAdapters())["temporal-polyfill"]);
  }));

test("the facts the years and day-off slides state hold through the same adapters", async (t) =>
  native(t, async () => {
    const adapters = await calendarAdapters();
    const nowruz = { year: 1503, month: 1, day: 1 };
    // fullcalendar/temporal-polyfill#127, fixed in 1.0.9.
    assert.equal(
      adapters["temporal-polyfill"].build("persian", nowruz),
      adapters["js-temporal"].build("persian", nowruz),
    );
    // js-temporal/temporal-polyfill#368: 1870-03-01 as Meiji 3, where native Temporal says CE.
    assert.deepEqual(adapters["js-temporal"].read("japanese", "1870-03-01"), {
      era: "meiji",
      eraYear: 3,
    });
    // fullcalendar/temporal-polyfill#128: Chinese New Year 2027, native Temporal 2027-02-06.
    const year2027 = { year: 2027, month: 1, day: 1 };
    assert.equal(
      adapters["temporal-polyfill"].build("chinese", year2027),
      "2027-02-07",
    );
    assert.equal(
      globalThis.Temporal.PlainDate.from({ calendar: "chinese", ...year2027 })
        .withCalendar("iso8601")
        .toString(),
      "2027-02-06",
    );
  }));

test("the committed record is this probe's output, on the installed libraries", async (t) =>
  native(t, async () => {
    const committed = JSON.parse(readFileSync(RECORD_FILE, "utf8"));
    assert.equal(committed.sourceSha256, sourceHash());
    // The Node patch release that measured it is not part of what it found.
    assert.deepEqual(
      { ...committed, node: null, icu: null },
      { ...(await recordCalendars()), node: null, icu: null },
    );
  }));
