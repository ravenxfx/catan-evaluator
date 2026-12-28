import RankingView, { rankingMetadata } from "@/views/ranking";

export const metadata = rankingMetadata("en");

export default function Page() {
  return <RankingView lang="en" />;
}
