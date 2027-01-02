const nextConfig = {
  reactStrictMode: true,
  // The terminal is one client component; nothing needs image optimisation yet.
  poweredByHeader: false,
  // Addresses from the 30 Dec redesign, which was live for a few hours; anyone holding one gets the front page.
  async redirects() {
    return ["/stories/:path*", "/countries/:path*"].map((source) => ({ source, destination: "/", permanent: false }));
  }
};
export default nextConfig;
