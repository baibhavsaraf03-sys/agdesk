import "./site.css";

/**
 * The public site (30 Dec): true stories about countries that owe money, and a page per country. Its own
 * root layout and stylesheet, so none of the desk's rules reach it. The markets desk is at /desk.
 */
export const metadata = {
  metadataBase: new URL((process.env.NEXT_PUBLIC_SITE_URL || "https://ledgedesk.com").replace(/\/+$/, "")),
  title: "Ledge Desk: who owes who",
  description: "True stories about countries that owe money, and the people who come to collect. A new one every Wednesday, and a page for every country's debts.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  alternates: { types: { "application/rss+xml": "/stories/feed.xml" } }
};
export const viewport = { themeColor: "#ff6b4a", width: "device-width", initialScale: 1 };

// Old addresses for the desk were "/#CODE", "/?story=…#WIRE", "/?broker=…#POS", "/?notme": alerts, saved links and
// installed icons still use them, so the front page passes them on before anything is drawn.
const FORWARD = `if(location.pathname==="/"&&(/^#[A-Za-z]{2,6}$/.test(location.hash)||/[?&](story|shared|broker|notme|countme)\\b/.test(location.search)))location.replace("/desk"+location.search+location.hash);`;

export default function SiteLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: FORWARD }} />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
