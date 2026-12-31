/**
 * Orders version numbers as Semantic Versioning 2.0.0 § 11 orders them: `compareReleases` for
 * releases alone, `compareVersions` when a version may be a prerelease.
 */

const RELEASE = /^([0-9]+)\.([0-9]+)\.([0-9]+)$/;

/**
 * @param {string} a  an `x.y.z` release
 * @param {string} b  an `x.y.z` release
 * @returns {-1 | 0 | 1}  -1 when `a` is older than `b`, 1 when newer, 0 when the same
 * @throws {Error} when either is not `x.y.z`
 */
export function compareReleases(a, b) {
  const pa = RELEASE.exec(a);
  const pb = RELEASE.exec(b);
  if (pa === null || pb === null) {
    throw new Error(`not a x.y.z version: ${pa === null ? a : b}`);
  }
  for (let i = 1; i <= 3; i++) {
    const order = compareNumbers(pa[i], pb[i]);
    if (order !== 0) return order;
  }
  return 0;
}

/**
 * Two strings of digits as numbers. SemVer sets no upper bound, so they are read as BigInt.
 * @param {string} a @param {string} b
 * @returns {-1 | 0 | 1}
 */
function compareNumbers(a, b) {
  const x = BigInt(a);
  const y = BigInt(b);
  if (x === y) return 0;
  return x < y ? -1 : 1;
}

// The SemVer 2.0.0 grammar: no leading zero in a number, identifiers of ASCII letters, digits and
// hyphens.
const NUMBER = "(?:0|[1-9][0-9]*)";
const PRERELEASE = `(?:${NUMBER}|[0-9]*[A-Za-z-][0-9A-Za-z-]*)`;
const VERSION = new RegExp(
  `^(${NUMBER})\\.(${NUMBER})\\.(${NUMBER})` +
    `(?:-(${PRERELEASE}(?:\\.${PRERELEASE})*))?` +
    `(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$`,
);

/**
 * @param {string} text
 * @returns {boolean}  whether `text` is a SemVer version, prerelease and build metadata included
 */
export function isVersion(text) {
  return VERSION.test(text);
}

/** @param {string} text */
function parseVersion(text) {
  const match = VERSION.exec(text);
  if (match === null) throw new Error(`not a SemVer version: ${text}`);
  return {
    numbers: [match[1], match[2], match[3]],
    prerelease: match[4]?.split(".") ?? [],
  };
}

/**
 * § 11.4: two numeric identifiers compare as numbers, a numeric one is lower than one with
 * letters, and two with letters compare in ASCII order.
 * @param {string} a @param {string} b
 * @returns {-1 | 0 | 1}
 */
function compareIdentifiers(a, b) {
  if (a === b) return 0;
  const numberA = /^[0-9]+$/.test(a);
  const numberB = /^[0-9]+$/.test(b);
  if (numberA !== numberB) return numberA ? -1 : 1;
  if (numberA) return compareNumbers(a, b);
  return a < b ? -1 : 1;
}

/**
 * § 11.3 and § 11.4: a prerelease is lower than its release; otherwise the identifiers compare left
 * to right, and when all are equal the longer list is higher.
 * @param {string[]} a @param {string[]} b  empty for a release
 * @returns {-1 | 0 | 1}
 */
function comparePrereleases(a, b) {
  if (a.length === 0 || b.length === 0) {
    if (a.length === b.length) return 0;
    return a.length === 0 ? 1 : -1;
  }
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const order = compareIdentifiers(a[i], b[i]);
    if (order !== 0) return order;
  }
  if (a.length === b.length) return 0;
  return a.length < b.length ? -1 : 1;
}

/**
 * Orders two SemVer versions, prereleases included, by Semantic Versioning 2.0.0 § 11.
 * @param {string} a  `x.y.z` or `x.y.z-<identifiers>`, build metadata ignored
 * @param {string} b  `x.y.z` or `x.y.z-<identifiers>`, build metadata ignored
 * @returns {-1 | 0 | 1}
 * @throws {Error} when either is not a SemVer version
 */
export function compareVersions(a, b) {
  const va = parseVersion(a);
  const vb = parseVersion(b);
  for (let i = 0; i < 3; i++) {
    const order = compareIdentifiers(va.numbers[i], vb.numbers[i]);
    if (order !== 0) return order;
  }
  return comparePrereleases(va.prerelease, vb.prerelease);
}
