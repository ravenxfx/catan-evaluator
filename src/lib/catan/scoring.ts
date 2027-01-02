// src/lib/catan/scoring.ts
import { cornerKey, isBarren, shuffle } from "./layouts.ts";
import type { Layout } from "./layouts.ts";
import type { Harbor, PlayerCount, Resource, Terrain, Tile } from "./types.ts";
import { isRed, pipValue } from "./pips.ts";
import { seeded } from "./random.ts";

const PRODUCING: Exclude<Resource, "wueste">[] = ["holz", "lehm", "schaf", "getreide", "stein"];

/** Hex size in SVG units. The board draws with the same value, so markers line up. */
export const HEX_SIZE = 58;

export const TARGET_SCORE = 90;

// ---------------------------------------------------------------------------
// Board geometry: which tiles touch which corners, which corners are neighbours
// ---------------------------------------------------------------------------

type Topology = {
  corners: {
    id: string;
    x: number;
    y: number;
    tiles: number[];
    neighbours: number[];
    /** Index into layout.harborSpots. */
    harbor: number | null;
  }[];
  /** Corners open for starting settlements, per round. */
  open: number[][];
  /** Pairs of land tiles sharing an edge. */
  tilePairs: [number, number][];
  landCount: number;
};

export function axialToPixel(q: number, r: number, size = HEX_SIZE) {
  return { x: size * Math.sqrt(3) * (q + r / 2), y: size * (3 / 2) * r };
}

const isLand = (res: Terrain | null) => res !== "meer" && res !== "nebel" && res !== "fisch";

function buildTopology(layout: Layout): Topology {
  const { cells } = layout;
  const corners: Topology["corners"] = [];
  const byKey = new Map<string, number>();
  const rings: number[][] = [];

  cells.forEach((cell, tileIdx) => {
    const c = axialToPixel(cell.q, cell.r);
    const ring: number[] = [];
    for (let i = 0; i < 6; i++) {
      const id = cornerKey(cell.q, cell.r, i);
      let idx = byKey.get(id);
      if (idx === undefined) {
        const angle = (Math.PI / 180) * (60 * i - 30);
        idx = corners.length;
        byKey.set(id, idx);
        const x = c.x + HEX_SIZE * Math.cos(angle);
        const y = c.y + HEX_SIZE * Math.sin(angle);
        corners.push({ id, x, y, tiles: [], neighbours: [], harbor: null });
      }
      corners[idx].tiles.push(tileIdx);
      ring.push(idx);
    }
    rings.push(ring);
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 6];
      if (!corners[a].neighbours.includes(b)) corners[a].neighbours.push(b);
      if (!corners[b].neighbours.includes(a)) corners[b].neighbours.push(a);
    });
  });

  layout.harborSpots.forEach(({ cell, edge }, spot) => {
    corners[rings[cell][edge]].harbor = spot;
    corners[rings[cell][(edge + 1) % 6]].harbor = spot;
  });

  const closed = new Set(layout.closed.map(([cell, corner]) => rings[cell][corner]));
  const all = corners.flatMap((c, i) => (!closed.has(i) && c.tiles.some((t) => cells[t].start) ? [i] : []));
  const ports = new Set(layout.ports.map(([cell, corner]) => rings[cell][corner]));
  const open = Array.from({ length: layout.rounds }, (_, round) =>
    round === 0 && ports.size > 0 ? all.filter((c) => ports.has(c)) : all
  );

  const tilePairs: [number, number][] = [];
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      const dq = cells[i].q - cells[j].q;
      const dr = cells[i].r - cells[j].r;
      if (Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) !== 1) continue;
      if (isLand(cells[i].res) && isLand(cells[j].res)) tilePairs.push([i, j]);
    }
  }
  return { corners, open, tilePairs, landCount: cells.filter((c) => isLand(c.res)).length };
}

const topologies = new WeakMap<Layout, Topology>();

function topologyOf(layout: Layout): Topology {
  let topo = topologies.get(layout);
  if (!topo) topologies.set(layout, (topo = buildTopology(layout)));
  return topo;
}

// ---------------------------------------------------------------------------
// Starting positions
// ---------------------------------------------------------------------------

// A fish token brings about half as much as a resource card.
const FISH = 0.5;
const LAKE_PIPS = 6; // both lakes: 2, 3, 11, 12 and 4, 10

/** Fish a corner gets from a lake or a fishing ground, in pips. */
function fishPips({ res, num }: Tile): number {
  if (res === "fisch") return pipValue(num) * FISH;
  return res === "see" || res === "see2" ? LAKE_PIPS * FISH : 0;
}

/** Value of a corner without its harbor: pips plus a bonus for different resources, less at the coast. */
function cornerValue(tiles: Tile[], adjacent: number[]): number {
  let pips = 0;
  let fish = 0;
  let count = 0;
  const kinds = new Set<Terrain>();
  for (const i of adjacent) {
    const { res, num } = tiles[i];
    fish += fishPips(tiles[i]);
    if (!res || res === "fisch" || isBarren(res)) continue;
    const p = pipValue(num);
    if (p === 0) continue;
    pips += p;
    count++;
    kinds.add(res);
  }
  if (count === 0) return 0;
  return (pips + 0.75 * (kinds.size - 1)) * (count / 3) + fish;
}

function pipsOf(tiles: Tile[], adjacent: number[], res: Resource): number {
  let pips = 0;
  for (const i of adjacent) if (tiles[i].res === res) pips += pipValue(tiles[i].num);
  return pips;
}

/** Everything a corner produces. A gold field gives a resource of your choice. */
function allPips(tiles: Tile[], adjacent: number[]): number {
  let pips = 0;
  for (const i of adjacent) {
    const { res, num } = tiles[i];
    pips += res === "fisch" ? 0 : isBarren(res) ? 0 : pipValue(num);
    pips += fishPips(tiles[i]);
  }
  return pips;
}

// Estimates on the same scale as the pips above. A 2:1 harbor is only worth
// something to a player who produces its resource, a 3:1 harbor always helps a bit.
const HARBOR_ANY = 1.5;
const HARBOR_2TO1_PER_PIP = 0.5;

/** A corner and how often it produces: 1 as a settlement, 2 as a city. */
type Building = { corner: number; times: number };

/** What the harbors of these corners are worth, given everything the corners produce together. */
function harborValue(tiles: Tile[], topo: Topology, harbors: Harbor[], owned: Building[]): number {
  let value = 0;
  const seen = new Set<Harbor>();
  for (const { corner } of owned) {
    const spot = topo.corners[corner].harbor;
    if (spot === null) continue;
    const harbor = harbors[spot];
    if (seen.has(harbor)) continue;
    seen.add(harbor);
    if (harbor === "any") value += HARBOR_ANY;
    else
      for (const o of owned)
        value += HARBOR_2TO1_PER_PIP * o.times * pipsOf(tiles, topo.corners[o.corner].tiles, harbor);
  }
  return value;
}

type Turn = { player: number; round: number; times: number };

/** Setup order: 1-2-3-4-4-3-2-1, and once more 1-2-3-4 if there is a third settlement. */
function setupTurns(layout: Layout, players: PlayerCount): Turn[] {
  const first = Array.from({ length: players }, (_, i) => i);
  return [first, first.slice().reverse(), first]
    .slice(0, layout.rounds)
    .flatMap((order, round) => order.map((player) => ({ player, round, times: layout.city && round === 1 ? 2 : 1 })));
}

/** How much one player builds before the game, compared with the two settlements of the base game. */
const setupSize = (layout: Layout) => (layout.rounds + (layout.city ? 1 : 0)) / 2;

type Pick = { corner: number; player: number; value: number; times: number };

/** Everyone takes the corner that helps them most and is still allowed by the distance rule. */
function draft(layout: Layout, tiles: Tile[], harbors: Harbor[], players: PlayerCount): Pick[] {
  const topo = topologyOf(layout);
  const base = topo.corners.map(() => 0);
  for (const open of topo.open) for (const i of open) base[i] = cornerValue(tiles, topo.corners[i].tiles);
  const blocked = new Array<boolean>(base.length).fill(false);
  const owned: Building[][] = Array.from({ length: players }, () => []);
  const picks: Pick[] = [];

  for (const { player, round, times } of setupTurns(layout, players)) {
    const mine = owned[player];
    const ownsHarbor = mine.some((b) => topo.corners[b.corner].harbor !== null);
    const harborsBefore = ownsHarbor ? harborValue(tiles, topo, harbors, mine) : 0;
    let best = -1;
    let bestValue = 0;
    for (const i of topo.open[round]) {
      if (blocked[i] || base[i] <= 0) continue;
      let value = base[i] * times;
      if (ownsHarbor || topo.corners[i].harbor !== null)
        value += harborValue(tiles, topo, harbors, [...mine, { corner: i, times }]) - harborsBefore;
      if (value > bestValue) {
        best = i;
        bestValue = value;
      }
    }
    if (best < 0) break;
    blocked[best] = true;
    for (const n of topo.corners[best].neighbours) blocked[n] = true;
    mine.push({ corner: best, times });
    picks.push({ corner: best, player, value: bestValue, times });
  }
  return picks;
}

export function bestStartSpots(layout: Layout, tiles: Tile[], harbors: Harbor[], playerCount: PlayerCount) {
  const topo = topologyOf(layout);
  return draft(layout, tiles, harbors, playerCount).map((p, idx) => {
    const { id, x, y, harbor } = topo.corners[p.corner];
    return {
      id,
      x,
      y,
      rank: idx + 1,
      player: p.player,
      city: p.times === 2,
      harbor: harbor === null ? null : harbors[harbor],
      score: Math.round(p.value * 100) / 100,
    };
  });
}

// ---------------------------------------------------------------------------
// Fairness score
// ---------------------------------------------------------------------------

type Strengths = Record<Exclude<Resource, "wueste">, number>;

/** Resource strength = sum of pips across all tiles of that resource. */
export function resourceStrength(tiles: Tile[]): Strengths {
  const out: Strengths = { holz: 0, lehm: 0, schaf: 0, getreide: 0, stein: 0 };
  for (const t of tiles) if (t.res && t.res in out) out[t.res as keyof Strengths] += pipValue(t.num);
  return out;
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

/** Points between the best and the worst placed player after setup. */
function startGap(picks: Pick[], players: PlayerCount): number {
  const totals = new Array<number>(players).fill(0);
  for (const p of picks) totals[p.player] += p.value;
  return Math.max(...totals) - Math.min(...totals);
}

function resourceEvenness(strengths: Strengths): number {
  const vals = PRODUCING.map((r) => strengths[r]);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  if (mean <= 0) return 0;
  const variance = vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / vals.length;
  return clamp01(1 - Math.sqrt(variance) / mean / 0.6);
}

function numberSpread(tiles: Tile[], topo: Topology): number {
  let penalty = 0;
  for (const [a, b] of topo.tilePairs) {
    const x = tiles[a].num;
    const y = tiles[b].num;
    if (x == null || y == null) continue;
    if (isRed(x) && isRed(y)) penalty += 0.6;
    else if (x === y) penalty += 0.2;
  }
  return clamp01(1 - penalty);
}

/** Two equal tiles side by side are fine, every further tile in a cluster costs, on big maps a bit less. */
function resourceSpread(tiles: Tile[], topo: Topology): number {
  const root = tiles.map((_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  for (const [a, b] of topo.tilePairs) {
    const res = tiles[a].res;
    if (res && !isBarren(res) && res === tiles[b].res) root[find(a)] = find(b);
  }
  const sizes = new Map<number, number>();
  tiles.forEach((_, i) => sizes.set(find(i), (sizes.get(find(i)) ?? 0) + 1));
  let excess = 0;
  for (const n of sizes.values()) excess += Math.max(0, n - 2);
  return clamp01(1 - excess / (4 * Math.max(1, topo.landCount / 19)));
}

// A red pair costs 12 points and a start gap of more than one point costs over 10,
// so a board with either can never reach TARGET_SCORE.
const WEIGHTS = { start: 40, resources: 25, numbers: 20, spread: 15 };
const MAX_START_GAP = 4;

export type Fairness = {
  /** 0..100, or null while the board is unfinished. */
  score: number | null;
  /** Each part 0..100. */
  parts: { start: number; resources: number; numbers: number; spread: number } | null;
  strengths: Strengths;
};

function rate(layout: Layout, tiles: Tile[], harbors: Harbor[], players: PlayerCount) {
  const topo = topologyOf(layout);
  const gap = startGap(draft(layout, tiles, harbors, players), players);
  const start = clamp01(1 - gap / (MAX_START_GAP * setupSize(layout)));
  const resources = resourceEvenness(resourceStrength(tiles));
  const numbers = numberSpread(tiles, topo);
  const spread = resourceSpread(tiles, topo);
  const total =
    WEIGHTS.start * start + WEIGHTS.resources * resources + WEIGHTS.numbers * numbers + WEIGHTS.spread * spread;
  return { total, start, resources, numbers, spread };
}

export function isComplete(layout: Layout, tiles: Tile[]): boolean {
  return tiles.every((t, i) => layout.cells[i].area === 0 || (t.res !== null && (isBarren(t.res) || t.num !== null)));
}

export function fairnessScore(layout: Layout, tiles: Tile[], harbors: Harbor[], players: PlayerCount): Fairness {
  const strengths = resourceStrength(tiles);
  if (!isComplete(layout, tiles)) return { score: null, parts: null, strengths };
  const r = rate(layout, tiles, harbors, players);
  const pct = (v: number) => Math.round(v * 100);
  return {
    // Rounded down, so 90 always means at least 90.
    score: Math.floor(r.total + 1e-9),
    parts: { start: pct(r.start), resources: pct(r.resources), numbers: pct(r.numbers), spread: pct(r.spread) },
    strengths,
  };
}

// ---------------------------------------------------------------------------
// Setup test: how even is it when players do not choose perfectly?
// ---------------------------------------------------------------------------

export type SetupTest = {
  /** Number of setups played through. */
  setups: number;
  /** Average pips between the best and the worst placed player. */
  averageGap: number;
  /** Share of setups with a gap of five pips or more, 0..1. */
  lopsided: number;
};

/** With more than eight placements there are too many setups to play them all. */
const MAX_COMPLETE_TURNS = 8;
export const SAMPLED_SETUPS = 3000;

/**
 * Plays every setup in which each player takes one of their three best free corners:
 * 3^8 = 6561 setups for four players, 3^6 = 729 for three. Nothing random is involved.
 * With five or six players it plays a fixed sample of them, the same one for every board.
 */
export function setupTest(layout: Layout, tiles: Tile[], harbors: Harbor[], players: PlayerCount): SetupTest {
  const topo = topologyOf(layout);
  const n = topo.corners.length;
  const base = new Array<number>(n).fill(0);
  const pips = new Array<number>(n).fill(0);
  for (const open of topo.open) {
    for (const i of open) {
      base[i] = cornerValue(tiles, topo.corners[i].tiles);
      pips[i] = allPips(tiles, topo.corners[i].tiles);
    }
  }
  const order = setupTurns(layout, players);
  const blocked = new Array<number>(n).fill(0);
  const owned: Building[][] = Array.from({ length: players }, () => []);
  const totals = new Array<number>(players).fill(0);
  let setups = 0;
  let gapSum = 0;
  let lopsided = 0;

  const topThree = ({ player, round, times }: Turn) => {
    const mine = owned[player];
    const ownsHarbor = mine.some((b) => topo.corners[b.corner].harbor !== null);
    const before = ownsHarbor ? harborValue(tiles, topo, harbors, mine) : 0;
    const top: number[] = [];
    const topValues: number[] = [];
    for (const i of topo.open[round]) {
      if (blocked[i] || base[i] <= 0) continue;
      const value =
        ownsHarbor || topo.corners[i].harbor !== null
          ? base[i] * times + harborValue(tiles, topo, harbors, [...mine, { corner: i, times }]) - before
          : base[i] * times;
      let at = top.length;
      while (at > 0 && value > topValues[at - 1]) at--;
      if (at > 2) continue;
      top.splice(at, 0, i);
      topValues.splice(at, 0, value);
      if (top.length > 3) {
        top.pop();
        topValues.pop();
      }
    }
    return top;
  };

  const play = (turn: number, choose: (top: number[]) => number[]) => {
    if (turn === order.length) {
      const gap = Math.max(...totals) - Math.min(...totals);
      setups++;
      gapSum += gap;
      if (gap >= 5) lopsided++;
      return;
    }
    const { player, times } = order[turn];
    for (const c of choose(topThree(order[turn]))) {
      const around = topo.corners[c].neighbours;
      blocked[c]++;
      for (const a of around) blocked[a]++;
      owned[player].push({ corner: c, times });
      totals[player] += pips[c] * times;
      play(turn + 1, choose);
      totals[player] -= pips[c] * times;
      owned[player].pop();
      for (const a of around) blocked[a]--;
      blocked[c]--;
    }
  };

  if (order.length <= MAX_COMPLETE_TURNS) play(0, (top) => top);
  else {
    const rng = seeded(1);
    for (let i = 0; i < SAMPLED_SETUPS; i++) play(0, (top) => [top[Math.floor(rng() * top.length)]]);
  }
  return { setups, averageGap: gapSum / setups, lopsided: lopsided / setups };
}

// ---------------------------------------------------------------------------
// Generating boards
// ---------------------------------------------------------------------------

export function emptyTiles(layout: Layout): Tile[] {
  return layout.cells.map(({ q, r, res, num }) => ({ q, r, res, num }));
}

/** Rules of the variable setups for a single space. */
function allowed(layout: Layout, index: number, { res, num }: Tile): boolean {
  if (res === "gold" && isRed(num)) return false;
  const { marked } = layout.cells[index];
  switch (layout.rule) {
    case "lakesInside":
      return marked || (res !== "see" && res !== "see2");
    case "noLowWoodSheep":
      return !((res === "holz" || res === "schaf") && pipValue(num) <= 2);
    case "markedWeak":
      return !marked || pipValue(num) < 4;
    case "markedNoRed":
      return !marked || !isRed(num);
    default:
      return true;
  }
}

/** Swaps terrain, number or both, if the two spaces allow it. Returns how to undo it, or null. */
function trySwap(layout: Layout, tiles: Tile[], i: number, j: number, rng: () => number): (() => void) | null {
  const a = tiles[i];
  const b = tiles[j];
  const x = layout.cells[i];
  const y = layout.cells[j];
  const canRes = x.res === null && y.res === null;
  const canNum = x.num === null && y.num === null;
  const barren = Number(isBarren(a.res)) + Number(isBarren(b.res));
  if (i === j || barren === 2) return null;
  const mode = rng();
  // A tile without a number only ever moves as a whole.
  const swapRes = canRes && (barren === 1 || !canNum || mode < 0.5);
  const swapNum = canNum && (barren === 1 || !canRes || mode >= 0.5);
  if ((!swapRes && !swapNum) || (barren === 1 && !(swapRes && swapNum))) return null;
  const swap = () => {
    if (swapRes) [a.res, b.res] = [b.res, a.res];
    if (swapNum) [a.num, b.num] = [b.num, a.num];
  };
  swap();
  return swap;
}

/** Spaces that take part in the mixing, per area. */
function areasOf(layout: Layout): number[][] {
  return [1, 2, 3]
    .map((area) => layout.cells.flatMap((c, i) => (c.area === area && (c.res === null || c.num === null) ? [i] : [])))
    .filter((cells) => cells.length > 1);
}

const pick = <T,>(list: T[], rng: () => number) => list[Math.floor(rng() * list.length)];

/** A random space and another one from the same area. */
function randomPair(areas: number[][], rng: () => number): [number, number] {
  const total = areas.reduce((sum, a) => sum + a.length, 0);
  let at = Math.floor(rng() * total);
  for (const area of areas) {
    if (at < area.length) return [area[at], pick(area, rng)];
    at -= area.length;
  }
  return [0, 0];
}

export function randomizeBoard(layout: Layout, rng = Math.random): Tile[] {
  const tiles = emptyTiles(layout);
  const areas = areasCached(layout);
  for (const area of [1, 2, 3]) {
    const terrain = [...layout.terrain[area]];
    const numbers = [...layout.numbers[area]];
    shuffle(terrain, rng);
    shuffle(numbers, rng);
    layout.cells.forEach((cell, i) => {
      if (cell.area !== area) return;
      if (cell.res === null) tiles[i].res = terrain.pop() ?? null;
      if (cell.num === null && !isBarren(tiles[i].res)) tiles[i].num = numbers.pop() ?? null;
    });
  }

  // Move pieces that landed where the rules do not want them.
  const wrong = () => tiles.flatMap((t, i) => (layout.cells[i].area === 0 || allowed(layout, i, t) ? [] : [i]));
  for (let bad = wrong(); bad.length > 0; ) {
    const i = pick(bad, rng);
    const undo = trySwap(layout, tiles, i, pick(areas.find((a) => a.includes(i))!, rng), rng);
    if (!undo) continue;
    const next = wrong();
    if (next.length > bad.length) undo();
    else bad = next;
  }
  return tiles;
}

export function shuffleHarbors(harbors: Harbor[], rng = Math.random): Harbor[] {
  const next = [...harbors];
  shuffle(next, rng);
  return next;
}

/** A random change that keeps the board within the rules. Returns how to undo it, or null. */
export function randomChange(layout: Layout, tiles: Tile[], rng: () => number): (() => void) | null {
  const [i, j] = randomPair(areasCached(layout), rng);
  const undo = trySwap(layout, tiles, i, j, rng);
  if (!undo) return null;
  if (allowed(layout, i, tiles[i]) && allowed(layout, j, tiles[j])) return undo;
  undo();
  return null;
}

const areaCache = new WeakMap<Layout, number[][]>();

function areasCached(layout: Layout): number[][] {
  let areas = areaCache.get(layout);
  if (!areas) areaCache.set(layout, (areas = areasOf(layout)));
  return areas;
}

const STEPS_PER_START = 1500;
const MAX_STARTS = 6;

/**
 * Starts from a random board and improves it by swapping two tiles or two numbers.
 * Slightly worse swaps are accepted early on so it does not get stuck.
 * Harbors stay where they are.
 * Stops at the first board reaching the target, so every search gives a different one.
 */
export function findFairBoard(
  layout: Layout,
  harbors: Harbor[],
  players: PlayerCount,
  target = TARGET_SCORE,
  rng = Math.random
): Tile[] {
  let best: Tile[] = [];
  let bestTotal = -1;

  for (let s = 0; s < MAX_STARTS; s++) {
    const cur = randomizeBoard(layout, rng);
    let total = rate(layout, cur, harbors, players).total;

    for (let step = 0; step <= STEPS_PER_START; step++) {
      if (total > bestTotal) {
        best = cur.map((t) => ({ ...t }));
        bestTotal = total;
        if (bestTotal >= target) return best;
      }
      const undo = randomChange(layout, cur, rng);
      if (!undo) continue;
      const next = rate(layout, cur, harbors, players).total;
      const temperature = 3 * (1 - step / STEPS_PER_START) + 0.01;
      if (next >= total || rng() < Math.exp((next - total) / temperature)) total = next;
      else undo();
    }
  }
  return best;
}
