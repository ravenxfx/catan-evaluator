import { generatorMetadata, GeneratorView } from "@/views/tools";

export const metadata = generatorMetadata("en");

export default function Page() {
  return <GeneratorView lang="en" />;
}
