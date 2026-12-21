import assert from "node:assert/strict";
import { test } from "node:test";
import { END_DATE, getDay, isCandidate, MONTHS, monthWeeks, OLD_DATE, rankDays, todayInVietnam, type Ballot } from "../lib/calendar.ts";

test("all 16 candidates include the New Year weekend and 23 Chạp, and exclude the cancelled date", () => {
  const candidates = MONTHS.flatMap(monthWeeks).flat().filter((day) => day?.candidate);
  assert.equal(candidates.length, 16);
  assert.deepEqual(candidates.filter((day) => day?.holiday).map((day) => day?.date), ["2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.equal(candidates.at(-1)?.date, END_DATE);
  assert.equal(isCandidate(OLD_DATE), false);
  assert.equal(isCandidate("2027-01-31"), false);
  assert.equal(isCandidate("2026-12-32"), false);
});

test("lunar dates and midnight boundaries match the Vietnamese calendar", () => {
  for (const [date, lunar] of Object.entries({ "2027-01-01": "24/11", "2027-01-07": "30/11", "2027-01-08": "01/12", "2027-01-30": "23/12" })) {
    assert.equal(getDay(date).lunar, lunar);
  }
  assert.equal(todayInVietnam(new Date("2027-01-30T16:59:59Z")), "2027-01-30");
  assert.equal(todayInVietnam(new Date("2027-01-30T17:00:00Z")), "2027-01-31");
});

test("rankings use available votes, day priority and date, ignoring cancelled and past options", () => {
  const votes: Ballot[] = ["2027-01-02", "2027-01-01", "2027-01-09", "2027-01-03", "2027-01-03", "2026-12-25", OLD_DATE].map((date, index) => ({
    memberId: String(index), name: `Member ${index}`, date, status: "available", note: "",
  }));
  votes.push({ memberId: "busy", name: "Busy", date: "2027-01-23", status: "busy", note: "Trực" });
  assert.deepEqual(rankDays(votes, "2027-01-01").map(({ day, available }) => [day.date, available]), [
    ["2027-01-03", 2], ["2027-01-02", 1], ["2027-01-09", 1], ["2027-01-01", 1],
  ]);
});
