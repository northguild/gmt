import {
  agentAnswers,
  agentLabel,
  type RunValue,
  agentQuote,
  excerptOf,
  quotedAnswer,
  runCoverage,
  hashOf,
  TRANSCRIPT_FIELDS,
  valueLabel,
  zoneSpread,
  withoutOutputComment,
  type AgentQuoteConfig,
  type AgentQuoteRecord,
  type AgentRunFile,
  type AgentRunRecord,
  type AgentTranscript,
} from "./agent-quote";
import { agentPicture, shortError, shortValue } from "./agent-picture";

const CONFIG: AgentQuoteConfig = {
  shown: { node: "26", zone: "Europe/Helsinki" },
  answerPath: "quotes/agent-answer.json",
  runCommand: "node agent-answer.mjs",
};
const SHOWN = CONFIG.shown;
const RUN = "node agent-answer.mjs";
const stale = (reason: string): string =>
  `The run record for quotes/agent-answer.json ${reason}. Run: ${RUN}`;

const full: AgentQuoteRecord = {
  question: "q",
  model: "m",
  date: "d",
  answer: "a",
  code: "one\ntwo\nthree\nfour",
  call: "f()",
};

const runFor = (
  record: AgentQuoteRecord,
  value = "2027-03-28T00:30:00.000Z",
): AgentRunRecord => ({
  sha256: hashOf(record.code, record.call),
  command: "c",
  instant: "2026-11-19T00:00:00Z",
  libraries: { luxon: "3.7.2" },
  nodes: [
    { node: "24", version: "v24.0.0", tzdata: "t" },
    { node: SHOWN.node, version: `v${SHOWN.node}.0.0`, tzdata: "t" },
  ],
  zones: [SHOWN.zone, "Pacific/Niue"],
  values: [
    ["other", "other"],
    [value, { threw: "Error: x" }],
  ],
});

describe("the agent quote", () => {
  it("is ready with a matching run record, and counts distinct values", () => {
    const quote = agentQuote(full, runFor(full), CONFIG);
    expect(quote).toMatchObject({
      ready: true,
      shownCode: full.code,
      lines: 4,
      distinct: 3,
      runs: 4,
      zones: 2,
      nodes: 2,
      nodesAgree: false,
      shown: {
        node: SHOWN.node,
        zone: SHOWN.zone,
        value: "2027-03-28T00:30:00.000Z",
      },
      libraries: { luxon: "3.7.2" },
    });
  });

  it("says the Node majors agree when every zone gave each of them the same value", () => {
    const run = runFor(full);
    const agreeing = { ...run, values: [run.values[1]!, run.values[1]!] };
    expect(agentQuote(full, agreeing, CONFIG)).toMatchObject({
      ready: true,
      distinct: 2,
      nodesAgree: true,
    });
  });

  it.each(TRANSCRIPT_FIELDS)(
    "shows the transcript panel while %s is empty",
    (field) => {
      const quote = agentQuote(
        { ...full, [field]: "  " },
        runFor(full),
        CONFIG,
      );
      expect(quote).toEqual({
        ready: false,
        why: "transcript",
        question: field === "question" ? "" : "q",
        problem: `quotes/agent-answer.json has empty fields: ${field}. Fill them from the owner's transcript, then run: ${RUN}`,
      });
    },
  );

  it("keeps the question when the rest is to come", () => {
    const quote = agentQuote({ ...full, code: "" }, null, CONFIG);
    expect(quote).toMatchObject({ ready: false, question: "q" });
  });

  it.each([null, undefined])("says the run record is missing for %s", (run) => {
    const quote = agentQuote(full, run, CONFIG);
    expect(quote).toEqual({
      ready: false,
      why: "run",
      question: "q",
      problem: stale("is missing"),
    });
  });

  it("says the run record is out of date when the code changed", () => {
    const quote = agentQuote(
      { ...full, code: "changed" },
      runFor(full),
      CONFIG,
    );
    expect(quote).toMatchObject({
      ready: false,
      why: "run",
      problem: stale("is out of date: the code or the call changed"),
    });
  });

  it("says the run record is out of date when the call changed", () => {
    expect(
      agentQuote({ ...full, call: "g()" }, runFor(full), CONFIG),
    ).toMatchObject({
      ready: false,
      why: "run",
      problem: stale("is out of date: the code or the call changed"),
    });
  });

  it("says the run record is out of date when it lacks the shown run", () => {
    const run = runFor(full);
    run.nodes = run.nodes.slice(0, 1);
    run.values = run.values.slice(0, 1);
    const quote = agentQuote(full, run, CONFIG);
    expect(quote).toMatchObject({
      ready: false,
      why: "run",
      problem: stale(
        `is out of date: it has no run on Node ${SHOWN.node} at ${SHOWN.zone}`,
      ),
    });
  });

  it("says the run record is not a grid when a Node major lacks a zone's value", () => {
    const run = runFor(full);
    run.values[1] = run.values[1]!.slice(0, 1);
    const quote = agentQuote(full, run, CONFIG);
    expect(quote).toMatchObject({
      ready: false,
      why: "run",
      problem: stale("is not a grid of one value per Node major and zone"),
    });
  });

  it("applies the excerpt, and refuses ranges outside the code", () => {
    const quote = agentQuote(
      {
        ...full,
        excerpt: [
          [1, 1],
          [3, 4],
        ],
      },
      runFor(full),
      CONFIG,
    );
    expect(quote).toMatchObject({
      ready: true,
      shownCode: "one\n// …\nthree\nfour",
    });
    expect(
      agentQuote({ ...full, excerpt: [[2, 9]] }, runFor(full), CONFIG),
    ).toMatchObject({
      ready: false,
    });
  });
});

describe("several answers", () => {
  const { question, ...rest } = full;
  const transcript: AgentTranscript = {
    question,
    quoted: "two",
    answers: [
      { ...rest, id: "one", model: "First" },
      { ...rest, id: "two", model: "Second", code: "x\ny" },
    ],
  };
  const runsFor = (t: AgentTranscript): AgentRunFile =>
    Object.fromEntries(
      t.answers.map((a) => [a.id, runFor({ ...a, question: t.question })]),
    );

  it("lists every answer in file order, each with its model and quote", () => {
    const all = agentAnswers(transcript, runsFor(transcript), CONFIG);
    expect(all.map((a) => [a.id, a.model, a.quote.ready])).toEqual([
      ["one", "First", true],
      ["two", "Second", true],
    ]);
    expect(all[1]!.quote).toMatchObject({ lines: 2, question });
  });

  it("quotes the answer `quoted` names", () => {
    expect(quotedAnswer(transcript, runsFor(transcript), CONFIG)).toMatchObject(
      {
        ready: true,
        model: "Second",
        code: "x\ny",
      },
    );
  });

  it("names the answer whose run record is missing", () => {
    const runs = runsFor(transcript);
    delete runs["one"];
    const [one, two] = agentAnswers(transcript, runs, CONFIG);
    expect(two!.quote.ready).toBe(true);
    if (one!.quote.ready) throw new Error("expected a pending quote");
    expect(one!.quote.problem).toBe(`Answer "one": ${stale("is missing")}`);
  });

  it("is not ready when `quoted` names no answer, or there are none", () => {
    for (const t of [
      { ...transcript, quoted: "three" },
      { ...transcript, answers: [] },
    ]) {
      const quote = quotedAnswer(t, runsFor(transcript), CONFIG);
      expect(quote).toMatchObject({
        ready: false,
        why: "transcript",
        question,
      });
      if (quote.ready) throw new Error("expected a pending quote");
      expect(quote.problem).toContain("agent-answer.json");
    }
  });
});

describe("excerptOf", () => {
  it("returns the whole code without ranges", () => {
    expect(excerptOf("a\nb", undefined)).toBe("a\nb");
    expect(excerptOf("a\nb", [])).toBe("a\nb");
  });
  it.each([[[0, 1]], [[2, 1]], [[1, 3]], [[1.5, 2]]] as [[number, number]][])(
    "refuses the range %j",
    (range) => {
      expect(excerptOf("a\nb", [range])).toBeUndefined();
    },
  );
});

describe("hashOf", () => {
  it("joins code and call with a NUL, as the runner does", () => {
    expect(hashOf("a", "b")).toBe(
      "59b271ae1bbcb1d31d41929817f4b16fb439eb4f31520b5ad1d5ce98920a7138",
    );
  });
});

describe("withoutOutputComment", () => {
  it("drops the output the code's last comment claims, keeping the call", () => {
    expect(
      withoutOutputComment(
        "const a = 1;\nconsole.log(f()); // 2027-03-28T00:30:00Z",
      ),
    ).toBe("const a = 1;\nconsole.log(f());");
  });

  it("drops a claimed output on a line of its own", () => {
    expect(
      withoutOutputComment('console.log(f());\n// "2027-03-28T00:30:00.000Z"'),
    ).toBe("console.log(f());");
  });

  it("keeps a last comment that is not an output, and code without one", () => {
    expect(withoutOutputComment("f();\n// setReminderUtcIso();")).toBe(
      "f();\n// setReminderUtcIso();",
    );
    expect(withoutOutputComment("return f();\n}")).toBe("return f();\n}");
  });
});

describe("valueLabel", () => {
  it("shows a value, or what was thrown", () => {
    expect(valueLabel("x")).toBe("x");
    expect(valueLabel({ threw: "RangeError: y" })).toBe("Threw RangeError: y");
  });
});

describe("how the machine's time zone changes an answer", () => {
  it("says so when every zone gave the same answer", () => {
    expect(zoneSpread({ distinct: 1, zones: 11 })).toBe(
      "Same answer in all 11 time zones",
    );
  });

  it("says what a run covered: the Node majors and the span of zones", () => {
    expect(
      runCoverage({
        nodes: [
          { node: "22", version: "v22.1.0", tzdata: "2026e" },
          { node: "26", version: "v26.1.0", tzdata: "2026e" },
        ],
        zones: ["Pacific/Niue", "UTC", "Europe/Helsinki"],
      }),
    ).toBe("3 machine zones, Pacific/Niue → Europe/Helsinki; Node 22, 26");
  });

  it("counts the answers when the zones disagree", () => {
    expect(zoneSpread({ distinct: 11, zones: 11 })).toBe(
      "11 different answers in 11 time zones",
    );
  });
});

describe("how the agents are named", () => {
  it("puts an agent's mode in brackets", () => {
    expect(agentLabel("ChatGPT, Fast")).toBe("ChatGPT (Fast)");
    expect(agentLabel("Gemini")).toBe("Gemini");
  });
});

describe("a thrown error cut short", () => {
  it("keeps the type and the first words, and drops asides, dates and zones", () => {
    expect(
      shortError(
        "Error: Non-existent local time 2027-03-28 03:30 in Europe/Helsinki (likely a DST spring-forward gap).",
      ),
    ).toBe("throws Error: non-existent local time 03:30");
    expect(shortError("RangeError: multiple instants found")).toBe(
      "throws RangeError: multiple instants found",
    );
  });

  it("reads a returned UTC time as a clock time", () => {
    expect(shortValue("2027-03-28T00:30:00.000Z")).toBe("00:30 UTC");
    expect(shortValue("not a time")).toBe("not a time");
  });
});

describe("the answers as a picture", () => {
  const config = CONFIG;
  const make = (id: string, code: string, values: RunValue[][]) => {
    const record = { ...full, code };
    return {
      id,
      record,
      run: { ...runFor(record), values },
    };
  };
  const a = make("a", "1\n2\n3\n4", [
    ["x", "x"],
    ["x", "x"],
  ]);
  const b = make("b", "1\n2", [
    ["p", "q"],
    ["p", "q"],
  ]);
  const c = make("c", "1", [
    [{ threw: "RangeError: y z" }, { threw: "RangeError: y z" }],
    [{ threw: "RangeError: y z" }, { threw: "RangeError: y z" }],
  ]);
  const transcript = {
    question: "q",
    quoted: "a",
    answers: [a, b, c].map(({ id, record }) => ({
      id,
      model: "Bot, Fast",
      outcome: id === "c" ? ("right" as const) : ("wrong" as const),
      date: record.date,
      answer: record.answer,
      code: record.code,
      call: record.call,
    })),
  };
  const runs = Object.fromEntries([a, b, c].map(({ id, run }) => [id, run]));
  const rows = agentPicture(agentAnswers(transcript, runs, config), runs);

  it("gives one row per agent, with the code's size against the longest", () => {
    expect(rows.map((r) => [r.label, r.lines, r.share])).toEqual([
      ["Bot (Fast)", 4, 1],
      ["Bot (Fast)", 2, 0.5],
      ["Bot (Fast)", 1, 0.25],
    ]);
  });

  it("colours a zone's mark by its answer: one colour when the machines agree", () => {
    expect(rows[0]!.marks.map((m) => m.group)).toEqual([0, 0]);
    expect(rows[1]!.marks.map((m) => m.group)).toEqual([0, 1]);
    expect(rows[0]!.spread).toBe("same on every machine");
    expect(rows[1]!.spread).toBe("2 different answers");
  });

  it("shows a value or a cut error on the chip, with the whole text kept", () => {
    expect(rows[0]!.chip).toMatchObject({ kind: "value", full: "x" });
    expect(rows[2]!.chip).toEqual({
      kind: "error",
      text: "throws RangeError: y z",
      full: "RangeError: y z",
    });
  });

  it("carries the owner's verdict and nothing else as a grade", () => {
    expect(rows.map((r) => r.outcome)).toEqual(["wrong", "wrong", "right"]);
  });

  it("is empty while any answer is not ready", () => {
    expect(agentPicture(agentAnswers(transcript, {}, config), {})).toEqual([]);
  });
});
