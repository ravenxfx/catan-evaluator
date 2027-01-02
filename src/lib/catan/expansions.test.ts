import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeBoard, encodeBoard, piecesLeft } from "./board.ts";
import { cornerKey, isBarren, layoutFor, newWorld, SCENARIO_IDS } from "./layouts.ts";
import type { Layout } from "./layouts.ts";
import { seeded } from "./random.ts";
import { bestStartSpots, emptyTiles, fairnessScore, findFairBoard, randomizeBoard, shuffleHarbors } from "./scoring.ts";
import type { PlayerCount, Tile } from "./types.ts";

const COUNTS: PlayerCount[] = [3, 4, 5, 6];
const ALL = SCENARIO_IDS.flatMap((id) => COUNTS.map((players) => ({ id, players, layout: layoutFor(id, players) })));
const LAYOUTS = [...new Set(ALL.map((x) => x.layout))];
// Edge 0 faces east, then clockwise.
const BEHIND = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];

function assertLegal(layout: Layout, tiles: Tile[], name: string) {
  const left = piecesLeft(layout, tiles);
  for (const counts of Object.values(left)) assert.ok([...counts.values()].every((n) => n === 0), name);
  layout.cells.forEach((cell, i) => {
    const { res, num } = tiles[i];
    if (cell.res !== null) assert.equal(res, cell.res, name);
    if (cell.num !== null) assert.equal(num, cell.num, name);
    if (cell.area === 0) return;
    assert.equal(num === null, isBarren(res), name);
    if (res === "gold") assert.ok(num !== 6 && num !== 8, name);
    if (res === "see" || res === "see2") assert.ok(cell.marked, name);
    if (layout.rule === "noLowWoodSheep" && (res === "holz" || res === "schaf")) assert.ok(![2, 3, 11, 12].includes(num!), name);
    if (layout.rule === "markedWeak" && cell.marked) assert.ok(![5, 6, 8, 9].includes(num!), name);
    if (layout.rule === "markedNoRed" && cell.marked) assert.ok(num !== 6 && num !== 8, name);
  });
}

// Sea, gold, hills, forests, pastures, fields, mountains, deserts, then discs 2-12, from the tables in the rulebooks.
const TABLES: Record<string, [string, string]> = {
  "new-shores-3": ["13 2 4 3 5 4 4 0", "1 2 3 3 2 3 2 3 2 1"],
  "new-shores-4": ["14 2 5 5 5 5 5 1", "2 3 3 3 3 3 3 3 3 1"],
  "new-shores-6": ["16 3 7 7 7 7 7 2", "3 4 4 4 4 4 4 4 4 3"],
  "islands-3": ["15 0 4 4 4 4 4 0", "1 2 2 3 2 2 3 2 2 1"],
  "islands-4": ["12 0 4 5 5 5 4 0", "1 2 3 3 2 2 3 3 3 1"],
  "islands-6": ["24 0 6 7 7 6 6 0", "2 3 4 4 4 3 4 4 2 2"],
  "fog-3": ["16 0 2 4 4 2 2 0", "0 1 1 2 2 2 2 1 2 1"],
  "fog-4": ["13 0 3 4 4 3 3 0", "1 2 2 2 2 2 2 2 1 1"],
  "fog-6": ["14 0 5 5 5 5 4 0", "1 2 3 2 3 3 3 3 2 2"],
  "desert-3": ["10 2 3 5 4 4 4 3", "1 2 3 3 3 3 3 2 1 1"],
  "desert-4": ["12 2 5 5 5 5 5 3", "1 3 3 3 3 3 3 3 3 2"],
  "desert-6": ["20 3 7 7 7 7 7 5", "3 4 4 4 4 4 4 4 4 3"],
  tribe: ["19 2 5 5 5 5 5 3", "1 2 2 2 2 2 2 2 2 1"],
  "tribe-6": ["22 3 7 7 7 7 6 4", "1 4 4 4 3 3 3 3 3 1"],
  wonders: ["19 2 5 5 5 5 5 3", "2 3 3 3 3 3 3 3 3 1"],
  "wonders-6": ["24 3 6 7 7 6 6 4", "2 3 4 4 4 4 4 4 4 2"],
  "new-world-4": ["19 0 4 5 5 5 4 0", "1 3 3 3 2 2 3 3 2 1"],
  "new-world-6": ["21 4 7 7 7 7 7 3", "2 3 4 5 5 5 5 4 4 2"],
};

test("Seafarers maps use exactly the pieces from the rulebook", () => {
  for (const [id, [terrain, discs]] of Object.entries(TABLES)) {
    const layout = LAYOUTS.find((l) => l.id === id)!;
    const tiles = randomizeBoard(layout, seeded(1));
    const order = ["meer", "gold", "lehm", "holz", "schaf", "getreide", "stein", "wueste"];
    assert.equal(order.map((res) => tiles.filter((t) => t.res === res).length).join(" "), terrain, id);
    assert.equal([2, 3, 4, 5, 6, 8, 9, 10, 11, 12].map((n) => tiles.filter((t) => t.num === n).length).join(" "), discs, id);
  }
});

test("harbors sit on the coast and never share a corner", () => {
  const worlds = [1, 2, 3, 4, 5].flatMap((n) => [newWorld(4, seeded(n)), newWorld(6, seeded(n))]);
  for (const layout of [...LAYOUTS, ...worlds]) {
    const isLand = (q: number, r: number) =>
      layout.cells.some((c) => c.q === q && c.r === r && !["meer", "nebel", "fisch"].includes(c.res ?? ""));
    const corners = new Set<string>();
    for (const { cell, edge } of layout.harborSpots) {
      const { q, r } = layout.cells[cell];
      assert.ok(isLand(q, r), layout.id);
      assert.ok(!isLand(q + BEHIND[edge][0], r + BEHIND[edge][1]), layout.id);
      corners.add(cornerKey(q, r, edge)).add(cornerKey(q, r, (edge + 1) % 6));
    }
    assert.equal(corners.size, 2 * layout.harbors.length, layout.id);
    assert.equal(layout.harborSpots.length, layout.harbors.length, layout.id);
  }
});

test("fishing grounds lie in bays with three corners and no harbor", () => {
  for (const id of ["fishing", "fishing-6"]) {
    const layout = LAYOUTS.find((l) => l.id === id)!;
    const isLand = (q: number, r: number) => layout.cells.some((c) => c.q === q && c.r === r && c.res === null);
    const fish = layout.cells.filter((c) => c.res === "fisch");
    assert.equal(fish.length, layout.numbers[3].length);
    for (const c of fish) {
      const land = BEHIND.filter(([dq, dr]) => isLand(c.q + dq, c.r + dr));
      assert.equal(land.length, 2);
      for (const { cell, edge } of layout.harborSpots) {
        const h = layout.cells[cell];
        assert.ok(h.q + BEHIND[edge][0] !== c.q || h.r + BEHIND[edge][1] !== c.r);
      }
    }
  }
});

test("random and fair boards follow the rules of every scenario", () => {
  const rng = seeded(11);
  for (const { id, players, layout } of ALL) {
    const name = `${id} ${players}`;
    for (let i = 0; i < 10; i++) assertLegal(layout, randomizeBoard(layout, rng), name);
    const harbors = layout.harborsRandom ? shuffleHarbors(layout.harbors, rng) : layout.harbors;
    const fair = findFairBoard(layout, harbors, players, 90, rng);
    assertLegal(layout, fair, name);
    // Where the rulebook fixes the numbers there is less to balance.
    const fixed = id === "barbarians" || id === "explorers";
    assert.ok(fairnessScore(layout, fair, harbors, players).score! >= (fixed ? 75 : 90), name);
  }
});

test("starting spots obey the distance rule and the scenario", () => {
  const rng = seeded(12);
  for (const { id, players, layout } of ALL) {
    const spots = bestStartSpots(layout, randomizeBoard(layout, rng), layout.harbors, players);
    assert.equal(spots.length, players * layout.rounds, `${id} ${players}`);
    for (const a of spots) for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 60, id);
    const open = new Set(layout.cells.flatMap((c) => (c.start ? [0, 1, 2, 3, 4, 5].map((i) => cornerKey(c.q, c.r, i)) : [])));
    for (const s of spots) assert.ok(open.has(s.id), id);
    const shut = new Set(layout.closed.map(([cell, k]) => cornerKey(layout.cells[cell].q, layout.cells[cell].r, k)));
    for (const s of spots) assert.ok(!shut.has(s.id), id);
    const ports = new Set(layout.ports.map(([cell, k]) => cornerKey(layout.cells[cell].q, layout.cells[cell].r, k)));
    if (ports.size) for (const s of spots.slice(0, players)) assert.ok(ports.has(s.id), id);
    assert.deepEqual(spots.map((s) => s.city), spots.map((_, i) => layout.city && i >= players), id);
  }
});

test("a city counts double", () => {
  const settlement = layoutFor("base", 3);
  const city = layoutFor("cities", 3);
  const tiles = randomizeBoard(settlement, seeded(13));
  const none = settlement.harbors.map(() => "holz" as const);
  const noWood = tiles.map((t) => (t.res === "holz" ? { ...t, num: null } : t));
  const a = bestStartSpots(settlement, noWood, none, 3);
  const b = bestStartSpots(city, noWood, none, 3);
  a.forEach((spot, i) => assert.ok(Math.abs(b[i].score - spot.score * (i >= 3 ? 2 : 1)) < 0.011));
});

test("board codes survive the round trip in every scenario", () => {
  const rng = seeded(14);
  for (const layout of LAYOUTS) {
    const tiles = randomizeBoard(layout, rng);
    const harbors = shuffleHarbors(layout.harbors, rng);
    assert.deepEqual(decodeBoard(layout, encodeBoard(layout, tiles, harbors)), { tiles, harbors }, layout.id);
    const empty = emptyTiles(layout);
    assert.deepEqual(decodeBoard(layout, encodeBoard(layout, empty, layout.harbors)), { tiles: empty, harbors: layout.harbors }, layout.id);
  }
});
