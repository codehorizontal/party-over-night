# Kèo Cuối Năm

Website bình chọn lịch gặp mặt từ 21/12/2026 đến 30/01/2027, dùng Next.js App Router, TypeScript và PostgreSQL.

## Chạy local

Cần Node.js 22.18+ và PostgreSQL. Nếu dùng Docker Desktop, chạy `docker compose up -d --wait db` để tạo PostgreSQL ở cổng 5432. Có thể dùng PostgreSQL có sẵn bằng cách đổi `DATABASE_URL`.

1. Sao chép `.env.example` thành `.env.local`. Đặt `INVITE_CODE` và `ADMIN_CODE` thành hai mã khác nhau, mỗi mã tối thiểu 16 ký tự. Tạo mỗi mã bằng `node -p "require('node:crypto').randomBytes(24).toString('base64url')"`.
2. Chạy `npm ci`, `npm run db:migrate` rồi `npm run dev`.
3. Mở `http://localhost:3000/quan-tri` và nhập `ADMIN_CODE`. Bấm **Mời bạn** để sao chép link mời. Người tham gia nhập biệt danh, sau đó chọn ngày để lưu lịch rảnh hoặc bận.
4. Để xem bản build production tại local, chạy `npm run build` rồi `npm start`.

`npm test` kiểm tra lịch, ranh giới giờ Việt Nam và xếp hạng. `npm run lint` và `npm run typecheck` kiểm tra mã nguồn.

## Triển khai lên Railway

1. Tạo một dịch vụ PostgreSQL và một dịch vụ cho app từ repo. App sử dụng `Dockerfile` trong thư mục gốc.
2. Trên dịch vụ app, đặt `DATABASE_URL` bằng biến tham chiếu `${{Postgres.DATABASE_URL}}` nếu dịch vụ cơ sở dữ liệu tên là `Postgres`. Thêm `INVITE_CODE` và `ADMIN_CODE` riêng cho production. Container áp dụng migration trước khi khởi động Next.js.
3. Tạo miền HTTPS cho dịch vụ app. Mở `/quan-tri` trên miền đó, nhập mã quản trị và sao chép link mời để gửi cho nhóm.

## Ảnh giao diện

Ảnh [keo-cuoi-nam.webp](public/keo-cuoi-nam.webp) được tạo bằng ImageGen tích hợp và lưu dưới dạng WebP.

<details>
<summary>Prompt tạo ảnh</summary>

> Create a photorealistic editorial lifestyle photograph for the hero of a professional Vietnamese friend group event planner called Kèo Cuối Năm. No text, no logos, no graphics. Wide horizontal 3:2 composition tightly cropped, heavy warm on-camera flash snapshot at a Vietnamese street-side beer table at dusk, three hands of adult friends clinking small chilled clear beer glasses of amber lager, centered and upper-middle, real condensation and tiny bubbles. Dark hunter-green out-of-focus restaurant background, casual warm burnt-orange paper lantern bokeh very sparse, deep shadow. On lower edge partially visible Vietnamese bar snacks including peanuts and lime on a brushed metal table, restrained premium magazine art direction, natural grain like 35mm analog. High contrast but the glasses themselves crisp and bright, dramatic top half, no faces or visible people beyond forearms. No lettering anywhere.

</details>
