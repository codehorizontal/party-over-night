import { CalendarBoard } from "@/components/calendar-board";
import { PageJsonLd } from "@/components/page-json-ld";
import { getBoard } from "@/lib/board";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/");

export default async function Home() {
  return <>
    <PageJsonLd path="/" />
    <CalendarBoard initialBoard={await getBoard()} />
  </>;
}
