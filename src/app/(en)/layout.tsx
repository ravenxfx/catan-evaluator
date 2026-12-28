import SiteShell from "@/components/SiteShell";
import { layoutMetadata } from "@/lib/site";
import "../globals.css";

export const metadata = layoutMetadata();

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteShell lang="en">{children}</SiteShell>;
}
