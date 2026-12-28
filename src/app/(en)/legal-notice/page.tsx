import { noticeMetadata, NoticeView } from "@/views/legal";

export const metadata = noticeMetadata("en");

export default function Page() {
  return <NoticeView lang="en" />;
}
