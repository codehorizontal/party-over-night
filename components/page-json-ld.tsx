import { SEO_PAGES, SITE_AUTHOR, SITE_NAME, SITE_URL, type SeoPath } from "@/lib/seo";

export function PageJsonLd({ path }: { path: SeoPath }) {
  const { title, description, image } = SEO_PAGES[path];
  const siteImage = SEO_PAGES["/"].image;
  const siteUrl = new URL("/", SITE_URL).href;
  const pageUrl = new URL(path, SITE_URL).href;
  const siteId = `${siteUrl}#website`;
  const authorId = `${siteUrl}#alex-nguyen`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteId,
        url: siteUrl,
        name: SITE_NAME,
        description: SEO_PAGES["/"].description,
        inLanguage: "vi",
        image: {
          "@type": "ImageObject",
          url: siteImage.url,
          width: siteImage.width,
          height: siteImage.height,
          caption: siteImage.alt,
        },
        publisher: { "@id": authorId },
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: "vi",
        image: image.url,
        isPartOf: { "@id": siteId },
      },
      {
        "@type": "Person",
        "@id": authorId,
        ...SITE_AUTHOR,
      },
    ],
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />;
}
