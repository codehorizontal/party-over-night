import { CalendarBoard } from "@/components/calendar-board";
import { PageJsonLd } from "@/components/page-json-ld";
import { getBoard } from "@/lib/board";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/organizer");

export default async function OrganizerPage() {
  return <>
    <PageJsonLd path="/organizer" />
    <CalendarBoard initialBoard={await getBoard()} organizerEntry />
  </>;
}
