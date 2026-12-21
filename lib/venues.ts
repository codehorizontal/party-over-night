import type { MemberIdentity } from "./members.ts";

export type VenueId = "chu-kiet" | "juju" | "panda";

export type Venue = {
  id: VenueId;
  name: string;
  tagline: string;
  address: string | null;
  hours: string | null;
  mapsUrl: string | null;
  image: string | null;
  highlights: readonly string[];
  tilt: number;
};

export const VENUES: readonly Venue[] = [
  {
    id: "chu-kiet",
    name: "Ốc Đêm Chú Kiệt 7 Garden",
    tagline: "Ốc và hải sản cho buổi lai rai",
    address: "90 Lũy Bán Bích, Tân Phú, TP.HCM",
    hours: "16:30–03:00 hằng ngày",
    mapsUrl: "https://www.google.com/maps/dir/?api=1&destination=90+L%C5%A9y+B%C3%A1n+B%C3%ADch%2C+T%C3%A2n+Ph%C3%BA%2C+H%E1%BB%93+Ch%C3%AD+Minh",
    image: null,
    highlights: ["Ốc", "Hải sản"],
    tilt: -2.5,
  },
  {
    id: "juju",
    name: "JuJu Station",
    tagline: "Quán nhậu phong cách Hàn Quốc",
    address: "246 Lê Đức Thọ, phường An Nhơn, TP.HCM",
    hours: "15:00–03:00",
    mapsUrl: "https://www.google.com/maps/dir/?api=1&destination=10.838732%2C106.680223&destination_place_id=ChIJLYK6UwApdTERrFOh4wrFzPs",
    image: null,
    highlights: ["Sứa mắm nhĩ", "Lẩu bò"],
    tilt: 1.5,
  },
  {
    id: "panda",
    name: "Panda BBQ – Quận 10",
    tagline: "Thịt nướng kiểu Đà Lạt",
    address: "1 Đồng Nai, Cư xá Bắc Hải, phường Hòa Hưng, TP.HCM",
    hours: "16:00–23:30 hằng ngày",
    mapsUrl: "https://www.google.com/maps/dir/?api=1&destination=10.7775363%2C106.6639789&destination_place_id=ChIJ-bpzVDYvCzERV7HpWic2gzk",
    image: null,
    highlights: ["Bò Mỹ nướng", "Lẩu sườn"],
    tilt: -1.5,
  },
];

export type VenueVote = {
  memberId: string;
  name: string;
  venue: VenueId;
};

export type VenueBoard = {
  member: MemberIdentity | null;
  isOrganizer: boolean;
  inviteCode: string | null;
  selectedVenue: VenueId | null;
  memberCount: number;
  votes: VenueVote[];
};

export function isVenue(id: unknown): id is VenueId {
  return VENUES.some((venue) => venue.id === id);
}

export function rankVenues(votes: readonly VenueVote[]) {
  return VENUES.map((venue) => ({ venue, votes: votes.filter((vote) => vote.venue === venue.id) }))
    .sort((a, b) => b.votes.length - a.votes.length);
}
