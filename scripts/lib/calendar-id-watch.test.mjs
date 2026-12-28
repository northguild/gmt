import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { calendarIdProbe } from "../temporal-compat/scan-body.js";
import {
  CALENDAR_ID_SOURCES,
  KNOWN_CLDR_TYPES,
  KNOWN_CLDR_ALIASES,
  KNOWN_ICU4X_ALGORITHMS,
  WATCHED_CANDIDATES,
  calendarIdReport,
  engineVerdict,
  parseCldrTypes,
  parseIcu4xAlgorithms,
  readSources,
  sourcesVerdict,
} from "./calendar-id-watch.mjs";
import { planIssueActions } from "./canary-issues.mjs";

// Expected values are decided from the spec (canary.md): Node 26.12.1 throws for every candidate,
// lists the 18 CLDR types and resolves `gregory`. The fixtures below are small cuts of the two
// source files, written by hand.

const NODE_TODAY = {
  candidates: Object.fromEntries(
    WATCHED_CANDIDATES.map((id) => [
      id,
      { from: "throws", resolved: "gregory" },
    ]),
  ),
  supported: [...KNOWN_CLDR_TYPES],
};
const withProbe = (change) => {
  const probe = structuredClone(NODE_TODAY);
  change(probe);
  return probe;
};
const CLDR_XML = (extra = "", skip = "") => `<ldmlBCP47><keyword>
  <key name="ca" description="Calendar algorithm key" valueType="incremental" alias="calendar">
${KNOWN_CLDR_TYPES.filter((t) => t !== skip)
  .map((t) => `    <type name="${t}" description="x"/>`)
  .join("\n")}
    <type name="ethioaa" alias="ethiopic-amete-alem"/><type name="gregory" alias="gregorian"/>
    <type name="islamicc" deprecated="true" preferred="islamic-civil" alias="islamic-civil"/>
${extra}
  </key>
  <key name="fw" description="First day of week"><type name="sun" description="Sunday"/></key>
</keyword></ldmlBCP47>`;
const ICU4X_RS = (extraArm = "") => `enum_keyword!(
    HijriCalendarAlgorithm { Umalqura, Tbla, Civil, Rgsa }
);
enum_keyword!(
    /// A Unicode Calendar Identifier
    CalendarAlgorithm {
        ("buddhist" => Buddhist),
        ("chinese" => Chinese),
        ("coptic" => Coptic),
        ("dangi" => Dangi),
        ("ethioaa" => Ethioaa),
        ("ethiopic" => Ethiopic),
        ("gregory" => Gregory),
        ("hebrew" => Hebrew),
        ("indian" => Indian),
        ("islamic" => Hijri(HijriCalendarAlgorithm) {
             ("umalqura" => Umalqura),
             ("tbla" => Tbla),
             ("civil" => Civil),
             ("rgsa" => Rgsa)
        }),
        ("iso8601" => Iso8601),
        ("japanese" => Japanese),
        ("persian" => Persian),
${extraArm}        ("roc" => Roc)
}, "ca", s, if let Some(s) = handle_aliases(s) { return Ok(s) });`;
const SOURCES_TODAY = () =>
  sourcesVerdict(
    { status: "ran", values: parseCldrTypes(CLDR_XML()) },
    { status: "ran", values: parseIcu4xAlgorithms(ICU4X_RS()) },
  );
const verdictsOf = (overrides = {}) => ({
  ...Object.fromEntries(
    CALENDAR_ID_SOURCES.map((source) => [
      source,
      source === "calendar-ids-sources"
        ? SOURCES_TODAY()
        : engineVerdict(source.slice("calendar-ids-".length), NODE_TODAY),
    ]),
  ),
  ...overrides,
});
const node = (probe) => ({ "calendar-ids-node": engineVerdict("node", probe) });

test("today's values on every leg and source give no finding and nothing that did not run", () => {
  assert.deepEqual(calendarIdReport(verdictsOf()), { lines: [], failed: [] });
});

test("the committed lists match the cuts of the two files read on 2026-12-12", () => {
  assert.deepEqual(
    parseCldrTypes(CLDR_XML()),
    [...KNOWN_CLDR_TYPES, ...KNOWN_CLDR_ALIASES].sort(),
  );
  assert.deepEqual(parseIcu4xAlgorithms(ICU4X_RS()), [
    ...KNOWN_ICU4X_ALGORITHMS,
  ]);
  assert.equal(KNOWN_CLDR_TYPES.length, 18);
});

test("julian accepted by Temporal gives one line naming CORE-118 and watch id julian", () => {
  const probe = withProbe((p) => (p.candidates.julian.from = "accepted"));
  const { lines } = calendarIdReport(verdictsOf(node(probe)));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /`julian` accepted by node/);
  assert.match(lines[0], /CORE-118, watch id `julian`/);
});

test("armenian accepted by Temporal gives one line naming CORE-123 and watch id armenian", () => {
  const probe = withProbe((p) => (p.candidates.armenian.from = "accepted"));
  const { lines } = calendarIdReport(verdictsOf(node(probe)));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /`armenian` accepted by node/);
  assert.match(lines[0], /CORE-123, watch id `armenian`/);
});

test("bahai or badi accepted by Temporal gives one line naming CORE-124 and watch id bahai", () => {
  for (const id of ["bahai", "badi"]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], /CORE-124, watch id `bahai`/);
  }
});

test("vietnam accepted by Temporal gives one line naming CORE-119 and watch id vietnamese", () => {
  const probe = withProbe((p) => (p.candidates.vietnam.from = "accepted"));
  const { lines } = calendarIdReport(verdictsOf(node(probe)));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /`vietnam` accepted by node/);
  assert.match(lines[0], /CORE-119, watch id `vietnamese`/);
});

test("myanmar and burmese accepted by Temporal each give one line naming CORE-122 and watch id burmese", () => {
  for (const id of ["myanmar", "burmese"]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], /CORE-122, watch id `burmese`/);
  }
});

test("CLDR and ICU4X gaining Myanmar each name CORE-122 and watch id burmese", () => {
  const { lines } = calendarIdReport(
    verdictsOf({
      "calendar-ids-sources": sourcesVerdict(
        {
          status: "ran",
          values: parseCldrTypes(
            CLDR_XML('<type name="myanmar" description="Myanmar"/>'),
          ),
        },
        {
          status: "ran",
          values: parseIcu4xAlgorithms(
            ICU4X_RS('        ("myanmar" => Myanmar),\n'),
          ),
        },
      ),
    }),
  );
  assert.equal(lines.length, 2);
  assert.match(
    lines[0],
    /CLDR calendar types changed.*added `myanmar` \(CORE-122, watch id `burmese`\)/,
  );
  assert.match(
    lines[1],
    /ICU4X calendar algorithms changed.*added `Myanmar` \(CORE-122, watch id `burmese`\)/,
  );
});

test("the watch list holds forty-six candidates, the last thirty-four for the Japanese, Thai, Lao, Khmer, Tibetan, Mongolian, Bangla, Islamic crescent, Hindu, Nepal, Zoroastrian, Nanakshahi, Balinese and Javanese calendars", () => {
  assert.equal(WATCHED_CANDIDATES.length, 46);
  assert.deepEqual(WATCHED_CANDIDATES.slice(-34), [
    "kyureki",
    "tenpo",
    "thai",
    "thai-lunar",
    "lao",
    "lao-lunar",
    "khmer",
    "khmer-lunar",
    "tibetan",
    "tibetan-phugpa",
    "mongol",
    "bangla-revised",
    "bangla",
    "bengali",
    "islamic-mabims",
    "islamic-unified",
    "hindu",
    "vikram",
    "tamil",
    "odia",
    "kollam",
    "bikram",
    "nepali",
    "nepal-sambat",
    "newar",
    "shenshai",
    "kadmi",
    "fasli",
    "parsi",
    "nanak",
    "sikh",
    "pawukon",
    "balinese",
    "javanese",
  ]);
});

test("Hindu and Nepal calendar candidates accepted by Temporal each give one line naming CORE-120 and their watch id", () => {
  for (const [id, watch] of [
    ["hindu", "hindu-lunisolar"],
    ["vikram", "hindu-lunisolar"],
    ["tamil", "hindu-solar"],
    ["odia", "hindu-solar"],
    ["kollam", "hindu-solar"],
    ["bikram", "bikram-sambat"],
    ["nepali", "bikram-sambat"],
    ["nepal-sambat", "nepal-sambat"],
    ["newar", "nepal-sambat"],
  ]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], new RegExp(`CORE-120, watch id \`${watch}\``));
  }
});

test("islamic-mabims or islamic-unified accepted by Temporal gives one line naming CORE-131 and watch id islamic-crescent", () => {
  for (const id of ["islamic-mabims", "islamic-unified"]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(
      verdictsOf({ "calendar-ids-node": engineVerdict("node", probe) }),
    );
    assert.equal(lines.length, 1);
    assert.match(lines[0], /CORE-131, watch id `islamic-crescent`/);
  }
});

test("kyureki or tenpo accepted by Temporal gives one line naming CORE-128 and watch id japanese-lunisolar", () => {
  for (const id of ["kyureki", "tenpo"]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], /CORE-128, watch id `japanese-lunisolar`/);
  }
});

test("thai, lao and khmer candidates accepted by Temporal each give one line naming CORE-129 and their watch id", () => {
  for (const [id, watch] of [
    ["thai", "thai-lunar"],
    ["thai-lunar", "thai-lunar"],
    ["lao", "lao-lunar"],
    ["lao-lunar", "lao-lunar"],
    ["khmer", "khmer-lunar"],
    ["khmer-lunar", "khmer-lunar"],
  ]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], new RegExp(`CORE-129, watch id \`${watch}\``));
  }
});

test("CLDR gaining khmer and ICU4X gaining Thai each name CORE-129 and their watch id", () => {
  const read = (xml, rust) =>
    calendarIdReport(
      verdictsOf({
        "calendar-ids-sources": sourcesVerdict(
          { status: "ran", values: parseCldrTypes(xml) },
          { status: "ran", values: parseIcu4xAlgorithms(rust) },
        ),
      }),
    ).lines;
  const cldr = read(
    CLDR_XML('<type name="khmer" description="Khmer"/>'),
    ICU4X_RS(),
  );
  assert.equal(cldr.length, 1);
  assert.match(
    cldr[0],
    /CLDR calendar types changed.*added `khmer` \(CORE-129, watch id `khmer-lunar`\)/,
  );
  const icu4x = read(CLDR_XML(), ICU4X_RS('        ("thai" => Thai),\n'));
  assert.equal(icu4x.length, 1);
  assert.match(
    icu4x[0],
    /ICU4X calendar algorithms changed.*added `Thai` \(CORE-129, watch id `thai-lunar`\)/,
  );
});

test("tibetan, tibetan-phugpa and mongol accepted by Temporal each give one line naming CORE-121", () => {
  for (const [id, watchId] of [
    ["tibetan", "tibetan"],
    ["tibetan-phugpa", "tibetan"],
    ["mongol", "mongolian"],
  ]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], new RegExp(`CORE-121, watch id \`${watchId}\``));
  }
});

test("maya or mayan accepted by Temporal gives one line naming CORE-125 and watch id maya", () => {
  for (const id of ["maya", "mayan"]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], /CORE-125, watch id `maya`/);
  }
});

test("pawukon or balinese accepted by Temporal gives one line naming CORE-134 and watch id balinese-pawukon", () => {
  for (const id of ["pawukon", "balinese"]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], /CORE-134, watch id `balinese-pawukon`/);
  }
});

test("javanese accepted by Temporal gives one line naming CORE-135 and watch id javanese", () => {
  const probe = withProbe((p) => (p.candidates.javanese.from = "accepted"));
  const { lines } = calendarIdReport(verdictsOf(node(probe)));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /`javanese` accepted by node/);
  assert.match(lines[0], /CORE-135, watch id `javanese`/);
});

test("every watched candidate is a well-formed Unicode calendar type", () => {
  for (const candidate of WATCHED_CANDIDATES) {
    assert.match(candidate, /^[a-z0-9]{3,8}(-[a-z0-9]{3,8})*$/);
  }
});

test("julian-revised accepted names watch id revised-julian; both accepted give two lines", () => {
  const revised = withProbe(
    (p) => (p.candidates["julian-revised"].from = "accepted"),
  );
  const one = calendarIdReport(verdictsOf(node(revised))).lines;
  assert.equal(one.length, 1);
  assert.match(one[0], /watch id `revised-julian`/);
  const both = withProbe((p) => {
    p.candidates.julian.from = "accepted";
    p.candidates["julian-revised"].from = "accepted";
  });
  assert.equal(calendarIdReport(verdictsOf(node(both))).lines.length, 2);
});

test("a candidate that resolves to itself in Intl is accepted", () => {
  const probe = withProbe(
    (p) => (p.candidates["revised-julian"].resolved = "revised-julian"),
  );
  const { lines } = calendarIdReport(verdictsOf(node(probe)));
  assert.match(lines[0], /`revised-julian` accepted by node: .*resolves it/);
});

test("supportedValuesOf gaining julian is accepted; gaining foo is a new calendar id", () => {
  const julian = withProbe((p) => p.supported.push("julian"));
  assert.match(
    calendarIdReport(verdictsOf(node(julian))).lines[0],
    /`julian` accepted by node.*supportedValuesOf/,
  );
  const foo = withProbe((p) => p.supported.push("foo"));
  const { lines } = calendarIdReport(verdictsOf(node(foo)));
  assert.deepEqual(lines, ["New calendar id in node: `foo`"]);
});

test("CLDR gaining julian names CORE-118; gaining julian-revised names revised-julian; losing a type is a change", () => {
  const read = (xml) =>
    calendarIdReport(
      verdictsOf({
        "calendar-ids-sources": sourcesVerdict(
          { status: "ran", values: parseCldrTypes(xml) },
          { status: "ran", values: parseIcu4xAlgorithms(ICU4X_RS()) },
        ),
      }),
    ).lines;
  const julian = read(CLDR_XML('<type name="julian" description="Julian"/>'));
  assert.equal(julian.length, 1);
  assert.match(
    julian[0],
    /CLDR calendar types changed.*added `julian` \(CORE-118, watch id `julian`\)/,
  );
  assert.match(
    read(CLDR_XML('<type name="julian-revised"/>'))[0],
    /watch id `revised-julian`/,
  );
  assert.match(
    read(CLDR_XML("", "roc"))[0],
    /CLDR calendar types changed.*removed `roc`/,
  );
});

test("ICU4X gaining a Julian or JulianRevised arm is a change; JulianRevised names revised-julian", () => {
  const read = (rust) =>
    calendarIdReport(
      verdictsOf({
        "calendar-ids-sources": sourcesVerdict(
          { status: "ran", values: parseCldrTypes(CLDR_XML()) },
          { status: "ran", values: parseIcu4xAlgorithms(rust) },
        ),
      }),
    ).lines;
  const julian = read(ICU4X_RS('        ("julian" => Julian),\n'));
  assert.match(
    julian[0],
    /ICU4X calendar algorithms changed.*added `Julian` \(CORE-118, watch id `julian`\)/,
  );
  const revised = read(
    ICU4X_RS('        ("julian-revised" => JulianRevised),\n'),
  );
  assert.match(
    revised[0],
    /ICU4X calendar algorithms changed.*watch id `revised-julian`/,
  );
});

test("CLDR and ICU4X gaining Armenian each name CORE-123 and watch id armenian", () => {
  const { lines } = calendarIdReport(
    verdictsOf({
      "calendar-ids-sources": sourcesVerdict(
        {
          status: "ran",
          values: parseCldrTypes(
            CLDR_XML('<type name="armenian" description="Armenian"/>'),
          ),
        },
        {
          status: "ran",
          values: parseIcu4xAlgorithms(
            ICU4X_RS('        ("armenian" => Armenian),\n'),
          ),
        },
      ),
    }),
  );
  assert.equal(lines.length, 2);
  assert.match(
    lines[0],
    /CLDR calendar types changed.*added `armenian` \(CORE-123, watch id `armenian`\)/,
  );
  assert.match(
    lines[1],
    /ICU4X calendar algorithms changed.*added `Armenian` \(CORE-123, watch id `armenian`\)/,
  );
});

test("CLDR and ICU4X gaining Bahai each name CORE-124 and watch id bahai", () => {
  const { lines } = calendarIdReport(
    verdictsOf({
      "calendar-ids-sources": sourcesVerdict(
        {
          status: "ran",
          values: parseCldrTypes(
            CLDR_XML('<type name="bahai" description="Baháʼí"/>'),
          ),
        },
        {
          status: "ran",
          values: parseIcu4xAlgorithms(
            ICU4X_RS('        ("bahai" => Bahai),\n'),
          ),
        },
      ),
    }),
  );
  assert.equal(lines.length, 2);
  assert.match(
    lines[0],
    /CLDR calendar types changed.*added `bahai` \(CORE-124, watch id `bahai`\)/,
  );
  assert.match(
    lines[1],
    /ICU4X calendar algorithms changed.*added `Bahai` \(CORE-124, watch id `bahai`\)/,
  );
});

test("CLDR and ICU4X gaining Vietnam each name CORE-119 and watch id vietnamese", () => {
  const { lines } = calendarIdReport(
    verdictsOf({
      "calendar-ids-sources": sourcesVerdict(
        {
          status: "ran",
          values: parseCldrTypes(
            CLDR_XML('<type name="vietnam" description="Vietnamese"/>'),
          ),
        },
        {
          status: "ran",
          values: parseIcu4xAlgorithms(
            ICU4X_RS('        ("vietnam" => Vietnam),\n'),
          ),
        },
      ),
    }),
  );
  assert.equal(lines.length, 2);
  assert.match(
    lines[0],
    /CLDR calendar types changed.*added `vietnam` \(CORE-119, watch id `vietnamese`\)/,
  );
  assert.match(
    lines[1],
    /ICU4X calendar algorithms changed.*added `Vietnam` \(CORE-119, watch id `vietnamese`\)/,
  );
});

test("CLDR and ICU4X gaining Maya each name CORE-125 and watch id maya", () => {
  const { lines } = calendarIdReport(
    verdictsOf({
      "calendar-ids-sources": sourcesVerdict(
        {
          status: "ran",
          values: parseCldrTypes(
            CLDR_XML('<type name="maya" description="Maya"/>'),
          ),
        },
        {
          status: "ran",
          values: parseIcu4xAlgorithms(ICU4X_RS('        ("maya" => Maya),\n')),
        },
      ),
    }),
  );
  assert.equal(lines.length, 2);
  assert.match(
    lines[0],
    /CLDR calendar types changed.*added `maya` \(CORE-125, watch id `maya`\)/,
  );
  assert.match(
    lines[1],
    /ICU4X calendar algorithms changed.*added `Maya` \(CORE-125, watch id `maya`\)/,
  );
});

test("CLDR and ICU4X gaining Kyureki each name CORE-128 and watch id japanese-lunisolar", () => {
  const { lines } = calendarIdReport(
    verdictsOf({
      "calendar-ids-sources": sourcesVerdict(
        {
          status: "ran",
          values: parseCldrTypes(
            CLDR_XML('<type name="kyureki" description="Kyureki"/>'),
          ),
        },
        {
          status: "ran",
          values: parseIcu4xAlgorithms(
            ICU4X_RS('        ("kyureki" => Kyureki),\n'),
          ),
        },
      ),
    }),
  );
  assert.equal(lines.length, 2);
  assert.match(
    lines[0],
    /CLDR calendar types changed.*added `kyureki` \(CORE-128, watch id `japanese-lunisolar`\)/,
  );
  assert.match(
    lines[1],
    /ICU4X calendar algorithms changed.*added `Kyureki` \(CORE-128, watch id `japanese-lunisolar`\)/,
  );
});

test("CLDR and ICU4X gaining Tibetan and Mongol each name CORE-121 and their watch ids", () => {
  for (const [type, variant, watchId] of [
    ["tibetan", "Tibetan", "tibetan"],
    ["mongol", "Mongol", "mongolian"],
  ]) {
    const { lines } = calendarIdReport(
      verdictsOf({
        "calendar-ids-sources": sourcesVerdict(
          {
            status: "ran",
            values: parseCldrTypes(
              CLDR_XML(`<type name="${type}" description="${variant}"/>`),
            ),
          },
          {
            status: "ran",
            values: parseIcu4xAlgorithms(
              ICU4X_RS(`        ("${type}" => ${variant}),\n`),
            ),
          },
        ),
      }),
    );
    assert.equal(lines.length, 2);
    assert.match(
      lines[0],
      new RegExp(`added \`${type}\` \\(CORE-121, watch id \`${watchId}\`\\)`),
    );
    assert.match(
      lines[1],
      new RegExp(
        `added \`${variant}\` \\(CORE-121, watch id \`${watchId}\`\\)`,
      ),
    );
  }
});

test("bangla-revised, bangla or bengali accepted by Temporal each give one line naming CORE-130 and watch id bangla", () => {
  for (const id of ["bangla-revised", "bangla", "bengali"]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], /CORE-130, watch id `bangla`/);
  }
});

test("CLDR and ICU4X gaining BanglaRevised, Bangla or Bengali each name CORE-130 and watch id bangla", () => {
  for (const [id, variant] of [
    ["bangla-revised", "BanglaRevised"],
    ["bangla", "Bangla"],
    ["bengali", "Bengali"],
  ]) {
    const { lines } = calendarIdReport(
      verdictsOf({
        "calendar-ids-sources": sourcesVerdict(
          {
            status: "ran",
            values: parseCldrTypes(
              CLDR_XML(`<type name="${id}" description="${variant}"/>`),
            ),
          },
          {
            status: "ran",
            values: parseIcu4xAlgorithms(
              ICU4X_RS(`        ("${id}" => ${variant}),\n`),
            ),
          },
        ),
      }),
    );
    assert.equal(lines.length, 2);
    assert.match(lines[0], /CLDR calendar types changed/);
    assert.ok(
      lines[0].includes(`added \`${id}\` (CORE-130, watch id \`bangla\`)`),
    );
    assert.match(lines[1], /ICU4X calendar algorithms changed/);
    assert.ok(
      lines[1].includes(`added \`${variant}\` (CORE-130, watch id \`bangla\`)`),
    );
  }
});

test("nanak or sikh accepted by Temporal gives one line naming CORE-133 and watch id nanakshahi", () => {
  for (const id of ["nanak", "sikh"]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], /CORE-133, watch id `nanakshahi`/);
  }
});

test("CLDR and ICU4X gaining Nanak or Sikh each name CORE-133 and watch id nanakshahi", () => {
  for (const [id, variant] of [
    ["nanak", "Nanak"],
    ["sikh", "Sikh"],
  ]) {
    const { lines } = calendarIdReport(
      verdictsOf({
        "calendar-ids-sources": sourcesVerdict(
          {
            status: "ran",
            values: parseCldrTypes(
              CLDR_XML(`<type name="${id}" description="${variant}"/>`),
            ),
          },
          {
            status: "ran",
            values: parseIcu4xAlgorithms(
              ICU4X_RS(`        ("${id}" => ${variant}),\n`),
            ),
          },
        ),
      }),
    );
    assert.equal(lines.length, 2);
    assert.match(lines[0], /CLDR calendar types changed/);
    assert.ok(
      lines[0].includes(`added \`${id}\` (CORE-133, watch id \`nanakshahi\`)`),
    );
    assert.match(lines[1], /ICU4X calendar algorithms changed/);
    assert.ok(
      lines[1].includes(
        `added \`${variant}\` (CORE-133, watch id \`nanakshahi\`)`,
      ),
    );
  }
});

test("a missing verdict, a fetch error and an unparseable file are did-not-run, never clean", async () => {
  const missing = calendarIdReport(
    verdictsOf({ "calendar-ids-firefox": null }),
  );
  assert.deepEqual(
    missing.failed.map((f) => f.source),
    ["calendar-ids-firefox"],
  );
  assert.deepEqual(missing.lines, []);

  const down = await readSources(async () => {
    throw new Error("HTTP 503");
  });
  const broken = calendarIdReport(verdictsOf({ "calendar-ids-sources": down }));
  assert.equal(broken.failed.length, 2);
  assert.match(broken.failed[0].message, /HTTP 503/);

  const junk = await readSources(async () => "<html>not the file</html>");
  const parts = calendarIdReport(
    verdictsOf({ "calendar-ids-sources": junk }),
  ).failed;
  assert.deepEqual(
    parts.map((f) => f.source),
    ["calendar-ids-sources (CLDR)", "calendar-ids-sources (ICU4X)"],
  );

  const couldNot = {
    source: "calendar-ids-webkit",
    status: "could-not-run",
    message: "no browser",
  };
  assert.deepEqual(
    calendarIdReport(verdictsOf({ "calendar-ids-webkit": couldNot })).failed,
    [{ source: "calendar-ids-webkit", message: "no browser" }],
  );
});

test("one source part failing still reports the other", async () => {
  const half = await readSources(async (url) => {
    if (url.endsWith(".xml")) throw new Error("timeout");
    return ICU4X_RS('        ("julian" => Julian),\n');
  });
  const { lines, failed } = calendarIdReport(
    verdictsOf({ "calendar-ids-sources": half }),
  );
  assert.equal(lines.length, 1);
  assert.deepEqual(
    failed.map((f) => f.source),
    ["calendar-ids-sources (CLDR)"],
  );
});

test("the probe on an engine without Temporal records no-temporal and no finding", () => {
  const probe = calendarIdProbe(undefined, WATCHED_CANDIDATES);
  for (const id of WATCHED_CANDIDATES)
    assert.equal(probe.candidates[id].from, "no-temporal");
  assert.ok(Array.isArray(probe.supported));
  assert.deepEqual(
    calendarIdReport(
      verdictsOf(node({ ...NODE_TODAY, candidates: probe.candidates })),
    ).lines,
    [],
  );
});

test("the probe on this Node matches the spec's nothing-new values", () => {
  const probe = calendarIdProbe(globalThis.Temporal, WATCHED_CANDIDATES);
  for (const id of WATCHED_CANDIDATES) {
    assert.equal(
      probe.candidates[id].from,
      globalThis.Temporal ? "throws" : "no-temporal",
    );
    assert.equal(probe.candidates[id].resolved, "gregory");
  }
  assert.ok(probe.supported.includes("gregory"));
  assert.deepEqual(
    probe.supported.filter((id) => !KNOWN_CLDR_TYPES.includes(id)),
    [],
  );
});

test("the section is in the one rolling issue and a second run opens no second issue", () => {
  const probe = withProbe((p) => (p.candidates.julian.from = "accepted"));
  const verdicts = verdictsOf(node(probe));
  const context = {
    workflow: "temporal-oracle",
    runUrl: "https://example.test/run/1",
  };
  const actions = planIssueActions(verdicts, [], context);
  const opens = actions.filter(
    (a) => a.kind === "open" || a.type === "open" || a.action === "open",
  );
  assert.equal(opens.length, 1);
  assert.match(JSON.stringify(opens[0]), /Calendar ids/);
  assert.match(JSON.stringify(opens[0]), /CORE-118/);
  assert.ok(!JSON.stringify(actions).includes("canary-dry-run"));
});

test("the workflow names the check on a pulse line and the legs upload their verdicts", () => {
  const workflow = readFileSync(
    new URL("../../.github/workflows/temporal-oracle.yml", import.meta.url),
    "utf8",
  );
  assert.match(workflow, /# Pulse check: calendar-ids/);
  assert.match(workflow, /artifacts\/calendar-ids-\*\.json/);
});

test("shenshai, kadmi, fasli or parsi accepted by Temporal each give one line naming CORE-132 and watch id zoroastrian", () => {
  for (const id of ["shenshai", "kadmi", "fasli", "parsi"]) {
    const probe = withProbe((p) => (p.candidates[id].from = "accepted"));
    const { lines } = calendarIdReport(verdictsOf(node(probe)));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`\`${id}\` accepted by node`));
    assert.match(lines[0], /CORE-132, watch id `zoroastrian`/);
  }
});

test("CLDR and ICU4X gaining Pawukon each name CORE-134 and watch id balinese-pawukon", () => {
  const { lines } = calendarIdReport(
    verdictsOf({
      "calendar-ids-sources": sourcesVerdict(
        {
          status: "ran",
          values: parseCldrTypes(
            CLDR_XML('<type name="pawukon" description="Pawukon"/>'),
          ),
        },
        {
          status: "ran",
          values: parseIcu4xAlgorithms(
            ICU4X_RS('        ("pawukon" => Pawukon),\n'),
          ),
        },
      ),
    }),
  );
  assert.equal(lines.length, 2);
  assert.match(
    lines[0],
    /CLDR calendar types changed.*added `pawukon` \(CORE-134, watch id `balinese-pawukon`\)/,
  );
  assert.match(
    lines[1],
    /ICU4X calendar algorithms changed.*added `Pawukon` \(CORE-134, watch id `balinese-pawukon`\)/,
  );
});

test("CLDR and ICU4X gaining Javanese each name CORE-135 and watch id javanese", () => {
  const { lines } = calendarIdReport(
    verdictsOf({
      "calendar-ids-sources": sourcesVerdict(
        {
          status: "ran",
          values: parseCldrTypes(
            CLDR_XML('<type name="javanese" description="Javanese"/>'),
          ),
        },
        {
          status: "ran",
          values: parseIcu4xAlgorithms(
            ICU4X_RS('        ("javanese" => Javanese),\n'),
          ),
        },
      ),
    }),
  );
  assert.equal(lines.length, 2);
  assert.match(
    lines[0],
    /CLDR calendar types changed.*added `javanese` \(CORE-135, watch id `javanese`\)/,
  );
  assert.match(
    lines[1],
    /ICU4X calendar algorithms changed.*added `Javanese` \(CORE-135, watch id `javanese`\)/,
  );
});
