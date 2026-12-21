import { getBoard } from "@/lib/board";

export async function GET() {
  return Response.json(await getBoard(), { headers: { "Cache-Control": "private, no-store" } });
}
