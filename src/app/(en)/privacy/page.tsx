import { privacyMetadata, PrivacyView } from "@/views/legal";

export const metadata = privacyMetadata("en");

export default function Page() {
  return <PrivacyView lang="en" />;
}
