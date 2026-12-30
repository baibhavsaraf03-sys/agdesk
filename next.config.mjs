// Design previews (this branch) have no database settings: they read the live site's public answers instead.
const preview = process.env.VERCEL_ENV === "preview" && !process.env.NEXT_PUBLIC_SUPABASE_URL;
const nextConfig = {
  ...(preview ? {
    env: { NEXT_PUBLIC_SUPABASE_URL: "https://preview.invalid", NEXT_PUBLIC_SUPABASE_ANON_KEY: "preview" },
    async rewrites() { return { beforeFiles: [{ source: "/api/:path*", destination: "https://ledgedesk.com/api/:path*" }] }; }
  } : {}),
  reactStrictMode: true,
  // The terminal is one client component; nothing needs image optimisation yet.
  poweredByHeader: false,
  // Addresses from the 30 Dec redesign, which was live for a few hours; anyone holding one gets the desk.
  async redirects() {
    return ["/desk", "/stories/:path*", "/countries/:path*"].map((source) => ({ source, destination: "/", permanent: false }));
  }
};
export default nextConfig;
