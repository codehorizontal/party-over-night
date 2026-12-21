# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

This project uses **Next.js 16.5** (App Router, React 19). Its APIs differ from older Next.js. Before writing framework code, read the matching guide in `node_modules/next/dist/docs/`.

## What this is

"Kèo Cuối Năm" is a small, single-event scheduling app. A Vietnamese friend group marks which days they are free or busy between 2026-12-21 and 2027-01-30, and an organizer then fixes one date. All UI text and error messages are in Vietnamese, and new strings should be too.

## Commands

Requires Node ≥ 22.18 and PostgreSQL (`docker compose up -d --wait db` starts one on 127.0.0.1:5432).

- `npm run dev`: dev server
- `npm run db:migrate`: applies `db/001_calendar.sql` (idempotent; reads `.env.local`)
- `npm run build` / `npm start`: standalone production build (`prepare-standalone.mjs` copies `public/` and `.next/static` into `.next/standalone`), then runs it
- `npm run lint`, `npm run typecheck`
- `npm test`: Node's built-in test runner with `--experimental-strip-types` (no Jest/Vitest). `npm test -- --test-name-pattern=…` does not filter, because the script ends with the file path and Node ignores flags after it. To run one test, call Node directly: `node --experimental-strip-types --test --test-name-pattern="lunar" tests/calendar.test.ts`

Env vars (see `.env.example`): `DATABASE_URL`, plus `INVITE_CODE` and `ADMIN_CODE`. The two codes must be different and at least 16 characters each, or `matchesCode` rejects every attempt.

## Architecture

- **`lib/calendar.ts`** is pure and isomorphic, imported by both the client components and the server. It holds the hard-coded event window, the cancelled date (`OLD_DATE`), the lunar month start dates (hand-verified for this range only, not a general lunar algorithm), and the candidate rules: only Fri/Sat/Sun are candidates, with priority Sat > Fri > Sun. It also holds `rankDays`, which ranks by number of "available" votes, then by priority, then by date. "Today" is always `todayInVietnam()` (Asia/Ho_Chi_Minh), never the server's local date. Tests import this file directly with a `.ts` extension under plain Node, so it must not use `@/` aliases or any Node/Next-only imports.
- **`lib/board.ts`** (server-only) handles auth and the read model:
  - There are no user accounts. Joining requires the invite code and creates a `members` row plus a session. Entering the admin code creates an organizer session.
  - Sessions are random tokens. They are stored in the `sessions` table as SHA-256 hashes and sent in two separate httpOnly cookies (`keo_member`, `keo_organizer`), so one browser can be both a member and the organizer.
  - `getBoard()` returns the whole board (all ballots, member count, selected date) in a single query. Anonymous viewers get an empty board.
- **`lib/db.ts`**: one `pg` Pool cached on `globalThis`, plus a `transaction()` helper.
- **Writes all go through Server Actions in `app/actions.ts`**. Each one is wrapped in `run()`, which returns a `{ ok, message }` result instead of throwing. Throw `UserError` for messages the user should see. Postgres unique violation `23505` is mapped to "nickname taken". `saveBallot` and `finalizeEvent` lock the single `event` row (`id = 1`) with `SELECT … FOR UPDATE`. Once `selected_date` is set, voting is locked.
- **Reads**: `app/page.tsx` (`/`) and `app/organizer/page.tsx` (`/organizer`, the organizer entry) server-render `CalendarBoard` with the initial board. On the client, `components/calendar-board.tsx` polls `GET /api/lich` every 15 s while the tab is visible, and refreshes after each mutation. Invite links carry the code in the URL hash (`#moi=<INVITE_CODE>`), which opens the join sheet.
- **Schema** (`db/001_calendar.sql`): singleton `event`, `members` (`name_key` is a lowercased Vietnamese unique key), `sessions`, and `ballots` (primary key `(member_id, day)`; a note is allowed only on "busy" ballots). The schema is plain idempotent SQL with no migration framework. `scripts/migrate.mjs` runs only this one file, under an advisory lock, so a new migration file must also be added to that script.

## Deployment

The app is deployed on Railway from the `Dockerfile`, which builds the standalone output. The container runs `scripts/migrate.mjs` before `server.js`, so migrations apply automatically on each deploy.
