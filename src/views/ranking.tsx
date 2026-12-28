import Link from "next/link";
import BoardCard from "@/components/BoardCard";
import JsonLd from "@/components/JsonLd";
import { ALL_BOARDS, boardTitle, FAIR_LISTS, formats, FOUR_PLAYERS, MIN_SCORE, pathsOf, THREE_PLAYERS } from "@/lib/fairest";
import { Lang, PATHS } from "@/lib/i18n";
import { pageMetadata, SITE_URL } from "@/lib/site";

const n4 = FOUR_PLAYERS.boards.length;
const n3 = THREE_PLAYERS.boards.length;

const TEXT = {
  en: {
    title: "The fairest Catan boards for 3 and 4 players",
    description: `The ${n4} fairest Catan boards for 4 players and ${n3} for 3 players, ranked by how equal the players start. With layout, numbers and harbors.`,
    heading: "The fairest Catan boards",
    intro: `These boards give all players the most equal start we could find. Each scores at least ${MIN_SCORE} of 100 for fairness, has no 6 or 8 next to another, and uses the harbors printed on the frame of the base game.`,
    order:
      "They are ranked by the average gap in pips between the best and the worst placed player after setup, when everyone takes one of their three best free corners. Smaller is fairer.",
    toMethod: "How it works",
    section: (players: number) => `For ${players} players`,
    tested: (count: string, gap: string) => `Picked from ${count} boards tested. A random board has an average gap of ${gap} pips.`,
  },
  de: {
    title: "Die fairsten Catan-Bretter für 3 und 4 Spieler",
    description: `Die ${n4} fairsten Catan-Bretter für 4 Spieler und die ${n3} fairsten für 3, sortiert danach, wie gleich alle starten. Mit Aufbau, Zahlen und Häfen.`,
    heading: "Die fairsten Catan-Bretter",
    intro: `Auf diesen Brettern starten alle so gleich, wie wir es finden konnten. Jedes hat mindestens ${MIN_SCORE} von 100 Fairness-Punkten, keine 6 oder 8 liegt neben einer anderen, und die Häfen liegen wie auf dem Rahmen des Basisspiels.`,
    order:
      "Sortiert sind sie nach dem durchschnittlichen Abstand in Augen zwischen dem besten und dem schwächsten Spieler, wenn jeder eine seiner drei besten freien Kreuzungen nimmt. Kleiner ist fairer.",
    toMethod: "So messen wir das",
    section: (players: number) => `Für ${players} Spieler`,
    tested: (count: string, gap: string) =>
      `Ausgewählt aus ${count} getesteten Brettern. Auf einem zufälligen Brett beträgt der Abstand im Schnitt ${gap} Augen.`,
  },
};

export const rankingMetadata = (lang: Lang) =>
  pageMetadata(lang, PATHS.ranking, TEXT[lang].title, TEXT[lang].description);

export default function RankingView({ lang }: { lang: Lang }) {
  const t = TEXT[lang];
  const { gap, count } = formats(lang);
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: t.heading,
          numberOfItems: ALL_BOARDS.length,
          itemListElement: ALL_BOARDS.map((b, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: boardTitle(b, lang),
            url: `${SITE_URL}${pathsOf(b)[lang]}`,
          })),
        }}
      />
      <h1 className="text-4xl font-extrabold sm:text-5xl">{t.heading}</h1>
      <p className="mt-4 max-w-prose text-lg">{t.intro}</p>
      <p className="mt-3 max-w-prose text-muted">
        {t.order}{" "}
        <Link href={PATHS.method[lang]} className="link">
          {t.toMethod}
        </Link>
      </p>

      {FAIR_LISTS.map((list) => (
        <section key={list.players} className="mt-12">
          <h2 className="text-3xl font-bold">{t.section(list.players)}</h2>
          <p className="mt-1 max-w-prose text-muted">{t.tested(count(list.tested), gap(list.random.averageGap))}</p>
          <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {list.boards.map((b) => (
              <BoardCard key={b.rank} lang={lang} board={b} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
