import Link from "next/link";
import { notFound } from "next/navigation";
import BoardSvg from "@/components/BoardSvg";
import ScoreCard from "@/components/ScoreCard";
import { boardRows, describeBoard, encodeBoard, harborName, tileName } from "@/lib/catan/board";
import { bestStartSpots, fairnessScore } from "@/lib/catan/scoring";
import { ALL_BOARDS, boardTitle, formats, pathsOf, RANKINGS, rankingOf, slugOf } from "@/lib/fairest";
import { Lang, PATHS } from "@/lib/i18n";
import { pageMetadata } from "@/lib/site";

export type BoardProps = { params: Promise<{ slug: string }> };

type Numbers = { gap: string; randomGap: string; lopsided: string; randomLopsided: string };

const TEXT = {
  en: {
    description: (score: number, gap: string) => `Fairness score ${score} of 100, average gap ${gap} pips.`,
    all: "All fairest boards",
    summary: (n: Numbers) =>
      `After setup, the best and the worst placed player are ${n.gap} pips apart on average. On a random board it is ${n.randomGap}. The gap reaches 5 pips in ${n.lopsided} of setups, compared with ${n.randomLopsided}.`,
    spots:
      "The dark circles are the best starting spots, numbered in the order they get picked when everyone plays perfectly.",
    spotsCity:
      "The dark circles are the best places for settlements, the squares the best for cities, numbered in the order they get picked when everyone plays perfectly.",
    change: "Change this board",
    tiles: "Lay out the tiles",
    tilesHint: "From top to bottom, each row from left to right.",
    row: "Row",
    harbors: "Place the harbors",
    harborsHint: "Clockwise, starting at the top left tile, as in the standard setup of the rulebook. If your frame differs, join its pieces in another order or cover the harbors with the loose harbor tokens.",
    more: "More boards",
    board: (rank: number) => `Board #${rank}`,
  },
  de: {
    description: (score: number, gap: string) => `${score} von 100 Fairness-Punkten, im Schnitt ${gap} Augen Abstand.`,
    all: "Alle fairsten Bretter",
    summary: (n: Numbers) =>
      `Nach dem Setzen liegen der beste und der schwächste Spieler im Schnitt ${n.gap} Augen auseinander, auf einem zufälligen Brett ${n.randomGap}. Mindestens 5 Augen sind es in ${n.lopsided} der Aufstellungen, auf zufälligen Brettern in ${n.randomLopsided}.`,
    spots:
      "Die dunklen Kreise sind die besten Startplätze, nummeriert in der Reihenfolge, in der sie bei perfektem Spiel weggehen.",
    spotsCity:
      "Die dunklen Kreise sind die besten Plätze für Siedlungen, die Quadrate die besten für Städte, nummeriert in der Reihenfolge, in der sie bei perfektem Spiel weggehen.",
    change: "Dieses Brett verändern",
    tiles: "Felder legen",
    tilesHint: "Von oben nach unten, jede Reihe von links nach rechts.",
    row: "Reihe",
    harbors: "Häfen legen",
    harborsHint: "Im Uhrzeigersinn, beginnend am Feld oben links, wie im Standardaufbau der Anleitung. Weicht dein Rahmen ab, setz seine Teile anders zusammen oder leg die losen Hafenplättchen darauf.",
    more: "Weitere Bretter",
    board: (rank: number) => `Brett Nr. ${rank}`,
  },
};

export const boardParams = (lang: Lang) => ALL_BOARDS.map((b) => ({ slug: slugOf(b, lang) }));

const findBoard = (lang: Lang, slug: string) => ALL_BOARDS.find((b) => slugOf(b, lang) === slug);

export async function boardMetadata(lang: Lang, { params }: BoardProps) {
  const board = findBoard(lang, (await params).slug);
  if (!board) return {};
  const intro = TEXT[lang].description(board.score, formats(lang).gap(board.averageGap));
  return pageMetadata(lang, pathsOf(board), boardTitle(board, lang), `${intro} ${describeBoard(board.tiles, lang)}.`);
}

export default async function BoardView({ lang, params }: BoardProps & { lang: Lang }) {
  const board = findBoard(lang, (await params).slug);
  if (!board) notFound();

  const t = TEXT[lang];
  const { gap, percent } = formats(lang);
  const ranking = RANKINGS[rankingOf(board)];
  const list = ranking.lists.find((l) => l.players === board.players)!;
  const { layout } = board;
  const { harbors } = layout;
  const title = boardTitle(board, lang);
  const neighbours = [list.boards[board.rank - 2], list.boards[board.rank]];

  return (
    <>
      <p>
        <Link href={ranking.paths[lang]} className="link">
          {t.all}
        </Link>
      </p>
      <h1 className="mt-3 text-4xl font-extrabold">{title}</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">
        {t.summary({
          gap: gap(board.averageGap),
          randomGap: gap(list.random.averageGap),
          lopsided: percent(board.lopsided),
          randomLopsided: percent(list.random.lopsided),
        })}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <div className="rounded-2xl bg-sea p-1 sm:p-4">
            <BoardSvg
              lang={lang}
              layout={layout}
              tiles={board.tiles}
              harbors={harbors}
              spots={bestStartSpots(layout, board.tiles, harbors, board.players)}
              label={`${title}. ${describeBoard(board.tiles, lang)}`}
            />
          </div>
          <p className="mt-2 text-sm text-muted">{layout.city ? t.spotsCity : t.spots}</p>
        </div>
        <div className="space-y-6">
          <ScoreCard
            lang={lang}
            fairness={fairnessScore(layout, board.tiles, harbors, board.players)}
            players={board.players}
          />
          <Link
            href={`${PATHS.check[lang]}?${layout.city ? "game=cities&" : ""}board=${encodeBoard(layout, board.tiles, harbors)}&players=${board.players}`}
            className="btn btn-secondary w-full"
            prefetch={false}
          >
            {t.change}
          </Link>
        </div>
      </div>

      <section className="mt-12 grid gap-8 sm:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">{t.tiles}</h2>
          <p className="mt-1 text-muted">{t.tilesHint}</p>
          <table className="mt-3 w-full text-left">
            <tbody>
              {boardRows(board.tiles).map((row, i) => (
                <tr key={i} className="border-b border-line align-top">
                  <th className="py-2 pr-4 font-semibold whitespace-nowrap">
                    {t.row} {i + 1}
                  </th>
                  <td className="py-2">{row.map((x) => tileName(x, lang)).join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <h2 className="text-2xl font-bold">{t.harbors}</h2>
          <p className="mt-1 text-muted">{t.harborsHint}</p>
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            {harbors.map((h, i) => (
              <li key={i}>{harborName(h, lang)}</li>
            ))}
          </ol>
        </div>
      </section>

      <nav aria-label={t.more} className="mt-12 flex justify-between gap-4 border-t border-line pt-5">
        {neighbours.map((b, i) =>
          b ? (
            <Link key={i} href={pathsOf(b)[lang]} className="link">
              {t.board(b.rank)}
            </Link>
          ) : (
            <span key={i} />
          )
        )}
      </nav>
    </>
  );
}
