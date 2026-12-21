import { CalendarBoard } from "@/components/calendar-board";
import { getBoard } from "@/lib/board";

export default async function Home() {
  return <CalendarBoard initialBoard={await getBoard()} />;
}
