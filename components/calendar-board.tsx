"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, CalendarDays, CheckCircle2, ChevronRight, CircleAlert, ImageOff, PartyPopper, Sparkles, Trophy } from "lucide-react";
import { finalizeEvent, joinGroup, organizerLogin, saveBallot } from "@/app/actions";
import { CalendarGrid } from "@/components/calendar-grid";
import { DaySheet, JoinSheet, OrganizerSheet, ShareSheet, Sheet, type MutationResult } from "@/components/sheets";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { type Board, type Month, END_DATE, getDay, rankDays, vietnameseDate } from "@/lib/calendar";
import { VENUES } from "@/lib/venues";

type OpenSheet = { type: "day"; date: string } | { type: "join"; code: string; returnDate?: string } | { type: "organizer" } | { type: "share"; link: string };

export function CalendarBoard({ initialBoard, organizerEntry = false }: { initialBoard: Board; organizerEntry?: boolean }) {
  const [board, setBoard] = useState(initialBoard);
  const [month, setMonth] = useState<Month>("2027-01");
  const [mobileGrid, setMobileGrid] = useState(false);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [syncError, setSyncError] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const refreshId = useRef(0);
  const ranking = rankDays(board.ballots, board.today);
  const selectedDay = board.selectedDate ? getDay(board.selectedDate) : null;
  const selectedVenue = VENUES.find((venue) => venue.id === board.selectedVenue);
  const expired = board.today > END_DATE;
  const daysLeft = Math.round((Date.parse(END_DATE) - Date.parse(board.today)) / 86_400_000) + 1;
  const joined = Boolean(initialBoard.member || board.member);
  const organizing = initialBoard.isOrganizer || board.isOrganizer;

  useEffect(() => {
    function openInvite() {
      const code = new URLSearchParams(location.hash.slice(1)).get("moi");
      if (code && !joined) setSheet({ type: "join", code });
    }

    const frame = window.requestAnimationFrame(() => {
      if (organizerEntry && !organizing) setSheet({ type: "organizer" });
      else openInvite();
    });
    window.addEventListener("hashchange", openInvite);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener("hashchange", openInvite); };
  }, [joined, organizing, organizerEntry]);

  const refresh = useCallback(async () => {
    const id = ++refreshId.current;
    try {
      const response = await fetch("/api/lich", { cache: "no-store", signal: AbortSignal.timeout(8_000) });
      if (!response.ok) throw new Error("Calendar unavailable");
      const data: Board = await response.json();
      if (id === refreshId.current) {
        setBoard(data);
        setSyncError(false);
      }
    } catch {
      if (id === refreshId.current) setSyncError(true);
    }
  }, []);

  useEffect(() => {
    const refreshIfVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    const timer = window.setInterval(refreshIfVisible, 15_000);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refreshIfVisible); };
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3_800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!celebrating) return;
    const timer = window.setTimeout(() => setCelebrating(false), 1_600);
    return () => window.clearTimeout(timer);
  }, [celebrating]);

  function changeSheet(next: OpenSheet | null) {
    setError("");
    setSheet(next);
  }

  function openJoin(returnDate?: string) {
    const code = board.inviteCode ?? new URLSearchParams(location.hash.slice(1)).get("moi") ?? "";
    changeSheet({ type: "join", code, returnDate });
  }

  function openDay(date: string) {
    setMonth(date.startsWith("2026-12") ? "2026-12" : "2027-01");
    changeSheet({ type: "day", date });
  }

  function share() {
    if (!board.inviteCode) { openJoin(); return; }
    const url = new URL("/", location.origin);
    url.hash = new URLSearchParams({ moi: board.inviteCode }).toString();
    changeSheet({ type: "share", link: url.toString() });
  }

  async function apply(action: () => Promise<MutationResult>, success: () => void) {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await action();
      if (!result.ok) {
        setError(result.message);
        void refresh();
        return;
      }
      await refresh();
      success();
    } catch {
      setError("Kết nối bị gián đoạn. Bạn kiểm tra mạng rồi thử lại nhé.");
    } finally {
      setPending(false);
    }
  }

  return <>
    <SiteHeader page={organizerEntry ? "organizer" : "calendar"} member={board.member} isOrganizer={board.isOrganizer} canInvite={Boolean(board.inviteCode)} onGroupAction={share} />

    <main className="page-width">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-decor" aria-hidden="true">
          <span className="hero-orb orb-a" /><span className="hero-orb orb-b" /><span className="hero-orb orb-c" />
          <span className="hero-stars">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--s": i, left: `${4 + i * 7}%`, top: `${8 + ((i * 37) % 80)}%` } as React.CSSProperties} />)}</span>
        </div>
        <div className="hero-copy">
          <div className="hero-chips">
            <span className="hero-date"><CalendarDays size={15} /> 21.12.2026 – 30.01.2027</span>
            {!expired && !selectedDay && daysLeft > 0 && <span className="hero-live"><i aria-hidden="true" /> Còn {daysLeft} ngày bình chọn</span>}
            {selectedDay && <span className="hero-live done"><i aria-hidden="true" /> Đã chốt kèo</span>}
          </div>
          <h1 id="hero-title"><span className="hero-line">Cuối năm,</span><em className="hero-line">mình gặp nhau.</em></h1>
          <p>Xóm Nhà Lá là nơi những tâm hồn đồng điệu gặp nhau, cùng giữ ngọn lửa nhiệt huyết, sống tươi trẻ, yêu đời và lan tỏa năng lượng tích cực.</p>
          <a className="button hero-button" href="#lich"><span>Xem lịch bình chọn</span> <ArrowDown size={17} strokeWidth={2.4} /></a>
        </div>
        <div className="hero-photo">
          <Image src="/keo-cuoi-nam.webp" alt="Hội bạn cụng ly bia tại bàn nhậu" fill sizes="(max-width: 700px) 100vw, 46vw" preload />
          <span className="photo-caption"><Sparkles size={14} /> Đến 23 tháng Chạp</span>
        </div>
      </section>

      {(selectedDay || selectedVenue) && <div className={`result-banner ${celebrating ? "celebrating" : ""}`} role="status">
        <span className="result-icon"><PartyPopper size={25} /></span>
        <div>
          <strong>{selectedDay ? "Chốt kèo rồi!" : "Đã chốt quán!"}</strong>
          {selectedDay && <p>{selectedDay.weekday}, {vietnameseDate(selectedDay.date)} · {selectedDay.lunarLong}</p>}
          {selectedVenue && <p>{selectedVenue.name}</p>}
        </div>
        {selectedDay
          ? <button type="button" className="button button-outline" onClick={() => openDay(selectedDay.date)}>Xem chi tiết <ArrowRight size={16} /></button>
          : <Link href="/venues" className="button button-outline">Xem quán <ArrowRight size={16} /></Link>}
        {celebrating && <div className="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ "--piece": i } as React.CSSProperties} />)}</div>}
      </div>}
      {expired && !selectedDay && <p className="sync-notice"><CalendarDays size={17} /> Đợt bình chọn đã kết thúc ngày 30/01/2027.</p>}
      {syncError && <div className="sync-notice" role="status"><CircleAlert size={17} /> Chưa cập nhật được dữ liệu mới. <button type="button" onClick={() => void refresh()}>Thử lại</button></div>}

      <div className="dashboard">
        <CalendarGrid month={month} setMonth={setMonth} today={board.today} selectedDate={board.selectedDate} ballots={board.ballots}
          memberId={board.member?.id} mobileGrid={mobileGrid} toggleMobileGrid={() => setMobileGrid(!mobileGrid)} openDay={openDay} />
        <aside className="sidebar" aria-label="Thông tin bình chọn">
          <section className="card side-card" aria-labelledby="top-keo">
            <div className="side-heading"><span className="side-icon gold"><Trophy size={20} strokeWidth={1.8} /></span><div><h2 id="top-keo">Top kèo</h2><p>Những ngày có nhiều người rảnh nhất</p></div></div>
            {ranking.length ? <ol className="rank-list">{ranking.slice(0, 3).map(({ day, available }, index) => <li key={day.date} style={{ "--i": index } as React.CSSProperties}>
              <button type="button" onClick={() => openDay(day.date)}><span className="rank-number">{index + 1}</span><div><strong>{day.weekday}, {vietnameseDate(day.date).slice(0, 5)}</strong><small>{available} người rảnh</small></div><ChevronRight size={17} /></button>
            </li>)}</ol> : <div className="rank-empty">
              <span className="empty-symbol"><CalendarDays size={23} strokeWidth={1.65} /></span>
              <strong>{board.inviteCode ? (expired ? "Đợt bình chọn đã kết thúc" : "Chưa có ngày dẫn đầu") : "Kết quả của nhóm"}</strong>
              <p>{board.inviteCode ? (expired ? "Bạn vẫn có thể xem lịch từng ngày." : "Ngày có người báo rảnh sẽ xuất hiện ở đây.") : "Tham gia nhóm để xem kết quả bình chọn."}</p>
            </div>}
          </section>
          <section className="card side-card" aria-labelledby="venue-preview-heading">
            <Link className="venue-preview" href="/venues">
              <span className="venue-preview-stack" aria-hidden="true">
                {VENUES.map((venue) => <span className="venue-preview-photo" key={venue.id}>
                  {venue.image ? <Image src={venue.image} alt="" fill sizes="34px" /> : <ImageOff size={15} />}
                </span>)}
              </span>
              <span><span className="venue-preview-title" id="venue-preview-heading">Đi quán nào?</span><small>{selectedVenue ? "Xem quán đã chốt" : "Xem và bình chọn quán"}</small></span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </section>
          <section className="card side-card" aria-labelledby="priority-heading">
            <div className="side-heading"><span className="side-icon green"><CalendarDays size={20} strokeWidth={1.8} /></span><div><h2 id="priority-heading">Ngày ưu tiên</h2><p>Dùng khi số người rảnh bằng nhau</p></div></div>
            <ol className="priority-list">
              <li style={{ "--i": 0 } as React.CSSProperties}><span className="priority-number first">1</span><span>Thứ Bảy</span></li>
              <li style={{ "--i": 1 } as React.CSSProperties}><span className="priority-number second">2</span><span>Thứ Sáu</span></li>
              <li style={{ "--i": 2 } as React.CSSProperties}><span className="priority-number third">3</span><span>Chủ nhật</span></li>
            </ol>
          </section>
        </aside>
      </div>
    </main>

    <SiteFooter />
    {toast && <div className="toast" role="status"><CheckCircle2 size={19} /> {toast}</div>}

    {sheet && <Sheet close={() => changeSheet(null)} pending={pending}>
      {sheet.type === "join" && <JoinSheet initialCode={sheet.code} error={error} pending={pending} submit={(name, code) => void apply(() => joinGroup(name, code), () => {
        if (location.hash.startsWith("#moi=")) window.history.replaceState(window.history.state, "", `${location.pathname}${location.search}`);
        changeSheet(sheet.returnDate ? { type: "day", date: sheet.returnDate } : null);
        setToast("Bạn đã tham gia nhóm!");
      })} />}
      {sheet.type === "organizer" && <OrganizerSheet error={error} pending={pending} submit={(code) => void apply(() => organizerLogin(code), () => {
        changeSheet(null);
        setToast("Đã mở quyền chốt kèo.");
      })} />}
      {sheet.type === "share" && <ShareSheet url={sheet.link} />}
      {sheet.type === "day" && <DaySheet key={`${sheet.date}-${board.member?.id ?? "guest"}`} day={getDay(sheet.date)} board={board} error={error} pending={pending}
        join={() => openJoin(sheet.date)} save={(status, note) => void apply(() => saveBallot(sheet.date, status, note), () => {
          changeSheet(null);
          setToast(status ? "Đã lưu bình chọn." : "Đã xóa bình chọn.");
        })} finalize={() => void apply(() => finalizeEvent(sheet.date), () => {
          changeSheet(null);
          setCelebrating(true);
          setToast("Đã chốt lịch cho cả nhóm!");
        })} />}
    </Sheet>}
  </>;
}
