# Kèo Cuối Năm

Website bình chọn lịch gặp mặt từ 21/12/2026 đến 30/01/2027, dùng Next.js App Router, TypeScript và PostgreSQL.

## Chạy local

Cần Node.js 22.18+ và PostgreSQL. Nếu dùng Docker Desktop, chạy `docker compose up -d --wait db` để tạo PostgreSQL ở cổng 5432. Có thể dùng PostgreSQL có sẵn bằng cách đổi `DATABASE_URL`.

1. Sao chép `.env.example` thành `.env.local`. Đặt `INVITE_CODE` và `ADMIN_CODE` thành hai mã khác nhau, mỗi mã tối thiểu 16 ký tự. Tạo mỗi mã bằng `node -p "require('node:crypto').randomBytes(24).toString('base64url')"`.
2. Chạy `npm ci`, `npm run db:migrate` rồi `npm run dev`.
3. Mở `http://localhost:3000/organizer` và nhập `ADMIN_CODE`. Bấm **Mời bạn** để sao chép link mời. Người tham gia nhập biệt danh, sau đó chọn ngày để lưu lịch rảnh hoặc bận.
4. Để xem bản build production tại local, chạy `npm run build` rồi `npm start`.

`npm test` kiểm tra lịch, ranh giới giờ Việt Nam và xếp hạng. `npm run lint` và `npm run typecheck` kiểm tra mã nguồn.

## Triển khai lên Vercel

1. Chuẩn bị PostgreSQL mà Vercel có thể kết nối qua Internet. Lấy connection string từ nhà cung cấp, giữ nguyên các tham số SSL nếu có. Không dùng địa chỉ `localhost`, `127.0.0.1` hoặc hostname nội bộ Docker/Railway.
2. Trong **Settings → Environment Variables** của project Vercel, thêm `DATABASE_URL`, `INVITE_CODE` và `ADMIN_CODE` cho môi trường **Production**. Hai mã phải khác nhau và dài tối thiểu 16 ký tự. File `.env.local` trên máy không được đưa lên Git nên cần cấu hình các biến này trên Vercel.
3. Repo có `vercel.json` đặt Build Command thành `npm run db:migrate && npm run build`. Bước migration tạo/cập nhật bảng trước khi build; nếu thiếu biến kết nối hoặc không kết nối được database, deployment sẽ dừng tại build log. Vercel không chạy lệnh khởi động trong `Dockerfile`.
4. Deploy lại sau khi lưu biến môi trường. Nếu dùng Preview, cấu hình các biến tương ứng cho **Preview** với database riêng; mỗi lần build cũng chạy migration trên database của môi trường đó.
5. Mở `/organizer`, nhập `ADMIN_CODE` và sao chép link mời.

Nếu web hiện **Chưa mở được lịch**, mở **Logs** trên Vercel và kiểm tra request `/` hoặc `/api/lich`:

- `DATABASE_URL is required`: chưa đặt biến cho đúng môi trường hoặc chưa deploy lại sau khi đặt biến.
- `ECONNREFUSED`, `ENOTFOUND` hoặc lỗi timeout: kiểm tra hostname, cổng và quyền truy cập mạng tới PostgreSQL.
- Lỗi SSL hoặc xác thực: kiểm tra connection string và yêu cầu TLS của nhà cung cấp.
- `relation ... does not exist` hoặc `column ... does not exist`: database chưa được áp dụng đủ migration trong thư mục `db/`; kiểm tra Build Command và migration log.

## Triển khai lên Railway

1. Tạo một dịch vụ PostgreSQL và một dịch vụ cho app từ repo. App sử dụng `Dockerfile` trong thư mục gốc.
2. Trên dịch vụ app, đặt `DATABASE_URL` bằng biến tham chiếu `${{Postgres.DATABASE_URL}}` nếu dịch vụ cơ sở dữ liệu tên là `Postgres`. Thêm `INVITE_CODE` và `ADMIN_CODE` riêng cho production. Container áp dụng migration trước khi khởi động Next.js.
3. Tạo miền HTTPS cho dịch vụ app. Mở `/organizer` trên miền đó, nhập mã quản trị và sao chép link mời để gửi cho nhóm.

## Ảnh giao diện

Ảnh [keo-cuoi-nam.webp](public/keo-cuoi-nam.webp) được tạo bằng ImageGen tích hợp và lưu dưới dạng WebP.

<details>
<summary>Prompt tạo ảnh</summary>

> Create a photorealistic editorial lifestyle photograph for the hero of a professional Vietnamese friend group event planner called Kèo Cuối Năm. No text, no logos, no graphics. Wide horizontal 3:2 composition tightly cropped, heavy warm on-camera flash snapshot at a Vietnamese street-side beer table at dusk, three hands of adult friends clinking small chilled clear beer glasses of amber lager, centered and upper-middle, real condensation and tiny bubbles. Dark hunter-green out-of-focus restaurant background, casual warm burnt-orange paper lantern bokeh very sparse, deep shadow. On lower edge partially visible Vietnamese bar snacks including peanuts and lime on a brushed metal table, restrained premium magazine art direction, natural grain like 35mm analog. High contrast but the glasses themselves crisp and bright, dramatic top half, no faces or visible people beyond forearms. No lettering anywhere.

</details>
