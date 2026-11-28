/** Facts about this build, measured from the repository. */
export const BUILD = {
  files: 119,
  lines: 9550,
  apiRoutes: 24,
  components: 53,
  unitTests: 108,
  e2eChecks: 102,
  brandsSeeded: 10,
  articlesSeeded: 60,
} as const;

/** Per-action API usage, read from the code paths. Tokens are estimates (3.5K in / 1.8K out for an article analysis). */
export const ACTIONS = [
  { action: "Onboard a brand (research + find articles)", grounded: 2, gen: 0, inTok: 6000, outTok: 2000, other: "—" },
  { action: "Analyse one article (read, contacts, 2 pitches)", grounded: 0, gen: 1, inTok: 3500, outTok: 1800, other: "Jina or direct fetch; Hunter once per site" },
  { action: "Discover More (+15 articles)", grounded: 2, gen: 0, inTok: 2500, outTok: 700, other: "Link checks" },
  { action: "Ask the assistant (one message)", grounded: 0, gen: 1, inTok: 9000, outTok: 500, other: "Whole workspace sent as context; all brands is larger than one brand" },
  { action: "Ask AI right now (live check)", grounded: 1, gen: 0, inTok: 1200, outTok: 400, other: "—" },
  { action: "Analyse an editor reply", grounded: 0, gen: 1, inTok: 2500, outTok: 1200, other: "—" },
  { action: "Rewrite a pitch with AI", grounded: 0, gen: 1, inTok: 2000, outTok: 1500, other: "—" },
  { action: "Check if listed / exports / playbook", grounded: 0, gen: 0, inTok: 0, outTok: 0, other: "No AI calls" },
] as const;
