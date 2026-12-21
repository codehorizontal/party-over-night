"use client";

export default function CalendarError({ retry }: { retry: () => void }) {
  return <main className="error-page">
    <h1>Chưa mở được lịch</h1>
    <p>Nhóm tạm thời chưa kết nối được với dữ liệu. Bạn thử tải lại nhé.</p>
    <button type="button" className="button button-primary" onClick={retry}>Thử lại</button>
  </main>;
}
