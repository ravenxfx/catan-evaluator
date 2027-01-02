export type Lang = "en" | "de";
export const LANGS: Lang[] = ["en", "de"];
export const LANG_NAMES: Record<Lang, string> = { en: "English", de: "Deutsch" };

/** English is the default and has no prefix, German lives under /de. */
export type Paths = Record<Lang, string>;

export const PATHS = {
  home: { en: "/", de: "/de" },
  ranking: { en: "/fairest-catan-boards", de: "/de/fairste-catan-bretter" },
  rankingLarge: { en: "/fairest-catan-boards/5-6-players", de: "/de/fairste-catan-bretter/5-6-spieler" },
  rankingCities: { en: "/fairest-catan-boards/cities-and-knights", de: "/de/fairste-catan-bretter/staedte-und-ritter" },
  generator: { en: "/generator", de: "/de/generator" },
  generatorLarge: { en: "/generator/5-6-players", de: "/de/generator/5-6-spieler" },
  generatorCities: { en: "/generator/cities-and-knights", de: "/de/generator/staedte-und-ritter" },
  generatorSeafarers: { en: "/generator/seafarers", de: "/de/generator/seefahrer" },
  generatorTraders: { en: "/generator/traders-and-barbarians", de: "/de/generator/haendler-und-barbaren" },
  generatorExplorers: { en: "/generator/explorers-and-pirates", de: "/de/generator/entdecker-und-piraten" },
  check: { en: "/evaluate", de: "/de/brett-pruefen" },
  method: { en: "/how-it-works", de: "/de/methode" },
} satisfies Record<string, Paths>;

/** Kept apart from PATHS because these pages stay out of the sitemap. */
export const LEGAL_PATHS = {
  notice: { en: "/legal-notice", de: "/de/impressum" },
  privacy: { en: "/privacy", de: "/de/datenschutz" },
} satisfies Record<string, Paths>;

export function boardPaths(players: number, rank: number, cities = false): Paths {
  return {
    en: `${PATHS.ranking.en}/${cities ? "cities-and-knights-" : ""}${players}-players-${rank}`,
    de: `${PATHS.ranking.de}/${cities ? "staedte-und-ritter-" : ""}${players}-spieler-${rank}`,
  };
}

/** The same page in the other language. Unknown pages lead to the start page. */
export function translatePath(pathname: string, to: Lang): string {
  const board = /\/(cities-and-knights-|staedte-und-ritter-)?(\d)-(?:players|spieler)-(\d+)$/.exec(pathname);
  if (board) return boardPaths(Number(board[2]), Number(board[3]), board[1] !== undefined)[to];
  const page = [...Object.values(PATHS), ...Object.values(LEGAL_PATHS)].find((p) => p.en === pathname || p.de === pathname);
  return (page ?? PATHS.home)[to];
}
