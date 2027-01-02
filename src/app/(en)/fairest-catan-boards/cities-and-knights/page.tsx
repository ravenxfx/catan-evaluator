import RankingView, { rankingMetadata } from "@/views/ranking";

export const metadata = rankingMetadata("en", "cities");

export default function Page() {
  return <RankingView lang="en" id="cities" />;
}
