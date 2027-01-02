import { generatorMetadata, GeneratorView } from "@/views/tools";

export const metadata = generatorMetadata("de", "large");

export default function Page() {
  return <GeneratorView lang="de" id="large" />;
}
