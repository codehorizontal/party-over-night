import { getMembersBoard } from "@/lib/board";

export async function GET() {
  return Response.json(await getMembersBoard(), { headers: { "Cache-Control": "private, no-store" } });
}
