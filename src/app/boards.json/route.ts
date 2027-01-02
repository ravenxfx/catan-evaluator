import { boardRows, harborName, RESOURCE_NAMES } from "@/lib/catan/board";
import { FAIR_LISTS, pathsOf } from "@/lib/fairest";
import { PATHS } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  return Response.json({
    description:
      "The fairest Catan boards found by catan-boards.com. Rows run from top to bottom, tiles from left to right. averageGap is the average pip difference between the best and worst placed player after setup.",
    method: `${SITE_URL}${PATHS.method.en}`,
    lists: FAIR_LISTS.map((l) => ({
      game: l.scenario === "cities" ? "Cities & Knights" : "Base game",
      players: l.players,
      harborsClockwiseFromTopLeft: l.boards[0].layout.harbors.map((h) => harborName(h, "en")),
      boardsTested: l.tested,
      randomBoards: l.random,
      boards: l.boards.map((b) => ({
        rank: b.rank,
        url: `${SITE_URL}${pathsOf(b).en}`,
        fairnessScore: b.score,
        averageGap: b.averageGap,
        shareOfSetupsWithGapOf5OrMore: b.lopsided,
        rows: boardRows(b.tiles).map((row) => row.map((t) => ({ resource: RESOURCE_NAMES.en[t.res!], number: t.num }))),
      })),
    })),
  });
}
