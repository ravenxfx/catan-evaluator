import { generatorMetadata, GeneratorView } from "@/views/tools";

export const metadata = generatorMetadata("en", "seafarers");

export default function Page() {
  return <GeneratorView lang="en" id="seafarers" />;
}
