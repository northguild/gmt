// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { raw } from "~/widgets/builders";
import { renderHtml } from "~/widgets/test-fixture";
import {
  mountOwnerOrder,
  OWNER_SHUFFLE_SOURCE,
  type OwnerOrderDeps,
} from "./owner-order";

const PULLS = "pulls?state=closed&sort=updated&direction=desc&per_page=30";

const item = (login: string, location: string): string =>
  `<li data-login="${login}"><p data-location>${location}</p><a href="https://github.com/${login}">@${login}</a></li>`;

const controllers: AbortController[] = [];
afterEach(() => {
  for (const controller of controllers.splice(0)) controller.abort();
});

function render(): { list: HTMLElement; controller: AbortController } {
  const fixture = renderHtml(
    raw(
      `<ul data-repos="o/one o/two">${item("ann", "Espoo")}${item("bea", "Vik")}</ul>`,
    ),
  );
  const controller = new AbortController();
  controllers.push(controller);
  return { list: fixture.first(), controller };
}

const merge = (login: string, merged_at: string | null) => ({
  user: { login },
  merged_at,
});

/** The answer for each path: a body, or `{ status }` for a refusal. */
type Answers = Record<string, unknown>;

function fakeFetch(answers: Answers) {
  return vi.fn<OwnerOrderDeps["fetch"]>(async (url) => {
    const path = url.slice("https://api.github.com/".length);
    if (!(path in answers)) throw new TypeError("offline");
    const body = answers[path];
    const refused =
      body !== null && typeof body === "object" && "status" in body;
    return { ok: !refused, json: async () => body };
  });
}

function memoryStorage(): OwnerOrderDeps["storage"] {
  const kept = new Map<string, string>();
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
  };
}

const answers = (one: unknown, two: unknown): Answers => ({
  [`repos/o/one/${PULLS}`]: one,
  [`repos/o/two/${PULLS}`]: two,
  "users/ann": { location: "Oslo" },
  "users/bea": { location: null },
});

async function run(
  given: Answers,
  storage: OwnerOrderDeps["storage"] = memoryStorage(),
) {
  const { list, controller } = render();
  const fetch = fakeFetch(given);
  await mountOwnerOrder(list, controller.signal, { fetch, storage });
  return fetch;
}

const rows = () => screen.getAllByRole("listitem");
const order = () =>
  rows().map((row) => within(row).getByRole("link").textContent);

const OLD = "2026-01-01T00:00:00Z";
const NEW = "2026-06-01T00:00:00Z";
const NEWEST = "2026-09-01T00:00:00Z";

describe("mountOwnerOrder", () => {
  it("puts first the owner with the newest merge across all the repos", async () => {
    await run(
      answers([merge("ann", NEW)], [merge("bea", NEWEST), merge("ann", OLD)]),
    );
    expect(order()).toEqual(["@bea", "@ann"]);
  });

  it("does not count a merge by anyone else, or a pull request that was not merged", async () => {
    await run(
      answers([merge("eve", NEWEST), merge("bea", null)], [merge("ann", OLD)]),
    );
    expect(order()).toEqual(["@ann", "@bea"]);
  });

  it("lets the other repos decide when one is down", async () => {
    const given = answers([merge("bea", NEW)], []);
    delete given[`repos/o/two/${PULLS}`];
    await run(given);
    expect(order()).toEqual(["@bea", "@ann"]);
  });

  it.each`
    name                       | given
    ${"everything is down"}    | ${{}}
    ${"GitHub refuses (403)"}  | ${answers({ status: 403 }, { status: 403 })}
    ${"the body is malformed"} | ${answers("nonsense", [null, { user: 1 }])}
  `("keeps the order when $name", async ({ given }) => {
    await run(given);
    expect(order()).toEqual(["@ann", "@bea"]);
  });

  it("asks nothing when the session already holds the answers", async () => {
    const storage = memoryStorage();
    const given = answers([merge("bea", NEW)], []);
    await run(given, storage);
    for (const row of rows()) row.remove();
    const again = await run(given, storage);
    expect(again).not.toHaveBeenCalled();
    expect(order()).toEqual(["@bea", "@ann"]);
  });

  it("works with storage that throws", async () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    await run(answers([merge("bea", NEW)], []), {
      getItem: blocked,
      setItem: blocked,
    });
    expect(order()).toEqual(["@bea", "@ann"]);
  });

  it("shows each profile's location, and empties the line where the profile has none", async () => {
    await run(answers([], []));
    expect(rows()[0]).toHaveTextContent("Oslo");
    expect(rows()[0]).not.toHaveTextContent("Espoo");
    expect(rows()[1]).not.toHaveTextContent("Vik");
  });

  it("keeps the built location when the profile cannot be read", async () => {
    await run({ "users/ann": { message: "Not Found" } });
    expect(rows()[0]).toHaveTextContent("Espoo");
    expect(rows()[1]).toHaveTextContent("Vik");
  });

  it("does not move the items while focus is inside the list", async () => {
    const { list, controller } = render();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "@ann" })).toHaveFocus();
    await mountOwnerOrder(list, controller.signal, {
      fetch: fakeFetch(answers([merge("bea", NEW)], [])),
      storage: memoryStorage(),
    });
    expect(order()).toEqual(["@ann", "@bea"]);
    expect(screen.getByRole("link", { name: "@ann" })).toHaveFocus();
  });

  it("changes nothing when aborted while GitHub is answering", async () => {
    const { list, controller } = render();
    const answer = fakeFetch(answers([merge("bea", NEW)], []));
    const fetch: OwnerOrderDeps["fetch"] = async (url, init) => {
      const response = await answer(url, init);
      controller.abort();
      return response;
    };
    await mountOwnerOrder(list, controller.signal, {
      fetch,
      storage: memoryStorage(),
    });
    expect(order()).toEqual(["@ann", "@bea"]);
    expect(rows()[0]).toHaveTextContent("Espoo");
  });
});

describe("the shuffle run before the first paint", () => {
  it.each`
    random  | expected
    ${0}    | ${["@bea", "@ann"]}
    ${0.99} | ${["@ann", "@bea"]}
  `("gives $expected for a random $random", ({ random, expected }) => {
    const { list } = render();
    new Function("document", "Math", OWNER_SHUFFLE_SOURCE)(
      { currentScript: { previousElementSibling: list } },
      { floor: Math.floor, random: () => random },
    );
    expect(order()).toEqual(expected);
  });
});
