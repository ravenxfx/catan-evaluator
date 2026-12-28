import { privacyMetadata, PrivacyView } from "@/views/legal";

export const metadata = privacyMetadata("de");

export default function Page() {
  return <PrivacyView lang="de" />;
}
