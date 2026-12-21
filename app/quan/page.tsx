import type { Metadata } from "next";
import { VenueBoard } from "@/components/venue-board";
import { getVenueBoard } from "@/lib/board";

export const metadata: Metadata = {
  title: "Đi quán nào? · Kèo Cuối Năm",
  description: "Xem các quán được đề xuất và bình chọn chỗ gặp mặt cùng cả nhóm.",
};

export default async function VenuePage() {
  return <VenueBoard initial={await getVenueBoard()} />;
}
