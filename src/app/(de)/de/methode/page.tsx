import MethodView, { methodMetadata } from "@/views/method";

export const metadata = methodMetadata("de");

export default function Page() {
  return <MethodView lang="de" />;
}
