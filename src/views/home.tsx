import Link from "next/link";
import BoardCard from "@/components/BoardCard";
import BoardSvg from "@/components/BoardSvg";
import JsonLd from "@/components/JsonLd";
import { describeBoard } from "@/lib/catan/board";
import { STANDARD_HARBORS } from "@/lib/catan/types";
import { formats, FOUR_PLAYERS, pathsOf } from "@/lib/fairest";
import { Lang, PATHS } from "@/lib/i18n";
import { pageMetadata, SITE_NAME, SITE_URL } from "@/lib/site";

const TEXT = {
  en: {
    title: "Catan Boards: the fairest boards, worked out",
    description:
      "The fairest Catan boards for 3 and 4 players, ready to lay out. Plus a generator for new fair boards and a checker that scores your own.",
    heading: "Catan boards where every seat can win",
    intro:
      "On a random board, one player often starts ahead. We tested thousands of boards and kept the ones that give all players the most equal start.",
    toRanking: "See the fairest boards",
    toGenerator: "Generate a new one",
    topLabel: "The fairest board for 4 players",
    compare: "What a fair board changes",
    compareIntro:
      "Four players, each taking one of their three best free corners. The table covers every setup that can come out of that. Pips are the dots under a number: the more there are, the more often it is rolled.",
    columns: ["After setup", "Random board", "Board #1"],
    gapRow: "Average gap between best and worst player",
    lopsidedRow: "Setups with a gap of 5 pips or more",
    pips: "pips",
    toMethod: "How we measure this",
    more: "More fair boards for 4 players",
    own: "Already laid out a board?",
    ownText: "Copy it into the checker. You get a fairness score, see what is uneven, and find the best starting spots.",
    toCheck: "Check your board",
  },
  de: {
    title: "Catan Boards: die fairsten Catan-Bretter, ausgerechnet",
    description:
      "Die fairsten Catan-Bretter für 3 und 4 Spieler, fertig zum Aufbauen. Dazu ein Generator für neue faire Spielpläne und eine Prüfung für dein eigenes Brett.",
    heading: "Catan-Bretter, auf denen jeder gewinnen kann",
    intro:
      "Auf einem zufälligen Brett startet oft jemand mit Vorsprung. Wir haben Tausende Bretter getestet und die behalten, auf denen alle möglichst gleich gut starten.",
    toRanking: "Die fairsten Bretter ansehen",
    toGenerator: "Neues Brett erzeugen",
    topLabel: "Das fairste Brett für 4 Spieler",
    compare: "Was ein faires Brett ausmacht",
    compareIntro:
      "Vier Spieler, und jeder nimmt eine seiner drei besten freien Kreuzungen. Die Tabelle erfasst alle Startaufstellungen, die dabei herauskommen können. Augen sind die kleinen Punkte unter einer Zahl: Je mehr es sind, desto öfter wird sie gewürfelt.",
    columns: ["Nach dem Setzen", "Zufallsbrett", "Brett Nr. 1"],
    gapRow: "Abstand zwischen bestem und schwächstem Spieler im Schnitt",
    lopsidedRow: "Aufstellungen mit mindestens 5 Augen Abstand",
    pips: "Augen",
    toMethod: "So messen wir das",
    more: "Weitere faire Bretter für 4 Spieler",
    own: "Dein Brett liegt schon auf dem Tisch?",
    ownText: "Trag es ein. Du siehst, wie fair es ist, was unausgewogen ist und wo die besten Startplätze liegen.",
    toCheck: "Brett prüfen",
  },
};

export function homeMetadata(lang: Lang) {
  const t = TEXT[lang];
  return { ...pageMetadata(lang, PATHS.home, t.title, t.description), title: { absolute: t.title } };
}

export default function HomeView({ lang }: { lang: Lang }) {
  const t = TEXT[lang];
  const { gap, percent } = formats(lang);
  const [top, ...rest] = FOUR_PLAYERS.boards;
  const random = FOUR_PLAYERS.random;
  return (
    <>
      <JsonLd
        data={{
          "@type": "WebSite",
          name: SITE_NAME,
          url: `${SITE_URL}${PATHS.home[lang]}`,
          inLanguage: lang,
          description: t.description,
        }}
      />
      <section className="grid items-center gap-8 lg:grid-cols-[5fr_6fr] lg:gap-14">
        <div>
          <h1 className="text-4xl leading-tight font-extrabold sm:text-5xl">{t.heading}</h1>
          <p className="mt-4 max-w-prose text-lg text-muted">{t.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={PATHS.ranking[lang]} className="btn btn-primary">
              {t.toRanking}
            </Link>
            <Link href={PATHS.generator[lang]} className="btn btn-secondary">
              {t.toGenerator}
            </Link>
          </div>
        </div>
        <Link href={pathsOf(top)[lang]} className="block rounded-2xl bg-sea p-2 sm:p-4">
          <BoardSvg
            lang={lang}
            tiles={top.tiles}
            harbors={STANDARD_HARBORS}
            label={`${t.topLabel}. ${describeBoard(top.tiles, lang)}`}
          />
        </Link>
      </section>

      <section className="mt-16">
        <h2 className="text-3xl font-bold">{t.compare}</h2>
        <p className="mt-2 max-w-prose text-muted">{t.compareIntro}</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full max-w-2xl text-left">
            <thead>
              <tr className="border-b-2 border-ink">
                {t.columns.map((c) => (
                  <th key={c} className="py-2 pr-4 font-semibold">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              <tr className="border-b border-line">
                <td className="py-2 pr-4">{t.gapRow}</td>
                <td className="py-2 pr-4">
                  {gap(random.averageGap)} {t.pips}
                </td>
                <td className="py-2 font-bold">
                  {gap(top.averageGap)} {t.pips}
                </td>
              </tr>
              <tr className="border-b border-line">
                <td className="py-2 pr-4">{t.lopsidedRow}</td>
                <td className="py-2 pr-4">{percent(random.lopsided)}</td>
                <td className="py-2 font-bold">{percent(top.lopsided)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3">
          <Link href={PATHS.method[lang]} className="link">
            {t.toMethod}
          </Link>
        </p>
      </section>

      <section className="mt-16">
        <h2 className="text-3xl font-bold">{t.more}</h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-3">
          {rest.slice(0, 3).map((b) => (
            <BoardCard key={b.rank} lang={lang} board={b} />
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-2xl bg-foam p-6 sm:p-8">
        <h2 className="text-3xl font-bold">{t.own}</h2>
        <p className="mt-2 max-w-prose text-muted">{t.ownText}</p>
        <Link href={PATHS.check[lang]} className="btn btn-secondary mt-4">
          {t.toCheck}
        </Link>
      </section>
    </>
  );
}
