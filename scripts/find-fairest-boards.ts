// Works out the fairest boards and writes src/data/fairest-boards.json.
// Run with: npm run boards   (about two minutes, starting from the boards already in the file)
import { readFileSync, writeFileSync } from "node:fs";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { seeded } from "../src/lib/catan/random.ts";
import { fairnessScore, findFairBoard, makeDefaultTiles, randomizeBoard, setupTest } from "../src/lib/catan/scoring.ts";
import { STANDARD_HARBORS } from "../src/lib/catan/types.ts";
import type { PlayerCount, Tile } from "../src/lib/catan/types.ts";

const MIN_SCORE = 97;
const CANDIDATES = 400; // per worker
const REFINED = 8; // best candidates per worker that get improved further
const REFINE_STEPS = 200;
const WORKERS_PER_COUNT = 3;
const RANDOM_BOARDS = 1000;
const LISTED = 10;
const MIN_DIFFERENT_TILES = 10;

type Found = { tiles: Tile[]; gap: number };
type Job = { players: PlayerCount; seed: number };
type Result = { players: PlayerCount; found: Found[]; tested: number; random: { gap: number; lopsided: number; score: number }[] };

const FILE = new URL("../src/data/fairest-boards.json", import.meta.url);

const empty = makeDefaultTiles();

/** Boards from the last run, measured again, so that a new run never loses a better board. */
function knownBoards(players: PlayerCount): Found[] {
  const data = JSON.parse(readFileSync(FILE, "utf8"));
  const list = data.lists.find((l: { players: number }) => l.players === players);
  return (list.boards as { tiles: [Tile["res"], Tile["num"]][] }[])
    .map((b) => empty.map((t, i) => ({ ...t, res: b.tiles[i][0], num: b.tiles[i][1] })))
    .filter((tiles) => fairnessScore(tiles, STANDARD_HARBORS, players).score! >= MIN_SCORE)
    .map((tiles) => ({ tiles, gap: setupTest(tiles, STANDARD_HARBORS, players).averageGap }));
}

function search({ players, seed }: Job): Result {
  const rng = seeded(seed);
  let tested = 0;
  const gapOf = (tiles: Tile[]) => {
    tested++;
    return setupTest(tiles, STANDARD_HARBORS, players).averageGap;
  };

  const found: Found[] = [];
  for (let i = 0; i < CANDIDATES; i++) {
    const tiles = findFairBoard(empty, STANDARD_HARBORS, players, MIN_SCORE, rng);
    if (fairnessScore(tiles, STANDARD_HARBORS, players).score! >= MIN_SCORE) found.push({ tiles, gap: gapOf(tiles) });
  }
  found.sort((a, b) => a.gap - b.gap);

  // Swap tiles or numbers and keep every change that makes the setup test more even.
  for (const f of found.slice(0, REFINED)) {
    for (let step = 0; step < REFINE_STEPS; ) {
      const next = f.tiles.map((t) => ({ ...t }));
      const a = next[Math.floor(rng() * next.length)];
      const b = next[Math.floor(rng() * next.length)];
      if (a === b) continue;
      const desert = a.res === "wueste" || b.res === "wueste";
      const both = rng();
      if (desert || both < 0.6) [a.res, b.res] = [b.res, a.res];
      if (desert || both > 0.4) [a.num, b.num] = [b.num, a.num];
      if (fairnessScore(next, STANDARD_HARBORS, players).score! < MIN_SCORE) {
        step += 0.02; // cheap check, hardly counts
        continue;
      }
      step++;
      const gap = gapOf(next);
      if (gap < f.gap) {
        f.tiles = next;
        f.gap = gap;
      }
    }
  }

  const random = Array.from({ length: Math.ceil(RANDOM_BOARDS / WORKERS_PER_COUNT) }, () => {
    const tiles = randomizeBoard(empty, rng);
    const t = setupTest(tiles, STANDARD_HARBORS, players);
    return { gap: t.averageGap, lopsided: t.lopsided, score: fairnessScore(tiles, STANDARD_HARBORS, players).score! };
  });
  found.sort((a, b) => a.gap - b.gap);
  return { players, found: found.slice(0, 60), tested, random };
}

function differentTiles(a: Tile[], b: Tile[]) {
  return a.filter((t, i) => t.res !== b[i].res || t.num !== b[i].num).length;
}

const round = (v: number, digits = 2) => Number(v.toFixed(digits));
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

async function main() {
  const jobs: Job[] = ([4, 3] as PlayerCount[]).flatMap((players) =>
    Array.from({ length: WORKERS_PER_COUNT }, (_, i) => ({ players, seed: players * 1000 + i }))
  );
  const results = await Promise.all(
    jobs.map(
      (job) =>
        new Promise<Result>((resolve, reject) => {
          const w = new Worker(new URL(import.meta.url), { workerData: job });
          w.once("message", resolve);
          w.once("error", reject);
        })
    )
  );

  const lists = ([4, 3] as PlayerCount[]).map((players) => {
    const mine = results.filter((r) => r.players === players);
    const known = knownBoards(players);
    const all = [...known, ...mine.flatMap((r) => r.found)].sort((a, b) => a.gap - b.gap);
    const picked: Found[] = [];
    for (const f of all) {
      if (picked.length === LISTED) break;
      if (picked.every((p) => differentTiles(p.tiles, f.tiles) >= MIN_DIFFERENT_TILES)) picked.push(f);
    }
    const random = mine.flatMap((r) => r.random);
    return {
      players,
      tested: mine.reduce((sum, r) => sum + r.tested, known.length),
      random: {
        boards: random.length,
        score: Math.round(mean(random.map((r) => r.score))),
        averageGap: round(mean(random.map((r) => r.gap))),
        lopsided: round(mean(random.map((r) => r.lopsided)), 3),
      },
      boards: picked.map(({ tiles }) => {
        const t = setupTest(tiles, STANDARD_HARBORS, players);
        return {
          score: fairnessScore(tiles, STANDARD_HARBORS, players).score!,
          averageGap: round(t.averageGap),
          lopsided: round(t.lopsided, 3),
          tiles: tiles.map((x) => [x.res, x.num]),
        };
      }),
    };
  });

  writeFileSync(FILE, JSON.stringify({ minScore: MIN_SCORE, lists }) + "\n");
  for (const l of lists) {
    console.log(`${l.players} players, ${l.tested} boards tested, random:`, l.random);
    for (const b of l.boards) console.log(" ", b.score, b.averageGap, b.lopsided);
  }
}

if (isMainThread) await main();
else parentPort!.postMessage(search(workerData as Job));
