"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Cake, CheckCircle2, CircleAlert, Pencil, Users } from "lucide-react";
import { joinGroup, updateProfile } from "@/app/actions";
import { JoinSheet, ShareSheet, Sheet, SheetError, type MutationResult } from "@/components/sheets";
import { MemberAvatar, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { todayInVietnam } from "@/lib/calendar";
import { birthdayInEventWindow, birthdayLabel, MAX_AVATAR_BYTES, MIN_BIRTHDAY, type MemberCard, type MemberProfile, type MembersBoard } from "@/lib/members";

type OpenSheet = { type: "join"; code: string } | { type: "share"; link: string } | { type: "profile"; id: string };
type AvatarDraft = { file: Blob; preview: string };

async function prepareAvatar(file: File): Promise<AvatarDraft> {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  try {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    const side = Math.min(image.width, image.height);
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256);
  } finally {
    image.close();
  }

  function encode(type: string) {
    return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  }
  const webp = await encode("image/webp");
  const resized = webp?.type === "image/webp" ? webp : await encode("image/jpeg");
  if (!resized || resized.type === "image/png" || resized.size > MAX_AVATAR_BYTES) throw new Error("Avatar encoding failed");

  const preview = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(resized);
  });
  return { file: resized, preview };
}

function ProfileSheet({ profile, error, pending, submit }: {
  profile: MemberProfile;
  error: string;
  pending: boolean;
  submit: (form: FormData) => void;
}) {
  const [bio, setBio] = useState(profile.bio);
  const [avatar, setAvatar] = useState<AvatarDraft | "removed" | null>(null);
  const [processing, setProcessing] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const avatarUrl = avatar === "removed" ? null : avatar?.preview ?? profile.avatarUrl;
  const bioLength = [...bio.normalize("NFC").trim()].length;

  async function pickAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setProcessing(true);
    setAvatarError("");
    try {
      setAvatar(await prepareAvatar(file));
    } catch {
      setAvatarError("Không đọc được ảnh này. Bạn thử chọn ảnh JPEG, PNG hoặc WebP khác nhé.");
    } finally {
      setProcessing(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || processing || avatarError || bioLength > 160) return;
    const form = new FormData(event.currentTarget);
    if (avatar === "removed") form.set("removeAvatar", "1");
    else if (avatar) form.set("avatar", avatar.file, avatar.file.type === "image/webp" ? "avatar.webp" : "avatar.jpg");
    submit(form);
  }

  return <>
    <div className="sheet-symbol"><Pencil size={22} /></div>
    <h2 id="sheet-title">Sửa hồ sơ</h2>
    <form className="sheet-form profile-form" onSubmit={handleSubmit}>
      <div className="profile-photo">
        <MemberAvatar name={profile.name} avatarUrl={avatarUrl} size={56} />
        <label htmlFor="profile-avatar">Ảnh đại diện</label>
        <input id="profile-avatar" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void pickAvatar(event)} disabled={pending || processing} />
        {(avatarUrl || avatarError) && <button type="button" className="profile-remove-photo" disabled={pending || processing} onClick={() => {
          setAvatar(avatarUrl ? "removed" : null);
          setAvatarError("");
        }}>{avatarUrl ? "Xóa ảnh" : "Bỏ qua ảnh này"}</button>}
      </div>
      {processing && <p className="field-hint" role="status">Đang xử lý ảnh…</p>}
      <SheetError error={avatarError} />
      <label>Biệt danh<input name="name" defaultValue={profile.name} autoComplete="nickname" required minLength={2} maxLength={128} disabled={pending} /></label>
      <label>Họ và tên<input name="fullName" defaultValue={profile.fullName} autoComplete="name" maxLength={120} disabled={pending} /></label>
      <label>Ngày sinh<input name="birthday" type="date" defaultValue={profile.birthday ?? ""} autoComplete="bday" min={MIN_BIRTHDAY} max={todayInVietnam()} aria-describedby="profile-birthday-note" disabled={pending} /></label>
      <p id="profile-birthday-note" className="field-hint profile-date-note">Cả nhóm chỉ thấy ngày và tháng sinh.</p>
      <label>
        <span className="profile-bio-label"><span>Giới thiệu</span><span id="profile-bio-count" className={bioLength > 160 ? "profile-count-limit" : "profile-count"}>{bioLength}/160</span></span>
        <textarea name="bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={320} aria-describedby="profile-bio-count" disabled={pending} />
      </label>
      <SheetError error={error} />
      <button type="submit" className="button button-primary" disabled={pending || processing || Boolean(avatarError) || bioLength > 160}>{pending ? "Đang lưu…" : "Lưu hồ sơ"}</button>
    </form>
  </>;
}

function MemberTile({ card, edit }: { card: MemberCard; edit?: () => void }) {
  const { id, name, fullName, bio, birthday, avatarUrl } = card;
  const celebration = birthday !== null && birthdayInEventWindow(birthday);
  return <article className={`member-card${edit ? " member-card-own" : ""}`} aria-labelledby={`member-${id}`}>
    <div className="member-card-heading">
      <MemberAvatar name={name} avatarUrl={avatarUrl} />
      <div>
        <h2 id={`member-${id}`}>{name}</h2>
        {fullName ? <p className="member-full-name">{fullName}</p> : edit && <p className="member-placeholder">Chưa thêm họ tên</p>}
      </div>
    </div>
    {birthday ? <p className={`member-birthday${celebration ? " member-birthday-celebration" : ""}`}>
      <Cake size={16} aria-label="Sinh nhật" /> {birthdayLabel(birthday)}{celebration && <span>Sinh nhật dịp kèo</span>}
    </p> : edit && <p className="member-placeholder">Chưa thêm ngày sinh</p>}
    {bio ? <p className="member-bio">{bio}</p> : edit && <p className="member-placeholder">Chưa có giới thiệu</p>}
    {edit && <button type="button" className="button button-outline member-edit" onClick={edit}><Pencil size={15} /> Sửa hồ sơ</button>}
  </article>;
}

function inviteCodeFromHash() {
  return new URLSearchParams(location.hash.slice(1)).get("moi") ?? "";
}

export function MemberBoard({ initial }: { initial: MembersBoard }) {
  const [board, setBoard] = useState(initial);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [syncError, setSyncError] = useState(false);
  const refreshId = useRef(0);
  const memberId = board.member?.id;
  const canRead = Boolean(memberId) || board.isOrganizer;
  const ownCard = board.members.find((card) => card.id === memberId);
  const cards = ownCard ? [ownCard, ...board.members.filter((card) => card.id !== memberId)] : board.members;

  useEffect(() => {
    function openInvite() {
      const code = inviteCodeFromHash();
      if (code && !memberId) {
        setError("");
        setSheet({ type: "join", code });
      }
    }
    const frame = window.requestAnimationFrame(openInvite);
    window.addEventListener("hashchange", openInvite);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener("hashchange", openInvite); };
  }, [memberId]);

  const refresh = useCallback(async () => {
    const id = ++refreshId.current;
    try {
      const response = await fetch("/api/thanh-vien", { cache: "no-store", signal: AbortSignal.timeout(8_000) });
      if (!response.ok) throw new Error("Member list unavailable");
      const data: MembersBoard = await response.json();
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

  function changeSheet(next: OpenSheet | null) {
    setError("");
    setSheet(next);
  }

  function openJoin() {
    changeSheet({ type: "join", code: inviteCodeFromHash() });
  }

  function share() {
    if (!board.inviteCode) { openJoin(); return; }
    const url = new URL("/thanh-vien", location.origin);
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

  const profile = sheet?.type === "profile" && sheet.id === board.profile?.id ? board.profile : null;

  return <>
    <SiteHeader page="members" member={board.member} isOrganizer={board.isOrganizer} canInvite={Boolean(board.inviteCode)} onGroupAction={share} />
    <main className="page-width members-page">
      <section className="members-hero" aria-labelledby="members-title">
        <h1 id="members-title">Hội mình <em>có ai?</em></h1>
        {canRead ? <p className="members-count"><Users size={18} aria-hidden="true" /> {cards.length} thành viên</p>
          : <button type="button" className="button members-join" onClick={openJoin}><Users size={17} /> Tham gia để xem</button>}
      </section>

      {syncError && <div className="sync-notice" role="status"><CircleAlert size={17} /> Chưa cập nhật được dữ liệu mới. <button type="button" onClick={() => void refresh()}>Thử lại</button></div>}
      {canRead && (cards.length ? <div className="members-grid">
        {cards.map((card) => <MemberTile key={card.id} card={card} edit={card.id === board.profile?.id ? () => changeSheet({ type: "profile", id: card.id }) : undefined} />)}
      </div> : <p className="members-empty">Chưa có thành viên nào tham gia.</p>)}
    </main>

    <SiteFooter />
    {toast && <div className="toast" role="status"><CheckCircle2 size={19} /> {toast}</div>}

    {sheet && <Sheet close={() => changeSheet(null)} pending={pending}>
      {sheet.type === "join" && <JoinSheet initialCode={sheet.code} error={error} pending={pending} submit={(name, code) => void apply(() => joinGroup(name, code), () => {
        if (inviteCodeFromHash()) window.history.replaceState(window.history.state, "", `${location.pathname}${location.search}`);
        changeSheet(null);
        setToast("Bạn đã tham gia nhóm!");
      })} />}
      {sheet.type === "share" && <ShareSheet url={sheet.link} description="Gửi link mời để bạn bè tham gia và xem danh sách thành viên." />}
      {sheet.type === "profile" && (profile
        ? <ProfileSheet profile={profile} error={error} pending={pending} submit={(form) => void apply(() => updateProfile(form), () => {
          changeSheet(null);
          setToast("Đã lưu hồ sơ.");
        })} />
        : <><h2 id="sheet-title">Sửa hồ sơ</h2><SheetError error={error || "Phiên tham gia đã hết hạn. Bạn cần tham gia lại để sửa hồ sơ."} /></>)}
    </Sheet>}
  </>;
}
