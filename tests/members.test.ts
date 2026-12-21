import assert from "node:assert/strict";
import { test } from "node:test";
import { todayInVietnam } from "../lib/calendar.ts";
import { birthdayInEventWindow, birthdayLabel, normalizeNickname, sniffImage, validateProfile } from "../lib/members.ts";

test("normalizeNickname trims, collapses spaces and normalizes Vietnamese text", () => {
  assert.equal(normalizeNickname("  A\u0301nh   Dương  "), "Ánh Dương");
  assert.equal(normalizeNickname("🙂".repeat(32)), "🙂".repeat(32));
  for (const invalid of [null, "  ", "Á", "🙂".repeat(33), "An\nNhiên", "An\u200bNhiên"]) {
    assert.equal(normalizeNickname(invalid), null);
  }
});

test("validateProfile normalizes optional fields and accepts valid birthdays", () => {
  assert.deepEqual(validateProfile({ fullName: "  Nguye\u0302\u0303n   An  ", bio: "  Xin chào\r\nCả nhóm  ", birthday: "2000-02-29" }), {
    ok: true, fullName: "Nguyễn An", bio: "Xin chào\nCả nhóm", birthday: "2000-02-29",
  });
  assert.deepEqual(validateProfile({ fullName: "", bio: "", birthday: "" }), { ok: true, fullName: "", bio: "", birthday: null });
  const today = todayInVietnam();
  assert.equal(validateProfile({ fullName: "Á".repeat(60), bio: "🙂".repeat(160), birthday: today }).ok, true);
  assert.equal(validateProfile({ fullName: "", bio: "", birthday: "1940-01-01" }).ok, true);
});

test("validateProfile rejects overlong fields, invalid dates and future birthdays", () => {
  const empty = { fullName: "", bio: "", birthday: "" };
  const tomorrow = todayInVietnam(new Date(Date.now() + 86_400_000));
  for (const invalid of [
    { fullName: "Á".repeat(61) }, { bio: "🙂".repeat(161) }, { bio: "An\0" },
    { birthday: "1939-12-31" }, { birthday: "2001-02-29" }, { birthday: "2000-04-31" },
    { birthday: "2000-2-29" }, { birthday: "25/12/2000" }, { birthday: tomorrow },
  ]) {
    const result = validateProfile({ ...empty, ...invalid });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.message.length);
  }
});

test("sniffImage recognizes PNG, JPEG and WebP signatures and rejects other payloads", () => {
  assert.equal(sniffImage(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), "image/png");
  assert.equal(sniffImage(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)), "image/jpeg");
  const encoder = new TextEncoder();
  assert.equal(sniffImage(encoder.encode("RIFF\u0004\u0000\u0000\u0000WEBP")), "image/webp");
  assert.equal(sniffImage(encoder.encode("RIFF\u0004\u0000\u0000\u0000WAVE")), null);
  assert.equal(sniffImage(encoder.encode("<svg xmlns='http://www.w3.org/2000/svg'/>")), null);
  assert.equal(sniffImage(encoder.encode("<!DOCTYPE html><p>Xin chào</p>")), null);
  assert.equal(sniffImage(Uint8Array.of(0xff, 0xd8)), null);
});

test("birthday helpers format the date and handle the December–January event window", () => {
  assert.equal(birthdayLabel("12-25"), "25/12");
  assert.equal(birthdayLabel("01-03"), "03/01");
  for (const birthday of ["12-21", "12-25", "01-01", "01-30"] as const) {
    assert.equal(birthdayInEventWindow(birthday), true);
  }
  for (const birthday of ["12-20", "01-31", "02-15", "12-32"] as const) {
    assert.equal(birthdayInEventWindow(birthday), false);
  }
});
