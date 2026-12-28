import { checkMetadata, CheckView } from "@/views/tools";

export const metadata = checkMetadata("en");

export default function Page() {
  return <CheckView lang="en" />;
}
