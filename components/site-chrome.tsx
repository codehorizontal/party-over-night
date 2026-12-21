import Image from "next/image";
import Link from "next/link";
import { Beer, CalendarDays, Link2, LockKeyhole, Users } from "lucide-react";

type SiteHeaderProps = {
  page: "calendar" | "venues" | "members" | "organizer";
  member: { name: string; avatarUrl?: string | null } | null;
  isOrganizer: boolean;
  canInvite: boolean;
  onGroupAction: () => void;
};

export function MemberAvatar({ name, avatarUrl, size = 72 }: { name: string; avatarUrl?: string | null; size?: number }) {
  return <span className="member-avatar" aria-hidden="true" style={{ width: size, height: size }}>
    {Array.from(name.trim())[0]?.toLocaleUpperCase("vi") || "?"}
    {avatarUrl && (
      // The browser must send its session cookie to the private image route. Previews also use data URLs.
      // eslint-disable-next-line @next/next/no-img-element
      <img key={avatarUrl} src={avatarUrl} alt="" width={size} height={size} onError={(event) => { event.currentTarget.hidden = true; }} />
    )}
  </span>;
}

export function SiteHeader({ page, member, isOrganizer, canInvite, onGroupAction }: SiteHeaderProps) {
  return <header className="site-header">
    <div className="page-width header-inner">
      <Link href="/" className="wordmark" aria-label="Kèo Cuối Năm, trang chủ">
        <Image src="/favico.png" alt="" width={38} height={38} className="logo" unoptimized />
        <span>Kèo Cuối Năm<span className="wordmark-stop">.</span></span>
      </Link>
      <nav className="site-nav" aria-label="Điều hướng chính">
        <Link href="/" aria-current={page === "calendar" ? "page" : undefined}><CalendarDays size={16} aria-hidden="true" />Lịch</Link>
        <Link href="/venues" aria-current={page === "venues" ? "page" : undefined}><Beer size={16} aria-hidden="true" />Quán</Link>
        <Link href="/members" aria-current={page === "members" ? "page" : undefined}><Users size={16} aria-hidden="true" />Thành viên</Link>
      </nav>
      <div className="header-actions">
        {member && <Link href="/members" className="member-label" title={member.name} aria-label={`Hồ sơ của ${member.name}`}>
          <MemberAvatar name={member.name} avatarUrl={member.avatarUrl} size={28} />
          <span className="member-label-name">{member.name}</span>
        </Link>}
        {isOrganizer && <span className="admin-tag" title="Người tổ chức"><LockKeyhole size={13} aria-hidden="true" /><span>Người tổ chức</span></span>}
        <button type="button" className="button header-button" onClick={onGroupAction}>
          {canInvite ? <Link2 size={17} /> : <Users size={17} />}<span>{canInvite ? "Mời bạn" : "Tham gia nhóm"}</span>
        </button>
      </div>
    </div>
  </header>;
}

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="page-width footer-inner">
      <span><Image src="/favico.png" alt="" width={18} height={18} unoptimized /> Kèo Cuối Năm</span>
      <Link href="/organizer"><LockKeyhole size={14} /> Trang người tổ chức</Link>
    </div>
  </footer>;
}
