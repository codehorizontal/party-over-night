import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CalendarCheck, Check, CircleAlert, Clock3, Copy, LockKeyhole, Moon, PartyPopper, X } from "lucide-react";
import { type Ballot, type Board, type Day, vietnameseDate } from "@/lib/calendar";

export type MutationResult = { ok: true } | { ok: false; message: string };

export function Sheet({ children, close, pending }: { children: ReactNode; close: () => void; pending: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const current = dialog.current;
    const previous = document.activeElement;
    current?.showModal();
    return () => {
      current?.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title"
    onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}
    onClick={(event) => { if (event.target === event.currentTarget && !pending) close(); }}>
    <div className="sheet-inner">
      <button type="button" className="icon-button sheet-close" onClick={close} disabled={pending} aria-label="Đóng"><X size={21} /></button>
      {children}
    </div>
  </dialog>;
}

export function SheetError({ error }: { error: string }) {
  return error ? <p className="sheet-error" role="alert"><CircleAlert size={17} /> {error}</p> : null;
}

export function JoinSheet({ initialCode, pending, error, submit }: { initialCode: string; pending: boolean; error: string; submit: (name: string, code: string) => void }) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = String(form.get("code") ?? initialCode).trim();
    const code = input.includes("#moi=") ? new URLSearchParams(input.split("#").at(-1)).get("moi") ?? "" : input.replace(/^#?moi=/, "");
    submit(String(form.get("name") ?? ""), code);
  }

  return <>
    <div className="sheet-symbol"><PartyPopper size={23} /></div>
    <h2 id="sheet-title">Tham gia kèo</h2>
    <p className="sheet-description">Dùng biệt danh để cả nhóm nhận ra bạn khi xem lịch.</p>
    <form onSubmit={handleSubmit} className="sheet-form">
      <label>Biệt danh<input name="name" placeholder="VD: Linh 2k4" autoComplete="nickname" required minLength={2} maxLength={32} /></label>
      {!initialCode && <label>Link hoặc mã mời<input name="code" placeholder="Dán link mời của nhóm" autoComplete="off" required maxLength={400} /></label>}
      <SheetError error={error} />
      <button type="submit" className="button button-primary" disabled={pending}>{pending ? "Đang tham gia…" : "Tham gia nhóm"}</button>
    </form>
  </>;
}

export function OrganizerSheet({ pending, error, submit }: { pending: boolean; error: string; submit: (code: string) => void }) {
  return <>
    <div className="sheet-symbol"><LockKeyhole size={22} /></div>
    <h2 id="sheet-title">Dành cho người tổ chức</h2>
    <p className="sheet-description">Nhập mã quản trị để mở quyền chốt ngày.</p>
    <form className="sheet-form" onSubmit={(event) => { event.preventDefault(); submit(String(new FormData(event.currentTarget).get("code") ?? "")); }}>
      <label>Mã người tổ chức<input name="code" type="password" autoComplete="off" required maxLength={180} /></label>
      <SheetError error={error} />
      <button type="submit" className="button button-primary" disabled={pending}>{pending ? "Đang kiểm tra…" : "Mở trang quản trị"}</button>
    </form>
  </>;
}

export function ShareSheet({ url, description = "Gửi link vào nhóm chat để mọi người cùng báo lịch rảnh." }: { url: string; description?: string }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      field.current?.select();
      setCopyError(true);
    }
  }

  return <>
    <div className="sheet-symbol"><Copy size={21} /></div>
    <h2 id="sheet-title">Mời hội bạn</h2>
    <p className="sheet-description">{description}</p>
    <div className="sheet-form">
      <label>Link mời<input ref={field} readOnly value={url} onFocus={(event) => event.currentTarget.select()} /></label>
      <button type="button" className="button button-primary" onClick={copy}>{copied ? <Check size={18} /> : <Copy size={17} />}{copied ? "Đã sao chép" : "Sao chép link"}</button>
      {copyError && <p className="sheet-description" role="status">Link đã được chọn. Bạn có thể sao chép trực tiếp.</p>}
    </div>
  </>;
}

type DaySheetProps = {
  day: Day;
  board: Board;
  error: string;
  pending: boolean;
  join: () => void;
  save: (status: Ballot["status"] | null, note: string) => void;
  finalize: () => void;
};

export function DaySheet({ day, board, error, pending, join, save, finalize }: DaySheetProps) {
  const responses = board.ballots.filter((vote) => vote.date === day.date);
  const own = responses.find((vote) => vote.memberId === board.member?.id);
  const [status, setStatus] = useState(own?.status);
  const [note, setNote] = useState(own?.note ?? "");
  const [confirming, setConfirming] = useState(false);
  const canRespond = day.candidate && day.date >= board.today && !board.selectedDate;
  const canRead = board.member || board.isOrganizer;
  const available = responses.filter((vote) => vote.status === "available").length;
  const busy = responses.length - available;

  return <>
    <div className="sheet-symbol">{day.holiday ? <PartyPopper size={22} /> : <CalendarCheck size={23} />}</div>
    <h2 id="sheet-title">{day.weekday}, {vietnameseDate(day.date)}</h2>
    <p className="sheet-description lunar-line"><Moon size={15} /> {day.lunarLong} âm lịch</p>
    {day.holiday && <p className="sheet-info"><PartyPopper size={16} /> {day.date === "2027-01-01" ? "Tết Dương lịch" : "Cuối tuần dịp Tết Dương lịch"}</p>}
    {day.cancelled && <p className="sheet-info">Lịch cũ ngày 26/12 đã hủy.</p>}
    {day.candidate && board.selectedDate === day.date && <p className="sheet-info selected-info"><Check size={17} /> Nhóm đã chốt ngày này.</p>}
    {day.candidate && board.selectedDate && board.selectedDate !== day.date && <p className="sheet-info">Bình chọn đã khóa. Nhóm đã chốt ngày {vietnameseDate(board.selectedDate)}.</p>}
    {day.candidate && !board.selectedDate && day.date < board.today && <p className="sheet-info">Ngày này đã qua. Bạn vẫn có thể xem phiếu đã lưu.</p>}
    {!day.candidate && !day.cancelled && <p className="sheet-info">Ngày này chỉ hiển thị để xem lịch.</p>}
    {canRespond && !board.member && <button type="button" className="button button-primary sheet-action" onClick={join}>Tham gia để bình chọn</button>}
    {canRespond && board.member && <form className="sheet-form ballot-form" onSubmit={(event) => { event.preventDefault(); if (status) save(status, note); }}>
      <fieldset disabled={pending} className="choice-fieldset">
        <legend>Lịch của bạn</legend>
        <div className="choices">
          <label className={status === "available" ? "on available" : ""}>
            <input type="radio" name="status" value="available" checked={status === "available"} onChange={() => setStatus("available")} /><Check size={18} /> Rảnh
          </label>
          <label className={status === "busy" ? "on busy" : ""}>
            <input type="radio" name="status" value="busy" checked={status === "busy"} onChange={() => setStatus("busy")} /><Clock3 size={18} /> Bận
          </label>
        </div>
      </fieldset>
      {status === "busy" && <label>Lý do bận <span className="field-hint">(tuỳ chọn, cả nhóm xem được)</span><textarea maxLength={240} placeholder="VD: Trực công ty đến tối" value={note} onChange={(event) => setNote(event.target.value)} disabled={pending} /></label>}
      <div className="sheet-buttons">
        <button type="submit" className="button button-primary" disabled={!status || pending}>{pending ? "Đang lưu…" : "Lưu bình chọn"}</button>
        {own && <button type="button" className="button button-outline" disabled={pending} onClick={() => save(null, "")}>Xóa phiếu</button>}
      </div>
    </form>}
    {day.candidate && canRead && <section className="responses" aria-label="Bình chọn của nhóm">
      <h3>Bình chọn của nhóm</h3>
      <p className="response-count"><span>{available} rảnh</span><span>{busy} bận</span><span>{board.memberCount - responses.length} chưa trả lời</span></p>
      {responses.length > 0 && <ul>{responses.map((vote) => <li key={vote.memberId}>
        <span className={`vote-mark ${vote.status}`} /><div><strong>{vote.name}{vote.memberId === board.member?.id ? " (bạn)" : ""}</strong>{vote.note && <p>{vote.note}</p>}</div>
        <span className="response-status">{vote.status === "available" ? "Rảnh" : "Bận"}</span>
      </li>)}</ul>}
    </section>}
    {canRespond && board.isOrganizer && <div className="organizer-actions">
      {confirming ? <><p>Chốt {vietnameseDate(day.date)} và khóa bình chọn cho cả nhóm?</p><div className="sheet-buttons">
        <button type="button" className="button button-primary" onClick={finalize} disabled={pending}>{pending ? "Đang chốt…" : "Xác nhận chốt"}</button>
        <button type="button" className="button button-outline" onClick={() => setConfirming(false)} disabled={pending}>Quay lại</button>
      </div></> : <button type="button" className="button button-outline" onClick={() => setConfirming(true)} disabled={pending}><LockKeyhole size={16} /> Chốt ngày này</button>}
    </div>}
    <SheetError error={error} />
  </>;
}
