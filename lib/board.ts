import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { type Ballot, type Board, todayInVietnam } from "@/lib/calendar";
import { database } from "@/lib/db";
import type { MemberCard, MembersBoard } from "@/lib/members";
import type { VenueBoard, VenueId, VenueVote } from "@/lib/venues";

const MEMBER_COOKIE = "keo_member";
const ORGANIZER_COOKIE = "keo_organizer";
const SESSION_SECONDS = 90 * 24 * 60 * 60;

function avatarUrl(id: string, updatedAt: Date | null) {
  return updatedAt ? `/api/thanh-vien/${id}/anh?v=${updatedAt.getTime()}` : null;
}

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function matchesCode(provided: unknown, expected: string | undefined) {
  return typeof provided === "string" && provided.length <= 180 && Boolean(
    expected && expected.length >= 16 && timingSafeEqual(Buffer.from(digest(provided.trim())), Buffer.from(digest(expected))),
  );
}

export async function viewer() {
  const cookieJar = await cookies();
  const tokens = [cookieJar.get(MEMBER_COOKIE)?.value, cookieJar.get(ORGANIZER_COOKIE)?.value];
  const tokenHashes = tokens.filter((token): token is string => Boolean(token && /^[\w-]{43}$/.test(token))).map(digest);
  if (!tokenHashes.length) return { member: null, isOrganizer: false };

  const { rows } = await database().query<{ id: string | null; name: string | null; is_organizer: boolean; avatar_updated_at: Date | null }>(
    `SELECT m.id, m.name, m.avatar_updated_at, s.is_organizer FROM sessions s LEFT JOIN members m ON m.id = s.member_id
     WHERE s.token_hash = ANY($1::text[]) AND s.expires_at > now()`,
    [tokenHashes],
  );
  const member = rows.find((row) => row.id && row.name);
  return {
    member: member?.id && member.name ? { id: member.id, name: member.name, avatarUrl: avatarUrl(member.id, member.avatar_updated_at) } : null,
    isOrganizer: rows.some((row) => row.is_organizer),
  };
}

export async function startOrganizerSession() {
  const { token, tokenHash, expires } = newSession();
  await database().query(
    "INSERT INTO sessions (token_hash, is_organizer, expires_at) VALUES ($1, true, $2)",
    [tokenHash, expires],
  );
  await writeSessionCookie("organizer", token, expires);
}

export function newSession() {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_SECONDS * 1_000);
  return { token, tokenHash: digest(token), expires };
}

export async function writeSessionCookie(kind: "member" | "organizer", token: string, expires: Date) {
  (await cookies()).set(kind === "member" ? MEMBER_COOKIE : ORGANIZER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function getBoard(): Promise<Board> {
  const account = await viewer();
  const today = todayInVietnam();
  if (!account.member && !account.isOrganizer) {
    return { ...account, today, selectedDate: null, selectedVenue: await getSelectedVenue(), inviteCode: null, memberCount: 0, ballots: [] };
  }

  const { rows: [event] } = await database().query<{ selectedDate: string | null; selectedVenue: VenueId | null; memberCount: number; ballots: Ballot[] }>(
    `SELECT selected_date::text AS "selectedDate", selected_venue AS "selectedVenue",
      (SELECT count(*)::integer FROM members) AS "memberCount",
      COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'memberId', b.member_id, 'name', m.name, 'date', b.day::text, 'status', b.status, 'note', b.note
      ) ORDER BY m.name) FROM ballots b JOIN members m ON m.id = b.member_id), '[]'::jsonb) AS ballots
      FROM event WHERE id = 1`,
  );
  if (!event) throw new Error("Calendar migration is missing.");
  return { ...account, ...event, today, inviteCode: process.env.INVITE_CODE ?? null };
}

async function getSelectedVenue() {
  const { rows: [event] } = await database().query<{ selectedVenue: VenueId | null }>(
    'SELECT selected_venue AS "selectedVenue" FROM event WHERE id = 1',
  );
  if (!event) throw new Error("Calendar migration is missing.");
  return event.selectedVenue;
}

export async function getVenueBoard(): Promise<VenueBoard> {
  const account = await viewer();
  if (!account.member && !account.isOrganizer) {
    return { ...account, selectedVenue: await getSelectedVenue(), inviteCode: null, memberCount: 0, votes: [] };
  }

  const { rows: [event] } = await database().query<{ selectedVenue: VenueId | null; memberCount: number; votes: VenueVote[] }>(
    `SELECT selected_venue AS "selectedVenue",
      (SELECT count(*)::integer FROM members) AS "memberCount",
      COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'memberId', v.member_id, 'name', m.name, 'venue', v.venue
      ) ORDER BY m.name, m.id) FROM venue_votes v JOIN members m ON m.id = v.member_id), '[]'::jsonb) AS votes
      FROM event WHERE id = 1`,
  );
  if (!event) throw new Error("Venue migration is missing.");
  return { ...account, ...event, inviteCode: process.env.INVITE_CODE ?? null };
}

export async function getMembersBoard(): Promise<MembersBoard> {
  const account = await viewer();
  if (!account.member && !account.isOrganizer) {
    return { ...account, inviteCode: null, members: [], profile: null };
  }

  const { rows } = await database().query<Omit<MemberCard, "avatarUrl"> & { avatarUpdatedAt: Date | null; ownBirthday: string | null }>(
    `SELECT id, name, full_name AS "fullName", bio, to_char(birthday, 'MM-DD') AS birthday,
      avatar_updated_at AS "avatarUpdatedAt",
      CASE WHEN id = $1::uuid THEN to_char(birthday, 'YYYY-MM-DD') END AS "ownBirthday"
      FROM members ORDER BY joined_at, id`,
    [account.member?.id ?? null],
  );
  let profile: MembersBoard["profile"] = null;
  const members = rows.map(({ avatarUpdatedAt, ownBirthday, ...row }) => {
    const card = { ...row, avatarUrl: avatarUrl(row.id, avatarUpdatedAt) };
    if (row.id === account.member?.id) profile = { ...card, birthday: ownBirthday };
    return card;
  });
  return { ...account, inviteCode: process.env.INVITE_CODE ?? null, members, profile };
}
