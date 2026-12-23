# /// script
# requires-python = ">=3.9"
# dependencies = ["skyfield==1.55", "jplephem==2.24", "numpy>=2.0.2"]
# ///
"""Computes `vietnamYearData` (packages/gmt/src/internal/lunisolar/vietnamYears.ts), 1967-2102.

Usage: uv run scripts/vietnam-years.py <folder holding de440s.bsp>

A development tool. Nothing imports it and CI does not run it. It prints the table as one line.

Needs the JPL DE440 ephemeris, short version, which is not in this repository:
https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp (32,726,016 bytes)
SHA-256 c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2

Rule: a month starts on the civil day of the new moon, month 11 holds the winter solstice, and when
13 months lie between two solstices the first without a principal solar term is the leap month.
"""

import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # no __pycache__ under scripts/, which other tools walk

from lib.lunisolar_years import new_moons_and_terms, offset_from, packed_years

YEAR_TABLES = Path(__file__).parents[1] / "packages/gmt/src/internal/lunisolar/yearTables.ts"

# Years where this script and ICU4X 2.2.0 differ: a new moon lies close to midnight.
KNOWN_DIFFERENCES = {"chinaYearData": [2057, 2097], "koreaYearData": [2074, 2096]}


BEIJING = 1397 / 180
CHINA = offset_from(BEIJING, ((1929, 1, 1), BEIJING, 8))
KOREA = offset_from(9, ((1954, 3, 21), 9, 8.5), ((1961, 8, 10), 8.5, 9))
VIETNAM = offset_from(BEIJING, ((1929, 1, 1), BEIJING, 8), ((1968, 1, 1), 8, 7))


def icu4x_years(name):
    literals = re.search(name + r'\s*=\s*((?:\s*"[0-9a-z]+"\s*\+?)+)', YEAR_TABLES.read_text())
    return re.findall(r"[0-9a-z]{5}", "".join(re.findall(r'"(\w+)"', literals.group(1))))


def main(folder):
    moons, terms = new_moons_and_terms(folder, 1898, 2106)
    for name, offset_at in (("chinaYearData", CHINA), ("koreaYearData", KOREA)):
        pairs = zip(packed_years(moons, terms, offset_at, 1912, 2102), icu4x_years(name))
        differences = [1912 + i for i, (ours, theirs) in enumerate(pairs) if ours != theirs]
        if differences != KNOWN_DIFFERENCES[name]:
            sys.exit(f"{name}: differs in {differences}, expected {KNOWN_DIFFERENCES[name]}")
    print("".join(packed_years(moons, terms, VIETNAM, 1967, 2102)))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: uv run scripts/vietnam-years.py <folder holding de440s.bsp>")
    main(sys.argv[1])
