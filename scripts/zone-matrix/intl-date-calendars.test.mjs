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
  probeLibrary,
  RECORD_FILE,
  recordCalendars,
  sourceHash,
  SWEEPS,
} from "./intl-date-calendars.mjs";
import { ADAPTERS } from "./probe/run.mjs";

const pad = (n) => String(n).padStart(2, "0");
const SAMPLES = { persian: 3000, japanese: 2192, chinese: 201, indian: 24000 };

/**
 * A reference whose calendars are all unlike the Gregorian reading: a calendar year is the ISO year
 * less 1000 (a Japanese era year, less 2018 and in Reiwa), month and day alike.
 */
const reference = {
  PlainDate: {
    from(arg) {
      if (typeof arg === "string") return fakeDay(arg);
      const { year, eraYear, month, day } = arg;
      const iso = isoOf(
        year === undefined ? eraYear + 2018 : year + 1000,
        month,
        day,
      );
      return { withCalendar: () => ({ toString: () => iso }) };
    },
    compare: (a, b) => (a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : 0),
  },
};
const isoOf = (year, month, day) =>
  `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;
const partsOf = (iso) => iso.split("-").map(Number);
/** The fields the fake calendars give an ISO date. */
const fieldsOf = (iso) => {
  const [year, month, day] = partsOf(iso);
  return { era: "reiwa", eraYear: year - 2018, year: year - 1000, month, day };
};
function fakeDay(iso) {
  return {
    iso,
    toString: () => iso,
    add: () =>
      fakeDay(Temporal.PlainDate.from(iso).add({ days: 1 }).toString()),
    withCalendar: () => fieldsOf(iso),
  };
}

/** A calendar API that agrees with `reference` everywhere, with a hook for each way to differ. */
const agreeing = (changes = {}) => ({
  option: "{ calendar: id }",
  build: (_calendar, { year, eraYear, month, day }) =>
    isoOf(year === undefined ? eraYear + 2018 : year + 1000, month, day),
  read: (_calendar, iso) => fieldsOf(iso),
  ...changes,
});

/** A library with no option, or one that ignores it: the fields read back as the Gregorian date. */
const gregorianReading = (changes = {}) => ({
  option: null,
  plain: "plainDate(date)",
  build: (_calendar, { year, eraYear, month, day }) =>
    isoOf(year ?? eraYear, month, day),
  read: (_calendar, iso) => {
    const [year, month, day] = partsOf(iso);
    return { era: null, year, eraYear: year, month, day };
  },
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

test("counts the years Nowruz is a day late when built, and names the first and the last", () => {
  const adapter = agreeing({
    build: (calendar, fields) => {
      const text = agreeing().build(calendar, fields);
      return calendar === "persian" && [5, 9].includes(fields.year)
        ? text.replace("-01-01", "-01-02")
        : text;
    },
  });
  const { persian } = probeLibrary(adapter, reference);
  assert.equal(persian.differ, 2);
  assert.deepEqual(persian.first, {
    sample: "1005-01-01",
    fields: "0005-01-01",
    failed: ["build"],
    build: { gives: "1005-01-02", expected: "1005-01-01" },
  });
  assert.equal(persian.last.sample, "1009-01-01");
});

test("counts a sample once when only the read is wrong, and names the direction", () => {
  const adapter = agreeing({
    read: (calendar, iso) => {
      const fields = agreeing().read(calendar, iso);
      return calendar === "indian" && iso.startsWith("1003-02")
        ? { ...fields, day: fields.day + 1 }
        : fields;
    },
  });
  const { indian } = probeLibrary(adapter, reference);
  assert.equal(indian.differ, 1);
  assert.deepEqual(indian.first, {
    sample: "1003-02-01",
    fields: "0003-02-01",
    failed: ["read"],
    read: { gives: "0003-02-02", expected: "0003-02-01" },
  });
});

test("a sample wrong both ways records both answers", () => {
  const adapter = agreeing({
    build: () => "1999-09-09",
    read: () => ({ year: 1, month: 1, day: 1 }),
  });
  const { chinese } = probeLibrary(adapter, reference);
  assert.equal(chinese.differ, SAMPLES.chinese);
  assert.deepEqual(chinese.first.failed, ["build", "read"]);
  assert.equal(chinese.first.build.gives, "1999-09-09");
  assert.equal(chinese.first.read.gives, "0001-01-01");
});

test("counts every day whose era or era year differs when read, early Meiji", () => {
  const adapter = agreeing({
    read: (_calendar, iso) =>
      iso >= "1870"
        ? {
            ...fieldsOf(iso),
            era: "meiji",
            eraYear: Number(iso.slice(0, 4)) - 1867,
          }
        : fieldsOf(iso),
  });
  const { japanese } = probeLibrary(adapter, reference);
  assert.equal(japanese.differ, 1461);
  assert.deepEqual(japanese.first, {
    sample: "1870-01-01",
    fields: "reiwa -148-01-01",
    failed: ["read"],
    read: { gives: "meiji 3-01-01", expected: "reiwa -148-01-01" },
  });
  assert.equal(japanese.last.sample, "1873-12-31");
});

test("no option: the Gregorian reading of both answers is kept", () => {
  const { persian, japanese } = probeLibrary(gregorianReading(), reference);
  assert.deepEqual(persian, {
    supported: false,
    reason: "no-option",
    call: "plainDate(date)",
    asked: "persian 2024-03-20",
    got: "built 1024-03-20, read 2024-03-20",
    expected: "built 2024-03-20, read 1024-03-20",
  });
  assert.equal(japanese.reason, "no-option");
  assert.equal(japanese.got, "built 0006-03-20, read 2024-03-20");
});

test("no option and an answer that is not the Gregorian reading throws", () => {
  assert.throws(
    () =>
      probeLibrary(gregorianReading({ build: () => "1999-09-09" }), reference),
    /no calendar option/,
  );
  assert.throws(
    () =>
      probeLibrary(
        gregorianReading({ read: () => ({ year: 1, month: 1, day: 1 }) }),
        reference,
      ),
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

test("a RangeError in both directions on the canary is `rejects`, and the message is kept", () => {
  const refuse = () => {
    throw new RangeError("unknown calendar");
  };
  const adapter = agreeing({
    build: (calendar, fields) =>
      calendar === "chinese" ? refuse() : agreeing().build(calendar, fields),
    read: (calendar, iso) =>
      calendar === "chinese" ? refuse() : agreeing().read(calendar, iso),
  });
  const { chinese, persian } = probeLibrary(adapter, reference);
  assert.equal(chinese.reason, "rejects");
  assert.equal(chinese.got, "unknown calendar");
  assert.equal(chinese.call, '{ calendar: "chinese" }');
  assert.equal(persian.supported, true);
});

test("a RangeError in one direction only is a sweep, every sample a throw", () => {
  const adapter = agreeing({
    read: (calendar, iso) => {
      if (calendar === "chinese") throw new RangeError("leap month");
      return agreeing().read(calendar, iso);
    },
  });
  const { chinese } = probeLibrary(adapter, reference);
  assert.equal(chinese.supported, true);
  assert.equal(chinese.throws, SAMPLES.chinese);
  assert.deepEqual(chinese.first.failed, ["read"]);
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
  assert.equal(chinese.first.build.gives, "throws TypeError: no table");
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
    const meiji = adapters["js-temporal"].read("japanese", "1870-03-01");
    assert.deepEqual([meiji.era, meiji.eraYear], ["meiji", 3]);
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

test("GMT builds and reads each calendar's fields, Chinese included", async (t) =>
  native(t, async () => {
    const { gmt } = await calendarAdapters();
    // Temporal numbers Chinese years by the ISO year the year starts in: New Year 2024 fell on 2024-02-10.
    const newYear = { year: 2024, month: 1, day: 1 };
    assert.equal(gmt.build("chinese", newYear), "2024-02-10");
    const read = gmt.read("chinese", "2024-02-10");
    for (const [key, value] of Object.entries(newYear))
      assert.equal(read[key], value, `chinese ${key}`);
    const cases = [
      ["persian", { year: 1403, month: 1, day: 1 }],
      ["japanese", { era: "reiwa", eraYear: 6, month: 3, day: 20 }],
      ["indian", { year: 1945, month: 12, day: 30 }],
    ];
    for (const [calendar, fields] of cases) {
      assert.equal(gmt.build(calendar, fields), "2024-03-20", calendar);
      const read = gmt.read(calendar, "2024-03-20");
      for (const [key, value] of Object.entries(fields))
        assert.equal(read[key], value, `${calendar} ${key}`);
    }
  }));

test("the committed record is this probe's output, on the installed libraries", async (t) =>
  native(t, async () => {
    const committed = JSON.parse(readFileSync(RECORD_FILE, "utf8"));
    assert.equal(committed.sourceSha256, sourceHash());
    const fresh = await recordCalendars();
    // GMT is measured from this repo's own build, and every release PR's `changeset version` moves
    // its version with no code change. The record keeps the version it was measured on; what it
    // found must still match.
    fresh.libraries.gmt.version = committed.libraries.gmt.version;
    // The Node patch release that measured it is not part of what it found.
    assert.deepEqual(
      { ...committed, node: null, icu: null },
      { ...fresh, node: null, icu: null },
    );
  }));
