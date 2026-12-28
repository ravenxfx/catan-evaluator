import RankingView, { rankingMetadata } from "@/views/ranking";

export const metadata = rankingMetadata("de");

export default function Page() {
  return <RankingView lang="de" />;
}
