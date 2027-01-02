import { generatorMetadata, GeneratorView } from "@/views/tools";

export const metadata = generatorMetadata("de", "explorers");

export default function Page() {
  return <GeneratorView lang="de" id="explorers" />;
}
