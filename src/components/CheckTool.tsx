"use client";

import { useSearchParams } from "next/navigation";
import BoardTool from "@/components/BoardTool";
import { decodeBoard } from "@/lib/catan/board";
import { isScenario, layoutFor } from "@/lib/catan/layouts";
import { CHECKED_SCENARIOS } from "@/lib/catan/scenarios";
import type { PlayerCount } from "@/lib/catan/types";
import type { Lang } from "@/lib/i18n";

/** The checker, opened with the board from the link if there is one. */
export default function CheckTool({ lang }: { lang: Lang }) {
  const params = useSearchParams();
  const code = params.get("board");
  const game = params.get("game");
  const scenario = isScenario(game) && CHECKED_SCENARIOS.includes(game) ? game : "base";
  const wanted = Number(params.get("players"));
  const players = ([3, 4, 5, 6].includes(wanted) ? wanted : 4) as PlayerCount;
  const board = decodeBoard(layoutFor(scenario, players), code);
  const key = `${scenario}-${players}-${code}`;
  return (
    <BoardTool
      lang={lang}
      key={key}
      mode="check"
      scenarios={CHECKED_SCENARIOS}
      initial={board ? { ...board, scenario, players } : undefined}
    />
  );
}
