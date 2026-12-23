# /// script
# requires-python = ">=3.9"
# dependencies = ["skyfield==1.55", "jplephem==2.24", "numpy>=2.0.2"]
# ///
"""Computes `japanYearData` (packages/gmt/src/internal/lunisolar/japanYears.ts), 1888-2102.

Usage: uv run scripts/japan-years.py <folder holding de440s.bsp>

A development tool. Nothing imports it and CI does not run it. It prints the table, with leap month
11 for 2033-34, as one line on stdout, and the 2033 and 2034 entries of the three namings on stderr.

Needs the JPL DE440 ephemeris, short version, which is not in this repository:
https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp (32,726,016 bytes)
SHA-256 c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2

Rule, that of the Tenpo calendar (NAOJ, 2033 nen mondai), on civil days at UTC+9:
- a month starts on the civil day of the new moon;
- the months holding solar longitudes 270, 0, 90 and 180 degrees are months 11, 2, 5 and 8;
- where two such months are three apart, the two between take the numbers between;
- where they are four apart, the one of the three between with no principal term is the leap month
  and takes the number of the month before it;
- any other case is unresolved. So is a leap month in a span next to an unresolved span, with the
  months between the two, because its place rests on the contested month they share.
"""

import sys
from bisect import bisect_left
from datetime import timedelta

sys.dont_write_bytecode = True  # no __pycache__ under scripts/, which other tools walk

from lib.lunisolar_years import (
    UNIX_EPOCH,
    civil_day,
    epoch_day,
    new_moons_and_terms,
    offset_from,
    pack,
    packed_years,
)

FIRST_YEAR, LAST_YEAR = 1888, 2102
JAPAN = offset_from(9)
ANCHORS = {9: 11, 0: 2, 3: 5, 6: 8}  # solar longitude divided by 30: month number

# The first day of each month the rule cannot name, and the three published names of those months
# (NAOJ's plans 1 to 3). A trailing L marks a leap month.
UNRESOLVED_STARTS = [
    (2033, 8, 25),
    (2033, 9, 23),
    (2033, 10, 23),
    (2033, 11, 22),
    (2033, 12, 22),
    (2034, 1, 20),
    (2034, 2, 19),
]
RESOLUTIONS = {
    "leap-month-11": "8 9 10 11 11L 12 1",
    "leap-month-7": "7L 8 9 10 11 12 1",
    "leap-month-1": "8 9 10 11 12 1 1L",
}


def tenpo_months(new_days, terms):
    """The (number, is_leap) of each month by index, and the indexes the rule cannot name."""
    term_days = [day for day, _ in terms]
    anchors = []
    for day, term in terms:
        if term in ANCHORS:
            anchors.append((bisect_left(new_days, day + 1) - 1, ANCHORS[term]))

    names, unresolved, previous_leap, after_unresolved = {}, set(), None, False
    for (start, number), (end, next_number) in zip(anchors, anchors[1:]):
        between = range(start + 1, end)
        termless = [
            i
            for i in between
            if bisect_left(term_days, new_days[i + 1]) == bisect_left(term_days, new_days[i])
        ]
        names[start] = (number, False)
        leap = None
        if end - start == 4 and len(termless) == 1:
            leap = termless[0]
        elif end - start != 3:
            unresolved.update(range(start, end))
            if previous_leap is not None:
                unresolved.update(range(previous_leap, start))
            previous_leap, after_unresolved = None, True
            continue
        for i in between:
            if i != leap:
                number = number % 12 + 1
            names[i] = (number, i == leap)
        if after_unresolved and leap is not None:
            unresolved.update(range(start, leap + 1))
        previous_leap, after_unresolved = leap, False
        if number % 12 + 1 != next_number:
            sys.exit(f"months {start} to {end} do not reach month {next_number}")
    return names, unresolved


def lunar_years(new_days, names):
    """Each lunar year's months, as the (first day, length, is_leap) that `pack` reads."""
    years, year = {}, None
    for i in sorted(names):
        number, is_leap = names[i]
        if number == 1 and not is_leap:
            year = (UNIX_EPOCH + timedelta(new_days[i])).year
        if year is not None:
            years.setdefault(year, []).append((new_days[i], new_days[i + 1] - new_days[i], is_leap))
    return years


def check_years(resolution, years):
    for year in range(FIRST_YEAR, LAST_YEAR + 1):
        months = years[year]
        if len(months) not in (12, 13):
            sys.exit(f"{resolution} {year}: {len(months)} months")
        if any(length not in (29, 30) for _, length, _ in months):
            sys.exit(f"{resolution} {year}: a month that is not 29 or 30 days")
        if sum(1 for _, _, is_leap in months if is_leap) != len(months) - 12:
            sys.exit(f"{resolution} {year}: leap months do not match the month count")
        if months[0][0] + sum(length for _, length, _ in months) != years[year + 1][0][0]:
            sys.exit(f"{resolution} {year}: does not end where the next year starts")


def main(folder):
    moons, terms = new_moons_and_terms(folder, 1886, 2106)
    new_days = [civil_day(jd, JAPAN) for jd in moons]
    names, unresolved = tenpo_months(new_days, [(civil_day(jd, JAPAN), v) for jd, v in terms])

    # Only the months of the table matter; the ends of the span have no anchor on one side.
    table_span = range(
        bisect_left(new_days, epoch_day(FIRST_YEAR, 1, 1)),
        bisect_left(new_days, epoch_day(LAST_YEAR + 1, 3, 1)),
    )
    found = [new_days[i] for i in sorted(unresolved) if i in table_span]
    expected = [epoch_day(*day) for day in UNRESOLVED_STARTS]
    if found != expected:
        sys.exit(f"unresolved months: {[str(UNIX_EPOCH + timedelta(day)) for day in found]}")
    if any(i not in names and i not in unresolved for i in table_span):
        sys.exit("a month of the table has no name")

    first_unresolved = new_days.index(expected[0])
    tables = {}
    for resolution, codes in RESOLUTIONS.items():
        named = dict(names)
        for i, code in enumerate(codes.split(), first_unresolved):
            named[i] = (int(code.rstrip("L")), code.endswith("L"))
        years = lunar_years(new_days, named)
        check_years(resolution, years)
        tables[resolution] = [pack(y, years[y]) for y in range(FIRST_YEAR, LAST_YEAR + 1)]

    table = tables["leap-month-11"]
    if packed_years(moons, terms, JAPAN, FIRST_YEAR, LAST_YEAR) != table:
        sys.exit("the Chinese rule at UTC+9 differs from the leap-month-11 table")
    for resolution, packed in tables.items():
        differs = [FIRST_YEAR + i for i, (a, b) in enumerate(zip(table, packed)) if a != b]
        if any(year not in (2033, 2034) for year in differs):
            sys.exit(f"{resolution}: differs from leap-month-11 in {differs}")
        overrides = [packed[year - FIRST_YEAR] for year in (2033, 2034)]
        print(f"{resolution}: 2033 {overrides[0]}, 2034 {overrides[1]}", file=sys.stderr)
    print("".join(table))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: uv run scripts/japan-years.py <folder holding de440s.bsp>")
    main(sys.argv[1])
