/**
 * The releases the boundary files come from, and their pages (see `context/dox/built/tier-4-zones.md`,
 * "Boundary data"). A module of its own, so a data file can cite a release without loading the
 * credits panel's markup. `data-credits.ts` re-exports the tags.
 */

/** The timezone-boundary-builder release the boundary files come from. */
export const TBB_TAG = "2026e";

/** The Natural Earth release the coastlines come from. */
export const NE_TAG = "v5.1.2";

export const TBB_RELEASE_URL = `https://github.com/evansiroky/timezone-boundary-builder/releases/tag/${TBB_TAG}`;
export const NE_RELEASE_URL = `https://github.com/nvkelso/natural-earth-vector/releases/tag/${NE_TAG}`;
