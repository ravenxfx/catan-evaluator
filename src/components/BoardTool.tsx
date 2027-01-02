"use client";

import React from "react";
import BoardSvg, { ResourceGlyph } from "@/components/BoardSvg";
import ScoreCard from "@/components/ScoreCard";
import { harborName, piecesLeft, RESOURCE_COLORS, RESOURCE_NAMES, tileName } from "@/lib/catan/board";
import { FamilyId, isBarren, layoutFor, newWorld, ScenarioId, SCENARIOS } from "@/lib/catan/layouts";
import { isRed, numberLabel } from "@/lib/catan/pips";
import { FAMILY_NAMES, scenarioName, scenarioNote } from "@/lib/catan/scenarios";
import {
  bestStartSpots,
  emptyTiles,
  fairnessScore,
  findFairBoard,
  randomizeBoard,
  shuffleHarbors,
} from "@/lib/catan/scoring";
import type { Harbor, PlayerCount, Terrain, Tile } from "@/lib/catan/types";
import type { Lang } from "@/lib/i18n";

const HARBOR_TYPES: Harbor[] = ["any", "holz", "lehm", "schaf", "getreide", "stein"];
const PLAYER_COUNTS: PlayerCount[] = [3, 4, 5, 6];

const TEXT = {
  en: {
    players: "Players",
    game: "Game",
    scenario: "Scenario",
    city: "Squares are cities, circles are settlements.",
    harbors: "Harbors",
    standard: "Standard",
    shuffled: "Shuffled",
    showSpots: "Show best starting spots",
    place: "What to place",
    left: (n: number) => `${n} left`,
    erase: "Erase",
    fill: "Fill randomly",
    clear: "Clear board",
    fair: "Generate a fair board",
    random: "Purely random board",
    board: "Catan board",
    harborType: "Harbor type",
    harborHint: "It swaps places with the harbor that has this type now.",
    numberFor: (tile: string) => `Number for ${tile.toLowerCase()}`,
    help: "Choose a resource, then tap a tile to place it and pick its number here. Tap a harbor to change it.",
  },
  de: {
    players: "Spieler",
    game: "Spiel",
    scenario: "Szenario",
    city: "Quadrate sind Städte, Kreise sind Siedlungen.",
    harbors: "Häfen",
    standard: "Standard",
    shuffled: "Gemischt",
    showSpots: "Beste Startplätze zeigen",
    place: "Was gesetzt wird",
    left: (n: number) => `noch ${n}`,
    erase: "Löschen",
    fill: "Zufällig füllen",
    clear: "Brett leeren",
    fair: "Faires Brett erzeugen",
    random: "Rein zufälliges Brett",
    board: "Catan-Brett",
    harborType: "Hafentyp",
    harborHint: "Er tauscht den Platz mit dem Hafen, der diesen Typ gerade hat.",
    numberFor: (tile: string) => `Zahl für ${tile}`,
    help: "Wähl einen Rohstoff und tipp auf ein Feld. Die Zahl dazu wählst du dann hier. Häfen änderst du, indem du sie antippst.",
  },
};

function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; text: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3" role="group" aria-label={label}>
      <span className="font-semibold">{label}</span>
      <div className="flex rounded-lg border border-seadeep/40 bg-white p-0.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`min-w-11 rounded-md px-3 py-1.5 font-semibold ${
              o.value === value ? "bg-seadeep text-white" : "text-ink hover:bg-foam"
            }`}
          >
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

export type StartBoard = { scenario: ScenarioId; players: PlayerCount; tiles: Tile[]; harbors: Harbor[] };

export default function BoardTool({
  lang,
  mode,
  scenarios,
  initial,
}: {
  lang: Lang;
  mode: "generate" | "check";
  /** What can be chosen, the first one is shown first. */
  scenarios: ScenarioId[];
  initial?: StartBoard;
}) {
  const t = TEXT[lang];
  const checking = mode === "check";
  const [board, setBoard] = React.useState(() => {
    const scenario = initial?.scenario ?? scenarios[0];
    const players = initial?.players ?? 4;
    const layout = layoutFor(scenario, players);
    return {
      scenario,
      players,
      layout,
      tiles: initial?.tiles ?? emptyTiles(layout),
      harbors: initial?.harbors ?? layout.harbors,
    };
  });
  const { scenario, players, layout, tiles, harbors } = board;
  const [mixHarbors, setMixHarbors] = React.useState(false);
  const [showSpots, setShowSpots] = React.useState(!checking);
  const [brush, setBrush] = React.useState<Terrain | "erase">("holz");
  const [selected, setSelected] = React.useState<number | null>(null);
  const [selectedHarbor, setSelectedHarbor] = React.useState<number | null>(null);

  const fairness = React.useMemo(() => fairnessScore(layout, tiles, harbors, players), [layout, tiles, harbors, players]);
  const spots = React.useMemo(() => bestStartSpots(layout, tiles, harbors, players), [layout, tiles, harbors, players]);
  const left = React.useMemo(() => piecesLeft(layout, tiles), [layout, tiles]);

  const cell = selected === null ? null : layout.cells[selected];
  const tile = selected === null ? null : tiles[selected];
  const discs = cell?.area === 3 ? left.fish : left.numbers;
  const note = scenarioNote(scenario, lang);
  const families = [...new Set(scenarios.map((id) => SCENARIOS[id].family))] as FamilyId[];

  const setTiles = (next: Tile[]) => setBoard({ ...board, tiles: next });
  const setHarbors = (next: Harbor[]) => setBoard({ ...board, harbors: next });

  function clearSelection() {
    setSelected(null);
    setSelectedHarbor(null);
  }

  /** A new board for the given game, in the checker with the harbors already entered. */
  function generate(fair: boolean, nextScenario = scenario, nextPlayers = players) {
    const next = nextScenario === "new-world" ? newWorld(nextPlayers) : layoutFor(nextScenario, nextPlayers);
    const nextHarbors =
      checking && next === layout
        ? harbors
        : next.harborsRandom || (mixHarbors && !checking)
          ? shuffleHarbors(next.harbors)
          : next.harbors;
    setBoard({
      scenario: nextScenario,
      players: nextPlayers,
      layout: next,
      harbors: nextHarbors,
      tiles: fair ? findFairBoard(next, nextHarbors, nextPlayers) : randomizeBoard(next),
    });
    clearSelection();
  }

  function clearBoard(nextScenario = scenario, nextPlayers = players) {
    const next = layoutFor(nextScenario, nextPlayers);
    setBoard({ scenario: nextScenario, players: nextPlayers, layout: next, tiles: emptyTiles(next), harbors: next.harbors });
    clearSelection();
  }

  /** Another game or number of players. The board stays if it fits both. */
  function choose(nextScenario: ScenarioId, nextPlayers: PlayerCount) {
    if (nextScenario === scenario && layoutFor(scenario, nextPlayers) === layoutFor(scenario, players)) {
      setBoard({ ...board, players: nextPlayers });
    } else if (checking) {
      clearBoard(nextScenario, nextPlayers);
      setBrush("holz");
    } else generate(true, nextScenario, nextPlayers);
  }

  function change(index: number, patch: Partial<Tile>) {
    setTiles(tiles.map((x, i) => (i === index ? { ...x, ...patch } : x)));
  }

  function paint(index: number) {
    setSelected(index);
    setSelectedHarbor(null);
    const { res, num } = layout.cells[index];
    if (brush === "erase") change(index, { res, num });
    else if (res === null && tiles[index].res !== brush && (left.terrain.get(brush) ?? 0) > 0) {
      change(index, isBarren(brush) ? { res: brush, num } : { res: brush });
    }
  }

  /** Swaps with a harbor of the wanted type, so the set always stays complete. */
  function setHarbor(spot: number, type: Harbor) {
    if (harbors[spot] === type) return;
    const other = harbors.indexOf(type);
    const next = [...harbors];
    [next[spot], next[other]] = [next[other], next[spot]];
    setHarbors(next);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-8">
      <div className="space-y-4 lg:col-start-2 lg:row-start-1">
        {scenarios.length > 1 ? (
          <label className="flex items-center justify-between gap-3 font-semibold">
            {checking ? t.game : t.scenario}
            <select
              className="min-w-0 rounded-lg border border-seadeep/40 bg-white px-3 py-2 font-semibold"
              value={scenario}
              onChange={(e) => choose(e.target.value as ScenarioId, players)}
            >
              {families.map((family) => {
                const options = scenarios
                  .filter((id) => SCENARIOS[id].family === family)
                  .map((id) => (
                    <option key={id} value={id}>
                      {scenarioName(id, lang, players)}
                    </option>
                  ));
                return families.length > 1 && options.length > 1 ? (
                  <optgroup key={family} label={FAMILY_NAMES[lang][family]}>
                    {options}
                  </optgroup>
                ) : (
                  options
                );
              })}
            </select>
          </label>
        ) : null}
        <Choice
          label={t.players}
          options={PLAYER_COUNTS.map((n) => ({ value: n, text: String(n) }))}
          value={players}
          onChange={(n) => choose(scenario, n)}
        />
        {note ? <p className="text-sm text-muted">{note}</p> : null}
        {checking || layout.harborsRandom || layout.harbors.length === 0 ? null : (
          <Choice
            label={t.harbors}
            options={[
              { value: "fixed", text: t.standard },
              { value: "mixed", text: t.shuffled },
            ]}
            value={mixHarbors ? "mixed" : "fixed"}
            onChange={(v) => {
              setMixHarbors(v === "mixed");
              setHarbors(v === "mixed" ? shuffleHarbors(layout.harbors) : layout.harbors);
            }}
          />
        )}
        <label className="flex cursor-pointer items-center justify-between gap-3 font-semibold">
          {t.showSpots}
          <input
            type="checkbox"
            className="size-5 accent-seadeep"
            checked={showSpots}
            onChange={(e) => setShowSpots(e.target.checked)}
          />
        </label>

        {checking ? (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2" role="group" aria-label={t.place}>
              {[...left.terrain].map(([r, count]) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={brush === r}
                  onClick={() => setBrush(r)}
                  className={`flex flex-col items-center rounded-lg px-1 py-1.5 text-sm font-semibold ${
                    brush === r ? "ring-3 ring-ink ring-offset-2 ring-offset-paper" : ""
                  } ${count === 0 ? "opacity-55" : ""}`}
                  style={{ background: RESOURCE_COLORS[r].fill }}
                >
                  <svg viewBox="-15 -14 30 28" className="h-7 w-8" aria-hidden>
                    <ResourceGlyph res={r} />
                  </svg>
                  {RESOURCE_NAMES[lang][r]}
                  <span className="text-xs font-medium">{t.left(count)}</span>
                </button>
              ))}
              <button
                type="button"
                aria-pressed={brush === "erase"}
                onClick={() => setBrush("erase")}
                className={`rounded-lg border border-line bg-white px-1 text-sm font-semibold ${
                  brush === "erase" ? "ring-3 ring-ink ring-offset-2 ring-offset-paper" : ""
                }`}
              >
                {t.erase}
              </button>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-secondary flex-1" onClick={() => generate(false)}>
                {t.fill}
              </button>
              <button type="button" className="btn btn-secondary flex-1" onClick={() => clearBoard()}>
                {t.clear}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <button type="button" className="btn btn-primary py-3 text-lg" onClick={() => generate(true)}>
              {t.fair}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => generate(false)}>
              {t.random}
            </button>
          </div>
        )}
      </div>

      <div className="lg:col-start-1 lg:row-span-3 lg:row-start-1">
        <div className="rounded-2xl bg-sea p-1 sm:p-4">
          <BoardSvg
            lang={lang}
            layout={layout}
            tiles={tiles}
            harbors={harbors}
            spots={showSpots ? spots : []}
            label={t.board}
            selected={selected}
            selectedHarbor={selectedHarbor}
            onTile={checking ? paint : undefined}
            onHarbor={
              checking
                ? (i) => {
                    setSelectedHarbor(i);
                    setSelected(null);
                  }
                : undefined
            }
          />
        </div>
        {showSpots && layout.city ? <p className="mt-2 text-sm text-muted">{t.city}</p> : null}

        {checking ? (
          <div className="mt-3 min-h-28 rounded-xl border border-line bg-white p-4">
            {selectedHarbor !== null ? (
              <>
                <p className="font-semibold">{t.harborType}</p>
                <p className="text-sm text-muted">{t.harborHint}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {HARBOR_TYPES.filter((type) => layout.harbors.includes(type)).map((type) => (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={harbors[selectedHarbor] === type}
                      onClick={() => setHarbor(selectedHarbor, type)}
                      className={`rounded-lg border px-3 py-2 font-semibold ${
                        harbors[selectedHarbor] === type ? "border-seadeep bg-seadeep text-white" : "border-line hover:bg-foam"
                      }`}
                    >
                      {harborName(type, lang)}
                    </button>
                  ))}
                </div>
              </>
            ) : tile?.res && cell?.num === null && !isBarren(tile.res) ? (
              <>
                <p className="font-semibold">{t.numberFor(tileName(tile, lang))}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[...discs].sort(([a], [b]) => (a % 200) - (b % 200)).map(([n, count]) => {
                    const current = tile.num === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={current}
                        disabled={!current && count <= 0}
                        onClick={() => change(selected!, { num: current ? null : n })}
                        className={`size-11 rounded-full border font-bold tabular-nums disabled:opacity-35 ${
                          current
                            ? "border-seadeep bg-seadeep text-white"
                            : `border-line bg-[#fbf4e2] ${isRed(n) ? "text-[#b3261e]" : ""}`
                        }`}
                      >
                        {numberLabel(n)}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-muted">
                {t.help}
              </p>
            )}
          </div>
        ) : null}
      </div>

      <div className="lg:col-start-2 lg:row-start-2">
        <ScoreCard lang={lang} fairness={fairness} players={players} />
      </div>
    </div>
  );
}
