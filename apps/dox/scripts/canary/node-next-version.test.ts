import { compareVersions } from "../../../../scripts/lib/release-order.mjs";
import {
  pickNodeNextVersion,
  planNodeVersions,
} from "../../../../scripts/node-next-version.mjs";

// SemVer § 11 orders the versions; the Node.js distribution index (`version`, `files`) says which
// exist and which have a Linux x64 build.

const entry = (version: string, files = ["linux-x64"]) => ({ version, files });

describe("compareVersions", () => {
  it.each`
    a                                 | b                                 | order | rule
    ${"27.0.0-alpha.0.6.0"}           | ${"27.0.0-alpha.0.5.0"}           | ${1}  | ${"numeric identifier"}
    ${"27.0.0-alpha.0.10.0"}          | ${"27.0.0-alpha.0.9.0"}           | ${1}  | ${"numbers, not text"}
    ${"27.0.0"}                       | ${"27.0.0-alpha.0.6.0"}           | ${1}  | ${"release above prerelease"}
    ${"27.0.0-alpha.0.6.0"}           | ${"26.15.1"}                      | ${1}  | ${"major decides first"}
    ${"26.16.0"}                      | ${"26.15.1"}                      | ${1}  | ${"minor as a number"}
    ${"26.15.10"}                     | ${"26.15.9"}                      | ${1}  | ${"patch as a number"}
    ${"27.0.0-rc.1"}                  | ${"27.0.0-alpha.9"}               | ${1}  | ${"ASCII order"}
    ${"1.0.0-alpha.9007199254740993"} | ${"1.0.0-alpha.9007199254740992"} | ${1}  | ${"prerelease number above 2^53"}
    ${"9007199254740993.0.0"}         | ${"9007199254740992.0.0"}         | ${1}  | ${"major above 2^53"}
    ${"1.0.0-alpha"}                  | ${"1.0.0-1"}                      | ${1}  | ${"letters above numeric"}
    ${"1.0.0-alpha.1"}                | ${"1.0.0-alpha"}                  | ${1}  | ${"more identifiers is higher"}
    ${"1.0.0-alpha"}                  | ${"1.0.0-Beta"}                   | ${1}  | ${"ASCII puts upper case first"}
    ${"1.0.0+a"}                      | ${"1.0.0+b"}                      | ${0}  | ${"build metadata has no order"}
    ${"27.0.0-alpha.0.6.0"}           | ${"27.0.0-alpha.0.6.0"}           | ${0}  | ${"equal"}
  `(
    "'$a' against '$b' is $order, and the reverse the other way ($rule)",
    ({ a, b, order }) => {
      expect(compareVersions(a, b)).toBe(order);
      expect(compareVersions(b, a)).toBe(order === 0 ? 0 : -order);
    },
  );

  it.each`
    bad
    ${"v27.0.0"}
    ${"27.0"}
    ${""}
    ${"01.0.0"}
    ${"1.0.0-01"}
    ${"1.0.0-"}
    ${"1.0.0\n"}
  `("'$bad' is not a SemVer version, on either side", ({ bad }) => {
    expect(() => compareVersions(bad, "1.0.0")).toThrow("not a SemVer version");
    expect(() => compareVersions("1.0.0", bad)).toThrow("not a SemVer version");
  });
});

describe("pickNodeNextVersion", () => {
  it.each`
    case                                        | entries                                                                             | version
    ${"alphas of the next line above releases"} | ${[entry("v27.0.0-alpha.0.6.0"), entry("v26.15.1"), entry("v27.0.0-alpha.0.5.0")]}  | ${"27.0.0-alpha.0.6.0"}
    ${"a release beside its own alphas"}        | ${[entry("v27.0.0-alpha.0.6.0"), entry("v27.0.0"), entry("v26.16.0")]}              | ${"27.0.0"}
    ${"no prerelease in the list"}              | ${[entry("v26.15.1"), entry("v24.11.0")]}                                           | ${"26.15.1"}
    ${"the newest entry lacks linux-x64"}       | ${[entry("v27.0.0", ["linux-arm64"]), entry("v26.15.1")]}                           | ${"26.15.1"}
    ${"an unsorted list"}                       | ${[entry("v24.11.0"), entry("v26.15.1"), entry("v22.0.0")]}                         | ${"26.15.1"}
    ${"an entry that is not SemVer"}            | ${[entry("v99"), entry("99.0.0"), entry("v26.15.1\nskip=true"), entry("v26.15.1")]} | ${"26.15.1"}
    ${"entries of another shape"}               | ${[null, 5, { version: 28 }, { version: "v28.0.0" }, entry("v26.15.1")]}            | ${"26.15.1"}
  `("$case: picks '$version'", ({ entries, version }) => {
    expect(pickNodeNextVersion(entries)).toBe(version);
  });

  it.each`
    case                    | entries                                 | message
    ${"an empty list"}      | ${[]}                                   | ${"no Node version with a linux-x64 build"}
    ${"no linux-x64 build"} | ${[entry("v26.15.1", ["osx-x64-tar"])]} | ${"no Node version with a linux-x64 build"}
    ${"an object"}          | ${{}}                                   | ${"not a list"}
    ${"null"}               | ${null}                                 | ${"not a list"}
  `("$case: throws", ({ entries, message }) => {
    expect(() => pickNodeNextVersion(entries)).toThrow(message);
  });
});

describe("planNodeVersions", () => {
  it.each`
    newest                  | node                    | skip
    ${"26.15.1"}            | ${"26.15.1"}            | ${true}
    ${"26.16.0"}            | ${"26.15.1"}            | ${false}
    ${"27.0.0"}             | ${"26.16.0"}            | ${false}
    ${"27.0.0-alpha.0.6.0"} | ${"26.15.1"}            | ${false}
    ${"27.0.0"}             | ${"27.0.0-alpha.0.6.0"} | ${false}
  `(
    "newest '$newest' beside a node leg on '$node' gives skip $skip",
    ({ newest, node, skip }) => {
      expect(planNodeVersions([entry(`v${newest}`)], node)).toEqual({
        node,
        next: newest,
        skip,
      });
    },
  );

  it("throws on a bad index, so there is no skip at all", () => {
    expect(() => planNodeVersions({}, "26.15.1")).toThrow("not a list");
  });
});
