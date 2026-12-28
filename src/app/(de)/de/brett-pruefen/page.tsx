import { checkMetadata, CheckView } from "@/views/tools";

export const metadata = checkMetadata("de");

export default function Page() {
  return <CheckView lang="de" />;
}
