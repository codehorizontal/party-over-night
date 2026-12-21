import { END_DATE, START_DATE, todayInVietnam } from "./calendar.ts";

export const MIN_BIRTHDAY = "1940-01-01";
export const MAX_AVATAR_BYTES = 300 * 1024;

export type MemberIdentity = { id: string; name: string; avatarUrl?: string | null };
type MonthDay = `${number}-${number}`;

export type MemberCard = {
  id: string;
  name: string;
  fullName: string;
  bio: string;
  birthday: MonthDay | null;
  avatarUrl: string | null;
};

export type MemberProfile = Omit<MemberCard, "birthday"> & { birthday: string | null };

export type MembersBoard = {
  member: MemberIdentity | null;
  isOrganizer: boolean;
  inviteCode: string | null;
  members: MemberCard[];
  profile: MemberProfile | null;
};

export function normalizeNickname(raw: unknown) {
  if (typeof raw !== "string" || raw.length > 128 || /[\p{Cc}\p{Cf}]/u.test(raw)) return null;
  const name = raw.normalize("NFC").trim().replace(/\s+/g, " ");
  const length = [...name].length;
  return length >= 2 && length <= 32 ? name : null;
}

function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

type ProfileValues = Pick<MemberProfile, "fullName" | "bio" | "birthday">;
type ProfileValidation = ({ ok: true } & ProfileValues) | { ok: false; message: string };

export function validateProfile(input: { fullName: unknown; bio: unknown; birthday: unknown }): ProfileValidation {
  const fullName = typeof input.fullName === "string" ? input.fullName.normalize("NFC").trim().replace(/\s+/g, " ") : null;
  if (fullName === null || [...fullName].length > 60 || /\p{Cc}/u.test(fullName)) {
    return { ok: false, message: "Họ và tên cần tối đa 60 ký tự." };
  }

  const bio = typeof input.bio === "string" ? input.bio.normalize("NFC").replace(/\r\n?/g, "\n").trim() : null;
  if (bio === null || [...bio].length > 160 || bio.includes("\0")) {
    return { ok: false, message: "Giới thiệu cần tối đa 160 ký tự." };
  }

  const birthday = typeof input.birthday === "string" ? input.birthday.trim() : input.birthday;
  if (birthday === "" || birthday === null) return { ok: true, fullName, bio, birthday: null };
  if (typeof birthday !== "string" || !isIsoDate(birthday) || birthday < MIN_BIRTHDAY || birthday > todayInVietnam()) {
    return { ok: false, message: "Ngày sinh không hợp lệ. Hãy chọn ngày từ 01/01/1940 đến hôm nay." };
  }
  return { ok: true, fullName, bio, birthday };
}

export type AvatarType = "image/webp" | "image/jpeg" | "image/png";

export function sniffImage(bytes: Uint8Array): AvatarType | null {
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte)) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if ([0x52, 0x49, 0x46, 0x46].every((byte, index) => bytes[index] === byte)
    && [0x57, 0x45, 0x42, 0x50].every((byte, index) => bytes[index + 8] === byte)) return "image/webp";
  return null;
}

export function birthdayLabel(monthDay: MonthDay) {
  const [month, day] = monthDay.split("-");
  return `${day}/${month}`;
}

export function birthdayInEventWindow(monthDay: MonthDay) {
  if (!isIsoDate(`2000-${monthDay}`)) return false;
  const start = START_DATE.slice(5);
  const end = END_DATE.slice(5);
  return start <= end ? monthDay >= start && monthDay <= end : monthDay >= start || monthDay <= end;
}
