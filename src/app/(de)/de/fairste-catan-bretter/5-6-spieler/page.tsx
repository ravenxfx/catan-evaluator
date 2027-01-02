import RankingView, { rankingMetadata } from "@/views/ranking";

export const metadata = rankingMetadata("de", "large");

export default function Page() {
  return <RankingView lang="de" id="large" />;
}
