import { seeded } from "./random.ts";
import { TWO_AND_TWELVE } from "./types.ts";
import type { Harbor, PlayerCount, Terrain } from "./types.ts";

/**
 * Board layouts of the base game and its expansions, as given in the 2025 rulebooks.
 *
 * Each row lists its spaces from left to right. A space is a terrain letter and a number:
 *   w wood  b brick  s sheep  g wheat  o ore  d desert  y gold  ~ sea  ? face down
 *   l m lakes  f fishing ground  t watering hole  p swamp  c castle  q quarry  k glassworks  v village
 *   # random terrain, * random number
 * In front of it can stand:
 *   '  second area, mixed separately from the rest
 *   =  lies exactly as shown
 *   !  space with a restriction, see "rule"
 * Terrain and numbers written into the rows are the rulebook's own setup. They only matter as the
 * set of pieces that gets mixed within an area, unless marked with =.
 */
export const LETTERS: Record<Terrain, string> = {
  holz: "w", lehm: "b", schaf: "s", getreide: "g", stein: "o", wueste: "d", gold: "y", meer: "~", nebel: "?",
  see: "l", see2: "m", fisch: "f", oase: "t", sumpf: "p", burg: "c", bruch: "q", glas: "k", dorf: "v",
};
const TERRAIN = Object.fromEntries(Object.entries(LETTERS).map(([t, l]) => [l, t as Terrain]));

export type Cell = {
  q: number;
  r: number;
  /** Pieces are only mixed within an area. 0 stays as it is, 3 holds the fishing grounds. */
  area: 0 | 1 | 2 | 3;
  /** Set if the terrain is the same in every game. */
  res: Terrain | null;
  /** Set if the number is the same in every game. */
  num: number | null;
  marked: boolean;
  /** Starting settlements may be built here. */
  start: boolean;
  /** Both numbers of a village. */
  villages?: number[];
};

export type HarborSpot = { cell: number; edge: number };

export type Rule = "lakesInside" | "noLowWoodSheep" | "markedWeak" | "markedNoRed";

export type Layout = {
  id: string;
  cells: Cell[];
  /** Coastal edges with a harbor, clockwise from the top left. Edge 0 faces east, then clockwise. */
  harborSpots: HarborSpot[];
  harbors: Harbor[];
  /** The rulebook only shows where harbors go, not which ones. */
  harborsRandom: boolean;
  /** Pieces per area. */
  terrain: Record<number, Terrain[]>;
  numbers: Record<number, number[]>;
  rule?: Rule;
  /** Settlements each player places before the game. */
  rounds: 2 | 3;
  /** The second placement is a city. */
  city: boolean;
  /** First settlements go on these corners only, as cell and corner. */
  ports: [number, number][];
  /** Corners closed for starting settlements. */
  closed: [number, number][];
};

type Input = {
  id: string;
  indent: number[];
  rows: string[];
  harbors?: string;
  types?: string;
  terrain?: Record<number, string>;
  numbers?: Record<number, string>;
  rule?: Rule;
  rounds?: 3;
  city?: true;
  ports?: string;
  closed?: string;
  villages?: number[][];
  startAnywhere?: true;
};

const BARREN: Terrain[] = ["wueste", "meer", "nebel", "see", "see2", "oase", "sumpf", "burg", "bruch", "glas", "dorf"];

/** Takes no number disc. */
export const isBarren = (t: Terrain | null) => t !== null && BARREN.includes(t);

/** "w4 b3" -> four wood, three brick. */
const pieces = (s: string) =>
  s.split(" ").flatMap((p) => Array.from({ length: Number(p.slice(1)) }, () => TERRAIN[p[0]]));

const HARBOR_LETTERS: Record<string, Harbor> = { a: "any", w: "holz", b: "lehm", s: "schaf", g: "getreide", o: "stein" };

function build(input: Input): Layout {
  const cells: Cell[] = [];
  const index = new Map<string, number>();
  const found: Record<number, { terrain: Terrain[]; numbers: number[] }> = {};
  const middle = (input.rows.length - 1) / 2;
  const width = Math.max(...input.rows.map((row, i) => input.indent[i] + 2 * row.split(" ").length));
  // Shift the map so that its middle lies near 0,0, on a position that exists in the hex grid.
  const half = Math.round(width / 2) - 1;
  const shift = (half + input.indent[middle]) % 2 === 0 ? half : half + 1;

  input.rows.forEach((row, i) => {
    row.split(" ").forEach((token, k) => {
      const prefix = /^['=!]/.exec(token)?.[0] ?? "";
      const letter = token[prefix.length];
      const rest = token.slice(prefix.length + 1);
      const r = i - middle;
      const shown = letter === "#" ? null : TERRAIN[letter];
      const still = prefix === "=" || letter === "~" || letter === "?" || letter === "v";
      const open = rest === "*";
      const number = rest && !open ? Number(rest) : null;
      const area = letter === "f" ? 3 : still && !open ? 0 : prefix === "'" ? 2 : 1;
      const land = letter !== "~" && letter !== "?" && letter !== "f";

      index.set(`${i + 1}.${k + 1}`, cells.length);
      cells.push({
        q: (input.indent[i] + 2 * k - shift - r) / 2,
        r,
        area,
        res: still || letter === "f" ? shown : null,
        // A number next to an open terrain belongs to the space.
        num: still || letter === "#" ? number : null,
        marked: prefix === "!",
        start: land && (input.startAnywhere === true || area === 1),
        villages: letter === "v" ? input.villages?.shift() : undefined,
      });
      if (!still && shown && area !== 3) (found[area] ??= { terrain: [], numbers: [] }).terrain.push(shown);
      if (!still && shown && number !== null) found[area].numbers.push(number);
    });
  });

  const spots = (s?: string) =>
    (s ? s.split(" ") : []).map((x): [number, number] => {
      const [row, column, side] = x.split(".");
      return [index.get(`${row}.${column}`)!, Number(side)];
    });
  const harborSpots = spots(input.harbors).map(([cell, edge]) => ({ cell, edge }));
  const set = input.types ?? { 0: "", 6: "awsbgo", 9: "awasabago", 11: "awasabagsao" }[harborSpots.length]!;
  const areas = <T,>(given: Record<number, T[]> | undefined, read: "terrain" | "numbers") => ({
    1: [], 2: [], 3: [],
    ...Object.fromEntries(Object.entries(found).map(([a, v]) => [a, v[read] as T[]])),
    ...given,
  });
  const map = <T,>(x: Record<number, string> | undefined, f: (s: string) => T[]) =>
    x && Object.fromEntries(Object.entries(x).map(([k, v]) => [k, f(v)]));

  return {
    id: input.id,
    cells,
    harborSpots,
    harbors: [...set].map((l) => HARBOR_LETTERS[l]),
    harborsRandom: !input.types && harborSpots.length > 0,
    terrain: areas(map(input.terrain, pieces), "terrain"),
    numbers: areas(map(input.numbers, (s) => s.split(" ").map(Number)), "numbers"),
    rule: input.rule,
    rounds: input.rounds ?? 2,
    city: input.city ?? false,
    ports: spots(input.ports),
    closed: spots(input.closed),
  };
}

// ---------------------------------------------------------------------------
// Base game, 5-6 players, Cities & Knights
// ---------------------------------------------------------------------------

const SMALL = {
  indent: [2, 1, 0, 1, 2],
  harbors: "1.1.4 1.2.5 2.4.5 3.5.0 4.4.1 5.2.1 5.1.2 4.1.3 2.1.3",
  types: "agoasaabw",
};
const SMALL_ROWS = ["# # #", "# # # #", "# # # # #", "# # # #", "# # #"];
const SMALL_TERRAIN = "w4 b3 s4 g4 o3 d1";
const SMALL_NUMBERS = "2 3 3 4 4 5 5 6 6 8 8 9 9 10 10 11 11 12";

const SEVEN_ROWS = [3, 2, 1, 0, 1, 2, 3];
const LARGE = {
  indent: SEVEN_ROWS,
  harbors: "1.1.4 1.2.5 2.4.5 4.6.0 5.5.1 7.3.0 7.2.1 7.1.2 6.1.3 4.1.2 3.1.3",
  types: "asaabswagao",
};
const LARGE_ROWS = ["# # #", "# # # #", "# # # # #", "# # # # # #", "# # # # #", "# # # #", "# # #"];
const LARGE_TERRAIN = "w6 b5 s6 g6 o5 d2";
const LARGE_NUMBERS = "2 2 3 3 3 4 4 4 5 5 5 6 6 6 8 8 8 9 9 9 10 10 10 11 11 11 12 12";

const base = build({ id: "base", ...SMALL, rows: SMALL_ROWS, terrain: { 1: SMALL_TERRAIN }, numbers: { 1: SMALL_NUMBERS } });
const base6 = build({ id: "base-6", ...LARGE, rows: LARGE_ROWS, terrain: { 1: LARGE_TERRAIN }, numbers: { 1: LARGE_NUMBERS } });
const cities: Layout = { ...base, id: "cities", city: true };
const cities6: Layout = { ...base6, id: "cities-6", city: true };

// ---------------------------------------------------------------------------
// Traders & Barbarians
// ---------------------------------------------------------------------------

// The fishing grounds lie in the coastal bays without a harbor.
const fishing = build({
  id: "fishing",
  indent: [3, 2, 1, 2, 1, 2, 3],
  rows: ["~ f ~ ~", "f # # # ~", "~ # ! ! # f", "# ! ! ! #", "~ # ! ! # f", "f # # # ~", "~ f ~ ~"],
  harbors: "2.2.4 2.3.5 3.5.5 4.5.0 5.5.1 6.3.1 6.2.2 5.2.3 3.2.3",
  types: SMALL.types,
  terrain: { 1: "w4 b3 s4 g4 o3 l1" },
  numbers: { 1: SMALL_NUMBERS, 3: "4 5 6 8 9 10" },
  rule: "lakesInside",
});
const fishing6 = build({
  id: "fishing-6",
  indent: [4, 3, 2, 1, 2, 1, 2, 3, 4],
  rows: [
    "~ f ~ ~", "f # # # ~", "f # ! ! # f", "~ # ! ! ! # f", "# ! ! ! ! #", "~ # ! ! ! # f", "~ # ! ! # ~", "f # # # ~", "~ f ~ ~",
  ],
  harbors: "2.2.4 2.3.5 3.5.5 5.6.0 6.6.1 8.4.0 8.3.1 8.2.2 7.2.3 5.1.2 4.2.3",
  types: LARGE.types,
  terrain: { 1: "w6 b5 s6 g6 o5 l1 m1" },
  numbers: { 1: LARGE_NUMBERS, 3: "4 5 5 6 8 9 9 10" },
  rule: "lakesInside",
});

const rivers = build({
  id: "rivers",
  ...SMALL,
  rows: ["# # #", "=o* # =o* #", "# =b* # =b* #", "# =s* # =p", "# =p #"],
  terrain: { 1: "w4 b1 s2 g4 o1" },
  numbers: { 1: `3 3 4 4 5 5 6 6 8 8 9 9 10 10 11 11 ${TWO_AND_TWELVE}` },
});
const rivers6 = build({
  id: "rivers-6",
  ...LARGE,
  rows: ["# =p #", "# =b* # #", "# =o* # # #", "# =o* # =o* =s* =s*", "# =b* # # #", "# =s* # #", "# =p #"],
  terrain: { 1: "w6 b3 s3 g6 o2" },
  numbers: { 1: LARGE_NUMBERS },
});

const caravans = build({
  id: "caravans",
  ...SMALL,
  rows: ["# # #", "# # # #", "# # =t # #", "# # # #", "# # #"],
  terrain: { 1: "w4 b3 s4 g4 o3" },
  numbers: { 1: SMALL_NUMBERS },
});
const caravans6 = build({
  id: "caravans-6",
  ...LARGE,
  rows: ["# # #", "# # # #", "# =t # # #", "# # # # # #", "# # # =t #", "# # # #", "# # #"],
  terrain: { 1: "w6 b5 s6 g6 o5" },
  numbers: { 1: LARGE_NUMBERS },
});

const barbarians = build({
  id: "barbarians",
  ...SMALL,
  rows: ["#3 #8 =d", "#9 '#4 '#5 #10", "#12 '#6 '#10 '#8 #11", "#4 '#9 '#3 #5", "=c #6 #2"],
  terrain: { 1: "b2 w2 s3 g2 o1", 2: "b1 w1 s1 g2 o2" },
  city: true,
  startAnywhere: true,
});
const barbarians6 = build({
  id: "barbarians-6",
  ...LARGE,
  rows: ["#12 #9 #3", "#4 '#5 '#10 #8", "#5 '#11 '#6 '#3 =d", "=c '#8 '#10 '#4 '#6 =c", "=d '#3 '#8 '#11 #9", "#6 '#4 '#9 #10", "#2 #5 #11"],
  terrain: { 1: "b3 w3 s2 g2 o2", 2: "b2 w2 s3 g4 o3" },
  city: true,
  startAnywhere: true,
});

const traders = build({
  id: "traders",
  ...SMALL,
  rows: ["# # =q", "# # # #", "=c # # # #", "# # # #", "# # =k"],
  terrain: { 1: "w4 b3 s3 g3 o3" },
  numbers: { 1: "3 3 4 4 5 5 6 6 8 8 9 9 10 10 11 11" },
  city: true,
});
const traders6 = build({
  id: "traders-6",
  indent: SEVEN_ROWS,
  rows: ["=q #6 #10 =k", "#4 =d #3 #12 #8", "#3 #5 #10 #5 #9 #11", "=k #8 #12 =c #2 #6 =q", "#11 #9 #4 #9 #5 #3", "#6 #2 #11 =d #4", "=q #10 #8 =k"],
  harbors: "1.2.4 1.4.5 2.5.0 5.6.0 7.4.0 7.3.1 7.1.2 6.1.3 4.1.3 3.1.4 1.1.3",
  types: "oasaswabaga",
  terrain: { 1: "w6 b5 s6 g6 o5" },
  city: true,
});

// ---------------------------------------------------------------------------
// Explorers & Pirates: only the starting island is known before the game
// ---------------------------------------------------------------------------

const explorers = build({
  id: "explorers",
  indent: [3, 2, 1, 0, 1, 2, 3],
  rows: ["#11 #9", "#3 #8", "#4 #10", "=s6 #12 #8", "#10 #4", "#11 #6", "#3 #5"],
  terrain: { 1: "b2 w4 s3 g2 o3" },
  ports: "1.2.0 1.2.1 2.2.0 2.2.1 3.2.0 3.2.1 4.3.0 4.3.1 5.2.0 5.2.1 6.2.0 6.2.1 7.2.0 7.2.1",
  startAnywhere: true,
});
const explorers6 = build({
  id: "explorers-6",
  indent: [4, 3, 2, 1, 0, 1, 2, 3, 4],
  rows: ["#2 #9", "#11 #8", "#4 #10", "#10 #3 #8", "=s6 #5 #4 #5", "#3 #10 #6", "#8 #4", "#11 #6", "#12 #9"],
  terrain: { 1: "b3 w5 s5 g3 o5" },
  ports:
    "1.2.0 1.2.1 2.2.0 2.2.1 3.2.0 3.2.1 4.3.0 4.3.1 5.4.0 5.4.1 6.3.0 6.3.1 7.2.0 7.2.1 8.2.0 8.2.1 9.2.0 9.2.1",
  startAnywhere: true,
});

// ---------------------------------------------------------------------------
// Seafarers
// ---------------------------------------------------------------------------

const SEA = [2, 1, 0, 1, 0, 1, 2];

const newShores3 = build({
  id: "new-shores-3",
  indent: SEA,
  rows: [
    "'b12 'y5 ~ ~",
    "~ ~ ~ 's4 'o9",
    "~ g4 s6 ~ 'g3 ~",
    "s2 o5 w10 ~ 'y4",
    "b8 s10 s9 w8 ~ ~",
    "g11 o3 b11 ~ 'o8",
    "g6 w5 ~ 'b10",
  ],
  harbors: "3.2.3 3.3.0 5.1.4 5.4.5 5.1.2 7.1.3 7.2.0 7.2.2",
  types: "gaosabaw",
});
const newShores4 = build({
  id: "new-shores-4",
  indent: SEA,
  rows: [
    "'o8 's11 ~ 'y4 ~",
    "~ ~ ~ ~ 'b5 'o2",
    "~ s5 w6 o4 ~ 'w9 ~",
    "g12 b11 g3 s9 ~ 'y10",
    "b6 w10 d g11 w5 ~ ~",
    "o3 s4 b9 s8 ~ 'b3",
    "g8 w2 o10 ~ 'g6",
  ],
  harbors: "3.2.3 3.4.4 4.4.5 5.1.4 5.1.2 5.5.1 7.1.3 7.2.2 7.3.0",
  types: "aoasbgawa",
});
const newShores6 = build({
  id: "new-shores-6",
  indent: SEA,
  rows: [
    "=y9 ~ # # # ~ =o6",
    "=o11 ~ # # # # ~ ~",
    "=s8 ~ # # # # # ~ =b12",
    "~ # # # # # # ~",
    "=b4 ~ # # # # # ~ =g3",
    "=w2 ~ # # # # ~ ~",
    "=y5 ~ # # # ~ =y10",
  ],
  harbors: "1.4.5 2.3.4 2.6.5 3.3.3 3.7.0 4.2.2 4.7.1 6.3.2 6.6.0 7.4.2 7.5.1",
  terrain: { 1: LARGE_TERRAIN },
  numbers: { 1: LARGE_NUMBERS },
});
const fourIslands3 = build({
  id: "islands-3",
  indent: SEA,
  rows: [
    "~ ~ g4 s3",
    "o4 w9 ~ g9 b5",
    "s6 o10 ~ w8 b11 ~",
    "~ ~ ~ ~ ~",
    "g11 o8 w3 ~ b10 b6",
    "w5 s9 ~ o2 g5",
    "s12 ~ ~ ~",
  ],
  harbors: "3.1.4 2.2.1 2.5.5 3.5.2 5.1.5 5.1.2 6.2.1 6.4.4 5.6.1",
  types: "aoabwasag",
  rule: "noLowWoodSheep",
});
const fourIslands4 = build({
  id: "islands-4",
  indent: SEA,
  rows: [
    "s8 ~ w9 w11",
    "b10 ~ o3 g12 s5",
    "g5 w3 ~ b5 o10 ~",
    "~ ~ w6 ~ ~",
    "b4 s9 ~ ~ w9 s11",
    "g6 o4 b2 ~ o8",
    "s10 g11 ~ g4",
  ],
  harbors: "2.1.3 3.1.1 4.3.4 2.5.1 5.6.4 5.1.2 6.2.5 7.1.3 5.6.1",
  types: "gaawobasa",
  rule: "noLowWoodSheep",
});
const sixIslands = build({
  id: "islands-6",
  indent: SEA,
  rows: [
    "s12 o4 ~ w6 ~ o9 s6",
    "w8 o10 ~ o11 b10 ~ g3 b10",
    "b11 g9 ~ s3 w4 ~ ~ w4 ~",
    "~ ~ ~ ~ ~ ~ ~ ~",
    "~ b4 ~ ~ s8 w10 ~ w5 g6",
    "w9 g12 ~ g5 o3 ~ b8 s9",
    "s5 o6 ~ s2 ~ b5 g2",
  ],
  harbors: "1.2.4 1.4.5 1.7.5 2.2.1 3.2.2 2.7.2 6.1.3 7.2.5 6.4.2 6.8.0 7.6.2",
  rule: "noLowWoodSheep",
});
const fog3 = build({
  id: "fog-3",
  indent: SEA,
  rows: [
    "? ? ~ b6 w11",
    "? ? ? ~ w5 g3",
    "~ ~ ~ ? ~ s8 s9",
    "w6 s5 ~ ? ~ o4",
    "~ b11 w9 ~ ? ~ ~",
    "~ o8 g10 ~ ? ?",
    "~ s12 ~ ? ?",
  ],
  harbors: "1.4.5 1.5.0 3.7.5 4.6.0 4.1.2 5.2.2 6.3.1 7.2.3",
  types: "asgaowba",
});
const fog4 = build({
  id: "fog-4",
  indent: SEA,
  rows: [
    "? ~ b4 g10 o3",
    "? ? ~ s9 w6 b12",
    "~ ~ ? ~ ~ s10 o8",
    "o3 ~ ? ? ~ g11",
    "g6 w4 ~ ? ? ~ w5",
    "b9 s8 ~ ? ? ~",
    "s2 w5 ~ ? ?",
  ],
  harbors: "1.3.5 1.5.4 1.5.0 3.7.5 5.7.5 4.1.3 5.1.2 7.1.3 7.1.1",
  types: "sgabawoaa",
});
const fog6 = build({
  id: "fog-6",
  indent: SEA,
  rows: [
    "w10 ~ ? ? ~ w9 g2",
    "s6 ~ ? ? ? ~ g5 o12",
    "g12 b4 ~ ? ? ? ~ s4 b8",
    "o11 s5 ~ ? ? ~ w6 s3",
    "g6 w3 ~ ? ? ? ~ o9 g4",
    "b9 s8 ~ ? ? ? ~ b10",
    "b11 o10 ~ ? ? ~ w8",
  ],
  harbors: "2.1.4 1.6.5 3.2.0 2.7.2 3.9.5 4.1.3 5.9.5 5.9.1 6.1.3 7.2.5 6.8.3",
  types: "awssaobgaaa",
});
const desert3 = build({
  id: "desert-3",
  indent: SEA,
  rows: [
    "'y4 =d ~ 'o8",
    "'w3 =d w4 ~ 's12",
    "'g6 =d b5 s6 ~ ~",
    "~ o3 w10 ~ 'y5",
    "w11 b6 g2 b9 ~ ~",
    "o10 g9 w8 ~ 'g9",
    "s8 s4 ~ 'o5",
  ],
  harbors: "2.3.5 5.2.4 5.4.5 5.1.2 5.4.1 7.1.3 7.2.0 7.1.1",
  types: "wgasaoab",
});
const desert4 = build({
  id: "desert-4",
  indent: SEA,
  rows: [
    "'y10 =d w5 ~ 'o9",
    "'o11 =d b3 s6 ~ 'g4",
    "'g8 =d o8 g10 w4 ~ 'b2",
    "~ w10 b11 s9 ~ ~",
    "b12 b6 g5 w8 ~ 'y5 's3",
    "s3 s11 o4 ~ ~ ~",
    "~ w9 ~ 'o6 'g12",
  ],
  harbors: "1.3.0 3.5.5 3.5.1 4.2.3 6.1.3 6.1.1 5.4.1 7.2.0 7.2.2",
  types: "baasgoawa",
});
const desert6 = build({
  id: "desert-6",
  indent: SEA,
  rows: [
    "'y4 'o6 'b11 ~ 'w12 'g5 'o3 'b6",
    "'w5 's2 =d =d =d =d =d ~ ~",
    "~ ~ ~ g2 w8 s9 w10 ~ ~ 'y10",
    "o4 w5 g10 b5 s10 w4 b8 ~ ~",
    "s12 g3 b12 o6 b11 o3 g9 ~ ~ 'o8",
    "b9 o11 ~ ~ ~ ~ ~ 's11 'w3",
    "s6 ~ 's8 'g2 ~ 'y4 ~ 'g9",
  ],
  harbors: "4.1.4 4.3.4 3.7.0 4.7.1 5.1.4 5.3.1 5.5.2 5.7.2 6.1.3 6.2.1 7.1.2",
});
const tribe = build({
  id: "tribe",
  indent: SEA,
  rows: [
    "=y =o ~ =d =o =g",
    "~ ~ ~ ~ ~ ~ ~",
    "g6 w9 o11 b5 w6 !o4 ~ =s",
    "s10 b8 s4 g12 w5 !s2 ~",
    "w11 g9 o3 s8 b10 !g3 ~ =w",
    "~ ~ ~ ~ ~ ~ ~",
    "=d =b ~ =b =d =y",
  ],
  harbors: "1.1.4 1.4.4 3.8.5 5.8.1 7.1.2 7.4.1",
  rule: "markedWeak",
});
const tribe6 = build({
  id: "tribe-6",
  indent: SEA,
  rows: [
    "=d =d ~ =y =y ~ =s =s",
    "~ ~ ~ ~ ~ ~ ~ ~ ~",
    "g3 b5 o11 s8 b4 w10 g4 b3 w8 o5",
    "w11 s12 w5 g10 s5 b9 g2 s9 b10",
    "w6 o4 g9 b8 w11 o3 s4 g6 w3 o6",
    "~ ~ ~ ~ ~ ~ ~ ~ ~",
    "=d =d ~ =o =b ~ =g =y",
  ],
  harbors: "1.2.5 1.4.4 1.7.5 1.8.5 7.1.2 7.2.1 7.5.1 7.7.2",
  types: "gawabsoa",
});
const cloth = build({
  id: "cloth",
  indent: SEA,
  rows: [
    "w4 s6 b5 s11 g8",
    "g3 w12 ~ ~ w3 o9",
    "g12 ~ ~ =v ~ ~ ~",
    "~ =v ~ ~ =v ~",
    "~ ~ ~ =v ~ ~ o2",
    "b9 g2 ~ ~ s11 o4",
    "s10 w6 o5 g10 b8",
  ],
  harbors: "1.1.5 1.4.4 2.1.3 2.6.0 5.7.0 6.1.3 6.6.1 7.2.2 7.4.1",
  rounds: 3,
  villages: [[11, 8], [10, 9], [4, 5], [6, 3]],
});
const cloth6 = build({
  id: "cloth-6",
  indent: SEA,
  rows: [
    "w4 s6 b5 g12 b3 s11 g8",
    "g3 w12 ~ ~ ~ ~ w3 o9",
    "g11 ~ ~ =v ~ =v ~ ~ s3",
    "~ =v ~ ~ ~ ~ =v ~",
    "o8 ~ ~ =v ~ =v ~ ~ o2",
    "b9 g2 ~ ~ ~ ~ s11 o4",
    "s10 w6 o5 w11 w8 g10 b6",
  ],
  harbors: "1.1.5 1.4.4 1.6.4 2.1.3 2.8.0 5.9.0 6.1.3 6.8.1 7.2.2 7.3.1 7.6.1",
  rounds: 3,
  villages: [[2, 5], [10, 8], [4, 9], [4, 5], [6, 12], [9, 10]],
});
const wonders = build({
  id: "wonders",
  indent: SEA,
  rows: [
    "=y8 =b2 ~ o10 ~ ~",
    "~ ~ ~ w11 ~ =d ~",
    "o12 g6 b11 g10 s3 !w9 =d ~",
    "o3 g4 o6 s5 !b4 =d ~",
    "b8 s9 ~ ~ b10 ~ ~ =y6",
    "~ w3 ~ w8 g9 ~ =w4",
    "o5 ~ s11 s2 ~ =g5",
  ],
  harbors: "3.2.4 3.4.4 3.5.5 4.1.3 4.2.1 6.2.3 6.5.5 6.5.1 7.3.1",
  rule: "markedNoRed",
  closed:
    "6.2.0 6.2.2 6.4.3 7.3.3 6.2.1 7.3.4 3.6.5 3.6.0 4.6.5 4.5.0 4.5.1",
});
const wonders6 = build({
  id: "wonders-6",
  indent: SEA,
  rows: [
    "=y8 ~ s10 ~ g12 ~ ~ ~",
    "~ ~ b11 ~ w11 ~ ~ =d =d",
    "~ b2 s5 g6 b5 g3 s8 !w11 =d ~",
    "~ g9 o3 w4 o6 g10 s9 !b10 =d",
    "~ ~ b8 s5 ~ b4 w8 o12 ~ ~",
    "=y6 ~ w10 o3 ~ o9 g4 ~ =w4",
    "~ o5 w9 ~ s2 s11 ~ =y6",
  ],
  harbors: "3.3.4 3.4.5 3.6.5 3.2.3 4.4.1 5.3.3 6.3.3 7.2.1 7.5.1 5.8.1 6.7.1",
  rule: "markedNoRed",
  closed:
    "1.3.0 1.3.2 1.5.3 2.5.3 6.4.0 6.4.2 6.6.3 7.5.3 1.3.1 2.5.4 6.4.1 7.5.4 3.8.5 2.8.2 3.8.1 4.8.0 4.8.1",
});

// ---------------------------------------------------------------------------
// New World: the islands themselves are random
// ---------------------------------------------------------------------------

const NEIGHBOURS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];

const NEW_WORLD = {
  4: { first: 5, sea: 19, terrain: "w5 b4 s5 g5 o4", numbers: "2 3 3 3 4 4 4 5 5 5 6 6 8 8 9 9 9 10 10 10 11 11 12", types: "awasabagao" },
  6: {
    first: 8,
    sea: 21,
    terrain: "w7 b7 s7 g7 o7 y4 d3",
    numbers: "2 2 3 3 3 4 4 4 4 5 5 5 5 5 6 6 6 6 6 8 8 8 8 8 9 9 9 9 9 10 10 10 10 11 11 11 11 12 12",
    types: "awasabagsao",
  },
};

/** Lays out random islands: three to six of them, and at most one with a single tile. */
export function newWorld(players: PlayerCount, rng = Math.random): Layout {
  const size = players > 4 ? 6 : 4;
  const { first, sea, terrain, numbers, types } = NEW_WORLD[size];
  const lengths = [0, 1, 2, 1, 2, 1, 0].map((n) => first + n);
  const total = lengths.reduce((a, b) => a + b, 0);

  for (;;) {
    const marks = Array.from({ length: total }, (_, i) => (i < sea ? "~" : "#"));
    shuffle(marks, rng);
    let at = 0;
    const rows = lengths.map((n) => marks.slice(at, (at += n)).join(" "));
    const layout = build({ id: `new-world-${size}`, indent: SEA, rows, terrain: { 1: terrain }, numbers: { 1: numbers } });
    const islands = islandSizes(layout.cells);
    if (islands.length < 3 || islands.length > 6 || islands.filter((n) => n === 1).length > 1) continue;
    const spots = harborPlaces(layout.cells, types.length, rng);
    if (!spots) continue;
    return { ...layout, harborSpots: spots, harbors: [...types].map((l) => HARBOR_LETTERS[l]), harborsRandom: true };
  }
}

const key = (q: number, r: number) => `${q},${r}`;

function islandSizes(cells: Cell[]): number[] {
  const left = new Set(cells.filter((c) => c.res !== "meer").map((c) => key(c.q, c.r)));
  const sizes: number[] = [];
  for (const start of left) {
    const open = [start];
    left.delete(start);
    let n = 0;
    while (open.length) {
      const [q, r] = open.pop()!.split(",").map(Number);
      n++;
      for (const [dq, dr] of NEIGHBOURS) {
        const next = key(q + dq, r + dr);
        if (left.delete(next)) open.push(next);
      }
    }
    sizes.push(n);
  }
  return sizes;
}

/** Random coastal edges, with at least one free edge between two harbors. Null if they do not fit. */
function harborPlaces(cells: Cell[], count: number, rng: () => number): HarborSpot[] | null {
  const land = new Set(cells.filter((c) => c.res !== "meer").map((c) => key(c.q, c.r)));
  const coast = cells.flatMap((c, cell) =>
    c.res === "meer"
      ? []
      : NEIGHBOURS.flatMap(([dq, dr], edge) => (land.has(key(c.q + dq, c.r + dr)) ? [] : [{ cell, edge }]))
  );
  shuffle(coast, rng);
  const taken = new Set<string>();
  const spots: HarborSpot[] = [];
  for (const spot of coast) {
    const { q, r } = cells[spot.cell];
    const ends = [spot.edge, (spot.edge + 1) % 6].map((corner) => cornerKey(q, r, corner));
    if (ends.some((e) => taken.has(e))) continue;
    ends.forEach((e) => taken.add(e));
    spots.push(spot);
    if (spots.length === count) return spots;
  }
  return null;
}

/** The same text for the same point, whichever of its tiles it is asked for. */
export function cornerKey(q: number, r: number, corner: number): string {
  // In steps of half a tile width across and half a tile side down.
  const [dx, dy] = [[1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1], [0, -2]][corner];
  return `${2 * q + r + dx},${3 * r + dy}`;
}

export function shuffle<T>(arr: T[], rng: () => number) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

// ---------------------------------------------------------------------------
// Scenarios
// ---------------------------------------------------------------------------

export type FamilyId = "base" | "cities" | "seafarers" | "traders" | "explorers";

type PerPlayers = { 3: Layout; 4: Layout; 6: Layout };
const both = (small: Layout, large: Layout): PerPlayers => ({ 3: small, 4: small, 6: large });
/** Repeatable, so that server and browser show the same islands before the first click. */
const example = (players: PlayerCount) => newWorld(players, seeded(7));

export const SCENARIOS = {
  base: { family: "base", layouts: both(base, base6) },
  cities: { family: "cities", layouts: both(cities, cities6) },
  "new-shores": { family: "seafarers", layouts: { 3: newShores3, 4: newShores4, 6: newShores6 } },
  islands: { family: "seafarers", layouts: { 3: fourIslands3, 4: fourIslands4, 6: sixIslands } },
  fog: { family: "seafarers", layouts: { 3: fog3, 4: fog4, 6: fog6 } },
  desert: { family: "seafarers", layouts: { 3: desert3, 4: desert4, 6: desert6 } },
  tribe: { family: "seafarers", layouts: both(tribe, tribe6) },
  cloth: { family: "seafarers", layouts: both(cloth, cloth6) },
  wonders: { family: "seafarers", layouts: both(wonders, wonders6) },
  "new-world": { family: "seafarers", layouts: both(example(4), example(6)) },
  fishing: { family: "traders", layouts: both(fishing, fishing6) },
  rivers: { family: "traders", layouts: both(rivers, rivers6) },
  caravans: { family: "traders", layouts: both(caravans, caravans6) },
  barbarians: { family: "traders", layouts: both(barbarians, barbarians6) },
  traders: { family: "traders", layouts: both(traders, traders6) },
  explorers: { family: "explorers", layouts: both(explorers, explorers6) },
} satisfies Record<string, { family: FamilyId; layouts: PerPlayers }>;

export type ScenarioId = keyof typeof SCENARIOS;
export const SCENARIO_IDS = Object.keys(SCENARIOS) as ScenarioId[];
export const isScenario = (id: string | null): id is ScenarioId => id !== null && id in SCENARIOS;
export const scenariosOf = (family: FamilyId) => SCENARIO_IDS.filter((id) => SCENARIOS[id].family === family);

export const layoutFor = (scenario: ScenarioId, players: PlayerCount): Layout =>
  SCENARIOS[scenario].layouts[players === 5 ? 6 : players];

export const BASE = base;
