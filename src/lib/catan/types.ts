export type Resource = "holz" | "lehm" | "schaf" | "getreide" | "stein" | "wueste";

/** Everything else that can lie on a space in the expansions. */
export type Special =
  | "gold"
  | "meer"
  | "nebel" // face-down tile, discovered during the game
  | "see" // lake, produces fish on 2, 3, 11 and 12
  | "see2" // second lake for 5-6 players, on 4 and 10
  | "fisch" // fishing ground on the coast
  | "oase"
  | "sumpf"
  | "burg"
  | "bruch"
  | "glas"
  | "dorf"; // village with two numbers, produces cloth

export type Terrain = Resource | Special;

export type Tile = {
  q: number;
  r: number;
  res: Terrain | null;
  num: number | null; // desert or empty can be null
};

export type PlayerCount = 3 | 4 | 5 | 6;

/** A 2:1 harbor for one resource, or a 3:1 harbor for anything. */
export type Harbor = Exclude<Resource, "wueste"> | "any";

/** In Rivers of Catan the 2 lies on the same tile as the 12. */
export const TWO_AND_TWELVE = 212;
