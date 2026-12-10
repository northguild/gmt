/** The captured landing pages of the ice wall, from `scripts/capture-wall.ts`. */
import entries from "./wall.json";

/** The captured image's size: `scripts/capture-wall.ts` writes every pane at this size. */
export const WALL_IMAGE = { width: 1024, height: 640 } as const;

interface WallMark {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WallPage {
  id: string;
  /** The library's name, which the pane's caption shows. */
  name: string;
  /** The page's own `<title>`, read to screen readers with the name. */
  title: string;
  url: string;
  /** An ISO instant, from gmt. */
  capturedAt: string;
  /** Under `public/`, with no leading slash. */
  image: string;
  /** Whether the page's mark is a clock. */
  clock: boolean;
  /** The clock mark's box in the image, in image pixels; `null` where the page shows no clock. */
  mark: WallMark | null;
  /** Set when the image is a stand-in and not a capture. */
  placeholder?: boolean;
}

/** A pane whose mark is missing or lies outside its image fails the build. */
function assertMarks(pages: readonly WallPage[]): readonly WallPage[] {
  for (const { id, clock, mark } of pages) {
    if (mark === null) {
      if (clock) throw new Error(`wall: ${id} shows a clock but has no mark`);
      continue;
    }
    if (
      !clock ||
      mark.x < 0 ||
      mark.y < 0 ||
      mark.width <= 0 ||
      mark.height <= 0 ||
      mark.x + mark.width > WALL_IMAGE.width ||
      mark.y + mark.height > WALL_IMAGE.height
    )
      throw new Error(`wall: the mark of ${id} lies outside its image`);
  }
  return pages;
}

export const WALL_PAGES: readonly WallPage[] = assertMarks(entries);
