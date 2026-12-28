import { makeDefaultTiles } from "./scoring.ts";
import { NUMBER_COUNTS, RESOURCE_COUNTS, STANDARD_HARBORS } from "./types.ts";
import type { Harbor, Resource, Tile } from "./types.ts";
import type { Lang } from "../i18n.ts";

export const RESOURCE_NAMES: Record<Lang, Record<Resource, string>> = {
  en: { holz: "Wood", lehm: "Brick", schaf: "Sheep", getreide: "Wheat", stein: "Ore", wueste: "Desert" },
  de: { holz: "Holz", lehm: "Lehm", schaf: "Wolle", getreide: "Getreide", stein: "Erz", wueste: "Wüste" },
};

export const RESOURCE_COLORS: Record<Resource, { fill: string; ink: string }> = {
  holz: { fill: "#4b8a58", ink: "#1c4a2a" },
  lehm: { fill: "#c8704a", ink: "#74311a" },
  schaf: { fill: "#a9cb6b", ink: "#4f6f23" },
  getreide: { fill: "#ebc250", ink: "#8a6210" },
  stein: { fill: "#a3adb5", ink: "#48545e" },
  wueste: { fill: "#e3cf9f", ink: "#967940" },
};

export function harborName(h: Harbor, lang: Lang) {
  if (h === "any") return lang === "de" ? "3:1 beliebig" : "3:1 any";
  const name = RESOURCE_NAMES[lang][h];
  return `2:1 ${lang === "de" ? name : name.toLowerCase()}`;
}

export function tileName(t: Tile, lang: Lang) {
  if (!t.res) return lang === "de" ? "leer" : "empty";
  const name = RESOURCE_NAMES[lang][t.res];
  return t.num === null ? name : `${name} ${t.num}`;
}

/** The five rows from top to bottom, each from left to right. */
export function boardRows(tiles: Tile[]): Tile[][] {
  return [-2, -1, 0, 1, 2].map((r) => tiles.filter((t) => t.r === r).sort((a, b) => a.q - b.q));
}

export function describeBoard(tiles: Tile[], lang: Lang): string {
  const row = lang === "de" ? "Reihe" : "Row";
  return boardRows(tiles)
    .map((tilesInRow, i) => `${row} ${i + 1}: ${tilesInRow.map((t) => tileName(t, lang)).join(", ")}`)
    .join(". ");
}

// Board codes for links, e.g. "o10-s2-w9-...~aghoa...": 19 tiles, then 9 harbors.
const LETTERS: Record<Resource, string> = { holz: "w", lehm: "b", schaf: "s", getreide: "g", stein: "o", wueste: "d" };
const EMPTY = "x";
const ANY = "a";

export function encodeBoard(tiles: Tile[], harbors: Harbor[]): string {
  const t = tiles.map((x) => (x.res ? `${LETTERS[x.res]}${x.num ?? ""}` : EMPTY)).join("-");
  return `${t}~${harbors.map((h) => (h === "any" ? ANY : LETTERS[h])).join("")}`;
}

/** Returns null for anything that is not a possible board. */
export function decodeBoard(code: string | null): { tiles: Tile[]; harbors: Harbor[] } | null {
  const [tilePart, harborPart] = (code ?? "").split("~");
  const parts = tilePart.split("-");
  const tiles = makeDefaultTiles();
  if (parts.length !== tiles.length || harborPart?.length !== STANDARD_HARBORS.length) return null;

  const resOf = (letter: string) => (Object.keys(LETTERS) as Resource[]).find((r) => LETTERS[r] === letter);
  const resLeft = { ...RESOURCE_COUNTS };
  const numLeft = { ...NUMBER_COUNTS };
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === EMPTY) continue;
    const m = /^([a-z])(\d{0,2})$/.exec(parts[i]);
    const res = m && resOf(m[1]);
    if (!res || --resLeft[res] < 0) return null;
    tiles[i].res = res;
    if (m[2] === "") continue;
    const num = Number(m[2]);
    if (res === "wueste" || !(numLeft[num] > 0)) return null;
    numLeft[num]--;
    tiles[i].num = num;
  }

  const harbors = [...harborPart].map((l) => (l === ANY ? "any" : resOf(l)));
  if (harbors.some((h) => !h || h === "wueste")) return null;
  if ([...harbors].sort().join() !== [...STANDARD_HARBORS].sort().join()) return null;
  return { tiles, harbors: harbors as Harbor[] };
}
