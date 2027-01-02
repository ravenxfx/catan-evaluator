import { describeBoard, harborName } from "@/lib/catan/board";
import { boardTitle, FAIR_LISTS, formats, MIN_SCORE, pathsOf } from "@/lib/fairest";
import { GENERATOR_IDS, generatorName, generatorPath } from "@/views/tools";
import { PATHS } from "@/lib/i18n";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const { gap } = formats("en");
  const lines = [
    `# ${SITE_NAME}`,
    "",
    "> The fairest Catan boards for 3 to 6 players, with a generator for the base game and all expansions and a checker for your own board. Available in English and German.",
    "",
    `Every listed board scores at least ${MIN_SCORE} of 100 for fairness. The ranking uses the average gap in pips between the best and worst placed player after setup, over setups in which each player takes one of their three best free corners.`,
    "",
    "## Pages",
    "",
    `- [Fairest boards](${SITE_URL}${PATHS.ranking.en}): the ranking for 3 and 4 players`,
    `- [Fairest boards for 5 and 6 players](${SITE_URL}${PATHS.rankingLarge.en})`,
    `- [Fairest boards for Cities & Knights](${SITE_URL}${PATHS.rankingCities.en})`,
    `- [How it works](${SITE_URL}${PATHS.method.en}): what makes a board fair and how it is measured`,
    ...GENERATOR_IDS.map((id) => `- [Generator: ${generatorName(id, "en")}](${SITE_URL}${generatorPath(id, "en")}): makes new balanced or purely random boards`),
    `- [Checker](${SITE_URL}${PATHS.check.en}): scores a board you enter`,
    `- [boards.json](${SITE_URL}/boards.json): all listed boards as data`,
    "",
    "## Auf Deutsch",
    "",
    `- [Die fairsten Catan-Bretter](${SITE_URL}${PATHS.ranking.de}): die Rangliste für 3 und 4 Spieler`,
    `- [Für 5 und 6 Spieler](${SITE_URL}${PATHS.rankingLarge.de})`,
    `- [Für Städte & Ritter](${SITE_URL}${PATHS.rankingCities.de})`,
    `- [Methode](${SITE_URL}${PATHS.method.de}): wann ein Brett fair ist und wie wir das messen`,
    ...GENERATOR_IDS.map((id) => `- [Generator: ${generatorName(id, "de")}](${SITE_URL}${generatorPath(id, "de")}): erzeugt neue ausgewogene oder rein zufällige Bretter`),
    `- [Brett prüfen](${SITE_URL}${PATHS.check.de}): bewertet ein eingegebenes Brett`,
    ...FAIR_LISTS.flatMap((l) => [
      "",
      `## Fairest ${l.scenario === "cities" ? "Cities & Knights " : ""}boards for ${l.players} players`,
      "",
      `Average gap on a random board: ${gap(l.random.averageGap)} pips. Harbors clockwise from the top left: ${l.boards[0].layout.harbors.map((h) => harborName(h, "en")).join(", ")}.`,
      "",
      ...l.boards.map(
        (b) =>
          `- [${boardTitle(b, "en")}](${SITE_URL}${pathsOf(b).en}): score ${b.score}, average gap ${gap(b.averageGap)} pips. ${describeBoard(b.tiles, "en")}.`
      ),
    ]),
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
