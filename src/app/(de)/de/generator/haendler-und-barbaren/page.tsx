import { generatorMetadata, GeneratorView } from "@/views/tools";

export const metadata = generatorMetadata("de", "traders");

export default function Page() {
  return <GeneratorView lang="de" id="traders" />;
}
