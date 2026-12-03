/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        // Consolidate the older Bengali calculator directory into the canonical bilingual directory.
        source: "/krishi-calculator",
        destination: "/agriculture-calculators",
        permanent: true,
      },
      {
        // Keep the legacy placeholder URL working while consolidating contact content.
        source: "/contact",
        destination: "/contact-us",
        permanent: true,
      },
      {
        // This legacy product URL is referenced by an indexed AGRIVA article
        // and Search Console, but the product's current canonical slug changed.
        source: "/marketplace/agriva-black-rice-seed-ab21bee5",
        destination: "/marketplace/black-rice-seeds",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co", pathname: "/storage/v1/object/**" },
      { protocol: "https", hostname: "agriva.com.bd", pathname: "/**" },
    ],
  },
};
export default nextConfig;
