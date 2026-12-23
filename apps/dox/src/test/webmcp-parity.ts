/**
 * The WebMCP parity harness.
 *
 * `fakeModelContext()` stands in for `document.modelContext`: it records each registered tool and
 * refuses a duplicate name the way the platform does. `expectParity` mounts the page's widget,
 * reads the facts its redraw computed, then calls the tool and expects the same facts back. The
 * test file wraps the pure facts function in `vi.fn` through `vi.mock` and passes that mock in, so
 * the harness never reaches into the widget.
 *
 * Import it only from a `@vitest-environment jsdom` file.
 */
import { screen } from "@testing-library/dom";
import type { AnyWidgetEntry } from "~/components/ask/widget-registry";
import type {
  ModelContextLike,
  ModelContextToolInit,
  PageToolResult,
} from "~/lib/webmcp/model-context";
import { decodeWidgetPermalink } from "~/lib/widget-permalink";
import {
  flushWidget,
  renderWidget,
  type RenderedWidget,
} from "./render-widget";

export interface FakeModelContext {
  context: ModelContextLike;
  /** The registered tools, by name. */
  tools: Map<string, ModelContextToolInit>;
}

export function fakeModelContext(): FakeModelContext {
  const tools = new Map<string, ModelContextToolInit>();
  const context: ModelContextLike = {
    registerTool(tool, options) {
      if (tools.has(tool.name)) {
        return Promise.reject(
          new DOMException(
            `Tool "${tool.name}" is registered`,
            "InvalidStateError",
          ),
        );
      }
      tools.set(tool.name, tool);
      options?.signal?.addEventListener(
        "abort",
        () => tools.delete(tool.name),
        {
          once: true,
        },
      );
      return Promise.resolve();
    },
  };
  return { context, tools };
}

const asJson = (value: unknown): unknown =>
  value === undefined ? undefined : JSON.parse(JSON.stringify(value));

export interface ParityOptions {
  entry: AnyWidgetEntry;
  /** The widget's args and the tool's input: the same object feeds both. */
  args: Record<string, unknown>;
  /** The pure facts function, wrapped in `vi.fn` by the test's `vi.mock`. */
  facts: {
    mockClear(): unknown;
    mock: { results: { type: string; value?: unknown }[] };
  };
  tool: ModelContextToolInit;
  /** Runs against the mounted page and the tool's result, before teardown. */
  inspect?: (
    page: RenderedWidget,
    result: PageToolResult<unknown>,
  ) => void | Promise<void>;
}

/**
 * Mounts the page for `args`, then calls the tool with the same `args`. The tool's `result` must
 * deep-equal what the page's redraw computed, as JSON carries it. Everything is torn down before it returns.
 */
export async function expectParity({
  entry,
  args,
  facts,
  tool,
  inspect,
}: ParityOptions): Promise<PageToolResult<unknown>> {
  facts.mockClear();
  const controller = new AbortController();
  const page = await renderWidget(entry, { args });
  try {
    await flushWidget();
    const onPage = facts.mock.results.at(-1);
    expect(onPage?.type, "the page computed its facts").toBe("return");
    const result = await tool.execute(args, { signal: controller.signal });
    expect(result.ok).toBe(true);
    // The page's value as JSON carries it: an `undefined` in an array is `null` on the wire.
    if (result.ok) expect(result.result).toEqual(asJson(onPage?.value));
    // A link is a full URL on the page's own origin that reopens a widget.
    if (result.ok && result.link !== undefined) {
      const link = new URL(result.link);
      expect(result.link).toBe(link.href);
      expect(link.origin).toBe(location.origin);
      expect(decodeWidgetPermalink(link.search)).not.toBeNull();
    }
    await inspect?.(page, result);
    return result;
  } finally {
    page.destroy();
    controller.abort();
  }
}

/**
 * Calls the tool with `args` and returns its result, typed as `Read`. An argument the schema
 * refuses fails the test.
 */
export async function callPageTool<Read>(
  tool: ModelContextToolInit,
  args: Record<string, unknown>,
) {
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

/**
 * Opens the page's calls disclosure and expects the "Calls made" frame to show every call the
 * tool returned. The calendrical tools' parity tests all end on this check.
 */
export async function expectCallsShown(
  view: Pick<RenderedWidget, "user">,
  calls: readonly string[],
): Promise<void> {
  await view.user.click(
    screen.getByRole("button", {
      name: /^Every call behind/,
    }),
  );
  const frame = screen.getByRole("group", { name: "Calls made" });
  expect(calls.length).toBeGreaterThan(0);
  for (const call of calls) expect(frame).toHaveTextContent(call);
}

/**
 * The three answers every tool of one printed month or year shares: a year out of reach apart
 * from refused text, the note for a leap month the year lacks, and a calendar the schema refuses.
 */
export function itAnswersForPrintedMonth(o: {
  load: () => Promise<{ default: ModelContextToolInit }>;
  /** A 2025 leap month the year lacks, the note the tool gives and what it reads in its place. */
  leap: { month: string; note: string; reads?: Record<string, unknown> };
}): void {
  const call = async (args: Record<string, unknown>) =>
    callPageTool<{ status: string }>((await o.load()).default, args);

  it("separates a year out of reach from text the library refuses", async () => {
    expect((await call({ year: "5" })).result.status).toBe("outside");
    expect((await call({ year: "abc" })).result.status).toBe("refused");
  });

  it("says when the year lacks the chosen leap month", async () => {
    const read = await call({ year: "2025", month: o.leap.month });
    expect(read.result).toMatchObject(o.leap.reads ?? {});
    expect(read.notes).toEqual([o.leap.note]);
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await o.load();
    const result = await tool.execute({ calendar: "islamic" }, {});
    expect(result.ok).toBe(false);
  });
}
