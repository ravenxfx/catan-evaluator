import MethodView, { methodMetadata } from "@/views/method";

export const metadata = methodMetadata("en");

export default function Page() {
  return <MethodView lang="en" />;
}
