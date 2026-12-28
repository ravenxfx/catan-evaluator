export type Resource = "holz" | "lehm" | "schaf" | "getreide" | "stein" | "wueste";

export type Tile = {
  q: number;
  r: number;
  res: Resource | null;
  num: number | null; // desert or empty can be null
};

export type PlayerCount = 3 | 4;

/** A 2:1 harbor for one resource, or a 3:1 harbor for anything. */
export type Harbor = Exclude<Resource, "wueste"> | "any";

/** Coastal edges with a harbor, clockwise from the top left. Edge 0 faces east, then clockwise. */
export const HARBOR_SPOTS: { q: number; r: number; edge: number }[] = [
  { q: 0, r: -2, edge: 4 },
  { q: 1, r: -2, edge: 5 },
  { q: 2, r: -1, edge: 5 },
  { q: 2, r: 0, edge: 0 },
  { q: 1, r: 1, edge: 1 },
  { q: -1, r: 2, edge: 1 },
  { q: -2, r: 2, edge: 2 },
  { q: -2, r: 1, edge: 3 },
  { q: -1, r: -1, edge: 3 },
];

/** Harbors as printed on the frame, in the order of HARBOR_SPOTS. Read off a photo of the game. */
export const STANDARD_HARBORS: Harbor[] = [
  "any", "getreide", "stein", "any", "lehm", "any", "any", "schaf", "holz",
];

export const RESOURCE_COUNTS: Record<Resource, number> = {
  holz: 4,
  schaf: 4,
  getreide: 4,
  lehm: 3,
  stein: 3,
  wueste: 1,
};

export const NUMBER_COUNTS: Record<number, number> = {
  2: 1,
  3: 2,
  4: 2,
  5: 2,
  6: 2,
  8: 2,
  9: 2,
  10: 2,
  11: 2,
  12: 1,
};

export const NUMBER_LIST: number[] = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];