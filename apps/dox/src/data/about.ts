/**
 * The About page's people, projects, addresses and wording. The page's components, its `.md` twin
 * (`lib/mdx-jsx.ts`) and the site config read it, so each fact is written once.
 *
 * Relative imports only: `astro.config.mjs` loads this module, and it knows no `~` alias.
 */
import { LANDING_URL } from "../lib/site";

export const DISCORD_URL = "https://discord.gg/TdvQdP3t5a";

interface Owner {
  name: string;
  /** GitHub login: names the profile and the avatar. */
  login: string;
  /** The profile's location when written; the page reads the current one from GitHub. */
  location: string;
}

export const OWNERS: readonly Owner[] = [
  {
    name: "Craig of House Curtis",
    login: "craig-o-curtis",
    location: "Espoo, Finland",
  },
  {
    name: "Baldur Páll Hólmgeirsson",
    login: "baldurpan",
    location: "Ísafjörður, Iceland",
  },
];

export const profileUrl = (login: string): string =>
  `https://github.com/${login}`;

export const avatarUrl = (login: string): string =>
  `https://github.com/${login}.png?size=192`;

export interface Action {
  label: string;
  href: string;
}

const GMT_REPO = "northguild/gmt";
const WORKTREE_REPO = "northguild/worktree";
const SITE_REPO = "northguild/northguild.dev";

const repoUrl = (repo: string): string => `https://github.com/${repo}`;

/** The repos whose merged pull requests decide which owner is listed first. */
export const OWNER_REPOS: readonly string[] = [
  SITE_REPO,
  GMT_REPO,
  WORKTREE_REPO,
];

export const SUPPORT = {
  text: "The best way to support our work is to sponsor us on Open Collective. Every sponsorship goes through Open Source Europe, our fiscal host, and is shown in public on our Open Collective page.",
  action: {
    label: "Sponsor NorthGuild on Open Collective",
    href: "https://opencollective.com/northguild",
  },
  host: {
    href: "https://www.opensourceeurope.org/",
    name: "Open Source Europe, our fiscal host",
  },
} as const;

export const WAYS = {
  star: {
    title: "Star us on GitHub",
    text: "We are two people building this in the open. A star helps us get noticed.",
    actions: [
      { label: "Star GMT", href: repoUrl(GMT_REPO) },
      { label: "Star worktree", href: repoUrl(WORKTREE_REPO) },
    ],
  },
  share: {
    title: "Tell a friend",
    text: "Know someone who works with dates and times, or with git worktrees? Send them our way.",
    button: "Share NorthGuild",
    shareTitle: "NorthGuild",
    url: LANDING_URL,
  },
  discord: {
    title: "Join our Discord",
    text: "Ask questions, tell us what you are building, and hear about new releases first.",
    action: { label: "Join the Discord", href: DISCORD_URL },
  },
} as const;

export interface Project {
  name: string;
  description: string;
  actions: readonly Action[];
}

/** northguild.dev addresses open in the same tab, as the header's home link does. */
export const PROJECTS: readonly Project[] = [
  {
    name: "northguild.dev",
    description: "NorthGuild builds open-source tools for developers.",
    actions: [
      { label: "Visit", href: LANDING_URL },
      { label: "GitHub", href: repoUrl(SITE_REPO) },
    ],
  },
  {
    name: "worktree",
    description: "A CLI for git worktrees.",
    actions: [
      { label: "Docs", href: `${LANDING_URL}worktree/` },
      { label: "GitHub", href: repoUrl(WORKTREE_REPO) },
    ],
  },
];
