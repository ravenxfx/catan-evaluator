import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeBoard, encodeBoard } from "./board.ts";
import { seeded } from "./random.ts";
import {
  bestStartSpots,
  fairnessScore,
  findFairBoard,
  emptyTiles,
  randomizeBoard,
  shuffleHarbors,
  TARGET_SCORE,
} from "./scoring.ts";
import { BASE, layoutFor } from "./layouts.ts";
import type { Harbor, PlayerCount, Tile } from "./types.ts";

const H = BASE.harbors;
const empty = emptyTiles(BASE);
const at = (q: number, r: number) => BASE.cells.findIndex((c) => c.q === q && c.r === r);
const PLAYERS: PlayerCount[] = [3, 4];

function assertLegalBoard(tiles: Tile[]) {
  const res: Record<string, number> = {};
  const num: Record<string, number> = {};
  for (const t of tiles) {
    res[t.res!] = (res[t.res!] ?? 0) + 1;
    if (t.res === "wueste") assert.equal(t.num, null);
    else num[t.num!] = (num[t.num!] ?? 0) + 1;
  }
  assert.deepEqual(res, { holz: 4, schaf: 4, getreide: 4, lehm: 3, stein: 3, wueste: 1 });
  assert.deepEqual(num, { 2: 1, 3: 2, 4: 2, 5: 2, 6: 2, 8: 2, 9: 2, 10: 2, 11: 2, 12: 1 });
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
    const board = randomizeBoard(BASE, rng);
    for (const players of PLAYERS) {
      const spots = bestStartSpots(BASE, board, shuffleHarbors(H, rng), players);
      assert.equal(spots.length, players * 2);
      for (const a of spots)
        for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 60);
    }
  }
});

test("setup goes round and back", () => {
  const spots = bestStartSpots(BASE, randomizeBoard(BASE, seeded(2)), H, 4);
  assert.deepEqual(spots.map((s) => s.player), [0, 1, 2, 3, 3, 2, 1, 0]);
});

test("search always reaches the target with a legal board", () => {
  const rng = seeded(3);
  const seen = new Set<string>();
  for (let i = 0; i < 100; i++) {
    for (const players of PLAYERS) {
      const harbors = shuffleHarbors(H, rng);
      const board = findFairBoard(BASE, harbors, players, TARGET_SCORE, rng);
      assertLegalBoard(board);
      assert.ok(fairnessScore(BASE, board, harbors, players).score! >= TARGET_SCORE);
      assert.equal(redNeighbours(board), false);
      seen.add(JSON.stringify(board));
    }
  }
  assert.equal(seen.size, 200);
});

test("unfinished boards get no score", () => {
  assert.equal(fairnessScore(BASE, empty, H, 4).score, null);
  const board = randomizeBoard(BASE, seeded(6));
  assert.notEqual(fairnessScore(BASE, board, H, 4).score, null);
  board.find((t) => t.num !== null)!.num = null;
  assert.equal(fairnessScore(BASE, board, H, 4).score, null);
  assert.deepEqual(bestStartSpots(BASE, empty, H, 4), []);
});

test("harbors lie as in the standard setup of the rulebook", () => {
  const clockwise = BASE.harborSpots.map(({ cell, edge }, i) => [BASE.cells[cell].q, BASE.cells[cell].r, edge, H[i]]);
  assert.deepEqual(clockwise, [
    [0, -2, 4, "any"], [1, -2, 5, "getreide"], [2, -1, 5, "stein"], [2, 0, 0, "any"], [1, 1, 1, "schaf"],
    [-1, 2, 1, "any"], [-2, 2, 2, "any"], [-2, 1, 3, "lehm"], [-1, -1, 3, "holz"],
  ]);
});

test("a 2:1 harbor counts only for its own resource", () => {
  // One producing tile, at the harbor in the top left.
  const board = empty.map((t, i) => (i === at(0, -2) ? { ...t, res: "stein" as const, num: 6 } : t));
  const first = (harbor: Harbor) => bestStartSpots(BASE, board, [harbor, ...H.slice(1)], 4)[0];
  const base = first("holz").score;
  assert.ok(Math.abs(first("any").score - base - 1.5) < 0.011);
  assert.ok(Math.abs(first("stein").score - base - 2.5) < 0.011);
  assert.equal(first("stein").harbor, "stein");
});

test("board codes survive the round trip", () => {
  const rng = seeded(7);
  for (let i = 0; i < 100; i++) {
    const board = randomizeBoard(BASE, rng);
    const harbors = shuffleHarbors(H, rng);
    assert.deepEqual(decodeBoard(BASE, encodeBoard(BASE, board, harbors)), { tiles: board, harbors });
  }
  assert.deepEqual(decodeBoard(BASE, encodeBoard(BASE, empty, H)), { tiles: empty, harbors: H });
  const good = encodeBoard(BASE, randomizeBoard(BASE, rng), H);
  for (const bad of [null, "", "x", good.slice(2), good + "a", good.replace(/\d+/, "7"), good.replace("~a", "~w")]) {
    assert.equal(decodeBoard(BASE, bad), null, String(bad));
  }
});

test("links from before the expansions still work", () => {
  const code = "o10-s2-w9-g12-b6-s4-b10-g9-w11-d-w3-o8-w8-o3-g4-s5-b5-g6-s11~agoabaasw";
  const board = decodeBoard(layoutFor("base", 4), code);
  assert.ok(board);
  assert.equal(board.tiles[9].res, "wueste");
  assert.deepEqual(board.harbors, ["any", "getreide", "stein", "any", "lehm", "any", "any", "schaf", "holz"]);
});
