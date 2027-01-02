import data from "@/data/fairest-boards.json";
import { Layout, layoutFor } from "@/lib/catan/layouts";
import { emptyTiles } from "@/lib/catan/scoring";
import type { PlayerCount, Terrain, Tile } from "@/lib/catan/types";
import { boardPaths, Lang, PATHS, Paths } from "@/lib/i18n";

type Ranked = "base" | "cities";

export type FairBoard = {
  rank: number;
  scenario: Ranked;
  players: PlayerCount;
  layout: Layout;
  score: number;
  averageGap: number;
  lopsided: number;
  tiles: Tile[];
};

export type FairList = {
  scenario: Ranked;
  players: PlayerCount;
  tested: number;
  random: { boards: number; score: number; averageGap: number; lopsided: number };
  boards: FairBoard[];
};

export const MIN_SCORE = data.minScore;

export const FAIR_LISTS: FairList[] = data.lists.map((list) => {
  const players = list.players as PlayerCount;
  const scenario = list.scenario as Ranked;
  const layout = layoutFor(scenario, players);
  const empty = emptyTiles(layout);
  return {
    ...list,
    scenario,
    players,
    boards: list.boards.map((b, i) => ({
      ...b,
      rank: i + 1,
      scenario,
      players,
      layout,
      tiles: empty.map((t, k) => ({ ...t, res: b.tiles[k][0] as Terrain, num: b.tiles[k][1] as number | null })),
    })),
  };
});

const listOf = (scenario: Ranked, players: PlayerCount) =>
  FAIR_LISTS.find((l) => l.scenario === scenario && l.players === players)!;

export const FOUR_PLAYERS = listOf("base", 4);
export const THREE_PLAYERS = listOf("base", 3);
export const SIX_PLAYERS = listOf("base", 6);
export const ALL_BOARDS = FAIR_LISTS.flatMap((l) => l.boards);

export type RankingId = "base" | "large" | "cities";

/** The three ranking pages and what they show. */
export const RANKINGS: Record<RankingId, { paths: Paths; lists: FairList[] }> = {
  base: { paths: PATHS.ranking, lists: [FOUR_PLAYERS, THREE_PLAYERS] },
  large: { paths: PATHS.rankingLarge, lists: [SIX_PLAYERS, listOf("base", 5)] },
  cities: { paths: PATHS.rankingCities, lists: [listOf("cities", 4), listOf("cities", 3)] },
};

export const rankingOf = (b: FairBoard): RankingId =>
  b.scenario === "cities" ? "cities" : b.players > 4 ? "large" : "base";

export const pathsOf = (b: FairBoard) => boardPaths(b.players, b.rank, b.scenario === "cities");

/** Last part of the address, e.g. "4-players-1". */
export const slugOf = (b: FairBoard, lang: Lang) => pathsOf(b)[lang].split("/").pop()!;

export function boardTitle(b: FairBoard, lang: Lang) {
  if (b.scenario === "cities") {
    return lang === "de"
      ? `Faires Brett Nr. ${b.rank} für Städte & Ritter mit ${b.players} Spielern`
      : `Fair Cities & Knights board #${b.rank} for ${b.players} players`;
  }
  return lang === "de"
    ? `Faires Catan-Brett Nr. ${b.rank} für ${b.players} Spieler`
    : `Fair Catan board #${b.rank} for ${b.players} players`;
}

const LOCALE = { en: "en-US", de: "de-DE" };

export function formats(lang: Lang) {
  return {
    gap: (v: number) => v.toLocaleString(LOCALE[lang], { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    count: (v: number) => v.toLocaleString(LOCALE[lang]),
    percent: (v: number) => {
      const space = lang === "de" ? "\u00a0" : "";
      if (v > 0 && v < 0.005) return `${lang === "de" ? "unter" : "under"} 1${space}%`;
      return `${Math.round(v * 100)}${space}%`;
    },
  };
}
