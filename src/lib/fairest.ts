import data from "@/data/fairest-boards.json";
import { makeDefaultTiles } from "@/lib/catan/scoring";
import type { PlayerCount, Resource, Tile } from "@/lib/catan/types";
import { boardPaths, Lang } from "@/lib/i18n";

export type FairBoard = {
  rank: number;
  players: PlayerCount;
  score: number;
  averageGap: number;
  lopsided: number;
  tiles: Tile[];
};

export type FairList = {
  players: PlayerCount;
  tested: number;
  random: { boards: number; score: number; averageGap: number; lopsided: number };
  boards: FairBoard[];
};

const empty = makeDefaultTiles();

export const MIN_SCORE = data.minScore;

export const FAIR_LISTS: FairList[] = data.lists.map((list) => {
  const players = list.players as PlayerCount;
  return {
    ...list,
    players,
    boards: list.boards.map((b, i) => ({
      ...b,
      rank: i + 1,
      players,
      tiles: empty.map((t, k) => ({ ...t, res: b.tiles[k][0] as Resource, num: b.tiles[k][1] as number | null })),
    })),
  };
});

export const FOUR_PLAYERS = FAIR_LISTS.find((l) => l.players === 4)!;
export const THREE_PLAYERS = FAIR_LISTS.find((l) => l.players === 3)!;
export const ALL_BOARDS = FAIR_LISTS.flatMap((l) => l.boards);

export const pathsOf = (b: FairBoard) => boardPaths(b.players, b.rank);

/** Last part of the address, e.g. "4-players-1". */
export const slugOf = (b: FairBoard, lang: Lang) => pathsOf(b)[lang].split("/").pop()!;

export const boardTitle = (b: FairBoard, lang: Lang) =>
  lang === "de"
    ? `Faires Catan-Brett Nr. ${b.rank} für ${b.players} Spieler`
    : `Fair Catan board #${b.rank} for ${b.players} players`;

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
