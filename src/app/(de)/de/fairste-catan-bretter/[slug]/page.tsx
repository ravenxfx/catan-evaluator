import BoardView, { boardMetadata, boardParams, BoardProps } from "@/views/board";

export const dynamicParams = false;

export const generateStaticParams = () => boardParams("de");

export const generateMetadata = (props: BoardProps) => boardMetadata("de", props);

export default function Page({ params }: BoardProps) {
  return <BoardView lang="de" params={params} />;
}
