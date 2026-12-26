"""Shared parts of the Hindu and Nepal month-table generators: the JPL DE440 ephemeris, a time
scale with GMT's two-part Delta T, and sunrise and sunset at a place. The generators are run by hand
with `uv run`, which installs the packages each one pins; nothing here runs on its own.

Delta T (TT - UT) has two parts, joined at 1 January 2026 (JD 2461041.5):
- before: the measured values, daily since 1973, from the IERS file `finals2000A.all` bundled in
  Skyfield 1.55 (`builtin=True`, so no download can change a result);
- from then on: GMT's model, the formula of `packages/gmt/src/internal/astronomy/deltaT.ts`.

Sunrise and sunset are the moments the altitude of the Sun's centre at a place reaches the value the
caller gives, which holds whatever refraction and semidiameter the caller's rule allows. The altitude
is the almanac one, sin h = sin(latitude) sin(dec) + cos(latitude) cos(dec) cos(hour angle), from the
Sun's geocentric apparent right ascension and declination of date: the Sun's parallax (8.8 arcseconds,
about 0.65 s of time) is not applied, and no refraction is added by Skyfield.
"""

import hashlib
import sys
from pathlib import Path

import numpy as np
from skyfield.api import Loader
from skyfield.timelib import Timescale

from lib.lunisolar_years import UNIX_EPOCH_JD

EPHEMERIS = "de440s.bsp"
EPHEMERIS_SHA256 = "c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2"
MODEL_FROM_JD = 2461041.5  # 2026-01-01
DAY_SECONDS = 86400.0
CHUNK = 4000  # times per Skyfield call, which bounds the memory of the nutation series


def model_delta_t(jd):
    """TT - UT in seconds at a Julian Day: `deltaTSecondsAt` of
    `packages/gmt/src/internal/astronomy/deltaT.ts`, copied; change both together."""
    year = 1970 + (jd - UNIX_EPOCH_JD) / 365.2425
    t = (year - 1825) / 100
    oscillation = (3.5 * 14) / (2 * np.pi) * np.cos(2 * np.pi * (t + 0.75) / 14)
    return 36.525 * (0.86 * t * t + oscillation) - 150.7


def load_de440(folder):
    """The time scale and the DE440 ephemeris in `folder`; stops unless the file's SHA-256 matches."""
    path = Path(folder) / EPHEMERIS
    if not path.is_file():
        sys.exit(f"{path} not found")
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != EPHEMERIS_SHA256:
        sys.exit(f"{path}: SHA-256 is {digest}, not {EPHEMERIS_SHA256}")
    load = Loader(folder)
    measured = load.timescale(builtin=True)

    def delta_t(tt):
        return np.where(
            np.asarray(tt) < MODEL_FROM_JD, measured.delta_t_function(tt), model_delta_t(tt)
        )[()]

    ts = Timescale(delta_t, measured.leap_dates, measured.leap_offsets)
    return ts, load(EPHEMERIS)


def sun_events(ts, eph, latitude, longitude, altitude, days):
    """Sunrise and sunset on each of the civil `days` (days from 1970-01-01) at a place, as two
    arrays of TT Julian Days. `altitude` is that of the Sun's centre at the event, in degrees.

    The place must be far from the polar circles: the Sun must rise and set every day, within three
    hours of 06:00 and 18:00 local mean time."""
    earth, sun = eph["earth"], eph["sun"]
    phi = np.radians(latitude)

    def height(tt):
        t = ts.tt_jd(tt)
        ra, dec, _ = earth.at(t).observe(sun).apparent().radec("date")
        hour = np.radians((t.gast + longitude / 15 - ra.hours) * 15)
        delta = dec.radians
        up = np.sin(phi) * np.sin(delta) + np.cos(phi) * np.cos(delta) * np.cos(hour)
        return np.degrees(np.arcsin(up)) - altitude

    def solve(guess):
        """The secant method from `guess`, to a millisecond."""
        previous, current = guess, guess + 60 / DAY_SECONDS
        previous_height, current_height = height(previous), height(current)
        for _ in range(12):
            step = current_height * (current - previous) / (current_height - previous_height)
            previous, previous_height = current, current_height
            current = current - step
            if np.max(np.abs(step)) * DAY_SECONDS < 1e-3:
                return current
            current_height = height(current)
            # A converged time gives two equal heights: hold it instead of dividing by zero.
            same = current_height == previous_height
            previous_height = np.where(same, previous_height + 1e-9, previous_height)
        sys.exit("sunrise or sunset did not converge")

    days = np.asarray(days, dtype=float)
    rises, sets = [], []
    for start in range(0, len(days), CHUNK):
        noon = UNIX_EPOCH_JD + days[start : start + CHUNK] + 0.5 - longitude / 360
        noon = noon + ts.delta_t_function(noon) / DAY_SECONDS
        rises.append(solve(noon - 0.25))
        sets.append(solve(noon + 0.25))
    return np.concatenate(rises), np.concatenate(sets)
