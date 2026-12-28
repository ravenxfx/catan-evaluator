import BoardView, { boardMetadata, boardParams, BoardProps } from "@/views/board";

export const dynamicParams = false;

export const generateStaticParams = () => boardParams("en");

export const generateMetadata = (props: BoardProps) => boardMetadata("en", props);

export default function Page({ params }: BoardProps) {
  return <BoardView lang="en" params={params} />;
}
