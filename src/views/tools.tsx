import Link from "next/link";
import { Suspense } from "react";
import BoardTool, { StartBoard } from "@/components/BoardTool";
import CheckTool from "@/components/CheckTool";
import Tabs from "@/components/Tabs";
import { layoutFor, ScenarioId, scenariosOf } from "@/lib/catan/layouts";
import { seeded } from "@/lib/catan/random";
import { CHECKED_SCENARIOS, FAMILY_NAMES, scenarioName, scenarioNote } from "@/lib/catan/scenarios";
import { findFairBoard, shuffleHarbors, TARGET_SCORE } from "@/lib/catan/scoring";
import type { PlayerCount } from "@/lib/catan/types";
import { FOUR_PLAYERS } from "@/lib/fairest";
import { Lang, PATHS, Paths } from "@/lib/i18n";
import { pageMetadata } from "@/lib/site";

export type GeneratorId = "base" | "large" | "cities" | "seafarers" | "traders" | "explorers";

type Text = {
  title: string;
  description: string;
  heading: string;
  intro: string;
  about?: string;
  sections: [heading: string, text: string][];
};

type Generator = {
  paths: Paths;
  scenarios: ScenarioId[];
  players: PlayerCount;
  ranking?: Paths;
  /** Explains each scenario below the tool. */
  listScenarios?: true;
  text: Record<Lang, Text>;
};

const GENERATORS: Record<GeneratorId, Generator> = {
  base: {
    paths: PATHS.generator,
    scenarios: ["base"],
    players: 4,
    ranking: PATHS.ranking,
    text: {
      en: {
        title: "Catan board generator: fair, balanced or random",
        description:
          "Free Catan board generator for 3 to 6 players. Get a balanced board with even resources and starting spots, or a purely random one. Harbors and expansions included.",
        heading: "Catan board generator",
        intro: `Every click gives you a different fair board that scores at least ${TARGET_SCORE} of 100. Or shuffle a purely random one.`,
        about: "Balanced or random: what is the difference?",
        sections: [
          [
            "Balanced board",
            "The generator swaps tiles and numbers until all players get a similar start, every resource comes up about equally often, and no red numbers (6 and 8) touch. Use it when the game should be decided by play, not by the setup.",
          ],
          [
            "Random board",
            "Tiles and numbers are simply shuffled. A 6 can end up next to an 8, or one resource can get almost only rare numbers. The score next to the board shows you how uneven it turned out.",
          ],
          ["Harbors", "Keep them as in the rulebook's standard setup, or choose “Shuffled” to mix them with every new board."],
        ],
      },
      de: {
        title: "Catan-Generator: faire oder zufällige Bretter",
        description:
          "Kostenloser Catan-Generator für 3 bis 6 Spieler: ein ausgewogener Spielplan mit gleichmäßigen Rohstoffen und Startplätzen oder ein rein zufälliger. Mit Häfen und Erweiterungen.",
        heading: "Catan-Generator",
        intro: `Jeder Klick ergibt ein anderes faires Brett mit mindestens ${TARGET_SCORE} von 100 Punkten. Oder du lässt rein zufällig mischen.`,
        about: "Ausgewogen oder zufällig: Was ist der Unterschied?",
        sections: [
          [
            "Ausgewogenes Brett",
            "Der Generator tauscht Felder und Zahlen, bis alle ähnlich gut starten, jeder Rohstoff etwa gleich oft kommt und keine roten Zahlen (6 und 8) aneinanderliegen. Das passt, wenn das Spiel entscheiden soll und nicht der Aufbau.",
          ],
          [
            "Zufälliges Brett",
            "Felder und Zahlen werden einfach gemischt. Dabei kann eine 6 neben einer 8 landen oder ein Rohstoff fast nur seltene Zahlen bekommen. An der Wertung neben dem Brett siehst du, wie ungleich es geworden ist.",
          ],
          ["Häfen", "Lass sie wie im Standardaufbau der Anleitung, oder wähl „Gemischt“, dann wechseln sie mit jedem neuen Brett."],
        ],
      },
    },
  },
  large: {
    paths: PATHS.generatorLarge,
    scenarios: ["base"],
    players: 6,
    ranking: PATHS.rankingLarge,
    text: {
      en: {
        title: "Catan board generator for 5 and 6 players",
        description:
          "Balanced or random Catan boards for 5 and 6 players: 30 tiles, 28 number discs and 11 harbors, with a fairness score and the best starting spots.",
        heading: "Catan generator for 5 and 6 players",
        intro: "Makes a fair board with the 30 tiles of the 5–6 player extension and shows where the best starting spots are.",
        about: "What changes with 5 or 6 players",
        sections: [
          [
            "A larger island",
            "The island has seven rows of 3, 4, 5, 6, 5, 4 and 3 tiles. Two of them are deserts, and 11 harbors lie on the coast.",
          ],
          [
            "Starting spots get scarce",
            "With six players, twelve settlements have to fit before the first roll. The generator looks for boards where even the last pick still gets a good corner.",
          ],
        ],
      },
      de: {
        title: "Catan-Generator für 5 und 6 Spieler",
        description:
          "Ausgewogene oder zufällige Catan-Spielpläne für 5 und 6 Spieler: 30 Felder, 28 Zahlenchips und 11 Häfen, mit Fairness-Wertung und den besten Startplätzen.",
        heading: "Catan-Generator für 5 und 6 Spieler",
        intro: "Erzeugt ein faires Brett mit den 30 Feldern der Ergänzung für 5 und 6 Spieler und zeigt dir die besten Startplätze.",
        about: "Was sich mit 5 oder 6 Spielern ändert",
        sections: [
          [
            "Eine größere Insel",
            "Die Insel hat sieben Reihen mit 3, 4, 5, 6, 5, 4 und 3 Feldern. Zwei davon sind Wüsten, und an der Küste liegen 11 Häfen.",
          ],
          [
            "Startplätze werden knapp",
            "Zu sechst müssen vor dem ersten Wurf zwölf Siedlungen Platz finden. Der Generator sucht Bretter, auf denen auch beim letzten Setzen noch eine gute Kreuzung frei ist.",
          ],
        ],
      },
    },
  },
  cities: {
    paths: PATHS.generatorCities,
    scenarios: ["cities"],
    players: 4,
    ranking: PATHS.rankingCities,
    text: {
      en: {
        title: "Cities & Knights board generator for Catan",
        description:
          "Fair Catan boards for Cities & Knights with 3 to 6 players. The score takes into account that everyone starts with a settlement and a city.",
        heading: "Cities & Knights board generator",
        intro: "Cities & Knights uses the same tiles as the base game, but everyone starts with a city. This generator takes that into account.",
        about: "Why it needs its own boards",
        sections: [
          [
            "The city decides",
            "Your second placement is a city and produces twice as much as the settlement. Whoever gets the best corner for it starts ahead, so a board that is fair in the base game can be uneven here.",
          ],
          [
            "Commodities",
            "Paper, cloth and coin count as much as any other card in our score. How you use them in the game is up to you.",
          ],
        ],
      },
      de: {
        title: "Städte & Ritter: Generator für Catan-Spielpläne",
        description:
          "Faire Catan-Bretter für Städte & Ritter mit 3 bis 6 Spielern. Die Wertung berücksichtigt, dass jeder mit einer Siedlung und einer Stadt startet.",
        heading: "Generator für Städte & Ritter",
        intro: "Städte & Ritter nutzt die Felder des Basisspiels, aber alle starten mit einer Stadt. Dieser Generator rechnet das ein.",
        about: "Warum es dafür eigene Bretter braucht",
        sections: [
          [
            "Die Stadt entscheidet",
            "Als Zweites setzt du eine Stadt, und die bringt doppelt so viel wie die Siedlung. Wer dafür die beste Kreuzung bekommt, startet mit Vorsprung. Ein Brett, das im Basisspiel fair ist, kann hier also ungleich sein.",
          ],
          [
            "Handelswaren",
            "Papier, Tuch und Münzen zählen in unserer Wertung so viel wie jede andere Karte. Was du im Spiel daraus machst, liegt bei dir.",
          ],
        ],
      },
    },
  },
  seafarers: {
    paths: PATHS.generatorSeafarers,
    scenarios: scenariosOf("seafarers"),
    players: 4,
    listScenarios: true,
    text: {
      en: {
        title: "Catan Seafarers map generator, all scenarios",
        description:
          "Fair or random Catan Seafarers maps for 3 to 6 players: Heading for New Shores, The Four Islands, The Fog Islands, New World and more.",
        heading: "Seafarers map generator",
        intro: "Pick a scenario. The islands keep the shape from the rulebook, while terrain, numbers and harbors are mixed until everyone starts about equally well.",
        sections: [
          [
            "Where is The Pirate Islands?",
            "The rulebook advises against changing that scenario, because the starting places and the path of the pirate are made for its printed map.",
          ],
          [
            "5 and 6 players",
            "For most scenarios the 5–6 rulebook shows a single map and no way to vary it. We mix its pieces by the same rules as for 3 and 4 players.",
          ],
        ],
      },
      de: {
        title: "Catan Seefahrer: Generator für alle Szenarien",
        description:
          "Faire oder zufällige Karten für Catan Seefahrer mit 3 bis 6 Spielern: Zu neuen Ufern, Die vier Inseln, Ozeanien, Neue Welt und mehr.",
        heading: "Generator für Seefahrer",
        intro: "Wähl ein Szenario. Die Inseln behalten die Form aus der Anleitung, Landschaft, Zahlen und Häfen werden gemischt, bis alle etwa gleich gut starten.",
        sections: [
          [
            "Wo sind die Pirateninseln?",
            "Die Anleitung rät davon ab, dieses Szenario zu verändern, denn Startplätze und Weg des Piraten sind auf die gedruckte Karte abgestimmt.",
          ],
          [
            "5 und 6 Spieler",
            "Für die meisten Szenarien zeigt die Anleitung für 5 und 6 Spieler nur eine feste Karte. Wir mischen ihre Teile nach denselben Regeln wie bei 3 und 4 Spielern.",
          ],
        ],
      },
    },
  },
  traders: {
    paths: PATHS.generatorTraders,
    scenarios: scenariosOf("traders"),
    players: 4,
    listScenarios: true,
    text: {
      en: {
        title: "Traders & Barbarians board generator for Catan",
        description:
          "Fair Catan boards for the five Traders & Barbarians scenarios with 3 to 6 players: Fishing, Rivers, Merchant Trains, Barbarian Attack and Traders & Barbarians.",
        heading: "Traders & Barbarians board generator",
        intro: "Pick one of the five scenarios. Everything the rulebook puts in a fixed place stays there, and the rest is mixed until the start is fair.",
        sections: [
          [
            "What the score leaves out",
            "It rates the starting spots and the board. Coins, wagons, knights and bridges come into play later and are not included.",
          ],
          [
            "Fixed numbers",
            "In Barbarian Attack, and with 5 or 6 players also in Traders & Barbarians, the numbers cannot move. Some boards there stay a little below 90.",
          ],
        ],
      },
      de: {
        title: "Händler & Barbaren: Generator für Catan-Spielpläne",
        description:
          "Faire Catan-Bretter für die fünf Szenarien von Händler & Barbaren mit 3 bis 6 Spielern: Fischfang, Flüsse, Handelstross, Barbarenüberfall und Händler & Barbaren.",
        heading: "Generator für Händler & Barbaren",
        intro: "Wähl eines der fünf Szenarien. Was laut Anleitung einen festen Platz hat, bleibt liegen. Der Rest wird gemischt, bis der Start fair ist.",
        sections: [
          [
            "Was die Wertung nicht erfasst",
            "Sie bewertet die Startplätze und das Brett. Münzen, Wagen, Ritter und Brücken kommen erst im Spiel dazu und fehlen.",
          ],
          [
            "Feste Zahlen",
            "Beim Barbarenüberfall und mit 5 oder 6 Spielern auch bei Händler & Barbaren liegen die Zahlen fest. Manche Bretter bleiben dort knapp unter 90.",
          ],
        ],
      },
    },
  },
  explorers: {
    paths: PATHS.generatorExplorers,
    scenarios: ["explorers"],
    players: 4,
    text: {
      en: {
        title: "Explorers & Pirates: starting island generator",
        description:
          "Makes a fair starting island for Catan Explorers & Pirates with 3 to 6 players and shows the best places for harbor settlement and settlement.",
        heading: "Explorers & Pirates: the starting island",
        intro: "Mixes the terrain of the starting island so that everyone begins about equally well. It is the same for all scenarios of the expansion.",
        about: "What can be balanced here",
        sections: [
          [
            "Only the starting island",
            "All other islands lie face down and are discovered during the game. Luck decides there, and no generator can change that.",
          ],
          [
            "Fixed numbers",
            "The rulebook gives each space on the starting island its number, so only the terrain moves. With 6 players some islands stay below 90.",
          ],
        ],
      },
      de: {
        title: "Entdecker & Piraten: Generator für die Startinsel",
        description:
          "Erzeugt eine faire Startinsel für Catan Entdecker & Piraten mit 3 bis 6 Spielern und zeigt die besten Plätze für Hafensiedlung und Siedlung.",
        heading: "Entdecker & Piraten: die Startinsel",
        intro: "Mischt die Landschaft der Startinsel so, dass alle etwa gleich gut beginnen. Sie ist in allen Szenarien der Erweiterung gleich aufgebaut.",
        about: "Was sich hier ausgleichen lässt",
        sections: [
          [
            "Nur die Startinsel",
            "Alle anderen Inseln liegen verdeckt und werden erst im Spiel entdeckt. Dort entscheidet das Glück, daran ändert kein Generator etwas.",
          ],
          [
            "Feste Zahlen",
            "Die Anleitung gibt für jedes Feld der Startinsel die Zahl vor, deshalb wird nur die Landschaft gemischt. Zu sechst bleiben manche Inseln unter 90.",
          ],
        ],
      },
    },
  },
};

export const GENERATOR_IDS = Object.keys(GENERATORS) as GeneratorId[];

export function generatorName(id: GeneratorId, lang: Lang) {
  if (id === "large") return lang === "de" ? "5 und 6 Spieler" : "5–6 players";
  return FAMILY_NAMES[lang][id];
}

export const generatorPath = (id: GeneratorId, lang: Lang) => GENERATORS[id].paths[lang];

const COMMON = {
  en: { games: "Games", scenarios: "The scenarios", toRanking: "Or take one of the fairest boards we found" },
  de: { games: "Spiele", scenarios: "Die Szenarien", toRanking: "Oder nimm eines der fairsten Bretter, die wir gefunden haben" },
};

const CHECK = {
  en: {
    title: "Check how fair your Catan board is",
    description:
      "Copy your Catan board, get a fairness score from 0 to 100 and see the best starting spots for 3 to 6 players, with harbors and expansions.",
    heading: "Check your board",
    intro: "Copy the board on your table to see how fair it is and where the best starting spots are.",
  },
  de: {
    title: "Catan-Brett prüfen: Wie fair ist dein Aufbau?",
    description:
      "Trag dein Catan-Brett ein und sieh, wie fair es ist: Wertung von 0 bis 100 und die besten Startplätze für 3 bis 6 Spieler, mit Häfen und Erweiterungen.",
    heading: "Brett prüfen",
    intro: "Trag das Brett von deinem Tisch ein. Du siehst, wie fair es ist und wo die besten Startplätze liegen.",
  },
};

export function generatorMetadata(lang: Lang, id: GeneratorId = "base") {
  const { paths, text } = GENERATORS[id];
  return pageMetadata(lang, paths, text[lang].title, text[lang].description);
}

export const checkMetadata = (lang: Lang) =>
  pageMetadata(lang, PATHS.check, CHECK[lang].title, CHECK[lang].description);

function Intro({ heading, text }: { heading: string; text: string }) {
  return (
    <>
      <h1 className="text-4xl font-extrabold">{heading}</h1>
      <p className="mt-3 mb-6 max-w-prose text-lg text-muted">{text}</p>
    </>
  );
}

/** The board shown before the first click, the same one on every visit. */
function startBoard({ scenarios: [scenario], players }: Generator): StartBoard {
  const layout = layoutFor(scenario, players);
  if (scenario === "base" && players === 4) {
    return { scenario, players, tiles: FOUR_PLAYERS.boards[0].tiles, harbors: layout.harbors };
  }
  const rng = seeded(1);
  const harbors = layout.harborsRandom ? shuffleHarbors(layout.harbors, rng) : layout.harbors;
  return { scenario, players, harbors, tiles: findFairBoard(layout, harbors, players, TARGET_SCORE, rng) };
}

export function GeneratorView({ lang, id = "base" }: { lang: Lang; id?: GeneratorId }) {
  const generator = GENERATORS[id];
  const t = generator.text[lang];
  const common = COMMON[lang];
  return (
    <>
      <Intro heading={t.heading} text={t.intro} />
      <Tabs
        label={common.games}
        tabs={GENERATOR_IDS.map((g) => ({ href: generatorPath(g, lang), text: generatorName(g, lang), current: g === id }))}
      />
      <BoardTool key={id} lang={lang} mode="generate" scenarios={generator.scenarios} initial={startBoard(generator)} />
      <section className="mt-16 max-w-prose">
        {generator.listScenarios ? (
          <>
            <h2 className="text-3xl font-bold">{common.scenarios}</h2>
            <dl className="mb-10">
              {generator.scenarios.map((s) => (
                <div key={s} className="mt-4">
                  <dt className="text-xl font-bold">{scenarioName(s, lang)}</dt>
                  <dd className="mt-1 text-muted">{scenarioNote(s, lang)}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : null}
        {t.about ? <h2 className="text-3xl font-bold">{t.about}</h2> : null}
        {t.sections.map(([heading, text]) => {
          const Heading = t.about ? "h3" : "h2";
          return (
            <div key={heading} className="mt-5">
              <Heading className="text-xl font-bold">{heading}</Heading>
              <p className="mt-1 text-muted">{text}</p>
            </div>
          );
        })}
        {generator.ranking ? (
          <p className="mt-6">
            <Link href={generator.ranking[lang]} className="link">
              {common.toRanking}
            </Link>
          </p>
        ) : null}
      </section>
    </>
  );
}

export function CheckView({ lang }: { lang: Lang }) {
  return (
    <>
      <Intro heading={CHECK[lang].heading} text={CHECK[lang].intro} />
      <Suspense fallback={<BoardTool lang={lang} mode="check" scenarios={CHECKED_SCENARIOS} />}>
        <CheckTool lang={lang} />
      </Suspense>
    </>
  );
}
