export type Lang = "en" | "de";
export const LANGS: Lang[] = ["en", "de"];
export const LANG_NAMES: Record<Lang, string> = { en: "English", de: "Deutsch" };

/** English is the default and has no prefix, German lives under /de. */
export type Paths = Record<Lang, string>;

export const PATHS = {
  home: { en: "/", de: "/de" },
  ranking: { en: "/fairest-catan-boards", de: "/de/fairste-catan-bretter" },
  generator: { en: "/generator", de: "/de/generator" },
  check: { en: "/evaluate", de: "/de/brett-pruefen" },
  method: { en: "/how-it-works", de: "/de/methode" },
} satisfies Record<string, Paths>;

/** Kept apart from PATHS because these pages stay out of the sitemap. */
export const LEGAL_PATHS = {
  notice: { en: "/legal-notice", de: "/de/impressum" },
  privacy: { en: "/privacy", de: "/de/datenschutz" },
} satisfies Record<string, Paths>;

export function boardPaths(players: number, rank: number): Paths {
  return {
    en: `${PATHS.ranking.en}/${players}-players-${rank}`,
    de: `${PATHS.ranking.de}/${players}-spieler-${rank}`,
  };
}

/** The same page in the other language. Unknown pages lead to the start page. */
export function translatePath(pathname: string, to: Lang): string {
  const board = /\/(\d)-(?:players|spieler)-(\d+)$/.exec(pathname);
  if (board) return boardPaths(Number(board[1]), Number(board[2]))[to];
  const page = [...Object.values(PATHS), ...Object.values(LEGAL_PATHS)].find((p) => p.en === pathname || p.de === pathname);
  return (page ?? PATHS.home)[to];
}
