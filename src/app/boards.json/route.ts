import { boardRows, harborName, RESOURCE_NAMES } from "@/lib/catan/board";
import { STANDARD_HARBORS } from "@/lib/catan/types";
import { FAIR_LISTS, pathsOf } from "@/lib/fairest";
import { PATHS } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  return Response.json({
    description:
      "The fairest Catan base game boards found by catan-boards.com. Rows run from top to bottom, tiles from left to right. averageGap is the average pip difference between the best and worst placed player after setup.",
    method: `${SITE_URL}${PATHS.method.en}`,
    harborsClockwiseFromTopLeft: STANDARD_HARBORS.map((h) => harborName(h, "en")),
    lists: FAIR_LISTS.map((l) => ({
      players: l.players,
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
