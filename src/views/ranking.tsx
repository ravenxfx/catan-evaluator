import Link from "next/link";
import BoardCard from "@/components/BoardCard";
import JsonLd from "@/components/JsonLd";
import Tabs from "@/components/Tabs";
import { boardTitle, formats, MIN_SCORE, pathsOf, RankingId, RANKINGS } from "@/lib/fairest";
import { Lang, PATHS } from "@/lib/i18n";
import { pageMetadata, SITE_URL } from "@/lib/site";

const sum = (id: RankingId) => RANKINGS[id].lists.reduce((n, l) => n + l.boards.length, 0);

const TEXT = {
  en: {
    pages: {
      base: {
        tab: "3–4 players",
        title: "The fairest Catan boards for 3 and 4 players",
        description: `The ${sum("base")} fairest Catan boards for 3 and 4 players, ranked by how equal the players start. With layout, numbers and harbors.`,
        heading: "The fairest Catan boards",
      },
      large: {
        tab: "5–6 players",
        title: "The fairest Catan boards for 5 and 6 players",
        description: `The ${sum("large")} fairest Catan boards for 5 and 6 players, ranked by how equal the players start. With layout, numbers and harbors.`,
        heading: "The fairest Catan boards for 5 and 6 players",
      },
      cities: {
        tab: "Cities & Knights",
        title: "The fairest boards for Catan Cities & Knights",
        description: `The ${sum("cities")} fairest boards for Cities & Knights with 3 and 4 players, where everyone starts with a settlement and a city.`,
        heading: "The fairest boards for Cities & Knights",
      },
    },
    rankings: "Rankings",
    intro: `These boards give all players the most equal start we could find. Each scores at least ${MIN_SCORE} of 100 for fairness, has no 6 or 8 next to another, and uses the harbors of the standard setup in the rulebook.`,
    order:
      "They are ranked by the average gap in pips between the best and the worst placed player after setup, when everyone takes one of their three best free corners. Smaller is fairer.",
    cities: "The city counts double, so the gaps are larger than in the base game.",
    toMethod: "How it works",
    section: (players: number) => `For ${players} players`,
    tested: (count: string, gap: string) => `Picked from ${count} boards tested. A random board has an average gap of ${gap} pips.`,
  },
  de: {
    pages: {
      base: {
        tab: "3 und 4 Spieler",
        title: "Die fairsten Catan-Bretter für 3 und 4 Spieler",
        description: `Die ${sum("base")} fairsten Catan-Bretter für 3 und 4 Spieler, sortiert danach, wie gleich alle starten. Mit Aufbau, Zahlen und Häfen.`,
        heading: "Die fairsten Catan-Bretter",
      },
      large: {
        tab: "5 und 6 Spieler",
        title: "Die fairsten Catan-Bretter für 5 und 6 Spieler",
        description: `Die ${sum("large")} fairsten Catan-Bretter für 5 und 6 Spieler, sortiert danach, wie gleich alle starten. Mit Aufbau, Zahlen und Häfen.`,
        heading: "Die fairsten Catan-Bretter für 5 und 6 Spieler",
      },
      cities: {
        tab: "Städte & Ritter",
        title: "Die fairsten Bretter für Städte & Ritter",
        description: `Die ${sum("cities")} fairsten Bretter für Städte & Ritter mit 3 und 4 Spielern, bei denen jeder mit Siedlung und Stadt startet.`,
        heading: "Die fairsten Bretter für Städte & Ritter",
      },
    },
    rankings: "Ranglisten",
    intro: `Auf diesen Brettern starten alle so gleich, wie wir es finden konnten. Jedes hat mindestens ${MIN_SCORE} von 100 Fairness-Punkten, keine 6 oder 8 liegt neben einer anderen, und die Häfen liegen wie im Standardaufbau der Anleitung.`,
    order:
      "Sortiert sind sie nach dem durchschnittlichen Abstand in Augen zwischen dem besten und dem schwächsten Spieler, wenn jeder eine seiner drei besten freien Kreuzungen nimmt. Kleiner ist fairer.",
    cities: "Die Stadt zählt doppelt, deshalb sind die Abstände größer als im Basisspiel.",
    toMethod: "So messen wir das",
    section: (players: number) => `Für ${players} Spieler`,
    tested: (count: string, gap: string) =>
      `Ausgewählt aus ${count} getesteten Brettern. Auf einem zufälligen Brett beträgt der Abstand im Schnitt ${gap} Augen.`,
  },
};

export function rankingMetadata(lang: Lang, id: RankingId = "base") {
  const { title, description } = TEXT[lang].pages[id];
  return pageMetadata(lang, RANKINGS[id].paths, title, description);
}

export const rankingName = (id: RankingId, lang: Lang) => TEXT[lang].pages[id].tab;

export default function RankingView({ lang, id = "base" }: { lang: Lang; id?: RankingId }) {
  const t = TEXT[lang];
  const { heading } = t.pages[id];
  const { lists } = RANKINGS[id];
  const boards = lists.flatMap((l) => l.boards);
  const { gap, count } = formats(lang);
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: heading,
          numberOfItems: boards.length,
          itemListElement: boards.map((b, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: boardTitle(b, lang),
            url: `${SITE_URL}${pathsOf(b)[lang]}`,
          })),
        }}
      />
      <h1 className="text-4xl font-extrabold sm:text-5xl">{heading}</h1>
      <p className="mt-4 max-w-prose text-lg">{t.intro}</p>
      <p className="mt-3 max-w-prose text-muted">
        {t.order} {id === "cities" ? `${t.cities} ` : null}
        <Link href={PATHS.method[lang]} className="link">
          {t.toMethod}
        </Link>
      </p>

      <div className="mt-8">
        <Tabs
          label={t.rankings}
          tabs={(Object.keys(RANKINGS) as RankingId[]).map((r) => ({
            href: RANKINGS[r].paths[lang],
            text: rankingName(r, lang),
            current: r === id,
          }))}
        />
      </div>

      {lists.map((list, i) => (
        <section key={list.players} className={i ? "mt-12" : undefined}>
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
