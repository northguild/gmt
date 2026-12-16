/**
 * What Deck 0's opening says, read from `opening.json`: the show-of-hands prompts (the slides show
 * the questions only, no counts and no live input) and the shouts the speaker can expect.
 */
import file from "./opening.json";

export interface Opening {
  audience: { title: string; asks: { prompt: string; answers: string[] }[] };
  shout: {
    title: string;
    expected: { shout: string; slide: string }[];
  };
}

export const OPENING: Opening = file;
