import type { Lang } from "../i18n.ts";
import { SCENARIO_IDS } from "./layouts.ts";
import type { FamilyId, ScenarioId } from "./layouts.ts";
import type { PlayerCount } from "./types.ts";

export const FAMILY_NAMES: Record<Lang, Record<FamilyId, string>> = {
  en: {
    base: "Base game",
    cities: "Cities & Knights",
    seafarers: "Seafarers",
    traders: "Traders & Barbarians",
    explorers: "Explorers & Pirates",
  },
  de: {
    base: "Basisspiel",
    cities: "Städte & Ritter",
    seafarers: "Seefahrer",
    traders: "Händler & Barbaren",
    explorers: "Entdecker & Piraten",
  },
};

/** Name as in the rulebook, and what is different about the setup. */
const TEXT: Record<Lang, Record<ScenarioId, [name: string, note: string]>> = {
  en: {
    base: ["Base game", ""],
    cities: ["Cities & Knights", "The second placement is a city, so its tiles count double."],
    "new-shores": ["Heading for New Shores", "Everyone starts on the main island. The small islands are mixed on their own; with 5 or 6 players they stay as in the rulebook."],
    islands: ["The Four Islands", "You may start on any island. Wood and sheep get no 2, 3, 11 or 12, as the rulebook asks."],
    fog: ["The Fog Islands", "Tiles marked with a question mark stay face down. Only the visible islands are mixed and scored."],
    desert: ["Through the Desert", "Everyone starts on the main island. The deserts keep their place."],
    tribe: ["The Forgotten Tribe", "Everyone starts on the large island. The small islands have no numbers and stay as they are."],
    cloth: ["Cloth for Catan", "Everyone places three settlements. The villages on the small islands stay as they are."],
    wonders: ["The Wonders of Catan", "Everyone starts on the large island. The corners at the desert and the straits are closed for the start, as in the rulebook."],
    "new-world": ["New World", "Islands and harbors change with every board."],
    fishing: ["Fishing on Catan", "A fish counts half as much as a resource card. The lake always lies inside the island."],
    rivers: ["Rivers of Catan", "The river tiles keep their place, only their numbers change. Swamps produce nothing. With 3 or 4 players the 2 shares a tile with the 12."],
    caravans: ["Merchant Trains", "The watering hole keeps its place and produces nothing."],
    barbarians: ["Barbarian Attack", "The numbers are fixed by the rulebook, only the terrain is mixed. The second placement is a city and counts double."],
    traders: ["Traders & Barbarians", "Castle, quarry and glassworks keep their place and produce nothing. The second placement is a city and counts double."],
    explorers: ["Starting island", "Only the starting island is known before the game. The numbers are fixed, the terrain is mixed. The first settlement is a harbor settlement on the east coast."],
  },
  de: {
    base: ["Basisspiel", ""],
    cities: ["Städte & Ritter", "Als Zweites setzt jeder eine Stadt, deshalb zählen ihre Felder doppelt."],
    "new-shores": ["Zu neuen Ufern", "Alle starten auf der Hauptinsel. Die kleinen Inseln werden für sich gemischt, bei 5 und 6 Spielern bleiben sie wie in der Anleitung."],
    islands: ["Die vier Inseln", "Ihr dürft auf jeder Insel starten. Holz und Wolle bekommen keine 2, 3, 11 oder 12, so will es die Anleitung."],
    fog: ["Ozeanien", "Felder mit Fragezeichen bleiben verdeckt. Gemischt und bewertet werden nur die sichtbaren Inseln."],
    desert: ["Durch die Wüste", "Alle starten auf der Hauptinsel. Die Wüsten bleiben an ihrem Platz."],
    tribe: ["Der vergessene Stamm", "Alle starten auf der großen Insel. Die kleinen Inseln haben keine Zahlen und bleiben, wie sie sind."],
    cloth: ["Stoffe für Catan", "Jeder setzt drei Siedlungen. Die Dörfer auf den kleinen Inseln bleiben, wie sie sind."],
    wonders: ["Die Catanischen Wunder", "Alle starten auf der großen Insel. Die Kreuzungen an der Wüste und an den Meerengen sind beim Start gesperrt, wie in der Anleitung."],
    "new-world": ["Neue Welt", "Inseln und Häfen wechseln mit jedem Brett."],
    fishing: ["Fischfang auf Catan", "Ein Fisch zählt halb so viel wie eine Rohstoffkarte. Der See liegt immer im Inneren der Insel."],
    rivers: ["Die Flüsse von Catan", "Die Flussfelder bleiben an ihrem Platz, nur ihre Zahlen wechseln. Sümpfe bringen nichts. Bei 3 und 4 Spielern liegt die 2 mit der 12 auf einem Feld."],
    caravans: ["Der Handelstross", "Die Wasserstelle bleibt an ihrem Platz und bringt nichts."],
    barbarians: ["Der Barbarenüberfall", "Die Zahlen gibt die Anleitung vor, gemischt wird nur die Landschaft. Als Zweites setzt jeder eine Stadt, sie zählt doppelt."],
    traders: ["Händler & Barbaren", "Burg, Steinbruch und Glashütte bleiben an ihrem Platz und bringen nichts. Als Zweites setzt jeder eine Stadt, sie zählt doppelt."],
    explorers: ["Startinsel", "Vor dem Spiel ist nur die Startinsel bekannt. Die Zahlen sind vorgegeben, die Landschaft wird gemischt. Die erste Siedlung ist eine Hafensiedlung an der Ostküste."],
  },
};

export function scenarioName(id: ScenarioId, lang: Lang, players: PlayerCount = 4): string {
  if (id === "islands" && players > 4) return lang === "de" ? "Die sechs Inseln" : "The Six Islands";
  return TEXT[lang][id][0];
}

/** New World has no fixed map, so there is nothing to copy a board onto. */
export const CHECKED_SCENARIOS: ScenarioId[] = SCENARIO_IDS.filter((id) => id !== "new-world");

export const scenarioNote = (id: ScenarioId, lang: Lang) => TEXT[lang][id][1];
