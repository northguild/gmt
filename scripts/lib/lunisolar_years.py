"""Shared parts of the lunisolar year-table generators, `scripts/vietnam-years.py` and
`scripts/japan-years.py`. The generators are run by hand with `uv run`, which installs the
packages each one pins; nothing here runs on its own.

New moons and solar longitudes come from the JPL DE440 ephemeris, short version (`de440s.bsp`),
apparent and of date.
"""

from bisect import bisect_left, bisect_right
from datetime import date, timedelta

from skyfield.api import Loader
from skyfield.framelib import ecliptic_frame
from skyfield.searchlib import find_discrete

DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"
UNIX_EPOCH = date(1970, 1, 1)
UNIX_EPOCH_JD = 2440587.5
UTC_START_JD = 2441317.5  # 1972-01-01; before it UT1 stands for civil time
WINTER_SOLSTICE = 9  # solar longitude 270 degrees, divided by 30


def new_moons_and_terms(folder, first, last):
    """The UTC Julian day of each new moon and of each principal solar term, `first`-`last`."""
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
    span = ts.utc(first, 1, 1), ts.utc(last, 12, 31)
    moons = [utc(t) for t, v in zip(*find_discrete(*span, half_month, epsilon=1e-6)) if v == 0]
    terms = [(utc(t), v) for t, v in zip(*find_discrete(*span, solar_term, epsilon=1e-6))]
    return moons, terms


def epoch_day(year, month, day):
    return (date(year, month, day) - UNIX_EPOCH).days


def civil_day(jd, offset_at):
    """The epoch day of `jd` at the UTC offset in hours that `offset_at(jd)` gives."""
    return int((jd - UNIX_EPOCH_JD + offset_at(jd) / 24) // 1)


def pack(year, months):
    """Bits 0-12: 30-day months. 13-16: leap month ordinal. 17-22: days from January 19."""
    bits = sum(1 << i for i, (_, length, _) in enumerate(months) if length == 30)
    leap = next((i + 1 for i, (_, _, is_leap) in enumerate(months) if is_leap), 0)
    value = bits | leap << 13 | (months[0][0] - epoch_day(year, 1, 19)) << 17
    return "".join(DIGITS[value // 36**i % 36] for i in range(4, -1, -1))


def packed_years(moons, terms, offset_at, first, last):
    """The packed years by the Chinese rule, with civil days at the offset `offset_at` gives."""
    new_days = [civil_day(jd, offset_at) for jd in moons]
    term_days = [civil_day(jd, offset_at) for jd, _ in terms]
    solstices = [civil_day(jd, offset_at) for jd, term in terms if term == WINTER_SOLSTICE]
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
