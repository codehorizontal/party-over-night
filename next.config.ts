import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/quan", destination: "/venues", permanent: true },
      { source: "/thanh-vien", destination: "/members", permanent: true },
      { source: "/quan-tri", destination: "/organizer", permanent: true },
    ];
  },
};

export default config;
