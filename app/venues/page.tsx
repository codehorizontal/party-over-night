import { PageJsonLd } from "@/components/page-json-ld";
import { VenueBoard } from "@/components/venue-board";
import { getVenueBoard } from "@/lib/board";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/venues");

export default async function VenuePage() {
  return <>
    <PageJsonLd path="/venues" />
    <VenueBoard initial={await getVenueBoard()} />
  </>;
}
