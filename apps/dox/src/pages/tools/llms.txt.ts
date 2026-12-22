import type { APIRoute } from "astro";
import { SITE_URL } from "~/lib/site";
import { renderLlmsTxt } from "~/lib/llms";
import { directoryLinks } from "~/lib/llms-pages";

/** Every tool page, one line each, linked from the root `llms.txt`'s Tools section. */
export const GET: APIRoute = () =>
  new Response(
    renderLlmsTxt({
      title: "@northguild/gmt tools",
      summary: `Every interactive tool on the site, with its page as markdown. Back to the [root llms.txt](${SITE_URL}/llms.txt).`,
      sections: [
        {
          heading: "Tools",
          links: directoryLinks(SITE_URL, "tools", { indexFirst: true }),
        },
      ],
    }),
    { headers: { "content-type": "text/plain; charset=utf-8" } },
  );
