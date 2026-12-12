/**
 * No-throw fuzz harness (CORE-8 row A1).
 *
 * GMT's contract: invalid input returns the return type's sentinel and never throws
 * (context/coding-standards/api-contract.md § API Contract). This module builds, for every public function,
 * a valid baseline call and a set of garbage variants — each argument position replaced in turn
 * by `null`, `undefined`, `0`, `""`, `"x"`, `[]`, `{}` and `NaN` — so the harness tests can
 * assert that no call throws, that every result has the declared return type, and that a call
 * missing a required argument (absent, nullish, or a non-finite value for a numeric parameter)
 * returns the sentinel. Current-moment `get/` accessors are only checked for "no throw".
 *
 * Baselines come from the function's `@example` calls in the generated reference corpus
 * (`apps/dox/src/generated/reference/gmt-corpus.json`, built from the JSDoc). The declared return
 * type and the parameter count are read from the function's own source signature,
 * because the corpus signature drops `| null`.
 */
import * as gmt from "../index";
import { repoFile, sourceTree } from "./sourceTree";
import { deepEqual } from "./deepEqual";
import { hostileProxy, revokedProxy } from "./hostileValues";

type CorpusEntry = {
  name: string;
  namespace: string;
  module?: string;
  kind: string;
  sourcePath: string;
  examples?: { call: string }[];
};

/** The declared kind of a return type, one per row of the sentinel table. */
type ReturnKind =
  | "string"
  | "number"
  | "boolean"
  | "array"
  | "object"
  | "bigint";

export type DeclaredReturn = { kinds: ReturnKind[]; nullable: boolean };

/**
 * `missingRequired`: a required parameter is absent, `null` or `undefined`, or a required numeric
 * parameter is not a finite number — the input is invalid, so the sentinel is due.
 */
export type GarbageCall = {
  label: string;
  args: unknown[];
  missingRequired: boolean;
};

export type NoThrowCase = {
  name: string;
  fn: (...args: unknown[]) => unknown;
  declared: DeclaredReturn;
  /** Current-moment accessors: their result depends on the clock, so only "no throw" is checked. */
  readsClock: boolean;
  calls: GarbageCall[];
};

/**
 * The garbage values each argument position is replaced with, in turn.
 *
 * The last three are hostile to string coercion: `ToString` on them throws (a throwing
 * `toString`, an object with no `Object.prototype` to fall back to, and a symbol, which
 * `ToString` rejects outright per ECMA-262 §7.1.17). A guard that coerces before it validates
 * turns invalid input into a thrown `TypeError` instead of the sentinel.
 */
const GARBAGE: [string, unknown][] = [
  ["null", null],
  ["undefined", undefined],
  ["0", 0],
  ['""', ""],
  ['"x"', "x"],
  ["[]", []],
  ["{}", {}],
  ["NaN", Number.NaN],
  [
    "{ toString() { throw } }",
    {
      toString() {
        throw new Error("hostile toString");
      },
    },
  ],
  ["Object.create(null)", Object.create(null) as unknown],
  ["Symbol()", Symbol("hostile")],
  // The three above close the holes a `ToString` guard leaves. These three close the class:
  // they are hostile to *every* access, not to one operation anyone thought to name. A list of
  // remembered shapes cannot see what is not on it — which is how six exports and then a further
  // 221 stayed invisible here (CORE-8 review, #253).
  [
    "{ get length() { throw } }",
    {
      get length(): never {
        throw new Error("hostile getter");
      },
    },
  ],
  ["Proxy that throws on any trap", hostileProxy()],
  ["revoked Proxy", revokedProxy()],
];

/** Every non-test source file of the package, as `[package-relative path, text]`. */
function libraryFiles(): [string, string][] {
  return [...sourceTree("src")].filter(
    ([file]) => file.endsWith(".ts") && !file.endsWith(".test.ts"),
  );
}

/**
 * Right-hand sides of every named type in the source tree (`interface` maps to an object literal),
 * with comments removed, since a JSDoc line on a union member would otherwise be read as a member.
 */
function namedTypes(): Map<string, string> {
  const types = new Map<string, string>();
  for (const [, source] of libraryFiles()) {
    for (const match of source.matchAll(/^(?:export )?interface (\w+)/gm)) {
      types.set(match[1], "{}");
    }
    for (const match of source.matchAll(
      /^(?:export )?type (\w+)(?:<[^=]*>)? =/gm,
    )) {
      const start = match.index + match[0].length;
      const rhs =
        splitTopLevel(withoutComments(source.slice(start)), ";")[0] ?? "";
      types.set(match[1], rhs);
    }
  }
  return types;
}

let namedTypeCache: Map<string, string> | null = null;

/**
 * Index just past the bracket that closes the one opened at `open`. Parameter lists hold no
 * bracket characters inside string literals, so quotes need no handling.
 */
function closeBracket(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if ("([{".includes(text[i])) depth++;
    else if (")]}".includes(text[i])) depth--;
    if (depth === 0) return i + 1;
  }
  return -1;
}

/** Split `text` on `separator` at bracket depth zero (never on the `=` of `=>`). */
function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ("([{<".includes(ch)) depth++;
    else if (")]}>".includes(ch) && text[i - 1] !== "=") depth--;
    else if (
      depth === 0 &&
      text.startsWith(separator, i) &&
      !text.startsWith("=>", i)
    ) {
      parts.push(text.slice(start, i));
      start = i + separator.length;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

const PRIMITIVE_KINDS: ReadonlySet<string> = new Set([
  "string",
  "number",
  "boolean",
  "bigint",
]);

/** The kinds of one member of a return-type union, resolving named types from the source. */
function classifyMember(member: string): ReturnKind[] {
  const bare = member.replace(/^readonly /, "");
  if (bare.endsWith("[]") || /^(Readonly)?Array</.test(bare)) return ["array"];
  if (bare.startsWith("{") || bare.startsWith("Record<")) return ["object"];
  if (PRIMITIVE_KINDS.has(bare)) return [bare as ReturnKind];
  // String literals, `keyof T` and `(typeof CONST)[number]` unit lists are all strings.
  if (/^("|keyof |\(typeof \w+\)\[number\]$)/.test(bare)) return ["string"];
  namedTypeCache ??= namedTypes();
  const resolved = namedTypeCache.get(bare);
  if (resolved === undefined) {
    throw new Error(`noThrow: unclassified return type member "${bare}"`);
  }
  return classify(resolved).kinds;
}

function classify(returnType: string): DeclaredReturn {
  const type = returnType.replace(/\s+/g, " ").trim();
  if (/^\w+ is /.test(type)) return { kinds: ["boolean"], nullable: false };
  const members = splitTopLevel(type, "|");
  const kinds = members
    .filter((member) => member !== "null")
    .flatMap(classifyMember);
  return { kinds: [...new Set(kinds)], nullable: members.includes("null") };
}

export type Signature = {
  declared: DeclaredReturn;
  arity: number;
  required: boolean[];
  names: string[];
  /** The type annotation of each parameter, with any default value stripped. */
  types: string[];
};

/** Whether the function body starts at `rest[end]`: a `{` after a complete type, or `=>`. */
function startsBody(rest: string, end: number): boolean {
  if (rest.startsWith("=>", end)) return true;
  const previous = rest.slice(0, end).trimEnd().at(-1);
  return (
    rest[end] === "{" && previous !== undefined && !"|:(<,&".includes(previous)
  );
}

/**
 * Length of the return-type annotation at the start of `rest` (the text after `: `). The
 * annotation ends at the start of a body (`{` or `=>`) or, for an overload signature, at its
 * closing `;`. A return type never holds a top-level `;`: an object type's `;` sits inside braces.
 */
function returnTypeLength(rest: string): number {
  let depth = 0;
  for (let end = 0; end < rest.length; end++) {
    const ch = rest[end];
    if (depth === 0 && (ch === ";" || startsBody(rest, end))) return end;
    if ("([{<".includes(ch)) depth++;
    else if (")]}>".includes(ch) && rest[end - 1] !== "=") depth--;
  }
  return rest.length;
}

/** One declared header of a function: its parameter list and return annotation. */
type Header = { params: string[]; returnType: string; isOverload: boolean };

/** Every `export function <name>(` or `export const <name> =` header in `source`, in file order. */
function headersOf(source: string, name: string): Header[] {
  const pattern = new RegExp(
    `export (?:function ${name}\\s*|const ${name}\\s*=\\s*)(<[^(]*>)?\\(`,
    "g",
  );
  return [...source.matchAll(pattern)].map((header) => {
    const open = header.index + header[0].length - 1;
    const close = closeBracket(source, open);
    const colon = /^\s*:\s*/.exec(source.slice(close));
    if (!colon) throw new Error(`noThrow: no return type for ${name}`);
    const rest = source.slice(close + colon[0].length);
    const length = returnTypeLength(rest);
    return {
      params: splitTopLevel(source.slice(open + 1, close - 1), ","),
      returnType: rest.slice(0, length),
      isOverload: rest[length] === ";",
    };
  });
}

/**
 * The signature of `name` as declared in `source`. The parameters come from the first overload,
 * which `readSignature` probes (the rest are widenings of it). The return type is the union over
 * every overload, so a nullable `unknown` overload makes the function nullable. The
 * implementation signature is never read: a caller cannot call it.
 */
export function signatureOf(source: string, name: string): Signature {
  const headers = headersOf(source, name);
  if (headers.length === 0)
    throw new Error(`noThrow: no signature for ${name}`);
  const overloads = headers.filter((header) => header.isOverload);
  const declaredHeaders = overloads.length > 0 ? overloads : headers;
  const returns = declaredHeaders.map((header) => classify(header.returnType));
  const params = declaredHeaders[0].params;
  return {
    declared: {
      kinds: [...new Set(returns.flatMap((declared) => declared.kinds))],
      nullable: returns.some((declared) => declared.nullable),
    },
    arity: params.length,
    required: params.map(
      (param) =>
        !/^\w+\?/.test(param) && splitTopLevel(param, "=").length === 1,
    ),
    names: params.map((param) => /^\w+/.exec(param)?.[0] ?? ""),
    types: params.map((param) => {
      const annotation = splitTopLevel(param, "=")[0] ?? "";
      const colonAt = annotation.indexOf(":");
      return colonAt < 0 ? "" : annotation.slice(colonAt + 1).trim();
    }),
  };
}

function readSignature(entry: CorpusEntry): Signature {
  const source = sourceTree("src").get(
    entry.sourcePath.replace(/^packages\/gmt\//, ""),
  );
  if (source === undefined) {
    throw new Error(`noThrow: no source file for ${entry.name}`);
  }
  return signatureOf(source, entry.name);
}

/**
 * The body of every named object type in the source tree, keyed by name. An interface's `extends`
 * clause is inlined as an intersection, so one lookup yields the whole member set.
 */
function namedObjectTypes(): Map<string, string> {
  const bodies = new Map<string, string>();
  for (const [, source] of libraryFiles()) {
    for (const match of source.matchAll(
      /^(?:export )?interface (\w+)(?:<[^{]*?>)?(?:\s+extends\s+([^{]+?))?\s*\{/gm,
    )) {
      const open = match.index + match[0].length - 1;
      const body = source.slice(open, closeBracket(source, open));
      bodies.set(match[1], match[2] ? `${match[2].trim()} & ${body}` : body);
    }
    for (const match of source.matchAll(
      /^(?:export )?type (\w+)(?:<[^=]*>)? =/gm,
    )) {
      const start = match.index + match[0].length;
      bodies.set(match[1], splitTopLevel(source.slice(start), ";")[0] ?? "");
    }
  }
  return bodies;
}

let namedObjectTypeCache: Map<string, string> | null = null;

/**
 * The option members `Intl.DateTimeFormat` reads, which no GMT source file declares.
 *
 * ECMA-402 CreateDateTimeFormat: `localeMatcher`, `calendar`, `numberingSystem`, `hour12` and
 * `hourCycle` are read first, then `timeZone`, then each component of Table 16 (`weekday` through
 * `timeZoneName`), then `formatMatcher`, `dateStyle` and `timeStyle`.
 */
const INTL_DATE_TIME_FORMAT_MEMBERS = [
  "localeMatcher",
  "calendar",
  "numberingSystem",
  "hour12",
  "hourCycle",
  "timeZone",
  "weekday",
  "era",
  "year",
  "month",
  "day",
  "dayPeriod",
  "hour",
  "minute",
  "second",
  "fractionalSecondDigits",
  "timeZoneName",
  "formatMatcher",
  "dateStyle",
  "timeStyle",
];

/** Comments carry `;`, `{` and member-shaped text, so they are removed before a type is read. */
function withoutComments(type: string): string {
  return type.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
}

/**
 * The member names of an options type: the keys a caller may documentably set. Object literals,
 * named aliases, interfaces, intersections and unions all resolve to the union of their members.
 */
export function optionMembers(
  type: string,
  seen: Set<string> = new Set(),
): string[] {
  let text = withoutComments(type).replace(/\s+/g, " ").trim();
  while (text.startsWith("(") && closeBracket(text, 0) === text.length) {
    text = text.slice(1, -1).trim();
  }
  if (text === "" || text === "undefined" || text === "null") return [];
  const parts = splitTopLevel(text, "&").flatMap((part) =>
    splitTopLevel(part, "|"),
  );
  if (parts.length > 1) {
    return [...new Set(parts.flatMap((part) => optionMembers(part, seen)))];
  }
  if (text.startsWith("{")) {
    return splitTopLevel(text.slice(1, -1), ";")
      .map((member) => /^(?:readonly )?([A-Za-z_$][\w$]*)\??\s*:/.exec(member))
      .filter((match) => match !== null)
      .map((match) => match[1]);
  }
  if (text === "Intl.DateTimeFormatOptions") {
    return [...INTL_DATE_TIME_FORMAT_MEMBERS];
  }
  const pick = /^Pick<(.*)>$/.exec(text);
  if (pick !== null) {
    // `Pick<Options, "a" | "b">`: the picked keys, each checked against the base type's members.
    const [from, keys = ""] = splitTopLevel(pick[1], ",");
    const members = new Set(optionMembers(from, seen));
    return splitTopLevel(keys, "|").map((key) => {
      const name = /^"([A-Za-z_$][\w$]*)"$/.exec(key)?.[1];
      if (name === undefined || !members.has(name)) {
        throw new Error(
          `noThrow: "${text}" picks ${key}, not a member of ${from}`,
        );
      }
      return name;
    });
  }
  const base = text.replace(/<.*>$/, "");
  if (seen.has(base)) return [];
  seen.add(base);
  namedObjectTypeCache ??= namedObjectTypes();
  const body = namedObjectTypeCache.get(base);
  if (body === undefined) {
    throw new Error(`noThrow: unresolved options type "${text}"`);
  }
  return optionMembers(body, seen);
}

/**
 * The argument list of the corpus example for `entry` that passes the most arguments (so option
 * objects are exercised) and evaluates cleanly. Evaluated with `Function` in this realm, so
 * object and array literals share this realm's prototypes.
 */
function baselineArgs(entry: CorpusEntry): unknown[] | null {
  return exampleArgLists(entry)[0] ?? null;
}

/** Argument lists of every evaluable corpus example for `entry`, the longest first. */
function exampleArgLists(entry: CorpusEntry): unknown[][] {
  const scope = { ...(gmt as unknown as Record<string, unknown>) };
  const names = Object.keys(scope).filter((name) =>
    /^[A-Za-z_$][\w$]*$/.test(name),
  );
  const candidates: unknown[][] = [];
  for (const example of entry.examples ?? []) {
    let captured: unknown[] | null = null;
    const capture = (...args: unknown[]) => {
      captured ??= args;
    };
    try {
      // Evaluates the function's own JSDoc example, with every GMT export in scope.
      const run = new Function(...names, example.call);
      run(
        ...names.map((name) => (name === entry.name ? capture : scope[name])),
      );
    } catch {
      continue;
    }
    if (captured) candidates.push(captured);
  }
  return candidates.sort((a, b) => b.length - a.length);
}

function isFiniteNumber(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value);
}

function garbageCalls(
  baseline: unknown[],
  arity: number,
  required: boolean[],
): GarbageCall[] {
  const calls: GarbageCall[] = [];
  const positions = Math.max(arity, baseline.length);
  for (let position = 0; position < positions; position++) {
    for (const [label, value] of GARBAGE) {
      const args = baseline.slice();
      args[position] = value;
      const missingRequired =
        Boolean(required[position]) &&
        (value == null ||
          (typeof baseline[position] === "number" && !isFiniteNumber(value)));
      calls.push({ label: `arg${position}=${label}`, args, missingRequired });
    }
  }
  calls.push({
    label: "no arguments",
    args: [],
    missingRequired: required.some(Boolean),
  });
  return calls;
}

function loadCorpus(): CorpusEntry[] {
  return (
    JSON.parse(
      repoFile("apps/dox/src/generated/reference/gmt-corpus.json"),
    ) as CorpusEntry[]
  ).filter((entry) => entry.kind === "function");
}

/** Every public function of `namespace`, with its garbage calls. */
export function noThrowCases(namespace: string): NoThrowCase[] {
  const exports = gmt as unknown as Record<string, unknown>;
  return loadCorpus()
    .filter((entry) => entry.namespace === namespace)
    .map((entry) => {
      const fn = exports[entry.name];
      if (typeof fn !== "function") {
        throw new Error(
          `noThrow: ${entry.name} is in the corpus but not exported`,
        );
      }
      const { declared, arity, required } = readSignature(entry);
      const baseline = baselineArgs(entry);
      if (!baseline)
        throw new Error(`noThrow: no evaluable @example for ${entry.name}`);
      return {
        name: entry.name,
        fn: fn as (...args: unknown[]) => unknown,
        declared,
        readsClock: entry.module === "get",
        calls: garbageCalls(baseline, arity, required),
      };
    });
}

/**
 * A public function that takes an options bag, with a valid baseline call and the position of its
 * `options` parameter — the input of the options-object contract test (./optionsObject.test.ts).
 */
export type OptionsCase = {
  name: string;
  fn: (...args: unknown[]) => unknown;
  baseline: unknown[];
  position: number;
  sentinel: unknown;
  readsClock: boolean;
  /** Every member the options type documents, from the function's own source signature. */
  members: string[];
};

/** Every public function with a parameter named `options` (or `optionsArg`), across all namespaces. */
export function optionsCases(): OptionsCase[] {
  const exports = gmt as unknown as Record<string, unknown>;
  const seen = new Set<string>();
  const cases: OptionsCase[] = [];
  for (const entry of loadCorpus()) {
    if (seen.has(entry.name)) continue;
    seen.add(entry.name);
    const { declared, names, types } = readSignature(entry);
    const position = names.findIndex((name) => /^options(Arg)?$/.test(name));
    if (position < 0) continue;
    const sentinel = sentinelOf(declared);
    const fn = exports[entry.name] as (...args: unknown[]) => unknown;
    const valid = (args: unknown[]) => {
      try {
        return !deepEqual(fn(...args), sentinel.value);
      } catch {
        return false;
      }
    };
    const withoutOptions = (args: unknown[]) =>
      args.slice(0, position).concat(undefined);
    // The longest example that is valid both as written and with its options omitted, so a
    // sentinel for bad options is caused by the options alone; failing that (options required),
    // the longest valid example.
    const examples = exampleArgLists(entry);
    const baseline =
      examples.find((args) => valid(args) && valid(withoutOptions(args))) ??
      examples.find(valid);
    if (!sentinel.known || !baseline) {
      throw new Error(
        `optionsCases: no sentinel or baseline for ${entry.name}`,
      );
    }
    cases.push({
      name: entry.name,
      fn,
      baseline,
      position,
      sentinel: sentinel.value,
      readsClock: entry.module === "get",
      members: optionMembers(types[position] ?? ""),
    });
  }
  return cases;
}

/** Names of every exported function, so a function missing from the corpus is caught. */
export function exportedFunctionNames(): string[] {
  const polyfill = new Set(["toTemporalInstant"]);
  return Object.entries(gmt)
    .filter(
      ([name, value]) => typeof value === "function" && !polyfill.has(name),
    )
    .map(([name]) => name)
    .filter((name) => /^[a-z]/.test(name));
}

export function corpusFunctionNames(): string[] {
  return loadCorpus().map((entry) => entry.name);
}

/**
 * Every namespace that holds a public function, from the corpus, sorted. The harness fuzzes each
 * one, so a new namespace is covered the day it gains a function rather than when someone
 * remembers to list it (`intermodal` and `transport` were missed that way, PR #281).
 */
export function corpusNamespaces(): string[] {
  return [...new Set(loadCorpus().map((entry) => entry.namespace))].sort();
}

function matchesKind(result: unknown, kind: ReturnKind): boolean {
  switch (kind) {
    case "array":
      return Array.isArray(result);
    case "object":
      return (
        typeof result === "object" && result !== null && !Array.isArray(result)
      );
    case "number":
      return typeof result === "number" && Number.isFinite(result);
    default:
      return typeof result === kind;
  }
}

function describeDeclared(declared: DeclaredReturn): string {
  return [...declared.kinds, ...(declared.nullable ? ["null"] : [])].join(
    " | ",
  );
}

function show(value: unknown): string {
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || value === undefined) return String(value);
  return JSON.stringify(value) ?? String(value);
}

/**
 * The sentinel for a declared return type (context/coding-standards/api-contract.md sentinel table): `null` for
 * any nullable type, otherwise `""`, `false`, `[]` or `0n`. A non-nullable `number` has none.
 */
function sentinelOf(declared: DeclaredReturn): {
  known: boolean;
  value?: unknown;
} {
  if (declared.nullable) return { known: true, value: null };
  if (declared.kinds.length !== 1) return { known: false };
  const [kind] = declared.kinds;
  const sentinels: Partial<Record<ReturnKind, unknown>> = {
    string: "",
    boolean: false,
    array: [],
    bigint: 0n,
  };
  return kind in sentinels
    ? { known: true, value: sentinels[kind] }
    : { known: false };
}

/**
 * Functions whose documented result for "no valid input" is a default value rather than the
 * sentinel (their JSDoc: "Defaults to … if no valid unit is found"). The owner kept that behaviour
 * (CORE-8 row A1); the harness still checks they never throw and return their declared type.
 */
const DOCUMENTED_DEFAULT_RESULT = new Set([
  "getLargestDateDurationUnit",
  "getLargestDateTimeDurationUnit",
  "getLargestTimeDurationUnit",
]);

/** A description of every garbage call that threw or returned something outside its declared type. */
export function noThrowFailures(testCase: NoThrowCase): string[] {
  const failures: string[] = [];
  for (const { label, args, missingRequired } of testCase.calls) {
    let result: unknown;
    try {
      result = testCase.fn(...args);
    } catch (error) {
      failures.push(`${label}: threw ${String(error)}`);
      continue;
    }
    const { kinds, nullable } = testCase.declared;
    const typed =
      (nullable && result === null) ||
      kinds.some((kind) => matchesKind(result, kind));
    if (!typed) {
      failures.push(
        `${label}: returned ${show(result)}, declared ${describeDeclared(testCase.declared)}`,
      );
      continue;
    }
    // `readsClock` only exempts the call from the sentinel comparison below — its result
    // is the current moment, so it can never equal a fixed sentinel. The declared-type
    // assertion above still applies: a `get/` reader that reads the clock must still
    // return its declared type, never throw, and never silently drift into `unknown`.
    if (testCase.readsClock) continue;
    const sentinel = sentinelOf(testCase.declared);
    if (
      missingRequired &&
      sentinel.known &&
      !DOCUMENTED_DEFAULT_RESULT.has(testCase.name) &&
      !deepEqual(result, sentinel.value)
    ) {
      failures.push(
        `${label}: returned ${show(result)}, expected the sentinel ${show(sentinel.value)}`,
      );
    }
  }
  return failures;
}
