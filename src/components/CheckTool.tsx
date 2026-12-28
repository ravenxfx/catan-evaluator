"use client";

import { useSearchParams } from "next/navigation";
import BoardTool from "@/components/BoardTool";
import { decodeBoard } from "@/lib/catan/board";
import type { Lang } from "@/lib/i18n";

/** The checker, opened with the board from the link if there is one. */
export default function CheckTool({ lang }: { lang: Lang }) {
  const params = useSearchParams();
  const code = params.get("board");
  const board = decodeBoard(code);
  const players = params.get("players") === "3" ? 3 : 4;
  return <BoardTool lang={lang} key={code} mode="check" initial={board ? { ...board, players } : undefined} />;
}
