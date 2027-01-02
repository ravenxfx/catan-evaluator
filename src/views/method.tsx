import Link from "next/link";
import { SAMPLED_SETUPS } from "@/lib/catan/scoring";
import { formats, FOUR_PLAYERS, MIN_SCORE, THREE_PLAYERS } from "@/lib/fairest";
import { Lang, PATHS } from "@/lib/i18n";
import { pageMetadata } from "@/lib/site";

const four = FOUR_PLAYERS;
const best = four.boards[0];

const TEXT = {
  en: {
    title: "What makes a Catan board fair, and how we measure it",
    description:
      "A fair Catan board gives every player an equally strong start. How the fairness score and the ranking of the fairest boards are calculated.",
    heading: "What makes a Catan board fair",
  },
  de: {
    title: "Wann ist ein Catan-Brett fair? So messen wir es",
    description:
      "Ein faires Catan-Brett gibt allen Spielern einen gleich starken Start. So entstehen die Fairness-Wertung und die Rangliste der fairsten Bretter.",
    heading: "Wann ist ein Catan-Brett fair?",
  },
};

export const methodMetadata = (lang: Lang) =>
  pageMetadata(lang, PATHS.method, TEXT[lang].title, TEXT[lang].description);

export default function MethodView({ lang }: { lang: Lang }) {
  return (
    <article className="max-w-prose space-y-4 [&_h2]:pt-6 [&_h2]:text-2xl [&_h2]:font-bold">
      <h1 className="text-4xl font-extrabold">{TEXT[lang].heading}</h1>
      {lang === "de" ? <German /> : <English />}
    </article>
  );
}

function Parts({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return (
    <table className="w-full text-left">
      <thead>
        <tr className="border-b-2 border-ink">
          {columns.map((c) => (
            <th key={c} className="py-2 pr-4">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, points, text]) => (
          <tr key={name} className="border-b border-line align-top">
            <th className="py-2 pr-4 font-semibold">{name}</th>
            <td className="py-2 pr-4 tabular-nums">{points}</td>
            <td className="py-2">{text}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function English() {
  const { gap, count, percent } = formats("en");
  return (
    <>
      <p className="text-lg">
        A Catan board is fair when every player gets an equally strong start, no matter who places first. Even resources help,
        but they are not enough: what counts is which corners are left when it is your turn.
      </p>

      <h2>How is the fairness score calculated?</h2>
      <p>The score goes from 0 to 100 and has four parts.</p>
      <Parts
        columns={["Part", "Points", "What it checks"]}
        rows={[
          ["Starting spots", "40", "Players place in the usual order, 1-2-3-4-4-3-2-1, and always take the best free corner. The closer their totals, the better."],
          ["Resources", "25", "The pips of wood, brick, sheep, wheat and ore should be about equal."],
          ["Numbers", "20", "6 and 8 must not touch each other, and equal numbers should not either."],
          ["Terrain", "15", "Two equal tiles side by side are fine. Larger clusters cost points."],
        ]}
      />
      <p>
        A board with two red numbers (6 or 8) side by side can never reach 90. A random board for 4 players scores{" "}
        {four.random.score} on average.
      </p>

      <h2>What is a corner worth?</h2>
      <p>
        We add up the pips of the tiles around it, the dots under each number. Different resources give a small bonus, and
        corners at the coast or the desert count less. A 3:1 harbor adds 1.5 points. A 2:1 harbor adds half a point for every
        pip of its resource that the player owns.
      </p>

      <h2>How are the fairest boards ranked?</h2>
      <p>
        Many boards reach a score of {MIN_SCORE} or more, so we put those through a harder test. Real players do not always
        take the very best corner. We therefore play every setup in which each player takes one of their three best free
        corners: 6,561 setups for 4 players and 729 for 3. With 5 or 6 players there are too many, so we play the same{" "}
        {count(SAMPLED_SETUPS)} of them on every board. The board with the smallest average gap in pips between the best
        and the worst placed player wins.
      </p>
      <p>
        We tested {count(four.tested)} boards for 4 players and {count(THREE_PLAYERS.tested)} for 3. On the{" "}
        <Link href={PATHS.ranking.en} className="link">
          best board for 4 players
        </Link>{" "}
        the average gap is {gap(best.averageGap)} pips. Across {count(four.random.boards)} random boards it is{" "}
        {gap(four.random.averageGap)}. A gap of 5 pips or more comes up in {percent(best.lopsided)} of setups, compared with{" "}
        {percent(four.random.lopsided)}.
      </p>

      <h2>What does the score leave out?</h2>
      <p>
        It only looks at the start. Dice, trading, roads, development cards and the robber are not included, and the weights
        are our own judgment. There may also be fairer boards we have not found: there are far too many to test them all.
      </p>

      <h2>Which version of Catan is this for?</h2>
      <p>
        The base game, the extension for 5 and 6 players, and the expansions Seafarers, Cities &amp; Knights, Traders &amp;
        Barbarians and Explorers &amp; Pirates. The layouts follow the 2025 rulebooks. Older editions can differ in a few places.
      </p>

      <h2>What is different in the expansions?</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>If the second placement is a city, its tiles count double.</li>
        <li>In Seafarers only the corners where the scenario lets you start count.</li>
        <li>A gold field counts like a resource of its own and never gets a 6 or 8.</li>
        <li>Fish count half as much as a resource card.</li>
        <li>Tiles that are face down at the start are left out.</li>
      </ul>
      <p>Commodities, ships, knights and special victory points are not part of the score.</p>
    </>
  );
}

function German() {
  const { gap, count, percent } = formats("de");
  return (
    <>
      <p className="text-lg">
        Ein Catan-Brett ist fair, wenn alle gleich stark starten, egal wer zuerst setzt. Ausgewogene Rohstoffe helfen, reichen
        aber nicht: Entscheidend ist, welche Kreuzungen noch frei sind, wenn du an der Reihe bist.
      </p>

      <h2>Wie entsteht die Fairness-Wertung?</h2>
      <p>Die Wertung reicht von 0 bis 100 Punkten und hat vier Teile.</p>
      <Parts
        columns={["Teil", "Punkte", "Was geprüft wird"]}
        rows={[
          ["Startplätze", "40", "Alle setzen in der üblichen Reihenfolge 1-2-3-4-4-3-2-1 und nehmen immer die beste freie Kreuzung. Je näher die Summen beieinanderliegen, desto besser."],
          ["Rohstoffe", "25", "Holz, Lehm, Wolle, Getreide und Erz sollen etwa gleich viele Augen haben."],
          ["Zahlen", "20", "6 und 8 dürfen sich nicht berühren, gleiche Zahlen möglichst auch nicht."],
          ["Landschaft", "15", "Zwei gleiche Felder nebeneinander sind in Ordnung. Größere Gruppen kosten Punkte."],
        ]}
      />
      <p>
        Liegen zwei rote Zahlen (6 oder 8) nebeneinander, sind 90 Punkte nicht mehr erreichbar. Ein zufälliges Brett für 4
        Spieler kommt im Schnitt auf {four.random.score}.
      </p>

      <h2>Was ist eine Kreuzung wert?</h2>
      <p>
        Wir zählen die Augen der angrenzenden Felder zusammen, also die kleinen Punkte unter den Zahlen. Verschiedene Rohstoffe
        geben einen kleinen Bonus, Kreuzungen an der Küste oder an der Wüste zählen weniger. Ein 3:1-Hafen bringt 1,5 Punkte.
        Ein 2:1-Hafen bringt einen halben Punkt für jedes Auge, das der Spieler auf diesem Rohstoff hat.
      </p>

      <h2>Wie entsteht die Rangliste der fairsten Bretter?</h2>
      <p>
        Viele Bretter erreichen {MIN_SCORE} Punkte oder mehr. Sie müssen deshalb durch einen strengeren Test, denn am Tisch
        nimmt nicht jeder immer die allerbeste Kreuzung. Wir spielen alle Startaufstellungen durch, bei denen jeder eine seiner
        drei besten freien Kreuzungen nimmt: 6.561 bei 4 Spielern und 729 bei 3. Bei 5 und 6 Spielern sind es zu viele, dort
        spielen wir auf jedem Brett dieselben {count(SAMPLED_SETUPS)} durch. Vorn liegt das Brett, auf dem der beste und
        der schwächste Spieler im Schnitt die wenigsten Augen auseinanderliegen.
      </p>
      <p>
        Getestet haben wir {count(four.tested)} Bretter für 4 Spieler und {count(THREE_PLAYERS.tested)} für 3. Auf dem{" "}
        <Link href={PATHS.ranking.de} className="link">
          fairsten Brett für 4 Spieler
        </Link>{" "}
        beträgt der Abstand im Schnitt {gap(best.averageGap)} Augen, auf {count(four.random.boards)} zufälligen Brettern{" "}
        {gap(four.random.averageGap)}. Mindestens 5 Augen Abstand gibt es dort in {percent(best.lopsided)} der Aufstellungen,
        auf zufälligen Brettern in {percent(four.random.lopsided)}.
      </p>

      <h2>Was erfasst die Wertung nicht?</h2>
      <p>
        Sie betrachtet nur den Start. Würfelglück, Handel, Straßen, Entwicklungskarten und der Räuber fehlen, und die
        Gewichtung ist unsere eigene Einschätzung. Es kann auch fairere Bretter geben, die wir nicht gefunden haben: Alle zu
        testen ist unmöglich.
      </p>

      <h2>Für welche Catan-Version gilt das?</h2>
      <p>
        Für das Basisspiel, die Ergänzung für 5 und 6 Spieler und die Erweiterungen Seefahrer, Städte &amp; Ritter, Händler &amp;
        Barbaren und Entdecker &amp; Piraten. Der Aufbau folgt den Anleitungen von 2025. Ältere Ausgaben können an einzelnen
        Stellen abweichen.
      </p>

      <h2>Was ist bei den Erweiterungen anders?</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>Setzt jeder als Zweites eine Stadt, zählen ihre Felder doppelt.</li>
        <li>Bei Seefahrer zählen nur die Kreuzungen, auf denen ihr im Szenario starten dürft.</li>
        <li>Ein Goldfeld zählt wie ein eigener Rohstoff und bekommt nie eine 6 oder 8.</li>
        <li>Fische zählen halb so viel wie eine Rohstoffkarte.</li>
        <li>Felder, die zu Beginn verdeckt liegen, bleiben außen vor.</li>
      </ul>
      <p>Handelswaren, Schiffe, Ritter und besondere Siegpunkte gehen nicht in die Wertung ein.</p>
    </>
  );
}
