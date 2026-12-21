"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { ArrowDown, ArrowUpRight, Beer, Check, CheckCircle2, CircleAlert, Clock3, ImageOff, LockKeyhole, MapPin, Users, Utensils } from "lucide-react";
import { finalizeVenue, joinGroup, saveVenueVote } from "@/app/actions";
import { JoinSheet, ShareSheet, Sheet, SheetError, type MutationResult } from "@/components/sheets";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { rankVenues, VENUES, type Venue, type VenueBoard as Board, type VenueId } from "@/lib/venues";

type OpenSheet = { type: "join"; code: string } | { type: "share"; link: string } | { type: "finalize"; venue: Venue };

const LIGHTS = [[30, 15], [81, 34], [134, 49], [188, 60], [242, 66], [297, 68], [352, 66], [406, 60], [460, 49], [513, 34], [565, 15]];
const BUBBLES = [[14, 44, -1.2], [22, 52, -.5], [29, 47, -2.2], [35, 57, -1.8], [18, 62, -2.6]];
const FOAM_DROPS = [[-58, -30], [-44, -58], [-18, -71], [10, -64], [30, -74], [49, -52], [61, -25]];

function StringLights() {
  return <svg className="venue-lights" viewBox="0 0 595 105" fill="none" aria-hidden="true">
    <path className="venue-light-wire" d="M-10 0 Q297.5 136 605 0" />
    {LIGHTS.map(([x, y], index) => <g key={x} transform={`translate(${x} ${y})`}>
      <path className="venue-light-wire" d="M0 0v9" />
      <g className="venue-bulb" style={{ animationDelay: `${index * 85}ms` }}>
        <circle className="venue-bulb-halo" cy="14" r="14" />
        <circle className="venue-bulb-glass" cy="14" r="5" />
        <circle cx="-1" cy="12" r="1.5" fill="#fff4c8" />
      </g>
    </g>)}
  </svg>;
}

function BeerGauge({ votes, memberCount }: { votes: number; memberCount: number }) {
  const clipId = useId();
  const percent = memberCount ? Math.min(votes / memberCount, 1) : 0;

  return <svg className="venue-gauge" viewBox="0 0 62 64" aria-hidden="true">
    <defs><clipPath id={clipId}><path d="M7 10h38v40a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6z" /></clipPath></defs>
    <path d="M45 20h6a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6h-6" fill="none" stroke="#835b32" strokeWidth="2.5" />
    <path d="M7 10h38v40a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6z" fill="#f0e7d4" />
    <g clipPath={`url(#${clipId})`}>
      <g className="venue-beer-fill" style={{ transform: `translateY(${(1 - percent) * 46}px)` }}>
        <path d="M7 18h38v46H7z" fill="#d78a28" />
        <path d="M7 18h12v46H7z" fill="#efb550" />
        <path d="M7 14q4-3 9-1t10 0t10 1t9 0v8H7z" fill="#fff1c4" />
        {BUBBLES.map(([x, y, delay], index) => <circle key={x} className="venue-beer-bubble" cx={x} cy={y} r={index % 2 ? 1.5 : 2} style={{ animationDelay: `${delay}s` }} />)}
      </g>
      <path d="M14 24v20m7-18v22" stroke="#fff8e9" strokeOpacity=".42" strokeWidth="2" strokeLinecap="round" />
    </g>
    <path d="M7 10h38v40a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6zm0 4h38" fill="none" stroke="#835b32" strokeWidth="2.5" strokeLinejoin="round" />
  </svg>;
}

function BeerClink() {
  return <span className="venue-clink" aria-hidden="true">
    <Beer className="venue-clink-left" size={48} />
    <Beer className="venue-clink-right" size={48} />
    {FOAM_DROPS.map(([x, y], index) => <i key={x} style={{ "--foam-x": `${x}px`, "--foam-y": `${y}px`, "--foam-delay": `${index * 18}ms` } as CSSProperties} />)}
  </span>;
}

export function VenueBoard({ initial }: { initial: Board }) {
  const [board, setBoard] = useState(initial);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [syncError, setSyncError] = useState(false);
  const [celebrating, setCelebrating] = useState<VenueId | null>(null);
  const refreshId = useRef(0);
  const joined = Boolean(board.member);
  const canRead = joined || board.isOrganizer;
  const selectedVenue = VENUES.find((venue) => venue.id === board.selectedVenue);
  const ranking = rankVenues(board.votes);
  const leader = ranking[0]?.votes.length ? ranking[0].venue.id : null;

  useEffect(() => {
    function openInvite() {
      const code = new URLSearchParams(location.hash.slice(1)).get("moi");
      if (code && !joined) setSheet({ type: "join", code });
    }

    const frame = window.requestAnimationFrame(openInvite);
    window.addEventListener("hashchange", openInvite);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener("hashchange", openInvite); };
  }, [joined]);

  const refresh = useCallback(async () => {
    const id = ++refreshId.current;
    try {
      const response = await fetch("/api/quan", { cache: "no-store", signal: AbortSignal.timeout(8_000) });
      if (!response.ok) throw new Error("Venue board unavailable");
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
    const timer = window.setTimeout(() => setCelebrating(null), 1_050);
    return () => window.clearTimeout(timer);
  }, [celebrating]);

  function changeSheet(next: OpenSheet | null) {
    setError("");
    setSheet(next);
  }

  function openJoin() {
    changeSheet({ type: "join", code: new URLSearchParams(location.hash.slice(1)).get("moi") ?? "" });
  }

  function share() {
    if (!board.inviteCode) { openJoin(); return; }
    const url = new URL("/venues", location.origin);
    url.hash = new URLSearchParams({ moi: board.inviteCode }).toString();
    changeSheet({ type: "share", link: url.toString() });
  }

  async function apply(action: () => Promise<MutationResult>, success: () => void) {
    if (pending) return;
    setPending(true);
    setError("");
    setToast("");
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

  function vote(venueId: VenueId | null) {
    setCelebrating(null);
    void apply(() => saveVenueVote(venueId), () => {
      setCelebrating(venueId);
      setToast(venueId ? "Đã lưu bình chọn quán." : "Đã xóa bình chọn quán.");
    });
  }

  return <>
    <SiteHeader page="venues" member={board.member} isOrganizer={board.isOrganizer} canInvite={Boolean(board.inviteCode)} onGroupAction={share} />
    <main className="page-width venue-page">
      <section className="venue-hero" aria-labelledby="venue-hero-title">
        <StringLights />
        <div className="venue-hero-copy">
          <h1 id="venue-hero-title">Tối đó <em>đi đâu?</em></h1>
          <p>{selectedVenue ? <>Cả nhóm đã hẹn tại <strong>{selectedVenue.name}</strong>.</> : "Chọn một quán bạn muốn ghé cùng cả hội."}</p>
          {!canRead && !selectedVenue
            ? <button type="button" className="button venue-hero-button" onClick={openJoin}><Users size={17} /> Tham gia để bình chọn</button>
            : <a className="button venue-hero-button" href="#cac-quan">Xem các quán <ArrowDown size={17} /></a>}
        </div>
      </section>

      {syncError && <div className="sync-notice" role="status"><CircleAlert size={17} /> Chưa cập nhật được dữ liệu mới. <button type="button" onClick={() => void refresh()}>Thử lại</button></div>}
      {!sheet && <SheetError error={error} />}

      <section id="cac-quan" className="venue-board" aria-labelledby="venue-board-title">
        <div className="venue-board-heading">
          <h2 id="venue-board-title">Quán cả hội đề xuất</h2>
          {selectedVenue
            ? <p><LockKeyhole size={15} /> Bình chọn đã khóa</p>
            : canRead && <p>{board.votes.length}/{board.memberCount} thành viên đã chọn</p>}
        </div>
        <div className="venue-grid">
          {VENUES.map((venue) => {
            const votes = ranking.find((entry) => entry.venue.id === venue.id)?.votes ?? [];
            const own = votes.some((vote) => vote.memberId === board.member?.id);
            const finalized = selectedVenue?.id === venue.id;

            return <div className="venue-card-entry" key={venue.id}>
              <article className={`venue-card${own ? " venue-card-own" : ""}${selectedVenue && !finalized ? " venue-card-muted" : ""}`} style={{ "--venue-tilt": `${venue.tilt}deg` } as CSSProperties} aria-labelledby={`venue-${venue.id}`}>
                <div className="venue-card-photo">
                  {venue.image
                    ? <Image src={venue.image} alt={`Ảnh tại ${venue.name}`} fill sizes="(max-width: 700px) calc(100vw - 82px), (max-width: 1000px) 28vw, 360px" />
                    : <span className="venue-photo-placeholder"><ImageOff size={25} strokeWidth={1.4} /> Chưa có ảnh</span>}
                  {finalized && <span className="venue-stamp">Đã chốt</span>}
                  {canRead && !selectedVenue && leader === venue.id && <span className="venue-leader">Đang dẫn</span>}
                  {celebrating === venue.id && <BeerClink />}
                </div>
                <h3 id={`venue-${venue.id}`}>{venue.name}</h3>
                {venue.tagline && <p className="venue-tagline">{venue.tagline}</p>}

                <div className="venue-menu">
                  {venue.highlights.length > 0 && <p><Utensils size={15} /><span>{venue.highlights.join(" · ")}</span></p>}
                  {venue.hours && <p><Clock3 size={15} /><span>{venue.hours}</span></p>}
                  <p><MapPin size={15} /><span>{venue.address ?? "Địa chỉ đang cập nhật"}</span></p>
                  {venue.mapsUrl && <a href={venue.mapsUrl} target="_blank" rel="noopener noreferrer">Chỉ đường <ArrowUpRight size={15} /></a>}
                </div>

                {canRead && <div className="venue-votes">
                  <BeerGauge votes={votes.length} memberCount={board.memberCount} />
                  <div>
                    <strong>{votes.length} phiếu</strong>
                    {votes.length > 0 && <ul aria-label={`Người chọn ${venue.name}`}>
                      {votes.map((vote) => <li key={vote.memberId}>{vote.name}{vote.memberId === board.member?.id ? " (bạn)" : ""}</li>)}
                    </ul>}
                  </div>
                </div>}

                {(joined || board.isOrganizer) && !selectedVenue && <div className="venue-actions">
                  {joined && (own ? <>
                    <span className="venue-own-label"><Check size={16} /> Bạn đã chọn</span>
                    <button type="button" className="button button-outline" disabled={pending} onClick={() => vote(null)}>Xóa phiếu</button>
                  </> : <button type="button" className="button button-primary" disabled={pending} onClick={() => vote(venue.id)}>Chọn quán này</button>)}
                  {board.isOrganizer && <button type="button" className="button button-outline" disabled={pending} onClick={() => changeSheet({ type: "finalize", venue })}><LockKeyhole size={15} /> Chốt quán này</button>}
                </div>}
              </article>
            </div>;
          })}
        </div>
      </section>
    </main>

    <SiteFooter />
    {toast && <div className="toast" role="status"><CheckCircle2 size={19} /> {toast}</div>}

    {sheet && <Sheet close={() => changeSheet(null)} pending={pending}>
      {sheet.type === "join" && <JoinSheet initialCode={sheet.code} error={error} pending={pending} submit={(name, code) => void apply(() => joinGroup(name, code), () => {
        if (new URLSearchParams(location.hash.slice(1)).has("moi")) window.history.replaceState(window.history.state, "", `${location.pathname}${location.search}`);
        changeSheet(null);
        setToast("Bạn đã tham gia nhóm!");
      })} />}
      {sheet.type === "share" && <ShareSheet url={sheet.link} description="Gửi link vào nhóm chat để mọi người cùng bình chọn quán." />}
      {sheet.type === "finalize" && <>
        <div className="sheet-symbol"><LockKeyhole size={22} /></div>
        <h2 id="sheet-title">Chốt quán này?</h2>
        <p className="sheet-description">Chốt <strong>{sheet.venue.name}</strong> và khóa bình chọn cho cả nhóm?</p>
        <div className="sheet-form">
          <SheetError error={error} />
          <div className="sheet-buttons">
            <button type="button" className="button button-primary" disabled={pending || Boolean(selectedVenue)} onClick={() => void apply(() => finalizeVenue(sheet.venue.id), () => {
              changeSheet(null);
              setToast("Đã chốt quán cho cả nhóm!");
            })}>{pending ? "Đang chốt…" : "Xác nhận chốt"}</button>
            <button type="button" className="button button-outline" disabled={pending} onClick={() => changeSheet(null)}>Quay lại</button>
          </div>
        </div>
      </>}
    </Sheet>}
  </>;
}
