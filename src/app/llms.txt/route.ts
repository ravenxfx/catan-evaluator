import { describeBoard, harborName } from "@/lib/catan/board";
import { STANDARD_HARBORS } from "@/lib/catan/types";
import { boardTitle, FAIR_LISTS, formats, MIN_SCORE, pathsOf } from "@/lib/fairest";
import { PATHS } from "@/lib/i18n";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const { gap } = formats("en");
  const lines = [
    `# ${SITE_NAME}`,
    "",
    "> The fairest Catan base game boards for 3 and 4 players, with a generator and a checker for your own board. Available in English and German.",
    "",
    `Every listed board scores at least ${MIN_SCORE} of 100 for fairness. The ranking uses the average gap in pips between the best and worst placed player after setup, over every setup in which each player takes one of their three best free corners.`,
    "",
    "## Pages",
    "",
    `- [Fairest boards](${SITE_URL}${PATHS.ranking.en}): the full ranking`,
    `- [How it works](${SITE_URL}${PATHS.method.en}): what makes a board fair and how it is measured`,
    `- [Generator](${SITE_URL}${PATHS.generator.en}): makes new balanced or purely random boards`,
    `- [Checker](${SITE_URL}${PATHS.check.en}): scores a board you enter`,
    `- [boards.json](${SITE_URL}/boards.json): all listed boards as data`,
    "",
    "## Auf Deutsch",
    "",
    `- [Die fairsten Catan-Bretter](${SITE_URL}${PATHS.ranking.de}): die Rangliste`,
    `- [Methode](${SITE_URL}${PATHS.method.de}): wann ein Brett fair ist und wie wir das messen`,
    `- [Generator](${SITE_URL}${PATHS.generator.de}): erzeugt neue ausgewogene oder rein zufällige Bretter`,
    `- [Brett prüfen](${SITE_URL}${PATHS.check.de}): bewertet ein eingegebenes Brett`,
    ...FAIR_LISTS.flatMap((l) => [
      "",
      `## Fairest boards for ${l.players} players`,
      "",
      `Average gap on a random board: ${gap(l.random.averageGap)} pips. Harbors clockwise from the top left: ${STANDARD_HARBORS.map((h) => harborName(h, "en")).join(", ")}.`,
      "",
      ...l.boards.map(
        (b) =>
          `- [${boardTitle(b, "en")}](${SITE_URL}${pathsOf(b).en}): score ${b.score}, average gap ${gap(b.averageGap)} pips. ${describeBoard(b.tiles, "en")}.`
      ),
    ]),
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
