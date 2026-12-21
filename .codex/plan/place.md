# Trang đề xuất quán nhậu `/quan`, có bình chọn quán

## Context

Nhóm đang chọn ngày gặp. Giờ cần thêm một trang giới thiệu 3 quán ứng viên (Chú Kiệt Garden 7, JuJu, Panda) để cả nhóm bình chọn quán, sau đó người tổ chức chốt một quán, giống cách đang chốt ngày. Yêu cầu: animation mượt, thiết kế có cá tính riêng (không phải kiểu template AI), dùng ảnh thật của từng quán. Ai cũng xem được trang, nhưng chỉ thành viên mới bình chọn được.

**Cần từ người dùng trước khi code:** link Google Maps (hoặc Foody) của 3 quán, và ảnh thật lưu vào `public/quan/` (`chu-kiet.webp`, `juju.webp`, `panda.webp`). Tìm trên web không ra đúng 3 quán này. Mình sẽ đọc các link đó để lấy địa chỉ, giờ mở cửa và món nổi bật. Quán nào chưa có ảnh thì tạm hiện khung minh họa trung tính, ghi rõ "Chưa có ảnh". Không dùng ảnh stock giả làm ảnh quán.

## Hướng thiết kế

Lấy cảm hứng từ "bàn nhậu vỉa hè lúc tối", dùng tiếp palette sẵn có (`--green`, `--amber`, `--paper`) và font Playfair + Be Vietnam Pro.

- **Hero:** tiêu đề "Tối đó _đi đâu?_" (Playfair nghiêng). Có một dải dây đèn tròn (SVG) đung đưa nhẹ, các bóng đèn sáng lần lượt khi tải trang.
- **Thẻ quán dạng ảnh polaroid ghim trên bảng gỗ hoặc bảng phấn:** mỗi thẻ hơi nghiêng một góc khác nhau và có băng keo dán ở góc. Khi hover hoặc focus, thẻ thẳng lại, nhấc lên và đổ bóng; ảnh zoom nhẹ. Tên quán viết bằng Playfair. Có các dòng "menu phấn" ghi món nổi bật, địa chỉ, và nút "Chỉ đường" mở Google Maps.
- **Số phiếu hiển thị bằng một ly bia SVG:** mức bia tăng theo tỉ lệ phiếu (transition `clip-path`/`transform`), có bọt khí nổi lên (CSS keyframes với độ trễ ngẫu nhiên cố định) và lớp bọt trên miệng ly. Quán dẫn đầu có huy hiệu "Đang dẫn".
- **Bình chọn:** bấm "Chọn quán này" thì thẻ chạy animation hai ly cụng nhau, bọt bắn ra (tái dùng ý tưởng `.confetti`), thẻ được chọn có viền amber.
- **Chốt quán:** thẻ được chốt hiện con dấu "ĐÃ CHỐT" kiểu mộc đỏ, đóng xuống với scale và xoay. Các thẻ còn lại mờ đi.
- **Xuất hiện khi cuộn:** dùng `animation-timeline: view()` trong `@supports`, fallback là hiện ngay. Không thêm thư viện animation.
- `prefers-reduced-motion` đã được tắt toàn cục trong [globals.css](app/globals.css). Trên mobile các thẻ xếp một cột và không nghiêng.

## Thay đổi

### Dữ liệu và DB

- **Mới `lib/venues.ts`** (pure và isomorphic, không dùng alias `@/`, giống quy tắc của `lib/calendar.ts`): mảng `VENUES` gồm `{ id, name, tagline, address, mapsUrl, image | null, highlights[], tilt }`; type `VenueVote` và `VenueBoard`; hàm `isVenue(id)`; hàm `rankVenues(votes)` xếp theo số phiếu, hòa thì theo thứ tự trong mảng.
- **Mới `db/002_venues.sql`** (idempotent):
  - `ALTER TABLE event ADD COLUMN IF NOT EXISTS selected_venue text, ADD COLUMN IF NOT EXISTS venue_finalized_at timestamptz`
  - `CREATE TABLE IF NOT EXISTS venue_votes (member_id uuid PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE, venue text NOT NULL CHECK (char_length(venue) <= 40))`: mỗi người một phiếu, đổi được.
- **[scripts/migrate.mjs](scripts/migrate.mjs):** chạy lần lượt `001` rồi `002` trong cùng một transaction và advisory lock.

### Server

- **[lib/board.ts](lib/board.ts):** thêm `getVenueBoard()`. Hàm này tái dùng `viewer()` theo đúng mẫu của `getBoard()`. Người xem ẩn danh nhận `votes: []`, `memberCount: 0`, `selectedVenue` (cho xem quán đã chốt). Thành viên và người tổ chức nhận đủ phiếu, gồm tên người bầu, trong một query.
- **[app/actions.ts](app/actions.ts):** thêm hai action, cả hai bọc trong `run()` và `transaction()`, khóa `SELECT … FROM event WHERE id = 1 FOR UPDATE`:
  - `saveVenueVote(venueId: string | null)`: phải là thành viên, `isVenue`, và chưa chốt quán. Upsert hoặc xóa phiếu.
  - `finalizeVenue(venueId)`: chỉ người tổ chức; nếu đã chốt quán khác thì báo lỗi.
  - Thông báo lỗi viết bằng tiếng Việt, ví dụ "Nhóm đã chốt quán. Bình chọn đã khóa."
- **Mới `app/api/quan/route.ts`:** `GET` trả về `getVenueBoard()` với header `private, no-store`, giống [app/api/lich/route.ts](app/api/lich/route.ts).

### UI

- **Mới `components/site-chrome.tsx`:** tách `SiteHeader` và `SiteFooter` từ [components/calendar-board.tsx](components/calendar-board.tsx) để cả hai trang dùng chung. Thêm thanh điều hướng "Lịch" / "Quán", đánh dấu trang hiện tại bằng `aria-current`. `CalendarBoard` chuyển sang dùng các component này.
- **Mới `app/quan/page.tsx`:** server component, render `<VenueBoard initial={await getVenueBoard()} />`, có `metadata` riêng.
- **Mới `components/venue-board.tsx`** (client): hero, lưới thẻ quán, ly bia đếm phiếu, danh sách người đã chọn từng quán (chỉ thành viên thấy), nút chốt quán cho người tổ chức (bước xác nhận giống `DaySheet`), toast. Polling `/api/quan` mỗi 15 giây khi tab đang hiện, theo đúng mẫu `refresh` và `apply` trong `CalendarBoard`. Tái dùng `Sheet`, `JoinSheet` và `joinGroup` từ [components/sheets.tsx](components/sheets.tsx) cho người chưa tham gia. Ảnh dùng `next/image` (`fill` và `sizes`).
- **Trang chủ:** thêm một thẻ nhỏ "Đi quán nào?" trong sidebar của `CalendarBoard`, gồm ảnh thu nhỏ của 3 quán xếp chồng và link sang `/quan`. Nếu đã chốt quán thì banner kết quả ghi thêm tên quán.
- **[app/globals.css](app/globals.css):** thêm một khối CSS `/* Quán */` cho tất cả phần trên, kèm các breakpoint 700px và 480px.

### Test

- **Mới `tests/venues.test.ts`:** test `rankVenues` (xử lý hòa, danh sách rỗng) và `isVenue`.
- **[package.json](package.json):** script `test` liệt kê cả hai file test.

Trước khi viết code cho `next/image`, route handler và metadata, đọc các guide tương ứng trong `node_modules/next/dist/docs/`.

## Kiểm tra

1. `docker compose up -d --wait db`, rồi `npm run db:migrate` hai lần để chắc chắn migration idempotent.
2. `npm test`, `npm run typecheck`, `npm run lint`.
3. `npm run dev`:
   - Mở `/quan` ở chế độ ẩn danh: thấy 3 quán và ảnh, không thấy số phiếu, có nút tham gia.
   - Tham gia qua `#moi=` rồi bình chọn: ly bia dâng lên. Đổi phiếu, rồi xóa phiếu.
   - Mở tab thứ hai với một thành viên khác: sau tối đa 15 giây thấy phiếu cập nhật.
   - Vào `/quan-tri` để đăng nhập người tổ chức, rồi về `/quan` chốt quán: con dấu hiện ra, bình chọn bị khóa, trang chủ hiện tên quán.
   - Kiểm tra mobile ở 375px và bật reduced-motion.
4. `npm run build`: build standalone vẫn chạy và ảnh trong `public/quan` được copy sang.
