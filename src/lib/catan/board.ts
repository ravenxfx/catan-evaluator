import { LETTERS } from "./layouts.ts";
import type { Layout } from "./layouts.ts";
import { numberLabel } from "./pips.ts";
import { emptyTiles } from "./scoring.ts";
import type { Harbor, Terrain, Tile } from "./types.ts";
import type { Lang } from "../i18n.ts";

export const RESOURCE_NAMES: Record<Lang, Record<Terrain, string>> = {
  en: {
    holz: "Wood", lehm: "Brick", schaf: "Sheep", getreide: "Wheat", stein: "Ore", wueste: "Desert",
    gold: "Gold", meer: "Sea", nebel: "Face down", see: "Lake", see2: "Small lake", fisch: "Fishing ground",
    oase: "Watering hole", sumpf: "Swamp", burg: "Castle", bruch: "Quarry", glas: "Glassworks", dorf: "Village",
  },
  de: {
    holz: "Holz", lehm: "Lehm", schaf: "Wolle", getreide: "Getreide", stein: "Erz", wueste: "Wüste",
    gold: "Gold", meer: "Meer", nebel: "Verdeckt", see: "See", see2: "Kleiner See", fisch: "Fischgrund",
    oase: "Wasserstelle", sumpf: "Sumpf", burg: "Burg", bruch: "Steinbruch", glas: "Glashütte", dorf: "Dorf",
  },
};

export const RESOURCE_COLORS: Record<Terrain, { fill: string; ink: string }> = {
  holz: { fill: "#4b8a58", ink: "#1c4a2a" },
  lehm: { fill: "#c8704a", ink: "#74311a" },
  schaf: { fill: "#a9cb6b", ink: "#4f6f23" },
  getreide: { fill: "#ebc250", ink: "#8a6210" },
  stein: { fill: "#a3adb5", ink: "#48545e" },
  wueste: { fill: "#e3cf9f", ink: "#967940" },
  gold: { fill: "#a8741f", ink: "#ffe08a" },
  meer: { fill: "#3b8ba0", ink: "#12303a" },
  nebel: { fill: "#dde7ea", ink: "#48626b" },
  see: { fill: "#9ad0e2", ink: "#1d5a75" },
  see2: { fill: "#9ad0e2", ink: "#1d5a75" },
  fisch: { fill: "#c9e8f0", ink: "#1d5a75" },
  oase: { fill: "#e3cf9f", ink: "#1f7486" },
  sumpf: { fill: "#8f9a72", ink: "#3b4522" },
  burg: { fill: "#cdd0c2", ink: "#4b4f45" },
  bruch: { fill: "#dcab8a", ink: "#6d3a1c" },
  glas: { fill: "#8dbba0", ink: "#1f4d38" },
  dorf: { fill: "#eadfc6", ink: "#7a5a35" },
};

export function harborName(h: Harbor, lang: Lang) {
  if (h === "any") return lang === "de" ? "3:1 beliebig" : "3:1 any";
  const name = RESOURCE_NAMES[lang][h];
  return `2:1 ${lang === "de" ? name : name.toLowerCase()}`;
}

export function tileName(t: Tile, lang: Lang) {
  if (!t.res) return lang === "de" ? "leer" : "empty";
  const name = RESOURCE_NAMES[lang][t.res];
  return t.num === null ? name : `${name} ${numberLabel(t.num)}`;
}

/** The rows from top to bottom, each from left to right. */
export function boardRows(tiles: Tile[]): Tile[][] {
  const rows = [...new Set(tiles.map((t) => t.r))].sort((a, b) => a - b);
  return rows.map((r) => tiles.filter((t) => t.r === r).sort((a, b) => a.q - b.q));
}

export function describeBoard(tiles: Tile[], lang: Lang): string {
  const row = lang === "de" ? "Reihe" : "Row";
  return boardRows(tiles)
    .map((tilesInRow, i) => `${row} ${i + 1}: ${tilesInRow.map((t) => tileName(t, lang)).join(", ")}`)
    .join(". ");
}

// Board codes for links, e.g. "o10-s2-w9-...~aghoa...": all spaces that differ from game to game, then the harbors.
const EMPTY = "x";
const ANY = "a";

const isOpen = (layout: Layout) => layout.cells.flatMap((c, i) => (c.area === 0 ? [] : [i]));

export function encodeBoard(layout: Layout, tiles: Tile[], harbors: Harbor[]): string {
  const t = isOpen(layout).map((i) => {
    const { res, num } = tiles[i];
    return res ? `${LETTERS[res]}${num ?? ""}` : EMPTY;
  });
  return `${t.join("-")}~${harbors.map((h) => (h === "any" ? ANY : LETTERS[h])).join("")}`;
}

function countOf<T extends string | number>(list: T[]): Map<T, number> {
  const counts = new Map<T, number>();
  for (const x of list) counts.set(x, (counts.get(x) ?? 0) + 1);
  return counts;
}

/** Pieces not on the board yet. Fishing grounds have number discs of their own. */
export function piecesLeft(layout: Layout, tiles: Tile[]) {
  const terrain = countOf([...layout.terrain[1], ...layout.terrain[2]]);
  const numbers = countOf([...layout.numbers[1], ...layout.numbers[2]]);
  const fish = countOf(layout.numbers[3]);
  layout.cells.forEach((cell, i) => {
    const { res, num } = tiles[i];
    if (cell.area === 0) return;
    if (cell.res === null && res) terrain.set(res, (terrain.get(res) ?? 0) - 1);
    const discs = cell.area === 3 ? fish : numbers;
    if (cell.num === null && num !== null) discs.set(num, (discs.get(num) ?? 0) - 1);
  });
  return { terrain, numbers, fish };
}

/** Returns null for anything that is not a possible board. */
export function decodeBoard(layout: Layout, code: string | null): { tiles: Tile[]; harbors: Harbor[] } | null {
  const [tilePart, harborPart] = (code ?? "").split("~");
  const parts = tilePart.split("-");
  const tiles = emptyTiles(layout);
  const open = isOpen(layout);
  if (parts.length !== open.length || harborPart?.length !== layout.harbors.length) return null;

  const terrainOf = (letter: string) => (Object.keys(LETTERS) as Terrain[]).find((r) => LETTERS[r] === letter);
  for (let k = 0; k < parts.length; k++) {
    const cell = layout.cells[open[k]];
    const tile = tiles[open[k]];
    if (parts[k] === EMPTY) continue;
    const m = /^([a-z])(\d{0,3})$/.exec(parts[k]);
    const res = m && terrainOf(m[1]);
    if (!res || (cell.res !== null && cell.res !== res)) return null;
    tile.res = res;
    if (m[2] === "") {
      if (cell.num !== null) return null;
      continue;
    }
    const num = Number(m[2]);
    if (cell.num !== null && cell.num !== num) return null;
    tile.num = num;
  }
  const left = piecesLeft(layout, tiles);
  if (Object.values(left).some((counts) => [...counts.values()].some((n) => n < 0))) return null;
  if (tiles.some((t, i) => t.res === "wueste" && t.num !== null && layout.cells[i].area !== 0)) return null;

  const harbors = [...harborPart].map((l) => (l === ANY ? "any" : terrainOf(l)));
  if ([...harbors].sort().join() !== [...layout.harbors].sort().join()) return null;
  return { tiles, harbors: harbors as Harbor[] };
}
