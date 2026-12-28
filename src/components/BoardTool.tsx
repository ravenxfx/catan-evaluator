"use client";

import React from "react";
import BoardSvg, { ResourceGlyph } from "@/components/BoardSvg";
import ScoreCard from "@/components/ScoreCard";
import { harborName, RESOURCE_COLORS, RESOURCE_NAMES, tileName } from "@/lib/catan/board";
import type { Lang } from "@/lib/i18n";
import { isRed } from "@/lib/catan/pips";
import {
  bestStartSpots,
  fairnessScore,
  findFairBoard,
  makeDefaultTiles,
  randomizeBoard,
  shuffleHarbors,
} from "@/lib/catan/scoring";
import {
  Harbor,
  NUMBER_COUNTS,
  NUMBER_LIST,
  PlayerCount,
  Resource,
  RESOURCE_COUNTS,
  STANDARD_HARBORS,
  Tile,
} from "@/lib/catan/types";

const RESOURCES = Object.keys(RESOURCE_COUNTS) as Resource[];
const HARBOR_TYPES: Harbor[] = ["any", "holz", "lehm", "schaf", "getreide", "stein"];

const TEXT = {
  en: {
    players: "Players",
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

export default function BoardTool({
  lang,
  mode,
  initial,
}: {
  lang: Lang;
  mode: "generate" | "check";
  initial?: { tiles: Tile[]; harbors: Harbor[]; players?: PlayerCount };
}) {
  const t = TEXT[lang];
  const [tiles, setTiles] = React.useState<Tile[]>(() => initial?.tiles ?? makeDefaultTiles());
  const [harbors, setHarbors] = React.useState<Harbor[]>(initial?.harbors ?? STANDARD_HARBORS);
  const [players, setPlayers] = React.useState<PlayerCount>(initial?.players ?? 4);
  const [mixHarbors, setMixHarbors] = React.useState(false);
  const [showSpots, setShowSpots] = React.useState(mode === "generate");
  const [brush, setBrush] = React.useState<Resource | "erase">("holz");
  const [selected, setSelected] = React.useState<number | null>(null);
  const [selectedHarbor, setSelectedHarbor] = React.useState<number | null>(null);

  const fairness = React.useMemo(() => fairnessScore(tiles, harbors, players), [tiles, harbors, players]);
  const spots = React.useMemo(() => bestStartSpots(tiles, harbors, players), [tiles, harbors, players]);

  const resLeft = { ...RESOURCE_COUNTS };
  const numLeft = { ...NUMBER_COUNTS };
  for (const x of tiles) {
    if (x.res) resLeft[x.res]--;
    if (x.num !== null) numLeft[x.num]--;
  }

  const checking = mode === "check";
  const tile = selected === null ? null : tiles[selected];

  function clearSelection() {
    setSelected(null);
    setSelectedHarbor(null);
  }

  function generate(fair: boolean) {
    const nextHarbors = checking ? harbors : mixHarbors ? shuffleHarbors(STANDARD_HARBORS) : STANDARD_HARBORS;
    setHarbors(nextHarbors);
    setTiles(fair ? findFairBoard(tiles, nextHarbors, players) : randomizeBoard(tiles));
    clearSelection();
  }

  function clearBoard() {
    setTiles(makeDefaultTiles());
    setHarbors(STANDARD_HARBORS);
    clearSelection();
  }

  function change(index: number, patch: Partial<Tile>) {
    setTiles(tiles.map((x, i) => (i === index ? { ...x, ...patch } : x)));
  }

  function paint(index: number) {
    setSelected(index);
    setSelectedHarbor(null);
    if (brush === "erase") change(index, { res: null, num: null });
    else if (tiles[index].res !== brush && resLeft[brush] > 0) {
      change(index, brush === "wueste" ? { res: brush, num: null } : { res: brush });
    }
  }

  /** Swaps with a harbor of the wanted type, so the set of nine always stays complete. */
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
        <Choice
          label={t.players}
          options={[
            { value: 3, text: "3" },
            { value: 4, text: "4" },
          ]}
          value={players}
          onChange={setPlayers}
        />
        {checking ? null : (
          <Choice
            label={t.harbors}
            options={[
              { value: "fixed", text: t.standard },
              { value: "mixed", text: t.shuffled },
            ]}
            value={mixHarbors ? "mixed" : "fixed"}
            onChange={(v) => {
              setMixHarbors(v === "mixed");
              setHarbors(v === "mixed" ? shuffleHarbors(STANDARD_HARBORS) : STANDARD_HARBORS);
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
              {RESOURCES.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={brush === r}
                  onClick={() => setBrush(r)}
                  className={`flex flex-col items-center rounded-lg px-1 py-1.5 text-sm font-semibold ${
                    brush === r ? "ring-3 ring-ink ring-offset-2 ring-offset-paper" : ""
                  } ${resLeft[r] === 0 ? "opacity-55" : ""}`}
                  style={{ background: RESOURCE_COLORS[r].fill }}
                >
                  <svg viewBox="-15 -14 30 28" className="h-7 w-8" aria-hidden>
                    <ResourceGlyph res={r} />
                  </svg>
                  {RESOURCE_NAMES[lang][r]}
                  <span className="text-xs font-medium">{t.left(resLeft[r])}</span>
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
              <button type="button" className="btn btn-secondary flex-1" onClick={clearBoard}>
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

        {checking ? (
          <div className="mt-3 min-h-28 rounded-xl border border-line bg-white p-4">
            {selectedHarbor !== null ? (
              <>
                <p className="font-semibold">{t.harborType}</p>
                <p className="text-sm text-muted">{t.harborHint}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {HARBOR_TYPES.map((type) => (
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
            ) : tile?.res && tile.res !== "wueste" ? (
              <>
                <p className="font-semibold">{t.numberFor(tileName(tile, lang))}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {NUMBER_LIST.map((n) => {
                    const current = tile.num === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={current}
                        disabled={!current && numLeft[n] <= 0}
                        onClick={() => change(selected!, { num: current ? null : n })}
                        className={`size-11 rounded-full border font-bold tabular-nums disabled:opacity-35 ${
                          current
                            ? "border-seadeep bg-seadeep text-white"
                            : `border-line bg-[#fbf4e2] ${isRed(n) ? "text-[#b3261e]" : ""}`
                        }`}
                      >
                        {n}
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
