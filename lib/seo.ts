import type { Metadata } from "next";

export const SITE_URL = "https://party.minhtrungdev.site";
export const SITE_NAME = "Kèo nhậu YEP Xóm Nhà Lá";
export const SITE_AUTHOR = { name: "Alex Nguyen", url: "https://minhtrungdev.site" };

const PARTY_IMAGE = {
  url: `${SITE_URL}/nhau/1797872147674_201094135371682469_8743466286717875256_195c8b18a0430e3466762ec03f8a52e4.jpg`,
  type: "image/jpeg",
  width: 1020,
  height: 1020,
  alt: "Ly bia trên bàn nhậu trong buổi gặp mặt cuối năm",
};

const VENUE_IMAGE = {
  url: `${SITE_URL}/nhau/1797872147572_201094135371682469_8743466286717875256_47936e1f144bd160b25df2a41195da7e.jpg`,
  type: "image/jpeg",
  width: 1020,
  height: 1020,
  alt: "Không gian quán nhậu với ánh đèn nhiều màu",
};

const MEMBERS_IMAGE = {
  url: `${SITE_URL}/nhau/member.png`,
  type: "image/png",
  width: 1254,
  height: 1254,
  alt: "Sân khấu và ánh đèn trong buổi gặp mặt của nhóm",
};

export const SEO_PAGES = {
  "/": {
    title: SITE_NAME,
    description: "Xóm Nhà Lá quy tụ những người bạn đồng điệu, nhiệt huyết và yêu đời. Cùng bình chọn ngày gặp mặt và hẹn nhau một buổi cụng ly cuối năm.",
    image: PARTY_IMAGE,
    index: true,
  },
  "/venues": {
    title: `Bình chọn quán nhậu · ${SITE_NAME}`,
    description: "Khám phá những quán được cả nhóm đề xuất và bình chọn điểm hẹn để Xóm Nhà Lá gặp nhau, cụng ly và kể chuyện cuối năm.",
    image: VENUE_IMAGE,
    index: true,
  },
  "/members": {
    title: `Thành viên · ${SITE_NAME}`,
    description: "Gặp gỡ những người bạn tươi trẻ, nhiệt huyết và yêu đời của Xóm Nhà Lá, rồi cập nhật hồ sơ của bạn trong nhóm.",
    image: MEMBERS_IMAGE,
    index: false,
  },
  "/organizer": {
    title: `Người tổ chức · ${SITE_NAME}`,
    description: "Trang dành cho người tổ chức chốt ngày gặp mặt và địa điểm cho buổi tiệc cuối năm của Xóm Nhà Lá.",
    image: PARTY_IMAGE,
    index: false,
  },
};

export type SeoPath = keyof typeof SEO_PAGES;

export function pageMetadata(path: SeoPath): Metadata {
  const { title, description, image, index } = SEO_PAGES[path];
  const url = new URL(path, SITE_URL).href;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index, follow: index },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "vi_VN",
      title,
      description,
      url,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}
