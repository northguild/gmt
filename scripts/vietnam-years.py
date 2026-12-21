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
from bisect import bisect_left, bisect_right
from datetime import date, timedelta
from pathlib import Path

from skyfield.api import Loader
from skyfield.framelib import ecliptic_frame
from skyfield.searchlib import find_discrete

YEAR_TABLES = Path(__file__).parents[1] / "packages/gmt/src/internal/lunisolar/yearTables.ts"
DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"
UNIX_EPOCH = date(1970, 1, 1)
UNIX_EPOCH_JD = 2440587.5
UTC_START_JD = 2441317.5  # 1972-01-01; before it UT1 stands for civil time
WINTER_SOLSTICE = 9  # solar longitude 270 degrees, divided by 30

# Years where this script and ICU4X 2.2.0 differ: a new moon lies close to midnight.
KNOWN_DIFFERENCES = {"chinaYearData": [2057, 2097], "koreaYearData": [2074, 2096]}


def new_moons_and_terms(folder):
    """The UTC Julian day of each new moon and of each principal solar term, 1898-2106."""
    load = Loader(folder)
    ts, eph = load.timescale(builtin=True), load("de440s.bsp")
    earth, sun, moon = eph["earth"], eph["sun"], eph["moon"]

    def longitude(t, body):
        return earth.at(t).observe(body).apparent().frame_latlon(ecliptic_frame)[1].degrees

    def half_month(t):
        return (((longitude(t, moon) - longitude(t, sun)) % 360) // 180).astype(int)

    def solar_term(t):
        return (longitude(t, sun) // 30).astype(int) % 12

    def utc(t):
        return t.ut1 if t.tt < UTC_START_JD else t.tt - (t.delta_t + t.dut1) / 86400

    half_month.step_days, solar_term.step_days = 5, 10
    span = ts.utc(1898, 1, 1), ts.utc(2106, 12, 31)
    moons = [utc(t) for t, v in zip(*find_discrete(*span, half_month, epsilon=1e-6)) if v == 0]
    terms = [(utc(t), v) for t, v in zip(*find_discrete(*span, solar_term, epsilon=1e-6))]
    return moons, terms


def epoch_day(year, month, day):
    return (date(year, month, day) - UNIX_EPOCH).days


def pack(year, months):
    """Bits 0-12: 30-day months. 13-16: leap month ordinal. 17-22: days from January 19."""
    bits = sum(1 << i for i, (_, length, _) in enumerate(months) if length == 30)
    leap = next((i + 1 for i, (_, _, is_leap) in enumerate(months) if is_leap), 0)
    value = bits | leap << 13 | (months[0][0] - epoch_day(year, 1, 19)) << 17
    return "".join(DIGITS[value // 36**i % 36] for i in range(4, -1, -1))


def packed_years(moons, terms, offset_at, first, last):
    """The packed years, with civil days at the UTC offset in hours that `offset_at(jd)` gives."""

    def civil_day(jd):
        return int((jd - UNIX_EPOCH_JD + offset_at(jd) / 24) // 1)

    new_days = [civil_day(jd) for jd in moons]
    term_days = [civil_day(jd) for jd, _ in terms]
    solstices = [civil_day(jd) for jd, term in terms if term == WINTER_SOLSTICE]
    solstice_of = {(UNIX_EPOCH + timedelta(day)).year: day for day in solstices}
    years = {}
    for year in range(first - 1, last + 1):
        start, end = (bisect_right(new_days, solstice_of[y]) - 1 for y in (year, year + 1))
        number, leap_found = 11, False
        for i in range(start, end):
            day, next_day = new_days[i], new_days[i + 1]
            has_term = bisect_left(term_days, next_day) > bisect_left(term_days, day)
            is_leap = i > start and end - start == 13 and not leap_found and not has_term
            leap_found = leap_found or is_leap
            if i > start and not is_leap:
                number = number % 12 + 1
            lunar_year = year if number > 10 else year + 1
            years.setdefault(lunar_year, []).append((day, next_day - day, is_leap))
    return [pack(year, years[year]) for year in range(first, last + 1)]


def offset_from(before, *changes):
    """An offset of `before` hours, then each change given as (local date, old, new)."""

    def offset_at(jd):
        offset = before
        for day, old, new in changes:
            if jd >= UNIX_EPOCH_JD + epoch_day(*day) - old / 24:
                offset = new
        return offset

    return offset_at


BEIJING = 1397 / 180
CHINA = offset_from(BEIJING, ((1929, 1, 1), BEIJING, 8))
KOREA = offset_from(9, ((1954, 3, 21), 9, 8.5), ((1961, 8, 10), 8.5, 9))
VIETNAM = offset_from(BEIJING, ((1929, 1, 1), BEIJING, 8), ((1968, 1, 1), 8, 7))


def icu4x_years(name):
    literals = re.search(name + r'\s*=\s*((?:\s*"[0-9a-z]+"\s*\+?)+)', YEAR_TABLES.read_text())
    return re.findall(r"[0-9a-z]{5}", "".join(re.findall(r'"(\w+)"', literals.group(1))))


def main(folder):
    moons, terms = new_moons_and_terms(folder)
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
