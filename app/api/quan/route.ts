import { getVenueBoard } from "@/lib/board";

export async function GET() {
  return Response.json(await getVenueBoard(), { headers: { "Cache-Control": "private, no-store" } });
}
