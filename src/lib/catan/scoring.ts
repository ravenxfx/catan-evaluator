// src/lib/catan/scoring.ts
import { HARBOR_SPOTS, NUMBER_COUNTS, RESOURCE_COUNTS } from "./types.ts";
import type { Harbor, PlayerCount, Resource, Tile } from "./types.ts";
import { isRed, pipValue } from "./pips.ts";

const PRODUCING: Resource[] = ["holz", "lehm", "schaf", "getreide", "stein"];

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
    /** Index into HARBOR_SPOTS. */
    harbor: number | null;
  }[];
  /** Pairs of tile indices sharing an edge. */
  tilePairs: [number, number][];
};

function axialToPixel(q: number, r: number, size: number) {
  return { x: size * Math.sqrt(3) * (q + r / 2), y: size * (3 / 2) * r };
}

function buildTopology(tiles: Tile[]): Topology {
  const corners: Topology["corners"] = [];
  const byKey = new Map<string, number>();

  tiles.forEach((t, tileIdx) => {
    const c = axialToPixel(t.q, t.r, HEX_SIZE);
    const ring: number[] = [];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 180) * (60 * i - 30);
      const x = c.x + HEX_SIZE * Math.cos(angle);
      const y = c.y + HEX_SIZE * Math.sin(angle);
      const id = `${Math.round(x)},${Math.round(y)}`;
      let idx = byKey.get(id);
      if (idx === undefined) {
        idx = corners.length;
        byKey.set(id, idx);
        corners.push({ id, x, y, tiles: [], neighbours: [], harbor: null });
      }
      corners[idx].tiles.push(tileIdx);
      ring.push(idx);
    }
    HARBOR_SPOTS.forEach((h, spot) => {
      if (h.q !== t.q || h.r !== t.r) return;
      corners[ring[h.edge]].harbor = spot;
      corners[ring[(h.edge + 1) % 6]].harbor = spot;
    });
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 6];
      if (!corners[a].neighbours.includes(b)) corners[a].neighbours.push(b);
      if (!corners[b].neighbours.includes(a)) corners[b].neighbours.push(a);
    });
  });

  const tilePairs: [number, number][] = [];
  for (let i = 0; i < tiles.length; i++) {
    for (let j = i + 1; j < tiles.length; j++) {
      const dq = tiles[i].q - tiles[j].q;
      const dr = tiles[i].r - tiles[j].r;
      if (Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) === 1) tilePairs.push([i, j]);
    }
  }
  return { corners, tilePairs };
}

let cached: { key: string; topo: Topology } | null = null;

function topologyOf(tiles: Tile[]): Topology {
  const key = tiles.map((t) => `${t.q},${t.r}`).join(";");
  if (cached?.key !== key) cached = { key, topo: buildTopology(tiles) };
  return cached.topo;
}

// ---------------------------------------------------------------------------
// Starting positions
// ---------------------------------------------------------------------------

/** Value of a corner without its harbor: pips plus a bonus for different resources, less at the coast. */
function cornerValue(tiles: Tile[], adjacent: number[]): number {
  let pips = 0;
  let count = 0;
  const kinds = new Set<Resource>();
  for (const i of adjacent) {
    const { res, num } = tiles[i];
    if (!res || res === "wueste") continue;
    pips += pipValue(num);
    count++;
    kinds.add(res);
  }
  if (count === 0) return 0;
  return (pips + 0.75 * (kinds.size - 1)) * (count / 3);
}

function pipsOf(tiles: Tile[], adjacent: number[], res: Resource): number {
  let pips = 0;
  for (const i of adjacent) if (tiles[i].res === res) pips += pipValue(tiles[i].num);
  return pips;
}

// Estimates on the same scale as the pips above. A 2:1 harbor is only worth
// something to a player who produces its resource, a 3:1 harbor always helps a bit.
const HARBOR_ANY = 1.5;
const HARBOR_2TO1_PER_PIP = 0.5;

/** What the harbors of these corners are worth, given everything the corners produce together. */
function harborValue(tiles: Tile[], topo: Topology, harbors: Harbor[], owned: number[]): number {
  let value = 0;
  const seen = new Set<Harbor>();
  for (const c of owned) {
    const spot = topo.corners[c].harbor;
    if (spot === null) continue;
    const harbor = harbors[spot];
    if (seen.has(harbor)) continue;
    seen.add(harbor);
    if (harbor === "any") value += HARBOR_ANY;
    else for (const o of owned) value += HARBOR_2TO1_PER_PIP * pipsOf(tiles, topo.corners[o].tiles, harbor);
  }
  return value;
}

/** Setup order: 1-2-3-4-4-3-2-1. */
function draftOrder(players: PlayerCount): number[] {
  const first = Array.from({ length: players }, (_, i) => i);
  return [...first, ...first.slice().reverse()];
}

type Pick = { corner: number; player: number; value: number };

/** Everyone takes the corner that helps them most and is still allowed by the distance rule. */
function draft(tiles: Tile[], topo: Topology, harbors: Harbor[], players: PlayerCount): Pick[] {
  const base = topo.corners.map((c) => cornerValue(tiles, c.tiles));
  const blocked = new Array<boolean>(base.length).fill(false);
  const owned: number[][] = Array.from({ length: players }, () => []);
  const picks: Pick[] = [];

  for (const player of draftOrder(players)) {
    const mine = owned[player];
    const harborsBefore = harborValue(tiles, topo, harbors, mine);
    let best = -1;
    let bestValue = 0;
    for (let i = 0; i < base.length; i++) {
      if (blocked[i] || base[i] <= 0) continue;
      const value = base[i] + harborValue(tiles, topo, harbors, [...mine, i]) - harborsBefore;
      if (value > bestValue) {
        best = i;
        bestValue = value;
      }
    }
    if (best < 0) break;
    blocked[best] = true;
    for (const n of topo.corners[best].neighbours) blocked[n] = true;
    mine.push(best);
    picks.push({ corner: best, player, value: bestValue });
  }
  return picks;
}

export function bestStartSpots(tiles: Tile[], harbors: Harbor[], playerCount: PlayerCount) {
  const topo = topologyOf(tiles);
  return draft(tiles, topo, harbors, playerCount).map((p, idx) => {
    const { id, x, y, harbor } = topo.corners[p.corner];
    return {
      id,
      x,
      y,
      rank: idx + 1,
      player: p.player,
      harbor: harbor === null ? null : harbors[harbor],
      score: Math.round(p.value * 100) / 100,
    };
  });
}

// ---------------------------------------------------------------------------
// Fairness score
// ---------------------------------------------------------------------------

/** Resource strength = sum of pips across all tiles of that resource. */
export function resourceStrength(tiles: Tile[]): Record<Resource, number> {
  const out: Record<Resource, number> = { holz: 0, lehm: 0, schaf: 0, getreide: 0, stein: 0, wueste: 0 };
  for (const t of tiles) if (t.res) out[t.res] += pipValue(t.num);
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

function resourceEvenness(strengths: Record<Resource, number>): number {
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

/** Two equal tiles side by side are fine, every further tile in a cluster costs. */
function resourceSpread(tiles: Tile[], topo: Topology): number {
  const root = tiles.map((_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  for (const [a, b] of topo.tilePairs) {
    if (tiles[a].res && tiles[a].res === tiles[b].res) root[find(a)] = find(b);
  }
  const sizes = new Map<number, number>();
  tiles.forEach((_, i) => sizes.set(find(i), (sizes.get(find(i)) ?? 0) + 1));
  let excess = 0;
  for (const n of sizes.values()) excess += Math.max(0, n - 2);
  return clamp01(1 - excess / 4);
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
  strengths: Record<Resource, number>;
};

function rate(tiles: Tile[], topo: Topology, harbors: Harbor[], players: PlayerCount) {
  const start = clamp01(1 - startGap(draft(tiles, topo, harbors, players), players) / MAX_START_GAP);
  const resources = resourceEvenness(resourceStrength(tiles));
  const numbers = numberSpread(tiles, topo);
  const spread = resourceSpread(tiles, topo);
  const total =
    WEIGHTS.start * start + WEIGHTS.resources * resources + WEIGHTS.numbers * numbers + WEIGHTS.spread * spread;
  return { total, start, resources, numbers, spread };
}

export function isComplete(tiles: Tile[]): boolean {
  return tiles.every((t) => t.res === "wueste" || (t.res !== null && t.num !== null));
}

export function fairnessScore(tiles: Tile[], harbors: Harbor[], players: PlayerCount): Fairness {
  const strengths = resourceStrength(tiles);
  if (!isComplete(tiles)) return { score: null, parts: null, strengths };
  const r = rate(tiles, topologyOf(tiles), harbors, players);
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

/**
 * Plays every setup in which each player takes one of their three best free corners:
 * 3^8 = 6561 setups for four players, 3^6 = 729 for three. Nothing random is involved.
 */
export function setupTest(tiles: Tile[], harbors: Harbor[], players: PlayerCount): SetupTest {
  const topo = topologyOf(tiles);
  const n = topo.corners.length;
  const base = topo.corners.map((c) => cornerValue(tiles, c.tiles));
  const pips = topo.corners.map((c) => PRODUCING.reduce((sum, r) => sum + pipsOf(tiles, c.tiles, r), 0));
  const order = draftOrder(players);
  const blocked = new Array<number>(n).fill(0);
  const owned: number[][] = Array.from({ length: players }, () => []);
  const totals = new Array<number>(players).fill(0);
  let setups = 0;
  let gapSum = 0;
  let lopsided = 0;

  const play = (turn: number) => {
    if (turn === order.length) {
      const gap = Math.max(...totals) - Math.min(...totals);
      setups++;
      gapSum += gap;
      if (gap >= 5) lopsided++;
      return;
    }
    const player = order[turn];
    const mine = owned[player];
    const ownsHarbor = mine.some((c) => topo.corners[c].harbor !== null);
    const before = ownsHarbor ? harborValue(tiles, topo, harbors, mine) : 0;
    const top: number[] = [];
    const topValues: number[] = [];
    for (let i = 0; i < n; i++) {
      if (blocked[i] || base[i] <= 0) continue;
      const value =
        ownsHarbor || topo.corners[i].harbor !== null
          ? base[i] + harborValue(tiles, topo, harbors, [...mine, i]) - before
          : base[i];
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
    for (const c of top) {
      const around = topo.corners[c].neighbours;
      blocked[c]++;
      for (const a of around) blocked[a]++;
      mine.push(c);
      totals[player] += pips[c];
      play(turn + 1);
      totals[player] -= pips[c];
      mine.pop();
      for (const a of around) blocked[a]--;
      blocked[c]--;
    }
  };
  play(0);
  return { setups, averageGap: gapSum / setups, lopsided: lopsided / setups };
}

// ---------------------------------------------------------------------------
// Generating boards
// ---------------------------------------------------------------------------

export function randomizeBoard(tiles: Tile[], rng = Math.random): Tile[] {
  const resPool: Resource[] = [];
  for (const r of Object.keys(RESOURCE_COUNTS) as Resource[]) {
    for (let i = 0; i < RESOURCE_COUNTS[r]; i++) resPool.push(r);
  }
  shuffle(resPool, rng);

  const numPool: number[] = [];
  for (const [k, cnt] of Object.entries(NUMBER_COUNTS)) {
    for (let i = 0; i < cnt; i++) numPool.push(Number(k));
  }
  shuffle(numPool, rng);

  let ptr = 0;
  return tiles.map((t, i) => {
    const res = resPool[i] ?? null;
    return { ...t, res, num: res === "wueste" ? null : (numPool[ptr++] ?? null) };
  });
}

export function shuffleHarbors(harbors: Harbor[], rng = Math.random): Harbor[] {
  const next = [...harbors];
  shuffle(next, rng);
  return next;
}

function shuffle<T>(arr: T[], rng: () => number) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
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
  tiles: Tile[],
  harbors: Harbor[],
  players: PlayerCount,
  target = TARGET_SCORE,
  rng = Math.random
): Tile[] {
  const topo = topologyOf(tiles);
  let best: Tile[] = tiles;
  let bestTotal = -1;

  for (let s = 0; s < MAX_STARTS; s++) {
    const cur = randomizeBoard(tiles, rng);
    let total = rate(cur, topo, harbors, players).total;

    for (let step = 0; step <= STEPS_PER_START; step++) {
      if (total > bestTotal) {
        best = cur.map((t) => ({ ...t }));
        bestTotal = total;
        if (bestTotal >= target) return best;
      }

      const a = cur[Math.floor(rng() * cur.length)];
      const b = cur[Math.floor(rng() * cur.length)];
      const desert = a.res === "wueste" || b.res === "wueste";
      const mode = rng();
      // The desert has no number, so it only ever moves as a whole tile.
      const swapRes = desert || mode < 0.5;
      const swapNum = desert || mode >= 0.5;
      const swap = () => {
        if (swapRes) [a.res, b.res] = [b.res, a.res];
        if (swapNum) [a.num, b.num] = [b.num, a.num];
      };

      swap();
      const next = rate(cur, topo, harbors, players).total;
      const temperature = 3 * (1 - step / STEPS_PER_START) + 0.01;
      if (next >= total || rng() < Math.exp((next - total) / temperature)) total = next;
      else swap();
    }
  }
  return best;
}

export function makeDefaultTiles(): Tile[] {
  const tiles: Tile[] = [];
  const R = 2;
  for (let q = -R; q <= R; q++) {
    for (let r = -R; r <= R; r++) {
      if (Math.abs(q + r) <= R) tiles.push({ q, r, res: null, num: null });
    }
  }
  tiles.sort((a, b) => (a.r !== b.r ? a.r - b.r : a.q - b.q));
  return tiles;
}
