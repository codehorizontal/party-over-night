"use server";

import { randomUUID } from "node:crypto";
import { matchesCode, newSession, startOrganizerSession, viewer, writeSessionCookie } from "@/lib/board";
import { isCandidate, todayInVietnam } from "@/lib/calendar";
import { database, transaction } from "@/lib/db";
import { MAX_AVATAR_BYTES, normalizeNickname, sniffImage, validateProfile } from "@/lib/members";
import { isVenue } from "@/lib/venues";

type Result = { ok: true } | { ok: false; message: string };

class UserError extends Error {}

async function run(operation: () => Promise<void>): Promise<Result> {
  try {
    await operation();
    return { ok: true };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, message: error.message };
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      return { ok: false, message: "Biệt danh này đã được dùng. Bạn thử thêm một chữ hoặc số nhé." };
    }
    console.error("Calendar operation failed", error);
    return { ok: false, message: "Chưa lưu được thay đổi. Bạn thử lại nhé." };
  }
}

export async function joinGroup(name: string, code: string) {
  return run(async () => {
    if (!matchesCode(code, process.env.INVITE_CODE)) throw new UserError("Mã mời không hợp lệ. Kiểm tra lại link của nhóm nhé.");
    const normalized = normalizeNickname(name);
    if (!normalized) throw new UserError("Biệt danh cần từ 2 đến 32 ký tự.");
    if ((await viewer()).member) return;

    const memberId = randomUUID();
    const session = newSession();
    await transaction(async (client) => {
      await client.query("INSERT INTO members (id, name, name_key) VALUES ($1, $2, $3)", [memberId, normalized, normalized.toLocaleLowerCase("vi")]);
      await client.query("INSERT INTO sessions (token_hash, member_id, expires_at) VALUES ($1, $2, $3)", [session.tokenHash, memberId, session.expires]);
    });
    await writeSessionCookie("member", session.token, session.expires);
  });
}

export async function organizerLogin(code: string) {
  return run(async () => {
    if (!matchesCode(code, process.env.ADMIN_CODE)) throw new UserError("Mã người tổ chức không đúng.");
    if (!(await viewer()).isOrganizer) await startOrganizerSession();
  });
}

export async function updateProfile(formData: FormData) {
  return run(async () => {
    const { member } = await viewer();
    if (!member) throw new UserError("Bạn cần tham gia nhóm trước khi sửa hồ sơ.");
    if (!(formData instanceof FormData)) throw new UserError("Hồ sơ không hợp lệ.");

    const name = normalizeNickname(formData.get("name"));
    if (!name) throw new UserError("Biệt danh cần từ 2 đến 32 ký tự.");
    const profile = validateProfile({ fullName: formData.get("fullName"), bio: formData.get("bio"), birthday: formData.get("birthday") });
    if (!profile.ok) throw new UserError(profile.message);

    const file = formData.get("avatar");
    if (file !== null && !(file instanceof File)) throw new UserError("Ảnh đại diện không hợp lệ.");
    if (file && file.size > MAX_AVATAR_BYTES) throw new UserError("Ảnh đại diện cần nhỏ hơn hoặc bằng 300 KB.");
    const avatar = file?.size ? Buffer.from(await file.arrayBuffer()) : null;
    const avatarType = avatar ? sniffImage(avatar) : null;
    if (avatar && !avatarType) throw new UserError("Ảnh đại diện cần có định dạng WebP, JPEG hoặc PNG.");
    const changeAvatar = Boolean(avatar) || formData.get("removeAvatar") === "1";

    await database().query(
      `UPDATE members SET name = $2, name_key = $3, full_name = $4, bio = $5, birthday = $6,
        avatar = CASE WHEN $7 THEN $8 ELSE avatar END,
        avatar_type = CASE WHEN $7 THEN $9 ELSE avatar_type END,
        avatar_updated_at = CASE WHEN NOT $7 THEN avatar_updated_at WHEN $8::bytea IS NOT NULL THEN now() END
        WHERE id = $1`,
      [member.id, name, name.toLocaleLowerCase("vi"), profile.fullName, profile.bio, profile.birthday, changeAvatar, avatar, avatarType],
    );
  });
}

export async function saveBallot(date: string, status: "available" | "busy" | null, note: string) {
  return run(async () => {
    const { member } = await viewer();
    if (!member) throw new UserError("Bạn cần tham gia nhóm trước khi bình chọn.");
    if (typeof date !== "string" || !isCandidate(date)) throw new UserError("Ngày này không mở bình chọn.");
    if (status !== null && status !== "available" && status !== "busy") throw new UserError("Lựa chọn không hợp lệ.");
    if (typeof note !== "string" || [...note].length > 240 || note.includes("\0")) throw new UserError("Ghi chú cần ngắn hơn 241 ký tự.");
    await transaction(async (client) => {
      const { rows: [event] } = await client.query("SELECT selected_date FROM event WHERE id = 1 FOR UPDATE");
      if (event.selected_date) throw new UserError("Nhóm đã chốt lịch. Bình chọn đã khóa.");
      if (date < todayInVietnam()) throw new UserError("Ngày này đã qua.");

      if (status === null) {
        await client.query("DELETE FROM ballots WHERE member_id = $1 AND day = $2", [member.id, date]);
      } else {
        await client.query(
          `INSERT INTO ballots (member_id, day, status, note) VALUES ($1, $2, $3, $4)
           ON CONFLICT (member_id, day) DO UPDATE SET status = excluded.status, note = excluded.note`,
          [member.id, date, status, status === "busy" ? note.trim() : ""],
        );
      }
    });
  });
}

export async function finalizeEvent(date: string) {
  return run(async () => {
    if (!(await viewer()).isOrganizer) throw new UserError("Chỉ người tổ chức mới có thể chốt kèo.");
    if (typeof date !== "string" || !isCandidate(date)) throw new UserError("Hãy chọn một ngày mở bình chọn.");
    await transaction(async (client) => {
      const { rows: [event] } = await client.query<{ selected_date: string | null }>("SELECT selected_date::text FROM event WHERE id = 1 FOR UPDATE");
      if (event.selected_date === date) return;
      if (event.selected_date) throw new UserError("Nhóm đã chốt một ngày khác.");
      if (date < todayInVietnam()) throw new UserError("Ngày này đã qua.");
      await client.query("UPDATE event SET selected_date = $1, finalized_at = now() WHERE id = 1", [date]);
    });
  });
}

export async function saveVenueVote(venueId: string | null) {
  return run(async () => {
    const { member } = await viewer();
    if (!member) throw new UserError("Bạn cần tham gia nhóm trước khi bình chọn.");
    if (venueId !== null && !isVenue(venueId)) throw new UserError("Quán này không mở bình chọn.");
    await transaction(async (client) => {
      const { rows: [event] } = await client.query<{ selected_venue: string | null }>("SELECT selected_venue FROM event WHERE id = 1 FOR UPDATE");
      if (event.selected_venue) throw new UserError("Nhóm đã chốt quán. Bình chọn đã khóa.");

      if (venueId === null) {
        await client.query("DELETE FROM venue_votes WHERE member_id = $1", [member.id]);
      } else {
        await client.query(
          `INSERT INTO venue_votes (member_id, venue) VALUES ($1, $2)
           ON CONFLICT (member_id) DO UPDATE SET venue = excluded.venue`,
          [member.id, venueId],
        );
      }
    });
  });
}

export async function finalizeVenue(venueId: string) {
  return run(async () => {
    if (!(await viewer()).isOrganizer) throw new UserError("Chỉ người tổ chức mới có thể chốt quán.");
    if (!isVenue(venueId)) throw new UserError("Hãy chọn một quán trong danh sách.");
    await transaction(async (client) => {
      const { rows: [event] } = await client.query<{ selected_venue: string | null }>("SELECT selected_venue FROM event WHERE id = 1 FOR UPDATE");
      if (event.selected_venue === venueId) return;
      if (event.selected_venue) throw new UserError("Nhóm đã chốt một quán khác.");
      await client.query("UPDATE event SET selected_venue = $1, venue_finalized_at = now() WHERE id = 1", [venueId]);
    });
  });
}
