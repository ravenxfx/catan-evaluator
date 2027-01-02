import Link from "next/link";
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
    title: "Catan board generator: fair, balanced or random",
    description:
      "Free Catan board generator for 3 or 4 players. Get a balanced board with even resources and starting spots, or a purely random one. Harbors included.",
    heading: "Catan board generator",
    intro: `Every click gives you a different fair board that scores at least ${TARGET_SCORE} of 100. Or shuffle a purely random one.`,
    about: "Balanced or random: what is the difference?",
    balanced: "Balanced board",
    balancedText:
      "The generator swaps tiles and numbers until all players get a similar start, every resource comes up about equally often, and no red numbers (6 and 8) touch. Use it when the game should be decided by play, not by the setup.",
    random: "Random board",
    randomText:
      "Tiles and numbers are simply shuffled. A 6 can end up next to an 8, or one resource can get almost only rare numbers. The score next to the board shows you how uneven it turned out.",
    harbors: "Harbors",
    harborsText: "Keep them as printed on the frame, or choose “Shuffled” to mix them with every new board.",
    toRanking: "Or take one of the fairest boards we found",
  },
  de: {
    title: "Catan-Generator: faire oder zufällige Bretter",
    description:
      "Kostenloser Catan-Generator für 3 oder 4 Spieler: ein ausgewogener Spielplan mit gleichmäßigen Rohstoffen und Startplätzen oder ein rein zufälliger. Mit Häfen.",
    heading: "Catan-Generator",
    intro: `Jeder Klick ergibt ein anderes faires Brett mit mindestens ${TARGET_SCORE} von 100 Punkten. Oder du lässt rein zufällig mischen.`,
    about: "Ausgewogen oder zufällig: Was ist der Unterschied?",
    balanced: "Ausgewogenes Brett",
    balancedText:
      "Der Generator tauscht Felder und Zahlen, bis alle ähnlich gut starten, jeder Rohstoff etwa gleich oft kommt und keine roten Zahlen (6 und 8) aneinanderliegen. Das passt, wenn das Spiel entscheiden soll und nicht der Aufbau.",
    random: "Zufälliges Brett",
    randomText:
      "Felder und Zahlen werden einfach gemischt. Dabei kann eine 6 neben einer 8 landen oder ein Rohstoff fast nur seltene Zahlen bekommen. An der Wertung neben dem Brett siehst du, wie ungleich es geworden ist.",
    harbors: "Häfen",
    harborsText: "Lass sie so, wie sie auf dem Rahmen gedruckt sind, oder wähl „Gemischt“, dann wechseln sie mit jedem neuen Brett.",
    toRanking: "Oder nimm eines der fairsten Bretter, die wir gefunden haben",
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
  const t = GENERATOR[lang];
  return (
    <>
      <Intro heading={t.heading} text={t.intro} />
      <BoardTool
        lang={lang}
        mode="generate"
        initial={{ tiles: FOUR_PLAYERS.boards[0].tiles, harbors: STANDARD_HARBORS }}
      />
      <section className="mt-16 max-w-prose">
        <h2 className="text-3xl font-bold">{t.about}</h2>
        {[
          [t.balanced, t.balancedText],
          [t.random, t.randomText],
          [t.harbors, t.harborsText],
        ].map(([heading, text]) => (
          <div key={heading} className="mt-5">
            <h3 className="text-xl font-bold">{heading}</h3>
            <p className="mt-1 text-muted">{text}</p>
          </div>
        ))}
        <p className="mt-6">
          <Link href={PATHS.ranking[lang]} className="link">
            {t.toRanking}
          </Link>
        </p>
      </section>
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
