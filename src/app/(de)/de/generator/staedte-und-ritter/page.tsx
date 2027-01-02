import { generatorMetadata, GeneratorView } from "@/views/tools";

export const metadata = generatorMetadata("de", "cities");

export default function Page() {
  return <GeneratorView lang="de" id="cities" />;
}
