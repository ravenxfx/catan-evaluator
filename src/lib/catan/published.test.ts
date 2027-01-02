import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { piecesLeft } from "./board.ts";
import { layoutFor } from "./layouts.ts";
import { emptyTiles, fairnessScore, SAMPLED_SETUPS, setupTest } from "./scoring.ts";

const data = JSON.parse(readFileSync(new URL("../../data/fairest-boards.json", import.meta.url), "utf8"));

test("all rankings are there", () => {
  const names = data.lists.map((l: { scenario: string; players: number }) => `${l.scenario} ${l.players}`);
  assert.deepEqual(names, ["base 4", "base 3", "base 6", "base 5", "cities 4", "cities 3"]);
});

for (const list of data.lists) {
  test(`published boards are legal and their numbers are current: ${list.scenario} ${list.players}`, () => {
    const layout = layoutFor(list.scenario, list.players);
    assert.equal(list.boards.length, 10);
    let last = 0;
    for (const b of list.boards) {
      const tiles = emptyTiles(layout).map((t, i) => ({ ...t, res: b.tiles[i][0], num: b.tiles[i][1] }));
      const { terrain, numbers } = piecesLeft(layout, tiles);
      assert.ok([...terrain.values(), ...numbers.values()].every((n) => n === 0));
      const red = tiles.filter((t) => t.num === 6 || t.num === 8);
      for (const x of red)
        for (const y of red) {
          const dq = x.q - y.q;
          const dr = x.r - y.r;
          assert.notEqual(Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)), 1);
        }
      assert.equal(fairnessScore(layout, tiles, layout.harbors, list.players).score, b.score);
      assert.ok(b.score >= data.minScore);
      const result = setupTest(layout, tiles, layout.harbors, list.players);
      assert.equal(result.setups, list.players > 4 ? SAMPLED_SETUPS : 3 ** (2 * list.players));
      assert.equal(Number(result.averageGap.toFixed(2)), b.averageGap);
      assert.equal(Number(result.lopsided.toFixed(3)), b.lopsided);
      assert.ok(b.averageGap >= last);
      last = b.averageGap;
    }
  });
}
