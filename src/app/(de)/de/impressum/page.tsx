import { noticeMetadata, NoticeView } from "@/views/legal";

export const metadata = noticeMetadata("de");

export default function Page() {
  return <NoticeView lang="de" />;
}
