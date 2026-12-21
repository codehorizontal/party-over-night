import type { Metadata } from "next";
import { MemberBoard } from "@/components/member-board";
import { getMembersBoard } from "@/lib/board";

export const metadata: Metadata = {
  title: "Thành viên · Kèo Cuối Năm",
};

export default async function MembersPage() {
  return <MemberBoard initial={await getMembersBoard()} />;
}
