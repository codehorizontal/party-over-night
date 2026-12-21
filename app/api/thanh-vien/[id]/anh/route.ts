import { viewer } from "@/lib/board";
import { database } from "@/lib/db";
import type { AvatarType } from "@/lib/members";

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function missingAvatar() {
  return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return missingAvatar();
  const { member, isOrganizer } = await viewer();
  if (!member && !isOrganizer) return missingAvatar();

  const { rows: [image] } = await database().query<{ avatar: Buffer | null; avatar_type: AvatarType | null }>(
    "SELECT avatar, avatar_type FROM members WHERE id = $1",
    [id],
  );
  if (!image?.avatar || !image.avatar_type) return missingAvatar();

  return new Response(new Uint8Array(image.avatar), {
    headers: {
      "Content-Type": image.avatar_type,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      Vary: "Cookie",
    },
  });
}
