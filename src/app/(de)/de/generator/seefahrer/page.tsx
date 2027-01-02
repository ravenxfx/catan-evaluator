import { generatorMetadata, GeneratorView } from "@/views/tools";

export const metadata = generatorMetadata("de", "seafarers");

export default function Page() {
  return <GeneratorView lang="de" id="seafarers" />;
}
