import HomeView, { homeMetadata } from "@/views/home";

export const metadata = homeMetadata("de");

export default function Page() {
  return <HomeView lang="de" />;
}
