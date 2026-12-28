import Link from "next/link";
import BoardSvg from "@/components/BoardSvg";
import { describeBoard } from "@/lib/catan/board";
import { STANDARD_HARBORS } from "@/lib/catan/types";
import { boardTitle, FairBoard, formats, pathsOf } from "@/lib/fairest";
import type { Lang } from "@/lib/i18n";

export default function BoardCard({ lang, board }: { lang: Lang; board: FairBoard }) {
  const gap = formats(lang).gap(board.averageGap);
  return (
    <Link href={pathsOf(board)[lang]} className="group block">
      <div className="rounded-2xl bg-sea p-2 transition-colors group-hover:bg-seadeep">
        <BoardSvg
          lang={lang}
          tiles={board.tiles}
          harbors={STANDARD_HARBORS}
          label={`${boardTitle(board, lang)}. ${describeBoard(board.tiles, lang)}`}
        />
      </div>
      <h3 className="mt-3 text-xl font-bold group-hover:underline">
        {lang === "de" ? `Brett Nr. ${board.rank}` : `Board #${board.rank}`}
      </h3>
      <p className="text-muted">
        {lang === "de"
          ? `${board.score} von 100 Punkten, im Schnitt ${gap} Augen Abstand`
          : `Score ${board.score} of 100, average gap ${gap} pips`}
      </p>
    </Link>
  );
}
