import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { decodeBoard, encodeBoard } from "./board.ts";
import { seeded } from "./random.ts";
import {
  bestStartSpots,
  fairnessScore,
  findFairBoard,
  makeDefaultTiles,
  randomizeBoard,
  setupTest,
  shuffleHarbors,
  TARGET_SCORE,
} from "./scoring.ts";
import { HARBOR_SPOTS, NUMBER_COUNTS, RESOURCE_COUNTS, STANDARD_HARBORS as H } from "./types.ts";
import type { Harbor, PlayerCount, Tile } from "./types.ts";

const empty = makeDefaultTiles();
const PLAYERS: PlayerCount[] = [3, 4];

function assertLegalBoard(tiles: Tile[]) {
  const res: Record<string, number> = {};
  const num: Record<string, number> = {};
  for (const t of tiles) {
    res[t.res!] = (res[t.res!] ?? 0) + 1;
    if (t.res === "wueste") assert.equal(t.num, null);
    else num[t.num!] = (num[t.num!] ?? 0) + 1;
  }
  assert.deepEqual(res, { ...RESOURCE_COUNTS });
  assert.deepEqual(num, { ...NUMBER_COUNTS });
}

function redNeighbours(tiles: Tile[]) {
  const red = tiles.filter((t) => t.num === 6 || t.num === 8);
  return red.some((a) =>
    red.some((b) => {
      const dq = a.q - b.q;
      const dr = a.r - b.r;
      return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) === 1;
    })
  );
}

test("starting spots obey the distance rule", () => {
  const rng = seeded(1);
  for (let i = 0; i < 300; i++) {
    const board = randomizeBoard(empty, rng);
    for (const players of PLAYERS) {
      const spots = bestStartSpots(board, shuffleHarbors(H, rng), players);
      assert.equal(spots.length, players * 2);
      for (const a of spots)
        for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 60);
    }
  }
});

test("setup goes round and back", () => {
  const spots = bestStartSpots(randomizeBoard(empty, seeded(2)), H, 4);
  assert.deepEqual(spots.map((s) => s.player), [0, 1, 2, 3, 3, 2, 1, 0]);
});

test("search always reaches the target with a legal board", () => {
  const rng = seeded(3);
  const seen = new Set<string>();
  for (let i = 0; i < 100; i++) {
    for (const players of PLAYERS) {
      const harbors = shuffleHarbors(H, rng);
      const board = findFairBoard(empty, harbors, players, TARGET_SCORE, rng);
      assertLegalBoard(board);
      assert.ok(fairnessScore(board, harbors, players).score! >= TARGET_SCORE);
      assert.equal(redNeighbours(board), false);
      seen.add(JSON.stringify(board));
    }
  }
  assert.equal(seen.size, 200);
});

test("search leaves the given board alone", () => {
  const board = randomizeBoard(empty, seeded(4));
  const before = JSON.stringify(board);
  findFairBoard(board, H, 4, TARGET_SCORE, seeded(5));
  assert.equal(JSON.stringify(board), before);
});

test("unfinished boards get no score", () => {
  assert.equal(fairnessScore(empty, H, 4).score, null);
  const board = randomizeBoard(empty, seeded(6));
  assert.notEqual(fairnessScore(board, H, 4).score, null);
  board.find((t) => t.num !== null)!.num = null;
  assert.equal(fairnessScore(board, H, 4).score, null);
  assert.deepEqual(bestStartSpots(empty, H, 4), []);
});

test("harbors sit on the coast and never share a corner", () => {
  const has = (q: number, r: number) => empty.some((t) => t.q === q && t.r === r);
  // Neighbouring tile behind each edge, edge 0 facing east, then clockwise.
  const behind = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const corners = new Set<string>();
  for (const { q, r, edge } of HARBOR_SPOTS) {
    assert.ok(has(q, r));
    assert.ok(!has(q + behind[edge][0], r + behind[edge][1]));
    for (const i of [edge, edge + 1]) {
      const angle = (Math.PI / 180) * (60 * i - 30);
      const x = Math.sqrt(3) * (q + r / 2) + Math.cos(angle);
      const y = 1.5 * r + Math.sin(angle);
      corners.add(`${x.toFixed(2)},${y.toFixed(2)}`.replaceAll("-0.00", "0.00"));
    }
  }
  assert.equal(corners.size, 18);
  assert.deepEqual([...H].sort(), ["any", "any", "any", "any", "getreide", "holz", "lehm", "schaf", "stein"]);
});

test("a 2:1 harbor counts only for its own resource", () => {
  // One producing tile, at the harbor in the top left.
  const board = empty.map((t) => (t.q === 0 && t.r === -2 ? { ...t, res: "stein" as const, num: 6 } : t));
  const first = (harbor: Harbor) => bestStartSpots(board, [harbor, ...H.slice(1)], 4)[0];
  const base = first("holz").score;
  assert.ok(Math.abs(first("any").score - base - 1.5) < 0.011);
  assert.ok(Math.abs(first("stein").score - base - 2.5) < 0.011);
  assert.equal(first("stein").harbor, "stein");
});

test("board codes survive the round trip", () => {
  const rng = seeded(7);
  for (let i = 0; i < 100; i++) {
    const board = randomizeBoard(empty, rng);
    const harbors = shuffleHarbors(H, rng);
    assert.deepEqual(decodeBoard(encodeBoard(board, harbors)), { tiles: board, harbors });
  }
  assert.deepEqual(decodeBoard(encodeBoard(empty, H)), { tiles: empty, harbors: H });
  const good = encodeBoard(randomizeBoard(empty, rng), H);
  for (const bad of [null, "", "x", good.slice(2), good + "a", good.replace(/\d+/, "7"), good.replace("~a", "~w")]) {
    assert.equal(decodeBoard(bad), null, String(bad));
  }
});

test("published boards are legal and their numbers are current", () => {
  const data = JSON.parse(readFileSync(new URL("../../data/fairest-boards.json", import.meta.url), "utf8"));
  assert.deepEqual(data.lists.map((l: { players: number }) => l.players), [4, 3]);
  for (const list of data.lists) {
    assert.equal(list.boards.length, 10);
    let last = 0;
    for (const b of list.boards) {
      const tiles: Tile[] = empty.map((t, i) => ({ ...t, res: b.tiles[i][0], num: b.tiles[i][1] }));
      assertLegalBoard(tiles);
      assert.equal(redNeighbours(tiles), false);
      assert.equal(fairnessScore(tiles, H, list.players).score, b.score);
      assert.ok(b.score >= data.minScore);
      const result = setupTest(tiles, H, list.players);
      assert.equal(result.setups, 3 ** (2 * list.players));
      assert.equal(Number(result.averageGap.toFixed(2)), b.averageGap);
      assert.equal(Number(result.lopsided.toFixed(3)), b.lopsided);
      assert.ok(b.averageGap >= last);
      last = b.averageGap;
    }
  }
});
