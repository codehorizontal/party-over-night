import type { CSSProperties } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, CircleCheck, Dot, List, Moon, PartyPopper, X } from "lucide-react";
import { type Ballot, type Day, type Month, MONTHS, monthWeeks, vietnameseDate } from "@/lib/calendar";

const weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

type GridProps = {
  month: Month;
  setMonth: (month: Month) => void;
  today: string;
  selectedDate: string | null;
  ballots: Ballot[];
  memberId?: string;
  mobileGrid: boolean;
  toggleMobileGrid: () => void;
  openDay: (date: string) => void;
};

export function CalendarGrid({ month, setMonth, today, selectedDate, ballots, memberId, mobileGrid, toggleMobileGrid, openDay }: GridProps) {
  const weeks = monthWeeks(month);
  const monthIndex = MONTHS.indexOf(month);

  function cell(day: Day, asRow = false) {
    const responses = ballots.filter((vote) => vote.date === day.date);
    const available = responses.filter((vote) => vote.status === "available").length;
    const own = responses.find((vote) => vote.memberId === memberId);
    const isSelected = selectedDate === day.date;
    const className = [
      asRow ? "day-row" : "day-cell",
      day.inRange ? "in-range" : "out-of-range",
      day.candidate ? "candidate" : "",
      day.candidate && day.priority === 1 ? "saturday" : "",
      day.holiday ? "holiday" : "",
      day.cancelled ? "cancelled" : "",
      day.date < today ? "past" : "",
      isSelected ? "chosen" : "",
    ].filter(Boolean).join(" ");
    const countLabel = available > 0 ? `${available} rảnh` : null;
    const holidayLabel = day.date === "2027-01-01" ? "Tết Dương lịch" : "Cuối tuần Tết";
    const label = `${day.weekday} ${vietnameseDate(day.date)}, ${day.lunarLong} âm lịch${day.holiday ? `, ${holidayLabel}` : ""}${day.cancelled ? ", lịch cũ đã hủy" : ""}${isSelected ? ", đã chốt" : ""}${countLabel ? `, ${countLabel}` : ""}`;
    const content = <>
      <span className="day-top">
        <span className="day-number">{String(day.number).padStart(2, "0")}</span>
        {day.holiday && <PartyPopper className="holiday-icon" size={15} aria-hidden="true" />}
        {day.cancelled && <X size={14} className="cancel-icon" aria-hidden="true" />}
        {isSelected && <CircleCheck className="chosen-icon" size={16} aria-hidden="true" />}
      </span>
      <span className="day-date">
        {asRow && <strong>{day.weekday}, {day.date.slice(5).split("-").reverse().join("/")}</strong>}
        {day.lunar && <span className="lunar-date">{asRow ? `${day.lunar} âm lịch` : `${day.lunar} ÂL`}</span>}
      </span>
      <span className="day-bottom">
        {day.cancelled ? <span className="cancel-tag">Lịch cũ</span> : day.holiday ? <span className="holiday-tag"><span>{holidayLabel}</span><span>Dịp Tết</span></span> : null}
        {day.candidate && !day.holiday && !own && !countLabel && <Dot className="candidate-dot" size={19} aria-hidden="true" />}
        {own && <span className={`vote-mark ${own.status}`} title={own.status === "available" ? "Bạn rảnh" : "Bạn bận"} />}
        {countLabel && <span className="day-count">{countLabel}</span>}
      </span>
    </>;
    const style = { "--i": day.number } as CSSProperties;
    return day.inRange
      ? <button type="button" key={day.date} className={className} style={style} aria-label={label} onClick={() => openDay(day.date)}>{content}</button>
      : <div key={day.date} className={className} style={style} aria-hidden="true">{content}</div>;
  }

  return <section className="card calendar-card" id="lich" aria-labelledby="calendar-heading">
    <div className="calendar-header">
      <div>
        <h2 id="calendar-heading">Lịch bình chọn</h2>
        <p>Chọn một ngày để báo rảnh hoặc bận.</p>
      </div>
      <button type="button" className="icon-button mobile-view" aria-label={mobileGrid ? "Xem lịch theo tuần" : "Xem lịch cả tháng"} onClick={toggleMobileGrid}>
        {mobileGrid ? <List size={20} /> : <CalendarDays size={19} />}
      </button>
    </div>
    <div className="month-controls">
      <div className="month-tabs" aria-label="Tháng hiển thị">
        <button type="button" aria-pressed={monthIndex === 0} onClick={() => setMonth(MONTHS[0])}>Tháng 12 <span>2026</span></button>
        <button type="button" aria-pressed={monthIndex === 1} onClick={() => setMonth(MONTHS[1])}>Tháng 1 <span>2027</span></button>
      </div>
      <div className="month-arrows">
        <button type="button" className="icon-button" aria-label="Tháng trước" disabled={monthIndex === 0} onClick={() => setMonth(MONTHS[0])}><ChevronLeft size={19} /></button>
        <button type="button" className="icon-button" aria-label="Tháng sau" disabled={monthIndex === 1} onClick={() => setMonth(MONTHS[1])}><ChevronRight size={19} /></button>
      </div>
    </div>
    <div key={month} className={`month-grid ${mobileGrid ? "is-mobile-grid" : ""}`}>
      {weekdays.map((weekday) => <span key={weekday} className="weekday">{weekday}</span>)}
      {weeks.flatMap((week, index) => week.map((day, slot) => day ? cell(day) : <span key={`blank-${index}-${slot}`} className="day-cell blank" aria-hidden="true" />))}
    </div>
    {!mobileGrid && <div key={`${month}-weeks`} className="mobile-weeks">
      {weeks.map((week, index) => {
        const days = week.filter((day): day is Day => Boolean(day?.candidate || day?.cancelled));
        if (!days.length) return null;
        return <div key={index} className="mobile-week">
          <h3>{vietnameseDate(days[0].date).slice(0, 5)} – {vietnameseDate(days[days.length - 1].date).slice(0, 5)}</h3>
          {days.map((day) => cell(day, true))}
        </div>;
      })}
    </div>}
    <div className="calendar-legend">
      <span><i className="legend-dot amber" /> Ngày bình chọn</span>
      <span><PartyPopper size={14} /> Dịp Tết Dương lịch</span>
      <span><Moon size={14} /> Ngày âm lịch</span>
    </div>
  </section>;
}
