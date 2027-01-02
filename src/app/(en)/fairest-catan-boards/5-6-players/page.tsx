import RankingView, { rankingMetadata } from "@/views/ranking";

export const metadata = rankingMetadata("en", "large");

export default function Page() {
  return <RankingView lang="en" id="large" />;
}
