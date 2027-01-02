// Works out the fairest boards and writes src/data/fairest-boards.json.
// Run with: npm run boards   (about 15 minutes, starting from the boards already in the file)
// One list only: npm run boards -- cities 4
import { readFileSync, writeFileSync } from "node:fs";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { seeded } from "../src/lib/catan/random.ts";
import { layoutFor } from "../src/lib/catan/layouts.ts";
import type { ScenarioId } from "../src/lib/catan/layouts.ts";
import { emptyTiles, fairnessScore, findFairBoard, randomChange, randomizeBoard, setupTest } from "../src/lib/catan/scoring.ts";
import type { PlayerCount, Terrain, Tile } from "../src/lib/catan/types.ts";

const MIN_SCORE = 97;
/** One setup test takes about ten times as long with five or six players. */
const effort = (players: PlayerCount) =>
  players > 4
    ? { candidates: 100, refined: 5, steps: 60, random: 300 }
    : { candidates: 400, refined: 8, steps: 200, random: 1000 };
const WORKERS_PER_LIST = 3;
const PARALLEL = 6;
const LISTED = 10;
const MIN_DIFFERENT_TILES = 10;

const LISTS: { scenario: ScenarioId; players: PlayerCount }[] = [
  { scenario: "base", players: 4 },
  { scenario: "base", players: 3 },
  { scenario: "base", players: 6 },
  { scenario: "base", players: 5 },
  { scenario: "cities", players: 4 },
  { scenario: "cities", players: 3 },
];

type Found = { tiles: Tile[]; gap: number };
type Job = { list: number; seed: number };
type Result = { list: number; found: Found[]; tested: number; random: { gap: number; lopsided: number; score: number }[] };
type Saved = { scenario: ScenarioId; players: number; boards: { tiles: [Terrain, number | null][] }[] };

const FILE = new URL("../src/data/fairest-boards.json", import.meta.url);

const readFile = (): Saved[] => JSON.parse(readFileSync(FILE, "utf8")).lists;

/** Boards from the last run, measured again, so that a new run never loses a better board. */
function knownBoards(list: number): Found[] {
  const { scenario, players } = LISTS[list];
  const layout = layoutFor(scenario, players);
  const saved = readFile().find((l) => (l.scenario ?? "base") === scenario && l.players === players);
  return (saved?.boards ?? [])
    .map((b) => emptyTiles(layout).map((t, i) => ({ ...t, res: b.tiles[i][0], num: b.tiles[i][1] })))
    .filter((tiles) => fairnessScore(layout, tiles, layout.harbors, players).score! >= MIN_SCORE)
    .map((tiles) => ({ tiles, gap: setupTest(layout, tiles, layout.harbors, players).averageGap }));
}

function search({ list, seed }: Job): Result {
  const { scenario, players } = LISTS[list];
  const layout = layoutFor(scenario, players);
  const { harbors } = layout;
  const todo = effort(players);
  const rng = seeded(seed);
  let tested = 0;
  const gapOf = (tiles: Tile[]) => {
    tested++;
    return setupTest(layout, tiles, harbors, players).averageGap;
  };
  const scoreOf = (tiles: Tile[]) => fairnessScore(layout, tiles, harbors, players).score!;

  const found: Found[] = [];
  for (let i = 0; i < todo.candidates; i++) {
    const tiles = findFairBoard(layout, harbors, players, MIN_SCORE, rng);
    if (scoreOf(tiles) >= MIN_SCORE) found.push({ tiles, gap: gapOf(tiles) });
  }
  found.sort((a, b) => a.gap - b.gap);

  // Swap tiles or numbers and keep every change that makes the setup test more even.
  for (const f of found.slice(0, todo.refined)) {
    for (let step = 0; step < todo.steps; ) {
      const next = f.tiles.map((t) => ({ ...t }));
      if (!randomChange(layout, next, rng)) continue;
      if (rng() < 0.2) randomChange(layout, next, rng);
      if (scoreOf(next) < MIN_SCORE) {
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

  const random = Array.from({ length: Math.ceil(todo.random / WORKERS_PER_LIST) }, () => {
    const tiles = randomizeBoard(layout, rng);
    const t = setupTest(layout, tiles, harbors, players);
    return { gap: t.averageGap, lopsided: t.lopsided, score: scoreOf(tiles) };
  });
  found.sort((a, b) => a.gap - b.gap);
  return { list, found: found.slice(0, 60), tested, random };
}

function differentTiles(a: Tile[], b: Tile[]) {
  return a.filter((t, i) => t.res !== b[i].res || t.num !== b[i].num).length;
}

const round = (v: number, digits = 2) => Number(v.toFixed(digits));
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

const startWorker = (job: Job) =>
  new Promise<Result>((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: job });
    w.once("message", resolve);
    w.once("error", reject);
  });

async function main() {
  const [onlyScenario, onlyPlayers] = process.argv.slice(2);
  const wanted = LISTS.flatMap((l, i) =>
    (!onlyScenario || l.scenario === onlyScenario) && (!onlyPlayers || l.players === Number(onlyPlayers)) ? [i] : []
  );
  const jobs = wanted.flatMap((list) =>
    Array.from({ length: WORKERS_PER_LIST }, (_, i): Job => ({ list, seed: list * 1000 + i }))
  );
  const results: Result[] = [];
  const next = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) results.push(await startWorker(job));
  };
  await Promise.all(Array.from({ length: PARALLEL }, next));

  const saved = readFile();
  const lists = LISTS.flatMap(({ scenario, players }, i) => {
    if (!wanted.includes(i)) return saved.filter((l) => l.scenario === scenario && l.players === players);
    const layout = layoutFor(scenario, players);
    const mine = results.filter((r) => r.list === i);
    const known = knownBoards(i);
    const all = [...known, ...mine.flatMap((r) => r.found)].sort((a, b) => a.gap - b.gap);
    const picked: Found[] = [];
    for (const f of all) {
      if (picked.length === LISTED) break;
      if (picked.every((p) => differentTiles(p.tiles, f.tiles) >= MIN_DIFFERENT_TILES)) picked.push(f);
    }
    const random = mine.flatMap((r) => r.random);
    const list = {
      scenario,
      players,
      tested: mine.reduce((sum, r) => sum + r.tested, known.length),
      random: {
        boards: random.length,
        score: Math.round(mean(random.map((r) => r.score))),
        averageGap: round(mean(random.map((r) => r.gap))),
        lopsided: round(mean(random.map((r) => r.lopsided)), 3),
      },
      boards: picked.map(({ tiles }) => {
        const t = setupTest(layout, tiles, layout.harbors, players);
        return {
          score: fairnessScore(layout, tiles, layout.harbors, players).score!,
          averageGap: round(t.averageGap),
          lopsided: round(t.lopsided, 3),
          tiles: tiles.map((x): [Terrain, number | null] => [x.res!, x.num]),
        };
      }),
    };
    console.log(`${scenario} ${players}, ${list.tested} boards tested, random:`, list.random);
    for (const b of list.boards) console.log(" ", b.score, b.averageGap, b.lopsided);
    return [list];
  });

  writeFileSync(FILE, JSON.stringify({ minScore: MIN_SCORE, lists }) + "\n");
}

if (isMainThread) await main();
else parentPort!.postMessage(search(workerData as Job));
