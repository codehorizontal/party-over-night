import type { MemberIdentity } from "./members.ts";
import type { VenueId } from "./venues.ts";

export const START_DATE = "2026-12-21";
export const END_DATE = "2027-01-30";
export const OLD_DATE = "2026-12-26";
export const MONTHS = ["2026-12", "2027-01"] as const;
export type Month = (typeof MONTHS)[number];

const DAY_MS = 86_400_000;
const LUNAR_MONTH_11 = "2026-12-09";
const LUNAR_MONTH_12 = "2027-01-08";
const VIETNAM_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" });
const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

export type Day = {
  date: string;
  number: number;
  weekday: string;
  lunar: string;
  lunarLong: string;
  inRange: boolean;
  candidate: boolean;
  priority: number | null;
  holiday: boolean;
  cancelled: boolean;
};

export type Ballot = {
  memberId: string;
  name: string;
  date: string;
  status: "available" | "busy";
  note: string;
};

export type Board = {
  today: string;
  selectedDate: string | null;
  selectedVenue: VenueId | null;
  member: MemberIdentity | null;
  isOrganizer: boolean;
  inviteCode: string | null;
  memberCount: number;
  ballots: Ballot[];
};

function utcDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

function addDays(date: string, count: number) {
  return new Date(utcDate(date).getTime() + count * DAY_MS).toISOString().slice(0, 10);
}

export function todayInVietnam(now = new Date()) {
  return VIETNAM_DATE.format(now);
}

export function vietnameseDate(date: string) {
  return date.slice(8, 10) + "/" + date.slice(5, 7) + "/" + date.slice(0, 4);
}

// Verified Vietnamese lunar month starts for this event's fixed date range.
export function getDay(date: string): Day {
  const weekday = utcDate(date).getUTCDay();
  const inRange = date >= START_DATE && date <= END_DATE;
  const startOfLunarMonth = date >= LUNAR_MONTH_12 ? LUNAR_MONTH_12 : LUNAR_MONTH_11;
  const lunarMonth = date >= LUNAR_MONTH_12 ? 12 : 11;
  const lunarDay = (utcDate(date).getTime() - utcDate(startOfLunarMonth).getTime()) / DAY_MS + 1;
  const priority = weekday === 6 ? 1 : weekday === 5 ? 2 : weekday === 0 ? 3 : null;
  const cancelled = date === OLD_DATE;

  return {
    date,
    number: Number(date.slice(8, 10)),
    weekday: WEEKDAYS[weekday],
    lunar: inRange ? `${String(lunarDay).padStart(2, "0")}/${lunarMonth}` : "",
    lunarLong: inRange ? `${lunarDay} ${lunarMonth === 12 ? "tháng Chạp" : "tháng Mười Một"} năm Bính Ngọ` : "",
    inRange,
    candidate: inRange && !cancelled && priority !== null,
    priority,
    holiday: date >= "2027-01-01" && date <= "2027-01-03",
    cancelled,
  };
}

export function monthWeeks(month: Month) {
  const firstDate = `${month}-01`;
  const date = utcDate(firstDate);
  const startOffset = (date.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((startOffset + daysInMonth) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const index = week * 7 + day - startOffset;
      return index >= 0 && index < daysInMonth ? getDay(addDays(firstDate, index)) : null;
    }),
  );
}

export function isCandidate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = utcDate(date);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date && getDay(date).candidate;
}

export function rankDays(ballots: Ballot[], today: string) {
  const counts = new Map<string, number>();
  for (const vote of ballots) {
    if (vote.status === "available" && vote.date >= today && isCandidate(vote.date)) {
      counts.set(vote.date, (counts.get(vote.date) ?? 0) + 1);
    }
  }

  return Array.from(counts, ([date, available]) => ({ day: getDay(date), available })).sort(
    (a, b) => b.available - a.available || (a.day.priority ?? 4) - (b.day.priority ?? 4) || a.day.date.localeCompare(b.day.date),
  );
}

