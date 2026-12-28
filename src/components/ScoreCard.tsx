import type { Fairness } from "@/lib/catan/scoring";
import type { Lang } from "@/lib/i18n";

const KEYS = ["start", "resources", "numbers", "spread"] as const;

const TEXT = {
  en: {
    label: "Fairness score",
    parts: {
      start: ["Starting spots", "Do all players start equally strong?"],
      resources: ["Resources", "Is every resource about equally common?"],
      numbers: ["Numbers", "Are 6 and 8 apart, and equal numbers too?"],
      spread: ["Terrain", "Is no resource bunched together?"],
    },
    verdicts: ["Very fair", "Fair", "Uneven", "Lopsided"],
    result: (verdict: string, players: number) => `of 100. ${verdict} for ${players} players`,
    unfinished: "Fill every tile to see the score",
  },
  de: {
    label: "Fairness-Wertung",
    parts: {
      start: ["Startplätze", "Starten alle gleich stark?"],
      resources: ["Rohstoffe", "Kommt jeder Rohstoff etwa gleich oft?"],
      numbers: ["Zahlen", "Liegen 6 und 8 getrennt, gleiche Zahlen auch?"],
      spread: ["Landschaft", "Sind gleiche Felder gut verteilt?"],
    },
    verdicts: ["Sehr fair", "Fair", "Unausgewogen", "Sehr unausgewogen"],
    result: (verdict: string, players: number) => `von 100. ${verdict} für ${players} Spieler`,
    unfinished: "Belege alle Felder, dann siehst du die Wertung",
  },
};

const LIMITS = [90, 75, 55, 0];

export default function ScoreCard({ lang, fairness, players }: { lang: Lang; fairness: Fairness; players: number }) {
  const t = TEXT[lang];
  const { score, parts } = fairness;
  return (
    <section aria-label={t.label}>
      <div className="flex items-baseline gap-3" aria-live="polite">
        <span className="font-display text-5xl font-bold tabular-nums">{score ?? "–"}</span>
        <span className="text-lg text-muted">
          {score === null ? t.unfinished : t.result(t.verdicts[LIMITS.findIndex((l) => score >= l)], players)}
        </span>
      </div>
      {parts ? (
        <dl className="mt-4 space-y-3">
          {KEYS.map((key) => (
            <div key={key}>
              <div className="flex justify-between font-semibold">
                <dt>{t.parts[key][0]}</dt>
                <dd className="tabular-nums">{parts[key]}</dd>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-foam" aria-hidden>
                <div className="h-full rounded-full bg-sea" style={{ width: `${parts[key]}%` }} />
              </div>
              <p className="mt-1 text-sm text-muted">{t.parts[key][1]}</p>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
