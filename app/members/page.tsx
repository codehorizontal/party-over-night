import { MemberBoard } from "@/components/member-board";
import { PageJsonLd } from "@/components/page-json-ld";
import { getMembersBoard } from "@/lib/board";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/members");

export default async function MembersPage() {
  return <>
    <PageJsonLd path="/members" />
    <MemberBoard initial={await getMembersBoard()} />
  </>;
}
