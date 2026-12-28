import { Suspense } from "react";
import BoardTool from "@/components/BoardTool";
import CheckTool from "@/components/CheckTool";
import { TARGET_SCORE } from "@/lib/catan/scoring";
import { STANDARD_HARBORS } from "@/lib/catan/types";
import { FOUR_PLAYERS } from "@/lib/fairest";
import { Lang, PATHS } from "@/lib/i18n";
import { pageMetadata } from "@/lib/site";

const GENERATOR = {
  en: {
    title: "Fair Catan board generator",
    description:
      "Generate a new fair Catan board for 3 or 4 players with one click. No 6 and 8 side by side, even resources, equal starting spots, harbors included.",
    intro: `Every click gives you a different board that scores at least ${TARGET_SCORE} of 100 for fairness.`,
  },
  de: {
    title: "Generator für faire Catan-Bretter",
    description:
      "Erzeuge mit einem Klick einen neuen fairen Catan-Spielplan für 3 oder 4 Spieler. Ohne 6 und 8 nebeneinander, mit ausgewogenen Rohstoffen, Startplätzen und Häfen.",
    intro: `Jeder Klick ergibt ein anderes Brett mit mindestens ${TARGET_SCORE} von 100 Fairness-Punkten.`,
  },
};

const CHECK = {
  en: {
    title: "Check how fair your Catan board is",
    description:
      "Copy your Catan board, get a fairness score from 0 to 100 and see the best starting spots for 3 or 4 players, harbors included.",
    heading: "Check your board",
    intro: "Copy the board on your table to see how fair it is and where the best starting spots are.",
  },
  de: {
    title: "Catan-Brett prüfen: Wie fair ist dein Aufbau?",
    description:
      "Trag dein Catan-Brett ein und sieh, wie fair es ist: Wertung von 0 bis 100 und die besten Startplätze für 3 oder 4 Spieler, mit Häfen.",
    heading: "Brett prüfen",
    intro: "Trag das Brett von deinem Tisch ein. Du siehst, wie fair es ist und wo die besten Startplätze liegen.",
  },
};

export const generatorMetadata = (lang: Lang) =>
  pageMetadata(lang, PATHS.generator, GENERATOR[lang].title, GENERATOR[lang].description);

export const checkMetadata = (lang: Lang) =>
  pageMetadata(lang, PATHS.check, CHECK[lang].title, CHECK[lang].description);

function Intro({ heading, text }: { heading: string; text: string }) {
  return (
    <>
      <h1 className="text-4xl font-extrabold">{heading}</h1>
      <p className="mt-3 mb-8 max-w-prose text-lg text-muted">{text}</p>
    </>
  );
}

export function GeneratorView({ lang }: { lang: Lang }) {
  return (
    <>
      <Intro heading={GENERATOR[lang].title} text={GENERATOR[lang].intro} />
      <BoardTool
        lang={lang}
        mode="generate"
        initial={{ tiles: FOUR_PLAYERS.boards[0].tiles, harbors: STANDARD_HARBORS }}
      />
    </>
  );
}

export function CheckView({ lang }: { lang: Lang }) {
  return (
    <>
      <Intro heading={CHECK[lang].heading} text={CHECK[lang].intro} />
      <Suspense fallback={<BoardTool lang={lang} mode="check" />}>
        <CheckTool lang={lang} />
      </Suspense>
    </>
  );
}
