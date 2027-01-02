import RankingView, { rankingMetadata } from "@/views/ranking";

export const metadata = rankingMetadata("de", "cities");

export default function Page() {
  return <RankingView lang="de" id="cities" />;
}
