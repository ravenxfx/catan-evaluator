import { generatorMetadata, GeneratorView } from "@/views/tools";

export const metadata = generatorMetadata("en", "explorers");

export default function Page() {
  return <GeneratorView lang="en" id="explorers" />;
}
