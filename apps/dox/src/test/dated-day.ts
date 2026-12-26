/**
 * What the mount tests of the tools with a preset and one date share: the two controls and the
 * test that each preset sets the date and stays chosen. Import it only from a jsdom test file.
 */
import { screen } from "@testing-library/dom";
import type { DatedPreset } from "~/lib/dated-presets";
import {
  argsOfLink,
  expectPresetKept,
  type RenderedWidget,
} from "./render-widget";

export const dateField = () => screen.getByLabelText<HTMLInputElement>("Date");

export const itSetsAndKeepsEachPreset = (
  presets: readonly DatedPreset[],
  mount: () => Promise<RenderedWidget>,
): void => {
  it.each(presets.filter((p) => p.date !== null))(
    "sets and keeps preset $id",
    async ({ id, date }) => {
      const page = await mount();
      const preset = screen.getByRole("combobox", { name: /Preset/ });
      await expectPresetKept(page.user, preset, id, [[dateField(), date!]]);
      expect(argsOfLink(page.permalink())).toEqual({ date });
    },
  );
};

/** How many NO SIGNAL readings the reader perceives. */
export const noSignals = (): number =>
  screen.queryAllByText("⟨ NO SIGNAL ⟩", { ignore: "[aria-hidden] *" }).length;
