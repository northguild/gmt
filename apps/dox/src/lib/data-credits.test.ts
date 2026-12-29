// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { raw } from "~/widgets/builders";
import { renderHtml } from "~/widgets/test-fixture";
import milkyWay from "../assets/hero-milkyway.json";
import sky from "../assets/hero-sky.json";
import moon from "../assets/sky-moon.json";
import orbitsData from "../assets/sky-orbits.json";
import orbits from "../assets/sky-orbits.source.json";
import sun from "../assets/sky-sun.json";
import {
  ACCESSIBILITY_CREDIT,
  COASTLINES,
  EARTH_IMAGERY,
  HYG_COMMIT,
  LICENCE_CREDIT,
  MILKY_WAY,
  MOON_IMAGERY,
  NE_TAG,
  NIGHT_SKY,
  OSE_LOGO,
  DISTANT_ORBITS,
  PASS_ORBITS,
  PLANET_ORBITS,
  SMALL_BODY_ORBITS,
  renderDataCreditsHtml,
  SKY_CREDITS,
  STATE_BOUNDARIES,
  SUN_IMAGERY,
  TBB_TAG,
  TZ_BOUNDARIES,
  watchDataCredits,
} from "./data-credits";
import {
  ACCESSIBILITY_LINK_TEXT,
  ACCESSIBILITY_URL,
} from "./accessibility-statement";
import { LICENCE_LEAD, LICENCE_LINK_TEXT, LICENCE_URL } from "./licence";

function show(
  credits: Parameters<typeof renderDataCreditsHtml>[0],
  opts: Parameters<typeof renderDataCreditsHtml>[1],
): void {
  renderHtml(raw(renderDataCreditsHtml(credits, opts)));
}

/** The credit listed under `label`: terms and definitions pair up in source order. */
const text = (label: string) => {
  const at = screen
    .getAllByRole("term", { hidden: true })
    .findIndex((t) => t.textContent === label);
  return screen.getAllByRole("definition", { hidden: true })[at];
};

describe("the coastline credit", () => {
  it("is listed after the time zone boundaries, naming Natural Earth as public domain", () => {
    show([TZ_BOUNDARIES, COASTLINES], { id: "c", placement: "corner" });
    const labels = screen
      .getAllByRole("term", { hidden: true })
      .map((t) => t.textContent);
    expect(labels).toEqual(["Time zone boundaries", "Coastlines"]);
    expect(text("Coastlines")).toHaveTextContent(
      `Natural Earth (public domain, ${NE_TAG}).`,
    );
  });

  it("links Natural Earth and the pinned tag", () => {
    show([COASTLINES], { id: "c", placement: "corner" });
    expect(
      screen.getByRole("link", { name: "Natural Earth", hidden: true }),
    ).toHaveAttribute("href", "https://www.naturalearthdata.com/");
    expect(
      screen.getByRole("link", { name: NE_TAG, hidden: true }),
    ).toHaveAttribute(
      "href",
      `https://github.com/nvkelso/natural-earth-vector/releases/tag/${NE_TAG}`,
    );
    expect(NE_TAG).toBe("v5.1.2");
  });
});

describe("the state outline credit", () => {
  it("is labelled State outlines and names Natural Earth as public domain", () => {
    show([TZ_BOUNDARIES, COASTLINES, STATE_BOUNDARIES], {
      id: "c",
      placement: "corner",
    });
    const labels = screen
      .getAllByRole("term", { hidden: true })
      .map((t) => t.textContent);
    expect(labels).toEqual([
      "Time zone boundaries",
      "Coastlines",
      "State outlines",
    ]);
    expect(text("State outlines")).toHaveTextContent(
      `State and territory outlines: Natural Earth 5.1.2, public domain (${NE_TAG}).`,
    );
  });

  it("links Natural Earth and the pinned tag", () => {
    show([STATE_BOUNDARIES], { id: "c", placement: "corner" });
    expect(
      screen.getByRole("link", { name: "Natural Earth", hidden: true }),
    ).toHaveAttribute("href", "https://www.naturalearthdata.com/");
    expect(
      screen.getByRole("link", { name: NE_TAG, hidden: true }),
    ).toHaveAttribute(
      "href",
      `https://github.com/nvkelso/natural-earth-vector/releases/tag/${NE_TAG}`,
    );
  });
});

describe("the night sky credit", () => {
  it("is labelled Stars and links the pinned catalogue commit and the licence", () => {
    show([NIGHT_SKY], { id: "c", placement: "stack" });
    expect(text("Stars")).toHaveTextContent(
      "HYG v4.4 by astronexus, from Hipparcos, Yale Bright Star and Gliese, adapted to the stars of magnitude 5.5 and brighter (CC BY-SA 4.0).",
    );
    // The cut it names is the one the star list was made with.
    expect(text("Stars")).toHaveTextContent(
      `magnitude ${sky.magnitudeLimit} and brighter`,
    );
    expect(
      screen.getByRole("link", { name: "HYG v4.4", hidden: true }),
    ).toHaveAttribute(
      "href",
      `https://codeberg.org/astronexus/hyg/src/commit/${HYG_COMMIT}`,
    );
    expect(
      screen.getByRole("link", { name: "CC BY-SA 4.0", hidden: true }),
    ).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by-sa/4.0/",
    );
    expect(HYG_COMMIT).toBe("53e3df311869e813ace5f1ad2ec4ce909f13256c");
  });
});

describe("the Milky Way credit", () => {
  it("is labelled Milky Way, credits ESO's photograph as ESO asks, and says it was changed", () => {
    show([MILKY_WAY], { id: "c", placement: "stack" });
    expect(text("Milky Way")).toHaveTextContent(
      "The Milky Way panorama by ESO/S. Brunier, adapted to a starless greyscale sky map (CC BY 4.0).",
    );
    // The page it links is the one the map was made from, and the credit is ESO's own.
    expect(
      screen.getByRole("link", {
        name: "The Milky Way panorama",
        hidden: true,
      }),
    ).toHaveAttribute("href", milkyWay.source.page);
    expect(text("Milky Way")).toHaveTextContent(milkyWay.credit);
    expect(
      screen.getByRole("link", { name: "CC BY 4.0", hidden: true }),
    ).toHaveAttribute("href", milkyWay.licenseUrl);
  });
});

describe("the Sun credit", () => {
  it("is labelled Sun, credits ESA's image as ESA asks, and says it was changed", () => {
    show([SUN_IMAGERY], { id: "c", placement: "stack" });
    expect(text("Sun")).toHaveTextContent(sun.credit);
    expect(text("Sun")).toHaveTextContent("22 March 2023");
    expect(text("Sun")).toHaveTextContent("reduced to grey");
    expect(
      screen.getByRole("link", {
        name: "PHI's view of the Sun in visible light",
        hidden: true,
      }),
    ).toHaveAttribute("href", sun.source.page);
    expect(
      screen.getByRole("link", { name: "CC BY-SA 3.0 IGO", hidden: true }),
    ).toHaveAttribute("href", sun.licenseUrl);
  });
});

describe("the Moon credit", () => {
  it("is labelled Moon, credits NASA's visualisation as its guidelines ask, and says it was scaled", () => {
    show([MOON_IMAGERY], { id: "c", placement: "stack" });
    expect(text("Moon")).toHaveTextContent(moon.credit);
    expect(text("Moon")).toHaveTextContent("scaled");
    expect(
      screen.getByRole("link", {
        name: "NASA's Scientific Visualization Studio, CGI Moon Kit",
        hidden: true,
      }),
    ).toHaveAttribute("href", moon.source.page);
    expect(
      screen.getByRole("link", { name: "NASA media guidelines", hidden: true }),
    ).toHaveAttribute("href", moon.licenseUrl);
  });

  it("is listed with the stars, the Milky Way, the Sun, the Moon, the planets, Vesta, Pluto and the close approaches, in that order", () => {
    expect(SKY_CREDITS.map((credit) => credit.label)).toEqual([
      "Stars",
      "Milky Way",
      "Sun",
      "Moon",
      "Planets",
      "Vesta",
      "Pluto",
      "Close approaches",
    ]);
  });
});

describe("the planets credit", () => {
  it("is labelled Planets, credits VSOP87 and IMCCE as the files ask, and says terms were dropped", () => {
    show([PLANET_ORBITS], { id: "c", placement: "stack" });
    expect(text("Planets")).toHaveTextContent("Bretagnon and Francou, IMCCE");
    expect(text("Planets")).toHaveTextContent("smallest terms dropped");
    expect(
      screen.getByRole("link", { name: "VSOP87", hidden: true }),
    ).toHaveAttribute("href", orbits.source.page);
  });
});

describe("the small body credit", () => {
  it("is labelled Vesta and credits the IAU Minor Planet Center and JPL's Small-Body Database, linked to their sites", () => {
    show([SMALL_BODY_ORBITS], { id: "c", placement: "stack" });
    expect(text("Vesta")).toHaveTextContent(
      "Vesta's orbit: IAU Minor Planet Center, its brightness: JPL Small-Body Database.",
    );
    expect(
      screen.getByRole("link", {
        name: "JPL Small-Body Database",
        hidden: true,
      }),
    ).toHaveAttribute(
      "href",
      "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html",
    );
    expect(
      screen.getByRole("link", {
        name: "IAU Minor Planet Center",
        hidden: true,
      }),
    ).toHaveAttribute("href", "https://www.minorplanetcenter.net/");
  });
});

describe("the fiscal host's logo credit", () => {
  it("says the main logo is unchanged and links the brand guidelines", () => {
    show([OSE_LOGO], { id: "c", placement: "corner" });
    expect(text("Open Source Europe logo")).toHaveTextContent(
      "The main logo, unchanged, used under its brand guidelines.",
    );
    expect(
      screen.getByRole("link", { name: "brand guidelines", hidden: true }),
    ).toHaveAttribute("href", "https://www.opensourceeurope.org/brand/");
  });
});

describe("the licence credit", () => {
  it("is labelled Licence and reads as the site's licence note, linked to the terms", () => {
    show([LICENCE_CREDIT], { id: "c", placement: "stack" });
    expect(text("Licence")).toHaveTextContent(
      `${LICENCE_LEAD} ${LICENCE_LINK_TEXT}.`,
    );
    expect(
      screen.getByRole("link", { name: LICENCE_LINK_TEXT, hidden: true }),
    ).toHaveAttribute("href", LICENCE_URL);
  });
});

describe("the accessibility credit", () => {
  it("sits beside the licence row and links the statement", () => {
    show([LICENCE_CREDIT, ACCESSIBILITY_CREDIT], {
      id: "c",
      placement: "stack",
    });
    expect(text(ACCESSIBILITY_LINK_TEXT)).toHaveTextContent(
      `${ACCESSIBILITY_LINK_TEXT} statement, and how to report a barrier.`,
    );
    expect(
      screen.getByRole("link", {
        name: `${ACCESSIBILITY_LINK_TEXT} statement`,
        hidden: true,
      }),
    ).toHaveAttribute("href", ACCESSIBILITY_URL);
  });
});

describe("renderDataCreditsHtml", () => {
  it("renders one button wired to one popover, with every label and credit", () => {
    show([TZ_BOUNDARIES, EARTH_IMAGERY], { id: "globe", placement: "stack" });
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "Data credits" }),
    ).toHaveAttribute("popovertarget", "globe");
    expect(text("Time zone boundaries")).toHaveTextContent(
      "© OpenStreetMap contributors, timezone-boundary-builder (ODbL).",
    );
    expect(text("Earth imagery")).toHaveTextContent(
      "NASA Earth Observatory (Blue Marble Next Generation).",
    );
  });

  it("links the exact sources", () => {
    show([TZ_BOUNDARIES], { id: "g", placement: "stack" });
    const href = (name: string) =>
      screen.getByRole("link", { name, hidden: true }).getAttribute("href");
    expect(href("OpenStreetMap contributors")).toBe(
      "https://www.openstreetmap.org/copyright",
    );
    expect(href("timezone-boundary-builder")).toBe(
      `https://github.com/evansiroky/timezone-boundary-builder/releases/tag/${TBB_TAG}`,
    );
    expect(href("ODbL")).toBe("https://opendatacommons.org/licenses/odbl/1-0/");
    expect(TBB_TAG).toBe("2026e");
  });

  it("returns an empty string for an empty list, so a drawing with nothing to credit gets no button", () => {
    expect(renderDataCreditsHtml([], { id: "g", placement: "stack" })).toBe("");
  });
});

describe("the Pluto credit", () => {
  it("credits the Minor Planet Center's distant-bodies file for the orbit and the Almanac's supplement for the brightness", () => {
    show([DISTANT_ORBITS], { id: "c", placement: "stack" });
    expect(text("Pluto")).toHaveTextContent(
      "Pluto's orbit: IAU Minor Planet Center, its brightness: Urban and Seidelmann (eds.), Explanatory Supplement to the Astronomical Almanac, 3rd ed. (2013), table 10.6.",
    );
    expect(
      screen.getByRole("link", {
        name: "IAU Minor Planet Center",
        hidden: true,
      }),
    ).toHaveAttribute(
      "href",
      "https://www.minorplanetcenter.net/iau/Ephemerides/Distant/",
    );
  });

  it("is listed exactly while the orbits ship Pluto, from the file the sidecar records", () => {
    expect(SKY_CREDITS.includes(DISTANT_ORBITS)).toBe(
      "pluto" in orbitsData.small,
    );
    expect(orbits.distantSource.page).toBe(
      "https://www.minorplanetcenter.net/iau/Ephemerides/Distant/",
    );
  });
});

describe("the close approaches credit", () => {
  it("credits JPL's Small-Body Database and Horizons, linked to their sites", () => {
    show([PASS_ORBITS], { id: "c", placement: "stack" });
    expect(text("Close approaches")).toHaveTextContent(
      "Close-approach positions: NASA JPL Small-Body Database and Horizons.",
    );
    expect(
      screen.getByRole("link", { name: "Horizons", hidden: true }),
    ).toHaveAttribute("href", "https://ssd.jpl.nasa.gov/horizons/");
  });

  it("is listed exactly while the orbits ship a pass", () => {
    expect(SKY_CREDITS.includes(PASS_ORBITS)).toBe(
      Object.keys(orbitsData.passes).length > 0,
    );
    expect(orbits.passSource.publisher).toBe("NASA JPL Solar System Dynamics");
  });
});

describe("the side a row stack's popup opens on", () => {
  /** The popup is about to open, as the browser announces it. */
  const opening = (panel: HTMLElement) => {
    // oxlint-disable-next-line dox-test/no-dispatch-event -- jsdom has no popover, so no click opens one; this is the event it would send
    const event = new Event("beforetoggle");
    Object.assign(event, { newState: "open", oldState: "closed" });
    // oxlint-disable-next-line dox-test/no-dispatch-event -- same as above
    panel.dispatchEvent(event);
  };

  it("is set in a row and dropped when the stack becomes a column", () => {
    watchDataCredits();
    const { host } = renderHtml(
      raw(
        renderDataCreditsHtml([TZ_BOUNDARIES], {
          id: "side",
          placement: "stack",
        }),
      ),
    );
    // oxlint-disable-next-line testing-library/no-node-access -- the popup is closed, so it has no role to query, and the side is only a hook for the CSS
    const panel = document.getElementById("side") as HTMLElement;
    host.setAttribute("aria-orientation", "horizontal");
    opening(panel);
    // oxlint-disable-next-line dox-test/no-implementation-assert -- the side is a hook the CSS reads; no role shows it
    expect(panel.dataset.side).toBe("below");
    host.setAttribute("aria-orientation", "vertical");
    opening(panel);
    // oxlint-disable-next-line dox-test/no-implementation-assert -- same as above
    expect(panel).not.toHaveAttribute("data-side");
  });
});
