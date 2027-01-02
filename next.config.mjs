const nextConfig = {
  reactStrictMode: true,
  // The terminal is one client component; nothing needs image optimisation yet.
  poweredByHeader: false,
  // Addresses from the 30 Dec redesign, which was live for a few hours; anyone holding one gets the front page.
  async redirects() {
    return [
      // Every path on the old Vercel address, pictures included (proxy.js only sees pages).
      { source: "/:path*", has: [{ type: "host", value: "agdesk.vercel.app" }], destination: "https://ledgedesk.com/:path*", permanent: true },
      ...["/stories/:path*", "/countries/:path*"].map((source) => ({ source, destination: "/", permanent: false }))
    ];
  }
};
export default nextConfig;
