/**
 * The presets of a tool whose whole state is one ISO day: each preset is a day, and the one with
 * no date is the reader's own, known only in the browser. A date is kept as given, so a refused
 * one reopens as it was.
 */
export const CUSTOM_PRESET_ID = "custom";
export const TODAY_PRESET_ID = "today";

export interface DatedPreset {
  id: string;
  label: string;
  description: string;
  /** `null` is the reader's own day. */
  date: string | null;
}

export interface DatedArgs {
  date?: string;
  preset?: string;
}

export interface DatedState {
  date: string;
}

export function datedPresets(list: readonly DatedPreset[]) {
  /** The day a preset sets; `undefined` for an id the list does not hold. */
  const presetDate = (
    id: string | undefined,
    today: string,
  ): string | undefined => {
    const preset = list.find((p) => p.id === id);
    return preset === undefined ? undefined : (preset.date ?? today);
  };
  return {
    presetDate,
    /** The preset whose day the state holds, or the custom entry. */
    matchPreset: (date: string, today: string): string =>
      date === today
        ? TODAY_PRESET_ID
        : (list.find((p) => p.date === date)?.id ?? CUSTOM_PRESET_ID),
    isSeeded: (args: DatedArgs): boolean =>
      args.date !== undefined || args.preset !== undefined,
    /** The given date, else the preset's, else today. */
    readArgs: (args: DatedArgs, today: string): DatedState => ({
      date: args.date ?? presetDate(args.preset, today) ?? today,
    }),
    permalinkOf: ({ date }: DatedState): Record<string, string> => ({ date }),
  };
}
