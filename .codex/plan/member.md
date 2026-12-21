# Header redesign + member list page (/thanh-vien)

## Context

1. The sticky header (`.site-header` in `app/globals.css:51`) uses `background: #ffffffa6` with a backdrop blur. When it scrolls over the dark venue hero/board or the calendar's colorful aurora background, the text and nav become hard to read and it looks unpolished. The goal is a solid, clearly separated, professional header.
2. Right now a member is only a nickname (`members.name`). The group wants a "Thành viên" page that lists everyone with a full name, nickname, avatar, short bio and birthday.

Decisions you made: avatars are uploaded photos stored in Postgres; the page is visible to members and the organizer only; birthdays show as dd/mm only.

## Part 1: Header

**`components/site-chrome.tsx`**

- Add `"members"` to `page` and a third nav link `/thanh-vien` "Thành viên". Give each nav link a lucide icon (`CalendarDays`, `Beer`, `Users`) that is hidden on mobile.
- Change `member` to `{ name: string; avatarUrl?: string | null }`. The member chip shows the avatar `<img>` when there is one and the initial otherwise, and it links to `/thanh-vien`.

**`app/globals.css`** (header block, lines 50–61, the `.site-nav` rules at ~397–400, and the mobile rules at ~318–326 and ~513–516)

- `.site-header`: solid `var(--white)` background (drop the alpha and the backdrop-filter), `border-bottom: 1px solid var(--line)`, light `--shadow-sm`. Add a stronger shadow once the page scrolls, using `animation-timeline: scroll()` inside `@supports` so no JS is needed.
- Turn the nav into a segmented pill control: a `--violet-soft` track with rounded items, the active item white with `--shadow-sm` and violet text. This replaces the full-height tab with its underline, whose fallback colors are mismatched (`#1e3429`, `#a77529`).
- Tighten alignment: center the nav with a 3-column grid on desktop (`auto 1fr auto`), and give the member chip and the organizer tag the same 32px height.
- Mobile (≤700px): keep the two-row layout, with the nav as a full-width pill of 3 equal items, min-height 40px.

## Part 2: Member page

### Schema: new `db/003_members.sql` (idempotent), registered in the file list in `scripts/migrate.mjs`

```sql
ALTER TABLE members
  ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 60),
  ADD COLUMN IF NOT EXISTS bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 160),
  ADD COLUMN IF NOT EXISTS birthday date,
  ADD COLUMN IF NOT EXISTS avatar bytea,
  ADD COLUMN IF NOT EXISTS avatar_type text CHECK (avatar_type IN ('image/webp','image/jpeg','image/png')),
  ADD COLUMN IF NOT EXISTS avatar_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS joined_at timestamptz NOT NULL DEFAULT now();
```

The existing `name` column remains the nickname ("Biệt danh"), unique via `name_key`.

### Pure helpers: new `lib/members.ts` (relative imports only, no `@/`, so tests can import it)

- `normalizeNickname(raw)`: move the NFC/trim/collapse-whitespace logic and the 2–32 character check out of `joinGroup` (`app/actions.ts:30-35`). `joinGroup` reuses it.
- `validateProfile({ fullName, bio, birthday })`: returns normalized values or a Vietnamese error message. `birthday` is `YYYY-MM-DD`, between 1940 and today (`todayInVietnam()` from `lib/calendar.ts`).
- `sniffImage(bytes)`: checks the magic bytes of WebP, JPEG and PNG.
- `birthdayLabel("MM-DD")` returns "dd/mm". `birthdayInEventWindow("MM-DD")` checks against the event window constants in `lib/calendar.ts`, which spans Dec→Jan.
- Types: `MemberCard { id, name, fullName, bio, birthday: "MM-DD" | null, avatarUrl: string | null }` and `MembersBoard { member, isOrganizer, inviteCode, members: MemberCard[], profile: {...full own profile incl. full birthday} | null }`.

### Read model: `lib/board.ts`

- `viewer()` also selects `avatar_updated_at`, so the header can show the avatar. The resulting `avatarUrl` is `/api/thanh-vien/<id>/anh?v=<epoch>`.
- `getMembersBoard()`: anonymous viewers get an empty list, following the `getVenueBoard` pattern. Otherwise one query returns the members ordered by `joined_at` with `to_char(birthday,'MM-DD')`, so the birth year never reaches the client, plus the viewer's own full profile.

### Writes: `app/actions.ts`

- `updateProfile(formData: FormData)` inside `run()`, member only. It reads the nickname, full name, bio and birthday, plus an optional `avatar` File and a `removeAvatar` flag. The nickname is re-normalized, and `name_key` is updated with it so `23505` still maps to "Biệt danh này đã được dùng". The avatar must be ≤ 300 KB, `sniffImage` must accept it, and it is stored as bytea with `avatar_updated_at = now()`. All Vietnamese `UserError`s. This stays under the default 1 MB Server Action body limit, so `next.config.ts` doesn't change.

### Routes

- `app/api/thanh-vien/route.ts`: GET `getMembersBoard()`, `Cache-Control: private, no-store`, the same as `app/api/quan/route.ts`.
- `app/api/thanh-vien/[id]/anh/route.ts`: GET with `params: Promise<{id}>` (Next 16). It requires `viewer()` to be a member or the organizer, otherwise 404, and validates `id` as a uuid. Response headers: the stored content-type, `Cache-Control: private, max-age=31536000, immutable` (the `?v=` param busts the cache), and `X-Content-Type-Options: nosniff`.
- `app/thanh-vien/page.tsx`: metadata "Thành viên · Kèo Cuối Năm", renders `<MemberBoard initial={await getMembersBoard()} />`.

### UI: new `components/member-board.tsx` (client), modeled on `components/venue-board.tsx`

- Reuses `SiteHeader page="members"`, `SiteFooter`, `Sheet`, `JoinSheet`, `ShareSheet`, `SheetError` from `components/sheets.tsx`, the invite-hash handling, `apply()`/`refresh()`, the toast, and polling every 15 s while visible (`/api/thanh-vien`).
- Hero: "Hội mình có ai?" plus the member count. Anonymous viewers get a "Tham gia để xem" button.
- Responsive card grid (3, 2 and 1 columns). The viewer's own card comes first with a "Sửa hồ sơ" button. Each card has a 72px round avatar (or a gradient initial fallback), the nickname (display font), the full name (muted), a `Cake` chip with dd/mm and a highlight + "Sinh nhật dịp kèo" when `birthdayInEventWindow`, and the bio. Empty fields show a soft placeholder on your own card only.
- `ProfileSheet`: the nickname, full name, birthday (`<input type="date">`), and bio (textarea with a counter) fields. The avatar picker previews the photo; the client center-crops it to a square and resizes it with a canvas to 256×256 `image/webp` at quality 0.85, with JPEG as the fallback, then appends it to the FormData. There is also a "Xóa ảnh" option.
- CSS: a new `/* Thành viên */` section in `app/globals.css` using the existing tokens (`--line`, `--violet-soft`, `--grad`, `--shadow-sm`).

## Tests

- New `tests/members.test.ts` covering `normalizeNickname`, `validateProfile` (lengths, bad dates, future dates), `sniffImage` (valid headers, an SVG/HTML payload rejected), and `birthdayInEventWindow` (Dec 25 in the window, Feb 15 out). Add it to the `test` script in `package.json`.

## Verification

1. `npm run db:migrate` twice (idempotent), then `npm run typecheck`, `npm run lint`, `npm test`.
2. `npm run dev`, then:
   - Check the header on `/`, `/quan` and `/thanh-vien` while scrolling over the dark venue hero: the background stays solid and the text readable. Check the mobile layout at 375px width.
   - Anonymous `/thanh-vien` shows the join prompt, and `/api/thanh-vien/<id>/anh` returns 404 without a session.
   - Join through `#moi=`, edit the profile, and upload a large JPEG; it is resized and the avatar appears in the card and the header chip. Renaming to an existing nickname shows the "đã được dùng" error. A birthday on 25/12 shows the highlight. Only dd/mm appears in the network JSON (`/api/thanh-vien`).
3. `npm run build` to confirm the standalone build still works.
